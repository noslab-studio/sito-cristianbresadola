# cristianbresadola.com: dal C 55 di NosScan all'A+

Rilievo del 13 dicembre 2026, fra le 21:15 e le 21:40 (ora italiana), tutto in sola lettura: DNS letto via DNS-over-HTTPS su Google e Cloudflare e col risolutore del Mac (da questa rete la porta 53 non esce, quindi i name server di Aruba non si interrogano direttamente), RDAP e whois del registro .com, certificati letti sulla porta 443, il motore di NosScan eseguito in locale. **Nessun record DNS è stato modificato, nessun pannello è stato aperto, nessuna email è stata inviata.**

## In breve

1. **Il voto di oggi è C 55**, base 55, motore `postura-web/2026-12`, misurato alle 21:30 con `voto.mjs`. Le voci aperte sono due, tutte e due nel DNS: DMARC ancora in osservazione (−35) e zona non firmata (−10).
2. **Tutto il resto è già al massimo.** Il livello del sito è A+ 125 a base 100 (CSP +10, HSTS +5, clickjacking +5, Referrer +5). MTA-STS è in `enforce` dal 13 dicembre alle 05:50, TLS-RPT e CAA sono pubblicati, il certificato è stato rinnovato da Netlify ed è valido fino al 13 marzo 2027.
3. **Per l'A+ restano due gesti, tuoi, tutti e due nel pannello di Aruba:**

   | Gesto | Voto dopo, calcolato col motore | Quando |
   |---|---|---|
   | DMARC da `p=none` a `p=quarantine` | **A+ 115**, base 90 | dopo due settimane di rapporti DMARC puliti, cioè verso il 28 dicembre |
   | DNSSEC: «Sblocca», «Attiva DNSSEC», «Blocca» | **A+ 125**, base 100, nessuna voce aperta | quando decidi, in un'ora morta, e comunque prima dell'11 febbraio |

4. **L'ordine non cambia il punto d'arrivo.** Lo strumento indica prima la quarantena, perché è il gesto che da solo porta all'A+. Ti consiglio però di fare DNSSEC per primo, in una di queste sere: la quarantena deve comunque aspettare i rapporti, DNSSEC non aspetta niente, e così un gesto resta separato dall'altro (se qualcosa si rompe, si sa quale). Fatto prima, il voto passa da C 55 a B− 65 e il giorno della quarantena arriva dritto ad A+ 125.
5. **DNSSEC serve anche a tenere l'A+, non solo a chiudere il referto.** Verso l'11 febbraio il certificato del sito entra negli ultimi 30 giorni, e il motore toglie 10 punti finché Netlify non lo rinnova. Con la sola quarantena il voto in quei giorni scende a B+ 80; con anche DNSSEC resta A+ 115.

## 1. Lo stato letto

Il seriale della zona è `2026121301`. L'ultimo gesto registrato su questa zona è del 13 dicembre: l'`id` di `_mta-sts` cambiato alle 05:50 col tuo via, quando la policy è passata a `enforce` (pubblicato da Aruba alle 06:06). Alle 02:21 era stato aggiunto un record nella zona di noslab.it, non in questa: l'autorizzazione ai rapporti DMARC, al punto 4. I record letti stasera sono quelli del diario di quei gesti, senza sorprese.

