#!/usr/bin/env node
// ============================================================================
//  SCRIVE LE TESTIMONIANZE PUBBLICATE NELLA HOME, AL MOMENTO DELLA BUILD
//  Uso:
//    node strumenti/genera-testimonianze.mjs               → legge da Supabase e riscrive index.html e i due moduli
//    node strumenti/genera-testimonianze.mjs --da <file>   → legge da un file JSON (prove in locale, niente rete)
//    node strumenti/genera-testimonianze.mjs --stampa      → stampa la sezione e non scrive niente
//
//  PERCHÉ NELLA BUILD E NON NEL BROWSER. La sezione sta a metà della home: se la caricasse il browser, arriverebbe dopo il resto della pagina, la spingerebbe in giù (CLS) e chiederebbe una chiamata in più a ogni visita. Scritta nell'HTML come le schede Kin di genera-kin.mjs, è una sezione qualunque: niente script, niente attese, e i motori di ricerca la leggono com'è.
//
//  CHI LA FA PARTIRE. netlify.toml la esegue a ogni build, prima di scripts/csp.mjs. Una build parte a ogni push su main e quando una testimonianza entra o esce dal sito: il database chiama il build hook di Netlify (migrazione 20261222120000_le_testimonianze.sql nel repo ildegarda, trigger testimonianze_ricostruisci_sito).
//
//  I DATI vengono dalla RPC testimonianze_pubblicate() e dalla tabella testimonianze_servizi, con la chiave pubblicabile che le pagine usano già. La RPC restituisce solo testo, iniziali, servizio, etichetta, pagina e data: le email e i codici non escono dal database.
//
//  SE IL DATABASE NON HA ANCORA LA MIGRAZIONE (risposta 404), si tiene l'HTML del repo anche in produzione: le testimonianze che esistono sono quelle, e la build non deve fermarsi per un lavoro che non è ancora partito.
//
//  SE SUPABASE NON RISPONDE. In produzione la build si ferma: Netlify lascia online il deploy di prima, che le testimonianze le ha. Pubblicare la home con le sole testimonianze scritte nel repo vorrebbe dire togliere in silenzio quelle arrivate dopo. Nelle anteprime (deploy preview, branch deploy) e in locale si tiene l'HTML del repo e si scrive un avviso: un'anteprima non deve fermarsi perché il database non ha ancora la migrazione.
//
//  DOVE SCRIVE. Fra due commenti segnaposto, che devono comparire una volta sola ciascuno:
//    index.html                  <!-- testimonianze:inizio … -->  le voci della home
//    testimonianza.html          <!-- servizi:inizio … -->         le voci della tendina del modulo aperto
//    approva-testimonianza.html  <!-- servizi:inizio … -->         le voci della tendina della moderazione
//  Il resto delle pagine non si tocca.
// ============================================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SB_URL = 'https://okasxfvoyihovohlaypz.supabase.co';
const SB_KEY = 'sb_publishable__JK1dgzDVfrFmMETc3z-sA_HjMiueOS';

// Le attese fra un tentativo e l'altro. Il gateway di Supabase risponde 504 alla prima chiamata dopo una pausa (vedi _shared/pazienza.ts in ildegarda): tre tentativi in quindici secondi bastano a superarlo, e una build non resta appesa.
const ATTESE_MS = [0, 2000, 5000, 8000];
const TETTO_CHIAMATA_MS = 15000;
// I rientri delle righe scritte, uguali a quelli delle pagine: così una build che non cambia niente lascia i file identici.
const RIENTRO_VOCI = '        ';
const RIENTRO_OPZIONI = '            ';

const argv = process.argv.slice(2);
const daFile = argv.includes('--da') ? argv[argv.indexOf('--da') + 1] : null;
const soloStampa = argv.includes('--stampa');
// Netlify mette CONTEXT nell'ambiente della build: production, deploy-preview, branch-deploy.
const produzione = process.env.CONTEXT === 'production';

