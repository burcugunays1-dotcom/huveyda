// Müşteri takip sayfası: /takip?k=<gizli anahtar>
(function () {
  'use strict';
  var $ = K.$, esc = K.esc, out = $('#takip'), k = new URLSearchParams(location.search).get('k') || '';
  var H = { ikisi: ['adı geçti + kaynak', 'pill--k'], anildi: ['adı geçti', 'pill--a'], kaynak: ['kaynak', 'pill--k'], belirsiz: ['belirsiz', 'pill--b'], yok: ['henüz yok', ''], hata: ['ölçülemedi', ''] };
  var pc = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  /** Markasız (asıl) ve markalı sorular ayrı sayılır. */
  function say(an, tur, konu) {
    var o = { n: 0, a: 0, k: 0, b: 0 };
    an.satirlar.forEach(function (s) { if ((tur && s.tur !== tur) || (konu && s.konu !== konu)) return; s.h.forEach(function (x) { if (x === 'hata') return; o.n++; if (x === 'ikisi' || x === 'anildi') o.a++; if (x === 'ikisi' || x === 'kaynak') o.k++; if (x === 'belirsiz') o.b++; }); });
    return o;
  }
  function ozet(an) {
    if (!an.satirlar.length || !an.satirlar[0].konu) return '';
    var u = say(an, 'markasız'), m = say(an, 'markalı'), t = say(an), konular = [];
    an.satirlar.forEach(function (s) { if (s.tur === 'markasız' && konular.indexOf(s.konu) < 0) konular.push(s.konu); });
    return '<div class="tk-o"><div><b>%' + pc(u.a, u.n) + '</b><span>adınız sorulmadan anıldınız (' + u.a + '/' + u.n + ')</span></div><div><b>%' + pc(u.k, u.n) + '</b><span>adınız sorulmadan kaynak oldunuz (' + u.k + '/' + u.n + ')</span></div><div><b>' + (m.n ? '%' + pc(m.a, m.n) : '–') + '</b><span>adınızla sorulunca tanındınız (' + m.a + '/' + m.n + ')</span></div><div><b>' + t.b + '</b><span>belirsiz: aynı adlı başka firma olabilir, sayılmadı</span></div></div>' +
      (konular.length > 1 ? '<div class="cmp-wrap"><table class="cmp"><caption>Konulara göre, markasız sorular</caption><thead><tr><th scope="col">Konu</th><th scope="col">Yanıt</th><th scope="col">Adı geçti</th><th scope="col">Kaynak</th></tr></thead><tbody>' + konular.map(function (c) { var o = say(an, 'markasız', c); return '<tr><th scope="row">' + esc(c) + '</th><td>' + o.n + '</td><td>' + o.a + ' (%' + pc(o.a, o.n) + ')</td><td>' + o.k + ' (%' + pc(o.k, o.n) + ')</td></tr>'; }).join('') + '</tbody></table></div>' : '');
  }
  var gel;
  function metin(an) { return gel = gel || K.load('/api/takip?k=' + encodeURIComponent(k) + '&yanit=' + encodeURIComponent(an.tarih)).catch(function (e) { gel = null; throw e; }); }
  function bagla(d, an) {
    var ad = [d.ad].concat(d.adlar || []).filter(Boolean).sort(function (a, b) { return b.length - a.length; }).map(function (x) { return esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var isim = ad.length ? new RegExp('(' + ad.join('|') + ')', 'gi') : null, host = function (u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
    var btn = $('#yaAc'), box = $('#yanitlar');
    if (btn) btn.addEventListener('click', function () {
      btn.disabled = true;
      metin(an).then(function (ys) {
        box.innerHTML = '<h3 class="r-h">Yanıtların tam metni</h3>' + an.satirlar.map(function (s) {
          var xs = ys.filter(function (y) { return y.q === s.q; });
          return '<details class="ya"><summary>' + esc(s.q) + '<small>' + esc(s.tur || '') + '</small></summary>' + xs.map(function (y) {
            var st = H[s.h[an.motorlar.indexOf(y.m)]] || H.hata, t = esc(y.t);
            return '<div class="ya__m"><h4>' + esc(y.m) + '<small>' + st[0] + (y.ton ? '<br>ton: ' + esc(y.ton) : '') + (y.liste ? '<br>listede ' + y.liste + '. sırada' : '') + (y.sira ? '<br>kaynaklarda ' + y.sira + '. sırada' : '') + '</small></h4><div><div class="ya__t">' + (y.hata ? 'Bu yanıt alınamadı; hesaba katılmadı.' : isim ? t.replace(isim, '<mark>$1</mark>') : t) + '</div>' + (y.k.length ? '<p class="ya__k">Kaynaklar: ' + y.k.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(host(u)) + '</a>'; }).join(', ') + '</p>' : y.hata ? '' : '<p class="ya__k">Motor kaynak listesi vermedi.</p>') + '</div></div>';
          }).join('') + '</details>';
        }).join('');
        btn.hidden = true;
      }, function (e) { box.textContent = e.message; btn.disabled = false; });
    });
    $('#tkCsv').addEventListener('click', function () {
      var yaz = function (ys) {
        K.csv(d.site + '-anilma-' + an.tarih.slice(0, 10) + '.csv', [['Tarih', 'Soru', 'Tür', 'Konu', 'Motor', 'Durum', 'Ton', 'Listede sıra', 'Kaynakta sıra', 'Kaynaklar', 'Yanıt']].concat([].concat.apply([], an.satirlar.map(function (s) {
          return an.motorlar.map(function (m, i) { var y = ys.filter(function (x) { return x.q === s.q && x.m === m; })[0] || { k: [] }; return [an.tarih.slice(0, 10), s.q, s.tur, s.konu, m, (H[s.h[i]] || H.hata)[0], y.ton, y.liste, y.sira, y.k.join(' '), y.t]; });
        }))));
      };
      (an.metin ? metin(an) : Promise.resolve([])).then(yaz, function () { yaz([]); });
    });
  }
  K.load('/api/takip?k=' + encodeURIComponent(k)).then(function (d) {
    var m = d.olcumler, l = m[m.length - 1], p = m[m.length - 2], a = d.anilma, an = a[a.length - 1];
    document.title = d.ad + ' takip sayfası';
    var h = '<h1>' + esc(d.ad) + '</h1><p class="lead">' + esc(d.site) + ' için haftalık hazırlık ölçümü ve dönemsel anılma sonuçları.</p>';
    if (!l) h += '<p>İlk ölçüm henüz yapılmadı.</p>';
    else {
      if (p && p.v !== l.v) p = null; // kurallar değiştiyse fark gösterilmez
      var df = p ? l.total - p.total : 0;
      h += '<div class="r-head"><div class="ring" style="--p:' + l.total / 100 + '"><b>' + l.total + '</b><small aria-hidden="true"></small></div><div><div class="r-site">Son ölçüm ' + K.day(l.tarih) + '</div><h2 class="r-tier">' + (p ? df === 0 ? 'Önceki ölçümle aynı puan' : 'Önceki ölçüme göre ' + (df > 0 ? '+' : '') + df + ' puan' : m.length > 1 ? 'Kurallar güncellendi' : 'İlk ölçüm') + '</h2><p><a href="/analiz?r=' + encodeURIComponent(l.id) + '">Son raporun tamamını aç</a></p></div></div>';
      h += '<div class="r-grid">' + l.engines.map(function (e, i) { var o = p && p.engines[i] ? e[1] - p.engines[i][1] : 0; return '<div class="r-box"><span>' + esc(e[0]) + '</span><b>%' + e[1] + '</b><div class="bar"><i style="width:' + e[1] + '%"></i></div><small>' + (p ? (o > 0 ? '+' : '') + o + ' değişim' : '') + '</small></div>'; }).join('') + '</div><h2 class="r-h">Puanın seyri</h2><div id="grafik"></div>';
    }
    h += '<h2 class="r-h">Yanıtlarda anılma</h2>';
    if (!an) h += '<p class="sub">Anılma ölçümü henüz yapılmadı. Ölçülecek soru sayısı: ' + d.sorular.length + '.</p>';
    else h += ozet(an) + '<p>' + K.day(an.tarih) + ': ' + an.yanit + ' yanıtın ' + an.anildi + ' tanesinde adınız geçti (%' + pc(an.anildi, an.yanit) + '), ' + an.kaynak + ' tanesinde siteniz kaynaktı (%' + pc(an.kaynak, an.yanit) + ').</p>' + (a.length > 1 ? '<div id="grafik2"></div>' : '') +
      '<div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">Soru</th>' + an.motorlar.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + an.satirlar.map(function (s) { return '<tr><th scope="row">' + esc(s.q) + (s.konu ? '<small>' + esc(s.tur) + ', ' + esc(s.konu) + '</small>' : '') + '</th>' + s.h.map(function (x) { var t = H[x] || H.hata; return '<td><span class="pill ' + t[1] + '">' + t[0] + '</span></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><div class="tk-b no-print">' + (an.metin ? '<button class="btn btn--sm" id="yaAc">Yanıtların tamamını gör</button>' : '') + '<button class="btn btn--line btn--sm" id="tkCsv">CSV indir</button></div><div id="yanitlar" aria-live="polite"></div>' +
      (an.kaynaklar.length ? '<h3 class="r-h">En çok kaynak gösterilen siteler</h3><ul class="lines">' + an.kaynaklar.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><p>' + s[1] + ' yanıt</p></li>'; }).join('') + '</ul>' : '') + '<p class="fine">Motorların API\'leriyle ölçüldü; uygulamalardaki yanıtlarla birebir aynı olmayabilir.</p>';
    out.innerHTML = h;
    if (l) K.chart($('#grafik'), [{ ad: '', renk: '#7b3fc4', v: m.map(function (x) { return x.total; }) }], m.map(function (x) { return K.day(x.tarih).replace(/ \d{4}$/, ''); }), { title: 'Puanın zamana göre seyri', pad: 56 });
    if (a.length > 1) K.chart($('#grafik2'), [{ ad: 'Adı geçti', renk: '#7b3fc4', v: a.map(function (x) { return pc(x.anildi, x.yanit); }) }, { ad: 'Kaynak', renk: '#c2500a', v: a.map(function (x) { return pc(x.kaynak, x.yanit); }) }], a.map(function (x) { return K.day(x.tarih).replace(/ \d{4}$/, ''); }), { pct: true, title: 'Anılma ve kaynak oranı', pad: 132 });
    if (an) bagla(d, an);
    K.count($('.ring b') || document.createElement('b'), 1200);
  }, function (e) { out.innerHTML = '<h1>Takip sayfası</h1><p>' + esc(e.message) + '</p>'; });
})();