```
cristianbresadola.com.             SOA    dns4.arubadns.cz. hostmaster.cristianbresadola.com. 2026121301 10800 3600 604800 3600
cristianbresadola.com.             NS     dns.technorail.com. dns2.technorail.com. dns3.arubadns.net. dns4.arubadns.cz.
cristianbresadola.com.             A      75.2.60.5                                   (Netlify)
www.cristianbresadola.com.         CNAME  cristianbresadola.netlify.app.
arkana.cristianbresadola.com.      CNAME  arkana-crm.netlify.app.                     (anche app.)
cristianbresadola.com.             MX     1 smtp.google.com.
cristianbresadola.com.             TXT    "v=spf1 include:_spf.google.com ~all"
_dmarc.cristianbresadola.com.      TXT    "v=DMARC1; p=none; rua=mailto:info@noslab.it; adkim=r; aspf=r;"
google._domainkey, resend._domainkey, a1._domainkey   TXT  le tre chiavi DKIM (Google, Resend, la vecchia casella Aruba)
send.cristianbresadola.com.        MX     10 feedback-smtp.eu-west-1.amazonses.com.   (la busta di Resend)
send.cristianbresadola.com.        TXT    "v=spf1 include:amazonses.com ~all"
mta-sts.cristianbresadola.com.     CNAME  cristianbresadola-mta-sts.netlify.app.
_mta-sts.cristianbresadola.com.    TXT    "v=STSv1; id=20261213055021"
_smtp._tls.cristianbresadola.com.  TXT    "v=TLSRPTv1; rua=mailto:info@noslab.it"
cristianbresadola.com.             CAA    0 issue "letsencrypt.org"
cristianbresadola.com.             CAA    0 iodef "mailto:info@noslab.it"
cristianbresadola.com.             DNSKEY (nessuna: la zona non è firmata)
cristianbresadola.com.             DS     (nessuno al registro .com)
cristianbresadola.com._report._dmarc.noslab.it.  TXT  "v=DMARC1"           (nella zona di noslab.it)
```

Al registro .com (RDAP di Verisign e whois): registrar Tucows, che è il fornitore di Aruba per i `.com`; stato `client transfer prohibited` e `client update prohibited`, cioè il blocco messo da Aruba; `delegationSigned: false`; ultima modifica il 4 novembre 2026; scadenza il 24 febbraio 2027.

La policy MTA-STS risponde 200, `text/plain`, senza redirect, su `https://mta-sts.cristianbresadola.com/.well-known/mta-sts.txt`:

```
version: STSv1
mode: enforce
mx: smtp.google.com
max_age: 604800
```

I certificati sotto il dominio sono tutti di Let's Encrypt, quindi il CAA non ferma nessun rinnovo: apice e `www` fino al 13 marzo 2027, `mta-sts` fino al 12 marzo, `arkana` e `app` (sito Arkana) fino al 27 gennaio. `mx.cristianbresadola.com` non esiste più dal passaggio della posta a Google.

## 2. Il voto, voce per voce

| Controllo | Oggi | Dopo la quarantena | Dopo anche DNSSEC | Dove si corregge |
|---|---|---|---|---|
| Mittente falsificabile (DMARC) | −35, critico | 0 | 0 | DNS |
| DNSSEC | −10 | −10 | 0 | DNS e registro .com |
| MTA-STS | 0 (`enforce` dal 13 dicembre) | 0 | 0 | fatto |
| CAA | 0 | 0 | 0 | fatto |
| SPF, DKIM | 0 | 0 | 0 | fatto |
| Certificato | 0 (89 giorni alla scadenza) | 0 | 0 | Netlify, da sé |
| `security.txt` | 0 | 0 | 0 | repo, fatto |
| Content-Security-Policy | 0 (bonus +10) | +10 | +10 | repo, generata dalla build |
| HSTS | 0 (bonus +5) | +5 | +5 | repo (vedi punto 9) |
| Anti-clickjacking, `Referrer-Policy` | 0 (bonus +5 e +5) | +10 | +10 | repo |
| **Base** | **55** | **90** | **100** | |
| **Bonus contati** | 0 (base sotto 90) | 25 | 25 | |
| **Voto** | **C, 55** | **A+, 115** | **A+, 125** | |

La quarantena vale più dei suoi 35 punti: porta la base a 90, e da 90 in su il motore conta i 25 punti di bonus che il sito ha già.

### Le strade, una per una

Ogni riga è calcolata col motore, non stimata. Prima la misura vera, poi il motore rigiudica solo il record che il gesto cambia, con il valore esatto proposto qui sotto al posto di quello di oggi (il DMARC passa dal suo analizzatore, il DNSSEC e il certificato dai loro); tutte le altre voci restano quelle misurate stasera. Controprova: lo scenario «niente» ridà C 55, il voto della misura vera.

