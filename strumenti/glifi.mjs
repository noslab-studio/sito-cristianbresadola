#!/usr/bin/env node
// ============================================================================
//  DISEGNA I VENTI GLIFI DEL TZOLK'IN → images/glifi/<nn>_<nome>.svg
//  Uso: node strumenti/glifi.mjs
//
//  PERCHÉ. Fino al 26/12/2026 il sito usava venti PNG presi da un'agenzia di immagini, con la filigrana ancora visibile. Questi disegni sono originali: i motivi vengono dai segni dei giorni raccolti da Sylvanus G. Morley, «An Introduction to the Study of the Maya Hieroglyphs», 1915, figure 16 (iscrizioni) e 17 (codici), opera di pubblico dominio. Nessun tracciato è ricalcato, né da Morley né dai vecchi file.
//
//  Il tratto è avorio su fondo trasparente, perché il sito mostra i glifi sempre su petrolio. /images/ ha la cache di un anno: se un disegno cambia dopo la pubblicazione, cambia anche la cartella.
//
//  I nomi dei file sono gli stessi dei PNG nel database (01_imix, 02_ik…): le pagine ricavano l'indirizzo da lì. Accanto a ogni segno c'è la figura di Morley da cui viene.
// ============================================================================
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CARTELLA = join(dirname(fileURLToPath(import.meta.url)), '..', 'images', 'glifi');
const INCHIOSTRO = '#F5EFE2';

// Mattoni: c = cerchio vuoto, p = punto pieno, l = linea, q = retino a losanghe dentro una forma.
const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const p = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INCHIOSTRO}" stroke="none"/>`;
const l = d => `<path d="${d}"/>`;
const pieno = d => `<path d="${d}" fill="${INCHIOSTRO}" stroke="none"/>`;
const q = (id, forma, [x0, y0, x1, y1], passo = 9) => {
  let d = '';
  const h = y1 - y0;
  for (let x = x0 - h; x < x1; x += passo) d += `M${x} ${y0}l${h} ${h}M${x + h} ${y0}l${-h} ${h}`;
  return `<clipPath id="${id}"><path d="${forma}"/></clipPath><path clip-path="url(#${id})" stroke-width="2.6" d="${d}"/><path d="${forma}"/>`;
};

const FUORI = 'M128 20C192 20 222 30 222 92C222 154 194 168 128 168C62 168 34 154 34 92C34 30 64 20 128 20Z';
const DENTRO = 'M128 42C180 42 199 50 199 94C199 138 178 147 128 147C78 147 57 138 57 94C57 50 76 42 128 42Z';
const PIEDI = 'M78 172C54 174 40 188 40 206C40 225 53 238 70 238C87 238 98 227 98 208V178M98 208C98 227 111 238 128 238C145 238 158 227 158 208V178M158 208C158 227 169 238 186 238C203 238 216 225 216 206C216 188 202 174 178 172';
const RICCI = 'M57 200C65 190 82 194 82 207C82 219 67 221 64 211M199 200C191 190 174 194 174 207C174 219 189 221 192 211M117 178V198C117 213 139 213 139 198V178';

