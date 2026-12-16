// 外部の販売サイトへのリンクが押されたら GA4 に送る（site.config.json の ga4Id があるときだけ読み込まれる）
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.host === location.host || typeof gtag !== 'function') return;
  var shop = /amazon\./.test(a.host) ? 'amazon' : /rakuten\./.test(a.host) ? 'rakuten' : 'other';
  var pn = (a.closest('tr,li,.buy') || document).querySelector('.pn');
  var tag = '';
  try { tag = new URL(a.href).searchParams.get('tag') || ''; } catch (err) {}
  gtag('event', 'outbound_shop_click', { shop: shop, part: pn ? pn.textContent.trim() : '', page: location.pathname, tag: tag });
  // 楽天リンク（data-network="rakuten"）は affiliate_click でも送る（network・item で区別）
  if (a.getAttribute('data-network')) gtag('event', 'affiliate_click', { network: a.getAttribute('data-network'), item: a.getAttribute('data-item') || '', page: location.pathname });
});
