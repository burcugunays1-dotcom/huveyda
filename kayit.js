// Sunucu erişim kaydı okuyucu (combined biçimi). Tarayıcıda çalışır, hiçbir satır gönderilmez.
(function () {
  'use strict';
  var AY = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var LINE = /^(\S+) \S+ \S+ \[(\d+)\/(\w{3})\/(\d{4}):(\d\d):(\d\d):(\d\d)[^\]]*\] "\S+ (\S+)[^"]*" (\d+) \S+(?: "([^"]*)" "([^"]*)")?/;
  var IP = /^(?:\d{1,3}(?:\.\d{1,3}){3}|[0-9a-f]*:[0-9a-f:.]+)$/i;
  /** Satırı ayrıştırır; tanınmazsa null. "alanadi:443 1.2.3.4 - -" biçimindeki ilk sütun atlanır. */
  K.kayit = function (l) {
    var m = LINE.exec(l);
    if (!m || !IP.test(m[1])) m = LINE.exec(l.replace(/^\S+ /, ''));
    if (!m || !IP.test(m[1]) || !(m[3] in AY)) return null;
    return { ip: m[1], t: Date.UTC(+m[4], AY[m[3]], +m[2], +m[5], +m[6], +m[7]), yol: m[8], kod: +m[9], ref: m[10] || '', ua: m[11] || '' };
  };
  /** Dosyayı metin olarak okur (.gz açılır). */
  K.kayitOku = function (f) {
    if (f.size > 30e6) return Promise.reject(new Error('Dosya 30 MB\'tan büyük; bir günlük bölümü seçin.'));
    if (!/\.gz$/i.test(f.name)) return f.text();
    if (!window.DecompressionStream) return Promise.reject(new Error('Tarayıcınız .gz açamıyor; dosyayı açıp seçin.'));
    var r = f.stream().pipeThrough(new DecompressionStream('gzip')).getReader(), d = new TextDecoder(), out = '';
    return (function next() { return r.read().then(function (x) { if (x.done) return out + d.decode(); out += d.decode(x.value, { stream: true }); if (out.length > 200e6) { r.cancel(); throw new Error('Açılan kayıt çok büyük; daha kısa bir dönem seçin.'); } return next(); }); })();
  };
})();
