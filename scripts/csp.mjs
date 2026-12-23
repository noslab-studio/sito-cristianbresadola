// Genera la Content-Security-Policy del sito e la scrive in _headers. Nessuna dipendenza.
//
//   node scripts/csp.mjs            → scrive _headers nella radice del sito
//   node scripts/csp.mjs --stampa   → stampa la policy e non scrive niente
//
// Netlify lo esegue a ogni deploy (netlify.toml, [build] command). Il sito è HTML scritto a
// mano con molti script in linea: invece di ammetterli tutti con 'unsafe-inline', la policy
// ammette solo quelli che ci sono davvero, uno per uno, con il loro hash. Un hash è legato al
// byte: per questo non si scrive a mano e non si salva in git, si ricalcola a ogni deploy.
//
// Tre cose fermano la build, perché in produzione sarebbero guasti muti:
//   1. un attributo on*= (onclick, onmouseover…): un hash copre un blocco <script>, non un
//      attributo, quindi il gesto non partirebbe. Si usa addEventListener (vedi gestori.js);
//   2. un indirizzo javascript: in href, src o action, per la stessa ragione;
//   3. una policy troppo lunga: vuol dire che molte pagine hanno uno script diverso l'una
//      dall'altra. I dati che cambiano da pagina a pagina vanno in un blocco
//      <script type="application/json">, che non è uno script e non ha bisogno di hash
//      (vedi strumenti/genera-kin.mjs).
//
// E prima di scrivere _headers passa la policy e netlify.toml a scripts/controlli.mjs, che ferma la
// build se la sicurezza si è allentata: un 'unsafe-inline', uno schema nudo o un jolly aggiunti qui
// sotto, una CSP rimessa in netlify.toml, un'intestazione tolta o indebolita. La controprova di quel
// controllo è `node scripts/controlli.mjs`.
//
// Chi pubblica senza passare dalla build (netlify deploy --dir . senza --build) pubblica un
// sito senza CSP: funziona, ma è meno protetto e perde il voto di NosScan.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { erroriDellaPolicy, erroriDiNetlifyToml } from './controlli.mjs';

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PESO_MASSIMO = 8000; // caratteri: oltre, qualche server o proxy rifiuta l'intestazione

// Cartelle che non diventano pagine servite: strumenti/ e netlify/ rispondono 404 per i
// redirect di netlify.toml, le altre non sono HTML del sito.
const SALTA = new Set(['.git', '.claude', '.netlify', 'node_modules', 'netlify', 'supabase', 'strumenti', 'scripts']);

// Le fonti ammesse, una direttiva per riga. script-src riceve in coda gli hash calcolati.
const SUPABASE = 'https://okasxfvoyihovohlaypz.supabase.co';
const DIRETTIVE = [
  ["default-src", "'none'"],
  ["script-src", "'self' https://cloud.umami.is"],
  // Fraunces e DM Sans arrivano dal sito in tutte le pagine dal 22/12/2026 (styles.css, /fonts/): Google Fonts esce dalla policy.
  ["style-src", "'self' 'unsafe-inline'"],
  ["font-src", "'self' data:"],
  ["img-src", "'self' data: https:"],
  ["connect-src", `'self' ${SUPABASE} https://cloud.umami.is https://api-gateway.umami.dev https://gateway.umami.is`],
  ["frame-src", "https://www.google.com https://www.youtube-nocookie.com"],
  ["media-src", "'self'"],
  ["manifest-src", "'self'"],
  ["frame-ancestors", "'none'"],
  ["base-uri", "'self'"],
  ["form-action", `'self' https://cristianbresadola.com ${SUPABASE}`],
  ["object-src", "'none'"],
  ["upgrade-insecure-requests", ""],
];

function pagine(cartella, trovate = []) {
  for (const e of readdirSync(cartella, { withFileTypes: true })) {
    if (SALTA.has(e.name)) continue;
    const p = join(cartella, e.name);
    if (e.isDirectory()) pagine(p, trovate);
    else if (e.name.endsWith('.html')) trovate.push(p);
  }
  return trovate;
}

// Uno script è eseguibile se non ha type, o se il type è JavaScript o module.
// application/json, application/ld+json, importmap e simili sono dati: niente hash.
function eseguibile(attributi) {
  const m = attributi.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  if (!m) return true;
  const tipo = (m[1] ?? m[2] ?? m[3] ?? '').trim().toLowerCase();
  return tipo === '' || tipo === 'module' || /^(text|application)\/(java|ecma)script$/.test(tipo);
}

const hash = new Map(); // hash → prima pagina in cui compare
const errori = [];
let scriptInLinea = 0;
const elenco = pagine(RADICE);

for (const file of elenco) {
  const nome = relative(RADICE, file);
  // Il browser legge gli a capo di Windows come a capo semplici prima di calcolare l'hash.
  const html = readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const [, attributi, corpo] = m;
    if (/\bsrc\s*=/i.test(attributi) || !eseguibile(attributi) || corpo.trim() === '') continue;
    scriptInLinea++;
    const h = createHash('sha256').update(corpo, 'utf8').digest('base64');
    if (!hash.has(h)) hash.set(h, nome);
  }

  // I gestori e gli indirizzi javascript: si cercano fuori dagli script, dove il testo è codice.
  const senzaScript = html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, (s) => s.replace(/[^\n]/g, ' '));
  for (const tag of senzaScript.matchAll(/<[a-zA-Z][^<>]*>/g)) {
    const riga = html.slice(0, tag.index).split('\n').length;
    for (const g of tag[0].matchAll(/\s(on[a-z]+)\s*=/gi)) errori.push(`${nome}:${riga} attributo ${g[1]}= (usa addEventListener, vedi gestori.js)`);
    if (/\s(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:/i.test(tag[0])) errori.push(`${nome}:${riga} indirizzo javascript:`);
  }
}

const policy = DIRETTIVE.map(([nome, fonti]) => {
  if (nome === 'script-src') fonti += [...hash.keys()].sort().map((h) => ` 'sha256-${h}'`).join('');
  return fonti ? `${nome} ${fonti}` : nome;
}).join('; ');

if (policy.length > PESO_MASSIMO) {
  errori.push(`la policy pesa ${policy.length} caratteri (soglia ${PESO_MASSIMO}): ${hash.size} script diversi sono troppi. I dati che cambiano da pagina a pagina vanno in un blocco <script type="application/json">`);
}

errori.push(...erroriDellaPolicy(policy));
errori.push(...erroriDiNetlifyToml(readFileSync(join(RADICE, 'netlify.toml'), 'utf8')));

if (errori.length) {
  console.error(`CSP non generata, da sistemare: ${errori.length}.`);
  for (const e of errori.slice(0, 40)) console.error('  ' + e);
  if (errori.length > 40) console.error(`  … e altre ${errori.length - 40}`);
  process.exit(1);
}

console.log(`CSP: ${elenco.length} pagine, ${scriptInLinea} script in linea eseguibili, ${hash.size} diversi, policy di ${policy.length} caratteri.`);

if (process.argv.includes('--stampa')) {
  console.log(policy);
} else {
  const testo = [
    '# Generato da scripts/csp.mjs a ogni deploy: non si scrive a mano e non si salva in git.',
    '# Le altre intestazioni di sicurezza stanno in netlify.toml.',
    '/*',
    `  Content-Security-Policy: ${policy}`,
    '',
  ].join('\n');
  writeFileSync(join(RADICE, '_headers'), testo, 'utf8');
  console.log('Scritto _headers.');
}
