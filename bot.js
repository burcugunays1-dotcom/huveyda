// Yapay zekâ botu ve yapay zekâdan gelen ziyaretçi sayımı. Her şey tarayıcıda çalışır.
(function () {
  'use strict';
  var $ = K.$, esc = K.esc;
  // [kimlik, sahibi, tür]; ilk eşleşen sayılır
  var BOTS = [['OAI-SearchBot', 'OpenAI', 'arama'], ['ChatGPT-User', 'OpenAI', 'kullanıcı'], ['GPTBot', 'OpenAI', 'eğitim'], ['Claude-SearchBot', 'Anthropic', 'arama'], ['Claude-User', 'Anthropic', 'kullanıcı'], ['ClaudeBot', 'Anthropic', 'eğitim'], ['PerplexityBot', 'Perplexity', 'arama'], ['Perplexity-User', 'Perplexity', 'kullanıcı'], ['MistralAI-User', 'Mistral', 'kullanıcı'], ['DuckAssistBot', 'DuckDuckGo', 'kullanıcı'], ['meta-externalfetcher', 'Meta', 'kullanıcı'], ['meta-externalagent', 'Meta', 'eğitim'], ['CCBot', 'Common Crawl', 'eğitim'], ['Bytespider', 'ByteDance', 'eğitim'], ['Amazonbot', 'Amazon', 'arama'], ['Googlebot', 'Google', 'klasik arama'], ['bingbot', 'Microsoft', 'klasik arama'], ['Applebot', 'Apple', 'klasik arama']];
  var BEKLE = ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Googlebot', 'bingbot'];
  var AI = [['ChatGPT', /^(?:.+\.)?(?:chatgpt\.com|chat\.openai\.com)$/], ['Perplexity', /^(?:.+\.)?perplexity\.ai$/], ['Gemini', /^gemini\.google\.com$/], ['Claude', /^(?:.+\.)?claude\.ai$/], ['Copilot', /^copilot\.microsoft\.com$/]];
  var DOSYA = /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|map|mp4|webm)$/i;
  var uniq = function (a) { return Array.from(new Set(a)); };
  var refOf = function (r) {
    var h = '', u = /[?&]utm_source=([^&#\s]+)/i.exec(r.yol);
    try { h = new URL(r.ref).hostname.toLowerCase(); } catch (e) { h = ''; }
    var host = h.replace(/^www\./, ''), src = u ? decodeURIComponent(u[1].replace(/%(?![0-9a-f]{2})/gi, '%25')).toLowerCase() : '';
    for (var i = 0; i < AI.length; i++) if (AI[i][1].test(host) || AI[i][1].test(src)) return AI[i][0];
    return '';
  };
  var path = function (y) { return y.replace(/[?#].*$/, '') || '/'; };
  function top(rows, n) { var m = Object.create(null); rows.forEach(function (r) { var p = path(r.yol); (m[p] = m[p] || []).push(r); }); return Object.keys(m).map(function (p) { return { p: p, r: m[p] }; }).sort(function (a, b) { return b.r.length - a.r.length; }).slice(0, n); }
  function table(cap, head, rows) { return rows.length ? '<div class="cmp-wrap"><table class="cmp"><caption>' + cap + '</caption><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : ''; }
  function analyse(text) {
    var total = 0, read = 0, hit = [], ref = [], min = Infinity, max = 0;
    text.split(/\r?\n/).forEach(function (l) {
      if (!l.trim()) return;
      total++; var r = K.kayit(l); if (!r) return;
      read++; min = Math.min(min, r.t); max = Math.max(max, r.t);
      var ua = r.ua.toLowerCase(), b = null;
      for (var i = 0; i < BOTS.length && !b; i++) if (ua.indexOf(BOTS[i][0].toLowerCase()) >= 0) b = BOTS[i];
      if (b) { r.b = b; r.sayfa = !DOSYA.test(path(r.yol)); hit.push(r); return; }
      r.ai = refOf(r); if (r.ai && !DOSYA.test(path(r.yol))) ref.push(r);
    });
    return { total: total, read: read, hit: hit, ref: ref, min: min, max: max };
  }
  function show(text) {
    var err = $('#be'), box = $('#bs'), d = analyse(text); err.hidden = true; box.innerHTML = '';
    var no = function (m) { err.textContent = m; err.hidden = false; };
    if (!d.total) return no('Önce kayıt satırlarını yapıştırın ya da dosya seçin.');
    if (!d.read) return no('Satırların biçimi tanınmadı. Combined biçiminde erişim kaydı gerekir.');
    var ai = d.hit.filter(function (r) { return r.b[2] !== 'klasik arama'; }), user = ai.filter(function (r) { return r.b[2] === 'kullanıcı' && r.sayfa; }), bad = d.hit.filter(function (r) { return r.sayfa && (r.kod === 401 || r.kod === 403 || r.kod === 404 || r.kod === 410 || r.kod === 429 || r.kod >= 500); });
    var gun = Math.max(1, Math.round((d.max - d.min) / 864e5)), robots = d.hit.filter(function (r) { return path(r.yol) === '/robots.txt'; }).length;
    var h = '<div class="rs-say">' + [[ai.length, 'yapay zekâ botu isteği'], [user.length, 'kullanıcı isteğiyle açılan sayfa'], [d.ref.length, 'yapay zekâdan gelen ziyaretçi sayfası'], [bad.length, 'botun açamadığı sayfa isteği']].map(function (x) { return '<div><b class="say-n">' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
    h += '<p class="rs-yorum">' + K.day(d.min) + ' ile ' + K.day(d.max) + ' arası, yaklaşık ' + gun + ' gün. ' + (user.length ? 'Kullanıcı isteği satırları önemlidir: birisi yapay zekâya soru sormuş, o da sayfanızı açmış.' : 'Kullanıcı isteğiyle açılan sayfa görünmüyor.') + '</p>';
    var by = BOTS.map(function (b) { var r = d.hit.filter(function (x) { return x.b === b; }); return { b: b, r: r }; }).filter(function (x) { return x.r.length; }).sort(function (a, b) { return b.r.length - a.r.length; });
    h += table('Botlar', ['Bot', 'Tür', 'İstek', 'Farklı sayfa', 'Hata', 'Son geliş'], by.map(function (x) { var pg = x.r.filter(function (r) { return r.sayfa; }), e = bad.filter(function (r) { return r.b === x.b; }).length; return '<tr><th scope="row">' + esc(x.b[0]) + '<small>' + esc(x.b[1]) + ', ' + uniq(x.r.map(function (r) { return r.ip; })).length + ' IP</small></th><td>' + esc(x.b[2]) + '</td><td>' + x.r.length + '</td><td>' + uniq(pg.map(function (r) { return path(r.yol); })).length + '</td><td>' + (e ? '<b class="s-eksik">' + e + '</b>' : '0') + '</td><td>' + K.day(Math.max.apply(null, x.r.slice(-5000).map(function (r) { return r.t; }))) + '</td></tr>'; }));
    var yok = BEKLE.filter(function (n) { return !by.some(function (x) { return x.b[0] === n; }); });
    if (yok.length) h += '<p class="rs-yorum"><b>Görülmeyen arama botları:</b> ' + yok.join(', ') + '. ' + (gun < 7 ? 'Kayıt kısa; en az bir haftayla yeniden bakın.' : 'robots.txt ve güvenlik duvarını denetleyin.') + '</p>';
    h += table('Kullanıcı isteğiyle en çok açılan sayfalar', ['Sayfa', 'Açılma', 'Motor'], top(user, 10).map(function (x) { return '<tr><th scope="row">' + esc(x.p) + '</th><td>' + x.r.length + '</td><td>' + esc(uniq(x.r.map(function (r) { return r.b[1]; })).join(', ')) + '</td></tr>'; }));
    h += table('Arama botlarının en çok okuduğu sayfalar', ['Sayfa', 'İstek'], top(ai.filter(function (r) { return r.b[2] === 'arama' && r.sayfa && path(r.yol) !== '/robots.txt'; }), 10).map(function (x) { return '<tr><th scope="row">' + esc(x.p) + '</th><td>' + x.r.length + '</td></tr>'; }));
    h += table('Botun açamadığı adresler', ['Adres', 'Kod', 'Bot', 'İstek'], top(bad, 12).map(function (x) { return '<tr><th scope="row">' + esc(x.p) + '</th><td>' + esc(uniq(x.r.map(function (r) { return r.kod; })).join(', ')) + '</td><td>' + esc(uniq(x.r.map(function (r) { return r.b[0]; })).slice(0, 3).join(', ')) + '</td><td>' + x.r.length + '</td></tr>'; }));
    h += table('Yapay zekâ yanıtından gelenler', ['Kaynak', 'Sayfa', 'İnilen sayfalar'], AI.map(function (a) { var r = d.ref.filter(function (x) { return x.ai === a[0]; }); return r.length ? '<tr><th scope="row">' + a[0] + '</th><td>' + r.length + '</td><td>' + esc(top(r, 3).map(function (x) { return x.p; }).join(', ')) + '</td></tr>' : ''; }).filter(Boolean));
    h += '<p class="fine">' + d.read + ' satır okundu' + (d.total > d.read ? ', ' + (d.total - d.read) + ' satır tanınmadı' : '') + (robots ? ', ' + robots + ' robots.txt isteği' : '') + '. Bot kimliği taklit edilebilir; kesin doğrulama için IP\'yi şirketin yayımladığı listeyle karşılaştırın. Google-Extended ve Applebot-Extended ayrı bot değildir, kayıtta görünmez. Uygulamalar kaynak adresini çoğu zaman göndermediği için gelen ziyaretçi sayısı alt sınırdır.</p><button class="btn btn--sun btn--sm" type="button" id="bc">CSV indir</button>';
    box.innerHTML = h;
    K.$$('.say-n', box).forEach(function (n) { K.count(n, 800); });
    $('#bc').addEventListener('click', function () { K.csv('bot-kaydi.csv', [['Bot', 'Sahibi', 'Tür', 'Sayfa', 'Kod', 'Tarih', 'IP']].concat(d.hit.slice(0, 50000).map(function (r) { return [r.b[0], r.b[1], r.b[2], path(r.yol), r.kod, new Date(r.t).toISOString().slice(0, 16).replace('T', ' '), r.ip]; }))); });
  }
  function sample() {
    var out = [], add = function (g, ip, yol, kod, ref, ua) { out.push(ip + ' - - [' + g + '/Nov/2026:10:1' + out.length % 10 + ':05 +0300] "GET ' + yol + ' HTTP/1.1" ' + kod + ' 5120 "' + ref + '" "' + ua + '"'); };
    var U = { o: 'Mozilla/5.0 (compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot)', u: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ChatGPT-User/1.0; +https://openai.com/bot)', g: 'Mozilla/5.0 (compatible; GPTBot/1.3; +https://openai.com/gptbot)', p: 'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', c: 'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)', b: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', i: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/18.0 Safari/604.1' };
    for (var d = 18; d < 29; d++) { add(d, '192.0.2.10', '/robots.txt', 200, '-', U.o); add(d, '192.0.2.10', d % 2 ? '/' : '/fiyatlar', 200, '-', U.o); add(d, '192.0.2.30', '/hizmetler', d % 3 ? 200 : 403, '-', U.p); add(d, '198.51.100.4', '/', 200, '-', U.b); if (d % 2) add(d, '192.0.2.20', '/fiyatlar', 200, '-', U.u); if (d % 4 === 0) add(d, '203.0.113.7', '/fiyatlar?utm_source=chatgpt.com', 200, '-', U.i); }
    add(27, '192.0.2.40', '/eski-sayfa', 404, '-', U.g); add(27, '192.0.2.50', '/blog/', 200, '-', U.c); add(28, '203.0.113.9', '/', 200, 'https://www.perplexity.ai/', U.i); add(28, '203.0.113.10', '/', 200, 'https://www.google.com/', U.i);
    return out.join('\n');
  }
  var t = $('#bk');
  $('#bf').addEventListener('submit', function (e) { e.preventDefault(); show(t.value); });
  $('#bo').addEventListener('click', function () { t.value = sample(); show(t.value); });
  $('#bd').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    K.kayitOku(f).then(function (x) { t.value = x.slice(0, 4000) + (x.length > 4000 ? '\n… (dosyanın tamamı incelendi)' : ''); show(x); }).catch(function (e) { $('#be').textContent = e.message; $('#be').hidden = false; });
  });
})();
