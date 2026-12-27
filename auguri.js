/* GLI AUGURI DI NATALE E DELLE FESTE (25/12/2026). Una notte di neve in valle, dove la stella di Natale è il Vegvisir dell'emblema del Cerchio, disegnato linea per linea dalla luce.

   Si vedono dal 25 dicembre 2026 al 6 gennaio 2027 e poi si spengono da soli: dopo quella data questo file esce alla prima riga utile e si può togliere.
   Lo stesso file, identico, sta sul sito e in Arkana: cambiano solo le parole.

   SUL SITO NON SALVA NIENTE NEL BROWSER, apposta: la Cookie Policy elenca una per una le voci che il sito scrive, e un «già visto» sarebbe una voce in più da dichiarare. Si apre a chi entra nella home da fuori; chi ricarica, torna indietro o arriva da un'altra pagina del sito non lo rivede.
   Per rivederlo quando si vuole: ?auguri in fondo all'indirizzo. */
(function () {
  'use strict';
  var PRIMO = '2026-12-25', ULTIMO = '2027-01-06', FINO_A_NATALE = '2026-12-26';
  var ATTESA_MS = 1400;

  var radice = document.documentElement;
  var arkana = document.getElementById('app-view');
  var aRichiesta = /[?&]auguri\b/.test(location.search);
  var ora = new Date();
  var oggi = ora.getFullYear() + '-' + ('0' + (ora.getMonth() + 1)).slice(-2) + '-' + ('0' + ora.getDate()).slice(-2);
  if (!aRichiesta && (oggi < PRIMO || oggi > ULTIMO)) return;
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;

  var natale = aRichiesta || oggi <= FINO_A_NATALE;
  var PAROLE = arkana ? {
    titolo: natale ? 'Buon Natale, Cristian' : 'Buone feste, Cristian',
    testo: 'Richieste e appuntamenti restano al loro posto. Goditi la festa.',
    firma: '',
    bottone: 'Entra in Arkana'
  } : {
    titolo: natale ? 'Buon Natale e buone feste' : 'Buone feste',
    testo: 'Grazie a chi quest’anno è venuto in studio, a chi mi ha scritto e a chi ha letto il Cerchio. Ti auguro giornate lente, con le persone a cui vuoi bene.',
    firma: 'Cristian',
    bottone: 'Buone feste anche a te'
  };

  var fermo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var STILE = [
    '#auguri{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;color:#EEF3F6;overflow:auto;overscroll-behavior:contain;display:none;font-family:var(--body,var(--font-body,system-ui,sans-serif))}',
    '#auguri[open]{display:grid;place-items:center;animation:au-entra .5s ease both}',
    '#auguri.au-esce{animation:au-esce .35s ease both}',
    '#auguri::backdrop{background:rgba(9,22,24,.8)}',
    '#auguri *{box-sizing:border-box}',
    '.au-carta{position:relative;width:min(1040px,calc(100% - 3rem));height:min(640px,calc(100dvh - 3rem));min-height:24rem;border-radius:4px;overflow:hidden;background:#12282B;box-shadow:0 30px 80px rgba(0,0,0,.45);cursor:crosshair}',
    '.au-scena{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0}',
    '.au-neve{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}',
    '.au-parole{position:relative;z-index:2;width:46%;margin:0;padding:clamp(1.75rem,9%,5.5rem) 0 0 6.5%;outline:none;pointer-events:none}',
    '.au-parole h2{margin:0 0 1.1rem;font-family:var(--display,var(--font-display,Georgia,serif));font-weight:400;font-size:clamp(2.1rem,min(5.2vw,9.5vh),3.9rem);line-height:1.06;letter-spacing:-.015em;color:#EEF3F6;text-wrap:balance}',
    '.au-parole p{margin:0 0 1rem;max-width:25rem;font-size:1.0625rem;line-height:1.6;color:#DBE7EC;text-wrap:pretty}',
    '.au-parole .au-firma{font-family:var(--display,var(--font-display,Georgia,serif));font-size:1.3rem;color:#EFC098}',
    '.au-ok{pointer-events:auto;display:inline-block;margin-top:.5rem;min-height:3rem;padding:.75rem 1.6rem;border:0;border-radius:2px;background:#E59856;color:#12282B;font:500 1rem/1.4 var(--body,var(--font-body,system-ui,sans-serif));cursor:pointer}',
    '.au-ok:hover{background:#EFC098}',
    '.au-x{position:absolute;z-index:3;top:.75rem;right:.75rem;width:2.75rem;height:2.75rem;padding:0;border:0;border-radius:2px;background:rgba(18,40,43,.6);color:#EEF3F6;cursor:pointer}',
    '.au-x:hover{background:#12282B}',
    '.au-x svg{display:block;margin:auto}',
    '.au-ok:focus-visible,.au-x:focus-visible{outline:3px solid #EEF3F6;outline-offset:3px}',
    '.au-gesto{position:absolute;z-index:2;left:0;right:0;bottom:.9rem;margin:0;text-align:center;font-size:.875rem;color:#12282B;pointer-events:none}',
    '.au-tratto{fill:none;stroke:#F6D3A6;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0;animation:au-tratto .75s ease-out var(--d) forwards}',
    '.au-dopo{opacity:0;animation:au-accende 1.4s ease-out 2.5s forwards}',
    '.au-respira{transform-box:fill-box;transform-origin:center;animation:au-respira 5s ease-in-out 4s infinite}',
    '.au-brilla{animation:au-brilla 3.6s ease-in-out var(--d) infinite}',
    '.au-fumo{fill:none;stroke:#DBE7EC;stroke-linecap:round;opacity:.35;stroke-dasharray:.35 .65;animation:au-fumo 7s linear infinite}',
    '@keyframes au-entra{from{opacity:0}to{opacity:1}}',
    '@keyframes au-esce{from{opacity:1}to{opacity:0}}',
    '@keyframes au-tratto{0%{opacity:0;stroke-dashoffset:1}8%{opacity:1}100%{opacity:1;stroke-dashoffset:0}}',
    '@keyframes au-accende{to{opacity:1}}',
    '@keyframes au-respira{50%{transform:scale(1.07);opacity:.82}}',
    '@keyframes au-brilla{50%{opacity:.25}}',
    '@keyframes au-fumo{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}',
    '@media (max-width:719px){.au-carta{width:calc(100% - 1.5rem);height:calc(100dvh - 1.5rem);min-height:34rem}.au-parole{width:auto;padding:0 1.5rem;position:absolute;left:0;right:0;top:36%;text-align:center}.au-parole p{margin-left:auto;margin-right:auto;font-size:1rem;line-height:1.55;text-wrap:balance}.au-parole h2{font-size:clamp(1.9rem,min(9.4vw,6.4vh),2.9rem);margin-bottom:.8rem}}',
    '@media (max-width:719px) and (max-height:743px){.au-carta{min-height:31rem}.au-parole{top:29%}.au-parole p{font-size:.95rem;line-height:1.5;margin-bottom:.6rem}.au-parole .au-firma{font-size:1.15rem;margin-bottom:.4rem}.au-ok{margin-top:.25rem}}',
    '@media (max-width:719px) and (max-height:619px){.au-parole{top:27.5%}.au-parole .au-firma,.au-gesto{display:none}}',
    '@media (min-width:720px) and (max-height:520px){.au-carta{height:calc(100dvh - 1rem);min-height:20rem}.au-parole{padding-top:1.25rem;width:52%}.au-parole h2{font-size:1.9rem;margin-bottom:.5rem}.au-parole p{font-size:.95rem;line-height:1.45;margin-bottom:.5rem}.au-gesto{display:none}}',
    '@media (prefers-reduced-motion:reduce){#auguri[open],#auguri.au-esce,.au-tratto,.au-dopo,.au-respira,.au-brilla,.au-fumo{animation:none}.au-tratto{opacity:1;stroke-dashoffset:0}.au-dopo{opacity:1}}',
    '@media print{#auguri{display:none!important}}'
  ].join('\n');

  // Numeri a caso ma sempre gli stessi: la valle non cambia forma quando si gira il telefono.
  function caso(seme) {
    return function () {
      seme = (seme * 16807) % 2147483647;
      return (seme - 1) / 2147483646;
    };
  }
  function n(x) { return Math.round(x * 10) / 10; }

  // IL VEGVISIR, ricalcato dall'emblema (images/cerchio-hero-quadrata): otto bracci, ognuno col suo segno. Ogni braccio è disegnato verso l'alto e poi ruotato; il secondo numero dice a che distanza dal centro sta il tratto, e quindi quando si accende.
  var TRIDENTE = ['M-40 -222V-186H40V-222', .8];
  var ARCHI = [['M-30 -112Q0 -146 30 -112', .5], ['M-30 -174Q0 -140 30 -174', .65]];
  var BRACCI = [
    [0, [['M0 0V-222', 0], TRIDENTE, ['M-18 -167H18', .7], ['M-18 -150H18', .62], ['M-18 -133H18', .55]]],
    [45, [['M0 0V-226', 0], TRIDENTE].concat(ARCHI)],
    [90, [['M0 0V-222', 0], TRIDENTE, ['M-15 -137H15', .58], ['M-15 -150H15', .6]].concat(ARCHI)],
    [135, [['M0 0V-226', 0], TRIDENTE, ['M-18 -160H18', .7], ['M-18 -143H18', .62], ['M-18 -126H18', .55]]],
    [180, [['M0 0V-222', 0], ['M-68 -222V-163H68V-222', .7], ['M-30 -214V-186H30V-214', .8], ['M-78 -222H-58M58 -222H78M-78 -196H-58M58 -196H78', .95]]],
    [225, [['M0 0V-226', 0], TRIDENTE, ['M-30 -112Q0 -146 30 -112', .5], ['M-16 -158H16', .65], ['M-10 -210H10', .9]]],
    [270, [['M0 0V-218', 0], ['M-63 -218V-184H63V-218M-31 -218V-184M31 -218V-184', .8]]],
    [315, [['M0 0V-182', 0], ['M-40 -222V-182H40V-222', .8], ['M-20 -208A20 20 0 1 1 20 -208A20 20 0 1 1 -20 -208M0 -182V-228', .95]].concat(ARCHI)]
  ];
  function vegvisir() {
    return BRACCI.map(function (b, i) {
      return '<g transform="rotate(' + b[0] + ')">' + b[1].map(function (t) {
        return '<path class="au-tratto" pathLength="1" style="--d:' + n((.5 + i * .07 + t[1] * 1.3) * 100) / 100 + 's" d="' + t[0] + '"/>';
      }).join('') + '</g>';
    }).join('');
  }

  // Una montagna: il fianco verso la stella prende luce, l'altro resta in ombra, e lo spigolo fra i due scende spezzato dalla cima.
  function montagna(r, x, cima, piede, mezza, luceASinistra, chiaro, scuro) {
    function fianco(verso) {
      var p = [], passi = 6;
      for (var i = 1; i <= passi; i++) {
        var q = i / passi;
        p.push(n(x + verso * mezza * (q + (i < passi ? (r() - .5) * .1 : 0))) + ' ' + n(cima + (piede - cima) * (Math.pow(q, .86) + (i < passi ? (r() - .5) * .07 : 0))));
      }
      return p;
    }
    var sin = fianco(-1), des = fianco(1), spigolo = [], alto = piede - cima;
    for (var i = 1; i <= 5; i++) spigolo.push(n(x + (i % 2 ? -1 : 1) * mezza * (.05 + r() * .1) * (i / 3)) + ' ' + n(cima + alto * i / 5));
    var vetta = n(x) + ' ' + n(cima);
    return '<path fill="' + scuro + '" d="M' + sin.slice().reverse().join('L') + 'L' + vetta + 'L' + des.join('L') + 'Z"/>' +
      '<path fill="' + chiaro + '" d="M' + vetta + 'L' + (luceASinistra ? sin : des).join('L') + 'L' + spigolo.slice().reverse().join('L') + 'Z"/>';
  }

  function abete(r, x, piede, alto) {
    var piani = 5, v = '', neve = '', y = piede - alto;
    for (var i = 0; i < piani; i++) {
      var largo = alto * (.09 + .055 * i), su = y + alto * .17 * i, giu = su + alto * .27;
      v += 'M' + n(x) + ' ' + n(su) + 'L' + n(x + largo) + ' ' + n(giu) + 'Q' + n(x) + ' ' + n(giu - alto * .05) + ' ' + n(x - largo) + ' ' + n(giu) + 'Z';
      neve += 'M' + n(x) + ' ' + n(su) + 'L' + n(x - largo * .92) + ' ' + n(giu - 1) + 'Q' + n(x - largo * .45) + ' ' + n(giu - alto * .075) + ' ' + n(x - largo * .1) + ' ' + n(giu - alto * .1) + 'Z';
    }
    return '<path fill="#1A3A35" d="' + v + '"/><path fill="#C9DCE5" opacity="' + n(5 + r() * 3) / 10 + '" d="' + neve + '"/>';
  }

  // La baita, sotto la stella. Le finestre si accendono quando la stella è finita.
  function baita(x, y, u) {
    function q(a, b, l, h, c, extra) { return '<rect x="' + n(x + a * u) + '" y="' + n(y + b * u) + '" width="' + n(l * u) + '" height="' + n(h * u) + '" fill="' + c + '"' + (extra || '') + '/>'; }
    return '<ellipse class="au-dopo" cx="' + n(x) + '" cy="' + n(y + 3 * u) + '" rx="' + n(62 * u) + '" ry="' + n(11 * u) + '" fill="url(#au-chiarore)"/>' +
      q(10, -47, 7, 16, '#4A2A14') + '<path class="au-fumo" pathLength="1" stroke-width="' + n(4 * u) + '" d="M' + n(x + 13.5 * u) + ' ' + n(y - 50 * u) + 'q' + n(9 * u) + ' ' + n(-13 * u) + ' 0 ' + n(-26 * u) + 't' + n(5 * u) + ' ' + n(-28 * u) + '"/>' +
      q(-24, -22, 48, 24, '#4A2A14') + q(-24, -12, 48, 1.2, '#2E1A0C') + q(-24, -4, 48, 1.2, '#2E1A0C') +
      '<path fill="#4A2A14" d="M' + n(x - 24 * u) + ' ' + n(y - 21 * u) + 'L' + n(x) + ' ' + n(y - 40 * u) + 'L' + n(x + 24 * u) + ' ' + n(y - 21 * u) + 'Z"/>' +
      '<path fill="none" stroke="#EEF3F6" stroke-width="' + n(6 * u) + '" stroke-linecap="round" stroke-linejoin="round" d="M' + n(x - 31 * u) + ' ' + n(y - 18 * u) + 'L' + n(x) + ' ' + n(y - 42 * u) + 'L' + n(x + 31 * u) + ' ' + n(y - 18 * u) + '"/>' +
      q(-4.5, -14, 9, 16, '#2E1A0C') +
      [[-18, -16, 9, 9], [9, -16, 9, 9], [-3.5, -31, 7, 7]].map(function (f) { return q(f[0], f[1], f[2], f[3], '#1F120A') + q(f[0], f[1], f[2], f[3], '#FFD79A', ' class="au-dopo"'); }).join('');
  }

  // La scena si disegna sulle misure vere della cartolina, così la stella sta sempre sopra la baita, in piedi e di traverso.
  function scena(w, h, zona) {
    var r = caso(2512), inPiedi = matchMedia('(max-width:719px)').matches, basso = h < 720, i;
    var sx = inPiedi ? w / 2 : w * .74, sy = h * (inPiedi ? (basso ? .152 : .185) : .3);
    var k = (inPiedi ? Math.min(w * .25, h * (basso ? .118 : .145)) : Math.min(w * .17, h * .235)) / 235;
    var terra = h * (inPiedi ? .885 : .835), s = '';
    s += '<defs><linearGradient id="au-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1C1F"/><stop offset=".5" stop-color="#1B3A3E"/><stop offset=".85" stop-color="#3C6C72"/></linearGradient>' +
      '<linearGradient id="au-l1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9DCE5"/><stop offset=".75" stop-color="#5C868D"/></linearGradient>' +
      '<linearGradient id="au-o1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E7980"/><stop offset=".9" stop-color="#3C6C72"/></linearGradient>' +
      '<linearGradient id="au-l2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DBE7EC"/><stop offset=".8" stop-color="#3B656B"/></linearGradient>' +
      '<linearGradient id="au-o2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C5A5F"/><stop offset="1" stop-color="#204449"/></linearGradient>' +
      '<linearGradient id="au-prato" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9C4CD"/><stop offset="1" stop-color="#DBE7EC"/></linearGradient>' +
      '<radialGradient id="au-alone"><stop offset="0" stop-color="#FFE3BC" stop-opacity=".75"/><stop offset=".18" stop-color="#EFC098" stop-opacity=".36"/><stop offset=".5" stop-color="#E59856" stop-opacity=".12"/><stop offset="1" stop-color="#E59856" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="au-chiarore"><stop offset="0" stop-color="#FFC477" stop-opacity=".85"/><stop offset="1" stop-color="#FFC477" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="au-raggio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3BC" stop-opacity="0"/><stop offset=".3" stop-color="#FFE3BC" stop-opacity=".9"/><stop offset="1" stop-color="#FFE3BC" stop-opacity="0"/></linearGradient></defs>';
    s += '<rect width="' + w + '" height="' + h + '" fill="url(#au-cielo)"/>';
    for (i = 0; i < Math.min(130, w * h / 4200); i++) {
      var stx = r() * w, sty = Math.pow(r(), 1.3) * h * .62;
      if (stx > zona.x1 && stx < zona.x2 && sty > zona.y1 && sty < zona.y2) continue;
      s += '<circle cx="' + n(stx) + '" cy="' + n(sty) + '" r="' + n(.5 + r() * 1.1) + '" fill="#EEF3F6"' + (r() < .4 ? ' class="au-brilla" style="--d:' + n(r() * 4) + 's"' : ' opacity="' + n(3 + r() * 6) / 10 + '"') + '/>';
    }
    // L'alone sta dietro le montagne: la luce arriva da lassù, non dalla cartolina.
    s += '<circle class="au-dopo" cx="' + n(sx) + '" cy="' + n(sy) + '" r="' + n(k * 640) + '" fill="url(#au-alone)"/>';
    var fila = function (quante, alta, mezza, luce, ombra, seme) {
      var g = caso(seme), t = '';
      for (var j = 0; j < quante; j++) {
        var mx = w * ((j + .5) / quante + (g() - .5) * .09);
        // Di traverso le cime a sinistra restano basse: lì sopra c'è il testo.
        var su = terra - alta * (.68 + g() * .34) * (!inPiedi && mx < w * .56 ? .56 : 1);
        t += montagna(g, mx, su, terra + 8, mezza * (.85 + g() * .4), sx < mx, luce, ombra);
      }
      return t;
    };
    var largo = Math.max(w, 520);
    s += fila(inPiedi ? 3 : 5, h * (inPiedi ? .17 : .4), largo * (inPiedi ? .27 : .17), 'url(#au-l1)', 'url(#au-o1)', 77);
    s += fila(inPiedi ? 3 : 6, h * (inPiedi ? .11 : .23), largo * (inPiedi ? .22 : .14), 'url(#au-l2)', 'url(#au-o2)', 4242);
    // Il bosco in fondo, il prato, la baita, gli abeti davanti.
    for (i = 0; i < w / 15; i++) { var bx = r() * w; if (Math.abs(bx - sx) > 58) s += abete(r, bx, terra + 5 + r() * 5, h * (.045 + r() * .04)); }
    s += '<path fill="url(#au-prato)" d="M0 ' + n(terra + 6) + 'Q' + n(w * .28) + ' ' + n(terra - 16) + ' ' + n(w * .55) + ' ' + n(terra + 3) + 'T' + w + ' ' + n(terra - 4) + 'V' + h + 'H0Z"/>';
    s += '<g class="au-dopo"><path class="au-respira" fill="url(#au-raggio)" d="M' + n(sx) + ' ' + n(sy - 330 * k) + 'L' + n(sx + 5 * k) + ' ' + n(sy) + 'L' + n(sx) + ' ' + n(inPiedi ? sy + 330 * k : terra - 26) + 'L' + n(sx - 5 * k) + ' ' + n(sy) + 'Z"/></g>';
    s += baita(sx, terra + h * .035, Math.max(.95, Math.min(1.5, h / (inPiedi && basso ? 560 : 460))));
    [[.03, .2], [.1, .13], [.17, .09], [.92, .12], [.985, .19]].forEach(function (a) { s += abete(r, w * a[0], terra + h * (inPiedi ? .05 : .075) + r() * 8, h * a[1] * (inPiedi ? .72 : 1.15)); });
    s += '<g transform="translate(' + n(sx) + ' ' + n(sy) + ') scale(' + Math.round(k * 1000) / 1000 + ')">' + vegvisir() + '<circle class="au-dopo" r="11" fill="#FFF3DF"/></g>';
    return { segni: s, sx: sx, sy: sy, raggio: k * 420 };
  }

  function apri() {
    var foglio = document.createElement('style');
    foglio.textContent = STILE;
    document.head.appendChild(foglio);
    var d = document.createElement('dialog');
    d.id = 'auguri';
    d.setAttribute('aria-labelledby', 'auguri-titolo');
    d.innerHTML = '<div class="au-carta"><svg class="au-scena" aria-hidden="true" focusable="false"></svg><canvas class="au-neve" aria-hidden="true"></canvas>' +
      '<div class="au-parole" tabindex="-1" autofocus><h2 id="auguri-titolo"></h2><p class="au-testo"></p><p class="au-firma"></p><button type="button" class="au-ok"></button></div>' +
      '<p class="au-gesto" aria-hidden="true">Tocca il cielo e accendi una stella</p>' +
      '<button type="button" class="au-x" aria-label="Chiudi gli auguri"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>';
    d.querySelector('h2').textContent = PAROLE.titolo;
    d.querySelector('.au-testo').textContent = PAROLE.testo;
    d.querySelector('.au-ok').textContent = PAROLE.bottone;
    var firma = d.querySelector('.au-firma');
    if (PAROLE.firma) firma.textContent = PAROLE.firma; else firma.remove();
    document.body.appendChild(d);

    var carta = d.querySelector('.au-carta'), svg = d.querySelector('.au-scena'), tela = d.querySelector('.au-neve'), c = tela.getContext('2d');
    var barra = window.innerWidth - radice.clientWidth, primaScorre = radice.style.overflow, primaSpazio = radice.style.paddingRight;
    radice.style.overflow = 'hidden';
    if (barra > 0) radice.style.paddingRight = barra + 'px';
    d.showModal();

    var W, H, densita, stella, quadro, scritto, fiocchi = [], accese = [], vento = 0, versoVento = 0, giro = 0, finita = false, nata = performance.now();

    function misura() {
      quadro = carta.getBoundingClientRect();
      scritto = { x1: Infinity, y1: Infinity, x2: 0, y2: 0 };
      d.querySelectorAll('.au-parole > :not(button)').forEach(function (e) {
        var zona = document.createRange(); zona.selectNodeContents(e); var b = zona.getBoundingClientRect();
        scritto = { x1: Math.min(scritto.x1, b.left - 14), y1: Math.min(scritto.y1, b.top - 6), x2: Math.max(scritto.x2, b.right + 14), y2: Math.max(scritto.y2, b.bottom + 6) };
      });
      stella = scena(Math.round(quadro.width), Math.round(quadro.height), { x1: scritto.x1 - quadro.left, y1: scritto.y1 - quadro.top, x2: scritto.x2 - quadro.left, y2: scritto.y2 - quadro.top });
      svg.setAttribute('viewBox', '0 0 ' + Math.round(quadro.width) + ' ' + Math.round(quadro.height));
      svg.innerHTML = stella.segni;
      W = window.innerWidth; H = window.innerHeight; densita = Math.min(2, window.devicePixelRatio || 1);
      tela.width = W * densita; tela.height = H * densita;
      c.setTransform(densita, 0, 0, densita, 0, 0);
      var quanti = Math.min(190, Math.round(W * H / 5200));
      fiocchi = [];
      for (var i = 0; i < quanti; i++) { var z = Math.pow(Math.random(), 1.8); fiocchi.push({ x: Math.random() * W, y: Math.random() * H, z: z, r: .7 + z * 2.6, f: Math.random() * 6.3 }); }
    }

    function disegna(t, passo) {
      c.clearRect(0, 0, W, H);
      vento += (versoVento - vento) * .04; versoVento *= .96;
      var cx = quadro.left + stella.sx, cy = quadro.top + stella.sy, calda = Math.min(1, Math.max(0, (t - nata - 2500) / 1400));
      if (fermo) calda = 1;
      // Le stelle accese da chi guarda, unite come una costellazione.
      accese.forEach(function (a, i) {
        var eta = fermo ? 1 : Math.min(1, (t - a.t) / 700), luce = .75 + .25 * Math.sin(t / 700 + i);
        if (i) {
          var p = accese[i - 1];
          c.strokeStyle = 'rgba(239,192,152,' + .5 * eta + ')'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + (a.x - p.x) * eta, p.y + (a.y - p.y) * eta); c.stroke();
        }
        var l = 11 * eta * luce * (eta < 1 ? 2.2 - 1.2 * eta : 1);
        c.fillStyle = '#FFE3BC'; c.beginPath();
        for (var q = 0; q < 8; q++) { var an = q * Math.PI / 4, ra = q % 2 ? l * .2 : l; c.lineTo(a.x + Math.sin(an) * ra, a.y - Math.cos(an) * ra); }
        c.fill();
      });
      // La neve: i fiocchi vicini alla stella ne prendono il colore.
      fiocchi.forEach(function (f) {
        if (passo) {
          f.y += (.35 + f.z * 1.15) * passo; f.x += (Math.sin(t / 1700 + f.f) * .3 + vento * (.3 + f.z)) * passo;
          if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
          if (f.x > W + 5) f.x = -5; else if (f.x < -5) f.x = W + 5;
        }
        // Dietro le parole la neve quasi sparisce: un fiocco accanto a una lettera sembra un punto o un accento.
        var dentro = Math.min(f.x - scritto.x1, scritto.x2 - f.x, f.y - scritto.y1, scritto.y2 - f.y), velo = dentro > 0 ? Math.max(.12, 1 - dentro / 16) : 1;
        var vicino = Math.max(0, 1 - Math.hypot(f.x - cx, f.y - cy) / stella.raggio) * calda;
        c.fillStyle = 'rgba(' + Math.round(238 + 17 * vicino) + ',' + Math.round(243 - 28 * vicino) + ',' + Math.round(246 - 92 * vicino) + ',' + Math.min(.95, .3 + f.z * .45 + vicino * .3) * velo + ')';
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.3); c.fill();
      });
    }
    var ultimo = 0;
    function anima(t) {
      if (finita) return;
      disegna(t, Math.min(3, (t - (ultimo || t)) / 16.7)); ultimo = t;
      giro = requestAnimationFrame(anima);
    }
    function ridisegna() { misura(); if (fermo) disegna(performance.now(), 0); }

    var attesa;
    function alCambio() { clearTimeout(attesa); accese = []; attesa = setTimeout(ridisegna, 120); }
    var primaX = null;
    function soffia(e) { if (primaX !== null) versoVento = Math.max(-3, Math.min(3, versoVento + (e.clientX - primaX) * .012)); primaX = e.clientX; }

    function chiudi() {
      if (finita) return;
      d.classList.add('au-esce');
      setTimeout(function () {
        finita = true; cancelAnimationFrame(giro);
        window.removeEventListener('resize', alCambio);
        radice.style.overflow = primaScorre; radice.style.paddingRight = primaSpazio;
        d.close(); d.remove(); foglio.remove();
      }, fermo ? 0 : 340);
    }
    d.querySelector('.au-ok').addEventListener('click', chiudi);
    d.querySelector('.au-x').addEventListener('click', chiudi);
    d.addEventListener('cancel', function (e) { e.preventDefault(); chiudi(); });
    d.addEventListener('pointermove', soffia);
    d.addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      if (e.target === d) { chiudi(); return; }
      if (e.clientY > quadro.top + quadro.height * .8) return;
      accese.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (accese.length > 40) accese.shift();
      if (fermo) disegna(performance.now(), 0);
    });
    window.addEventListener('resize', alCambio);
    misura();
    if (fermo) disegna(performance.now(), 0); else giro = requestAnimationFrame(anima);
  }

  // Non si apre sopra chi sta già scrivendo in un campo, né sopra un'altra finestra.
  function libero() {
    var a = document.activeElement;
    return !document.hidden && (!arkana || arkana.classList.contains('active')) && !document.querySelector('dialog[open]') && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function appenaLibero(quando) {
    setTimeout(function prova() { if (libero()) quando(); else setTimeout(prova, 1500); }, ATTESA_MS);
  }

  if (arkana) {
    // In Arkana dopo l'ingresso, mai sopra la password o il blocco, e una volta sola per dispositivo.
    var VISTO = 'arkana-auguri-' + (natale ? 'natale' : 'feste') + '-2026';
    try { if (!aRichiesta && localStorage.getItem(VISTO)) return; } catch (e) { return; }
    var parti = function () {
      if (!arkana.classList.contains('active')) return false;
      appenaLibero(function () { try { localStorage.setItem(VISTO, '1'); } catch (e) {} apri(); });
      return true;
    };
    if (!parti()) {
      var spia = new MutationObserver(function () { if (parti()) spia.disconnect(); });
      spia.observe(arkana, { attributes: true, attributeFilter: ['class'] });
    }
    return;
  }

  var arrivo = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var daFuori = document.referrer.indexOf(location.origin + '/') !== 0;
  if (aRichiesta || (daFuori && (!arrivo || arrivo.type === 'navigate'))) appenaLibero(apri);
})();
