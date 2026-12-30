# cristianbresadola.com

Sito pubblico di **Cristian Bresadola**: naturopata, riflessologo, massaggiatore
olistico e formatore. Prodotto da **NosLab S.a.s.**

HTML statico + Tailwind, con i contenuti dinamici (pubblicazioni, rubrica) letti da
Supabase tramite `supabase-js`. Nessun build step: quello che c'è nel repo è quello
che va online.

---

## ⚠️ Il push su `main` PUBBLICA (misurato il 5/10/2026)

Questa sezione diceva il contrario, ed era vero il 27/08/2026: allora il sito
non era collegato a GitHub e un push non innescava niente. Dopo, il sito
Netlify è stato collegato a `Faldrake/sito-cristianbresadola`, ramo `main`,
con le build attive. Il 5/10 i record dei deploy lo dicono senza dubbi: ogni
push su `main` ha prodotto un deploy col suo `commit_ref` (`9d23197`,
`d214354`), online in pochi secondi.

Quindi **si pubblica col push**, e basta:

1. si committano le pagine;
2. se sono state toccate pagine della sitemap, `python strumenti/aggiorna-sitemap.py --scrivi`
   (legge le date dalla storia di git, quindi DOPO il commit delle pagine) e
   si committa `sitemap.xml`;
3. `git push origin main`;
4. si controlla che sia online: `curl` sul dominio, o il record del deploy.

**Non usare più `netlify deploy --prod --dir=.`** Carica la cartella di lavoro
così com'è, compresi i file modificati e non committati, e poi il push
successivo la sovrascrive in silenzio (o viceversa): due canali che si
contendono la produzione, e vince l'ultimo che finisce. Il 5/10 è successo
due volte, per fortuna con lo stesso contenuto.

### Nota storica: il deploy a mano

⚠️ **Niente `--site=<id>`.** Fino al 28/08/2026 questa riga lo consigliava, e
con netlify-cli 26.0.1 non funziona: risponde `Project not found. Please rerun
"netlify link"`. Il flag esiste ancora nell'aiuto del comando, quindi il perche'
non e' chiaro e non lo si inventa qui. Quello che e' verificato e' che la
cartella e' **collegata** (`.netlify/state.json` porta
`a5d1f71e-2030-4d1d-b634-394490a9fad6`) e che senza `--site` la CLI usa quel
collegamento. `netlify status` deve rispondere `Current project:
cristianbresadola`: se risponde altro, **non pubblicare**, perche' senza il
flag l'errore non e' piu' «non parte» ma «parte verso il sito sbagliato».

⚠️ **Se il deploy muore su `UNABLE_TO_VERIFY_LEAF_SIGNATURE`** non e' Netlify:
e' l'antivirus di questa macchina che intercetta il TLS. Il guasto e'
intermittente e colpisce le POST grosse, mentre le chiamate piccole passano.
Riprovare due o tre volte prima di credergli; se insiste, `$env:NODE_OPTIONS =
'--use-system-ca'` e in ultima istanza sospendere la scansione HTTPS per il
tempo del deploy.

---

## Struttura

```
*.html                  le pagine del sito, una per file
cerchio-del-druido/     sezione dedicata
strumenti/              script di servizio, non fanno parte del sito
bussola.html            La Bussola dell'Anima (newsletter)
bussola-oggi.js         che giorno e che kin è, e i testi con la copia di riserva
dati/bussola/           la copia di riserva dei testi (la scrive uno strumento)
404.html                pagina non trovata: la serve Netlify da sola, senza
                        configurarla, e i suoi percorsi sono assoluti perché
                        può comparire sotto una cartella qualsiasi
styles.css              design system: variabili colore e tipografia
tailwind.css            utility
ildegarda-widget.js     widget di chat (vedi sotto)
netlify.toml            header di sicurezza, pretty URLs, cache, redirect 301,
                        e la build: testimonianze, poi CSP
sitemap.xml             solo le pagine indicizzabili; i lastmod seguono la data
                        dell'ultimo commit che ha toccato il file
images/ favicons/       risorse statiche
```

La tipografia usa **due sole variabili** (`--display` e `--body`) con fallback
identici su tutte le pagine. Se aggiungi una pagina, riusale invece di ridichiarare
i font.

---

## Widget Ildegarda

`ildegarda-widget.js` è il widget di chat dell'assistente. È **attivo su 14 pagine**
(chi-sono, consulenze, contatti, cookie-policy, croce-maya, dove-ricevo, formazione,
grazie, idroterapia, ildegarda, index, privacy-policy, riflessologia-plantare,
rubrica), e assente sulle
altre. Il conteggio si rifà senza fidarsi di questa riga:

```bash
grep -rl --include="*.html" 'ildegarda-widget.js' . | wc -l
```

Per accenderlo su una pagina che ancora non ce l'ha basta una riga prima di
`</body>`:

```html
<script src="/ildegarda-widget.js" defer></script>
```

Si inietta in uno shadow root, quindi non interferisce con gli stili della pagina, e
chiede il consenso prima di inviare qualunque cosa. Il backend accetta chiamate solo
dai domini del sito.

---

## Testimonianze

Dal 22/12/2026 la sezione «Testimonianze» della home non si scrive a mano. Le voci le scrive la build, con `strumenti/genera-testimonianze.mjs`, fra i commenti `testimonianze:inizio` e `testimonianze:fine` di `index.html`; lo stesso script riscrive l'elenco dei servizi nelle tendine di `testimonianza.html` e `approva-testimonianza.html`, fra `servizi:inizio` e `servizi:fine`. Quello che sta lì dentro nel repo è la copia di riserva: si correggono i dati nel database, non l'HTML.

