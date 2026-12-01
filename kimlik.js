// Üçlü arama: web sitesi, sosyal medya hesabı, marka adı. Ana sayfadaki cümle kutusu ve /analiz sekmeleri aynı kuralları kullanır.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$, esc = K.esc;
  /** Yazılana göre tür: alan adı → site, @ ya da sosyal ağ adresi → sosyal, gerisi marka. Seçili sekme yalnız belirsizde söz sahibidir. */
  K.tur = function (v, secili) {
    var s = String(v || '').trim();
    if (/^@/.test(s) || /(^|[/.])(instagram|facebook|fb|youtube|tiktok|twitter|linkedin)\.com\//i.test(s) || /(^|\/\/|www\.)x\.com\//i.test(s)) return 'sosyal';
    if (!/\s/.test(s) && K.host(s)) return secili === 'sosyal' && !/\.[a-z]{2,}$/i.test(s) ? 'sosyal' : /\.(com|net|org|tr|info|biz|co|io|shop|site|online|xyz|ist|istanbul|app|dev|eu|de)(\W|$)/i.test(s) || secili === 'site' ? 'site' : secili;
    return secili === 'sosyal' && !/\s/.test(s) ? 'sosyal' : 'marka';
  };
  var kutu = $('#ksonuc'), pan = $('#tipler');
  if (!kutu || !pan) return;
  var formlar = { site: $('#analiz'), sosyal: $('#fsosyal'), marka: $('#fmarka') }, mesgul = false;
  function sec(t, odak) {
    $$('button', pan).forEach(function (b) { var on = b.getAttribute('data-tip') === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    Object.keys(formlar).forEach(function (k) { formlar[k].hidden = k !== t; });
    kutu.hidden = t === 'site' || !kutu.innerHTML;
    var s = $('#sonuc'); if (t !== 'site' && s) s.hidden = true;
    if (odak) $('input', formlar[t]).focus();
  }
  pan.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { kutu.innerHTML = ''; sec(b.getAttribute('data-tip'), true); } });
  pan.addEventListener('keydown', function (e) { var bs = $$('button', pan), i = bs.indexOf(document.activeElement), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && i >= 0) { var n = bs[(i + d + bs.length) % bs.length]; kutu.innerHTML = ''; sec(n.getAttribute('data-tip')); n.focus(); } });

  var IM = { tam: ['✓', 's-tam'], 'kısmi': ['◐', 's-kismi'], eksik: ['✕', 's-eksik'], 'okunamadı': ['–', 'km-o'], bilgi: ['i', 'km-o'] };
  function liste(ms) { return '<ul class="km">' + ms.map(function (m) { var i = IM[m.durum]; return '<li><b class="' + i[1] + '" aria-hidden="true">' + i[0] + '</b><div><h4>' + esc(m.ad) + '<small class="' + i[1] + '">' + esc(m.durum) + '</small></h4><p>' + esc(m.bulunan) + '</p>' + (m.yap ? '<p class="km__y">' + esc(m.yap) + '</p>' : '') + '</div></li>'; }).join('') + '</ul>'; }
  function ozet(ms) { var n = function (d) { return ms.filter(function (m) { return m.durum === d; }).length; }, o = n('okunamadı'); return '<p class="km__o"><b>' + n('tam') + '</b> tamam, <b>' + (n('eksik') + n('kısmi')) + '</b> yapılacak' + (o ? ', <b>' + o + '</b> okunamadı' : '') + '</p>'; }
  var SOR = [['ChatGPT', 'https://chatgpt.com/?q='], ['Perplexity', 'https://www.perplexity.ai/search?q='], ['Claude', 'https://claude.ai/new?q='], ['Google', 'https://www.google.com/search?q=']];
  function guvenli(u) { return /^https:\/\//i.test(u || '') ? u : '#'; }
  function ciz(r) {
    var sos = r.tur === 'sosyal', h = '<div class="kr"><div class="kr__h"><p>' + (sos ? esc(r.ag) + ' hesabı' : 'Marka adı' + (r.sehir ? ', ' + esc(r.sehir) : '')) + ' · ' + K.day(r.tarih) + '</p><h2>' + (sos ? '@' + esc(r.hesap) : esc(r.marka)) + '</h2>' + ozet(r.maddeler) + '</div>' + liste(r.maddeler);
    if (r.sorular) h += '<h3 class="r-h">Müşteriniz sizi nasıl sorar?</h3><p class="sub">Bir motorda açın, yanıtta doğru tanıtılıp tanıtılmadığınıza bakın.</p><ul class="ask">' + r.sorular.map(function (q) { return '<li><span>' + esc(q) + '</span><span>' + SOR.map(function (a) { return '<a target="_blank" rel="noopener noreferrer" href="' + a[1] + encodeURIComponent(q) + '">' + a[0] + '</a>'; }).join('') + '</span></li>'; }).join('') + '</ul>';
    h += '<div class="r-acts no-print">' + (r.site ? '<a class="btn btn--sm" href="/analiz?site=' + encodeURIComponent(r.site) + '">' + esc(r.site) + ' için tam analiz</a>' : '') + (sos ? '<a class="btn btn--line btn--sm" target="_blank" rel="noopener noreferrer nofollow" href="' + esc(guvenli(r.url)) + '">Hesabı aç</a>' : '') + '<button class="btn btn--line btn--sm" type="button" data-yazdir>PDF olarak kaydet</button></div>';
    h += '<p class="fine">Bu kontrol puan vermez; takipçi ve beğeni sayısı ölçülmez. ' + (sos ? 'Instagram, Facebook ve TikTok giriş istemeden profil göstermediği için "okunamadı" hesabın kapalı olduğu anlamına gelmez.' : 'Marka tescili sorgulanmaz. Yanıtlarda anılıp anılmadığınızı aylık takip ölçer.') + '</p></div>';
    kutu.innerHTML = h; kutu.hidden = false;
    document.title = (sos ? '@' + r.hesap : r.marka) + ' · görünürlük kontrolü';
    kutu.scrollIntoView({ behavior: 'instant' });
  }
  function getir(t, p) {
    if (mesgul) return; mesgul = true;
    var f = formlar[t], er = $('.scan__err', f), b = $('.btn', f); er.hidden = true; b.disabled = true;
    kutu.hidden = false; kutu.innerHTML = '<p class="kr__w" role="status">' + (t === 'sosyal' ? 'Hesap ve site bağlantıları okunuyor…' : 'Marka adı site, harita ve bilgi kaynaklarında aranıyor…') + '</p>';
    var q = new URLSearchParams(p); history.replaceState(null, '', '/analiz?tip=' + t + '&' + q);
    K.load('/api/' + t + '?' + q).then(ciz, function (e) { kutu.innerHTML = ''; kutu.hidden = true; er.textContent = e.message; er.hidden = false; }).finally(function () { mesgul = false; b.disabled = false; });
  }
  formlar.sosyal.addEventListener('submit', function (e) { e.preventDefault(); var f = e.target, v = f.q.value.trim(); if (v.length < 2) { $('.scan__err', f).textContent = 'Kullanıcı adını ya da profil adresini yazın.'; $('.scan__err', f).hidden = false; return; } getir('sosyal', { q: v, ag: f.ag.value, site: f.s.value.trim() }); });
  formlar.marka.addEventListener('submit', function (e) { e.preventDefault(); var f = e.target, v = f.q.value.trim(); if (v.length < 2) { $('.scan__err', f).textContent = 'Marka adını yazın.'; $('.scan__err', f).hidden = false; return; } getir('marka', { q: v, sehir: f.sehir.value.trim(), site: f.s.value.trim() }); });
  kutu.addEventListener('click', function (e) { if (e.target.closest('[data-yazdir]')) print(); });
  var p = new URLSearchParams(location.search), t = p.get('tip');
  if (t === 'sosyal' || t === 'marka') {
    var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    sec(t); var f = formlar[t]; f.q.value = (p.get('q') || '').slice(0, 120); f.s.value = (p.get('site') || '').slice(0, 120);
    if (t === 'sosyal' && p.get('ag') && $('option[value="' + p.get('ag').replace(/\W/g, '') + '"]', f)) f.ag.value = p.get('ag').replace(/\W/g, '');
    if (t === 'marka') f.sehir.value = (p.get('sehir') || '').slice(0, 40);
    if (f.q.value) f.requestSubmit();
  }
})();
