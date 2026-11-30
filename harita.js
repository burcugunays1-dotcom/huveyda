// Harita SEO: siteden (ve anahtar varsa Google'dan) ölçülenler + sahibin yanıtları → hazırlık puanı, kural riski, yapılacaklar.
// Formül src/seo/geo/harita.ts haritaScore ile aynıdır; tanımlar harita-veri.js'ten gelir.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc, H = window.HARITA, form = $('#hform'), err = $('#hhata'), out = $('#hsonuc'), st = $('#hdurum');
  var auto = {}, meta = null, ans = {}, risk = {}, key = '';
  var W = function (k) { return H.duzey[k.duzey].puan; }, DR = { tam: 1, 'kısmi': 0.5, eksik: 0 }, MK = { tam: ['✓', 'tam'], 'kısmi': ['◐', 'kismi'], eksik: ['✕', 'eksik'] };
  function load(h) { try { var d = JSON.parse(localStorage.getItem('k_harita_' + h)) || {}; ans = d.a || {}; risk = d.r || {}; } catch (e) { ans = {}; risk = {}; } }
  function save() { try { localStorage.setItem('k_harita_' + key, JSON.stringify({ a: ans, r: risk })); } catch (e) { /* kapalı */ } }
  function val(k) { return auto[k.id] ? auto[k.id].durum : ans[k.id]; }
  function score() {
    var got = 0, max = 0, all = 0, ar = {};
    Object.keys(H.alan).forEach(function (a) { ar[a] = { got: 0, max: 0, all: 0 }; });
    H.kontrol.forEach(function (k) { var w = W(k), v = val(k); all += w; ar[k.alan].all += w; if (!v) return; max += w; got += w * DR[v]; ar[k.alan].max += w; ar[k.alan].got += w * DR[v]; });
    var p = max ? Math.round(got / max * 100) : 0, kap = Math.round(max / all * 100), agir = H.risk.some(function (r) { return r.agir && risk[r.id] === 'evet'; }), t = H.kademe.filter(function (x) { return p >= x.min; }).pop();
    return { puan: p, kapsam: kap, agir: agir, kademe: agir ? 'Kural riski' : kap < 60 ? 'Yetersiz veri' : t.ad, alan: ar, max: max };
  }
  function src(k) { return k.kaynak.map(function (s) { return '<a href="' + H.kaynak[s][1] + '" target="_blank" rel="noopener">' + esc(H.kaynak[s][0].split(':')[0]) + '</a>'; }).join(', ') || 'bizim değerlendirmemiz'; }
  function row(k) {
    var a = auto[k.id], v = val(k), m = v && MK[v];
    return '<li class="hk" data-id="' + k.id + '"><div class="hk__t"><b class="s-' + (m ? m[1] : 'yok') + '" aria-hidden="true">' + (m ? m[0] : '?') + '</b><h4>' + esc(k.ad) + '</h4><em>' + W(k) + ' puan</em></div>' +
      (a ? '<p>' + esc(a.bulunan) + ' <span class="hk__n">' + (a.nereden === 'Google' ? 'Google Haritalar' : 'siteden ölçüldü') + '</span></p>' : k.soru ? '<fieldset><legend>' + esc(k.soru) + '</legend>' + [['tam', 'Evet'], ['kısmi', 'Kısmen'], ['eksik', 'Hayır']].map(function (o) { return '<label><input type="radio" name="' + k.id + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('') + '</fieldset>' : '<p class="fine">Site adresi girilince ölçülür.</p>') +
      '<details><summary>Neden ve nasıl</summary><p>' + esc(k.neden) + '</p><p><b>Yapın:</b> ' + esc(k.nasil) + '</p><p class="lvl">' + esc(H.duzey[k.duzey].ad) + ' · ' + src(k) + '</p></details></li>';
  }
  function summary() {
    var s = score(), todo = H.kontrol.filter(function (k) { var v = val(k); return v && v !== 'tam'; }).map(function (k) { return { k: k, g: W(k) * (1 - DR[val(k)]) / Math.max(1, s.max) * 100 }; }), ord = { 'bugün': 0, 'bu hafta': 1, 'bu ay': 2, 'sürekli': 3 };
    todo.sort(function (a, b) { return b.g - a.g; });
    var soru = H.kontrol.filter(function (k) { return k.soru && !val(k); }).length;
    $('#hozet').innerHTML = '<div class="r-head"><div class="ring" style="--p:' + s.puan / 100 + '"><b>' + s.puan + '</b><small aria-hidden="true"></small></div><div><div class="r-site">' + esc(key || 'site girilmedi') + '</div><h2 class="r-tier' + (s.agir ? ' s-eksik' : '') + '">' + esc(s.kademe) + '</h2><p>Kapsam %' + s.kapsam + '. ' + (s.kapsam < 60 ? 'Kademe için aşağıdaki ' + soru + ' soruyu yanıtlayın.' : soru ? soru + ' soru yanıtsız; puana girmiyor.' : 'Bütün maddeler ölçüldü.') + '</p></div></div>' +
      (s.agir ? '<p class="hrisk"><b>Önce kural riskini giderin.</b> Aşağıda işaretlediğiniz durum profilin askıya alınmasına yol açabilir; puan bunu telafi etmez.</p>' : '') +
      '<div class="r-grid r-grid3">' + Object.keys(H.alan).map(function (a) { var x = s.alan[a]; return '<div class="r-box"><span>' + esc(H.alan[a].ad) + '</span><b>' + (x.max ? '%' + Math.round(x.got / x.max * 100) : '—') + '</b><div class="bar"><i style="width:' + (x.max ? x.got / x.max * 100 : 0) + '%"></i></div><small>' + esc(H.alan[a].soru) + ' Ölçülen ' + x.max + '/' + x.all + ' puan.</small></div>'; }).join('') + '</div>' +
      (meta && meta.rakip ? '<p class="fine">Google\'a göre "' + esc(meta.rakip.q) + '" aramasında ilk ' + meta.rakip.n + ' rakibin ortancası ' + meta.rakip.yorum + ' yorum, ' + String(meta.rakip.puan).replace('.', ',') + ' puan. Kaynak: Google Haritalar.</p>' : '') +
      (todo.length ? '<h3 class="r-h">Yapılacaklar</h3>' + Object.keys(ord).map(function (z) { var xs = todo.filter(function (t) { return t.k.sure === z; }); return xs.length ? '<h4 class="r-a">' + z.charAt(0).toLocaleUpperCase('tr') + z.slice(1) + '</h4><ol class="prio">' + xs.map(function (t) { return '<li><b>' + esc(t.k.ad) + '</b><em>+' + (Math.round(t.g * 10) / 10 + '').replace('.', ',') + ' puan</em><p>' + esc(t.k.nasil) + '</p></li>'; }).join('') + '</ol>' : ''; }).join('') : '') +
      '<p class="fine">Bu puan hazırlığı gösterir, harita sırasını tahmin etmez. Arayanın size uzaklığı sırayı en çok belirleyen etkenlerden biridir ve değiştirilemez.</p>';
  }
  function draw() {
    $('#hliste').innerHTML = Object.keys(H.alan).map(function (a) { return '<h3 class="r-h">' + esc(H.alan[a].ad) + '</h3><ul class="hks">' + H.kontrol.filter(function (k) { return k.alan === a; }).map(row).join('') + '</ul>'; }).join('') +
      '<h3 class="r-h">Kural riskleri</h3><p class="sub">Puana girmez; biri bile profilin kapanmasına yol açabilir.</p><ul class="hks">' + H.risk.map(function (r) { return '<li class="hk"><fieldset><legend>' + esc(r.soru) + '</legend>' + [['hayir', 'Hayır'], ['evet', 'Evet'], ['bilmiyorum', 'Bilmiyorum']].map(function (o) { return '<label><input type="radio" name="' + r.id + '" value="' + o[0] + '"' + (risk[r.id] === o[0] ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('') + '</fieldset><p class="fine">' + esc(r.neden) + ' <a href="' + H.kaynak[r.kaynak][1] + '" target="_blank" rel="noopener">Google kuralı</a></p></li>'; }).join('') + '</ul>';
    summary(); out.hidden = false;
  }
  out.addEventListener('change', function (e) {
    var n = e.target.name; if (!n) return;
    if (n.charAt(0) === 'R') risk[n] = e.target.value; else { ans[n] = e.target.value; var m = MK[e.target.value], b = $('.hk__t > b', e.target.closest('.hk')); b.textContent = m[0]; b.className = 's-' + m[1]; }
    save(); summary();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true;
    var s = K.host(form.site.value);
    if (!s) { err.textContent = 'Geçerli bir alan adı yazın: ornek.com.tr'; err.hidden = false; return; }
    var b = $('.btn', form); b.disabled = true; st.textContent = s + ' okunuyor';
    K.load('/api/harita?site=' + encodeURIComponent(s) + '&q=' + encodeURIComponent(form.q.value.trim())).then(function (d) {
      key = d.site; auto = d.otomatik; meta = d; load(key); st.textContent = d.google === 'kapalı' ? 'Google verisi kapalı; profil maddeleri sorularla ölçülür.' : d.google === 'bulunamadı' ? 'Google\'da bu siteye bağlı kayıt bulunamadı; profil maddeleri sorularla ölçülür.' : ''; draw(); out.scrollIntoView({ behavior: 'instant' }); $$('#hozet .r-grid').forEach(K.play); K.count($('#hozet .ring b'), 1100);
    }, function (x) { st.textContent = ''; err.textContent = x.message; err.hidden = false; }).then(function () { b.disabled = false; });
  });
  $('#hsitesiz').addEventListener('click', function () { key = ''; auto = {}; meta = null; load(''); draw(); out.scrollIntoView({ behavior: 'instant' }); });
  $('#hpdf').addEventListener('click', function () { print(); });
  var q = new URLSearchParams(location.search); if (q.get('site')) { form.site.value = q.get('site').slice(0, 120); form.q.value = (q.get('q') || '').slice(0, 80); }
})();