- **Come entrano.** Dal link personale `testimonianza.html?t=…` che Cristian manda da Arkana dopo una seduta o un corso, oppure dal modulo aperto, la stessa pagina senza codice, che chiede anche l'email per riconoscere un cliente vero. Nessuna delle due mette niente sul sito.
- **Come escono.** A ogni testimonianza nuova Cristian riceve un avviso (push di Arkana e Telegram) con il link `approva-testimonianza.html?t=…`. Quando preme «Pubblica», o toglie una testimonianza dal sito, il database chiama il build hook di Netlify e la home si riscrive in un paio di minuti.
- **Il database.** Tabelle, RPC, avvisi e build hook sono nella migrazione `20261222120000_le_testimonianze.sql` del repo `ildegarda`. La tabella delle testimonianze non si legge con la chiave pubblica: il sito passa solo dalle RPC.
- **Se Supabase non risponde** durante una build di produzione, la build si ferma e resta online il deploy di prima. Se il database non ha ancora la migrazione, la home tiene le testimonianze del repo. Nelle anteprime e in locale lo script avvisa e va avanti.
- **Per provarlo senza rete:** `node strumenti/genera-testimonianze.mjs --da prova.json` legge un file con `{"pubblicate": […], "servizi": […]}`; con `--stampa` stampa le voci e non scrive niente.
- **La riga sotto le testimonianze** dice come le verifico: la chiede il Codice del Consumo (art. 22, comma 4-bis, dal D.Lgs. 26/2023) a chi pubblica recensioni. Se cambia il modo di verificarle, la riga va cambiata, e con lei il punto 2.7 della privacy.

---

## La Bussola dell'Anima

I testi stanno nel database e si correggono lì. Dal 30/12/2026 la pagina e il riquadro in home non dipendono più dal database per funzionare: il kin e la fase dell'onda si calcolano dalla data, e se il database non risponde entro tre secondi e mezzo, o non ha quel giorno, i testi si leggono da `dati/bussola/`, sullo stesso sito. Il perché e le prove sono in testa a `bussola-oggi.js`.

- **Dopo aver corretto i testi nel database:** `node strumenti/copia-bussola.mjs` riscrive la copia (solo i file cambiati), poi commit. Se ci si dimentica non si rompe niente: la copia si vede solo quando il database tace.
- **Per sapere se è tutto a posto:** `node strumenti/copia-bussola.mjs --verifica` controlla che i 260 kin, le 36 fasi e i venti glifi ci siano, che la copia sia uguale al database e che il calendario torni su ogni riga.
- **L'email del mattino è un'altra cosa:** la manda `bussola-newsletter-send` nel repo `ildegarda`, e legge solo dal database.

---

## Sicurezza

`netlify.toml` imposta HSTS, anti-clickjacking e anti-MIME-sniffing. La CSP invece non è più scritta lì (dal 12/12/2026): la genera `scripts/csp.mjs` a ogni deploy e la scrive in `_headers`, che non sta in git.

- **Gli host consentiti** sono elencati in testa a `scripts/csp.mjs`: se aggiungi uno script o una chiamata verso un dominio nuovo, va aggiunto lì, altrimenti il browser lo blocca.
- **Gli script in linea** sono ammessi uno per uno con il loro hash, calcolato dalla build: chi ne aggiunge o ne ritocca uno non deve fare niente, basta che il deploy passi dal push.
- **Gli attributi `onclick=`, `onmouseover=` e simili non partono più**, e la build si ferma se ne trova uno. Si usa `addEventListener`; per i casi semplici c'è `gestori.js` con tre attributi pronti (`data-blocca`, `data-apri-ildegarda`, `data-sfondo-al-passaggio`).
- **I dati che cambiano da pagina a pagina** non si scrivono dentro uno script, ma in un blocco `<script type="application/json">` letto dallo script (come fa `strumenti/genera-kin.mjs`): altrimenti ogni pagina avrebbe il suo hash e l'intestazione diventerebbe troppo lunga. Anche questo ferma la build.
- **Per provarla in locale:** `node scripts/csp.mjs --stampa` dice quante pagine e quanti script ha trovato e stampa la policy, senza scrivere niente.
- **Il controllo nella build** (`scripts/controlli.mjs`, dal 13/12/2026) ferma il deploy se la sicurezza si allenta: `'unsafe-inline'`, `'unsafe-eval'`, un jolly o uno schema nudo come `https:` negli script, un host della rete di casa (tailnet, `localhost`, IP privati), una direttiva chiusa che si riapre o sparisce (`default-src`, `object-src`, `frame-ancestors`, `base-uri`, `upgrade-insecure-requests`). Guarda anche `netlify.toml`: una CSP rimessa lì (vincerebbe su quella generata e la spegnerebbe senza errori), HSTS sotto un anno, `X-Frame-Options` diverso da `DENY`, `nosniff` o `Referrer-Policy` tolti o indeboliti, una funzione del browser negata che si riapre. Se un giorno serve davvero allargare qualcosa, si cambia la regola in `scripts/controlli.mjs`, apposta e con il motivo, non la si aggira.
- **La controprova:** `node scripts/controlli.mjs` verifica che la policy e il `netlify.toml` di oggi passino e che 24 rotture fatte apposta, in memoria, vengano tutte fermate. Va rilanciata dopo ogni ritocco al controllo.

Nessuna chiave o segreto in questo repo. La publishable key di Supabase presente nel
front-end è pubblica per design; tutto il resto vive nelle variabili d'ambiente delle
Edge Function.

---

*In Lak'ech · A Lak'en ·*
