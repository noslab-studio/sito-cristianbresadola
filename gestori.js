/* Gestori che prima stavano negli attributi on*= dell'HTML.
   Con la CSP a hash un attributo on*= non parte: gli hash coprono i blocchi <script>,
   non gli attributi. Qui gli stessi gesti si agganciano con addEventListener, e il file
   è servito dal sito, quindi non ha bisogno di un hash. Lo carica chi ne ha bisogno. */
(function () {
  'use strict';
  function avvia() {
    // data-blocca="contextmenu dragstart": l'evento non fa quello che farebbe da solo.
    document.querySelectorAll('[data-blocca]').forEach(function (el) {
      el.getAttribute('data-blocca').split(/\s+/).forEach(function (evento) {
        if (evento) el.addEventListener(evento, function (e) { e.preventDefault(); });
      });
    });
    // data-apri-ildegarda: apre il pannello di Ildegarda, se il suo script è arrivato.
    document.querySelectorAll('[data-apri-ildegarda]').forEach(function (el) {
      el.addEventListener('click', function () { if (window.Ildegarda) window.Ildegarda.apri(); });
    });
    // data-sfondo-al-passaggio="#colore": il bottone si alza di un pixel e cambia sfondo.
    document.querySelectorAll('[data-sfondo-al-passaggio]').forEach(function (el) {
      var riposo = el.style.background;
      el.addEventListener('mouseover', function () {
        el.style.transform = 'translateY(-1px)';
        el.style.background = el.getAttribute('data-sfondo-al-passaggio');
      });
      el.addEventListener('mouseout', function () {
        el.style.transform = 'translateY(0)';
        el.style.background = riposo;
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();
