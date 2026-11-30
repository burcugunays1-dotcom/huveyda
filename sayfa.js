// Bütün sayfalarda ortak: menü, kaydırma durumu, hareket yardımcıları, çizgi grafik. window.K
// Hareket kuralı: durağan hâl her zaman tam görünür; hareket yalnız görünüme girince bir kez oynar ve "hareketi azalt" ayarında hiç oynamaz.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var nav = $('.nav'), burger = $('.nav__burger');
  if (burger) {
    var menu = function (o) { nav.classList.toggle('is-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Menüyü kapat' : 'Menüyü aç'); };
    burger.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
    $$('.nav__links a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); if (a.getAttribute('href') === location.pathname.replace(/\.html$/, '')) a.setAttribute('aria-current', 'page'); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { menu(false); burger.focus(); } });
  }
  if (nav) { var st = function () { nav.classList.toggle('is-stuck', scrollY > 12); }; addEventListener('scroll', st, { passive: true }); requestAnimationFrame(function () { setTimeout(st, 0); }); }

  /** Öğe görünüme ilk girdiğinde bir kez çağırır. */
  function seen(el, fn, t) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) return fn(el);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(el); } }); }, { threshold: t || 0.3 });
    io.observe(el);
  }
  /** 0'dan sayarak yazar; metin biçimi (%, /100, virgül) korunur. */
  function count(el, ms) {
    var end = el.textContent, m = end.match(/\d+([.,]\d+)?/);
    if (calm || !m) return;
    var to = parseFloat(m[0].replace(',', '.')), dec = m[1] ? 1 : 0, t0 = performance.now();
    var over = false, fin = function () { over = true; el.textContent = end; };
    setTimeout(fin, (ms || 1000) + 150); addEventListener('beforeprint', fin, { once: true });
    (function tick(t) {
      if (over) return;
      var p = Math.max(0, Math.min(1, (t - t0) / (ms || 1000))), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = p < 1 ? end.replace(m[0], v.toFixed(dec).replace('.', ',')) : end;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function play(el) { if (!calm) { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); } }
  $$('[data-play]').forEach(function (el) { seen(el, play, 0.18); });

  /** Pano harfleri: karışıp yerine oturur. */
  var AB = 'ABCDEFGHIKLMNOPRSTUVYZ0123456789';
  function flap(el, delay) {
    if (calm) return;
    var end = el.textContent, n = 0, total = 10 + Math.min(14, end.length);
    setTimeout(function go() {
      n++;
      var done = Math.floor((n / total) * end.length);
      el.textContent = n >= total ? end : end.slice(0, done) + end.slice(done).replace(/[^\s.–-]/g, function () { return AB[Math.floor(Math.random() * AB.length)]; });
      if (n < total) setTimeout(go, 38);
    }, delay || 0);
  }

  /** Çizgi grafik (0-100, tek eksen). series: [{ad, renk, v:[...]}], labels: [...]. İmleç/klavye ile değer okunur. */
  function chart(box, series, labels, opt) {
    opt = opt || {};
    var W = 720, H = opt.h || 250, L = 40, R = opt.pad || 120, T = 14, B = 34, n = labels.length;
    var x = function (i) { return n < 2 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1); }, y = function (v) { return T + (H - T - B) * (1 - v / 100); };
    var every = Math.ceil(n / 6);
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.title || 'Çizgi grafik') + '">' +
      [0, 25, 50, 75, 100].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="ch-g"/><text x="' + (L - 9) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="ch-t">' + v + '</text>'; }).join('') +
      labels.map(function (l, i) { return i % every === 0 || i === n - 1 ? '<text x="' + x(i) + '" y="' + (H - 9) + '" text-anchor="' + (n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle') + '" class="ch-t">' + esc(l) + '</text>' : ''; }).join('') +
      '<line class="ch-x" y1="' + T + '" y2="' + (H - B) + '" x1="0" x2="0" hidden/>' +
      series.map(function (s) { return '<polyline class="ch-l" pathLength="1" fill="none" stroke="' + s.renk + '" points="' + s.v.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ') + '"/>' + s.v.map(function (v, i) { return i === n - 1 || n < 9 ? '<circle class="ch-d" cx="' + x(i) + '" cy="' + y(v) + '" r="4.5" fill="' + s.renk + '"/>' : ''; }).join('') + '<text class="ch-n" x="' + (x(n - 1) + 12) + '" y="' + (y(s.v[n - 1]) + 5) + '">' + esc((s.ad ? s.ad + ' ' : '') + (opt.pct ? '%' : '') + s.v[n - 1]) + '</text>'; }).join('') + '</svg>';
    box.innerHTML = (series.length > 1 ? '<div class="ch-k">' + series.map(function (s) { return '<span><i style="background:' + s.renk + '"></i>' + esc(s.ad) + '</span>'; }).join('') + '</div>' : '') + '<div class="ch" tabindex="0" aria-label="Değerleri ok tuşlarıyla gezin">' + svg + '<div class="ch-tip" hidden></div></div>' +
      '<details class="ch-tbl"><summary>Tablo olarak göster</summary><div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">Tarih</th>' + series.map(function (s) { return '<th scope="col">' + esc(s.ad || 'Puan') + '</th>'; }).join('') + '</tr></thead><tbody>' + labels.map(function (l, i) { return '<tr><th scope="row">' + esc(l) + '</th>' + series.map(function (s) { return '<td>' + (opt.pct ? '%' : '') + s.v[i] + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
    var ch = $('.ch', box), tip = $('.ch-tip', box), line = $('.ch-x', box), at = n - 1;
    function show(i) {
      at = Math.max(0, Math.min(n - 1, i));
      line.removeAttribute('hidden'); line.setAttribute('x1', x(at)); line.setAttribute('x2', x(at));
      tip.hidden = false; tip.innerHTML = '<b>' + esc(labels[at]) + '</b>' + series.map(function (s) { return '<span><i style="background:' + s.renk + '"></i>' + esc(s.ad || 'Puan') + ' ' + (opt.pct ? '%' : '') + s.v[at] + '</span>'; }).join('');
      var px = x(at) / W * ch.clientWidth; tip.style.left = Math.max(0, Math.min(ch.clientWidth - tip.offsetWidth, px - tip.offsetWidth / 2)) + 'px';
    }
    function hide() { tip.hidden = true; line.setAttribute('hidden', ''); }
    ch.addEventListener('pointermove', function (e) { var r = ch.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * W; show(n < 2 ? 0 : Math.round((vx - L) / (W - L - R) * (n - 1))); });
    ch.addEventListener('pointerleave', hide); ch.addEventListener('blur', hide);
    ch.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show(at + d); } });
    seen(ch, play, 0.3);
  }
  function copy(t, b) {
    var ok = function () { if (b) { var o = b.textContent; b.textContent = 'Kopyalandı'; setTimeout(function () { b.textContent = o; }, 1600); } };
    if (!navigator.clipboard) return prompt('Kopyalayın:', t);
    navigator.clipboard.writeText(t).then(ok, function () { prompt('Kopyalayın:', t); });
  }
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  function load(url, opt) {
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 120000);
    return fetch(url, Object.assign({ signal: ctl.signal }, opt)).then(function (r) { return r.json().catch(function () { throw new Error('Sunucudan geçerli yanıt gelmedi.'); }).then(function (j) { if (!r.ok) throw Object.assign(new Error(j.error || 'İşlem yapılamadı.'), { kod: r.status }); return j; }); })
      .catch(function (e) { throw Object.assign(new Error(e.name === 'AbortError' ? 'Site çok yavaş yanıt verdi; biraz sonra yeniden deneyin.' : e instanceof TypeError ? 'Analiz sunucusuna ulaşılamadı.' : e.message), { kod: e.kod || (e.name === 'AbortError' ? 504 : 0) }); })
      .finally(function () { clearTimeout(to); });
  }
  function host(v) { var s = String(v || '').trim().replace(/^https?:\/\//i, '').replace(/[\/?#].*$/, '').toLowerCase(); return /^[a-z0-9çğıöşü-]+(\.[a-z0-9çğıöşü-]+)+$/i.test(s) ? s : ''; }
  /** Excel'in açtığı CSV: noktalı virgül, BOM; formül gibi başlayan hücre etkisizleştirilir. */
  function csv(name, rows) {
    download(name, '\ufeff' + rows.map(function (r) { return r.map(function (c) { var s = String(c == null ? '' : c); if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+([.,]\d+)?$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n'));
  }
  window.K = { csv: csv, $: $, $$: $$, esc: esc, calm: calm, seen: seen, count: count, play: play, flap: flap, chart: chart, copy: copy, download: download, load: load, host: host,
    day: function (d) { return new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }); } };
})();
