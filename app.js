// Hüveyda — ana sayfa etkileşimleri. Analiz formu /analiz sayfasına gider. Yardımcılar sayfa.js (window.K).
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc;

  // ---- uzak bölümler: açılıştan sonra boş zamanda tek tek hazırlanır; bölüm bağlantısına basılırsa hepsi hemen (yoksa yanlış yere iner) ----
  var bek = $$('.ana>section:not(.hero)'), grafik, erken = false;
  function hepsi() { erken = true; if (grafik) grafik(); bek.splice(0).forEach(function (s) { s.classList.add('hzr'); }); }
  function bosta(f) { if ('requestIdleCallback' in window) requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 120); }
  function sirada() { if (!bek.length) return; bek.shift().classList.add('hzr'); requestAnimationFrame(function () { bosta(sirada); }); }
  if (location.hash.length > 1) hepsi();
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="#"]'); if (a) hepsi(); }, true);
  addEventListener('hashchange', hepsi);
  addEventListener('load', function () { setTimeout(function () { bosta(sirada); }, 400); });

  // ---- boşluk: cümle döner, örnek adres yazılır; ziyaretçi dokununca durur ----
  var T = {
    site: { pre: "Bursa'da ev taşımak için size", post: 'adresini öneririm.', orn: ['ornek-nakliyat.com', 'ornek-cilingir.com', 'ornek-hurda.com.tr'], bos: 'siteniz.com.tr', ipucu: 'Boşluğa sitenizi yazın. Ücretsiz, kayıt istemez.' },
    sosyal: { pre: 'Yaptıkları işi görmek için', post: 'hesabına bakın.', orn: ['@orneknakliyat', '@ornekcilingir', '@ornekhurda'], bos: '@hesabiniz', ipucu: 'Kullanıcı adı ya da profil adresi. Sitenizle bağı kontrol edilir.' },
    marka: { pre: 'Bu işi sorarsanız size', post: 'adını veririm.', orn: ['Örnek Nakliyat', 'Örnek Çilingir', 'Örnek Hurda'], bos: 'Marka adınız', ipucu: 'Adınızla bulunan site, harita ve bilgi kaynakları kontrol edilir.' }
  };
  var qs = $$('.qs button'), site = $('#site'), hata = $('#hata'), say = $('.say'), auto = !K.calm, timer, tip = 'site', n0 = 0;
  function set(k) {
    tip = k; n0 = 0;
    qs.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-tip') === k); });
    $('#pre').textContent = T[k].pre; $('#post').textContent = T[k].post; $('#ipucu').textContent = T[k].ipucu; site.placeholder = T[k].bos; hata.hidden = true;
  }
  function stop() { auto = false; clearTimeout(timer); site.placeholder = T[tip].bos; }
  function type(txt, done) { var n = 0; (function go() { if (!auto) return; site.placeholder = txt.slice(0, ++n); timer = setTimeout(n < txt.length ? go : done, n < txt.length ? 55 : 1900); })(); }
  function cycle(turn) { if (!auto) return; type(T[tip].orn[n0++ % 3], function () { if (turn >= 4) return stop(); cycle(turn + 1); }); }
  qs.forEach(function (b) { b.addEventListener('click', function () { stop(); set(b.getAttribute('data-tip')); site.focus(); }); });
  site.addEventListener('focus', stop);
  if (auto) timer = setTimeout(function () { cycle(0); }, 1400);
  $('#analiz').addEventListener('submit', function (e) {
    var v = site.value.trim(), t = v ? K.tur(v, tip) : tip, h = K.host(v);
    if (v.length < 2 || (t === 'site' && !h)) { e.preventDefault(); stop(); hata.textContent = tip === 'site' ? 'Cümledeki boşluğa sitenizin adresini yazın: ornek.com.tr' : tip === 'sosyal' ? 'Cümledeki boşluğa hesabınızı yazın: @hesabiniz' : 'Cümledeki boşluğa marka adınızı yazın.'; hata.hidden = false; site.focus(); return; }
    if (t === 'site') { site.value = h; return; }
    e.preventDefault(); location.href = '/analiz?tip=' + t + '&q=' + encodeURIComponent(v);
  });
  site.addEventListener('input', function () { hata.hidden = true; });

  // ---- örnek rapor (temsilî) ----
  var F = {
    kapi: ['tam', 'Arama botu siteye girebiliyor', 'robots.txt izin veriyor, canlı deneme 200 döndü.'],
    js: ['tam', 'Metin JavaScript olmadan okunuyor', 'Ana metin ham HTML içinde.'],
    ilk: ['kismi', 'İlk paragraf doğrudan yanıt veriyor', 'İlk cümle telefonla başlıyor. Kim, nerede, ne yapar sorusuna yanıt verin.', 'Örnek Nakliyat, Bursa Nilüfer\'de\nevden eve taşımacılık yapan\nbir nakliyat firmasıdır.', 2],
    yazar: ['eksik', 'Yazar ve uzmanlık görünür', 'İçeriği kimin hazırladığı görünmüyor. Yalnız gerçek bilgi kullanın.', '{\n  "@type": "Person",\n  "name": "Ad Soyad",\n  "jobTitle": "Kurucu",\n  "worksFor": { "@id": "#isletme" }\n}', 4],
    sss: ['eksik', 'Soru-cevap bölümü', 'Sayfada görünür soru-cevap yok.', '{\n  "@type": "Question",\n  "name": "Taşıma kaç saat sürer?",\n  "acceptedAnswer": {\n    "@type": "Answer",\n    "text": "…" }\n}', 4],
    tip: ['kismi', 'Şema, sayfada görünen bilgiyle aynı', 'Şemadaki telefon sayfada görünmüyor.', '"telephone": "+90 224 000 00 00"\nsayfa altında da aynı numara', 2],
    yol: ['eksik', 'Sayfa hiyerarşisi işaretli', 'BreadcrumbList bulunamadı.', '{\n  "@type": "BreadcrumbList",\n  "itemListElement": [ … ]\n}', 2],
    olgu: ['kismi', 'Olgu yoğunluğu', 'Fiyat, bölge ve süre gibi somut bilgiler az.', 'Nilüfer içi 2+1 taşıma:\nsüre, araç ve fiyat aralığı\ngüncelleme tarihiyle.', 2],
    tarih: ['kismi', 'Güncellik tarihi', 'Görünür tarih var, şemada yok.', '"dateModified": "2026-11-29"', 2]
  };
  var E = [['kapi', 'js', 'yazar', 'sss', 'ilk'], ['kapi', 'yol', 'yazar', 'tip', 'ilk'], ['kapi', 'js', 'yazar', 'olgu', 'tarih'], ['kapi', 'js', 'yazar', 'olgu', 'ilk']];
  var M = { tam: ['✓', 'Tam'], kismi: ['◐', 'Kısmi'], eksik: ['✕', 'Eksik'] }, tabs = $$('.tabs [role=tab]'), rows = $('#rows'), fix = $('#fix'), touring = !K.calm, tour, hazir = false;
  function pick(k) {
    $$('.row', rows).forEach(function (r) { r.setAttribute('aria-pressed', r.getAttribute('data-k') === k); });
    var f = F[k];
    fix.innerHTML = '<h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p>' + (f[3] ? '<pre>' + esc(f[3]) + '</pre><span class="gain">+' + String(f[4]).replace('.', ',') + ' puan</span>' : '<span class="gain">Yerinde</span>');
    if (hazir) K.play(fix);
  }
  function engine(i, k) {
    tabs.forEach(function (t, n) { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
    rows.innerHTML = E[i].map(function (x) { var f = F[x], m = M[f[0]]; return '<button type="button" class="row" data-k="' + x + '"><b class="s-' + f[0] + '" aria-hidden="true">' + m[0] + '</b><span>' + esc(f[1]) + '</span><span>' + m[1] + '</span></button>'; }).join('');
    if (hazir) K.play(rows); pick(E[i][k == null ? 2 : k]);
  }
  function endTour() { touring = false; clearTimeout(tour); fix.setAttribute('aria-live', 'polite'); }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { endTour(); engine(i); });
    t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { endTour(); var n = (i + d + tabs.length) % tabs.length; engine(n); tabs[n].focus(); } });
  });
  rows.addEventListener('click', function (e) { var r = e.target.closest('.row'); if (r) { endTour(); pick(r.getAttribute('data-k')); } });
  engine(0); hazir = true;
  K.seen($('.rep'), function () {
    K.count($('.score b'), 1200);
    var steps = [[0, 3], [0, 4], [1, 1], [1, 3], [2, 3], [3, 2]], n = 0;
    (function go() {
      if (!touring || n >= steps.length) return endTour();
      tour = setTimeout(function () { if (!touring) return; var s = steps[n++]; if (tabs[s[0]].getAttribute('aria-selected') === 'true') pick(E[s[0]][s[1]]); else engine(s[0], s[1]); go(); }, 2600);
    })();
  }, 0.35);

  // ---- bot panosu ----
  K.seen($('.board'), function (b) { $$('.board__r:not(.board__h)', b).forEach(function (r, i) { $$('span', r).forEach(function (c, k) { K.flap(c, i * 130 + k * 70); }); }); }, 0.25);

  // ---- anılma eğilimi (temsilî) ----
  var cizildi = false, egilim = function () { if (cizildi) return; cizildi = true; K.chart($('#egilim'), [{ ad: 'Adı geçti', renk: '#7b3fc4', v: [8, 12, 15, 22, 27, 31] }, { ad: 'Kaynak', renk: '#c2500a', v: [18, 22, 31, 38, 47, 56] }], ['Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas'], { pct: true, title: 'Temsilî aylık anılma ve kaynak oranı', pad: 132 }); };
  grafik = egilim; if (erken) egilim(); else bosta(egilim);

  // ---- fiyat dönemi ----
  $$('.billing button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.billing button').forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
      $$('[data-ay]').forEach(function (p) { p.textContent = p.getAttribute('data-' + b.getAttribute('data-bill')); K.play(p); });
    });
  });

  // ---- iletişim ----
  var t = $('#talep'), out = $('#talepSonuc'), q = new URLSearchParams(location.search).get('site');
  if (q) t.site.value = q.slice(0, 120);
  $$('.plan a[href="#iletisim"]').forEach(function (b) { b.addEventListener('click', function () { t.paket.value = b.closest('.plan').getAttribute('data-ad'); }); });
  t.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = $('button', t), d = {};
    ['ad', 'iletisim', 'site', 'paket', 'mesaj'].forEach(function (k) { d[k] = t[k].value; });
    b.disabled = true; out.textContent = 'Gönderiliyor…';
    K.load('/api/talep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function () { t.reset(); out.textContent = 'Talebiniz ulaştı, size döneceğiz.'; }, function (x) { out.textContent = x.message; })
      .then(function () { b.disabled = false; });
  });
})();
