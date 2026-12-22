// 404ページ：URLに含まれる型番・部品番号らしい文字から、近いページを案内する（AIアシスタントなどが作った、存在しないURLから来た人のため）
(function () {
  var out = document.querySelector('[data-notfound]');
  if (typeof gtag === 'function') gtag('event', 'page_not_found', { page: location.pathname });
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
})();
