// PageSpeed kutusu: ana sayfadaki hız testi ve analiz raporu aynı çizimi kullanır. Sonuç yoksa rakam uydurulmaz.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc, AD = { mobil: 'Telefon', masaustu: 'Masaüstü' };
  var cls = function (n) { return n >= 90 ? 'tam' : n >= 50 ? 'kismi' : 'eksik'; }, DC = { iyi: 'tam', orta: 'kismi', 'zayıf': 'eksik' };
  function saha(s) {
    if (!s) return '<p class="fine">Gerçek kullanıcı verisi yok: Google, bu site için yeterli ziyaret toplamamış.</p>';
    var f = function (t, x, b) { return x ? '<li><span>' + t + '</span><b class="s-' + DC[x.durum] + '">' + b(x.deger) + '</b></li>' : ''; }, c = function (n, d) { return n.toFixed(d).replace('.', ','); };
    return '<p class="hz__s">Gerçek kullanıcılar (son 28 gün, ' + (s.kapsam === 'sayfa' ? 'bu sayfa' : 'sitenin tamamı') + '): <b class="' + (s.gecti ? 's-tam' : s.gecti === false ? 's-eksik' : '') + '">' + (s.gecti ? 'Core Web Vitals geçti' : s.gecti === false ? 'Core Web Vitals geçmedi' : 'veri eksik') + '</b></p><ul class="olc har">' + f('LCP', s.LCP, function (v) { return c(v / 1000, 1) + ' sn'; }) + f('INP', s.INP, function (v) { return v + ' ms'; }) + f('CLS', s.CLS, function (v) { return c(v, 2); }) + '</ul>';
  }
  function one(k, r) {
    if (!r) return '<div class="hz__p"><h4>' + AD[k] + '</h4><p>Ölçülemedi.</p></div>';
    var P = [['Performans', r.puan.performans], ['Erişilebilirlik', r.puan.erisilebilirlik], ['İyi uygulama', r.puan.iyiUygulama], ['SEO', r.puan.seo]];
    return '<div class="hz__p"><h4>' + AD[k] + '</h4><div class="hz__n"><b class="s-' + cls(r.puan.performans) + ' say-n">' + r.puan.performans + '</b><span>performans</span></div><div class="hz__o">' + P.slice(1).map(function (x) { return '<div><b class="s-' + cls(x[1]) + ' say-n">' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
      '<ul class="olc har">' + r.laboratuvar.map(function (m) { return '<li><span>' + esc(m.ad) + '</span><b class="s-' + DC[m.durum] + '">' + esc(m.deger) + '</b></li>'; }).join('') + '</ul>' + (r.oneriler.length ? '<p class="hz__s"><b>En çok kazandıracaklar</b></p><ul class="hz__l">' + r.oneriler.map(function (o) { return '<li>' + esc(o.ad) + (o.kazanc ? ' <em>' + esc(o.kazanc) + '</em>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  /** Kutuyu doldurur; site: alan adı. */
  K.hiz = function (box, site) {
    var ps = 'https://pagespeed.web.dev/analysis?url=' + encodeURIComponent('https://' + site + '/');
    box.innerHTML = '<p class="hz__w" role="status">' + esc(site) + ' Google PageSpeed ile ölçülüyor, yarım dakikayı bulabilir.</p>';
    return K.load('/api/hiz?site=' + encodeURIComponent(site)).then(function (d) {
      box.innerHTML = '<div class="hz">' + one('mobil', d.mobil) + one('masaustu', d.masaustu) + '</div>' + saha((d.mobil || d.masaustu || {}).saha) + '<p class="fine">Kaynak: Google PageSpeed Insights, ana sayfa, ' + K.day(d.tarih) + '. Laboratuvar sonucu her ölçümde birkaç puan oynar; yapay zekâ hazırlık puanına girmez. <a href="' + ps + '" target="_blank" rel="noopener">PageSpeed\'de aç</a></p>';
      $$('.say-n', box).forEach(function (n) { K.count(n, 900); });
    }, function (e) { box.innerHTML = '<p>' + esc(e.message) + '</p><p><a class="btn btn--line btn--sm" href="' + ps + '" target="_blank" rel="noopener">' + esc(site) + ' için PageSpeed\'i aç</a></p>'; });
  };
  var f = $('#hizform');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var s = K.host(f.site.value), er = $('#hizhata'), b = $('.btn', f); er.hidden = true;
    if (!s) { er.textContent = 'Geçerli bir alan adı yazın: ornek.com.tr'; er.hidden = false; return; }
    b.disabled = true; K.hiz($('#hizkutu'), s).then(function () { b.disabled = false; });
  });
})();