| Che cosa fai | Base | Bonus contati | Voto | Voci aperte |
|---|---|---|---|---|
| Niente | 55 | 0 | C 55 | DMARC −35, DNSSEC −10 |
| Solo DNSSEC | 65 | 0 | B− 65 | DMARC −35 |
| Solo la quarantena | 90 | 25 | **A+ 115** | DNSSEC −10 |
| Quarantena e DNSSEC | 100 | 25 | **A+ 125** | nessuna |
| Rifiuto (`p=reject`) e DNSSEC | 100 | 25 | A+ 125 | nessuna: il rifiuto non sposta il voto |
| Solo la quarantena, certificato a 20 giorni dalla scadenza | 80 | 0 | B+ 80 | DNSSEC −10, certificato −10 |
| Quarantena e DNSSEC, certificato a 20 giorni | 90 | 25 | A+ 115 | certificato −10 |
| Errore: quarantena aggiunta accanto al record vecchio | 65 | 0 | B− 65 | DMARC −35 (due record valgono nessuno) |
| Errore: quarantena con `pct=0` | 65 | 0 | B− 65 | DMARC −35 |
| Guasto: zona firmata ma rotta (bogus) | 75 | 0 | B 75 | DNSSEC −25, e il sito sparisce per chi valida |

## 3. Chi spedisce posta come `@cristianbresadola.com`

Con la quarantena un messaggio che non passa né l'SPF allineato né la DKIM allineata finisce nello spam di chi lo riceve. Quindi prima si guarda chi scrive «da» questo dominio, e ogni mittente deve passare almeno una delle due.

| Mittente | Indirizzi | Da dove | SPF allineato | DKIM allineato | Prova |
|---|---|---|---|---|---|
| Tu da Gmail, con «Invia messaggio come» nella casella di cristian@noslab.it | `info@` | Google Workspace di NosLab, dove cristianbresadola.com è dominio secondario | no: la busta è di noslab.it | sì, selettore `google`, `d=cristianbresadola.com` | messaggio di prova del 12 dicembre alle 11:51: `dkim=pass`, `dmarc=pass` |
| Le function di Ildegarda: Bussola (invio, iscrizione, disiscrizione), Sentinella della Bussola, Arkana (notifiche, promemoria, comunicazioni ai clienti) | `bussola@`, `info@`, `noreply@` | Resend, cioè Amazon SES `eu-west-1` | sì, rilassato: la busta è `@send.cristianbresadola.com` | sì, selettore `resend`, `d=cristianbresadola.com` | intestazioni di un messaggio dell'11 dicembre; mittenti cercati nel codice dei repository di lavoro |
| La vecchia casella Aruba, se un telefono o un programma la usa ancora per spedire | `info@`, `postmaster@` | SMTP di Aruba | no: l'SPF non include più Aruba | sì, selettore `a1`, finché la chiave resta pubblicata | nessun uso visto dopo il 12 dicembre |

Altri servizi che ti mandano posta o la mandano ai tuoi clienti (le notifiche dei moduli di Netlify, le ricevute di Stripe, gli inviti di Google Calendar) di solito scrivono «da» un indirizzo loro, e allora la DMARC di cristianbresadola.com non li riguarda. Non ho verificato che in nessuno sia acceso un dominio personalizzato per la posta: se lo fosse, comparirebbe nei rapporti.

**Quello che il codice non può dire** lo diranno i rapporti: un vecchio account di posta Aruba su un telefono o su un Mac, un programma di fatturazione o un servizio di newsletter che spedisce «da info@cristianbresadola.com», una stampante. Se ne usi uno, dillo prima della quarantena.

## 4. DMARC in quarantena

### Prima: due settimane di rapporti

I rapporti DMARC vanno a `info@noslab.it`, cioè su un altro dominio. Chi li manda prima controlla che noslab.it li accetti, e il record di autorizzazione nella zona di noslab.it c'è dal 13 dicembre alle 02:42 (riletto stasera: `"v=DMARC1"`). Il primo rapporto di Google è atteso fra il 14 e il 15 dicembre, mittente `noreply-dmarc-support@google.com`, oggetto «Report domain: cristianbresadola.com Submitter: google.com», un allegato XML compresso. Da lì contano le due settimane, quindi la quarantena verso il 28 dicembre.

