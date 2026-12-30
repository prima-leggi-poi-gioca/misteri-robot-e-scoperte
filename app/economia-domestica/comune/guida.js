/* =====================================================================
   Guida 3D comune ai reparti di Economia Domestica
   - costruisce la pagina (scena 3D + pannello dei passi)
   - voce italiana
   - animazioni che si possono interrompere e "riavvolgere"
   - persone 3D articolate che camminano e usano gli attrezzi
   ===================================================================== */
window.Guida = (function () {
  "use strict";
  const PI = Math.PI;
  const V3 = (x, y, z) => new BABYLON.Vector3(x, y, z);
  const C3 = hex => BABYLON.Color3.FromHexString(hex);
  const $ = id => document.getElementById(id);
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lin = t => t;
  const lerp = (a, b, t) => a + (b - a) * t;
  const CANCEL = { cancel: true };

  let engine, scene, cam, sg, opts;
  let tok = 0;            // cambia ogni volta che si cambia passo: ferma le animazioni vecchie
  let veloce = false;     // true mentre si "riavvolgono" i passi precedenti (niente animazioni)
  let S = [], cur = 0, auto = false;

  /* ---------------- materiali e forme ---------------- */
  function mat(name, hex, spec = .1, power = 32) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = C3(hex); m.specularColor = new BABYLON.Color3(spec, spec, spec); m.specularPower = power;
    return m;
  }
  function tex(name, w, h, draw) {
    const t = new BABYLON.DynamicTexture(name, { width: w, height: h }, scene, true);
    draw(t.getContext(), w, h); t.update(); return t;
  }
  function ombra(...ms) { ms.forEach(m => { if (!m) return; sg.addShadowCaster(m); m.receiveShadows = true; }); }
  function metti(m, x, y, z, parent, material) {
    m.position.set(x, y, z); if (parent) m.parent = parent; if (material) m.material = material; return m;
  }
  const box = (n, w, h, d, x, y, z, material, parent) => metti(BABYLON.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, scene), x, y, z, parent, material);
  const cil = (n, dia, h, x, y, z, material, parent, tess = 24, dTop) => metti(BABYLON.MeshBuilder.CreateCylinder(n, { diameterBottom: dia, diameterTop: dTop === undefined ? dia : dTop, height: h, tessellation: tess }, scene), x, y, z, parent, material);
  const sfera = (n, dia, x, y, z, material, parent, seg = 16) => metti(BABYLON.MeshBuilder.CreateSphere(n, { diameter: dia, segments: seg }, scene), x, y, z, parent, material);
  const capsula = (n, h, r, x, y, z, material, parent) => metti(BABYLON.MeshBuilder.CreateCapsule(n, { height: h, radius: r, tessellation: 16, subdivisions: 2 }, scene), x, y, z, parent, material);
  const nodo = (n, x, y, z, parent) => metti(new BABYLON.TransformNode(n, scene), x, y, z, parent);
  // scatola con gli spigoli arrotondati (materassi, cuscini, divani)
  function morbido(n, w, h, d, x, y, z, material, parent, r) {
    // una sfera "stirata" verso gli angoli: effetto cuscino. r piccolo = spigoli più vivi
    const esp = r === undefined ? .35 : Math.max(.12, Math.min(.6, r / Math.min(w, h, d) * 1.2));
    const s = BABYLON.MeshBuilder.CreateSphere(n, { diameterX: w, diameterY: h, diameterZ: d, segments: 18, updatable: true }, scene);
    const pos = s.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    for (let i = 0; i < pos.length; i += 3) {
      const k = [pos[i] / (w / 2), pos[i + 1] / (h / 2), pos[i + 2] / (d / 2)];
      const q = k.map(v => Math.sign(v) * Math.pow(Math.abs(v), esp));
      pos[i] = q[0] * w / 2; pos[i + 1] = q[1] * h / 2; pos[i + 2] = q[2] * d / 2;
    }
    s.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
    const nor = []; BABYLON.VertexData.ComputeNormals(pos, s.getIndices(), nor);
    s.updateVerticesData(BABYLON.VertexBuffer.NormalKind, nor);
    return metti(s, x, y, z, parent, material);
  }
  // macchia/sporco: un disco piatto semitrasparente
  function macchia(n, dia, x, y, z, hex = "#6b5236", alpha = .75, parent) {
    const d = BABYLON.MeshBuilder.CreateDisc(n, { radius: dia / 2, tessellation: 20 }, scene);
    d.rotation.x = PI / 2; metti(d, x, y, z, parent);
    const m = mat(n + "M", hex, 0); m.alpha = alpha; m.backFaceCulling = false; m.zOffset = -2;
    m.diffuseTexture = tex(n + "T", 64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.6, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    m.diffuseTexture.hasAlpha = true; m.useAlphaFromDiffuseTexture = true;
    d.material = m; d.metadata = { alpha }; return d;
  }
  function sparisci(list, ms = 900) { return anim(ms, p => list.forEach(d => { d.material.alpha = (d.metadata ? d.metadata.alpha : 1) * (1 - p); d.isVisible = p < 1; })); }
  function compari(list, ms = 600) { return anim(ms, p => list.forEach(d => { d.isVisible = true; if (d.material && d.material.alpha !== undefined && d.metadata && d.metadata.alpha !== undefined) d.material.alpha = d.metadata.alpha * p; else d.visibility = p; })); }

  /* ---------------- animazioni ---------------- */
  // chiama fn(p) con p da 0 a 1 per "ms" millisecondi; in modalità veloce salta subito a p=1
  function anim(ms, fn, curva = ease) {
    const my = tok;
    if (veloce || ms <= 0) { fn(1, 1); return Promise.resolve(); }
    return new Promise((ok, no) => {
      const st = performance.now();
      const o = scene.onBeforeRenderObservable.add(() => {
        if (my !== tok) { scene.onBeforeRenderObservable.remove(o); no(CANCEL); return; }
        const t = Math.min(1, (performance.now() - st) / ms);
        fn(curva(t), t);
        if (t >= 1) { scene.onBeforeRenderObservable.remove(o); ok(); }
      });
    });
  }
  // porta una proprietà (anche Vector3 / Color3) al valore "to"
  function tw(obj, prop, to, ms = 700, curva = ease) {
    const parts = prop.split("."), last = parts.pop();
    const h = parts.reduce((o, k) => o[k], obj);
    const from = h[last] && h[last].clone ? h[last].clone() : h[last];
    const vec = from && from.clone;
    return anim(ms, p => { h[last] = vec ? from.constructor.Lerp(from, to, p) : lerp(from, to, p); }, curva);
  }
  function wait(ms) {
    const my = tok;
    if (veloce) return Promise.resolve();
    return new Promise((ok, no) => setTimeout(() => my === tok ? ok() : no(CANCEL), ms));
  }
  const insieme = (...ps) => Promise.all(ps);

  /* ---------------- effetti: scintille e spruzzi ---------------- */
  let stellaT = null, goccia = null;
  function particelle(n, cap, colore1, colore2) {
    const ps = new BABYLON.ParticleSystem(n, cap, scene);
    ps.particleTexture = stellaT; ps.color1 = colore1; ps.color2 = colore2; ps.colorDead = new BABYLON.Color4(1, 1, 1, 0);
    ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD; ps.emitRate = 0; ps.start(); return ps;
  }
  let brillaPS, spruzzoPS, acquaPS;
  function brilla(pos, quanti = 60, raggio = .25) {
    if (veloce) return;
    brillaPS.emitter = pos.clone ? pos.clone() : pos;
    brillaPS.minEmitBox = V3(-raggio, 0, -raggio); brillaPS.maxEmitBox = V3(raggio, raggio * .6, raggio);
    brillaPS.manualEmitCount = quanti;
    suono(1320, .12); setTimeout(() => suono(1760, .15), 110);
  }
  function spruzza(da, dir, quanti = 120) {
    if (veloce) return;
    spruzzoPS.emitter = da.clone(); spruzzoPS.direction1 = dir.add(V3(-.25, -.1, -.25)); spruzzoPS.direction2 = dir.add(V3(.25, .15, .25));
    spruzzoPS.manualEmitCount = quanti; suonoSpray();
  }
  function acqua(da, on, dir = V3(0, -1, 0)) {
    acquaPS.emitter = da.clone ? da.clone() : da; acquaPS.direction1 = dir.add(V3(-.05, 0, -.05)); acquaPS.direction2 = dir.add(V3(.05, 0, .05));
    acquaPS.emitRate = (on && !veloce) ? 260 : 0;
  }

  /* ---------------- suoni ---------------- */
  let actx = null;
  function suono(f = 880, d = .12, tipo = "sine", vol = .05) {
    if (veloce) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = tipo; g.gain.value = vol; o.connect(g).connect(actx.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + d); o.stop(actx.currentTime + d + .02);
    } catch (e) {}
  }
  function suonoSpray() {
    if (veloce) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const len = actx.sampleRate * .35, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
      f.type = "highpass"; f.frequency.value = 2500; g.gain.value = .12;
      s.buffer = buf; s.connect(f).connect(g).connect(actx.destination); s.start();
    } catch (e) {}
  }

  /* ---------------- voce ---------------- */
  const synth = window.speechSynthesis;
  let voceOn = true, itVoce = null, audio;
  function scegliVoce() {
    if (!synth) return;
    const vs = synth.getVoices();
    itVoce = vs.find(v => /^it/i.test(v.lang) && /female|donna|elsa|alice|google/i.test(v.name)) || vs.find(v => /^it/i.test(v.lang)) || null;
  }
  // parla e restituisce una promessa che finisce quando la voce ha finito
  function parla(testo) {
    const my = tok;
    const stima = Math.max(2500, testo.length * 62);
    return new Promise(ok => {
      let fatto = false; const fine = () => { if (!fatto) { fatto = true; if (audio) audio.volume = .2; ok(); } };
      if (!voceOn || !synth) { setTimeout(fine, stima); return; }
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(testo);
        u.lang = "it-IT"; if (itVoce) u.voice = itVoce; u.rate = 1; u.pitch = 1.05;
        u.onstart = () => { if (audio) audio.volume = .06; };
        u.onend = fine; u.onerror = fine;
        synth.speak(u);
        setTimeout(fine, stima * 2.2 + 4000);     // se il browser non avvisa la fine
      } catch (e) { setTimeout(fine, stima); }
    }).then(() => { if (my !== tok) throw CANCEL; });
  }

  /* ---------------- persone 3D ---------------- */
  // stile capelli: "corti", "lunghi", "coda", "bianchi" (corti), "raccolti"
  function persona(nome, o) {
    const r = nodo(nome, 0, 0, 0);
    const pelle = mat(nome + "pelle", o.pelle, .18, 18);
    const maglia = mat(nome + "maglia", o.maglia, .08, 12);
    const pant = mat(nome + "pant", o.pantaloni, .08, 12);
    const scarpe = mat(nome + "scarpe", o.scarpe || "#2b2b2e", .35, 40);
    const capelli = mat(nome + "capelli", o.capelli, .25, 24);
    const scuro = mat(nome + "occhi", "#1c1612", .6, 64);
    const bianco = mat(nome + "bianco", "#f6f3ee", .4, 40);
    const labbra = mat(nome + "labbra", o.labbra || "#b0605a", .2, 20);
    const manoM = mat(nome + "manoM", o.pelle, .18, 18);
    const gonnaM = o.gonna ? mat(nome + "gonnaM", typeof o.gonna === "string" ? o.gonna : o.maglia, .08, 12) : null;
    const s = o.altezza || 1;
    r.scaling.set(s, s, s);
    const parti = [];
    // gambe (anca → ginocchio)
    const vita = nodo(nome + "vita", 0, .95, 0, r);
    const bacino = morbido(nome + "bacino", .34, .2, .21, 0, .98, 0, gonnaM || pant, r, .08); parti.push(bacino);
    const gamba = lato => {
      const anca = nodo(nome + "anca" + lato, lato * .095, .93, 0, r);
      const coscia = capsula(nome + "coscia" + lato, .5, .078, 0, -.23, 0, pant, anca);
      const gin = nodo(nome + "gin" + lato, 0, -.46, 0, anca);
      const stinco = capsula(nome + "stinco" + lato, .48, .062, 0, -.22, 0, o.gonna ? pelle : pant, gin);
      const piede = morbido(nome + "piede" + lato, .1, .075, .25, 0, -.45, .05, scarpe, gin, .035);
      parti.push(coscia, stinco, piede);
      return { anca, gin };
    };
    const gS = gamba(-1), gD = gamba(1);
    if (o.gonna) { const g = cil(nome + "gonna", .56, .5, 0, .78, 0, gonnaM, r, 24, .34); parti.push(g); }
    // busto (si piega in avanti dalla vita)
    const busto = morbido(nome + "busto", .38, .58, .23, 0, .33, 0, maglia, vita, .1); parti.push(busto);
    const collo = cil(nome + "collo", .1, .12, 0, .66, 0, pelle, vita); parti.push(collo);
    const testaN = nodo(nome + "testaN", 0, .72, 0, vita);
    const testa = sfera(nome + "testa", .22, 0, .1, 0, pelle, testaN, 24); testa.scaling.set(.92, 1.12, 1); parti.push(testa);
    const naso = sfera(nome + "naso", .04, 0, .09, .108, pelle, testaN); naso.scaling.set(.8, 1.1, 1);
    const orecchio = l => { const e = sfera(nome + "orecchio" + l, .05, l * .104, .1, 0, pelle, testaN); e.scaling.set(.5, 1, .8); };
    orecchio(-1); orecchio(1);
    const occhio = l => {
      sfera(nome + "occhioB" + l, .032, l * .038, .125, .093, bianco, testaN);
      sfera(nome + "pupilla" + l, .018, l * .038, .125, .107, scuro, testaN);
      const sop = box(nome + "sopracciglio" + l, .042, .008, .01, l * .038, .152, .1, capelli, testaN); sop.rotation.z = l * -.12;
    };
    occhio(-1); occhio(1);
    const bocca = box(nome + "bocca", .05, .011, .012, 0, .05, .1, labbra, testaN); bocca.rotation.x = -.2;
    // capelli
    const st = o.stile || "corti";
    const calotta = BABYLON.MeshBuilder.CreateSphere(nome + "capelli", { diameter: .235, segments: 20, slice: st === "bianchi" ? .45 : .56 }, scene);
    metti(calotta, 0, .118, -.008, testaN, capelli); calotta.scaling.set(.96, 1.14, 1.04); parti.push(calotta);
    if (st === "lunghi") { const l = morbido(nome + "chioma", .24, .3, .09, 0, -.02, -.07, capelli, testaN, .04); parti.push(l); }
    if (st === "coda") { const c = capsula(nome + "coda", .24, .04, 0, .02, -.13, capelli, testaN); c.rotation.x = .35; parti.push(c); }
    if (st === "raccolti") { const c = sfera(nome + "chignon", .1, 0, .17, -.1, capelli, testaN); parti.push(c); }
    if (o.barba) { const b = sfera(nome + "barba", .17, 0, .03, .03, capelli, testaN); b.scaling.set(1, .7, .72); parti.push(b); bocca.position.z = .112; }
    if (o.occhiali) {
      const om = mat(nome + "occh", "#2a2a2a", .8, 64);
      [-1, 1].forEach(l => { const t = BABYLON.MeshBuilder.CreateTorus(nome + "lente" + l, { diameter: .045, thickness: .006, tessellation: 20 }, scene); metti(t, l * .038, .125, .115, testaN, om); t.rotation.x = PI / 2; });
    }
    // braccia (spalla → gomito → mano)
    const braccio = lato => {
      const spalla = nodo(nome + "spalla" + lato, lato * .215, .56, 0, vita);
      const omero = capsula(nome + "omero" + lato, .32, .052, 0, -.14, 0, maglia, spalla);
      const gomito = nodo(nome + "gomito" + lato, 0, -.29, 0, spalla);
      const avamb = capsula(nome + "avamb" + lato, .28, .045, 0, -.12, 0, o.maniche === "lunghe" ? maglia : pelle, gomito);
      const mano = sfera(nome + "mano" + lato, .085, 0, -.28, 0, manoM, gomito); mano.scaling.set(.8, 1.1, .6);
      const presa = nodo(nome + "presa" + lato, 0, -.3, .02, gomito);
      spalla.rotation.z = lato * .06;
      parti.push(omero, avamb, mano);
      return { spalla, gomito, presa };
    };
    const bS = braccio(-1), bD = braccio(1);
    ombra(...parti);
    const p = { r, vita, testaN, bS, bD, gS, gD, fase: 0, nome };
    p.guanti = on => { manoM.diffuseColor = on ? C3("#F2C21B") : C3(o.pelle); manoM.specularColor = new BABYLON.Color3(on ? .5 : .18, on ? .5 : .18, on ? .5 : .18); };
    // posa di riposo
    p.riposo = () => {
      vita.rotation.set(0, 0, 0); testaN.rotation.set(0, 0, 0);
      [bS, bD].forEach((b, i) => { b.spalla.rotation.set(0, 0, (i ? 1 : -1) * .06); b.gomito.rotation.set(-.12, 0, 0); });
      [gS, gD].forEach(g => { g.anca.rotation.set(0, 0, 0); g.gin.rotation.set(0, 0, 0); });
      r.position.y = 0;
    };
    // un passo della camminata
    p.passo = f => {
      const s1 = Math.sin(f);
      gS.anca.rotation.x = -s1 * .42; gD.anca.rotation.x = s1 * .42;
      gS.gin.rotation.x = Math.max(0, s1) * .7; gD.gin.rotation.x = Math.max(0, -s1) * .7;
      if (!p.mani) { bS.spalla.rotation.x = s1 * .32; bD.spalla.rotation.x = -s1 * .32; }
      r.position.y = Math.abs(Math.cos(f)) * .025;
    };
    p.riposo();
    return p;
  }
  // gira la persona verso un punto
  function girati(p, x, z, ms = 350) {
    const a = Math.atan2(x - p.r.position.x, z - p.r.position.z);
    let d = a - p.r.rotation.y; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
    if (Math.abs(d) < .01) return Promise.resolve();
    return tw(p.r, "rotation.y", p.r.rotation.y + d, ms);
  }
  // cammina seguendo una lista di punti [x,z]
  async function cammina(p, punti, vel = 1.25) {
    for (const [x, z] of punti) {
      const from = p.r.position.clone(), to = V3(x, 0, z);
      const dist = BABYLON.Vector3.Distance(V3(from.x, 0, from.z), to);
      if (dist < .02) continue;
      await girati(p, x, z, 260);
      const f0 = p.fase;
      await anim(dist / vel * 1000, (e, t) => {
        p.r.position.x = lerp(from.x, x, t); p.r.position.z = lerp(from.z, z, t);
        p.fase = f0 + dist * 5.2 * t; p.passo(p.fase);
      }, lin);
    }
    // si ferma con i piedi uniti
    const gs = [p.gS, p.gD];
    await anim(220, e => { gs.forEach(g => { g.anca.rotation.x *= (1 - e); g.gin.rotation.x *= (1 - e); }); if (!p.mani) { p.bS.spalla.rotation.x *= (1 - e); p.bD.spalla.rotation.x *= (1 - e); } p.r.position.y = 0; });
    if (veloce) { gs.forEach(g => { g.anca.rotation.x = 0; g.gin.rotation.x = 0; }); p.r.position.y = 0; }
  }
  // porta il braccio in una posa: x = avanti(negativo)/indietro, y = rotazione, z = di lato; g = gomito
  function braccio(b, x, y, z, g, ms = 450) {
    const s0 = b.spalla.rotation.clone(), g0 = b.gomito.rotation.x;
    return anim(ms, e => { b.spalla.rotation.set(lerp(s0.x, x, e), lerp(s0.y, y, e), lerp(s0.z, z, e)); b.gomito.rotation.x = lerp(g0, g, e); });
  }
  // strofina con la mano (panno, spugna): oscilla il braccio avanti e indietro
  function strofina(b, volte = 4, ms = 2400, ampiezza = .35) {
    const s0 = b.spalla.rotation.clone();
    return anim(ms, (e, t) => { const w = Math.sin(t * volte * 2 * PI); b.spalla.rotation.y = s0.y + w * ampiezza; b.spalla.rotation.x = s0.x + Math.abs(w) * .08; }, lin)
      .then(() => { b.spalla.rotation.y = s0.y; b.spalla.rotation.x = s0.x; });
  }
  // prende un oggetto in mano (lo aggancia alla mano mantenendo una posa data)
  function prendi(p, lato, ogg, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const b = lato === "s" ? p.bS : p.bD;
    ogg.parent = b.presa; ogg.position.set(...pos); ogg.rotation.set(...rot); ogg.setEnabled(true);
  }
  // saluta con la mano destra alzata
  async function saluta(p, volte = 3) {
    await braccio(p.bD, 0, 0, 2.7, -.3, 350);
    await anim(volte * 500, (e, t) => { p.bD.gomito.rotation.z = Math.sin(t * volte * 2 * PI) * .5; }, lin);
    p.bD.gomito.rotation.z = 0;
    await braccio(p.bD, 0, 0, .06, -.12, 350);
  }
  // salva lo stato iniziale di tutta la scena, per poterla rimettere com'era
  let foto = [];
  function fotografa() {
    foto = [...scene.transformNodes, ...scene.meshes].map(n => ({ n, par: n.parent, pos: n.position.clone(), rot: n.rotation.clone(), sc: n.scaling.clone(), en: n.isEnabled(false), vis: n.isVisible, visi: n.visibility, mat: n.material }));
    foto.mats = scene.materials.map(m => ({ m, a: m.alpha, d: m.diffuseColor && m.diffuseColor.clone(), e: m.emissiveColor && m.emissiveColor.clone(), l: m.diffuseTexture ? m.diffuseTexture.level : null }));
  }
  function ripristina() {
    foto.forEach(f => { const n = f.n; n.parent = f.par; n.rotationQuaternion = null; n.position.copyFrom(f.pos); n.rotation.copyFrom(f.rot); n.scaling.copyFrom(f.sc); n.setEnabled(f.en); if (f.vis !== undefined) n.isVisible = f.vis; if (f.visi !== undefined) n.visibility = f.visi; if (f.mat) n.material = f.mat; });
    (foto.mats || []).forEach(f => { f.m.alpha = f.a; if (f.d) f.m.diffuseColor = f.d.clone(); if (f.e) f.m.emissiveColor = f.e.clone(); if (f.l !== null && f.m.diffuseTexture) f.m.diffuseTexture.level = f.l; });
    if (acquaPS) acquaPS.emitRate = 0;
  }
  // unisce in un solo pezzo tutte le cose ferme con lo stesso materiale (la scena va molto più veloce)
  function unisci(mobili) {
    const set = new Set(mobili.filter(Boolean));
    const mobile = m => { for (let n = m; n; n = n.parent) if (set.has(n)) return true; return false; };
    const gruppi = {};
    scene.meshes.slice().forEach(m => {
      if (!m.material || m.metadata || mobile(m) || !m.isEnabled() || m.getTotalVertices() === 0 || m instanceof BABYLON.InstancedMesh || m.skeleton) return;
      (gruppi[m.material.uniqueId] = gruppi[m.material.uniqueId] || []).push(m);
    });
    Object.values(gruppi).forEach(g => {
      if (g.length < 2) return;
      g.forEach(m => m.computeWorldMatrix(true));
      const casters = g.some(m => sg.getShadowMap().renderList.includes(m));
      g.forEach(m => sg.removeShadowCaster(m));
      try {
        const u = BABYLON.Mesh.MergeMeshes(g, true, true, undefined, false, false);
        if (u) { u.receiveShadows = true; if (casters) sg.addShadowCaster(u); u.freezeWorldMatrix(); }
      } catch (e) { console.warn("unisci", e); }
    });
  }
  function posa(ogg, x, y, z, rx = 0, ry = 0, rz = 0) { ogg.parent = null; ogg.position.set(x, y, z); ogg.rotation.set(rx, ry, rz); }

  /* ---------------- telecamera ---------------- */
  let camTok = 0;
  function inquadra(v, ms = 1500) {
    if (!v) return;
    const [a, b, rr, t] = v, my = ++camTok;
    const t0 = cam.target.clone(), a0 = cam.alpha, b0 = cam.beta, r0 = cam.radius;
    let da = a - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    if (veloce || ms <= 0) { cam.target = V3(...t); cam.alpha = a; cam.beta = b; cam.radius = rr; return; }
    const st = performance.now();
    const o = scene.onBeforeRenderObservable.add(() => {
      if (my !== camTok) { scene.onBeforeRenderObservable.remove(o); return; }
      const k = Math.min(1, (performance.now() - st) / ms), e = ease(k);
      cam.target = BABYLON.Vector3.Lerp(t0, V3(...t), e); cam.alpha = a0 + da * e; cam.beta = lerp(b0, b, e); cam.radius = lerp(r0, rr, e);
      if (k >= 1) scene.onBeforeRenderObservable.remove(o);
    });
  }

  /* ---------------- pagina ---------------- */
  function costruisciPagina(o) {
    document.title = o.titolo;
    const linkHtml = (o.link || []).map(l => `<a href="${l[1]}" ${/^https?:/.test(l[1]) ? 'target="_blank" rel="noopener"' : ""}>${l[0]}</a>`).join("");
    document.body.insertAdjacentHTML("afterbegin", `
<div id="app">
  <div class="view">
    <canvas id="c" aria-label="${o.scenaLabel || "Scena 3D"}"></canvas>
    <div class="fumetto" id="fumetto" hidden><p id="fumetto-t"></p></div>
    <div class="hint" id="hint">Trascina per girare · rotellina o due dita per lo zoom</div>
    <div class="loading" id="loading">${o.caricamento || "Preparo la scena…"}</div>
  </div>
  <aside class="side">
    <div class="head-row">
      <div><div class="eyebrow">${o.sopratitolo || ""}</div><h1>${o.titolo}</h1></div>
      <a class="menu-btn" href="../index.html">← Menu</a>
    </div>
    <div class="tabs" id="tabs" role="tablist" aria-label="Capitoli"></div>
    <div class="toggles">
      <button type="button" id="btn-voce" aria-pressed="true">🔊 Voce</button>
    </div>
    <div class="now" aria-live="polite">
      <div class="count" id="now-count"></div>
      <h2 id="now-title"></h2>
      <p id="now-text"></p>
      <ul id="now-list" hidden></ul>
      <p class="trucco" id="now-trucco" hidden></p>
    </div>
    <div class="controls">
      <button type="button" id="btn-prev">Indietro</button>
      <button type="button" id="btn-next">Avanti</button>
      <button type="button" class="primary" id="btn-play">▶ Guarda tutto</button>
      <button type="button" id="btn-ripeti" title="Ripeti questo passo">↻ Ripeti</button>
    </div>
    <ol class="steplist" id="steplist"></ol>
    <div class="links"><b style="color:var(--ink)">Continua con</b>${linkHtml}<a href="../index.html">← Torna al menu</a></div>
  </aside>
</div>`);
  }

  function fumetto(t) { const f = $("fumetto"); if (!t) { f.hidden = true; return; } $("fumetto-t").innerHTML = t; f.hidden = false; }

  function aggiornaUI(i) {
    const s = S[i];
    $("now-count").textContent = (s.cap ? s.cap + " · " : "") + "Passo " + (i + 1) + " di " + S.length;
    $("now-title").textContent = s.t;
    $("now-text").textContent = s.x;
    const ul = $("now-list");
    if (s.lista) { ul.innerHTML = s.lista.map(v => `<li>${v}</li>`).join(""); ul.hidden = false; } else ul.hidden = true;
    const tr = $("now-trucco");
    if (s.trucco) { tr.innerHTML = "💡 <b>Trucco:</b> " + s.trucco; tr.hidden = false; } else tr.hidden = true;
    fumetto(s.fumetto || "");
    $("btn-prev").disabled = i === 0; $("btn-next").disabled = i === S.length - 1;
    $("btn-play").textContent = auto ? "⏸ Pausa" : "▶ Guarda tutto";
    document.querySelectorAll("#steplist button").forEach(b => { const k = +b.dataset.i; b.classList.toggle("active", k === i); b.classList.toggle("done", k < i); });
    const att = document.querySelector("#steplist button.active"); if (att) att.scrollIntoView({ block: "nearest", behavior: "smooth" });
    document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.cap === s.cap)));
    document.body.classList.toggle("festa", i === S.length - 1);
  }

  async function vai(i, conAuto) {
    i = Math.max(0, Math.min(S.length - 1, i));
    const my = ++tok; cur = i; auto = !!conAuto;
    if (synth) synth.cancel();
    aggiornaUI(i);
    // riavvolge: rimette la scena come all'inizio e rifà in un attimo i passi precedenti
    veloce = true;
    try { ripristina(); if (opts.azzera) opts.azzera(); for (let k = 0; k < i; k++) if (S[k].fai) await S[k].fai(); }
    catch (e) { if (e !== CANCEL) console.error("passo", e); }
    veloce = false;
    if (my !== tok) return;
    inquadra(S[i].cam);
    const voce = parla(S[i].v || (S[i].t + ". " + S[i].x + (S[i].trucco ? " Trucco: " + S[i].trucco : "")));
    voce.catch(() => {});
    try { if (S[i].fai) await S[i].fai(); await voce; }
    catch (e) { if (e !== CANCEL) console.error("passo", e); return; }
    if (my !== tok) return;
    if (auto) {
      if (i < S.length - 1) { try { await wait(900); } catch (e) { return; } vai(i + 1, true); }
      else { auto = false; aggiornaUI(i); }
    }
  }

  function costruisciLista() {
    const ol = $("steplist"); let capo = null, html = "";
    S.forEach((s, i) => {
      if (s.cap && s.cap !== capo) { capo = s.cap; html += `<li class="capo">${s.cap}</li>`; }
      html += `<li><button type="button" data-i="${i}"><span>${i + 1}</span>${s.t}</button></li>`;
    });
    ol.innerHTML = html;
    ol.addEventListener("click", e => { const b = e.target.closest("button"); if (b) vai(+b.dataset.i); });
    const caps = [...new Set(S.map(s => s.cap).filter(Boolean))];
    const tabs = $("tabs");
    if (caps.length < 2) { tabs.hidden = true; return; }
    tabs.innerHTML = caps.map(c => `<button type="button" role="tab" data-cap="${c}">${c}</button>`).join("");
    tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) vai(S.findIndex(s => s.cap === b.dataset.cap)); });
  }

  /* ---------------- avvio ---------------- */
  function avvia(o) {
    opts = o;
    costruisciPagina(o);
    if (synth) { scegliVoce(); synth.onvoiceschanged = scegliVoce; }
    $("btn-voce").addEventListener("click", () => { voceOn = !voceOn; $("btn-voce").setAttribute("aria-pressed", String(voceOn)); $("btn-voce").textContent = (voceOn ? "🔊" : "🔇") + " Voce"; if (!voceOn && synth) synth.cancel(); });
    $("btn-prev").addEventListener("click", () => vai(cur - 1));
    $("btn-next").addEventListener("click", () => vai(cur + 1));
    $("btn-ripeti").addEventListener("click", () => vai(cur, auto));
    $("btn-play").addEventListener("click", () => { if (auto) { auto = false; aggiornaUI(cur); } else vai(cur === S.length - 1 ? 0 : cur, true); });
    document.addEventListener("keydown", e => { if (e.target.closest("input,textarea")) return; if (e.key === "ArrowRight") vai(cur + 1); if (e.key === "ArrowLeft") vai(cur - 1); });

    if (!window.BABYLON) { $("loading").textContent = "La grafica 3D non si è caricata: ricarica la pagina."; return; }
    const canvas = $("c");
    engine = new BABYLON.Engine(canvas, true, { stencil: true, antialias: true });
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
    scene = new BABYLON.Scene(engine);
    scene.clearColor = BABYLON.Color4.FromHexString((o.cielo || "#cfe3f0") + "ff");
    scene.ambientColor = new BABYLON.Color3(.3, .3, .3);
    const c0 = o.camera;
    cam = new BABYLON.ArcRotateCamera("cam", c0[0], c0[1], c0[2], V3(...c0[3]), scene);
    cam.attachControl(canvas, true); cam.minZ = .08; cam.maxZ = 150;
    cam.lowerRadiusLimit = o.zoomMin || .3; cam.upperRadiusLimit = o.zoomMax || 30;
    cam.lowerBetaLimit = .15; cam.upperBetaLimit = 1.52; cam.wheelDeltaPercentage = .01; cam.pinchDeltaPercentage = .004; cam.panningSensibility = 0;
    const hemi = new BABYLON.HemisphericLight("h", V3(.1, 1, -.3), scene); hemi.intensity = .6; hemi.groundColor = new BABYLON.Color3(.42, .4, .38); hemi.specular = new BABYLON.Color3(.08, .08, .08);
    const sole = new BABYLON.DirectionalLight("sole", V3(.4, -1, .55), scene); sole.position = V3(-6, 12, -8); sole.intensity = 1.2; sole.diffuse = new BABYLON.Color3(1, .97, .92);
    sg = new BABYLON.ShadowGenerator(2048, sole);
    if (engine.webGLVersion >= 2) { sg.usePercentageCloserFiltering = true; sg.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM; } else sg.usePoissonSampling = true;
    sg.bias = .0015; sg.normalBias = .02; sole.autoCalcShadowZBounds = true;

    stellaT = tex("stella", 64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(30, 2, 4, 60); c.fillRect(2, 30, 60, 4); });
    stellaT.hasAlpha = true;
    brillaPS = particelle("brilla", 300, new BABYLON.Color4(1, .95, .6, 1), new BABYLON.Color4(.7, .9, 1, 1));
    Object.assign(brillaPS, { minSize: .03, maxSize: .09, minLifeTime: .5, maxLifeTime: 1.1, gravity: V3(0, .4, 0), direction1: V3(-.3, .6, -.3), direction2: V3(.3, 1.2, .3), minEmitPower: .1, maxEmitPower: .4 });
    spruzzoPS = particelle("spruzzo", 500, new BABYLON.Color4(.85, .95, 1, .7), new BABYLON.Color4(.7, .85, 1, .5));
    Object.assign(spruzzoPS, { minSize: .012, maxSize: .035, minLifeTime: .3, maxLifeTime: .7, gravity: V3(0, -1.2, 0), minEmitPower: .9, maxEmitPower: 1.8 });
    spruzzoPS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
    acquaPS = particelle("acqua", 1500, new BABYLON.Color4(.7, .85, 1, .85), new BABYLON.Color4(.55, .75, 1, .7));
    Object.assign(acquaPS, { minSize: .01, maxSize: .025, minLifeTime: .25, maxLifeTime: .45, gravity: V3(0, -6, 0), minEmitPower: .3, maxEmitPower: .6 });
    acquaPS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;

    try {
      const pp = new BABYLON.DefaultRenderingPipeline("pp", true, scene, [cam]);
      pp.samples = 4; pp.fxaaEnabled = true; pp.imageProcessingEnabled = true;
      pp.imageProcessing.toneMappingEnabled = true; pp.imageProcessing.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
      pp.imageProcessing.exposure = 1.25; pp.imageProcessing.contrast = 1.1; pp.imageProcessing.vignetteEnabled = true; pp.imageProcessing.vignetteWeight = 1;
    } catch (e) {}

    S = o.costruisci(api) || [];
    fotografa();
    costruisciLista();
    engine.runRenderLoop(() => scene.render());
    const adatta = () => { engine.resize(); cam.fovMode = engine.getAspectRatio(cam) < 1 ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED; };
    new ResizeObserver(adatta).observe(canvas.parentElement); adatta();
    scene.executeWhenReady(() => {
      $("loading").hidden = true;
      if (o.primaDiIniziare) o.primaDiIniziare(() => vai(0)); else vai(0);
    });
  }

  // le 4 persone che si possono scegliere (uguali in tutti i reparti)
  const PERSONE = [
    { id: "maria", nome: "Maria", info: "45 anni, precisa", o: { pelle: "#E9BE9A", capelli: "#4A2E1E", stile: "lunghi", maglia: "#8E2F45", maniche: "lunghe", pantaloni: "#2F4E7A", scarpe: "#EDEDED", altezza: .88 }, vel: 1.3 },
    { id: "giulia", nome: "Giulia", info: "20 anni, velocissima", o: { pelle: "#F2CDB0", capelli: "#D9B36A", stile: "coda", maglia: "#3FA7A0", pantaloni: "#222428", scarpe: "#FFFFFF", altezza: .9 }, vel: 1.5 },
    { id: "luca", nome: "Luca", info: "40 anni, forte", o: { pelle: "#C99171", capelli: "#1E1814", stile: "corti", barba: true, maglia: "#2F5D8A", pantaloni: "#6B6F75", scarpe: "#3A2A20", altezza: .96, labbra: "#9a5a4e" }, vel: 1.35 },
    { id: "rosa", nome: "Nonna Rosa", info: "72 anni, esperta", o: { pelle: "#EEC7AA", capelli: "#E4E1DC", stile: "raccolti", occhiali: true, gonna: "#5B4A6E", maglia: "#9C7BB8", maniche: "lunghe", pantaloni: "#5B4A6E", scarpe: "#4A3A30", altezza: .84 }, vel: 1.05 }
  ];
  function personaScelta() { try { const s = localStorage.getItem("ed-pulizie-persona"); return PERSONE.find(d => d.id === s) || PERSONE[0]; } catch (e) { return PERSONE[0]; } }
  function ferma() { tok++; auto = false; if (synth) synth.cancel(); if (S.length) aggiornaUI(cur); }
  const api = {
    PERSONE, personaScelta, V3, C3, PI, lerp, ease, CANCEL,
    get scene() { return scene; }, get cam() { return cam; }, get sg() { return sg; }, get veloce() { return veloce; }, get tok() { return tok; }, get auto() { return auto; },
    mat, tex, ombra, box, cil, sfera, capsula, nodo, morbido, macchia, sparisci, compari,
    anim, tw, wait, insieme, brilla, spruzza, acqua, suono,
    unisci, persona, girati, cammina, braccio, strofina, prendi, posa, saluta, fotografa, ripristina, inquadra, fumetto, parla, vai, ferma,
    get passo() { return cur; }
  };
  api.avvia = avvia;
  return api;
})();
