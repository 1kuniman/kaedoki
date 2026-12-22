// 外部の販売サイトへのリンクが押されたら GA4 に送る（site.config.json の ga4Id があるときだけ読み込まれる）
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.host === location.host || typeof gtag !== 'function') return;
  var shop = /amazon\./.test(a.host) ? 'amazon' : /rakuten\./.test(a.host) ? 'rakuten' : 'other';
  var box = a.closest('tr,li');
  var pn = box ? box.querySelector('.pn') : a.closest('.unit,.none') ? null : document.querySelector('.pn-big'); // 部品ページの主ボタンは、そのページの部品番号
  var tag = '';
  try { tag = new URL(a.href).searchParams.get('tag') || ''; } catch (err) {}
  // どこのボタンが押されたか（answer=冒頭の囲み、table=部品の表、together=ほかの部品、unit=本体、list=購入リスト、button=部品ページの主ボタン、none=見つからない時の案内）
  var pos = a.closest('.unit') ? 'unit' : a.closest('.answer') ? 'answer' : a.closest('.together') ? 'together' : a.closest('.buy-list') ? 'list' : a.closest('.none') ? 'none' : a.closest('.tbl') ? 'table' : a.closest('.buy') ? 'button' : 'text';
  gtag('event', 'outbound_shop_click', { pos: pos, shop: shop, part: pn ? pn.textContent.trim() : '', page: location.pathname, tag: tag });
  // 楽天リンク（data-network="rakuten"）は affiliate_click でも送る（network・item で区別）
  if (a.getAttribute('data-network')) gtag('event', 'affiliate_click', { network: a.getAttribute('data-network'), item: a.getAttribute('data-item') || '', page: location.pathname });
});
