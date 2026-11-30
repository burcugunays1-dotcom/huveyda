// Karşılaştırma: 2-3 site aynı kontrollerle ölçülür, fark kontrol kontrol gösterilir.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc, form = $('#kars'), out = $('#ksonuc'), err = $('#khata'), st = $('#kdurum');
  var q = new URLSearchParams(location.search), M = { tam: ['✓', 'tam'], 'kısmi': ['◐', 'kismi'], eksik: ['✕', 'eksik'] };
  ['a', 'b', 'c'].forEach(function (k) { if (q.get(k)) form[k].value = q.get(k).slice(0, 120); });
  function table(rs) {
    var me = rs[0], best = Math.max.apply(null, rs.map(function (r) { return r.total; }));
    var h = '<div class="vs">' + rs.map(function (r, i) { return '<article class="vs__c' + (r.total === best ? ' is-best' : '') + '"><p class="vs__s">' + esc(r.site) + (i === 0 ? ' <small>siz</small>' : '') + '</p><b class="say-n">' + r.total + '</b><span>' + esc(r.tier) + '</span><a href="/analiz?r=' + encodeURIComponent(r.id) + '">Raporu aç</a></article>'; }).join('') + '</div>';
    h += '<h2 class="r-h">Motorlar</h2>' + me.engines.map(function (e, i) { return '<div class="vsrow"><h3>' + esc(e.name) + '</h3>' + rs.map(function (r, k) { var p = r.engines[i].pct; return '<div class="vsbar' + (k === 0 ? ' is-me' : '') + '"><span>' + esc(r.site) + '</span><div class="bar"><i style="width:' + p + '%"></i></div><b>%' + p + '</b></div>'; }).join('') + '</div>'; }).join('');
    var lose = me.checks.filter(function (c) { return rs.slice(1).some(function (r) { var o = r.checks.find(function (x) { return x.id === c.id; }); return o && o.got > c.got; }); }).sort(function (a, b) { return (b.weight - b.got) - (a.weight - a.got); });
    h += '<h2 class="r-h">Rakibin önde olduğu kontroller</h2>' + (lose.length ? '<ol class="prio">' + lose.map(function (c) { return '<li><b>' + esc(c.name) + '</b><em>+' + String(c.weight - c.got).replace('.', ',') + ' puan</em><p>' + esc(c.fix || c.target) + '</p></li>'; }).join('') + '</ol>' : '<p class="sub">Yok. Ölçülen kontrollerin hiçbirinde geride değilsiniz.</p>');
    h += '<h2 class="r-h">Kontrol kontrol</h2><div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">Kontrol</th>' + rs.map(function (r) { return '<th scope="col">' + esc(r.site) + '</th>'; }).join('') + '</tr></thead><tbody>' + me.checks.map(function (c) { return '<tr><th scope="row">' + esc(c.name) + '</th>' + rs.map(function (r) { var o = r.checks.find(function (x) { return x.id === c.id; }), m = o && M[o.status]; return '<td>' + (m ? '<b class="s-' + m[1] + '">' + m[0] + '</b> ' + esc(o.status) : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><p class="fine">Karşılaştırma teknik ve içerik hazırlığını gösterir; hangi sitenin yanıtlarda daha çok anıldığını göstermez.</p>';
    out.innerHTML = h; out.hidden = false;
    $$('.vs .say-n').forEach(function (n) { K.count(n, 1200); }); $$('.vsrow').forEach(function (r) { K.seen(r, K.play, 0.4); });
    out.scrollIntoView({ behavior: 'smooth' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true; out.hidden = true;
    var raw = ['a', 'b', 'c'].map(function (k) { return form[k].value.trim(); }), s = raw.map(K.host).filter(Boolean);
    if (raw.some(function (x) { return x && !K.host(x); }) || s.length < 2 || new Set(s).size !== s.length) { err.textContent = 'Kendi siteniz ve en az bir farklı rakip için geçerli alan adı yazın.'; err.hidden = false; return; }
    var b = $('.btn', form), rs = []; b.disabled = true;
    s.reduce(function (p, x, i) { return p.then(function () { st.textContent = x + ' ölçülüyor (' + (i + 1) + '/' + s.length + ')'; return K.load('/api/analiz?site=' + encodeURIComponent(x)).then(function (r) { rs.push(r); }, function (ex) { throw new Error(x + ': ' + ex.message); }); }); }, Promise.resolve())
      .then(function () { st.textContent = ''; history.replaceState(null, '', '/karsilastir?' + ['a', 'b', 'c'].slice(0, s.length).map(function (k, i) { return k + '=' + encodeURIComponent(s[i]); }).join('&')); table(rs); })
      .catch(function (ex) { st.textContent = ''; err.textContent = ex.message; err.hidden = false; }).then(function () { b.disabled = false; });
  });
})();
