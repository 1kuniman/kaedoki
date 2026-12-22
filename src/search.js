// 共通：型番の正規化と検索インデックス
(function () {
  var cache = null;
  function norm(s) {
    return (s || '').normalize('NFKC').toUpperCase()
      .replace(/[ー‐-―−－]/g, '-')
      .replace(/\(.*?\)/g, '').replace(/-(W|T|H|K|B|C|S|N|A|R|TM|WK)$/, '')
      .replace(/\s+/g, '');
  }
  function bare(s) { return norm(s).replace(/-/g, ''); }
  function load() {
    if (!cache) cache = fetch('/search-index.json').then(function (r) { return r.json(); });
    return cache;
  }
  function find(q, list) {
    var b = bare(q);
    if (!b) return { exact: null, hits: [] };
    var PFX = /^(HD|HV|HX|KI|KC|KS|ES|EC|AY|SJ|IG|CV|PJ|KN|AX|RE|UX|LC|BD|DV|DL|EJ|FU|FP|FE|F)/;
    var b2 = b.replace(PFX, '');
    var exact = null, loose = [], starts = [], contains = [];
    list.forEach(function (it) {
      var kb = bare(it.k), kb2 = kb.replace(PFX, '');
      if (kb === b) exact = exact || it;
      else if (PFX.test(kb) && kb2 === b2 && b2.length >= 4) loose.push(it);
      else if (kb.indexOf(b) === 0 || kb2.indexOf(b2) === 0) starts.push(it);
      else if (kb.indexOf(b) > -1 || (b2.length >= 3 && kb.indexOf(b2) > -1)) contains.push(it);
    });
    // 頭の記号を省いた入力（例：S50）は、当てはまる型番が1つのときだけ直接開く
    if (!exact && loose.length === 1) exact = loose[0];
    // 末尾の色記号（例：TP04 WS、HP07-IS）を外してもう一度探す
    if (!exact && !loose.length && !starts.length && !contains.length && /[-\s][A-Z]{2,3}$/i.test(q)) return find(q.replace(/[-\s][A-Z]{2,3}$/i, ''), list);
    return { exact: exact, hits: (exact ? [] : loose).concat(starts, contains) };
  }
  // サイトにない型番のとき：Amazonの検索結果を案内する
  function fallback(el, q) {
    var tag = el.getAttribute('data-amz-tag');
    if (!tag) return;
    var p = document.createElement('p'), a = document.createElement('a'), n = document.createElement('p');
    p.className = 'none';
    a.className = 'btn-amz'; a.target = '_blank'; a.rel = 'sponsored nofollow noopener';
    a.href = 'https://www.amazon.co.jp/s?k=' + encodeURIComponent(q + ' 交換 部品') + '&tag=' + encodeURIComponent(tag);
    a.textContent = 'Amazonで「' + q + '」の部品を探す';
    n.className = 'sub';
    n.textContent = 'カエドキで適合を確認した部品ではありません。商品ページの対応機種に、お使いの型番があるかを確かめてください。';
    p.appendChild(a); el.appendChild(p); el.appendChild(n);
  }
  // 近い型番：そのままでは見つからないとき、末尾の記号や文字を少しずつ外して探す
  function near(q, list) {
    var tries = [q, q.replace(/[-_\s][^-_\s]*$/, '')], b = bare(q);
    for (var n = 1; n <= 3 && b.length - n >= 5; n++) tries.push(b.slice(0, -n));
    for (var i = 0; i < tries.length; i++) {
      if (bare(tries[i]).length < 4 || !/\d/.test(tries[i])) continue;
      var r = find(tries[i], list), xs = (r.exact ? [r.exact] : []).concat(r.hits);
      if (xs.length) return xs.slice(0, 8);
    }
    return [];
  }
  function listInto(el, text, xs) {
    var p = document.createElement('p'), ul = document.createElement('ul');
    p.textContent = text; ul.className = 'result-list';
    xs.forEach(function (x) {
      var li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span');
      a.className = 'k'; a.href = x.u; a.textContent = x.k; s.className = 's'; s.textContent = x.s;
      li.appendChild(a); li.appendChild(s); ul.appendChild(li);
    });
    el.appendChild(p); el.appendChild(ul);
  }
  window.Kaedoki = { near: near, listInto: listInto, norm: norm, load: load, find: find, fallback: fallback };

  // 検索ページではヘッダーの入力欄に検索語を残す
  var q = new URLSearchParams(location.search).get('q');
  var box = document.getElementById('q');
  if (q && box) box.value = q;
})();
