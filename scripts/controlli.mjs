// Il controllo nella build: ferma il deploy se la sicurezza del sito si allenta. Nessuna dipendenza.
//
//   node scripts/controlli.mjs   → la controprova: la policy e il netlify.toml di oggi devono passare,
//                                  e ogni rottura fatta apposta (in memoria, i file non si toccano)
//                                  deve essere fermata. Esce con 1 se una sola rottura passa.
//
// Lo chiama scripts/csp.mjs a ogni deploy, prima di scrivere _headers: se la policy appena generata o
// le intestazioni di netlify.toml si sono allentate, _headers non si scrive e la build si ferma.
// Nato il 13/12/2026, quando il sito è arrivato al massimo dei punti di NosScan sul livello del sito:
// una tutela che nessuno controlla sparisce al primo ritocco, e qui due ritocchi l'avrebbero spenta
// senza un errore. Il primo: una CSP rimessa in netlify.toml, che per lo stesso percorso vince su
// _headers e spegne quella generata. Il secondo: un'origine aggiunta di fretta in testa a csp.mjs
// (un 'unsafe-inline', un https: nudo, un jolly come il *.netlify.app tolto il 22/11/2026).
//
// Nel dubbio si ferma: un netlify.toml scritto in una forma che questo controllo non sa leggere
// (stringhe su più righe, tabelle in linea) è un errore, con il modo di riscriverlo.

import { readFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------------------------------------
// La CSP

const HASH = /^'sha(256|384|512)-[A-Za-z0-9+/]+={0,2}'$/;
const HOST_ESATTO = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const SCHEMA_NUDO = /^[a-z][a-z0-9+.-]*:$/;

// Gli schemi nudi ammessi, direttiva per direttiva: le immagini da qualunque sito in HTTPS (i link
// esterni con anteprima, le foto incollate nelle pagine) e i data: di immagini e caratteri. Fuori da
// qui uno schema nudo apre la direttiva a qualunque sito.
const SCHEMI_AMMESSI = { 'img-src': new Set(['data:', 'https:']), 'font-src': new Set(['data:']) };

// I nomi della propria rete non stanno in un'intestazione che legge chiunque.
const INFRASTRUTTURA = /\.ts\.net\b|\blocalhost\b|\.local\b|\.lan\b|\.internal\b|\.home\.arpa\b|\b127\.\d|\b10\.\d+\.\d+\.\d|\b192\.168\.|\b172\.(1[6-9]|2\d|3[01])\.|\[[0-9a-f:]*\]/i;

// Le direttive che devono esserci con quel valore esatto, e quelle che devono esserci e basta.
const RICHIESTE = { 'default-src': ["'none'"], 'object-src': ["'none'"], 'frame-ancestors': ["'none'"] };
const BASE_URI_AMMESSE = new Set(["'self'", "'none'"]);

/** Gli errori di una CSP, vuoto se va bene. */
export function erroriDellaPolicy(policy) {
  if (!policy || !policy.trim()) return ['CSP vuota'];
  const errori = [];
  const direttive = new Map();

  for (const pezzo of policy.split(';').map((d) => d.trim()).filter(Boolean)) {
    const [grezzo, ...valori] = pezzo.split(/\s+/);
    const nome = grezzo.toLowerCase();
    if (direttive.has(nome)) {
      errori.push(`CSP: ${nome} ripetuta (il browser applica solo la prima)`);
      continue;
    }
    direttive.set(nome, valori);

    if (nome === 'upgrade-insecure-requests') {
      if (valori.length) errori.push('CSP: upgrade-insecure-requests non prende valori');
      continue;
    }

    for (const v of valori) {
      const basso = v.toLowerCase();
      if (v.includes('*')) errori.push(`CSP: jolly in ${nome} (${v}): si elenca l'host esatto`);
      else if (basso.startsWith('http://') || basso === 'http:') errori.push(`CSP: http in chiaro in ${nome} (${v})`);
      else if (SCHEMA_NUDO.test(basso) && !SCHEMI_AMMESSI[nome]?.has(basso)) errori.push(`CSP: schema nudo ${v} in ${nome}: apre a qualunque sito`);
      if (INFRASTRUTTURA.test(v)) errori.push(`CSP: nome della rete interna in ${nome} (${v}): la CSP la legge chiunque`);
      if (basso === "'unsafe-inline'" && nome !== 'style-src') errori.push(`CSP: 'unsafe-inline' in ${nome}: gli script in linea passano per hash, li calcola csp.mjs`);
      if (["'unsafe-eval'", "'wasm-unsafe-eval'", "'unsafe-hashes'"].includes(basso)) errori.push(`CSP: ${v} in ${nome}`);
    }

    if (nome === 'script-src') {
      for (const v of valori) {
        if (v.toLowerCase() !== "'self'" && !HASH.test(v) && !HOST_ESATTO.test(v.toLowerCase())) {
          errori.push(`CSP: script-src ammette solo 'self', gli hash e host esatti in https (trovato ${v})`);
        }
      }
    }
  }

  for (const [nome, atteso] of Object.entries(RICHIESTE)) {
    const v = direttive.get(nome)?.map((x) => x.toLowerCase());
    if (!v || v.join(' ') !== atteso.join(' ')) errori.push(`CSP: manca «${nome} ${atteso.join(' ')}»`);
  }
  const base = direttive.get('base-uri')?.map((x) => x.toLowerCase());
  if (!base || base.length !== 1 || !BASE_URI_AMMESSE.has(base[0])) errori.push("CSP: manca «base-uri 'self'» (o 'none')");
  if (!direttive.get('script-src')?.length) errori.push('CSP: manca script-src');
  if (!direttive.get('form-action')?.length) errori.push('CSP: manca form-action');
  if (!direttive.has('upgrade-insecure-requests')) errori.push('CSP: manca upgrade-insecure-requests');

  return errori;
}

// ---------------------------------------------------------------------------------------------
// Le intestazioni di netlify.toml

// Le intestazioni sorvegliate stanno una volta sola nel blocco for = "/*". Una regola per un percorso
// più stretto vincerebbe lì in silenzio; due regole per /* lascerebbero decidere all'ordine.
const SORVEGLIATE = ['strict-transport-security', 'x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy'];
const REFERRER_AMMESSE = new Set(['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin']);
const HSTS_MINIMO = 31_536_000; // un anno; il motore di NosScan toglie punti sotto i sei mesi
// Le funzioni del browser negate oggi: restano negate. Se ne servisse una, si toglie da qui apposta.
const NEGATE = ['camera', 'microphone', 'geolocation', 'payment', 'usb'];

/** Gli errori delle intestazioni di netlify.toml, vuoto se va bene. */
export function erroriDiNetlifyToml(testo) {
  const errori = [];
  const blocchi = [];
  let blocco = null;

  testo.replace(/\r\n?/g, '\n').split('\n').forEach((riga, i) => {
    const n = i + 1;
    const t = riga.trim();
    if (t === '' || t.startsWith('#')) return;

    if (/^["']?content-security-policy["']?\s*=/i.test(t)) {
      errori.push(`netlify.toml:${n} Content-Security-Policy: qui vincerebbe su quella generata in _headers e la spegnerebbe senza un errore. La CSP si cambia in testa a scripts/csp.mjs`);
    }
    if (/"""|'''/.test(t)) errori.push(`netlify.toml:${n} stringa su più righe: un'intestazione si scrive su una riga sola`);

    if (t.startsWith('[')) {
      if (/^\[\[\s*headers\s*\]\]/.test(t)) blocchi.push((blocco = { per: null, valori: [] }));
      else if (!/^\[\s*headers\.values\s*\]/.test(t)) blocco = null;
      return;
    }
    if (!blocco) return;

    const m = t.match(/^["']?([A-Za-z0-9_-]+)["']?\s*=\s*(?:"([^"]*)"|'([^']*)')/);
    if (!m) {
      if (/^["']?[A-Za-z0-9_.-]+["']?\s*=/.test(t)) errori.push(`netlify.toml:${n} valore che questo controllo non sa leggere: scrivilo come Nome = "valore", su una riga`);
      return;
    }
    const chiave = m[1].toLowerCase();
    if (chiave === 'for') blocco.per = m[2] ?? m[3];
    else blocco.valori.push({ chiave, valore: (m[2] ?? m[3]).trim(), riga: n });
  });

  const valori = new Map();
  for (const nome of SORVEGLIATE) {
    const trovate = blocchi.flatMap((b) => b.valori.filter((v) => v.chiave === nome).map((v) => ({ ...v, per: b.per })));
    for (const v of trovate.filter((v) => v.per !== '/*')) errori.push(`netlify.toml:${v.riga} ${nome} in for = "${v.per}": si scrive solo nel blocco for = "/*"`);
    const qui = trovate.filter((v) => v.per === '/*');
    if (qui.length === 0) errori.push(`netlify.toml: manca ${nome} nel blocco for = "/*"`);
    else if (qui.length > 1) errori.push(`netlify.toml: ${nome} scritta ${qui.length} volte per /* (righe ${qui.map((v) => v.riga).join(', ')}): quale vale dipenderebbe dall'ordine`);
    else valori.set(nome, qui[0].valore);
  }

  const hsts = valori.get('strict-transport-security');
  if (hsts !== undefined) {
    const m = /^max-age=(\d+)(?:;\s*includeSubDomains(?:;\s*preload)?)?$/i.exec(hsts);
    if (!m) errori.push(`netlify.toml: Strict-Transport-Security in una forma non ammessa («${hsts}»)`);
    else if (Number(m[1]) < HSTS_MINIMO) errori.push(`netlify.toml: Strict-Transport-Security con max-age sotto un anno («${hsts}»)`);
  }
  const xfo = valori.get('x-frame-options');
  if (xfo !== undefined && xfo.toUpperCase() !== 'DENY') errori.push(`netlify.toml: X-Frame-Options deve valere DENY (trovato «${xfo}»)`);
  const nosniff = valori.get('x-content-type-options');
  if (nosniff !== undefined && nosniff.toLowerCase() !== 'nosniff') errori.push(`netlify.toml: X-Content-Type-Options deve valere nosniff (trovato «${nosniff}»)`);
  const referrer = valori.get('referrer-policy');
  if (referrer !== undefined && !REFERRER_AMMESSE.has(referrer.toLowerCase())) errori.push(`netlify.toml: Referrer-Policy «${referrer}» lascia uscire l'indirizzo intero verso altri siti`);
  const pp = valori.get('permissions-policy');
  if (pp !== undefined) {
    const voci = new Map(pp.split(',').map((v) => v.trim()).filter(Boolean).map((v) => {
      const i = v.indexOf('=');
      return [v.slice(0, i).trim().toLowerCase(), v.slice(i + 1).trim()];
    }));
    for (const f of NEGATE) if (voci.get(f) !== '()') errori.push(`netlify.toml: Permissions-Policy, ${f} deve restare «()» (trovato «${voci.get(f) ?? 'niente'}»)`);
  }

  return errori;
}

// ---------------------------------------------------------------------------------------------
// La controprova

function prova() {
  const toml = readFileSync(join(RADICE, 'netlify.toml'), 'utf8');
  let policy;
  try {
    const uscita = execFileSync(process.execPath, [join(RADICE, 'scripts', 'csp.mjs'), '--stampa'], { encoding: 'utf8' });
    policy = uscita.trim().split('\n').pop();
  } catch (e) {
    console.error('La build di oggi non passa già: csp.mjs --stampa si ferma.');
    console.error(String(e.stderr ?? e.message).trim());
    process.exit(1);
  }

  const oggi = [...erroriDellaPolicy(policy), ...erroriDiNetlifyToml(toml)];
  if (oggi.length) {
    console.error('La policy o il netlify.toml di oggi non passano:');
    for (const e of oggi) console.error('  ' + e);
    process.exit(1);
  }

  // Ogni rottura cambia il testo vero in un punto preciso. Se il punto non c'è più (il file è
  // cambiato) la rottura non cambia niente, e la controprova lo dice invece di passare per sbaglio.
  const HSTS = /^(\s*)Strict-Transport-Security\s*=.*$/m;
  const rotture = [
    ['policy', "'unsafe-inline' negli script", (p) => p.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")],
    ['policy', 'https: nudo negli script', (p) => p.replace("script-src 'self'", "script-src 'self' https:")],
    ['policy', "'unsafe-eval' negli script", (p) => p.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'")],
    ['policy', 'un jolly negli script', (p) => p.replace("script-src 'self'", "script-src 'self' https://*.netlify.app")],
    ['policy', "default-src 'self' al posto di 'none'", (p) => p.replace("default-src 'none'", "default-src 'self'")],
    ['policy', 'object-src tolta', (p) => p.replace("; object-src 'none'", '')],
    ['policy', 'frame-ancestors tolta', (p) => p.replace("; frame-ancestors 'none'", '')],
    ['policy', 'upgrade-insecure-requests tolta', (p) => p.replace('; upgrade-insecure-requests', '')],
    ['policy', 'base-uri aperta', (p) => p.replace("base-uri 'self'", 'base-uri https:')],
    ['policy', '*.netlify.app in form-action (il caso del 22/11/2026)', (p) => p.replace("form-action 'self'", "form-action 'self' https://*.netlify.app")],
    ['policy', 'un nome della tailnet in connect-src', (p) => p.replace("connect-src 'self'", "connect-src 'self' https://mac-mini.tail1234.ts.net")],
    ['policy', 'localhost in http in connect-src', (p) => p.replace("connect-src 'self'", "connect-src 'self' http://localhost:8888")],
    ['policy', 'https: nudo nei riquadri', (p) => p.replace('frame-src ', 'frame-src https: ')],
    ['policy', 'script-src scritta due volte', (p) => `${p}; script-src 'self' 'unsafe-inline'`],
    ['toml', 'una CSP rimessa in netlify.toml', (t) => t.replace(HSTS, (riga, rientro) => `${rientro}Content-Security-Policy = "default-src 'self'"\n${riga}`)],
    ['toml', 'HSTS a cinque minuti', (t) => t.replace(HSTS, (riga) => riga.replace(/max-age=\d+/, 'max-age=300'))],
    ['toml', 'HSTS tolta', (t) => t.replace(HSTS, '')],
    ['toml', 'X-Frame-Options a SAMEORIGIN', (t) => t.replace(/(X-Frame-Options\s*=\s*)"DENY"/, '$1"SAMEORIGIN"')],
    ['toml', 'nosniff tolto', (t) => t.replace(/^\s*X-Content-Type-Options\s*=.*$/m, '')],
    ['toml', 'Referrer-Policy a unsafe-url', (t) => t.replace(/(Referrer-Policy\s*=\s*)"[^"]*"/, '$1"unsafe-url"')],
    ['toml', 'la fotocamera riaperta', (t) => t.replace('camera=()', 'camera=*')],
    ['toml', 'HSTS corta su /images/*', (t) => t.replace(/(for = "\/images\/\*"\s*\n\s*\[headers\.values\]\n)/, '$1    Strict-Transport-Security = "max-age=300"\n')],
    ['toml', 'una stringa su più righe', (t) => t.replace(/(Referrer-Policy\s*=\s*)"([^"]*)"/, '$1"""$2"""')],
    ['toml', 'intestazioni in tabella in linea', (t) => t.replace(/\[headers\.values\]\n(\s*#.*\n)*\s*Strict-Transport-Security\s*=\s*"([^"]*)"/, 'values = { Strict-Transport-Security = "$2" }')],
  ];

  let falle = 0;
  for (const [dove, descrizione, rompi] of rotture) {
    const originale = dove === 'policy' ? policy : toml;
    const rotto = rompi(originale);
    if (rotto === originale) {
      console.error(`  NON PROVATA  ${descrizione}: la rottura non ha cambiato niente, il punto da rompere non c'è più`);
      falle++;
      continue;
    }
    const errori = dove === 'policy' ? erroriDellaPolicy(rotto) : erroriDiNetlifyToml(rotto);
    if (errori.length) console.log(`  fermata     ${descrizione} → ${errori[0]}`);
    else {
      console.error(`  PASSATA     ${descrizione}: il controllo non l'ha vista`);
      falle++;
    }
  }

  if (falle) {
    console.error(`\nControprova fallita: ${falle} rotture su ${rotture.length} non sono state fermate.`);
    process.exit(1);
  }
  console.log(`\nControprova riuscita: la policy e il netlify.toml di oggi passano, ${rotture.length} rotture su ${rotture.length} fermate.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) prova();
