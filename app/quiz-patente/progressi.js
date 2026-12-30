(function(){
  const CHIAVE = "quizPatenteB_progressi_v2";
  const MASSIMO_TENTATIVI = 200;

  function leggi(){
    try{
      const dati = JSON.parse(localStorage.getItem(CHIAVE) || "[]");
      return Array.isArray(dati) ? dati : [];
    }catch(e){
      return [];
    }
  }

  function salva(tentativi){
    localStorage.setItem(CHIAVE, JSON.stringify(tentativi.slice(-MASSIMO_TENTATIVI)));
  }

  function registra(risultato){
    const tentativi = leggi();
    tentativi.push({
      id: Date.now(),
      data: new Date().toISOString(),
      modalita: risultato.modalita || "allenamento",
      titolo: risultato.titolo || "Quiz",
      corrette: risultato.corrette,
      totale: risultato.totale,
      errori: risultato.totale - risultato.corrette,
      durataSecondi: risultato.durataSecondi || 0,
      superato: Boolean(risultato.superato),
      risposte: risultato.risposte.map(r=>({
        domanda: r.domanda.domanda,
        categoria: r.domanda.categoria || "Generale",
        spiegazione: r.domanda.spiegazione || "",
        rispostaCorretta: r.domanda.risposta,
        rispostaUtente: r.dataUtente,
        giusta: r.giusta,
      })),
    });
    salva(tentativi);
  }

  function riepilogo(){
    const tentativi = leggi();
    const risposte = tentativi.flatMap(t=>t.risposte || []);
    const corrette = risposte.filter(r=>r.giusta).length;
    const esami = tentativi.filter(t=>t.modalita === "esame");
    const ultimiTre = esami.slice(-3);
    let stato = "Da verificare";
    let dettaglio = "Completa almeno 3 prove a tempo.";
    if(ultimiTre.length === 3){
      const superati = ultimiTre.filter(t=>t.superato).length;
      if(superati === 3){
        stato = "Conosci bene la strada";
        dettaglio = "Hai superato le ultime 3 prove.";
      }else if(superati === 2){
        stato = "Ci sei quasi";
        dettaglio = "Hai superato 2 delle ultime 3 prove.";
      }else{
        stato = "Serve ancora allenamento";
        dettaglio = "Ripassa gli errori e fai una nuova prova.";
      }
    }
    return {
      tentativi,
      risposte,
      corrette,
      percentuale: risposte.length ? Math.round(corrette / risposte.length * 100) : 0,
      esami,
      stato,
      dettaglio,
    };
  }

  function erroriUnici(){
    const mappa = new Map();
    leggi().flatMap(t=>t.risposte || []).filter(r=>!r.giusta).forEach(r=>{
      mappa.set(r.domanda, {
        categoria: r.categoria,
        domanda: r.domanda,
        risposta: r.rispostaCorretta,
        spiegazione: r.spiegazione,
        icona: null,
      });
    });
    return [...mappa.values()];
  }

  function cancella(){
    localStorage.removeItem(CHIAVE);
  }

  window.QuizProgressi = { leggi, registra, riepilogo, erroriUnici, cancella };
})();
