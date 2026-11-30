// Ana sayfadaki üç anlatım animasyonu. HTML'deki durağan hâl son karedir (JS kapalıyken ve "hareketi azalt"ta o görünür);
// görünüme girince bir kez baştan oynar, düğmeyle yinelenir. Bütün içerik temsilîdir.
(function () {
  'use strict';
  var $ = K.$, $$ = K.$$;

  /** Adımları sırayla oynatır: [[bekleme ms, işlev], …]. Yeni oynatma eskisini durdurur. */
  function player(root, reset, steps, end) {
    var timer, btn = $('.an-again', root);
    function finish() { clearTimeout(timer); timer = 0; root.classList.remove('is-playing'); end(); }
    function start() {
      clearTimeout(timer); reset(); root.classList.add('is-playing');
      var list = steps(), i = 0;
      (function go() { if (i >= list.length) return finish(); timer = setTimeout(function () { list[i++][1](); go(); }, list[i][0]); })();
    }
    btn.addEventListener('click', function () { if (K.calm) return finish(); start(); });
    if (K.calm) btn.hidden = true; else K.seen(root, start, 0.35);
    addEventListener('beforeprint', finish);
    return { start: start, stop: finish };
  }

  // ---- 1. Bot sitenizi okuyor ----
  (function () {
    var r = $('#anOku'); if (!r) return;
    var page = $('.an-page', r), bot = $('.an-bot', r), blocks = $$('[data-oku]', r), facts = $$('.an-facts li', r), sum = $('.an-sum', r);
    function at(el) { var p = page.getBoundingClientRect(), b = el.getBoundingClientRect(); bot.style.transform = 'translate(' + Math.max(0, Math.min(p.width - bot.offsetWidth - 8, b.left - p.left + b.width - bot.offsetWidth * 0.55)) + 'px,' + (b.top - p.top + b.height / 2 - bot.offsetHeight / 2) + 'px)'; }
    function end() { blocks.forEach(function (b) { b.classList.add('is-seen'); }); facts.forEach(function (f) { f.classList.add('is-in'); }); sum.classList.add('is-in'); bot.classList.remove('is-on'); }
    player(r, function () { blocks.forEach(function (b) { b.classList.remove('is-seen', 'is-now'); }); facts.forEach(function (f) { f.classList.remove('is-in'); }); sum.classList.remove('is-in'); bot.classList.add('is-on'); at(blocks[0]); },
      function () {
        var out = [];
        blocks.forEach(function (b, i) {
          out.push([i ? 420 : 700, function () { blocks.forEach(function (x) { x.classList.remove('is-now'); }); b.classList.add('is-now'); at(b); }]);
          out.push([520, function () { b.classList.add('is-seen'); var f = facts[+b.getAttribute('data-oku')]; if (f) f.classList.add('is-in'); }]);
        });
        out.push([500, function () { blocks.forEach(function (x) { x.classList.remove('is-now'); }); sum.classList.add('is-in'); }], [900, function () {}]);
        return out;
      }, end);
  })();

  // ---- 2. Önce ve sonra ----
  (function () {
    var r = $('#anFark'); if (!r) return;
    var rng = $('input', r), st = $('.fark', r), puan = $('.fark__n', r), kad = $('.fark__k', r), li = $$('.fark__l li', r), base = +r.getAttribute('data-puan'), raf, auto = !K.calm;
    function draw() {
      var v = +rng.value, n = base;
      st.style.setProperty('--x', v + '%');
      li.forEach(function (l, i) { var on = v >= (i + 1) * 100 / (li.length + 0.5); l.classList.toggle('is-in', on); if (on) n += +l.getAttribute('data-p'); });
      puan.textContent = n; kad.textContent = n >= 80 ? 'Hazır' : n >= 60 ? 'Açık' : n >= 40 ? 'Aralık' : 'Kapalı';
      rng.setAttribute('aria-valuetext', n + ' puan');
    }
    function stop() { auto = false; cancelAnimationFrame(raf); }
    function sweep() {
      var t0 = performance.now(), path = [[0, 0], [2600, 100], [3500, 100], [4700, 58]];
      auto = true; cancelAnimationFrame(raf);
      (function go(t) {
        if (!auto) return;
        var d = t - t0, k = 1; while (k < path.length - 1 && d > path[k][0]) k++;
        var a = path[k - 1], b = path[k], p = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0])));
        p = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        rng.value = a[1] + (b[1] - a[1]) * p; draw();
        if (d < path[path.length - 1][0]) raf = requestAnimationFrame(go);
      })(t0);
    }
    ['pointerdown', 'keydown'].forEach(function (e) { rng.addEventListener(e, stop); });
    rng.addEventListener('input', function () { stop(); draw(); });
    var b = $('.an-again', r); b.addEventListener('click', sweep);
    if (K.calm) b.hidden = true; else K.seen(st, sweep, 0.4);
    draw();
  })();

  // ---- 3. Yanıt nasıl oluşur ----
  (function () {
    var r = $('#anYanit'); if (!r) return;
    var q = $('.yn-q span', r), src = $$('.yn-src li', r), parts = $$('.yn-a [data-k]', r), gap = $('.yn-gap', r), tabs = $$('.yn-tabs button', r), note = $('.yn-note', r), Q = q.textContent, mode = 1;
    var NOTE = ['Dört kaynakta adınız yok; motor sizi bilmediği için yanıtta da yoksunuz.', 'Sayfanız soruya açık yanıt verdiği için kaynaklar arasına girebilir. Bu bir olasılıktır, söz değildir.'];
    function skin() { r.classList.toggle('is-after', !!mode); tabs.forEach(function (t, i) { t.setAttribute('aria-pressed', i === mode); }); }
    function fill(t) { gap.textContent = t; gap.classList.toggle('is-full', !!t); }
    function end() { q.textContent = Q; src.concat(parts).forEach(function (x) { x.classList.add('is-in'); }); fill(mode ? 'orneknakliyat.com' : ''); note.textContent = NOTE[mode]; note.classList.add('is-in'); }
    var pl = player(r, function () { skin(); q.textContent = ''; src.concat(parts).forEach(function (x) { x.classList.remove('is-in'); }); fill(''); note.classList.remove('is-in'); },
      function () {
        var out = [], i;
        for (i = 1; i <= Q.length; i += 2) (function (n) { out.push([n === 1 ? 400 : 45, function () { q.textContent = Q.slice(0, n + 1); }]); })(i);
        src.forEach(function (s) { if (s.hasAttribute('data-biz') && !mode) return; out.push([240, function () { s.classList.add('is-in'); }]); });
        parts.forEach(function (p) { out.push([560, function () { p.classList.add('is-in'); }]); });
        if (mode) 'orneknakliyat.com'.split('').forEach(function (c, n, all) { out.push([n ? 50 : 500, function () { fill(all.slice(0, n + 1).join('')); }]); });
        out.push([600, function () { note.textContent = NOTE[mode]; note.classList.add('is-in'); }]);
        return out;
      }, end);
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { mode = i; skin(); if (K.calm) end(); else pl.start(); }); });
    mode = 0; if (K.calm) { skin(); end(); } else skin();
  })();
})();
