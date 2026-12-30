// Motore comune per allenamenti, ripasso errori e simulazione d'esame.
function avviaQuiz(domande, opzioni){
  opzioni = opzioni || {};
  const contenitore = document.getElementById("quiz");
  if(!contenitore) return;

  if(!Array.isArray(domande) || domande.length === 0){
    contenitore.innerHTML = `
      <div class="card risultato">
        <div class="msg">Qui non c'è niente da ripassare: ottimo lavoro!</div>
        <div class="azioni"><a class="secondario" href="index.html">Torna al menu</a></div>
      </div>`;
    return;
  }

  let indice = 0;
  let corrette = 0;
  let concluso = false;
  const risposteDate = [];
  const iniziatoAlle = Date.now();
  const durataMassima = Number(opzioni.durataSecondi || 0);
  let secondiRimasti = durataMassima;
  let timer = null;

  function formatoTempo(secondi){
    const minuti = Math.floor(Math.max(0, secondi) / 60);
    const resto = Math.max(0, secondi) % 60;
    return `${String(minuti).padStart(2,"0")}:${String(resto).padStart(2,"0")}`;
  }

  function avviaTimer(){
    if(!durataMassima || timer) return;
    timer = setInterval(()=>{
      secondiRimasti--;
      const orologio = document.getElementById("timerQuiz");
      if(orologio){
        orologio.textContent = formatoTempo(secondiRimasti);
        orologio.classList.toggle("urgente", secondiRimasti <= 120);
      }
      if(secondiRimasti <= 0){
        clearInterval(timer);
        timer = null;
        disegnaRisultato(true);
      }
    }, 1000);
  }

  function disegnaDomanda(){
    const d = domande[indice];
    contenitore.innerHTML = "";

    const card = document.createElement("div");
    card.className = "card";

    const avanzamento = document.createElement("div");
    avanzamento.className = "avanzamento";
    avanzamento.innerHTML = `
      <div class="barra-esterna" role="progressbar" aria-label="Avanzamento del quiz"
        aria-valuemin="0" aria-valuemax="${domande.length}" aria-valuenow="${indice + 1}">
        <div class="barra-interna" style="width:${((indice + 1)/domande.length)*100}%"></div>
      </div>
      <div class="contatore">${indice+1} / ${domande.length}</div>
      ${durataMassima ? `<div class="timer" id="timerQuiz" aria-live="polite">${formatoTempo(secondiRimasti)}</div>` : ""}
    `;
    card.appendChild(avanzamento);

    const categoria = document.createElement("div");
    categoria.className = "categoria";
    categoria.textContent = d.categoria || opzioni.titolo || "Quiz";
    card.appendChild(categoria);

    const riquadro = document.createElement("div");
    riquadro.className = "domanda-riquadro" + (d.icona ? "" : " centrato");
    if(d.icona){
      const iconaBox = document.createElement("div");
      iconaBox.className = "icona";
      iconaBox.innerHTML = d.icona;
      iconaBox.setAttribute("aria-hidden", "true");
      riquadro.appendChild(iconaBox);
    }
    const testo = document.createElement("div");
    testo.className = "testo";
    testo.textContent = d.domanda;
    riquadro.appendChild(testo);
    card.appendChild(riquadro);

    const risposte = document.createElement("div");
    risposte.className = "risposte";
    const btnVero = document.createElement("button");
    btnVero.type = "button";
    btnVero.textContent = "VERO";
    btnVero.setAttribute("aria-label", "Rispondi vero, tasto V");
    const btnFalso = document.createElement("button");
    btnFalso.type = "button";
    btnFalso.textContent = "FALSO";
    btnFalso.setAttribute("aria-label", "Rispondi falso, tasto F");
    risposte.appendChild(btnVero);
    risposte.appendChild(btnFalso);
    card.appendChild(risposte);

    const feedback = document.createElement("div");
    feedback.className = "feedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    card.appendChild(feedback);

    const piede = document.createElement("div");
    piede.className = "piede";
    const btnAvanti = document.createElement("button");
    btnAvanti.type = "button";
    btnAvanti.textContent = (indice === domande.length-1) ? "Vedi il risultato" : "Prossima domanda";
    btnAvanti.disabled = true;
    piede.appendChild(btnAvanti);
    card.appendChild(piede);

    let rispostaRegistrata = false;
    function rispondi(valoreScelto){
      if(rispostaRegistrata) return;
      rispostaRegistrata = true;
      btnVero.disabled = true;
      btnFalso.disabled = true;
      const giusta = valoreScelto === d.risposta;
      (valoreScelto ? btnVero : btnFalso).classList.add(giusta ? "corretta" : "sbagliata");
      if(!giusta) (d.risposta ? btnVero : btnFalso).classList.add("corretta");
      feedback.classList.add("mostra", giusta ? "ok" : "no");
      feedback.textContent = (giusta ? "Esatto! " : "Risposta sbagliata. ") + (d.spiegazione || "");
      if(giusta) corrette++;
      risposteDate.push({ domanda: d, dataUtente: valoreScelto, giusta });
      btnAvanti.disabled = false;
      btnAvanti.focus();
    }

    btnVero.addEventListener("click", ()=>rispondi(true));
    btnFalso.addEventListener("click", ()=>rispondi(false));
    btnAvanti.addEventListener("click", ()=>{
      indice++;
      if(indice < domande.length) disegnaDomanda();
      else disegnaRisultato(false);
    });

    card.addEventListener("keydown", e=>{
      if(!rispostaRegistrata && (e.key === "v" || e.key === "V")) rispondi(true);
      if(!rispostaRegistrata && (e.key === "f" || e.key === "F")) rispondi(false);
      if(rispostaRegistrata && e.key === "Enter") btnAvanti.click();
    });

    contenitore.appendChild(card);
    btnVero.focus();
    avviaTimer();
  }

  function disegnaRisultato(tempoScaduto){
    if(concluso) return;
    concluso = true;
    if(timer) clearInterval(timer);

    const totale = domande.length;
    const errori = totale - corrette;
    const perc = Math.round((corrette/totale)*100);
    const modalitaEsame = opzioni.modalita === "esame";
    const superato = modalitaEsame ? !tempoScaduto && errori <= (opzioni.sogliaErrori ?? 3) : perc >= 70;
    const durataSecondi = Math.round((Date.now() - iniziatoAlle) / 1000);
    const basePath = opzioni.basePath || "";
    let messaggio;
    if(modalitaEsame){
      messaggio = superato
        ? "Ottimo: conosci bene la strada!"
        : tempoScaduto
          ? "TEMPO SCADUTO: continua ad allenarti e riprova."
          : `Hai fatto ${errori} errori, il massimo è ${opzioni.sogliaErrori ?? 3}.`;
    }else if(perc >= 90) messaggio = "Ottimo risultato!";
    else if(perc >= 70) messaggio = "Bene, ma ripassa ancora qualche argomento.";
    else messaggio = "Continua ad esercitarti: gli errori sono stati salvati nei Progressi.";

    while(risposteDate.length < totale){
      const d = domande[risposteDate.length];
      risposteDate.push({ domanda:d, dataUtente:null, giusta:false });
    }

    if(window.QuizProgressi){
      QuizProgressi.registra({
        modalita: opzioni.modalita,
        titolo: opzioni.titolo,
        corrette,
        totale,
        durataSecondi,
        superato,
        risposte: risposteDate,
      });
    }

    const card = document.createElement("div");
    card.className = "card risultato";
    card.innerHTML = `
      ${modalitaEsame ? `<div class="esito-esame ${superato ? "promosso" : "rimandato"}">${superato ? "PROVA SUPERATA" : "CI SEI QUASI: RIPROVA"}</div>` : ""}
      <div class="punteggio">${corrette}<span>/${totale}</span></div>
      <div class="msg">${messaggio}</div>
      <div class="azioni">
        <button id="ripeti" type="button">Rifai il quiz</button>
        ${risposteDate.some(r=>!r.giusta) ? `<a href="ripasso.html">Riprova le sbagliate</a>` : ""}
        <a href="progressi.html">Vedi i progressi</a>
        <a class="secondario" href="index.html">Torna al menu</a>
      </div>
      <div class="revisione">
        <h3>Domande sbagliate</h3>
        <div id="listaErrori"></div>
      </div>
    `;
    contenitore.innerHTML = "";
    contenitore.appendChild(card);

    const listaErrori = card.querySelector("#listaErrori");
    const erroriDati = risposteDate.filter(r=>!r.giusta);
    if(erroriDati.length === 0){
      listaErrori.innerHTML = "<p class='nessun-errore'>Nessun errore, complimenti!</p>";
    }else{
      erroriDati.forEach(r=>{
        const voce = document.createElement("div");
        voce.className = "revisione-voce";
        const rispostaData = r.dataUtente === null ? "Non risposta" : (r.dataUtente ? "Vero" : "Falso");
        voce.innerHTML = `
          <div class="domanda"></div>
          <div class="tua">La tua risposta: ${rispostaData}</div>
          <div class="giusta">Risposta corretta: ${r.domanda.risposta ? "Vero" : "Falso"}</div>
          <div class="spiegazione"></div>
        `;
        voce.querySelector(".domanda").textContent = r.domanda.domanda;
        voce.querySelector(".spiegazione").textContent = r.domanda.spiegazione || "";
        listaErrori.appendChild(voce);
      });
    }

    card.querySelector("#ripeti").addEventListener("click", ()=>window.location.reload());
  }

  disegnaDomanda();
}
