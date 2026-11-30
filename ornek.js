// Örnek rapordaki puanı kayıtlı rapordan okur; dosya okunamazsa sayfadaki değer kalır.
(function () {
  'use strict';
  K.load('/ornek-rapor.json').then(function (r) { K.$$('[data-or]').forEach(function (e) { e.textContent = r[e.getAttribute('data-or')]; }); }, function () { /* sayfadaki değer kalır */ });
})();
