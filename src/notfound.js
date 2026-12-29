// 404ページ：URLに含まれる型番・部品番号らしい文字から、近いページを案内する（AIアシスタントなどが作った、存在しないURLから来た人のため）
(function () {
  var out = document.querySelector('[data-notfound]');
  var sent = false, after = null;
  function done() { sent = true; if (after) after(); }
  if (typeof gtag === 'function') { gtag('event', 'page_not_found', { page: location.pathname, event_callback: done }); setTimeout(done, 1000); } else sent = true;
  // サイトのURLはすべて小文字。大文字が混ざっているだけで正しいページがあるときは、そこへ移す（計測を送り終えるまで、最長1秒待つ）
  var low = location.pathname.toLowerCase();
  if (low !== location.pathname && window.fetch) {
    fetch(location.origin + low, { method: 'HEAD' }).then(function (r) {
      if (!r.ok) return guide();
      after = function () { after = null; location.replace(location.origin + low + location.search + location.hash); };
      if (sent) after();
    }).catch(guide);
  } else guide();
  function guide() {
    if (!out || !window.Kaedoki) return;
    var path = location.pathname;
    try { path = decodeURIComponent(path); } catch (e) {}
    var segs = path.replace(/\/index\.html?$|\.html?$/i, '').split('/').filter(Boolean).reverse()
      .filter(function (s) { return /\d/.test(s) && s.length >= 3 && s.length <= 30; });
    if (!segs.length) return;
    Kaedoki.load().then(function (list) {
      for (var i = 0; i < segs.length; i++) {
        var xs = Kaedoki.near(segs[i], list);
        if (xs.length) { Kaedoki.listInto(out, 'お探しのページは、こちらではありませんか。', xs); return; }
      }
      Kaedoki.fallback(out, segs[0].toUpperCase());
    }).catch(function () {});
  }
})();
