// =====================================================================
//  AUTO REALISTICA - costruisce l'auto 3D con carrozzeria sagomata
//  (profilo laterale arrotondato, passaruota, vetri, montanti, cerchi
//  con razze, fari, griglia, targhe, specchietti, maniglie, interno e
//  omino alla guida). Funziona con three.js r128 e r160.
//
//  Uso:
//    preparaAmbienteAuto(THREE, renderer, scena, luceSole, discoPiattaforma);
//    const auto = costruisciAutoRealistica(THREE, "berlina" | "suv" | "corsa",
//                                          { vernice, faro, fanale, fascio });
// =====================================================================

// ---------- riflessi, ombre e resa dei colori ----------
function preparaAmbienteAuto(THREE, renderer, scena, sole, disco) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  // una "stanza" scura con pannelli luminosi: si riflettono sulla vernice lucida
  const stanza = new THREE.Scene();
  stanza.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30),
    new THREE.MeshBasicMaterial({ color: 0x3a4250, side: THREE.BackSide })));
  const pannello = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [[0, 12, 0, 18, 0.2, 6], [-12, 5, 4, 0.2, 5, 10], [12, 6, -3, 0.2, 4, 12], [0, 4, 13, 10, 4, 0.2]].forEach(p => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(p[3], p[4], p[5]), pannello);
    m.position.set(p[0], p[1], p[2]);
    stanza.add(m);
  });
  // su alcuni telefoni PMREMGenerator non funziona (manca l'estensione grafica):
  // se fallisce l'auto resta senza riflessi ambientali ma si vede lo stesso
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scena.environment = pmrem.fromScene(stanza, 0.03).texture;
  } catch (e) {
    console.warn("Riflessi ambientali non disponibili su questo telefono:", e);
  }

  // ombre morbide sotto l'auto
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (sole) {
    sole.castShadow = true;
    sole.shadow.mapSize.set(1024, 1024);
    const c = sole.shadow.camera;
    c.left = -5; c.right = 5; c.top = 5; c.bottom = -5; c.near = 1; c.far = 30;
    sole.shadow.bias = -0.0005;
  }
  if (disco) disco.receiveShadow = true;
}

// ---------- le misure dei tre modelli (x = avanti, y = su) ----------
const SCHEDE_AUTO = {
  berlina: {
    W: 1.84, sill: 0.24,
    ruota: { r: 0.34, larg: 0.24, xF: 1.38, xR: -1.40, arco: 0.41 },
    // profilo della carrozzeria dal muso (in basso) al retro (in basso)
    corpo: [[2.28, 0.26], [2.34, 0.45], [2.33, 0.62], [2.25, 0.74], [2.02, 0.81], [1.20, 0.88], [0.85, 0.93],
            [-1.40, 0.96], [-1.60, 0.97], [-2.10, 0.94], [-2.29, 0.86], [-2.34, 0.65], [-2.31, 0.40], [-2.22, 0.26]],
    // vetri: attacco parabrezza, inizio tetto, fine tetto, fine lunotto
    vetri: [[0.90, 0.90], [0.05, 1.40], [-0.85, 1.42], [-1.58, 0.94]],
    porte: [0.78, -0.36, -1.32],
    fari:  { x: 2.24, y: 0.72, z: 0.62 }, fanali: { x: -2.30, y: 0.82, z: 0.64 },
    griglia: { x: 2.33, y: 0.52 },
    interno: { xFronte: 0.52, L: 1.9, yBase: 0.56, H: 0.82 },
  },
  suv: {
    W: 1.96, sill: 0.36,
    ruota: { r: 0.42, larg: 0.28, xF: 1.42, xR: -1.42, arco: 0.49 },
    corpo: [[2.24, 0.38], [2.32, 0.60], [2.31, 0.95], [2.20, 1.08], [1.90, 1.15], [0.95, 1.22],
            [-1.90, 1.26], [-2.20, 1.24], [-2.29, 1.00], [-2.30, 0.60], [-2.22, 0.38]],
    vetri: [[1.00, 1.18], [0.32, 1.80], [-1.92, 1.82], [-2.14, 1.22]],
    porte: [0.92, -0.44, -1.62],
    fari:  { x: 2.28, y: 1.00, z: 0.66 }, fanali: { x: -2.29, y: 1.06, z: 0.74 },
    griglia: { x: 2.32, y: 0.80 },
    interno: { xFronte: 0.72, L: 2.6, yBase: 0.86, H: 0.9 },
    barre: true,
  },
  corsa: {
    W: 1.96, sill: 0.16,
    ruota: { r: 0.33, larg: 0.30, xF: 1.50, xR: -1.40, arco: 0.37 },
    corpo: [[2.36, 0.18], [2.43, 0.31], [2.40, 0.44], [2.12, 0.62], [1.20, 0.78], [0.72, 0.80],
            [-1.20, 0.86], [-1.90, 0.90], [-2.25, 0.88], [-2.31, 0.60], [-2.26, 0.30], [-2.15, 0.18]],
    vetri: [[0.76, 0.72], [-0.15, 1.12], [-0.75, 1.12], [-1.55, 0.86]],
    porte: [0.62, -1.10],
    fari:  { x: 2.33, y: 0.49, z: 0.70 }, fanali: { x: -2.29, y: 0.76, z: 0.70 },
    griglia: { x: 2.41, y: 0.30 },
    interno: { xFronte: 0.44, L: 1.3, yBase: 0.34, H: 0.66 },
    alettone: true, pinze: true,
  },
};

