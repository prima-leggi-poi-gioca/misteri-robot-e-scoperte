// Genera le scenette animate (SVG + CSS) per il quiz "Vero o Falso animato".
// Stile: strada vista dall'alto con corsia che scorre, ispirato ai video

function scenaBox(contenutoSvg, vista3d){
  const classe = vista3d ? " vista-3d" : "";
  return `<div class="scena"><svg class="${classe.trim()}" viewBox="0 0 150 150" style="overflow:hidden">${contenutoSvg}</svg></div>`;
}

function scenaVerticale(contenutoSvg){
  return `<div class="scena scena-verticale"><svg viewBox="0 0 180 260" style="overflow:hidden">${contenutoSvg}</svg></div>`;
}

function sfondoVerticale(tipo){
  const incrocio = tipo === "incrocio"
    ? `<rect x="0" y="102" width="180" height="56" fill="#304d57"/>
       <line x1="0" y1="130" x2="180" y2="130" stroke="#e7edf2" stroke-width="2" stroke-dasharray="14 10"/>`
    : "";
  return `
    <rect width="180" height="260" fill="#dff3fa"/>
    <g fill="#22aee5" opacity=".9">
      <circle cx="18" cy="25" r="11"/><circle cx="31" cy="48" r="8"/>
      <circle cx="160" cy="30" r="12"/><circle cx="149" cy="66" r="8"/>
      <circle cx="20" cy="190" r="10"/><circle cx="158" cy="218" r="11"/>
      <circle cx="28" cy="235" r="7"/><circle cx="151" cy="160" r="7"/>
    </g>
    <rect x="52" y="0" width="76" height="260" fill="#304d57"/>
    <line class="riga-mossa" x1="90" y1="-30" x2="90" y2="290" stroke="#e7edf2" stroke-width="3" stroke-dasharray="18 15"/>
    ${incrocio}
  `;
}

// Sfondo stradale riutilizzabile: strada verticale, riga centrale che scorre,
// ciuffi/cespugli ai lati che scorrono verso il basso per dare la sensazione
// di un'auto che avanza in continuazione.
function sfondoStrada(){
  return `
    <rect width="150" height="150" fill="#3a4250"/>
    <rect x="42" y="0" width="66" height="150" fill="#232b36"/>
    <line class="riga-mossa" x1="75" y1="-30" x2="75" y2="180" stroke="#f2d9b0" stroke-width="3" stroke-dasharray="16 16"/>
    <g class="blob-scorri"><rect x="26" y="-10" width="6" height="18" rx="2" fill="#f2c14e"/></g>
    <g class="blob-scorri" style="animation-delay:-1.3s"><rect x="26" y="80" width="6" height="18" rx="2" fill="#f2c14e"/></g>
    <g class="blob-scorri" style="animation-delay:-.6s"><rect x="118" y="20" width="6" height="18" rx="2" fill="#f2c14e"/></g>
    <g class="blob-scorri" style="animation-delay:-1.9s"><rect x="118" y="110" width="6" height="18" rx="2" fill="#f2c14e"/></g>
  `;
}

function autoSvg(colore){
  colore = colore || "#e7ecf3";
  return `
    <ellipse cx="0" cy="22" rx="17" ry="6" fill="#000" opacity=".28"/>
    <rect x="-13" y="-24" width="26" height="48" rx="9" fill="${colore}" stroke="#1c2333" stroke-width="2"/>
    <rect x="-13" y="-4" width="26" height="9" fill="#000" opacity=".12"/>
    <rect x="-10" y="-14" width="20" height="16" rx="3" fill="#8fd0ff"/>
    <rect x="-9" y="4" width="18" height="9" rx="2" fill="#fff" opacity=".18"/>
    <circle cx="-9" cy="-20" r="3.2" fill="#fff6c8"/>
    <circle cx="9" cy="-20" r="3.2" fill="#fff6c8"/>
    <circle cx="-9" cy="20" r="2.6" fill="#e0453c"/>
    <circle cx="9" cy="20" r="2.6" fill="#e0453c"/>
  `;
}

