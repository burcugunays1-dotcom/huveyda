// Analiz sayfası: /analiz?site=… yeni ölçüm, /analiz?r=<kimlik> kayıtlı rapor. Rakamların tamamı sunucudan gelir; hata olursa hata gösterilir.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc, day = K.day;
  var num = function (n) { return String(Math.round(n * 10) / 10).replace('.', ','); };
  var store = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kapalı */ } } };
  var last = function (a) { return a[a.length - 1]; };
  var form = $('#analiz'), input = $('#site'), err = $('.scan__err'), sec = $('#sonuc'), prog = $('#prog'), body = $('#rbody'), busy = false, current = null;

  // ---- Sitelerim (bu tarayıcı) ----
  function sites() { return store.get('k_siteler', {}); }
  function remember(r) {
    var all = sites(), hist = (all[r.site] || []).filter(function (x) { return x.id !== r.id; });
    hist.push({ id: r.id, total: r.total, tier: r.tier, date: r.date });
    all[r.site] = hist.slice(-12); store.set('k_siteler', all); drawSites();
  }
  function drawSites() {
    var all = sites(), keys = Object.keys(all);
    $('#sitelerim').hidden = !keys.length;
    $('#sitelerim tbody').innerHTML = keys.sort(function (a, b) { return last(all[b]).date < last(all[a]).date ? -1 : 1; }).map(function (k) {
      var x = last(all[k]), p = all[k][all[k].length - 2], d = p ? x.total - p.total : 0;
      return '<tr><th scope="row">' + esc(k) + '</th><td>' + esc(x.total) + '</td><td>' + esc(x.tier) + '</td><td>' + (p ? (d > 0 ? '+' : '') + d : '—') + '</td><td>' + day(x.date) + '</td><td class="acts"><a href="/analiz?r=' + encodeURIComponent(x.id) + '">Aç</a><button data-again="' + esc(k) + '">Yeniden ölç</button><button data-del="' + esc(k) + '">Listeden çıkar</button></td></tr>';
    }).join('');
  }
  $('#sitelerim').addEventListener('click', function (e) {
    var a = e.target.getAttribute('data-again'), d = e.target.getAttribute('data-del');
    if (a) run(a, true);
    if (d) { var all = sites(); delete all[d]; store.set('k_siteler', all); drawSites(); }
  });

  // ---- rapor ----
  var mark = { tam: '✓', 'kısmi': '◐', eksik: '✕' };
  function box(name, val, pct, sub) { return '<div class="r-box"><span>' + esc(name) + '</span><b class="say-n">' + val + '</b><div class="bar"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'; }
  function code(t) { return '<div class="code"><button class="copy no-print" type="button">Kopyala</button><pre>' + esc(t) + '</pre></div>'; }
  function check(c) {
    var ok = c.status === 'tam';
    return '<details class="chk chk--' + (ok ? 'ok' : c.status === 'eksik' ? 'no' : 'mid') + '"' + (ok ? '' : ' open') + '><summary><i aria-label="' + esc(c.status) + '">' + mark[c.status] + '</i><span>' + esc(c.name) + '</span><em>' + num(c.got) + '/' + num(c.weight) + '</em></summary><p><b>Bulunan:</b> ' + esc(c.found) + '</p><p><b>Hedef:</b> ' + esc(c.target) + '</p>' + (c.fix && !ok ? '<p><b>Nasıl:</b> ' + esc(c.fix) + '</p>' : '') + (c.where && !ok ? '<p><b>Nereye:</b> ' + esc(c.where) + '</p>' : '') + (c.level ? '<p class="lvl">Dayanak: ' + esc(c.level) + '</p>' : '') + (c.example && !ok ? code(c.example) : '') + '</details>';
  }
  function safeLogo(l) { return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(l || '') ? l : ''; }
  function brandHead() {
    var b = store.get('k_marka', {}), l = safeLogo(b.logo);
    return '<div class="brand-head" id="brandHead">' + (l ? '<img src="' + l + '" alt="">' : '') + '<b>' + esc(b.ad || 'Hüveyda') + '</b><span>Yapay zekâ görünürlük raporu</span></div>';
  }
  function diff(r) {
    var o = r.onceki;
    if (!o) return '';
    var d = r.total - o.total;
    return '<div class="r-diff"><p><b>' + (d > 0 ? '+' : '') + (d || 'Aynı puan') + '</b> Önceki ölçüm ' + day(o.date) + ' tarihinde ' + o.total + ' puandı.</p>' + (o.degisen.length ? '<ul>' + o.degisen.map(function (x) { return '<li><span class="s-' + (x.to === 'tam' ? 'tam' : x.to === 'eksik' ? 'eksik' : 'kismi') + '">' + esc(x.from) + ' → ' + esc(x.to) + '</span> ' + esc(x.name) + '</li>'; }).join('') + '</ul>' : '<p>Kontrollerin durumu değişmedi.</p>') + '</div>';
  }
  var YN = function (b) { return b ? '<span class="s-tam">✓ var</span>' : '<span class="s-eksik">✕ yok</span>'; };
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; }
  function profil(p) {
    var m = p.harita, st = { 'açılıyor': 's-tam', 'açılmıyor': 's-eksik', 'doğrulanamadı': 's-kismi' };
    var row = function (t, v, c) { return '<li><span>' + t + '</span><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b></li>'; };
    var h = p.hesaplar.length ? '<div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">Hesap</th><th scope="col">Sayfada</th><th scope="col">Şemada (sameAs)</th><th scope="col">Bağlantı</th></tr></thead><tbody>' + p.hesaplar.map(function (x) { return '<tr><th scope="row">' + esc(x.ag) + '<small><a href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(x.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)) + '</a></small></th><td>' + YN(x.sayfada) + '</td><td>' + (x.ag === 'WhatsApp' ? '—' : YN(x.semada)) + '</td><td>' + (x.ag === 'WhatsApp' ? '—' : '<span class="' + st[x.durum] + '">' + esc(x.durum) + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p>Ana sayfada ve şemada sosyal hesap bulunamadı.</p>';
    var bek = ['Instagram', 'Facebook', 'YouTube'].filter(function (n) { return !p.hesaplar.some(function (x) { return x.ag === n; }); });
    if (bek.length) h += '<p class="fine">Bulunamayan: ' + bek.join(', ') + '. Hesabınız varsa sayfa altına ve şemadaki sameAs listesine ekleyin.</p>';
    h += '<h4 class="r-a">Google Haritalar</h4><ul class="olc har">' + row('Harita bağlantısı', m.baglanti ? '<a href="' + esc(safeUrl(m.baglanti)) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(m.durum) + '</a>' : m.gomulu ? 'yalnız gömülü harita' : 'bulunamadı', m.baglanti ? st[m.durum] : 's-eksik') +
      (m.tur && m.tur !== 'belirsiz' ? row('Bağlantının gösterdiği', m.tur === 'işletme kaydı' ? 'Google İşletme kaydı' : 'yalnız konum iğnesi; işletme kaydına bağlayın', m.tur === 'işletme kaydı' ? 's-tam' : 's-kismi') : '') +
      (m.yer ? row('Haritadaki ad', esc(m.yer) + (m.adUyumu ? ' · sitedekiyle uyumlu' : ' · sitedeki addan farklı'), m.adUyumu ? 's-tam' : 's-kismi') : '') +
      (m.mesafeM != null ? row('Şemadaki konuma uzaklık', m.mesafeM < 1000 ? m.mesafeM + ' m' : (m.mesafeM / 1000).toFixed(1).replace('.', ',') + ' km', m.mesafeM <= 300 ? 's-tam' : m.mesafeM <= 2000 ? 's-kismi' : 's-eksik') : '') +
      row('Sayfada gömülü harita', m.gomulu ? 'var' : 'yok', m.gomulu ? 's-tam' : '') + row('Şemada konum (geo)', m.semaKonum ? 'var' : 'yok', m.semaKonum ? 's-tam' : 's-eksik') +
      row('Şemadaki adres', m.semaAdres ? esc(m.semaAdres) : 'yok', m.semaAdres ? '' : 's-eksik') + (m.adresGorunur != null ? row('Adres sayfada görünüyor', m.adresGorunur ? 'evet' : 'hayır', m.adresGorunur ? 's-tam' : 's-eksik') : '') + '</ul>';
    return h + '<p class="fine">Puana girmez. Sosyal ağlar otomatik ziyareti engelleyebildiği için "doğrulanamadı" hesabın kapalı olduğu anlamına gelmez. Google İşletme puanı ve yorumları okunmaz.</p>';
  }
  // İşaretler yalnız bu tarayıcıda saklanır
  function plan(r) {
    var done = store.get('k_is:' + r.site, {}), G = { 30: 'İlk 30 gün', 60: '31-60. gün', 90: '61-90. gün' };
    return '<p class="sub no-print">Erişim koşulları ve küçük işler önce. Bitirdiğinizi işaretleyin; işaretler bu tarayıcıda kalır.</p>' + [30, 60, 90].map(function (g) {
      var xs = r.plan.filter(function (x) { return x.gun === g; });
      return '<h4 class="r-a">' + G[g] + '</h4>' + (xs.length ? '<ul class="takvim">' + xs.map(function (x) { return '<li><label><input type="checkbox" data-is="' + esc(x.id) + '"' + (done[x.id] ? ' checked' : '') + '><b>' + esc(x.ad) + '</b></label><p>' + esc(x.yap) + '</p><p class="tk-m">' + esc(x.emek) + ' iş' + (x.kazanc ? ', +' + num(x.kazanc) + ' puan' : '') + '. Sayfa: ' + x.sayfalar.map(esc).join(', ') + '</p></li>'; }).join('') + '</ul>' : '<p class="fine">Bu dönemde eksik yok' + (g === 90 ? '; yeniden ölçün.' : '.') + '</p>');
    }).join('') + '<button class="btn btn--line btn--sm no-print" data-act="plancsv">İş listesini CSV indir</button>';
  }
  var ASK = [['ChatGPT', 'https://chatgpt.com/?q='], ['Perplexity', 'https://www.perplexity.ai/search?q='], ['Claude', 'https://claude.ai/new?q=']];
  function render(r) {
    current = r;
    var S = [], add = function (id, t, h) { S.push({ id: id, t: t, h: '<section class="r-sec" id="' + id + '"><h3 class="r-h">' + t + '</h3>' + h + '</section>' }); };
    add('ozet', 'Dört alan', '<div class="r-grid">' + r.areas.map(function (a) { return box(a.name, num(a.got) + ' / ' + num(a.max), a.got / a.max * 100); }).join('') + '</div>');
    add('motorlar', 'Motor başına hazırlık', '<div class="r-grid">' + r.engines.map(function (e) { return box(e.name, '%' + e.pct, e.pct, e.gated ? 'Kapı kapalı: arama botu robots.txt\'te engelli' : e.missing.length ? 'Eksik: ' + e.missing.join(', ') : 'Eksik yok'); }).join('') + '</div><p class="fine">Hazırlık yüzdesi sıralama ya da anılma tahmini değildir.</p>');
    if (r.fixes.length) add('oncelik', 'Önce bunlar', '<ol class="prio">' + r.fixes.map(function (f) { return '<li><b>' + esc(f.name) + '</b><em>+' + num(f.gain) + ' puan</em><p>' + esc(f.fix || f.target) + (f.where ? ' <span class="where">Nereye: ' + esc(f.where) + '</span>' : '') + '</p></li>'; }).join('') + '</ol>' + (r.hedef && r.hedef.total > r.total ? '<p class="hedef">İlk ' + Math.min(3, r.fixes.length) + ' düzeltmeyle hedef <b>' + r.hedef.total + '</b> ' + esc(r.hedef.tier) + '</p>' : ''));
    if (r.plan && r.plan.length) add('takvim', '30, 60, 90 günlük iş listesi', plan(r));
    if (r.dosyalar && r.dosyalar.length) add('dosyalar', 'Hazır dosyalar', '<p class="sub no-print">İndirin, köşeli alanları ve üç noktaları kendi bilgilerinizle doldurun.</p><ul class="lines files">' + r.dosyalar.map(function (f, i) { return '<li><h4>' + esc(f.name) + '</h4><p>' + esc(f.note) + '</p><div class="no-print"><button class="btn btn--line btn--sm" data-file="' + i + '">İndir</button> <button class="btn btn--line btn--sm" data-fcopy="' + i + '">Kopyala</button></div></li>'; }).join('') + '</ul>');
    if (r.summary) add('tanitim', r.summary.ai ? 'Yapay zekâ sizi nasıl anlattı?' : 'Sayfanız kendini nasıl tanıtıyor?', '<div class="summary"><blockquote>' + esc(r.summary.ne_yapar || 'Sayfada açıklama bulunamadı.') + '</blockquote>' + (r.summary.hizmetler.length ? '<ul>' + r.summary.hizmetler.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (r.summary.cikaramadigi ? '<p><b>Sayfadan çıkaramadığı:</b> ' + esc(r.summary.cikaramadigi) + '</p>' : '') + '</div>');
    if (r.sorular && r.sorular.length) add('sorular', 'Müşterinizin soracağı sorular', '<p class="sub">Sitenizdeki hizmet ve şehirden hazırlandı. Bir motorda açın, adınızın geçip geçmediğine bakın.</p><ul class="ask">' + r.sorular.map(function (q) { return '<li><span>' + esc(q) + '</span><span class="no-print">' + ASK.map(function (a) { return '<a target="_blank" rel="noopener noreferrer" href="' + a[1] + encodeURIComponent(q) + '">' + a[0] + '</a>'; }).join('') + '</span></li>'; }).join('') + '</ul>');
    add('kontroller', 'Bütün kontroller', '<div class="filt no-print" role="group" aria-label="Kontrolleri süz"><button data-f="" aria-pressed="true">Tümü ' + r.checks.length + '</button><button data-f="no" aria-pressed="false">Eksik ' + r.counts.eksik + '</button><button data-f="mid" aria-pressed="false">Kısmi ' + r.counts['kısmi'] + '</button><button data-f="ok" aria-pressed="false">Tam ' + r.counts.tam + '</button></div>' + r.areas.map(function (a) { return '<div class="r-area"><h4 class="r-a">' + esc(a.name) + '</h4>' + r.checks.filter(function (c) { return c.area === a.key; }).map(check).join('') + '</div>'; }).join(''));
    add('botlar', 'Kapıdaki botlar', '<div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">Bot</th><th scope="col">Sahibi</th><th scope="col">Tür</th><th scope="col">robots.txt</th><th scope="col">Canlı deneme</th></tr></thead><tbody>' + r.bots.map(function (b) { return '<tr><th scope="row">' + esc(b.bot) + '<small>' + esc(b.note) + '</small></th><td>' + esc(b.owner) + '</td><td>' + esc(b.kind) + '</td><td class="' + (b.allowed ? 'c-ok' : 'c-no') + '">' + (b.allowed ? 'İzinli' : 'Engelli') + '</td><td>' + esc(b.live || '—') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="fine">Canlı deneme bot adıyla yapılır. Botları IP adresiyle doğrulayan bir site denememizi geri çevirip gerçek botu içeri alabilir.</p>');
    if (r.profil) add('profil', 'Sosyal hesaplar ve harita', profil(r.profil));
    add('hiz', 'Ana sayfa hızı', '<div id="hizkutu"></div>');
    if (r.olcum) { var OL = [['ga4', 'Google Analytics 4'], ['gtm', 'Google Tag Manager'], ['ads', 'Google Ads'], ['meta', 'Meta pikseli'], ['clarity', 'Microsoft Clarity']]; add('olcum', 'Ölçüm hazırlığı', '<ul class="olc">' + OL.map(function (o) { return '<li class="' + (r.olcum[o[0]] ? 'on' : '') + '"><b aria-hidden="true">' + (r.olcum[o[0]] ? '✓' : '–') + '</b> ' + o[1] + '<span>' + (r.olcum[o[0]] ? 'bulundu' : 'ana sayfa kodunda görülmedi') + '</span></li>'; }).join('') + '</ul><p class="fine">Puana girmez. Etiket yöneticisi içinden sonradan yüklenen kodlar burada görünmeyebilir.</p>'); }
    if (r.samples.length) add('sayfalar', 'Örnek sayfalar', r.samples.map(function (s) { return '<details class="smp"><summary><b>' + s.total + '</b><span>' + esc(s.type) + '<small>' + esc(s.path) + '</small></span><em>' + (s.checks.length ? s.checks.length + ' eksik' : 'eksik yok') + '</em></summary>' + s.checks.map(check).join('') + '</details>'; }).join(''));
    body.innerHTML = brandHead() +
      '<div class="r-head"><div class="ring" style="--p:' + r.total / 100 + '"><b class="say-n">' + r.total + '</b><small aria-hidden="true"></small></div><div><div class="r-site">' + esc(r.site) + ' · ' + day(r.date) + '</div><h2 class="r-tier">' + esc(r.tier) + ' · kademe ' + (r.tierIdx + 1) + '/' + (r.kademeler || []).length + '</h2><p>' + esc(r.tierText) + '</p><div class="r-tiers">' + (r.kademeler || []).map(function (t, i) { return '<span class="' + (i === r.tierIdx ? 'on' : i < r.tierIdx ? 'was' : '') + '">' + t + '</span>'; }).join('') + '</div></div></div>' + diff(r) +
      '<div id="cihaz"></div>' +
      '<div class="r-acts no-print"><button class="btn btn--sm" data-act="pdf">PDF olarak kaydet</button> <button class="btn btn--line btn--sm" data-act="csv">CSV indir</button><button class="btn btn--line btn--sm" data-act="link">Bağlantıyı kopyala</button><a class="btn btn--line btn--sm" href="/karsilastir?a=' + encodeURIComponent(r.site) + '">Rakiple karşılaştır</a><button class="btn btn--line btn--sm" data-act="brand">Kendi logomla</button><button class="btn btn--line btn--sm" data-act="again">Yeniden ölç</button></div>' +
      '<form class="brand no-print" id="brand" hidden><label>Firma adı<input name="ad" maxlength="60"></label><label>Logo (PNG/JPG, en çok 300 KB)<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label><button class="btn btn--sm">Rapora uygula</button><button class="btn btn--line btn--sm" type="button" data-act="brandreset">Sıfırla</button><small>Logo yalnız bu tarayıcıda kalır, sunucuya gönderilmez.</small></form>' +
      '<div class="r-layout"><nav class="r-toc no-print" aria-label="Rapor bölümleri">' + S.map(function (s) { return '<a href="#' + s.id + '">' + s.t + '</a>'; }).join('') + '</nav><div class="r-main">' + S.map(function (s) { return s.h; }).join('') + '</div></div>' +
      '<div class="r-cta no-print"><p>Bu rapor hazırlığı ölçer. Yanıtlarda gerçekten anılıp anılmadığınızı aylık takip gösterir.</p><a class="btn" href="/?site=' + encodeURIComponent(r.site) + '#iletisim">Anılma takibini konuşalım</a></div>';
    body.hidden = false; prog.hidden = true; sec.hidden = false;
    document.title = r.site + ' · ' + r.total + '/100 yapay zekâ görünürlük raporu';
    K.count($('.ring b'), 1300); K.play($('.r-head'));
    $$('.r-grid', body).forEach(function (g) { K.seen(g, function () { K.play(g); $$('.say-n', g).forEach(function (n) { K.count(n, 900); }); }, 0.25); });
    if (K.cihaz && r.id && !r.ornek) K.cihaz($('#cihaz'), r);
    if (K.hiz) K.seen($('#hiz'), function () { K.hiz($('#hizkutu'), r.site); }, 0.05);
    spy();
  }
  function spy() {
    if (!('IntersectionObserver' in window)) return;
    var links = $$('.r-toc a'), io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { var on = a.hash === '#' + e.target.id; if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }); }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.r-sec', body).forEach(function (s) { io.observe(s); });
  }
  addEventListener('beforeprint', function () { $$('#rbody .smp').forEach(function (d) { if (!d.open) { d.open = true; d.setAttribute('data-p', ''); } }); });
  addEventListener('afterprint', function () { $$('#rbody details[data-p]').forEach(function (d) { d.open = false; d.removeAttribute('data-p'); }); });
  body.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('copy')) return K.copy($('pre', b.parentNode).textContent, b);
    if (b.hasAttribute('data-file')) { var f = current.dosyalar[+b.getAttribute('data-file')]; return K.download(f.name, f.body); }
    if (b.hasAttribute('data-fcopy')) return K.copy(current.dosyalar[+b.getAttribute('data-fcopy')].body, b);
    if (b.hasAttribute('data-f')) {
      var k = b.getAttribute('data-f');
      $$('.filt button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $$('#kontroller .chk').forEach(function (c) { c.hidden = !!k && !c.classList.contains('chk--' + k); });
      $$('#kontroller .r-area').forEach(function (a) { a.hidden = !$('.chk:not([hidden])', a); });
      return;
    }
    var a = b.getAttribute('data-act');
    if (a === 'pdf') print();
    if (a === 'csv') K.csv(current.site + '-kontroller.csv', [['Kontrol', 'Durum', 'Puan', 'En çok', 'Bulunan', 'Hedef', 'Düzeltme']].concat(current.checks.map(function (c) { return [c.name, c.status, String(c.got).replace('.', ','), c.weight, c.found, c.target, c.fix]; })));
    if (a === 'plancsv') { var dn = store.get('k_is:' + current.site, {}); K.csv(current.site + '-is-listesi.csv', [['Dönem', 'İş', 'Yapılacak', 'Sayfalar', 'Emek', 'Ana sayfa puanı', 'Bitti']].concat(current.plan.map(function (x) { return [x.gun + ' gün', x.ad, x.yap, x.sayfalar.join(' '), x.emek, x.kazanc ? num(x.kazanc) : '', dn[x.id] ? 'evet' : '']; }))); }
    if (a === 'link') K.copy(location.origin + (current.ornek ? '/analiz?ornek=1' : '/analiz?r=' + current.id), b);
    if (a === 'again') run(current.site, true);
    if (a === 'brand') { var fr = $('#brand'); fr.hidden = !fr.hidden; fr.ad.value = store.get('k_marka', {}).ad || ''; }
    if (a === 'brandreset') { store.set('k_marka', {}); $('#brandHead').outerHTML = brandHead(); $('#brand').reset(); }
  });
  body.addEventListener('change', function (e) { var k = e.target.getAttribute('data-is'); if (!k) return; var o = store.get('k_is:' + current.site, {}); if (e.target.checked) o[k] = 1; else delete o[k]; store.set('k_is:' + current.site, o); });
  body.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, file = f.logo.files[0], b = store.get('k_marka', {});
    b.ad = f.ad.value.trim();
    var save = function () { store.set('k_marka', b); $('#brandHead').outerHTML = brandHead(); };
    if (!file) return save();
    if (file.size > 300 * 1024) return alert('Logo 300 KB\'tan küçük olmalı.');
    var fr = new FileReader(); fr.onload = function () { b.logo = safeLogo(fr.result); save(); }; fr.readAsDataURL(file);
  });

  // ---- çalıştırma ----
  function fail(m) { sec.hidden = true; err.textContent = m; err.hidden = false; scrollTo({ top: 0, behavior: 'smooth' }); }
  // Tarama tamamlanmadıysa: iletişim bırakın, elle bakalım
  var hf = $('#yardim');
  function help(site, why) { hf.hidden = false; hf.site = site; hf.why = why; $('#yardimSite').textContent = site; }
  hf.addEventListener('submit', function (e) {
    e.preventDefault(); var o = $('[role=status]', hf), b = $('.btn', hf); b.disabled = true; o.textContent = 'Gönderiliyor…';
    K.load('/api/talep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ad: hf.ad.value, iletisim: hf.iletisim.value, site: hf.site, paket: 'Tarama tamamlanmadı', mesaj: 'Otomatik tarama sonucu: ' + hf.why }) })
      .then(function () { o.textContent = 'Aldık. Siteye elle bakıp size döneceğiz.'; hf.reset(); }, function (x) { o.textContent = x.message; b.disabled = false; });
  });
  function run(raw, again) {
    if (busy) return;
    var site = K.host(raw);
    err.hidden = true; hf.hidden = true; $('.btn', hf).disabled = false; $('[role=status]', hf).textContent = ''; input.value = site || String(raw || '').trim();
    if (!site) return fail('Geçerli bir alan adı yazın: ornek.com.tr');
    busy = true; $('#scanHost').textContent = site; sec.hidden = false; prog.hidden = false; body.hidden = true; sec.scrollIntoView({ behavior: 'instant' });
    var li = $$('.steps li'), i = 0, go = function () { li.forEach(function (x, k) { x.className = k < i ? 'is-done' : k === i ? 'is-on' : ''; }); if (i < li.length - 1) i++; };
    go(); var tick = setInterval(go, 1500);
    K.load('/api/analiz?site=' + encodeURIComponent(site) + (again ? '&yeni=1' : '')).then(function (r) { history.replaceState(null, '', '/analiz?r=' + r.id); remember(r); render(r); sec.scrollIntoView({ behavior: 'instant' }); })
      .catch(function (e) { fail(e.message); if (e.kod >= 422 && e.kod !== 429) help(site, e.message); }).finally(function () { clearInterval(tick); busy = false; });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); });
  drawSites();
  var q = new URLSearchParams(location.search);
  if (q.get('r') || q.get('site') || q.get('ornek')) { var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); }
  if (q.get('r')) K.load('/api/rapor?id=' + encodeURIComponent(q.get('r'))).then(render).catch(function (e) { fail(e.message); });
  else if (q.get('ornek')) K.load('/ornek-rapor.json').then(render).catch(function (e) { fail(e.message); });
  else if (q.get('site') && !/^(sosyal|marka)$/.test(q.get('tip') || '')) run(q.get('site'));
})();
