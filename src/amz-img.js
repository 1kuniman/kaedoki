// Amazonの商品画像を入れる（画面幅768px以上のときだけ。スマホ幅では画像URLの一覧も画像も読み込まない）
// 取得から20時間を過ぎた画像は出さない（枠ごと消す）。
(function () {
  var boxes = document.querySelectorAll('.amz-thumb');
  if (!boxes.length) return;
  var drop = function () { for (var i = 0; i < boxes.length; i++) boxes[i].parentNode && boxes[i].parentNode.removeChild(boxes[i]); };
  if (!window.matchMedia || !window.matchMedia('(min-width:768px)').matches) return;
  var exp = +boxes[0].getAttribute('data-exp');
  if (!(exp > Date.now())) { drop(); return; }
  fetch('/amz-img.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    if (!(j && j.exp > Date.now())) { drop(); return; }
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i], it = j.items[b.getAttribute('data-asin')];
      if (!it || !/^https:\/\/m\.media-amazon\.com\/images\//.test(it[0])) { b.parentNode.removeChild(b); continue; }
      var img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async';
      img.onerror = (function (box) { return function () { box.parentNode && box.parentNode.removeChild(box); }; })(b);
      img.src = it[0];
      if (it[1] && it[2]) { img.width = it[1]; img.height = it[2]; }
      img.alt = b.getAttribute('aria-label').replace('の商品ページを見る', 'の商品画像');
      b.appendChild(img);
    }
  }).catch(drop);
})();