function costruisciAutoRealistica(THREE, tipo, m) {
  const s = SCHEDE_AUTO[tipo] || SCHEDE_AUTO.berlina;
  const g = new THREE.Group();

  // ---- materiali di contorno ----
  const vetro   = new THREE.MeshPhysicalMaterial({ color: 0x9fc4dc, metalness: 0, roughness: 0.02,
                    transparent: true, opacity: 0.28, depthWrite: false, clearcoat: 1 });
  const lucido  = new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, metalness: 0.3, roughness: 0.25, clearcoat: 1 });
  const opaco   = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85 });
  const gomma   = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95 });
  const lega    = new THREE.MeshStandardMaterial({ color: 0xd4d9e0, metalness: 1, roughness: 0.22 });
  const cromo   = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08 });
  const targa   = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
  const pinza   = new THREE.MeshStandardMaterial({ color: 0xd8262e, roughness: 0.4 });
  const sedile  = new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.8 });
  const plancia = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.7 });
  const pelle   = new THREE.MeshStandardMaterial({ color: 0xf1c9a8, roughness: 0.7 });
  const maglia  = new THREE.MeshStandardMaterial({ color: 0xff8a2a, roughness: 0.8 });
  const capelli = new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.9 });

  function metti(geo, mat, x, y, z) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  }
  function box(lx, ly, lz, mat, x, y, z) { return metti(new THREE.BoxGeometry(lx, ly, lz), mat, x, y, z); }
  function estrudi(forma, larghezza, bevel, mat, z) {
    const geo = new THREE.ExtrudeGeometry(forma, {
      depth: larghezza - 2 * bevel, bevelEnabled: true, bevelThickness: bevel,
      bevelSize: bevel * 0.7, bevelSegments: 5, curveSegments: 32,
    });
    geo.translate(0, 0, -(larghezza - 2 * bevel) / 2 + (z || 0));
    return metti(geo, mat, 0, 0, 0);
  }

  // ---- CARROZZERIA: profilo laterale con i passaruota ----
  const R = s.ruota;
  const forma = new THREE.Shape();
  forma.moveTo(s.corpo[0][0], s.corpo[0][1]);
  for (let i = 1; i < s.corpo.length; i++) forma.lineTo(s.corpo[i][0], s.corpo[i][1]);
  // sotto, da dietro verso davanti, con i due archi sopra le ruote
  const yb = s.corpo[s.corpo.length - 1][1];
  [R.xR, R.xF].forEach(xc => {
    forma.lineTo(xc - R.arco, yb);
    forma.lineTo(xc - R.arco, R.r);
    forma.absarc(xc, R.r, R.arco, Math.PI, 0, true);
    forma.lineTo(xc + R.arco, yb);
  });
  forma.lineTo(s.corpo[0][0], s.corpo[0][1]);
  estrudi(forma, s.W, 0.09, m.vernice);

  // fascia scura in basso (minigonne) e paraurti
  box(Math.abs(R.xF - R.xR) - 2 * R.arco - 0.1, 0.07, s.W + 0.01, opaco, (R.xF + R.xR) / 2, yb + 0.04, 0);
  box(0.12, 0.1, s.W * 0.86, opaco, s.corpo[0][0] + 0.02, yb + 0.06, 0);
  box(0.12, 0.1, s.W * 0.86, opaco, s.corpo[s.corpo.length - 1][0] - 0.02, yb + 0.06, 0);

  // ---- VETRI + TETTO + MONTANTI ----
  const V = s.vetri;
  const largVetri = s.W * 0.86;
  const formaVetri = new THREE.Shape();
  formaVetri.moveTo(V[0][0], V[0][1] - 0.05);
  V.slice(1).forEach(p => formaVetri.lineTo(p[0], p[1]));
  formaVetri.lineTo(V[3][0], V[3][1] - 0.05);
  const pezzoVetri = estrudi(formaVetri, largVetri, 0.05, vetro);

  // tetto nel colore dell'auto
  const formaTetto = new THREE.Shape();
  formaTetto.moveTo(V[1][0] - 0.02, V[1][1] - 0.02);
  formaTetto.lineTo(V[2][0] + 0.02, V[2][1] - 0.02);
  formaTetto.lineTo(V[2][0] + 0.05, V[2][1] + 0.02);
  formaTetto.lineTo(V[1][0] - 0.05, V[1][1] + 0.02);
  estrudi(formaTetto, largVetri + 0.02, 0.02, m.vernice);

  // cornici laterali dei finestrini (montanti neri lucidi) sui due lati
  const cx = (V[0][0] + V[1][0] + V[2][0] + V[3][0]) / 4, cy = (V[0][1] + V[1][1] + V[2][1] + V[3][1]) / 4;
  const cornice = new THREE.Shape();
  cornice.moveTo(V[0][0], V[0][1]); V.slice(1).forEach(p => cornice.lineTo(p[0], p[1]));
  const buco = new THREE.Path();
  const dentro = V.map(p => [cx + (p[0] - cx) * 0.9, cy + (p[1] - cy) * 0.78]);
  buco.moveTo(dentro[0][0], dentro[0][1]); dentro.slice(1).forEach(p => buco.lineTo(p[0], p[1]));
  cornice.holes.push(buco);
  [1, -1].forEach(lato => {
    const geo = new THREE.ExtrudeGeometry(cornice, { depth: 0.025, bevelEnabled: false });
    geo.translate(0, 0, lato > 0 ? largVetri / 2 - 0.005 : -largVetri / 2 - 0.02);
    metti(geo, lucido, 0, 0, 0);
  });
  // montante centrale (fra le porte)
  if (s.porte.length > 2) {
    const xb = s.porte[1];
    const altezza = V[1][1] - V[0][1];
    [1, -1].forEach(l => box(0.08, altezza, 0.03, lucido, xb, V[0][1] + altezza / 2, l * (largVetri / 2 + 0.005)));
  }

  // ---- LINEE DELLE PORTE, MANIGLIE, SPECCHIETTI ----
  const zFianco = s.W / 2 + 0.002;
  const altPorta = V[0][1] - yb - 0.1;
  s.porte.forEach((xp, i) => {
    [1, -1].forEach(l => {
      box(0.012, altPorta, 0.01, opaco, xp, yb + 0.06 + altPorta / 2, l * zFianco);
      if (i < s.porte.length - 1) box(0.16, 0.035, 0.03, cromo, xp - 0.28, V[0][1] - 0.14, l * (zFianco + 0.01));
    });
  });
  [1, -1].forEach(l => {
    box(0.14, 0.1, 0.2, m.vernice, V[0][0] - 0.12, V[0][1] + 0.06, l * (s.W / 2 + 0.08));
    box(0.02, 0.08, 0.16, cromo, V[0][0] - 0.05, V[0][1] + 0.06, l * (s.W / 2 + 0.1));
  });

  // ---- FARI, FANALI, GRIGLIA, TARGHE ----
  // i bordi arrotondati sporgono: fari, fanali, griglia e targhe vanno un po' in fuori
  const F = { x: s.fari.x + 0.08, y: s.fari.y, z: s.fari.z }, T = { x: s.fanali.x - 0.08, y: s.fanali.y, z: s.fanali.z };
  const xMax = Math.max(...s.corpo.map(p => p[0])) + 0.07, xMin = Math.min(...s.corpo.map(p => p[0])) - 0.07;
  [1, -1].forEach(l => {
    box(0.1, 0.12, 0.38, m.faro, F.x, F.y, l * F.z);
    box(0.02, 0.03, 0.4, cromo, F.x + 0.03, F.y - 0.08, l * F.z);
    box(0.1, 0.1, 0.42, m.fanale, T.x, T.y, l * T.z);
    // fascio di luce davanti (si vede solo con le luci accese)
    const cono = metti(new THREE.ConeGeometry(0.7, 2.6, 24, 1, true), m.fascio, F.x + 1.35, F.y - 0.12, l * F.z);
    cono.rotation.z = Math.PI / 2;
  });
  box(0.06, 0.2, s.W * 0.42, lucido, s.griglia.x + 0.07, s.griglia.y, 0);
  for (let i = -2; i <= 2; i++) box(0.07, 0.015, s.W * 0.4, cromo, s.griglia.x + 0.08, s.griglia.y + i * 0.04, 0);
  box(0.02, 0.11, 0.5, targa, xMax, yb + 0.2, 0);
  box(0.02, 0.11, 0.5, targa, xMin, yb + 0.28, 0);

  // ---- EXTRA DEI MODELLI ----
  if (s.barre) [1, -1].forEach(l => box(V[1][0] - V[2][0] - 0.2, 0.05, 0.05, lucido, (V[1][0] + V[2][0]) / 2, V[2][1] + 0.1, l * largVetri * 0.42));
  if (s.alettone) {
    [1, -1].forEach(l => box(0.1, 0.24, 0.06, lucido, -2.0, 1.0, l * 0.6));
    const ala = box(0.42, 0.05, s.W + 0.04, m.vernice, -2.05, 1.13, 0);
    ala.rotation.z = -0.1;
  }

  // ---- RUOTE: pneumatico arrotondato + cerchio con 5 razze ----
  const profilo = [];
  const rIn = R.r * 0.66, mezza = R.larg / 2;
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + i / 12 * Math.PI;
    profilo.push(new THREE.Vector2(rIn + (R.r - rIn) * (0.55 + 0.45 * Math.cos(a)) , Math.sin(a) * mezza));
  }
  profilo.unshift(new THREE.Vector2(rIn, -mezza));
  profilo.push(new THREE.Vector2(rIn, mezza));
  const geoGomma = new THREE.LatheGeometry(profilo, 40);
  const zRuota = s.W / 2 - R.larg / 2 - 0.03;
  [[R.xF, 1], [R.xF, -1], [R.xR, 1], [R.xR, -1]].forEach(([x, l]) => {
    const ruota = new THREE.Group();
    ruota.add(new THREE.Mesh(geoGomma, gomma));
    const canale = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, R.larg * 0.9, 32), lega);
    ruota.add(canale);
    // razze sulla faccia esterna
    for (let k = 0; k < 5; k++) {
      const razza = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, rIn * 1.9), lega);
      razza.position.y = l * mezza * 0.55;
      razza.rotation.y = k / 5 * Math.PI;
      ruota.add(razza);
    }
    const mozzo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), cromo);
    mozzo.position.y = l * mezza * 0.6;
    ruota.add(mozzo);
    if (s.pinze) {
      const pz = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.2), pinza);
      pz.position.set(0, l * mezza * 0.2, rIn * 0.55);
      ruota.add(pz);
    }
    ruota.rotation.x = Math.PI / 2;      // l'asse della ruota va di lato
    ruota.position.set(x, R.r, l * zRuota);
    g.add(ruota);
  });

  // ---- INTERNO: plancia, sedili, volante e omino alla guida ----
  const I = s.interno;
  const k = I.H / 0.75, yB = I.yBase;
  const xSedili = I.xFronte - 0.75 * k;
  const zGuida = s.W * 0.22;
  box(0.3 * k, 0.16 * k, s.W * 0.8, plancia, I.xFronte - 0.05 * k, yB + 0.24 * k, 0);
  [zGuida, -zGuida].forEach(z => {
    box(0.42 * k, 0.1 * k, 0.4 * k, sedile, xSedili, yB + 0.05 * k, z);
    const schienale = box(0.1 * k, 0.55 * k, 0.4 * k, sedile, xSedili - 0.22 * k, yB + 0.32 * k, z);
    schienale.rotation.z = 0.12;
    box(0.08 * k, 0.12 * k, 0.22 * k, sedile, xSedili - 0.27 * k, yB + 0.66 * k, z);  // poggiatesta
  });
  const xDietro = xSedili - 0.75 * k;
  if (xDietro - 0.3 * k > I.xFronte - I.L) {
    box(0.42 * k, 0.1 * k, s.W * 0.7, sedile, xDietro, yB + 0.05 * k, 0);
    box(0.1 * k, 0.5 * k, s.W * 0.7, sedile, xDietro - 0.22 * k, yB + 0.3 * k, 0);
  }
  const volante = metti(new THREE.TorusGeometry(0.12 * k, 0.02 * k, 10, 28), plancia, xSedili + 0.36 * k, yB + 0.38 * k, zGuida);
  volante.rotation.y = Math.PI / 2; volante.rotation.x = 0.35;
  box(0.22 * k, 0.3 * k, 0.28 * k, maglia, xSedili - 0.05 * k, yB + 0.26 * k, zGuida);
  box(0.3 * k, 0.1 * k, 0.26 * k, maglia, xSedili + 0.1 * k, yB + 0.14 * k, zGuida);
  metti(new THREE.SphereGeometry(0.1 * k, 20, 16), pelle, xSedili - 0.03 * k, yB + 0.52 * k, zGuida);
  metti(new THREE.SphereGeometry(0.105 * k, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2), capelli, xSedili - 0.05 * k, yB + 0.54 * k, zGuida);
  [0.1, -0.1].forEach(dz => {
    const b = box(0.34 * k, 0.06 * k, 0.06 * k, pelle, xSedili + 0.17 * k, yB + 0.36 * k, zGuida + dz * k);
    b.rotation.z = 0.12;
  });

  // tutto fa ombra, tranne vetri e fasci di luce
  g.traverse(o => {
    if (o.isMesh && o.material !== vetro && o.material !== m.fascio) { o.castShadow = true; o.receiveShadow = true; }
  });
  return g;
}
