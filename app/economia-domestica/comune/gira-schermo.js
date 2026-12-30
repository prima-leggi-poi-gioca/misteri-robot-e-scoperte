/* Tasto "Gira schermo" per il telefono.
   Molti filmati sono girati in orizzontale: tenendo il telefono dritto (verticale)
   si vedono piccoli, con bande nere sopra e sotto. Con questo tasto il contenuto
   della pagina si gira di 90 gradi e riempie tutto lo schermo, senza dover
   girare davvero il telefono (utile anche se la rotazione automatica e' spenta).
   Il tasto stesso resta sempre dritto e cliccabile, perche' vive fuori dal
   contenitore che viene girato.
   La scelta (girato/normale) resta la stessa passando da una pagina all'altra,
   cosi' non serve premere il tasto di nuovo a ogni cambio pagina. */
(function () {
  "use strict";
  var CHIAVE_STATO = "ed-schermo-ruotato";
  var CHIAVE_SUGGERIMENTO = "ed-gira-suggerimento-visto";

  function pronto(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function leggi(chiave) {
    try { return sessionStorage.getItem(chiave); } catch (e) { return null; }
  }
  function scrivi(chiave, valore) {
    try { sessionStorage.setItem(chiave, valore); } catch (e) {}
  }

  pronto(function () {
    if (document.getElementById("ed-gira-btn")) return; // gia' presente

    // tutto il contenuto della pagina finisce in questo contenitore, cosi' il
    // tasto (che resta fuori) non viene girato insieme al resto
    var wrap = document.createElement("div");
    wrap.id = "ed-rotazione-wrap";
    var figlio = document.body.firstChild;
    while (figlio) {
      var prossimo = figlio.nextSibling;
      wrap.appendChild(figlio);
      figlio = prossimo;
    }
    document.body.appendChild(wrap);

    var stile = document.createElement("style");
    stile.textContent =
      "#ed-rotazione-wrap{height:100%;transition:transform .35s ease}" +
      "body.ed-schermo-ruotato{margin:0!important;overflow:hidden!important;background:#000}" +
      "body.ed-schermo-ruotato #ed-rotazione-wrap{position:fixed!important;top:100%;left:0;" +
      "width:100vh;height:100vw;transform:rotate(-90deg);transform-origin:left top;" +
      "overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch}" +
      // da girato lo schermo e' largo quanto l'altezza del telefono: di solito piu' di 900px,
      // quindi si puo' mostrare il layout "da computer" con la barra laterale a fianco
      // invece di quello impilato pensato per lo schermo stretto del telefono in verticale.
      "body.ed-schermo-ruotato #app{grid-template-columns:minmax(0,1fr) 410px!important;" +
      "grid-template-rows:none!important;height:100%!important}" +
      "#ed-gira-btn{position:fixed;" +
      "bottom:calc(14px + env(safe-area-inset-bottom, 0px));" +
      "right:calc(14px + env(safe-area-inset-right, 0px));z-index:99999;" +
      "background:rgba(20,20,25,.72);color:#fff;border:1.5px solid rgba(255,255,255,.55);" +
      "border-radius:999px;padding:10px 16px;font-size:14px;font-family:'Segoe UI',Arial,sans-serif;" +
      "font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35);" +
      "display:flex;align-items:center;gap:8px;line-height:1}" +
      "#ed-gira-suggerimento{position:fixed;bottom:calc(58px + env(safe-area-inset-bottom, 0px));" +
      "right:calc(14px + env(safe-area-inset-right, 0px));z-index:99999;max-width:210px;" +
      "background:#fff;color:#14120a;font-size:13px;line-height:1.4;padding:10px 14px;" +
      "border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.3);font-family:'Segoe UI',Arial,sans-serif}";
    document.head.appendChild(stile);

    var bottone = document.createElement("button");
    bottone.id = "ed-gira-btn";
    bottone.type = "button";
    bottone.setAttribute("aria-label", "Gira lo schermo per vedere meglio la scena");
    bottone.innerHTML = "🔄 <span>Gira schermo</span>";
    document.body.appendChild(bottone);

    function aggiornaTesto() {
      var acceso = document.body.classList.contains(CHIAVE_STATO);
      bottone.querySelector("span").textContent = acceso ? "Schermo normale" : "Gira schermo";
      bottone.setAttribute("aria-pressed", acceso ? "true" : "false");
    }

    function giaOrizzontale() {
      return window.matchMedia && window.matchMedia("(orientation: landscape)").matches;
    }

    function imposta(acceso) {
      document.body.classList.toggle(CHIAVE_STATO, acceso);
      scrivi(CHIAVE_STATO, acceso ? "1" : "0");
      aggiornaTesto();
    }

    // se il telefono e' gia' girato di suo, il tasto non serve
    function aggiornaVisibilita() {
      bottone.style.display = giaOrizzontale() ? "none" : "flex";
      if (giaOrizzontale()) imposta(false);
      aggiornaTesto();
    }

    bottone.addEventListener("click", function () {
      togliSuggerimento();
      imposta(!document.body.classList.contains(CHIAVE_STATO));
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }
    });

    // piccolo suggerimento la prima volta, cosi' chi non lo nota lo scopre
    var suggerimento = null;
    function togliSuggerimento() {
      if (suggerimento) { suggerimento.remove(); suggerimento = null; }
    }
    function mostraSuggerimentoSeUtile() {
      if (giaOrizzontale() || leggi(CHIAVE_SUGGERIMENTO) === "1") return;
      if (!document.querySelector("video")) return; // niente video, niente suggerimento
      suggerimento = document.createElement("div");
      suggerimento.id = "ed-gira-suggerimento";
      suggerimento.textContent = "Prova questo tasto: gira il video a schermo intero senza girare il telefono.";
      document.body.appendChild(suggerimento);
      scrivi(CHIAVE_SUGGERIMENTO, "1");
      setTimeout(togliSuggerimento, 6000);
    }

    window.addEventListener("resize", aggiornaVisibilita);
    window.addEventListener("orientationchange", aggiornaVisibilita);

    // riprendo la scelta fatta nella pagina precedente
    if (leggi(CHIAVE_STATO) === "1" && !giaOrizzontale()) imposta(true);
    aggiornaVisibilita();
    mostraSuggerimentoSeUtile();
  });
})();