In ogni rapporto, per ogni riga `record`, contano `source_ip`, `count` e i due esiti in `policy_evaluated`. Va tutto bene finché ogni sorgente con `dkim` e `spf` entrambi `fail` è qualcuno che non sei tu (uno che prova a spedire a tuo nome). Se trovi una sorgente tua, prima la si sistema.

### Il record

Si **modifica** quello che c'è, non se ne aggiunge un secondo:

```
_dmarc.cristianbresadola.com.  TXT  "v=DMARC1; p=quarantine; adkim=r; aspf=r; pct=100; fo=1; rua=mailto:info@noslab.it"
```

`adkim=r` e `aspf=r` restano rilassati perché la busta di Resend è `send.cristianbresadola.com`. `fo=1` senza un indirizzo `ruf` non fa niente: sta nel record per uguaglianza con noslab.it. `sp` non serve: i sottodomini ereditano la quarantena.

### I passi nel pannello di Aruba

1. Prima di entrare, avvisa le sessioni che lavorano su Aruba: il pannello tiene un solo dominio per volta, e due sessioni dentro insieme possono far cadere un clic sul dominio sbagliato.
2. Area clienti → Hosting e domini → cristianbresadola.com → Pannello di controllo → Dominio → Gestione DNS e Name Server (si apre `dns-panel.aruba.it`).
3. Filtro TXT, riga `_dmarc`, «Modifica». Nel valore metti `v=DMARC1; p=quarantine; adkim=r; aspf=r; pct=100; fo=1; rua=mailto:info@noslab.it`, senza virgolette se il campo le aggiunge da sé. TTL 1 ora. «Pianifica operazione» non spuntato.
4. Salva. Aruba risponde «Operazione andata a buon fine» e pubblica la zona nuova in un quarto d'ora o venti minuti. Gli altri TXT non si toccano.

### La verifica

Una riga sola, quella nuova (va bene anche `dig +short TXT _dmarc.cristianbresadola.com`, se la rete lascia uscire la porta 53):

```bash
curl -s -H 'accept: application/dns-json' "https://cloudflare-dns.com/dns-query?name=_dmarc.cristianbresadola.com&type=TXT" | python3 -c 'import sys,json; [print(a["data"]) for a in json.load(sys.stdin).get("Answer",[])]'
```

Poi il voto, che deve dire A+ 115 con la sola voce `dnssec` aperta (o A+ 125 senza voci, se DNSSEC è già fatto):

```bash
cd ~ && node ~/.claude/skills/siti-a-piu/scripts/voto.mjs cristianbresadola.com
```

Il Check Express pubblico riusa la misura per 24 ore: il voto nuovo lo dice `voto.mjs`, il sito lo mostra il giorno dopo.

### I rischi

- **Un record solo.** Con due record DMARC i riceventi li scartano tutti e il voto torna a B− 65 (calcolato).
- **Da non togliere con la quarantena in vigore:** il TXT `google._domainkey` e l'autenticazione avviata nella Console di Google, senza cui la posta scritta come alias non passa (Gmail la spedisce con la busta di noslab.it, e regge solo la firma); `resend._domainkey`, che regge Bussola, Sentinella e Arkana; `a1._domainkey`, finché la casella Aruba non è staccata da tutti i dispositivi.
- **Un mittente nuovo** (una newsletter, un gestionale) entra con la sua firma DKIM sul dominio **prima** di spedire, non dopo.
- **I rapporti dipendono da noslab.it.** Se un giorno qualcuno toglie il record `cristianbresadola.com._report._dmarc` dalla zona di noslab.it, o chiude la casella info@noslab.it, i rapporti smettono di arrivare senza un errore. La quarantena continua a proteggere e il voto non cambia, ma non si vede più chi spedisce a tuo nome. Sono rapporti del tuo dominio personale dentro una casella di NosLab: è la scelta del 12 dicembre (tutti i rapporti in un posto solo), e contengono indirizzi IP e conteggi, non il testo dei messaggi. L'alternativa è `rua=mailto:info@cristianbresadola.com`, che arriva nella casella di cristian@noslab.it e non chiede autorizzazioni.

### Come tornare indietro

