// LA BUSSOLA DELL'ANIMA: che giorno è, che kin è, e dove si leggono i suoi testi (30/12/2026).
//
// Lo usano bussola.html, il riquadro nella home e strumenti/copia-bussola.mjs, che carica proprio questo file: le regole del calendario stanno qui e basta.
//
// IL KIN E LA FASE DELL'ONDA SI CALCOLANO, NON SI CHIEDONO. Il kin avanza di uno al giorno e ricomincia dopo 260; la fase ricomincia ogni 36 giorni. Verificato il 30/12/2026 su tutte le 730 righe di bussola_anima_overlay (dal 1/01/2026 al 31/12/2027): zero discordanze. Prove note: 1/01/2026 = kin 239, 30/12/2026 = kin 82, 1/01/2027 = kin 84. Chi tocca SCARTO rifaccia quel confronto con: node strumenti/copia-bussola.mjs --verifica
//
// I TESTI vengono dal database, che resta la fonte. Se non risponde entro PAZIENZA, risponde con un errore o non ha quel giorno, si legge la copia in /dati/bussola/, che sta sul sito: la pagina esce intera lo stesso. Senza la copia bastava una lettura fallita per lasciare la pagina vuota, e il 1/01/2028, primo giorno senza righe in tabella, sarebbe successo a tutti.
(function (radice) {
  'use strict';

  const SB_REST = 'https://okasxfvoyihovohlaypz.supabase.co/rest/v1/';
  const SB_KEY = 'sb_publishable__JK1dgzDVfrFmMETc3z-sA_HjMiueOS';
  const COPIA = '/dati/bussola/';
  const PAZIENZA = 3500;         // ms per il database, poi si passa alla copia
  const PAZIENZA_COPIA = 15000;  // ms per la copia: dopo di lei non c'è altro, e una rete lenta va aspettata

  const SCARTO = 64;             // lo stesso di croce-maya.html
  const GIORNI_ONDA = 36;

  // Le colonne che le pagine usano davvero. La copia contiene queste e nessun'altra.
  const COLONNE = {
    giorno: 'numero_kin,tono,nome_tono,numero_glifo,nome_glifo_yucateco,nome_glifo_kiche,nome_glifo_italiano,titolo_kin,citazione_introduttiva,direzione,colore,elemento,totem,testo_principale,testo_breve,domanda_riflessione,suggerimento_pratico,immagine_glifo_url',
    pratica: 'pratica_del_giorno,pratica_categoria,suono_descrizione',
    fase: 'fase_onda_numero,fase_onda_nome,fase_onda_descrizione',
    glifo: 'numero_glifo,nome_glifo_yucateco,nome_glifo_italiano,nome_glifo_kiche,nome_glifo_descrittivo,immagine_glifo_url,direzione,colore,elemento,totem,citazione_introduttiva'
  };

  // Il giorno è quello di Roma, non quello del telefono: è lo stesso su cui parte l'email del mattino, e chi la apre da un altro fuso deve trovare lo stesso kin.
  function oggi(adesso) {
    const quando = adesso || new Date();
    try {
      const p = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(quando).forEach((x) => { p[x.type] = x.value; });
      return `${p.year}-${p.month}-${p.day}`;
    } catch (e) {
      const due = (n) => String(n).padStart(2, '0');
      return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`;
    }
  }

  // In UTC: con l'ora locale un fuso a ovest di Greenwich sposterebbe il giorno.
  function giorniDal1970(iso) {
    const [a, m, g] = iso.split('-').map(Number);
    return Math.floor(Date.UTC(a, m - 1, g) / 86400000);
  }
  const resto = (n, modulo) => ((n % modulo) + modulo) % modulo;
  const kinDi = (iso) => resto(giorniDal1970(iso) + SCARTO, 260) + 1;
  const postoNellOnda = (iso) => resto(giorniDal1970(iso), GIORNI_ONDA);

  function dataItaliana(iso, conAnno) {
    const giorni = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    const mesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    const d = new Date(iso + 'T12:00:00Z');
    return `${giorni[d.getUTCDay()]} ${d.getUTCDate()} ${mesi[d.getUTCMonth()]}${conAnno ? ' ' + d.getUTCFullYear() : ''}`;
  }

  // I glifi sono disegnati da noi (strumenti/glifi.mjs): il nome del file viene dall'indirizzo nel database, che punta ancora ai vecchi PNG con la filigrana (26/12/2026).
  const glifo = (u) => String(u || '').replace(/^.*\/glifi-maya\/(\d\d_[a-z]+)\.png$/, '/images/glifi/$1.svg');

  // Il tempo si conta fino all'ultimo byte: un gateway che manda le intestazioni e poi tace è fermo lo stesso.
  async function leggi(indirizzo, pazienza, headers) {
    const stop = new AbortController();
    const sveglia = setTimeout(() => stop.abort(), pazienza);
    try {
      const r = await fetch(indirizzo, { headers: headers || {}, signal: stop.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } finally {
      clearTimeout(sveglia);
    }
  }

  async function daDatabase(domanda) {
    const righe = await leggi(SB_REST + domanda, PAZIENZA, { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Accept: 'application/json' });
    if (!Array.isArray(righe) || !righe.length) throw new Error('nessuna riga');
    return righe;
  }

  async function conCopia(cosa, database, copia) {
    try {
      return await database();
    } catch (e) {
      console.warn(`Bussola: ${cosa} dalla copia sul sito (${e && e.message})`);
      return copia();
    }
  }

  // Un file per kin, letto al più una volta anche quando servono sia i testi sia la pratica. Una lettura fallita non si ricorda: «Riprova» deve poter riprovare.
  const letti = {};
  function copiaDelKin(kin) {
    if (!letti[kin]) {
      letti[kin] = leggi(`${COPIA}kin/${kin}.json`, PAZIENZA_COPIA);
      letti[kin].catch(() => { delete letti[kin]; });
    }
    return letti[kin];
  }

  /** I testi di un kin: titolo, citazione, testo lungo, domanda. */
  const giorno = (kin) => conCopia('il kin',
    async () => (await daDatabase(`bussola_anima_giorni?numero_kin=eq.${kin}&select=${COLONNE.giorno}&limit=1`))[0],
    async () => (await copiaDelKin(kin)).giorno);

  /** La fase dell'onda e la pratica di una data. Il kin sta nella domanda: una riga che ne portasse un altro vale come assente. */
  const energia = (iso) => {
    const kin = kinDi(iso);
    return conCopia('onda e pratica',
      async () => (await daDatabase(`bussola_anima_overlay?data_gregoriana=eq.${iso}&numero_kin=eq.${kin}&select=${COLONNE.fase},${COLONNE.pratica}&limit=1`))[0],
      async () => {
        const [k, onda] = await Promise.all([copiaDelKin(kin), leggi(`${COPIA}onda.json`, PAZIENZA_COPIA)]);
        return Object.assign({}, onda[postoNellOnda(iso)], k.pratica);
      });
  };

  /** I venti glifi. Si chiedono i primi venti kin e non la tabella intera (30/08/2026): lì ci sono tutti e venti, uno per kin, e sono 13 kB invece di 150. */
  const glifi = () => conCopia('i venti glifi',
    () => daDatabase(`bussola_anima_giorni?numero_kin=lte.20&select=${COLONNE.glifo}&order=numero_glifo.asc`),
    () => leggi(`${COPIA}glifi.json`, PAZIENZA_COPIA));

  // Una scheda lasciata aperta mostrerebbe il kin di ieri: quando torna in vista in un altro giorno, la pagina si ricarica. «pageshow» copre chi ci torna col tasto indietro.
  function ricaricaSeCambiaGiorno(iso) {
    const guarda = () => { if (!document.hidden && oggi() !== iso) location.reload(); };
    document.addEventListener('visibilitychange', guarda);
    window.addEventListener('pageshow', (e) => { if (e.persisted) guarda(); });
  }

  radice.BussolaOggi = { oggi, kinDi, postoNellOnda, dataItaliana, glifo, giorno, energia, glifi, ricaricaSeCambiaGiorno, COLONNE, GIORNI_ONDA, SB_REST, SB_KEY };
})(typeof window === 'undefined' ? globalThis : window);
