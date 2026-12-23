// Le copie leggere delle immagini (23/12/2026). Gli originali restano dove sono: li citano i dati strutturati e altri siti. Qui si rifanno le copie in WebP, alle misure che le pagine mostrano davvero, ritagliate dove il riquadro taglia comunque i lati.
// Uso: node strumenti/immagini-leggere.mjs   (serve sharp; lo prende da ~/Lavoro/cortedeitoldi-sito o da NM=<cartella node_modules>)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const NM = process.env.NM || path.join(os.homedir(), 'Lavoro/cortedeitoldi-sito/node_modules');
const sharp = createRequire(NM + '/')('sharp');
const I = path.join(import.meta.dirname, '../images/');
// Le tre con la trama più fitta hanno anche la copia AVIF: MISURATO, a parità di fedeltà (PSNR) pesa circa un quarto in meno di WebP.
// [originale, nome della copia, larghezze, ritaglio centrato [larghezza, altezza] o null, qualità WebP, qualità AVIF]
const COPIE = [
  ['croce_maya_esempio.jpg', 'croce_maya_esempio', [320, 640, 960, 1240], null, 80, 60],
  ['cerchio-hero.jpg', 'cerchio-hero-quadrata', [540, 660, 788], [788, 788], 80, 60],              // il riquadro è sempre 1:1
  ['hero-cristian.jpg', 'hero-cristian-4x5', [640, 799], [799, 999], 80, 60],                 // riquadro 4:5
  ['studio-accoglienza.jpg', 'studio-accoglienza-4x5', [640, 840], [840, 1050], 78],      // riquadro 4:5
  ['studio-lettino.jpg', 'studio-lettino-4x5', [640, 840], [840, 1050], 78],
  ['studio-accoglienza.jpg', 'studio-accoglienza', [760, 1400], null, 78],                // Riflessologia, riquadro 4:3
  ['studio-lettino.jpg', 'studio-lettino', [1400], null, 72],                             // sfondo velato di Riflessologia, schermi larghi
  ['studio-lettino.jpg', 'studio-lettino-telefono', [640], [640, 1050], 72],              // lo stesso sfondo sul telefono: si vede solo il centro
  ['goccia-in-acqua.webp', 'goccia-in-acqua-telefono', [680], [680, 840], 72],            // sfondo di Idroterapia sul telefono
  ['riflessologia-plantare-mappa.jpg', 'riflessologia-plantare-mappa', [480, 760, 1100], null, 78],
  ['logo.jpg', 'logo', [192], null, 85],
  ['floriterapia-fiori-quadrata.webp', 'floriterapia-fiori-quadrata', [180], null, 75],
];
const scrivi = async (s, f, da) => { const r = await s.toFile(I + f); console.log(f.padEnd(44), `${r.width}x${r.height}`.padEnd(10), (r.size / 1024).toFixed(0).padStart(4), 'KB  da', Math.round(fs.statSync(I + da).size / 1024), 'KB'); };
for (const [da, nome, larghezze, ritaglio, q, qa] of COPIE) for (const w of larghezze) {
  const m = await sharp(I + da).metadata();
  const base = () => { let s = sharp(I + da);
    if (ritaglio) s = s.extract({ left: Math.round((m.width - ritaglio[0]) / 2), top: Math.round((m.height - ritaglio[1]) / 2), width: ritaglio[0], height: ritaglio[1] });
    return nome === 'logo' ? s.resize(w, w, { fit: 'fill' }) : s.resize({ width: w, withoutEnlargement: true }); };
  await scrivi(base().webp({ quality: q, effort: 6, smartSubsample: true }), `${nome}-${w}.webp`, da);
  if (qa) await scrivi(base().avif({ quality: qa, effort: 6, chromaSubsampling: '4:4:4' }), `${nome}-${w}.avif`, da);
}
// L'Hunab Ku della Bussola è un disegno in una tinta sola, mostrato al 32%: si tiene la trasparenza e si toglie la grana del colore, che da sola pesava quasi tutto il file. Fuori dal cerchio non c'è disegno. La trasparenza a qualità 70 invece di 90 (23/12/2026) porta il file da 32 a 12 KB, e sul fondo della pagina il colore cambia al massimo di 3 livelli su 255.
{ const da = 'hunab-ku.png', w = 512; const { data, info } = await sharp(I + da).resize(w).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0; const c = [0, 0, 0]; for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) { n++; for (let k = 0; k < 3; k++) c[k] += data[i + k]; } const tinta = c.map(x => Math.round(x / n));
  for (let y = 0; y < info.height; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) data[i + k] = tinta[k]; if (Math.hypot(x - w / 2 + .5, y - info.height / 2 + .5) > w / 2) data[i + 3] = 0; }
  await scrivi(sharp(data, { raw: { width: w, height: info.height, channels: 4 } }).webp({ quality: 100, alphaQuality: 70, effort: 6 }), 'hunab-ku-tinta-512.webp', da); }
