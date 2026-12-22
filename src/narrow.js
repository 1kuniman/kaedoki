// 一覧ページ：型番を入れると、その場で一覧を絞り込む
(function () {
  var box = document.querySelector('[data-narrow]');
  if (!box || !window.Kaedoki) return;
  var input = box.querySelector('input'), msg = box.querySelector('[data-narrow-msg]'), hit = box.querySelector('[data-narrow-hit]');
  var first = msg.textContent;
  var items = [].map.call(document.querySelectorAll('.model-grid li'), function (li) {
    var a = li.querySelector('a');
    return a ? { u: a.getAttribute('href'), k: a.textContent } : null;
  }).filter(Boolean);
  function clear(t) { hit.hidden = true; hit.textContent = ''; msg.textContent = t; }
  function run() {
    var v = input.value;
    if (Kaedoki.norm(v).length < 2) { clear(first); return []; }
    var r = Kaedoki.find(v, items), xs = (r.exact ? [r.exact] : []).concat(r.hits);
    if (!xs.length) { clear('この一覧には「' + v + '」がありません。末尾の色の記号（-W など）を外すか、上の検索窓で全メーカーから探せます。'); return []; }
    msg.textContent = xs.length + '機種' + (xs.length > 12 ? '（先頭12機種を表示）' : '') + '。型番を押すと、合う部品が出ます。';
    hit.textContent = '';
    xs.slice(0, 12).forEach(function (x) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = x.u; a.textContent = x.k; li.appendChild(a); hit.appendChild(li);
    });
    hit.hidden = false;
    return xs;
  }
  input.addEventListener('input', run);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var xs = run(); if (xs.length) location.href = xs[0].u; } });
})();
