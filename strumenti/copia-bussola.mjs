#!/usr/bin/env node
// LA COPIA DELLA BUSSOLA SUL SITO (30/12/2026)
//
//   node strumenti/copia-bussola.mjs             → rilegge il database e riscrive dati/bussola/
//   node strumenti/copia-bussola.mjs --verifica  → non scrive niente: dice se la copia è completa, se è uguale al database e se il calendario torna su ogni riga della tabella
//
// A cosa serve la copia è scritto in testa a bussola-oggi.js. Si rigenera quando si correggono i testi della Bussola: una copia vecchia non rompe niente, mostra il testo di prima, e solo nei minuti in cui il database non risponde.
//
// Le regole del calendario e l'elenco delle colonne non sono ricopiati qui: si carica bussola-oggi.js, lo stesso file che gira nel browser.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CARTELLA = join(RADICE, 'dati', 'bussola');
const soloVerifica = process.argv.includes('--verifica');

const pagina = vm.createContext({ console, Intl, Date });
vm.runInContext(readFileSync(join(RADICE, 'bussola-oggi.js'), 'utf8'), pagina);
const B = pagina.BussolaOggi;

async function tabella(domanda) {
  const righe = [];
  for (let da = 0; ; da += 1000) {   // PostgREST ne dà mille alla volta, e la tabella dei giorni cresce
    const r = await fetch(`${B.SB_REST}${domanda}&limit=1000&offset=${da}`, { headers: { apikey: B.SB_KEY, Authorization: `Bearer ${B.SB_KEY}` } });
    if (!r.ok) throw new Error(`${domanda.split('?')[0]}: HTTP ${r.status}`);
    const blocco = await r.json();
    righe.push(...blocco);
    if (blocco.length < 1000) return righe;
  }
}

const scegli = (riga, colonne) => Object.fromEntries(colonne.split(',').map((c) => [c, riga[c]]));
const testo = (x) => JSON.stringify(x) + '\n';
const errori = [];

const [giorni, date, glifi] = await Promise.all([
  tabella(`bussola_anima_giorni?select=${B.COLONNE.giorno}&order=numero_kin.asc`),
  tabella(`bussola_anima_overlay?select=data_gregoriana,numero_kin,${B.COLONNE.fase},${B.COLONNE.pratica}&order=data_gregoriana.asc`),
  tabella(`bussola_anima_giorni?numero_kin=lte.20&select=${B.COLONNE.glifo}&order=numero_glifo.asc`),
]);

// Le tre regole, su ogni riga che c'è: il kin segue la data, la fase segue la data ogni 36 giorni, la pratica segue il kin.
const onda = [];
const pratica = {};
const unaSola = (dove, chiave, valore, etichetta) => {
  if (dove[chiave] === undefined) dove[chiave] = valore;
  else if (testo(dove[chiave]) !== testo(valore)) errori.push(`${etichetta}: due valori diversi`);
};
for (const r of date) {
  const iso = r.data_gregoriana;
  if (r.numero_kin !== B.kinDi(iso)) errori.push(`${iso}: in tabella kin ${r.numero_kin}, dal calcolo ${B.kinDi(iso)}`);
  unaSola(onda, B.postoNellOnda(iso), scegli(r, B.COLONNE.fase), `${iso}, fase dell'onda`);
  unaSola(pratica, r.numero_kin, scegli(r, B.COLONNE.pratica), `${iso}, pratica del kin ${r.numero_kin}`);
}

if (giorni.length !== 260 || giorni.some((g, i) => g.numero_kin !== i + 1)) errori.push(`i kin sono ${giorni.length}, non i 260 in fila`);
if (glifi.length !== 20 || glifi.some((g, i) => g.numero_glifo !== i + 1)) errori.push(`i glifi sono ${glifi.length}, non i venti in fila`);
if (onda.filter(Boolean).length !== B.GIORNI_ONDA) errori.push(`le fasi dell'onda sono ${onda.filter(Boolean).length}, non ${B.GIORNI_ONDA}`);
if (Object.keys(pratica).length !== 260) errori.push(`le pratiche coprono ${Object.keys(pratica).length} kin su 260`);
for (const g of giorni) if (!g.titolo_kin || !g.testo_principale || !g.domanda_riflessione) errori.push(`kin ${g.numero_kin}: manca un testo`);

if (errori.length) {
  console.error(`Il database non torna, la copia non si tocca (${errori.length}):`);
  errori.slice(0, 20).forEach((e) => console.error('  ' + e));
  process.exit(1);
}

const file = new Map([['onda.json', testo(onda)], ['glifi.json', testo(glifi)]]);
for (const g of giorni) file.set(`kin/${g.numero_kin}.json`, testo({ giorno: g, pratica: pratica[g.numero_kin] }));

const diversi = [...file].filter(([nome, atteso]) => {
  const dove = join(CARTELLA, nome);
  return !existsSync(dove) || readFileSync(dove, 'utf8') !== atteso;
}).map(([nome]) => nome);

console.log(`Database: ${giorni.length} kin, ${onda.length} fasi, ${date.length} giorni dal ${date[0].data_gregoriana} al ${date.at(-1).data_gregoriana}; il calendario torna su tutti.`);
if (soloVerifica) {
  console.log(diversi.length ? `Copia da rifare: ${diversi.length} file mancanti o diversi (${diversi.slice(0, 5).join(', ')}…).` : `Copia completa e uguale al database: ${file.size} file.`);
  process.exit(diversi.length ? 1 : 0);
}
mkdirSync(join(CARTELLA, 'kin'), { recursive: true });
for (const nome of diversi) writeFileSync(join(CARTELLA, nome), file.get(nome));
console.log(`Scritti ${diversi.length} file su ${file.size} in dati/bussola/.`);