/** Il testo viene da chi ha scritto la testimonianza: non si interpreta mai come marcatura. */
export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Le virgolette le mette la pagina: se chi scrive le ha già messe, non si raddoppiano. */
export function senzaVirgolette(testo) {
  return String(testo ?? '').trim().replace(/^[«"“„']+\s*/, '').replace(/\s*[»"”']+$/, '').trim();
}

/** Una voce della home. La firma porta alla pagina del servizio quando ne ha una. Il rientro è quello dell'elenco in index.html. Le virgolette d'apertura hanno un elemento loro dal 27/12/2026: nella prima voce, quella in grande, il CSS le ingrandisce e le appende a margine, così le virgolette grandi sono quelle vere del testo e non un disegno in più. */
export function voce(t, rientro = RIENTRO_VOCI) {
  const servizio = t.pagina
    ? `<a href="${esc(t.pagina)}">${esc(t.etichetta)}</a>`
    : esc(t.etichetta);
  return [
    '<li><figure>',
    `  <blockquote class="testi-voce"><p><span class="testi-apre">«</span>${esc(senzaVirgolette(t.testo))}»</p></blockquote>`,
    `  <figcaption class="testi-firma">${esc(t.iniziali)} · ${servizio}</figcaption>`,
    '</figure></li>',
  ].join('\n' + rientro);
}

/** Le voci di una tendina: il codice va al database, l'etichetta a chi legge. */
export function opzioni(servizi, rientro = RIENTRO_OPZIONI) {
  return servizi.map((s) => `<option value="${esc(s.codice)}">${esc(s.etichetta)}</option>`).join('\n' + rientro);
}

/** Sostituisce quello che sta fra i due segnaposto, che devono esserci una volta sola ciascuno. */
export function sostituisci(html, nome, contenuto, rientro, file) {
  const apre = new RegExp(`<!-- ${nome}:inizio[^>]*-->`, 'g');
  const chiude = new RegExp(`<!-- ${nome}:fine -->`, 'g');
  const a = [...html.matchAll(apre)];
  const c = [...html.matchAll(chiude)];
  if (a.length !== 1 || c.length !== 1 || c[0].index < a[0].index) {
    throw new Error(`${file}: i segnaposto «${nome}» devono comparire una volta sola, prima l'inizio e poi la fine (trovati ${a.length} e ${c.length})`);
  }
  const dopoInizio = a[0].index + a[0][0].length;
  return html.slice(0, dopoInizio) + '\n' + rientro + contenuto + '\n' + rientro + html.slice(c[0].index);
}

const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

async function leggi(percorso, corpo) {
  let ultimo;
  for (const attesa of ATTESE_MS) {
    if (attesa) await dorme(attesa);
    const taglio = new AbortController();
    const timer = setTimeout(() => taglio.abort(), TETTO_CHIAMATA_MS);
    try {
      const r = await fetch(SB_URL + percorso, {
        method: corpo ? 'POST' : 'GET',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
        body: corpo ? JSON.stringify(corpo) : undefined,
        signal: taglio.signal,
      });
      if (r.ok) return await r.json();
      ultimo = new Error(`${percorso}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
      // 404: la funzione o la tabella non ci sono, cioè la migrazione non è ancora applicata. Non è un guasto: vedi main().
      if (r.status === 404) ultimo.mancaLaMigrazione = true;
      // Un 4xx non migliora riprovando (la funzione non c'è, la chiave è sbagliata): si smette subito.
      if (r.status < 500) break;
    } catch (e) {
      ultimo = new Error(`${percorso}: ${e.name === 'AbortError' ? 'nessuna risposta in ' + TETTO_CHIAMATA_MS / 1000 + ' s' : e.message}`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw ultimo;
}

/** I controlli sui dati, prima di scrivere: una riga storta ferma tutto, invece di finire a metà nella pagina. */
export function controlla(pubblicate, servizi) {
  if (!Array.isArray(pubblicate) || !Array.isArray(servizi)) throw new Error('la risposta non è un elenco');
  if (!servizi.length) throw new Error('nessun servizio: la tendina del modulo resterebbe vuota');
  for (const t of pubblicate) {
    if (!t || typeof t.testo !== 'string' || !t.testo.trim()) throw new Error('una testimonianza senza testo');
    if (!/^([A-ZÀ-Ý]\.){1,3}$/.test(t.iniziali ?? '')) throw new Error(`iniziali fuori forma: ${t.iniziali}`);
    if (!t.etichetta) throw new Error(`servizio senza etichetta: ${t.servizio}`);
    if (t.pagina != null && !/^[a-z0-9-]+\.html$/.test(t.pagina)) throw new Error(`pagina fuori forma: ${t.pagina}`);
  }
  for (const s of servizi) {
    if (!/^[a-z_]{3,40}$/.test(s.codice ?? '') || !s.etichetta) throw new Error(`servizio fuori forma: ${JSON.stringify(s)}`);
  }
}

async function main() {
  let pubblicate, servizi;
  try {
    if (daFile) {
      ({ pubblicate, servizi } = JSON.parse(readFileSync(daFile, 'utf8')));
    } else {
      pubblicate = await leggi('/rest/v1/rpc/testimonianze_pubblicate', {});
      servizi = await leggi('/rest/v1/testimonianze_servizi?select=codice,etichetta&attivo=eq.true&order=ordine');
    }
    controlla(pubblicate, servizi);
  } catch (e) {
    // Il database senza la migrazione delle testimonianze: allora le sole testimonianze che esistono sono quelle scritte nel repo, e la home le tiene. Fermare la build qui vorrebbe dire fermare ogni pubblicazione del sito finché l'SQL non è applicato.
    if (e.mancaLaMigrazione) {
      console.warn(`genera-testimonianze: il database non ha ancora le testimonianze (${e.message}). Tengo l'HTML del repo.`);
      return;
    }
    if (produzione) {
      console.error(`genera-testimonianze: non riesco a leggere le testimonianze (${e.message}). La build si ferma e resta online il deploy di prima.`);
      process.exit(1);
    }
    console.warn(`genera-testimonianze: non riesco a leggere le testimonianze (${e.message}). Fuori dalla produzione tengo l'HTML del repo.`);
    return;
  }

  const voci = pubblicate.map((t) => voce(t)).join('\n' + RIENTRO_VOCI);
  if (soloStampa) {
    console.log(voci);
    return;
  }

  // Prima si preparano tutti e tre i file, poi si scrivono: un segnaposto rotto nel terzo non deve lasciare il primo già cambiato.
  const lavori = [
    ['index.html', 'testimonianze', voci, RIENTRO_VOCI],
    ['testimonianza.html', 'servizi', opzioni(servizi), RIENTRO_OPZIONI],
    ['approva-testimonianza.html', 'servizi', opzioni(servizi), RIENTRO_OPZIONI],
  ].map(([file, nome, contenuto, rientro]) => {
    const percorso = join(RADICE, file);
    const prima = readFileSync(percorso, 'utf8');
    return { percorso, prima, dopo: sostituisci(prima, nome, contenuto, rientro, file) };
  });
  for (const { percorso, prima, dopo } of lavori) if (dopo !== prima) writeFileSync(percorso, dopo);

  console.log(`genera-testimonianze: ${pubblicate.length} testimonianze nella home, ${servizi.length} servizi nei moduli.`);
  // Il disegno approvato il 22/12/2026 ne tiene al massimo sei nella home, e le altre in una pagina loro, raggruppate per servizio. Quella pagina non c'è ancora: finché non c'è, la home le mostra tutte, perché una testimonianza che Cristian ha pubblicato deve comparire da qualche parte. Oltre le sei, la build lo ricorda.
  if (pubblicate.length > 6) console.warn('genera-testimonianze: più di sei testimonianze nella home, è ora della pagina che le raccoglie tutte.');
}

// Eseguito come programma, non quando lo importano le prove.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