const SEGNI = {
  // 16a, 17a: la mezzaluna a retino, la fila di gocce, i solchi che scendono.
  '01_imix': q('r', 'M102 40C102 74 154 74 154 40Z', [100, 38, 156, 70]) + l('M90 40C90 88 166 88 166 40') + p(78, 82) + p(97, 94) + p(118, 101) + p(139, 101) + p(160, 94) + p(178, 82) + l('M86 112C86 124 90 136 97 146M107 115C107 126 109 138 113 148M128 116V148M149 115C149 126 147 138 143 148M170 112C170 124 166 136 159 146'),
  // 16c: la T del vento, a doppio contorno.
  '02_ik': l('M92 70H164C172 70 172 88 164 88H143C140 88 139 90 139 94V118C139 129 117 129 117 118V94C117 90 116 88 113 88H92C84 88 84 70 92 70Z') + l('M97 79H159M128 79V117'),
  // 16d-e, 17e: le due palpebre, il cuneo in mezzo, il bordo smerlato con le gocce.
  '03_akbal': l('M57 104C67 92 82 92 92 104C102 92 118 92 128 104C138 92 154 92 164 104C174 92 189 92 199 104') + l('M128 96C124 82 118 70 118 42M128 96C132 82 138 70 138 42') + l('M104 42C106 68 90 84 60 82M152 42C150 68 166 84 196 82') + l('M88 42C88 58 78 66 59 66M168 42C168 58 178 66 197 66') + c(128, 125, 7) + c(92, 122, 5) + c(164, 122, 5),
  // 16f: il seme tagliato in alto, la conca doppia, i tre steli.
  '04_kan': c(128, 66, 16) + l('M118 78C122 68 130 60 140 56') + l('M57 88C76 88 84 114 104 114H152C172 114 180 88 199 88M57 100C72 100 80 126 102 126H154C176 126 184 100 199 100') + l('M114 126V148M128 126V148M142 126V148'),
  // 17g-h: la pelle del serpente a retino, orlata di macchie, sopra il muso.
  '05_chicchan': q('r', 'M136 40C132 66 140 88 164 92C178 94 190 92 202 88V40Z', [128, 38, 204, 94]) + p(128, 56, 5.5) + p(131, 78, 5.5) + p(146, 96, 5.5) + p(168, 104, 5.5) + p(188, 101, 5.5) + c(98, 72, 11) + p(98, 72, 4.5) + p(70, 84, 3.4) + l('M57 99C72 90 88 98 104 102C122 107 140 104 148 114C154 124 144 132 134 126') + l('M57 127C76 121 94 132 112 132C122 132 130 130 134 126') + pieno('M76 95L84 113L92 98Z') + pieno('M106 103L113 119L121 106Z'),
  // 17i: il volto a occhio chiuso, il naso vuoto, la fila dei denti.
  '06_cimi': l('M80 78C88 94 116 94 124 78') + l('M88 89L84 98M102 91V102M116 89L120 98') + l('M57 104H70C80 104 80 116 70 116H58') + l('M66 128H150C162 128 168 120 168 108M84 128V146M101 128V148M118 128V148M135 128V148') + l('M168 108C176 100 176 88 168 82C158 74 160 58 174 54') + p(184, 74, 5) + p(188, 92, 5) + p(184, 110, 5),
  // 16j, 17k: la mano, col segno in alto, le dita a destra e il polso.
  '07_manik': c(86, 118, 21) + c(86, 118, 7) + l('M106 42V52C106 62 120 62 124 54C128 46 134 46 138 54C142 62 156 62 156 52V42') + l('M107 114C124 116 136 112 142 100M107 124C116 126 124 126 132 124') + l('M198 72C182 88 164 92 146 90M199 92C186 106 168 112 150 110M194 114C182 126 166 130 146 128'),
  // 16k-l: la stella a quattro punte fra quattro cerchi.
  '08_lamat': l('M128 58C130 82 140 92 166 94C140 96 130 106 128 131C126 106 116 96 90 94C116 92 126 82 128 58Z') + c(86, 68, 8) + c(170, 68, 8) + c(86, 121, 8) + c(170, 121, 8),
  // 16m: i cerchi nell'acqua.
  '09_muluc': c(128, 94, 9) + c(128, 94, 20) + l('M128 56C162 56 180 62 180 94C180 126 162 133 128 133C94 133 76 126 76 94C76 62 94 56 128 56Z'),
  // 16o, 17o: il cane, col muso a sinistra e l'orecchio macchiato.
  '10_oc': l('M57 95C64 84 76 85 87 81C92 66 108 57 126 62') + c(108, 81, 8.5) + p(108, 81, 3.8) + p(68, 96, 4.4) + l('M126 62C124 46 146 42 156 52C170 44 188 54 184 70C196 80 188 98 174 96C164 106 148 100 150 88C140 84 140 72 148 68') + p(161, 66, 5) + p(168, 82, 5) + l('M57 112C74 104 90 112 104 110C119 108 128 118 122 127C116 135 104 130 106 122') + l('M57 133C74 128 88 137 104 135C112 134 118 131 122 127') + pieno('M74 109L81 125L89 110Z') + l('M140 118C148 126 150 136 146 146M156 114C166 122 168 132 164 142'),
  // 16r, 17p: il tondo appeso e i due panni ai lati.
  '11_chuen': l('M106 42C106 70 150 70 150 42M120 42V61M136 42V61') + l('M57 74C82 72 98 86 98 112C98 126 94 138 88 146M57 87C76 86 86 96 86 112C86 124 82 134 77 142') + l('M199 74C174 72 158 86 158 112C158 126 162 138 168 146M199 87C180 86 170 96 170 112C170 124 174 134 179 142') + l('M112 148V130C112 122 144 122 144 130V148'),
  // 16u, 17r: il volto di profilo con la mandibola e il ricciolo orlato di punti.
  '12_eb': l('M74 60C84 52 102 54 108 64C98 72 82 72 74 60Z') + p(92, 62, 4) + l('M58 82C70 80 76 88 70 96C66 100 60 100 57 98') + l('M58 114C76 108 92 118 108 114C122 110 134 112 136 124C138 134 128 140 120 134') + l('M76 113V124M90 116V127') + l('M156 110C142 98 142 70 164 62C182 56 192 72 184 84C178 92 166 88 168 78') + p(134, 66) + p(130, 80) + p(131, 95) + p(140, 108) + p(146, 53) + p(156, 124) + p(172, 122),
  // 16v, 17s: le due canne che pendono e i pali sotto l'orizzonte.
  '13_ben': l('M57 96H199') + l('M94 42V68C94 80 112 80 112 68V42M144 42V68C144 80 162 80 162 68V42') + l('M92 96V147M106 96V148M150 96V148M164 96V147'),
  // 16x, 17t: il ciglio in alto e le tre macchie del giaguaro.
  '14_ix': l('M58 78C84 100 172 100 198 78') + l('M86 46C82 60 84 74 90 85M107 42C102 58 104 74 109 90M128 42C124 58 125 76 129 92M149 42C146 58 146 74 149 90M170 46C168 60 167 74 169 85') + c(94, 114, 9) + p(94, 114, 4) + c(162, 114, 9) + p(162, 114, 4) + c(128, 129, 9) + p(128, 129, 4),
  // 16y, 17u: l'aquila, con la benda, l'occhio grande e il becco.
  '15_men': l('M60 72C96 60 160 60 196 72') + c(128, 52, 7) + p(94, 54) + p(162, 54) + l('M98 82C110 76 134 76 144 84C138 98 108 100 98 82Z') + p(122, 87, 5.5) + l('M88 78C70 84 62 100 66 122C74 112 82 110 92 112') + l('M92 112C112 108 136 110 158 106C168 104 172 94 168 84M84 126C108 134 140 132 160 124') + l('M108 111V130M126 110V131M144 109V129') + p(182, 92) + p(182, 107) + p(177, 121),
  // 17w: la conchiglia tagliata, con le fasce sui quattro lati.
  '16_cib': l('M126 96C126 90 136 90 137 98C138 108 122 112 115 102C107 88 122 74 138 78C158 83 162 108 148 120C132 134 100 126 96 100C94 86 100 74 108 68') + l('M118 42V58M138 42V58M57 86H82M57 104H82M199 86H174M199 104H174M118 148V136M138 148V136'),
  // 16a'-b', 17x: il ricciolo della terra e il mezzo tondo a retino.
  '17_caban': l('M80 44C74 66 88 82 106 80C124 78 124 56 108 58C98 60 100 72 108 70') + l('M106 80C120 88 100 100 108 112C114 120 104 128 106 140') + q('r', 'M202 74C166 74 166 126 202 126Z', [170, 72, 204, 128]) + l('M200 62C150 62 150 138 196 138'),
  // 16c', 17z: le lame di selce incrociate.
  '18_etznab': l('M66 54L86 66L92 78L108 82L116 94L108 106L92 110L86 122L66 135M190 54L170 66L164 78L148 82L140 94L148 106L164 110L170 122L190 135M116 94H140'),
  // 16d', 17b': il grappolo della tempesta, la pioggia, il mezzo tondo.
  '19_cauac': l('M57 62C90 70 166 70 199 62') + c(112, 78, 9) + c(130, 79, 9) + c(148, 78, 9) + c(121, 94, 9) + c(139, 94, 9) + c(130, 110, 9) + l('M57 88C84 88 84 128 60 130') + p(66, 101) + p(66, 116) + p(178, 82) + p(172, 95) + p(170, 109) + p(174, 123) + l('M130 126C122 132 138 138 130 147'),
  // 16e'-f', 17c': il volto frontale del Signore.
  '20_ahau': c(92, 78, 10) + p(92, 78, 4) + c(164, 78, 10) + p(164, 78, 4) + l('M119 42V88C119 96 137 96 137 88V42') + l('M57 104C92 100 100 100 128 100C156 100 164 100 199 104') + c(128, 123, 13) + c(128, 123, 5),
};

mkdirSync(CARTELLA, { recursive: true });
for (const [nome, interno] of Object.entries(SEGNI)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="none" stroke="${INCHIOSTRO}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"><clipPath id="d"><path d="${DENTRO}"/></clipPath><path stroke-width="8.6" d="${PIEDI}"/><path d="${RICCI}"/><g transform="translate(-10.24 -5.5) scale(1.08)"><path stroke-width="8" d="${FUORI}"/><g clip-path="url(#d)">${interno}</g><path stroke-width="5.4" d="${DENTRO}"/></g></svg>\n`;
  writeFileSync(join(CARTELLA, `${nome}.svg`), svg);
}
console.log(`${Object.keys(SEGNI).length} glifi in images/glifi`);
