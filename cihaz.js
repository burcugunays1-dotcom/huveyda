// Ölçülen sitenin masaüstü ve telefon görüntüsü. Sırayla istenir (görüntü hizmeti 10 saniyede bir istek kabul eder);
// alınamayan görüntünün çerçevesi kaldırılır, hiçbiri yoksa bölüm gizlenir.
(function () {
  'use strict';
  var $ = K.$, esc = K.esc, AD = { masaustu: 'masaüstü', mobil: 'telefon' };
  function al(id, tip, n) {
    return fetch('/api/gorsel?id=' + encodeURIComponent(id) + '&tip=' + tip).then(function (r) {
      if (r.ok) return r.blob();
      if (r.status === 429 && n < 4) return new Promise(function (ok) { setTimeout(ok, (Math.min(30, +r.headers.get('retry-after') || 10) + 1) * 1000); }).then(function () { return al(id, tip, n + 1); });
      throw new Error('yok');
    });
  }
  function oku(b) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }
  K.cihaz = function (box, r) {
    if (!box) return;
    box.innerHTML = '<figure class="chz" aria-busy="true"><div class="chz__m" data-t="masaustu"><div class="chz__b" aria-hidden="true"><i></i><i></i><i></i><span>' + esc(r.site) + '</span></div><div class="chz__e"></div></div><div class="chz__t" data-t="mobil"><div class="chz__e"></div></div><figcaption role="status">' + esc(r.site) + ' telefonda ve masaüstünde açılıyor, yarım dakikayı bulabilir.</figcaption></figure>';
    var f = $('.chz', box), cap = $('figcaption', f), var1 = 0;
    function koy(tip) {
      var c = $('[data-t=' + tip + ']', f);
      return al(r.id, tip, 0).then(oku).then(function (u) {
        if (!f.isConnected) return;
        var im = new Image(); im.alt = r.site + ' ana sayfasının ' + AD[tip] + ' görünümü'; im.src = u;
        $('.chz__e', c).appendChild(im); c.classList.add('is-on'); var1++;
      }).catch(function () { c.remove(); f.classList.add('chz--tek'); });
    }
    koy('masaustu').then(function () { return koy('mobil'); }).then(function () {
      f.removeAttribute('aria-busy');
      if (!var1) { box.innerHTML = ''; return; }
      cap.textContent = 'Ana sayfanın ilk ekranı. Çerez penceresi ya da giriş engeli varsa görüntüde de görünür; puana girmez.';
    });
  };
})();
