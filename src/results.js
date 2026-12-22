// 検索結果ページ：完全一致なら機種ページへ移動、それ以外は候補を一覧表示
(function () {
  var out = document.querySelector('[data-search-results]');
  if (!out || !window.Kaedoki) return;
  var q = new URLSearchParams(location.search).get('q') || '';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  if (!q.trim()) { out.innerHTML = '<p>型番または部品番号を入力してください。</p>'; return; }
  Kaedoki.load().then(function (list) {
    var r = Kaedoki.find(q, list);
    if (r.exact) { location.replace(r.exact.u); return; }
    if (!r.hits.length) {
      out.innerHTML = '<p>「' + esc(q) + '」は、まだ収録していない型番か、入力の一部が違うようです。</p>' +
        '<ul class="notes"><li>本体のシールにある型番を確かめて、末尾の色の記号（-W、-T など）を外して入れ直してください。</li></ul>';
      var nx = Kaedoki.near(q, list);
      if (nx.length) Kaedoki.listInto(out, '近い型番：', nx);
      Kaedoki.fallback(out, q.trim().slice(0, 40));
      out.insertAdjacentHTML('beforeend', '<p><a href="/">製品の種類から探す</a>・<a href="/guide/find-model-number/">型番の確認方法</a></p>');
      if (typeof gtag === 'function') gtag('event', 'search_no_result', { q: q.trim().slice(0, 40) });
      return;
    }
    var hits = r.hits.slice(0, 60);
    out.innerHTML = '<p>「' + esc(q) + '」の候補：' + r.hits.length + '件' + (r.hits.length > 60 ? '（先頭60件を表示）' : '') + '</p>' +
      '<ul class="result-list">' + hits.map(function (h) {
        return '<li><a class="k" href="' + h.u + '">' + esc(h.k) + '</a><span class="s">' + (h.t === 'p' ? '部品：' : '') + esc(h.s) + '</span></li>';
      }).join('') + '</ul>';
  }).catch(function () { out.innerHTML = '<p>検索データを読み込めませんでした。<a href="/">製品の種類</a>から探してください。</p>'; });
})();
