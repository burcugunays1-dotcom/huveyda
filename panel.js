// Yönetim paneli. Şifre yalnız bu sekmede (sessionStorage) tutulur.
(function () {
  'use strict';
  var $ = K.$, esc = K.esc, login = $('#giris'), box = $('#icerikP'), err = $('#perr'), pw = '';
  try { pw = sessionStorage.getItem('k_panel') || ''; } catch (e) { /* kapalı */ }
  function api(body) { return K.load('/api/panel', { method: body ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + pw }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }); }
  function show(e) { err.textContent = e.message; err.hidden = false; }
  function draw() {
    return api().then(function (d) {
      login.hidden = true; box.hidden = false; err.hidden = true;
      try { sessionStorage.setItem('k_panel', pw); } catch (e) { /* kapalı */ }
      $('#pbil').textContent = d.bildirim ? 'Telegram bildirimi açık.' : 'Telegram bildirimi kapalı; yeni talepleri buradan kontrol edin.';
      $('#talepler').innerHTML = d.talepler.length ? d.talepler.map(function (t) { return '<li><h4>' + esc(t.ad) + ' <small>' + K.day(t.tarih) + '</small></h4><p>' + esc(t.iletisim) + (t.site ? ', ' + esc(t.site) : '') + (t.paket ? ', ' + esc(t.paket) : '') + '</p>' + (t.mesaj ? '<p>' + esc(t.mesaj) + '</p>' : '') + '<label>Durum <select data-durum="' + esc(t.key) + '">' + ['yeni', 'arandı', 'anlaşıldı', 'kapandı'].map(function (x) { return '<option' + (x === (t.durum || 'yeni') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label> <button class="btn btn--line btn--sm" data-tsil="' + esc(t.key) + '">Sil</button></li>'; }).join('') : '<li><p>Henüz talep yok.</p></li>';
      $('#musteriler').innerHTML = d.musteriler.length ? d.musteriler.map(function (m) { var u = location.origin + '/takip?k=' + m.token; return '<li><h4>' + esc(m.ad) + ' <small>' + esc(m.site) + '</small></h4><p>' + (m.son ? m.son.total + ' puan, ' + K.day(m.son.tarih) : 'henüz ölçülmedi') + ', ' + m.sorular.length + ' soru' + (m.anilma ? ', anılma ' + K.day(m.anilma) : '') + '</p><a class="btn btn--line btn--sm" href="' + u + '" target="_blank" rel="noopener">Takip sayfası</a> <button class="btn btn--line btn--sm" data-link="' + u + '">Bağlantıyı kopyala</button> <button class="btn btn--line btn--sm" data-olc="' + m.token + '">Şimdi ölç</button> <button class="btn btn--line btn--sm" data-msil="' + m.token + '">Sil</button></li>'; }).join('') : '<li><p>Henüz müşteri yok.</p></li>';
    });
  }
  login.addEventListener('submit', function (e) { e.preventDefault(); pw = login.sifre.value; draw().catch(show); });
  $('#mform').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    api({ is: 'musteri-ekle', ad: f.ad.value, site: f.site.value, sehir: f.sehir.value, adlar: f.adlar.value.split(','), adas: f.adas.value.split(','), tekil: f.tekil.checked, sorular: f.sorular.value.split('\n') }).then(function () { f.reset(); return draw(); }).catch(show);
  });
  $('#iform').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, o = $('#izg'), b = $('.btn', f); b.disabled = true; o.textContent = 'Noktalar ölçülüyor…';
    api({ is: 'izgara', site: f.site.value, q: f.q.value, ad: f.ad.value, sehir: f.sehir.value, boyut: +f.boyut.value, km: +f.km.value }).then(function (d) {
      o.innerHTML = '<div class="izg" style="--n:' + d.boyut + '">' + d.noktalar.map(function (p) { var s = p.sira; return '<span class="' + (s === null ? 'i0' : s <= 3 ? 'i3' : s <= 10 ? 'i2' : 'i1') + '" title="' + p.km + ' km">' + (s === null ? '20+' : s) + '</span>'; }).join('') + '</div><p>Görünürlük payı <b>%' + d.pay + '</b>, ilk 3 payı <b>%' + d.ilk3 + '</b>, etki yarıçapı <b>' + d.etkiKm + ' km</b>' + (d.ortanca ? ', ortanca sıra <b>' + d.ortanca + '</b>' : '') + '</p><p class="fine">Kaynak: Google Haritalar. API sonucu uygulamadakiyle birebir aynı olmayabilir; açık olduğunuz saatte ölçün.</p>';
    }, function (x) { o.textContent = x.message; }).then(function () { b.disabled = false; });
  });
  box.addEventListener('change', function (e) { var k = e.target.getAttribute('data-durum'); if (k) api({ is: 'talep-durum', key: k, durum: e.target.value }).catch(show); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (n) { return b.getAttribute('data-' + n); };
    if (g('link')) return K.copy(g('link'), b);
    if (g('tsil') && confirm('Bu talep kalıcı olarak silinsin mi?')) api({ is: 'talep-sil', key: g('tsil') }).then(draw).catch(show);
    if (g('msil') && confirm('Müşteri ve bütün ölçümleri kalıcı olarak silinsin mi?')) api({ is: 'musteri-sil', token: g('msil') }).then(draw).catch(show);
    if (g('olc')) { b.disabled = true; b.textContent = 'Ölçülüyor…'; api({ is: 'musteri-olc', token: g('olc') }).then(draw).catch(function (x) { show(x); b.disabled = false; b.textContent = 'Şimdi ölç'; }); }
  });
  if (pw) draw().catch(function () { try { sessionStorage.removeItem('k_panel'); } catch (e) { /* kapalı */ } });
})();