const SCENE = {

  cintura: ()=> scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <circle cx="75" cy="55" r="30" fill="#f2d9b0"/>
    <rect x="52" y="80" width="46" height="55" rx="12" fill="#3a6fb0"/>
    <g class="cintura-mossa">
      <rect x="70" y="20" width="12" height="90" rx="5" fill="#e0453c"/>
    </g>
    <circle cx="97" cy="120" r="6" fill="#1c2333"/>
  `),

  casco: ()=> scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <circle cx="75" cy="95" r="30" fill="#f2d9b0"/>
    <rect x="55" y="118" width="40" height="20" rx="8" fill="#0e2444"/>
    <g class="casco-mosso">
      <circle cx="75" cy="60" r="42" fill="#1b3a6b"/>
      <rect x="45" y="55" width="60" height="18" rx="8" fill="#cfe0f7"/>
    </g>
  `),

  tachimetro: (valore)=>{
    const min = -90;
    const max = -90 + Math.min(valore,150)/150*180;
    return scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <path d="M20 100 A50 50 0 0 1 130 100" fill="none" stroke="#dbe2f0" stroke-width="12"/>
    <path d="M20 100 A50 50 0 0 1 130 100" fill="none" stroke="#f2a33c" stroke-width="12" stroke-dasharray="173" stroke-dashoffset="${173 - (Math.min(valore,150)/150*173)}"/>
    <line class="lancetta-mossa" style="--min:${min}deg;--max:${max}deg" x1="75" y1="100" x2="75" y2="52" stroke="#1c2333" stroke-width="4"/>
    <circle cx="75" cy="100" r="6" fill="#1c2333"/>
    <text x="75" y="128" text-anchor="middle" font-size="15" font-weight="700" font-family="Arial">${valore} km/h</text>
  `);
  },

  alcol: (livello)=>{
    const alt = livello === "zero" ? 6 : (livello === "medio" ? 46 : 82);
    const colore = livello === "zero" ? "#2fae66" : (livello === "medio" ? "#f2a33c" : "#e0453c");
    return scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <path d="M55 12 L95 12 L88 96 L62 96 Z" fill="none" stroke="#1c2333" stroke-width="4"/>
    <g class="livello-mosso">
      <rect x="63" y="${100-alt}" width="24" height="${alt}" fill="${colore}"/>
    </g>
    <rect x="34" y="98" width="82" height="16" rx="4" fill="#1c2333"/>
    <rect x="44" y="114" width="62" height="30" rx="4" fill="#6b7280"/>
    <text x="75" y="134" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Arial">${livello.toUpperCase()}</text>
  `);
  },

  semaforo: (colore, lampeggia)=>{
    // Se "lampeggia" è vero, mostra solo il colore indicato che lampeggia.
    // Altrimenti mostra la sequenza reale rosso -> verde -> giallo -> rosso.
    if(lampeggia){
      const attivo = {rosso:"#e0453c", giallo:"#f2c14e", verde:"#2fae66"}[colore];
      return scenaBox(`
        <rect width="150" height="150" fill="#eef2f8"/>
        <rect x="55" y="20" width="40" height="110" rx="10" fill="#1c2333"/>
        <circle cx="75" cy="45" r="12" fill="${colore==='rosso'?attivo:'#4a4f5c'}" class="${colore==='rosso'?'lampeggia':''}"/>
        <circle cx="75" cy="75" r="12" fill="${colore==='giallo'?attivo:'#4a4f5c'}" class="${colore==='giallo'?'lampeggia':''}"/>
        <circle cx="75" cy="105" r="12" fill="${colore==='verde'?attivo:'#4a4f5c'}" class="${colore==='verde'?'lampeggia':''}"/>
      `);
    }
    return scenaBox(`
      <rect width="150" height="150" fill="#eef2f8"/>
      <rect x="55" y="20" width="40" height="110" rx="10" fill="#1c2333"/>
      <circle cx="75" cy="45" r="12" fill="#e0453c" class="fase-rosso"/>
      <circle cx="75" cy="75" r="12" fill="#f2c14e" class="fase-giallo"/>
      <circle cx="75" cy="105" r="12" fill="#2fae66" class="fase-verde"/>
    `);
  },

  incrocio: ()=> scenaBox(`
    <rect width="150" height="150" fill="#3a4250"/>
    <rect x="60" y="0" width="30" height="150" fill="#232b36"/>
    <rect x="0" y="60" width="150" height="30" fill="#232b36"/>
    <line x1="75" y1="0" x2="75" y2="55" stroke="#f2d9b0" stroke-width="3" stroke-dasharray="10 10"/>
    <line x1="75" y1="95" x2="75" y2="150" stroke="#f2d9b0" stroke-width="3" stroke-dasharray="10 10"/>
    <line x1="0" y1="75" x2="55" y2="75" stroke="#f2d9b0" stroke-width="3" stroke-dasharray="10 10"/>
    <line x1="95" y1="75" x2="150" y2="75" stroke="#f2d9b0" stroke-width="3" stroke-dasharray="10 10"/>
    <g transform="translate(75,150)"><g class="auto-marcia">${autoSvg("#e0453c")}</g></g>
    <g transform="translate(25,75) rotate(90)">${autoSvg("#3a6fb0")}</g>
  `, true),

  rotatoria: ()=> scenaBox(`
    <rect width="150" height="150" fill="#3a4250"/>
    <circle cx="75" cy="75" r="58" fill="none" stroke="#232b36" stroke-width="28"/>
    <circle cx="75" cy="75" r="26" fill="#2fae66"/>
    <g class="gira">
      <g transform="translate(75,17)">${autoSvg("#f2d9b0")}</g>
    </g>
  `, true),

  triangoloEmergenza: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,120)">${autoSvg("#8f97a3")}</g>
    <polygon class="pulsa-lampeggia" points="75,55 95,95 55,95" fill="#f2c14e" stroke="#e0453c" stroke-width="5" style="transform-origin:75px 80px"/>
  `, true),

  segnaleForma: (forma)=>{
    let forma_svg;
    if(forma === "divieto"){
      forma_svg = `<circle cx="0" cy="0" r="30" fill="#fff" stroke="#e0453c" stroke-width="7"/><line x1="-19" y1="-19" x2="19" y2="19" stroke="#e0453c" stroke-width="7"/>`;
    } else if(forma === "obbligo"){
      forma_svg = `<circle cx="0" cy="0" r="30" fill="#1b3a6b" stroke="#0e2444" stroke-width="3"/><path d="M0 -18 L0 18 M-13 6 L0 18 L13 6" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    } else {
      forma_svg = `<polygon points="0,-30 30,26 -30,26" fill="#fff" stroke="#e0453c" stroke-width="7"/><text x="0" y="18" text-anchor="middle" font-size="30" font-weight="800" fill="#1c2333" font-family="Arial">!</text>`;
    }
    return scenaBox(`
      ${sfondoStrada()}
      <g transform="translate(75,150)"><g class="auto-stop">${autoSvg("#f2a33c")}</g></g>
      <g transform="translate(75,40)"><g class="pulsa">${forma_svg}</g></g>
    `, true);
  },

  stop: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,150)"><g class="auto-stop">${autoSvg("#e0453c")}</g></g>
    <polygon points="60,10 90,10 108,28 108,58 90,76 60,76 42,58 42,28" fill="#e0453c" stroke="#7a1e18" stroke-width="3"/>
    <text x="75" y="50" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" font-family="Arial">STOP</text>
  `, true),

  precedenza: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,150)"><g class="auto-stop">${autoSvg("#3a6fb0")}</g></g>
    <g transform="translate(30,40) rotate(90)">${autoSvg("#8f97a3")}</g>
    <polygon points="75,15 100,50 50,50" fill="#fff" stroke="#e0453c" stroke-width="6"/>
  `, true),

  documento: ()=> scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <rect x="35" y="35" width="80" height="80" rx="6" fill="#f2d9b0" stroke="#1c2333" stroke-width="3"/>
    <circle cx="58" cy="65" r="10" fill="#3a6fb0"/>
    <line x1="76" y1="58" x2="102" y2="58" stroke="#1c2333" stroke-width="4"/>
    <line x1="76" y1="72" x2="102" y2="72" stroke="#1c2333" stroke-width="4"/>
    <g class="pagina-mossa">
      <rect x="75" y="35" width="40" height="80" fill="#fff" stroke="#1c2333" stroke-width="2"/>
    </g>
  `),

  retromarcia: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,60) rotate(180)"><g class="auto-retro">${autoSvg("#e7ecf3")}</g></g>
    <path class="onda" d="M75 120 a30 30 0 0 0 0 -60" stroke="#f2a33c" stroke-width="4" fill="none"/>
    <path class="onda" style="animation-delay:.4s" d="M75 120 a30 30 0 0 0 0 -60" stroke="#f2a33c" stroke-width="4" fill="none"/>
  `, true),

  freccia: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,150)"><g class="auto-sorpasso">${autoSvg("#3a6fb0")}</g></g>
    <polygon class="freccia-mossa" points="112,55 132,68 112,81" fill="#f2c14e"/>
  `, true),

  distanza: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,40)">${autoSvg("#e0453c")}</g>
    <g transform="translate(75,110)"><g class="distanza-mossa">${autoSvg("#3a6fb0")}</g></g>
  `, true),

  lineaContinua: ()=> scenaBox(`
    <rect width="150" height="150" fill="#3a4250"/>
    <rect x="42" y="0" width="66" height="150" fill="#232b36"/>
    <line x1="75" y1="0" x2="75" y2="150" stroke="#f2d9b0" stroke-width="3"/>
    <g transform="translate(58,90)"><g class="auto-linea">${autoSvg("#f2a33c")}</g></g>
  `, true),

  pedone: ()=> scenaBox(`
    <rect width="150" height="150" fill="#3a4250"/>
    <rect x="0" y="60" width="150" height="40" fill="#4a5261"/>
    <rect x="10" y="65" width="10" height="30" fill="#e9edf0"/>
    <rect x="34" y="65" width="10" height="30" fill="#e9edf0"/>
    <rect x="58" y="65" width="10" height="30" fill="#e9edf0"/>
    <rect x="82" y="65" width="10" height="30" fill="#e9edf0"/>
    <rect x="106" y="65" width="10" height="30" fill="#e9edf0"/>
    <rect x="130" y="65" width="10" height="30" fill="#e9edf0"/>
    <g transform="translate(75,55)">
      <g class="pedone-cammina">
        <circle cx="0" cy="0" r="9" fill="#f2d9b0"/>
        <rect x="-8" y="10" width="16" height="24" rx="4" fill="#f2a33c"/>
        <rect class="passo1" x="-7" y="32" width="6" height="20" fill="#1c2333"/>
        <rect class="passo2" x="1" y="32" width="6" height="20" fill="#1c2333"/>
      </g>
    </g>
  `, true),

  divietoSostaFermata: (soloSosta)=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,120)"><g class="${soloSosta ? 'auto-retro' : 'auto-marcia'}">${autoSvg("#8f97a3")}</g></g>
    <circle cx="75" cy="35" r="24" fill="#fff" stroke="#e0453c" stroke-width="5"/>
    <rect x="63" y="26" width="24" height="16" rx="3" fill="#1b3a6b"/>
    ${soloSosta ? "" : `<line x1="58" y1="18" x2="92" y2="52" stroke="#e0453c" stroke-width="5"/>`}
  `, true),

  telefono: ()=> scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <g class="telefono-mosso">
      <rect x="55" y="45" width="40" height="80" rx="8" fill="#1c2333"/>
      <rect x="60" y="53" width="30" height="55" fill="#8fd0ff"/>
      <circle cx="75" cy="115" r="4" fill="#fff"/>
    </g>
    <path class="onda" d="M40 85 a35 35 0 0 1 0 -20" stroke="#f2a33c" stroke-width="4" fill="none"/>
    <path class="onda" style="animation-delay:.4s" d="M110 85 a35 35 0 0 0 0 -20" stroke="#f2a33c" stroke-width="4" fill="none"/>
  `),

  galleria: ()=> scenaBox(`
    <rect width="150" height="150" fill="#232b36"/>
    <path d="M15 150 L15 70 Q75 10 135 70 L135 150 Z" fill="#4a4f5c"/>
    <rect class="lampeggia" x="45" y="90" width="16" height="30" rx="4" fill="#f2c14e"/>
    <rect class="lampeggia" style="animation-delay:.3s" x="89" y="90" width="16" height="30" rx="4" fill="#f2c14e"/>
    <g transform="translate(75,150)"><g class="auto-marcia">${autoSvg("#e7ecf3")}</g></g>
  `, true),

  nebbia: ()=> scenaBox(`
    ${sfondoStrada()}
    <g transform="translate(75,150)"><g class="auto-marcia">${autoSvg("#f2a33c")}</g></g>
    <rect class="nebbia-mossa" x="-20" y="20" width="190" height="18" fill="#c9d2de" opacity=".75"/>
    <rect class="nebbia-mossa" style="animation-delay:.3s" x="-20" y="60" width="190" height="18" fill="#c9d2de" opacity=".8"/>
    <rect class="nebbia-mossa" style="animation-delay:.6s" x="-20" y="105" width="190" height="18" fill="#c9d2de" opacity=".75"/>
  `, true),

  pannelloVariabile: ()=> scenaBox(`
    <rect width="150" height="150" fill="#eef2f8"/>
    <rect x="15" y="50" width="120" height="55" rx="6" fill="#1c2333"/>
    <polygon class="freccia-mossa" points="55,60 55,95 100,77" fill="#f2c14e"/>
  `),

  codaEmergenza: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <rect x="113" y="0" width="15" height="260" fill="#3f606b"/>
    <line x1="113" y1="0" x2="113" y2="260" stroke="#fff" stroke-width="2"/>
    <g transform="translate(72,48) scale(.55)">${autoSvg("#b8c4cf")}</g>
    <g transform="translate(104,82) scale(.55)">${autoSvg("#e7ecf3")}</g>
    <g transform="translate(72,122) scale(.55)">${autoSvg("#8f97a3")}</g>
    <g transform="translate(102,165) scale(.55)">${autoSvg("#f2a33c")}</g>
    <g transform="translate(72,210) scale(.55)">${autoSvg("#b8c4cf")}</g>
    <g transform="translate(120,245) scale(.55)"><g class="corsia-emergenza">${autoSvg("#e0453c")}</g></g>
    <text x="121" y="18" text-anchor="middle" font-size="8" font-weight="800" fill="#fff">EMERGENZA</text>
  `),

  immissioneDestra: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <path d="M180 220 C135 212 125 190 106 158" fill="none" stroke="#304d57" stroke-width="38"/>
    <path d="M180 220 C135 212 125 190 106 158" fill="none" stroke="#e7edf2" stroke-width="2" stroke-dasharray="13 10"/>
    <g transform="translate(73,104) scale(.58)">${autoSvg("#e7ecf3")}</g>
    <g transform="translate(174,220) scale(.58) rotate(-35)"><g class="auto-immissione">${autoSvg("#23aee5")}</g></g>
    <polygon points="144,181 158,201 130,201" fill="#fff" stroke="#e0453c" stroke-width="4"/>
  `),

  obbligoDestra: ()=> scenaVerticale(`
    ${sfondoVerticale("incrocio")}
    <g class="auto-stop" transform="translate(90,245) scale(.58)">${autoSvg("#e7ecf3")}</g>
    <g transform="translate(138,78)">
      <rect x="-3" y="20" width="6" height="42" fill="#7a8792"/>
      <circle cx="0" cy="0" r="20" fill="#1769aa" stroke="#fff" stroke-width="3"/>
      <path d="M-9 0 H8 M2 -7 L10 0 L2 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path class="freccia-mossa" d="M90 176 Q91 130 133 130" fill="none" stroke="#f2c14e" stroke-width="5"/>
  `),

  semaforoRossoStrada: ()=> scenaVerticale(`
    ${sfondoVerticale("incrocio")}
    <line x1="52" y1="170" x2="128" y2="170" stroke="#fff" stroke-width="6"/>
    <g transform="translate(90,215) scale(.58)"><g class="auto-bloccata">${autoSvg("#e7ecf3")}</g></g>
    <g transform="translate(144,110)">
      <rect x="-3" y="25" width="6" height="50" fill="#667785"/>
      <rect x="-12" y="-25" width="24" height="58" rx="6" fill="#172832"/>
      <circle class="lampeggia" cx="0" cy="-14" r="7" fill="#e0453c"/>
      <circle cx="0" cy="3" r="7" fill="#5b5f64"/>
      <circle cx="0" cy="20" r="7" fill="#315c47"/>
    </g>
  `),

  incidente: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <g transform="translate(79,116) rotate(22) scale(.62)">${autoSvg("#e7ecf3")}</g>
    <g transform="translate(103,107) rotate(-25) scale(.62)">${autoSvg("#e0453c")}</g>
    <g class="pulsa" style="transform-origin:90px 112px">
      <path d="M90 72 L97 94 L120 88 L103 106 L121 121 L98 116 L92 139 L85 117 L62 124 L78 106 L60 92 L83 96 Z"
        fill="#f2c14e" stroke="#fff" stroke-width="3"/>
    </g>
    <g transform="translate(144,48)">
      <rect x="-3" y="28" width="6" height="45" fill="#667785"/>
      <rect x="-26" y="-10" width="52" height="42" rx="4" fill="#e0453c" stroke="#fff" stroke-width="3"/>
      <text x="0" y="16" text-anchor="middle" font-size="24" fill="#fff">!</text>
    </g>
  `),

  passaggioLivello: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <rect x="43" y="78" width="94" height="32" fill="#8a7464"/>
    <line x1="43" y1="84" x2="137" y2="84" stroke="#d9d9d9" stroke-width="5"/>
    <line x1="43" y1="104" x2="137" y2="104" stroke="#d9d9d9" stroke-width="5"/>
    <g class="barriera-mobile" style="transform-origin:45px 124px">
      <rect x="42" y="120" width="92" height="8" rx="3" fill="#fff" stroke="#e0453c" stroke-width="3"/>
    </g>
    <g class="auto-stop" transform="translate(90,210) scale(.58)">${autoSvg("#e7ecf3")}</g>
    <circle class="lampeggia" cx="38" cy="143" r="8" fill="#e0453c"/>
  `),

  scuolabus: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <g transform="translate(94,92)"><g class="bus-fermo">
        <rect x="-23" y="-48" width="46" height="96" rx="8" fill="#f2a33c" stroke="#172832" stroke-width="3"/>
        <rect x="-17" y="-37" width="34" height="24" rx="3" fill="#8fd0ff"/>
        <rect x="-17" y="-6" width="34" height="34" fill="#ffd45a"/>
        <circle cx="-15" cy="40" r="5" fill="#1c2333"/><circle cx="15" cy="40" r="5" fill="#1c2333"/>
        <text x="0" y="18" text-anchor="middle" font-size="8" font-weight="800">SCUOLA</text>
    </g></g>
    <g transform="translate(90,152)"><g class="pedone-cammina">
        <circle cx="0" cy="0" r="7" fill="#f2d9b0"/>
        <rect x="-6" y="8" width="12" height="18" rx="3" fill="#e0453c"/>
        <line x1="-3" y1="25" x2="-8" y2="39" stroke="#172832" stroke-width="4"/>
        <line x1="3" y1="25" x2="8" y2="39" stroke="#172832" stroke-width="4"/>
    </g></g>
  `),

  ecoGuida: ()=> scenaVerticale(`
    ${sfondoVerticale()}
    <g transform="translate(90,205) scale(.65)"><g class="auto-marcia">${autoSvg("#2fae66")}</g></g>
    <g class="nebbia-mossa" opacity=".45">
      <circle cx="72" cy="236" r="7" fill="#93a1ad"/>
      <circle cx="58" cy="244" r="5" fill="#93a1ad"/>
    </g>
    <path d="M142 45 A52 52 0 0 0 90 16" fill="none" stroke="#2fae66" stroke-width="8" stroke-linecap="round"/>
    <polygon points="88,8 104,18 88,27" fill="#2fae66"/>
    <text x="142" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="#176044">ECO</text>
  `),
};
