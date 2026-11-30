// Reklam tıkı kaydı incelemesi. Her şey tarayıcıda çalışır; hiçbir satır sunucuya gönderilmez.
(function () {
  'use strict';
  var $ = K.$, esc = K.esc;
  var BOT = /bot\b|crawl|spider|headless|python|curl|wget|phantom|selenium|puppeteer|playwright/i;

  function parse(text) {
    var rows = [], seen = Object.create(null), total = 0, read = 0, google = 0;
    text.split(/\r?\n/).forEach(function (l) {
      if (!l.trim()) return;
      total++;
      var m = K.kayit(l); if (!m) return;
      read++;
      var q = /[?&](?:gclid|gbraid|wbraid)=([^&#\s]+)/.exec(m.yol);
      if (!q) return;
      if (/AdsBot-Google|Google-Ads|Googlebot/i.test(m.ua)) { google++; return; }
      var k = q[1];
      // Aynı tık kimliği: sayfa yenileme ya da yönlendirme, yeni tık değil
      if (seen[k]) { seen[k].tekrar++; return; }
      rows.push(seen[k] = { ip: m.ip, t: m.t, ua: m.ua, tekrar: 0 });
    });
    return { rows: rows, total: total, read: read, google: google };
  }
  function group(rows, key) {
    var g = Object.create(null);
    rows.forEach(function (r) { var k = key(r); if (k) (g[k] = g[k] || []).push(r); });
    return Object.keys(g).map(function (k) { return { k: k, r: g[k] }; }).sort(function (a, b) { return b.r.length - a.r.length; });
  }
  /** Bir saatlik pencerede en çok kaç tık. */
  function burst(r) {
    var t = r.map(function (x) { return x.t; }).sort(function (a, b) { return a - b; }), best = 0;
    for (var i = 0, j = 0; j < t.length; j++) { while (t[j] - t[i] > 3600000) i++; best = Math.max(best, j - i + 1); }
    return best;
  }
  var uniq = function (a) { return Array.from(new Set(a)); };
  function cihaz(ua) {
    var os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Bilinmeyen';
    var br = /SamsungBrowser/.test(ua) ? 'Samsung' : /Edg/.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'tarayıcı';
    var v = /(?:Chrome|CriOS|Firefox|Version|Edg)\/(\d+)/.exec(ua);
    return os + ', ' + br + (v ? ' ' + v[1] : '');
  }
  function table(cap, head, body) { return '<div class="cmp-wrap"><table class="cmp"><caption>' + cap + '</caption><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + body.join('') + '</tbody></table></div>'; }

  function show(text) {
    var err = $('#rse'), box = $('#rss'), d = parse(text), R = d.rows;
    err.hidden = true; box.innerHTML = '';
    var no = function (m) { err.textContent = m; err.hidden = false; };
    if (!d.total) return no('Önce kayıt satırlarını yapıştırın ya da dosya seçin.');
    if (!d.read) return no('Satırların biçimi tanınmadı. Combined biçiminde erişim kaydı gerekir.');
    if (!R.length) return no(d.read + ' satır okundu ama reklam tıkı bulunamadı. Google Ads\'te otomatik etiketleme açık mı?');
    var ips = group(R, function (r) { return r.ip; }), rep = ips.filter(function (g) { return g.r.length >= 3; });
    var nets = group(R, function (r) { var m = /^(\d+\.\d+\.\d+)\.\d+$/.exec(r.ip); return m && m[1] + '.*'; }).map(function (g) { g.n = uniq(g.r.map(function (x) { return x.ip; })).length; return g; }).filter(function (g) { return g.n >= 3; });
    var uas = group(R, function (r) { return r.ua; }).map(function (g) { g.n = uniq(g.r.map(function (x) { return x.ip; })).length; return g; }).filter(function (g) { return g.n >= 4; });
    var bots = R.filter(function (r) { return !r.ua || r.ua === '-' || BOT.test(r.ua); }).length;
    var repN = rep.reduce(function (n, g) { return n + g.r.length; }, 0), pct = Math.round(repN / R.length * 100);
    var h = '<div class="rs-say">' + [[R.length, 'ayrı reklam tıkı'], [ips.length, 'farklı IP'], [rep.length, '3+ kez tıklayan IP'], ['%' + pct, 'tıkların bu IP\'lerden gelen payı']].map(function (x) { return '<div><b class="say-n">' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
    h += '<p class="rs-yorum">' + (R.length < 30 ? 'Örnek küçük (30 tıktan az); yalnız tek tek kayıtlara bakın.' : rep.length || bots || nets.length ? 'İncelemeye değer tekrarlar var. Bu tek başına saldırı kanıtı değildir: mobil operatörler ve iş yerleri tek IP\'yi çok kişiye paylaştırır.' : 'IP tekrarı görünmüyor. IP değiştiren bir program bu testte görünmeyebilir.') + '</p>';
    if (rep.length) h += table('Tekrar eden IP\'ler', ['IP', 'Tık', '1 saatte en çok', 'Farklı tarayıcı'], rep.slice(0, 15).map(function (g) { var u = uniq(g.r.map(function (x) { return x.ua; })).length; return '<tr><th scope="row">' + esc(g.k) + '</th><td>' + g.r.length + '</td><td>' + burst(g.r) + '</td><td>' + u + (u > 2 ? ' (paylaşılan ağ olabilir)' : '') + '</td></tr>'; }));
    if (nets.length) h += table('Aynı ağdan çok IP', ['Ağ', 'Tık', 'Farklı IP'], nets.slice(0, 8).map(function (g) { return '<tr><th scope="row">' + esc(g.k) + '</th><td>' + g.r.length + '</td><td>' + g.n + '</td></tr>'; }));
    if (uas.length) h += table('Çok IP\'de görülen tarayıcı imzası', ['İmza', 'Tık', 'Farklı IP'], uas.slice(0, 6).map(function (g) { return '<tr><th scope="row">' + esc(cihaz(g.k)) + '<small>' + esc(g.k.slice(0, 110)) + '</small></th><td>' + g.r.length + '</td><td>' + g.n + '</td></tr>'; })) + '<p class="fine">Yaygın telefon modellerinde aynı imza normaldir; tık sayısı ve saatle birlikte okuyun.</p>';
    h += '<p class="fine">' + d.read + ' satır okundu' + (d.total > d.read ? ', ' + (d.total - d.read) + ' satır tanınmadı' : '') + '. ' + (bots ? bots + ' tık bot imzalı ya da imzasız. ' : '') + (d.google ? d.google + ' Google denetim ziyareti sayılmadı. ' : '') + 'Aynı gclid bir kez sayıldı.</p>';
    if (rep.length) h += '<button class="btn btn--sun btn--sm" type="button" id="rsc">Tekrar eden ' + Math.min(500, rep.length) + ' IP\'yi kopyala</button>';
    box.innerHTML = h;
    K.$$('.say-n', box).forEach(function (n) { K.count(n, 800); });
    var c = $('#rsc');
    if (c) c.addEventListener('click', function () { K.copy(rep.slice(0, 500).map(function (g) { return g.k; }).join('\n'), c); });
  }

  function sample() {
    var out = [], P = function (n) { return (n < 10 ? '0' : '') + n; }, id = 0;
    var A = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', B = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';
    var add = function (ip, h, m, ua) { out.push(ip + ' - - [29/Nov/2026:' + P(h) + ':' + P(m) + ':10 +0300] "GET /?gclid=ORNEK' + (++id) + ' HTTP/1.1" 200 5120 "https://www.google.com/" "' + ua + '"'); };
    for (var i = 0; i < 7; i++) add('203.0.113.14', 9, i * 6, W);
    for (i = 0; i < 6; i++) add('198.51.100.' + (20 + i * 9), 10, i * 5, A);
    for (i = 0; i < 20; i++) add('2001:db8:' + (10 + i * 7) + '::1', 11 + i % 8, i * 2, i % 2 ? B : W);
    for (i = 0; i < 3; i++) add('203.0.113.80', 14, i * 15, 'python-requests/2.32');
    out.push('203.0.113.9 - - [29/Nov/2026:12:00:00 +0300] "GET /hizmetler HTTP/1.1" 200 900 "-" "' + W + '"');
    return out.join('\n');
  }
  var t = $('#rsk');
  $('#rsf').addEventListener('submit', function (e) { e.preventDefault(); show(t.value); });
  $('#rso').addEventListener('click', function () { t.value = sample(); show(t.value); });
  $('#rsd').addEventListener('change', function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    K.kayitOku(f).then(function (x) { t.value = x.slice(0, 4000) + (x.length > 4000 ? '\n… (dosyanın tamamı incelendi)' : ''); show(x); }).catch(function (e) { $('#rse').textContent = e.message; $('#rse').hidden = false; });
  });
  $('#rs-tekrar').addEventListener('click', function () { K.play($('#rs-akis')); });
})();