Rimetti il valore di oggi, `v=DMARC1; p=none; rua=mailto:info@noslab.it; adkim=r; aspf=r;`. Il TTL è un'ora: in un'ora vale ovunque. Il voto torna a C 55 (o B− 65 se DNSSEC è acceso).

### Dopo: il rifiuto, facoltativo

`p=reject` al posto di `p=quarantine`, il resto uguale, dopo almeno altre quattro settimane di rapporti puliti. Non sposta il voto (A+ 125 anche così, calcolato): serve solo a chi riceve, che scarta invece di mettere nello spam.

## 5. DNSSEC

### Come funziona su Aruba per un `.com`

Aruba firma la zona e manda da sé il record DS al registro .com: non si scrive nessun record a mano. Funziona già su altri `.com` con questi stessi name server e lo stesso registrar: vallidelnoce.com e puntoriflesso.com hanno il DS al registro (riletto stasera), equilibryumholos.com dal 13 dicembre (DS 51996 arrivato quattro minuti dopo l'attivazione, dominio ribloccato, validazione che passa). Il passo in più è lo sblocco: il blocco di Aruba mette `client update prohibited`, che impedisce al registro di ricevere il DS, quindi si sblocca, si attiva, si aspetta il DS e solo dopo si riblocca.

### Quando

In un'ora morta, con qualcuno che segue la verifica minuto per minuto. Su noslab.net il 12 dicembre Aruba ha consegnato il DS prima che la zona firmata fosse su tutti e quattro i name server, e per una decina di minuti chi valida riceveva SERVFAIL; su equilibryumholos.com la validazione è andata a singhiozzo per un quarto d'ora. Qui vorrebbe dire sito irraggiungibile per quei minuti per chi usa un risolutore che valida (Google e Cloudflare compresi) e posta in arrivo ritardata, non persa, perché chi spedisce riprova. Quindi: una sera fra le 21 e le 5, non a cavallo delle 6 (avvisi della Sentinella), non durante i promemoria serali ai clienti, non nel giorno in cui parte la Bussola. Prima dell'11 febbraio, per il motivo del punto 5 dell'«In breve».

### I passi nel pannello di Aruba

1. Avvisa le sessioni che lavorano su Aruba (un dominio per volta nel pannello).
2. Pannello di controllo di cristianbresadola.com → Dominio → «Codice di autorizzazione» → «Sblocca». Non premere «Richiedi codice».
3. Aspetta che il registro veda lo sblocco (su equilibryumholos.com ci sono voluti pochi secondi): lo stato non deve più dire `clientUpdateProhibited`.

   ```bash
   whois -h whois.verisign-grs.com cristianbresadola.com | grep -iE 'status|dnssec'
   ```

4. Gestione DNS e Name Server → «Attiva DNSSEC» → «Continua». Il pannello dice «DNSSEC in attesa di attivazione».
5. Segui, ogni minuto, il DS al registro e la risposta dei risolutori che validano. Questo comando funziona anche da una rete che non lascia uscire la porta 53:

   ```bash
   while true; do date +%H:%M:%S; curl -s https://rdap.verisign.com/com/v1/domain/cristianbresadola.com | python3 -c 'import sys,json; j=json.load(sys.stdin); print("  registro:", ", ".join(j["status"]), "| DS:", j["secureDNS"]["delegationSigned"])'; for r in https://dns.google/resolve https://cloudflare-dns.com/dns-query; do curl -s -H 'accept: application/dns-json' "$r?name=cristianbresadola.com&type=MX&do=1" | python3 -c 'import sys,json; j=json.load(sys.stdin); print("  ", sys.argv[1].split("/")[2], "status", j["Status"], "AD", j["AD"])' "$r"; done; sleep 60; done
   ```

   `status 0` vuol dire che risponde; `status 2` è SERVFAIL, cioè il buco di quei minuti. Da una rete in cui la porta 53 esce, in più, le firme sui quattro name server (ognuno deve dare un numero sopra zero):

   ```bash
   for ns in dns.technorail.com dns2.technorail.com dns3.arubadns.net dns4.arubadns.cz; do echo "$ns: $(dig +norec +dnssec SOA cristianbresadola.com @$ns | grep -c RRSIG)"; done
   ```

6. **Solo quando** il DS c'è (`DS: True`), i quattro name server firmano e tutti e due i risolutori danno `status 0` con `AD True`: «Codice di autorizzazione» → «Blocca». Poi il comando del passo 3: devono tornare `clientTransferProhibited` e `clientUpdateProhibited`, e il DS deve restare.
7. Il voto: B− 65 se la quarantena non c'è ancora, A+ 125 senza voci aperte se c'è.

DNSSEC acceso sull'apice vale anche per `www`, `arkana`, `app` e `mta-sts`, che sono nomi della stessa zona.

### I rischi, che restano anche a cose fatte

1. **Mai cambiare i name server né trasferire il dominio con DNSSEC attivo**, nemmeno verso un altro fornitore DNS o verso il DNS di Netlify. Prima «Disattiva DNSSEC», si aspetta un giorno, poi si sposta. Al contrario il dominio sparisce, sito e posta insieme, per chiunque usi un risolutore che valida.
2. **La pratica di cambio d'intestatario a NosLab S.a.s.**, aperta su Aruba il 1° novembre, prevede anche di spostare dominio e servizi sull'account aziendale. Se è ancora aperta, chiedi ad Aruba se lo spostamento rifà la zona DNS: se sì, DNSSEC va acceso dopo lo spostamento, oppure spento prima. Il cambio d'intestatario in sé non tocca il DS.
3. **Non spegnere e riaccendere a raffica**: ogni giro cambia la chiave.
4. **Le firme di Aruba hanno un ciclo settimanale** e si rinnovano da sole; «valide ancora 7 giorni» a metà settimana è normale.
5. **I nomi della zona diventano elencabili**: Aruba firma con NSEC, e la catena elenca tutti i nomi (`www`, `arkana`, `app`, `send`, `mta-sts`, le chiavi DKIM). Oggi niente di riservato; un sottodominio di prova per un progetto sotto velo non resterebbe nascosto.
6. **Il guasto si vede così**: SERVFAIL da Google e Cloudflare mentre i name server di Aruba rispondono. Il voto scenderebbe a B 75 (calcolato), ma soprattutto il sito non si apre per chi valida. Rimedio: il ritorno qui sotto, e un ticket ad Aruba.

### Come tornare indietro

Prima «Sblocca» (col dominio bloccato il registro non toglie il DS, e un DS senza zona firmata spegne sito e posta per chi valida), poi «Disattiva DNSSEC», aspetta che il DS sparisca dal registro (`DS: False` nel comando del passo 5) e ancora un giorno per le memorie dei risolutori, poi «Blocca».

## 6. MTA-STS, TLS-RPT e CAA: già a posto

- **MTA-STS** è in `enforce`, ed è sicuro perché la posta è su Google: il certificato del server di posta (intestato a `mx.google.com`) copre `smtp.google.com`, l'unico MX, che è la riga `mx` della policy (letto con `starttls.mjs` il 13 dicembre alle 05:43, prima del passaggio). La policy è servita 200, `text/plain`, senza redirect, da un sito Netlify a parte, così la posta non dipende dal sito. **Se un giorno cambi gli MX**: prima la policy nuova e un `id` nuovo, poi aspetti sette giorni (`max_age`), poi cambi gli MX. Al contrario, con `enforce`, chi rispetta MTA-STS smette di consegnare.
- **TLS-RPT** manda i rapporti a info@noslab.it, e a differenza della DMARC non chiede autorizzazioni all'altro dominio. In ogni rapporto `"policy-type": "sts"` deve avere `total-failure-session-count` a zero; se compare un errore, il ritorno è la policy in `testing` e un `id` nuovo.
- **CAA** autorizza solo Let's Encrypt, ed è giusto oggi: tutti e cinque i certificati sotto il dominio sono suoi (punto 1). Un servizio futuro con un'altra autorità (un dominio personalizzato di Google o di Cloudflare) non otterrebbe il certificato finché non aggiungi la sua riga `issue`: va fatto prima, non dopo.

## 7. Il calendario

| Quando | Che cosa | Chi |
|---|---|---|
| 14-15 dicembre | primi rapporti DMARC di Google in info@noslab.it; rapporti TLS-RPT dei primi giorni di `enforce` senza fallimenti | chi legge info@noslab.it |
| una sera a scelta, prima dell'11 febbraio | DNSSEC (punto 5) | tu, nel pannello |
| verso il 28 dicembre | DMARC in quarantena, se i rapporti sono puliti (punto 4) | tu, nel pannello |
| verso il 28 dicembre | Netlify rinnova il certificato di `arkana` e `app` (scade il 27 gennaio) | Netlify, da sé |
| verso l'11 febbraio 2027 | il certificato del sito entra negli ultimi 30 giorni: −10 finché Netlify non lo rinnova (con DNSSEC il voto resta A+ 115) | Netlify, da sé |
| prima del 24 febbraio 2027 | rinnovo del dominio, che secondo il diario del 12 dicembre ha il rinnovo automatico spento; il rinnovo non tocca DNSSEC | tu, su Aruba |
| da fine gennaio, facoltativo | DMARC in rifiuto | tu |

## 8. Dopo ogni passo: la verifica

```bash
cd ~ && node ~/.claude/skills/siti-a-piu/scripts/voto.mjs cristianbresadola.com
```

Sola lettura, non consuma Check Express. Esce con 1 finché il verdetto è «non consegnabile» (oggi, perché C non è A+) e con 0 quando il dominio è A+. Dopo ogni gesto si riporta il voto misurato, non quello di questa pagina.

## 9. Trovato strada facendo

1. **L'HSTS del sito ha `preload`** (`max-age=63072000; includeSubDomains; preload`, scritto nell'audit del 9 maggio 2026), ed è da lì che viene il bonus HSTS di 5 punti. La regola 9 della skill dei siti A+, scritta dopo, dice niente `preload` salvo una tua decisione per un dominio preciso: la lista è pubblica, difficile da lasciare, e lega all'HTTPS ogni sottodominio futuro. Senza `preload` il bonus HSTS non c'è più e il voto finale ha 5 punti in meno, sempre A+. Tenerlo o toglierlo è una tua decisione: qui non è stato toccato.
2. **Il dominio scade il 24 febbraio 2027**, fra 73 giorni.
3. **Il metro del certificato.** Il motore toglie 10 punti a ogni certificato con meno di 30 giorni, che è proprio la finestra in cui Netlify li rinnova: è ciò che rende DNSSEC necessario per tenere l'A+ a ogni rinnovo. Se sia un difetto da correggere nel motore è già fra le decisioni aperte del 13 dicembre.
4. **Da questa rete la porta 53 non esce**: `dig` verso i name server di Aruba e verso 1.1.1.1 o 8.8.8.8 va in timeout, mentre il risolutore del Mac e il DNS-over-HTTPS rispondono. Per questo le verifiche qui sopra hanno sempre una forma con `curl`.
5. **Questa cartella `docs/` è nuova**, e il sito si pubblica dalla radice del repo: `netlify.toml` ha una regola che la fa rispondere 404, come già `strumenti/` e `scripts/`.

## 10. Che cosa non è stato fatto, e che cosa non è verificato

- Nessuna modifica al DNS, nessun accesso al pannello di Aruba, nessuna email.
- Non ho letto la casella info@noslab.it: se il primo rapporto DMARC sia già arrivato non lo so.
- I name server di Aruba non li ho interrogati direttamente (porta 53 chiusa da qui): i record li ho letti dai risolutori di Google e Cloudflare, che hanno risposto dai server di Aruba, e dal risolutore del Mac.
- L'allineamento di Gmail e di Resend viene dalle intestazioni lette l'11 e il 12 dicembre, non da un messaggio di stasera.
- I nomi delle voci del pannello di Aruba vengono dal diario dei gesti del 12 e 13 dicembre, non da una visita di stasera.
- Lo stato della pratica di cambio d'intestatario non l'ho verificato.

## Voto atteso alla fine

**A+ 125**, base 100 e 25 punti di bonus, nessuna voce aperta nel referto. Dopo ogni gesto si rimisura con `voto.mjs` e si scrive qui sotto il voto vero.
