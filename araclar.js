// Ücretsiz araçlar: tarayıcıda çalışır, hiçbir şey sunucuya gönderilmez.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc;
  // sekmeler
  var tabs = $$('.atabs [role=tab]');
  function tab(i, f) { tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = k !== i; }); if (f) tabs[i].focus(); }
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { tab(i); }); t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) tab((i + d + tabs.length) % tabs.length, true); }); });

  // robots.txt (RFC 9309: en özgül grup; aynı uzunlukta allow kazanır)
  var BOTS = [['OAI-SearchBot', 'ChatGPT arama'], ['ChatGPT-User', 'ChatGPT, kullanıcı isteği'], ['GPTBot', 'OpenAI eğitim'], ['Claude-SearchBot', 'Claude arama'], ['Claude-User', 'Claude, kullanıcı isteği'], ['ClaudeBot', 'Anthropic eğitim'], ['PerplexityBot', 'Perplexity'], ['Googlebot', 'Google, AI Overviews'], ['Google-Extended', 'Gemini, eğitim'], ['Bingbot', 'Bing, Copilot'], ['CCBot', 'Common Crawl arşivi'], ['Applebot-Extended', 'Apple eğitim'], ['meta-externalagent', 'Meta eğitim']];
  function groups(txt) {
    var g = [], cur = null, prev = false;
    txt.split(/\r?\n/).forEach(function (l) {
      var m = l.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) return;
      var k = m[1].toLowerCase(), v = m[2];
      if (k === 'user-agent') { if (!cur || !prev) g.push(cur = { a: [], r: [] }); cur.a.push(v.toLowerCase()); prev = true; return; }
      if (k === 'allow' || k === 'disallow') { prev = false; if (cur && v) cur.r.push([k === 'allow', v]); }
    });
    return g;
  }
  function allowed(g, bot, path) {
    var own = g.filter(function (x) { return x.a.indexOf(bot.toLowerCase()) >= 0; }), use = own.length ? own : g.filter(function (x) { return x.a.indexOf('*') >= 0; }), best = [-1, true, ''];
    use.forEach(function (x) { x.r.forEach(function (r) { var re = new RegExp('^' + r[1].replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*').replace(/\$(?!$)/g, '\\$')); if (re.test(path) && (r[1].length > best[0] || (r[1].length === best[0] && r[0]))) best = [r[1].length, r[0], r[1]]; }); });
    return { ok: best[1], rule: best[2], own: own.length > 0 };
  }
  var rt = $('#rtxt'), rp = $('#rpath');
  function robots() {
    var g = groups(rt.value), p = rp.value.trim() || '/'; if (p[0] !== '/') p = '/' + p;
    $('#rout').innerHTML = '<table class="cmp"><thead><tr><th scope="col">Bot</th><th scope="col">Karar</th><th scope="col">Uygulanan kural</th></tr></thead><tbody>' + BOTS.map(function (b) { var r = allowed(g, b[0], p); return '<tr><th scope="row">' + b[0] + '<small>' + b[1] + '</small></th><td class="' + (r.ok ? 'c-ok' : 'c-no') + '">' + (r.ok ? 'İzinli' : 'Engelli') + '</td><td>' + (r.rule ? esc(r.rule) + (r.own ? '' : ' (* grubu)') : 'kural yok') + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  rt.addEventListener('input', robots); rp.addEventListener('input', robots); robots();

  // llms.txt
  var lf = $('#lform');
  function llms() {
    var v = function (k) { return lf[k].value.trim(); };
    var links = v('sayfalar').split('\n').map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return p[0] && p[1] ? '- [' + p[0] + '](' + p[1] + ')' + (p[2] ? ': ' + p[2] : '') : ''; }).filter(Boolean);
    $('#lout').textContent = '# ' + (v('ad') || 'İşletme adı') + '\n\n> ' + (v('ozet') || 'Tek cümlelik özet') + '\n\n' + (v('bilgi') ? v('bilgi') + '\n\n' : '') + '## Sayfalar\n\n' + (links.join('\n') || '- [Ana sayfa](https://siteniz.com.tr/)') + '\n';
  }
  lf.addEventListener('input', llms); llms();

  // şema
  var sf = $('#sform');
  function schema() {
    var v = function (k) { return sf[k].value.trim(); }, put = function (o, k, x) { if (x) o[k] = x; return o; }, url = v('url').replace(/\/$/, ''), id = (url || 'https://siteniz.com.tr') + '/#isletme';
    var b = { '@type': v('tip'), '@id': id, name: v('ad') || 'İşletme adı' };
    put(b, 'url', url && url + '/'); put(b, 'telephone', v('tel')); put(b, 'openingHours', v('saat'));
    if (v('adres') || v('sehir')) { b.address = put(put({ '@type': 'PostalAddress' }, 'streetAddress', v('adres')), 'addressLocality', v('sehir')); b.address.addressCountry = 'TR'; }
    var same = v('profil').split(/\s+/).filter(function (x) { return /^https?:\/\//.test(x); }); if (same.length) b.sameAs = same;
    var g = [b];
    v('hizmet').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (h) { g.push(put({ '@type': 'Service', name: h, provider: { '@id': id } }, 'areaServed', v('sehir'))); });
    var qs = v('sss').split('\n').map(function (l) { var p = l.split('|'); return p[0] && p[1] ? { '@type': 'Question', name: p[0].trim(), acceptedAnswer: { '@type': 'Answer', text: p.slice(1).join('|').trim() } } : null; }).filter(Boolean);
    if (qs.length) g.push({ '@type': 'FAQPage', mainEntity: qs });
    $('#sout').textContent = '<script type="application/ld+json">\n' + JSON.stringify({ '@context': 'https://schema.org', '@graph': g }, null, 2).replace(/</g, '\\u003c') + '\n</' + 'script>';
  }
  sf.addEventListener('input', schema); schema();

  $$('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { K.copy($('#' + b.getAttribute('data-copy')).textContent, b); }); });
  $$('[data-save]').forEach(function (b) { b.addEventListener('click', function () { K.download(b.getAttribute('data-name'), $('#' + b.getAttribute('data-save')).textContent); }); });
  [lf, sf].forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });
})();
