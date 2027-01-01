// カエドキ 静的サイト生成スクリプト（依存パッケージなし）
// 使い方: node build.mjs  → dist/ に全ページを書き出す
// data/*.json を1ファイル＝1メーカー×1カテゴリとして読み込む
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { googleIndex } from './google-index.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const SITE = cfg.siteUrl.replace(/\/$/, '');

// ---------- 部品の種類 ----------
const KINDS = {
  vapor:    { label: '気化フィルター', cls: 'b-care', order: 1 },
  humid:    { label: '加湿フィルター', cls: 'b-care', order: 1 },
  dust:     { label: '集じんフィルター', cls: 'b-dust', order: 2 },
  deo:      { label: '脱臭フィルター', cls: 'b-dust', order: 3 },
  combo:    { label: '集じん・脱臭一体型', cls: 'b-dust', order: 2 },
  set:      { label: '集じん・脱臭フィルターセット', cls: 'b-dust', order: 2 },
  air:      { label: 'エアフィルター', cls: 'b-air', order: 4 },
  ag:       { label: 'Ag+イオンカートリッジ', cls: 'b-air', order: 5 },
  ion:      { label: 'イオン発生ユニット', cls: 'b-air', order: 6 },
  pre:      { label: 'プレフィルター', cls: 'b-disp', order: 7 },
  humidpre: { label: '加湿プレフィルター', cls: 'b-disp', order: 8 },
  jokin:    { label: '除菌フィルター', cls: 'b-air', order: 4 },
  agatt:    { label: 'Ag+抗菌アタッチメント', cls: 'b-air', order: 5 },
  traycover:{ label: 'トレイカバー', cls: 'b-disp', order: 9 },
  pfilter:  { label: '交換フィルター', cls: 'b-dust', order: 2 },
  vfilter:  { label: '掃除機フィルター', cls: 'b-dust', order: 3 },
  battery:  { label: 'バッテリー', cls: 'b-air', order: 1 },
  bio:      { label: 'バイオ抗体／チタンアパタイト', cls: 'b-air', order: 5 },
  streamer: { label: 'ストリーマユニット', cls: 'b-air', order: 6 },
  clean:    { label: 'クリーニングフィルター', cls: 'b-care', order: 1 },
  jokinzai: { label: '除菌剤', cls: 'b-air', order: 5 },
  cartridge: { label: '浄水カートリッジ', cls: 'b-care', order: 1 },
  filter:   { label: 'フィルター', cls: 'b-air', order: 4 },
  pump:     { label: '給水ポンプ', cls: 'b-disp', order: 9 },
  pot:      { label: '内釜・内なべ', cls: 'b-care', order: 1 },
  lid:      { label: '内ぶた', cls: 'b-dust', order: 2 },
  packing:  { label: 'パッキン', cls: 'b-air', order: 3 },
  steam:    { label: '蒸気口・蒸気キャップ', cls: 'b-air', order: 4 },
  acc:      { label: '付属品・その他', cls: 'b-disp', order: 9 },
  lint:     { label: '糸くずフィルター', cls: 'b-care', order: 1 },
  dry:      { label: '乾燥フィルター', cls: 'b-dust', order: 2 },
  intake:   { label: '吸気フィルター', cls: 'b-air', order: 3 },
  exhaust:  { label: '排気フィルター', cls: 'b-air', order: 3 },
  bath:     { label: 'ふろ水フィルター', cls: 'b-disp', order: 5 },
  valve:    { label: '給水弁フィルター', cls: 'b-disp', order: 6 },
  tank:     { label: 'タンクフィルター', cls: 'b-disp', order: 7 },
  hepa:     { label: 'HEPAクリーンフィルター', cls: 'b-dust', order: 2 },
  tube:     { label: '筒型フィルター', cls: 'b-care', order: 1 },
  pleat:    { label: '高性能プリーツフィルター', cls: 'b-dust', order: 2 },
  motor:    { label: 'クリーンフィルター（モーター前）', cls: 'b-air', order: 3 },
  remote:   { label: 'リモコン', cls: 'b-care', order: 1 },
  acfilter: { label: 'エアーフィルター', cls: 'b-dust', order: 2 },
  pcu:      { label: 'プラズマクラスターイオン発生ユニット', cls: 'b-air', order: 3 },
  acclean:  { label: '空気清浄・脱臭フィルター', cls: 'b-air', order: 4 },
  wfilter:  { label: '浄水フィルター', cls: 'b-care', order: 1 },
  wtank:    { label: '給水タンク', cls: 'b-care', order: 2 },
  ice:      { label: '製氷皿・貯氷ケース', cls: 'b-dust', order: 3 },
  pocket:   { label: 'ドアポケット・たまごしきり', cls: 'b-air', order: 4 },
  shelf:    { label: '棚・トレー', cls: 'b-air', order: 5 },
  case:     { label: 'ケース', cls: 'b-disp', order: 6 },
  power:    { label: 'アダプター・ケーブル・電池', cls: 'b-disp', order: 7 },
  pctank:   { label: 'タンク・キャップ', cls: 'b-disp', order: 6 },
  drain:    { label: '排水タンク', cls: 'b-care', order: 1 },
  drainpart:{ label: 'タンクふた・フロート', cls: 'b-disp', order: 2 },
  blade:    { label: '羽根', cls: 'b-dust', order: 2 },
  spinner:  { label: 'スピンナー', cls: 'b-disp', order: 3 },
  guard:    { label: 'ガード', cls: 'b-disp', order: 4 },
  mixer:    { label: 'まぜ技ユニット', cls: 'b-dust', order: 2 },
  tsuyu:    { label: 'つゆ受け', cls: 'b-disp', order: 3 },
  tray:     { label: '角皿・トレー', cls: 'b-dust', order: 3 },
  rack:     { label: '調理網', cls: 'b-disp', order: 4 },
  mount:    { label: '壁掛け金具・壁寄せスタンド', cls: 'b-dust', order: 2 },
  sound:    { label: 'サウンドバー・シアターバー', cls: 'b-air', order: 4 },
  stand:    { label: 'スタンド・ラック', cls: 'b-disp', order: 6 },
  ink:      { label: 'インクリボン・インク', cls: 'b-care', order: 1 },
  paper:    { label: '記録紙・用紙', cls: 'b-dust', order: 2 },
  gear:     { label: 'インクリボン用ギア', cls: 'b-disp', order: 4 },
  cell:     { label: '充電池', cls: 'b-air', order: 3 },
  handset:  { label: '増設子機', cls: 'b-disp', order: 5 },
  plate:    { label: '丸皿・回転網', cls: 'b-care', order: 1 },
  steamcup: { label: 'スチームカップ', cls: 'b-disp', order: 5 },
  screw:    { label: 'スクリュー', cls: 'b-care', order: 1 },
  jlid:     { label: 'フタ・カップ・プッシャー', cls: 'b-disp', order: 3 },
  jtank:    { label: 'タンク', cls: 'b-dust', order: 2 },
  brush:    { label: '清掃用ブラシ', cls: 'b-disp', order: 6 },
};

// ---------- データ読み込み ----------
const datasets = fs.readdirSync(path.join(ROOT, 'data'))
  .filter(f => f.endsWith('.json')).sort()
  .map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')))
  .map(prepare);

function prepare(ds) {
  const maker = ds.maker;
  const series = (ds.series || []).map(s => ({ ...s, re: new RegExp(s.re) }));
  const seriesOf = m => series.find(s => s.re.test(m)) || { key: 'other', name: 'その他' };
  const partById = Object.fromEntries(ds.parts.map(p => [p.id, { ...p, maker }]));
  const models = {};
  for (const p of ds.parts) for (const m of p.models) (models[m] ||= { id: m, parts: [] }).parts.push(p.id);
  const primary = new Set(ds.primaryKinds || []);
  const modelList = Object.values(models)
    .filter(m => m.parts.some(pid => primary.has(partById[pid].kind)))
    .map(m => ({ ...m, series: seriesOf(m.id), source: (ds.modelSources || {})[m.id] || (ds.modelSourceUrl ? ds.modelSourceUrl.replace('{id}', m.id) : undefined) }))
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  return { ...ds, seriesDefs: series, seriesOf, partById, modelList, hasPage: new Set(modelList.map(m => m.id)), parts: ds.parts.map(p => partById[p.id]) };
}

// shared: true の部品は、別のデータセットに本体（部品ページ）がある。部品ページは1つだけ作り、そこに適用機種を追記する
// amazonTags の書き間違い（存在しないデータセット名、-22 で終わらないID）を止める
for (const [k, v] of Object.entries(cfg.amazonTags || {})) {
  if (!datasets.some(d => d.maker.id === k)) throw new Error(`amazonTags のキーがデータセットにない: ${k}`);
  if (!/^[a-z0-9-]+-22$/.test(v)) throw new Error(`amazonTags の値がトラッキングIDの形でない: ${k}=${v}`);
}
// 同じ型番が2つ以上のデータセットにあるとき、機種ページどうしをリンクする
const MODEL_DS = {};
for (const d of datasets) for (const m of d.modelList) (MODEL_DS[m.id] ||= []).push(d);
const allParts = datasets.flatMap(d => d.parts.filter(p => !p.shared).map(p => ({ ...p, ds: d })));
// 楽天市場の純正品リンク（data-src/rakuten.json）。Amazonで直リンクになっていない部品だけに出す。価格・画像は出さない
const RAKUTEN = JSON.parse(fs.readFileSync(new URL('./data-src/rakuten.json', import.meta.url), 'utf8'));
const rakutenShops = (makerId, p) => {
  const e = RAKUTEN.items[makerId + '|' + p.id];
  if (!e || e.status !== 'match') return [];
  return (e.shops || []).filter(s => typeof s.aff === 'string' && /^https:\/\/hb\.afl\.rakuten\.co\.jp\/ichiba\/[0-9a-f.]+\/\?pc=/.test(s.aff) && decodeURIComponent(s.aff.match(/[?&]pc=([^&]+)/)[1]) === s.url);
};
const rakutenHtml = (makerId, p) => {
  const shops = rakutenShops(makerId, p);
  if (!shops.length) return '';
  // Amazonで部品番号を検索して出品が1件も出なかった部品（rakuten.json の amazonNone）だけ、楽天リンクの横に小さく注記を出す（2026-12-17 一慶指定）
  return `<p class="rk-links">楽天市場で見る：${shops.map(s => `<a class="rk-link" href="${esc(s.aff)}" rel="nofollow sponsored noopener" target="_blank" data-network="rakuten" data-item="${esc(p.id)}">${esc(s.shop)}</a>`).join('<span class="sep">・</span>')}${RAKUTEN.items[makerId + '|' + p.id].amazonNone ? '<span class="rk-note">※Amazonには存在しませんでした</span>' : ''}</p>`;
};
// 取扱説明書に書かれていること（data-src/part-notes.json）
const PART_NOTES = JSON.parse(fs.readFileSync(new URL('./data-src/part-notes.json', import.meta.url), 'utf8'));
function partNotesHtml(p) {
  const n = PART_NOTES[p.id];
  if (!n) return '';
  const m = n.manual;
  const li = n.items.map(x => `<li><strong>${esc(x.h)}</strong><br>${esc(x.t)}${x.p ? `<span class="sub">（取扱説明書 ${esc(x.p)}ページ）</span>` : ''}</li>`).join('');
  const links = [m.url, m.url2].filter(Boolean).map((u, i) => `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(m.model.split('・')[i] || m.model)} の取扱説明書（PDF）</a>`).join('・');
  return `<h2 class="h2">この部品について（取扱説明書・公式ページの記載）</h2>
<p class="sub">この部品を使う機種のうち ${esc(m.model)} の取扱説明書から、この部品に関係する記載をまとめました${n.items.some(x => x.src === 'official') ? '（ページ番号のない項目は、メーカー公式の別売品ページの記載です）' : ''}。</p>
<ul class="notes">${li}</ul>
<p class="src">出典：${links}（${fmtDate(m.checked)}確認）</p>`;
}
// この部品について（固有情報。data-src/part-about.json、作り方は data-src/part-about-build.mjs）
const PART_ABOUT = JSON.parse(fs.readFileSync(new URL('./data-src/part-about.json', import.meta.url), 'utf8')).items;
const ABOUT_UPDATED = '2026-12-19';
const aboutOf = (ds, p) => PART_ABOUT[ds.maker.id + '|' + p.id] || null;
function aboutHtml(ds, p) {
  const a = aboutOf(ds, p);
  if (!a || !a.about.length) return '';
  const li = a.about.map(x => `<li><strong>${esc(x.h)}</strong><br>${esc(x.t)}</li>`).join('');
  return `<h2 class="h2">この部品について（メーカー公式の別売品情報から）</h2>
<p class="sub">シャープ公式の別売オプション品に載っている内容から、この部品に関係することをまとめました。</p>
<ul class="notes">${li}</ul>
<p class="src">出典：${a.about_source.map(s => `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.name)}</a>（${fmtDate(s.checked)}確認）`).join('・')}</p>`;
}
// 同じシリーズの部品・同じ機種の他の部品（最大8件。固有情報を載せた部品だけ）
function relatedHtml(ds, p) {
  if (!aboutOf(ds, p)) return '';
  const seriesOf = m => (ds.series || []).find(s => new RegExp(s.re).test(m));
  const mySeries = new Set(p.models.map(m => (seriesOf(m) || {}).key));
  const others = ds.parts.filter(q => q.id !== p.id && partIndex[q.id]);
  const sameSeries = others.filter(q => q.kind === p.kind && q.models.some(m => mySeries.has((seriesOf(m) || {}).key)))
    .map(q => ({ q, c: q.models.filter(m => p.models.includes(m)).length, n: q.models.filter(m => mySeries.has((seriesOf(m) || {}).key)).length })).sort((a, b) => b.c - a.c || b.n - a.n || a.q.id.localeCompare(b.q.id)).slice(0, 4).map(x => x.q);
  const used = new Set(sameSeries.map(q => q.id));
  const sameModel = others.filter(q => !used.has(q.id)).map(q => ({ q, n: q.models.filter(m => p.models.includes(m)).length })).filter(x => x.n)
    .sort((a, b) => b.n - a.n || a.q.id.localeCompare(b.q.id)).slice(0, 8 - sameSeries.length).map(x => x.q);
  if (!sameSeries.length && !sameModel.length) return '';
  const li = q => `<li><a href="${partUrl(q.id)}">${q.id}</a> ${esc(q.name)}${q.typeLabel ? `<span class="sub">（${esc(q.typeLabel.split('、')[0].replace(/。$/, ''))}）</span>` : ''}</li>`;
  return `<h2 class="h2">関連する部品</h2>
${sameSeries.length ? `<h3 class="h3">同じシリーズの同じ種類の部品</h3><ul class="notes">${sameSeries.map(li).join('')}</ul>` : ''}
${sameModel.length ? `<h3 class="h3">同じ機種で使う他の部品</h3><ul class="notes">${sameModel.map(li).join('')}</ul>` : ''}`;
}
const partIndex = Object.fromEntries(allParts.map(p => [p.id, p]));
const sharedUse = {};
for (const d of datasets) for (const p of d.parts.filter(p => p.shared)) {
  if (!partIndex[p.id]) throw new Error(`shared の部品の本体がない: ${p.id}`);
  (sharedUse[p.id] ||= []).push({ ds: d, p });
  // 価格は本体の部品のものを表示する（メーカーのページによって価格が食い違うことがあるため、サイト内で1つにそろえる）
  if (!p.price && partIndex[p.id].price) p.price = partIndex[p.id].price;
}

// ---------- ユーティリティ ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yen = n => '¥' + n.toLocaleString('ja-JP');
// トラッキングID：site.config.json の amazonTags にデータセット（maker.id）ごとのIDがあればそれを、なければ amazonTag を使う
const tagFor = makerId => ((cfg.amazonTags || {})[makerId]) || cfg.amazonTag;
const amazonUrl = (q, tag = cfg.amazonTag) => {
  const u = new URL('https://www.amazon.co.jp/s');
  u.searchParams.set('k', q);
  if (tag) u.searchParams.set('tag', tag);
  return u.toString();
};
const slug = s => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
// サイドバー用：部品が多いメーカーは適用機種の多い主要部品12点に絞る
const sideParts = ds => (ds.parts.length <= 12 ? [...ds.parts] : [...ds.parts].filter(p => (ds.primaryKinds || []).includes(p.kind) || p.kind === 'ag').sort((a, b) => b.models.length - a.models.length).slice(0, 12))
  .sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || b.models.length - a.models.length);
// シリーズ内で使われる主要部品を、使う機種の多い順に返す
const mainParts = (ds, models) => { const cnt = {}; models.flatMap(m => m.parts).filter(id => (ds.primaryKinds || []).includes(ds.partById[id].kind)).forEach(id => { cnt[id] = (cnt[id] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); };
const more = (xs, n) => xs.length > n ? `<span class="sub"> ほか${xs.length - n}点</span>` : '';
const lifeLabel = p => p.life ? p.life.label : '取扱説明書で確認';
const modelUrl = (ds, m) => `/${ds.maker.id}/${slug(m)}/`;
const partUrl = p => `/parts/${slug(p)}/`;
const makerUrl = ds => `/${ds.maker.id}/`;
const fmtDate = d => d.replace(/-/g, '/');
// 部品に asin（data-src/asins.json）があれば商品ページへ、なければ部品番号で検索
const ASINS = fs.existsSync(path.join(ROOT, 'data-src/asins.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/asins.json'), 'utf8')) : {};
// Amazonの商品画像（scripts/amazon-images.mjs が作る .cache/amz-img.json）。取得から20時間を過ぎたものは使わない。
// 画像URLはHTMLに書かず、dist/amz-img.json に出す。ページ側は画面幅768px以上のときだけ読み込む（src/amz-img.js）。
const IMG_MAX_AGE = 20 * 3600e3;
const AMZ_IMG = (() => {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, '.cache/amz-img.json'), 'utf8'));
    const t = Date.parse(j.fetchedAt);
    if (!(t > 0) || Date.now() - t > IMG_MAX_AGE || Date.now() < t - 600e3) return null;
    return { exp: t + IMG_MAX_AGE, items: j.items || {} };
  } catch { return null; }
})();
const amzThumb = (makerName, p) => {
  const asin = p.asin || ASINS[p.id];
  if (!AMZ_IMG || p.noAmazon || !asin || !AMZ_IMG.items[asin]) return '';
  return `<a class="amz-thumb" data-asin="${asin}" data-exp="${AMZ_IMG.exp}" href="${esc(partAmazonUrl(makerName, p))}" rel="sponsored nofollow noopener" target="_blank" aria-label="Amazonで ${esc(p.id)} の商品ページを見る"></a>`;
};
const partAmazonUrl = (makerName, p) => {
  const tag = tagFor(p.maker && p.maker.id);
  const asin = p.asin || ASINS[p.id];
  if (!asin) return amazonUrl(p.amazonQuery || `${makerName} ${p.id}`, tag);
  const u = new URL(`https://www.amazon.co.jp/dp/${asin}`);
  if (tag) u.searchParams.set('tag', tag);
  return u.toString();
};
// 購入ボックス：部品ごとに価格・交換めやす・Amazonボタン
// noAmazon の部品（検索しても出品が見つからなかったもの）にはボタンを出さない
const amzBtn = (ds, p, label = 'Amazonで見る', cls = 'btn-amz btn-s') => p.noAmazon ? '' : `<a class="${cls}" href="${esc(partAmazonUrl(ds.maker.name, p))}" rel="sponsored nofollow noopener" target="_blank">${label}</a>`;
function buyBox(ds, parts, heading, note = '') {
  if (!parts.length) return '';
  return `<section class="buy"><h2 class="h2">${esc(heading)}</h2>${note ? `<p class="sub">${note}</p>` : ''}
<ul class="buy-list">${parts.map(p => `<li><div class="buy-info"><a class="pn" href="${partUrl(p.id)}">${p.id}</a> <span class="sub">${esc(p.kind === 'vapor' ? `気化フィルター（${p.type === 'care' ? 'お手入れ' : '使い捨て'}）` : KINDS[p.kind].label)}${p.packLabel ? `・${esc(p.packLabel)}` : p.pack > 1 ? `・${p.pack}個入り` : ''}</span><br><span class="sub">${p.price ? `${esc(ds.priceLabel || '直販価格')} ${yen(p.price)}・` : ''}${ds.hideLife ? '' : `交換のめやす：${esc(lifeLabel(p))}・`}${p.models.length}機種で共通</span></div>${amzBtn(ds, p)}</li>`).join('')}</ul></section>`;
}
const topPartsOf = (ds, n, filter = () => true) => [...ds.parts].filter(p => (ds.primaryKinds || []).includes(p.kind) && filter(p)).sort((a, b) => b.models.length - a.models.length).slice(0, n);
const lifeMonths = l => !l ? 9999 : l.unit === 'month' ? l.value : l.unit === 'season' ? l.value * 6 : l.unit === 'year' ? l.value * 12 : 5000;

// 収益の見張り：書き出すページの Amazon リンクを数える（最後に基準値と比べる）
const LINKS = { pages: 0, links: 0, untagged: [] };
function countLinks(rel, html) {
  const hrefs = html.match(/href="https:\/\/www\.amazon\.co\.jp\/[^"]*"/g) || [];
  const n = hrefs.length - (html.match(/class="amz-thumb"[^>]*href="https:\/\/www\.amazon\.co\.jp\//g) || []).length; // 商品画像のリンクは日によって有無が変わるので数えない
  if (n) LINKS.pages++;
  LINKS.links += n;
  for (const h of hrefs) if (!/[?&]tag=[a-z0-9-]+-22(&|")/.test(h.replace(/&amp;/g, '&'))) LINKS.untagged.push(rel);
}
// CSS・JSは1週間キャッシュされるので、中身が変わったら別のURLになるように版番号を付ける
const ASSET_V = crypto.createHash('sha1').update(fs.readdirSync(path.join(ROOT, 'src')).sort().map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n')).digest('hex').slice(0, 8);
function write(rel, html) {
  if (rel.endsWith('.html')) html = html.replace(/((?:src|href)="\/assets\/[a-z0-9-]+\.(?:js|css))"/g, `$1?v=${ASSET_V}"`);
  if (rel.endsWith('.html')) countLinks(rel, html);
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function groupBySeries(ds, list) {
  const map = new Map();
  for (const m of list) {
    const s = m.series || ds.seriesOf(m.id);
    if (!map.has(s.key)) map.set(s.key, { key: s.key, name: s.name, models: [] });
    map.get(s.key).models.push(m);
  }
  const order = ds.seriesDefs.map(s => s.key);
  return [...map.values()].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

function typeBadge(p) {
  if (p.kind === 'vapor') return p.type === 'care' ? '<span class="badge b-care">お手入れ</span>' : '<span class="badge b-disp">使い捨て</span>';
  const k = KINDS[p.kind];
  return `<span class="badge ${k.cls}">${esc(k.label)}</span>`;
}
const shortType = p => p.kind === 'vapor' ? (p.type === 'care' ? '気化・お手入れ' : '気化・使い捨て') : KINDS[p.kind].label;

// 使い捨て／お手入れの累計コスト（ダイニチ）
function costs(care, disp, years = 5, months = 6) {
  const seasons = years * months / 6;
  const careCount = Math.ceil(seasons / care.life.value);
  const packs = Math.ceil(Math.ceil(months / disp.life.value) * years / disp.pack);
  return { care: careCount * care.price, careCount, disp: packs * disp.price, packs, washes: months * years };
}

// ---------- 製品カテゴリ（メニューとトップの並び） ----------
const CATS = [
  { key: 'air', name: '空気清浄機', ds: ['sharp', 'daikin', 'panasonic', 'dyson', 'sharp-pcig'] },
  { key: 'hum', name: '加湿器・除湿機', nav: '加湿器', ds: ['dainichi', 'panasonic-humidifier', 'sharp-humidifier', 'sharp-heater', 'sharp-dehumid'] },
  { key: 'water', name: '浄水器', ds: ['cleansui', 'panasonic-water'] },
  { key: 'clean', name: '掃除機・洗濯機', ds: ['dyson', 'sharp-cleaner', 'sharp-washer'] },
  { key: 'kitchen', name: 'キッチン家電', nav: 'キッチン', ds: ['sharp-ricecooker', 'sharp-hotcook', 'sharp-healsio', 'sharp-oven', 'sharp-wateroven', 'sharp-juicer', 'sharp-fridge'] },
  { key: 'ac', name: 'エアコン・扇風機', ds: ['sharp-aircon', 'sharp-fan'] },
  { key: 'av', name: 'テレビ・レコーダー・照明', nav: 'テレビ・照明', ds: ['sharp-tv', 'sharp-bd', 'sharp-dvd', 'sharp-led'] },
  { key: 'tel', name: '電話・FAX', ds: ['sharp-tel', 'sharp-fax'] },
];
const dsById = Object.fromEntries(datasets.map(d => [d.maker.id, d]));
for (const c of CATS) for (const id of c.ds) if (!dsById[id]) throw new Error(`CATS にないデータセット: ${id}`);
for (const d of datasets) if (!CATS.some(c => c.ds.includes(d.maker.id))) throw new Error(`CATS に入れていないデータセット: ${d.maker.id}`);

// 本体の買い替え用のAmazon検索語（メーカー名＋製品名。型番や「後継」は書かない＝公式で確認していないため）
const UNIT_NAME = {
  sharp: '加湿空気清浄機', 'panasonic-water': '整水器 浄水器', 'sharp-bd': 'AQUOS ブルーレイレコーダー', 'sharp-dvd': 'AQUOS ブルーレイレコーダー', 'sharp-fax': 'FAX電話機',
  'sharp-healsio': 'ヘルシオ ウォーターオーブン', 'sharp-hotcook': 'ホットクック', 'sharp-oven': 'オーブンレンジ', 'sharp-tv': 'AQUOS テレビ', 'sharp-wateroven': 'ヘルシオ グリエ',
  'sharp-juicer': 'ジューサー', 'sharp-pcig': 'プラズマクラスターイオン発生機', 'panasonic-humidifier': '加湿器', 'sharp-humidifier': '加湿器', 'panasonic': '加湿空気清浄機',
};
const unitName = (ds, m) => ds.maker.id === 'dyson' ? (/^(V\d|DC|Gen5|Micro|Digital)/i.test(m || '') ? 'コードレス掃除機' : '空気清浄機') : UNIT_NAME[ds.maker.id] || ds.maker.category;
// 部品代の合計（種類ごとに1つずつ、価格が全部わかるときだけ）と、本体の買い替えのリンク。計算はメーカー公表価格だけを使う
function unitHtml(ds, m, ps) {
  const q = `${ds.maker.name} ${unitName(ds, m.id)}`;
  const noNeed = p => /交換不要/.test(lifeLabel(p)); // メーカーが「交換不要」としている部品は合計に入れない
  const base = ps.filter(p => !p.noAmazon && !p.stockNote && !['bio', 'agatt', 'battery', 'acc'].includes(p.kind));
  const xs = base.filter(p => !noNeed(p)), cut = base.filter(noNeed);
  const kinds = new Set(xs.map(p => p.kind));
  const canSum = !ds.hideLife && xs.length >= 2 && kinds.size === xs.length && !kinds.has('set') && !kinds.has('combo') && !kinds.has('cartridge') && xs.every(p => p.price);
  const sum = canSum ? xs.reduce((n, p) => n + p.price, 0) : 0;
  return `<section class="unit"><h2 class="h2">部品をそろえるか、本体を買い替えるか</h2>
${canSum ? `<p>${m.id} の交換部品${xs.length}点（${xs.map(p => p.id).join('・')}）を1つずつ全部そろえると、${esc(ds.priceLabel || '直販価格')}の合計で <strong class="price">${yen(sum)}</strong> です${cut.length ? `（メーカーが「交換不要」としている ${cut.map(p => p.id).join('・')} は除く）` : ''}。交換のめやすは部品ごとに違うので、同時に全部替える必要はありません。</p>` : `<p>部品が手に入らないときや、いくつもまとめて傷んでいるときは、本体の価格とも比べてみてください。</p>`}
<p><a class="btn-unit" href="${esc(amazonUrl(q, tagFor(ds.maker.id)))}" rel="sponsored nofollow noopener" target="_blank">Amazonで${esc(q)}の本体を見る</a></p>
<p class="sub">検索結果には、この機種の後継ではない製品や関連部品も表示されます。</p></section>`;
}
// 部品ページ：同じ機種で使う、ほかの種類の部品（購入できるものだけ、最大4点）
function togetherHtml(ds, p) {
  const mine = new Set(p.models);
  const xs = ds.parts.filter(q => q.id !== p.id && q.id !== p.pairId && q.kind !== p.kind && !q.noAmazon && !q.stockNote && partIndex[q.id])
    .map(q => ({ q, n: q.models.filter(m => mine.has(m)).length, d: q.asin || ASINS[q.id] ? 1 : 0 })).filter(x => x.n)
    .sort((a, b) => b.d - a.d || b.n - a.n || b.q.models.length - a.q.models.length);
  const seenKind = new Set(), pick = [];
  for (const x of xs) { if (seenKind.has(x.q.kind)) continue; seenKind.add(x.q.kind); pick.push(x); if (pick.length === 4) break; }
  if (!pick.length) return '';
  return `<section class="buy together"><h2 class="h2">同じ機種で使う、ほかの交換部品</h2><p class="sub">${p.id} の適用機種${p.models.length}機種のうち、下の部品も使える機種の数です。お使いの型番で使えるかは、部品番号を開いて確認してください。</p>
<ul class="buy-list">${pick.map(({ q, n }) => `<li><div class="buy-info"><a class="pn" href="${partUrl(q.id)}">${q.id}</a> <span class="sub">${esc(q.name)}</span><br><span class="sub">${q.price ? `${esc(ds.priceLabel || '直販価格')} ${yen(q.price)}・` : ''}${p.models.length}機種中${n}機種で使用</span></div>${amzBtn(ds, q)}</li>`).join('')}</ul></section>`;
}

// ---------- Googleに残すページ（google-index.mjs） ----------
const G = googleIndex({
  datasets, evidenceFiles: ['gsc-evidence.txt', 'ga4-chatgpt-evidence.txt'].map(f => path.join(ROOT, 'company/google-index', f)), modelUrl, partUrl,
  isDirect: p => !p.noAmazon && !!(p.asin || ASINS[p.id]),
  hasRakuten: (ds, p) => rakutenShops(ds.maker.id, p).length > 0,
  hasNotes: p => !!PART_NOTES[p.id],
});

// ---------- レイアウト ----------
function layout({ title, desc, canonical, crumbs = [], body, ds = null, jsonld = [], scripts = [], aside = true, noindex = false, pr = false }) {
  const crumbLd = crumbs.length ? [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'トップ', url: '/' }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.url ? { item: SITE + c.url } : {}) })),
  }] : [];
  const ld = [...crumbLd, ...jsonld].map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex">\n' : G.drop.has(canonical) ? '<meta name="googlebot" content="noindex">\n' : ''}<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/style.css">
${ld}
${cfg.ga4Id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.ga4Id)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(cfg.ga4Id)}');</script>` : ''}${cfg.vercelAnalytics ? `<script defer src="/_vercel/insights/script.js"></script>` : ''}
</head>
<body>
<header class="site-head">
  <div class="wrap head-inner">
    <a class="logo" href="/"><span class="logo-main">${esc(cfg.siteName)}</span><span class="logo-sub">${esc(cfg.tagline)}</span></a>
    <form class="head-search" action="/search/" method="get" role="search">
      <label class="vh" for="q">型番で検索</label>
      <input id="q" name="q" type="search" autocomplete="off" placeholder="型番・部品番号で検索（例：HD-RX520、KI-RS50、F-VXW70）">
      <button type="submit">検索</button>
    </form>
  </div>
  <nav class="gnav"><div class="wrap">
    ${CATS.map(c => `<a href="/#c-${c.key}">${esc(c.nav || c.name)}</a>`).join('')}<a href="/parts/">部品番号</a><a href="/guide/">交換時期</a>
  </div></nav>
</header>
${crumbs.length ? `<div class="wrap crumbs"><a href="/">トップ</a>${crumbs.map(c => c.url ? ` &gt; <a href="${c.url}">${esc(c.name)}</a>` : ` &gt; <span>${esc(c.name)}</span>`).join('')}</div>` : ''}
<div class="wrap cols${aside ? '' : ' cols-full'}">
<main>
${body}
</main>
${aside ? sidebar(ds) : ''}
</div>
<footer class="site-foot">
  <div class="wrap">
    <p class="foot-links"><a href="/about/">運営者情報</a><a href="/privacy/">プライバシーポリシー・免責事項</a><a href="/contact/">お問い合わせ</a><a href="/parts/">部品番号一覧</a><a href="/guide/find-model-number/">型番の確認方法</a><a href="/guide/">ガイド一覧</a><a href="/compare/">部品の比較</a></p>
    <p class="foot-note">Amazonのアソシエイトとして、${esc(cfg.siteName)}は適格販売により収入を得ています。楽天アフィリエイトにも参加しています。価格はメーカー直販サイトまたはメーカーカタログの掲載価格（税込）で、確認日時点のものです。購入前に販売ページで適用機種を必ずご確認ください。</p>
    <p class="copy">&copy; ${new Date().getFullYear()} ${esc(cfg.siteName)}</p>
  </div>
</footer>
<script src="/assets/search.js" defer></script>
${cfg.ga4Id ? '<script src="/assets/track.js" defer></script>' : ''}
${scripts.map(s => `<script src="${s}" defer></script>`).join('\n')}
</body>
</html>`;
}

function sidebar(ds) {
  const makersBox = `<section class="side-box"><h2>メーカーから探す</h2><ul class="side-list">${datasets.map(d => `<li><a href="${makerUrl(d)}">${esc(d.maker.name)} ${esc(d.maker.category)}</a><span class="n">${d.modelList.length}</span></li>`).join('')}</ul></section>`;
  if (!ds) return `<aside class="side">
  <section class="side-box"><h2>型番はどこに書いてある？</h2><p>多くの家電は、本体の側面か背面のシールに型番が印字されています。</p><p><a href="/guide/find-model-number/">確認方法をくわしく</a></p></section>
  ${makersBox}
</aside>`;
  return `<aside class="side">
  <section class="side-box"><h2>型番はどこに書いてある？</h2><p>${esc(ds.maker.modelLabelHint)}</p><p><a href="/guide/find-model-number/">確認方法をくわしく</a></p></section>
  <section class="side-box"><h2>${esc(ds.maker.name)} シリーズから探す</h2><ul class="side-list">${groupBySeries(ds, ds.modelList).map(g => `<li><a href="${makerUrl(ds)}#s-${g.key}">${esc(g.name)}</a><span class="n">${g.models.length}</span></li>`).join('')}</ul></section>
  <section class="side-box"><h2>部品番号から探す</h2><ul class="side-list">${sideParts(ds).map(p => `<li><a href="${partUrl(p.id)}">${p.id}</a><span class="n">${esc(shortType(p))}</span></li>`).join('')}</ul>${ds.parts.length > 12 ? `<p><a href="/parts/#${ds.maker.id}">全${ds.parts.length}点を見る</a></p>` : ''}</section>
  ${makersBox}
</aside>`;
}

// ---------- 機種ページ ----------
function modelPage(ds, m) {
  const maker = ds.maker;
  const ps = m.parts.map(id => ds.partById[id]).sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || (a.type === 'care' ? -1 : 1));
  const hasPrice = ps.some(p => p.price);
  const priceLabel = ds.priceLabel || '直販価格';
  const primary = ps.find(p => (ds.primaryKinds || []).includes(p.kind));

  const partRows = ps.map(p => `<tr><th>${esc(p.kind === 'vapor' ? `気化フィルター（${p.type === 'care' ? 'お手入れ' : '使い捨て'}）` : KINDS[p.kind].label)}</th>
<td><a class="pn" href="${partUrl(p.id)}">${p.id}</a> ${typeBadge(p)}<br><span class="sub">${esc(p.name)}${p.packLabel ? (p.name.includes(p.packLabel) ? '' : `（${esc(p.packLabel)}）`) : p.pack > 1 && !/\d(個|枚)入/.test(p.name) ? `（${p.pack}個入り）` : ''}${ds.hideLife ? '' : `・${esc(lifeLabel(p))}`}${p.typeLabel && !['vapor', 'agatt', 'bio'].includes(p.kind) ? `<br>${esc(p.typeLabel)}` : ''}${p.stockNote ? `<br><strong>${esc(p.stockNote)}</strong>` : ''}</span></td>
${hasPrice ? `<td class="price">${p.price ? yen(p.price) : '—'}</td>` : ''}
<td class="act">${amzBtn(ds, p)}${p.noAmazon && !p.source && m.source ? `<a class="off-link" href="${esc(m.source)}" rel="noopener" target="_blank">公式の別売品ページ</a>` : ''}${p.source ? `<a class="off-link" href="${esc(p.source)}" rel="noopener" target="_blank">公式通販で見る</a>` : ''}</td></tr>`).join('\n');

  // ダイニチ：お手入れ／使い捨ての費用比較
  let costHtml = '';
  const care = ps.find(p => p.kind === 'vapor' && p.type === 'care');
  const disp = ps.find(p => p.kind === 'vapor' && p.type === 'disposable');
  if (ds.showCost && care && disp && !care.noCost) {
    const c = costs(care, disp);
    costHtml = `
<h2 class="h2">お手入れタイプと使い捨てタイプ、どちらが得か</h2>
<p>${m.id} の気化フィルターは2種類から選べます。違いは「価格」と「洗う手間」です。メーカーの交換めやす（1シーズン＝6カ月、1日8時間運転）で5シーズン使った場合を計算しました。</p>
<table class="tbl cmp">
<thead><tr><th></th><th>お手入れタイプ<br><span class="sub">${care.id}</span></th><th>使い捨てタイプ<br><span class="sub">${disp.id}</span></th></tr></thead>
<tbody>
<tr><th>1回の購入額</th><td>${yen(care.price)}（1個）</td><td>${yen(disp.price)}（${disp.pack}個入り）</td></tr>
<tr><th>交換のめやす</th><td>${esc(care.life.label)}</td><td>${esc(disp.life.label)}</td></tr>
<tr><th>5シーズンの購入数</th><td>${c.careCount}個</td><td>${c.packs}箱</td></tr>
<tr><th>5シーズンの総額</th><td class="price">${yen(c.care)}</td><td class="price">${yen(c.disp)}</td></tr>
<tr><th>お手入れ</th><td>月1回のクエン酸洗浄（5シーズンで約${c.washes}回）</td><td>不要（汚れたら交換）</td></tr>
</tbody>
</table>
<p class="calc-note">差額は <strong>${yen(c.disp - c.care)}</strong>。使い捨てタイプは「約${c.washes}回のクエン酸洗浄を、1回あたり約${yen(Math.round((c.disp - c.care) / c.washes))}で買う」選択です。お手入れタイプの総額にクエン酸代は含めていません。洗浄をさぼると1シーズンもたないこともあるため、洗う習慣がなければ使い捨てのほうが結果的に安くつく場合があります。</p>
<div class="calc" data-calc data-care-price="${care.price}" data-care-life="${care.life.value}" data-disp-price="${disp.price}" data-disp-pack="${disp.pack}" data-disp-life="${disp.life.value}">
  <p class="calc-h">自分の使い方で計算する</p>
  <label>1年に使う月数 <select data-months>${[3,4,5,6,7,8,9,10,11,12].map(n => `<option${n === 6 ? ' selected' : ''}>${n}</option>`).join('')}</select> カ月</label>
  <label>何年分 <select data-years>${[1,2,3,4,5].map(n => `<option${n === 5 ? ' selected' : ''}>${n}</option>`).join('')}</select> 年</label>
  <p class="calc-out" data-out aria-live="polite"></p>
</div>`;
  }

  // 交換めやすが月・シーズン単位の部品が2つ以上あるとき：1か月あたりの費用
  let monthHtml = '';
  const mcs = ps.filter(p => monthlyCost(p));
  if (!ds.showCost && mcs.length >= 2) monthHtml = `<h2 class="h2">1か月あたりの費用</h2>
<p>交換のめやすどおりに使った場合の、1か月あたりの費用です（${esc(priceLabel)} ÷ 交換のめやすの月数。1シーズン＝6か月、複数個入りは個数分の月数）。</p>
<table class="tbl cmp"><thead><tr><th>部品</th><th>価格</th><th>交換のめやす</th><th>1か月あたり</th></tr></thead><tbody>
${mcs.sort((a, b) => monthlyCost(a) - monthlyCost(b)).map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a><br><span class="sub">${esc(p.packLabel || `${p.pack}個`)}</span></td><td class="price">${yen(p.price)}</td><td>${esc(lifeLabel(p))}</td><td class="price">約${yen(monthlyCost(p))}</td></tr>`).join('')}
</tbody></table>${comparesOf(mcs[0].id).length ? `<p>違いをくわしく → ${comparesOf(mcs[0].id).map(([a, b]) => `<a href="${compareUrl(a, b)}">${a} と ${b} の違い</a>`).join('、')}</p>` : ''}`;

  // シャープ：交換頻度でまとめる
  let freqHtml = '';
  if (ds.showFrequency !== false) {
    const buckets = [
      { name: '毎月', test: p => p.life && p.life.unit === 'month' && p.life.value <= 1, note: 'いちばん買う頻度が高いもの。まとめ買いしておくと切らしません。' },
      { name: '数か月ごと', test: p => p.life && ((p.life.unit === 'month' && p.life.value > 1) || (p.life.unit === 'season' && p.life.value <= 1)), note: '年に何回か買い替えるもの。複数個入りを選ぶと注文の回数が減ります。' },
      { name: '数シーズンごと', test: p => p.life && p.life.unit === 'season' && p.life.value > 1, note: 'シーズンの区切り（使い始めや片付けの前）に状態を確かめます。' },
      { name: '毎年', test: p => p.life && p.life.unit === 'year' && p.life.value === 1, note: '冬の加湿シーズン前に替えるのが目安です。' },
      { name: '数年に1回', test: p => p.life && p.life.unit === 'year' && p.life.value > 1 && p.life.value < 10, note: '' },
      { name: '約10年に1回', test: p => p.life && p.life.unit === 'year' && p.life.value >= 10, note: '本来は長持ちします。洗っても汚れやニオイが取れないときだけ交換します。' },
      { name: 'ランプが点滅したら', test: p => p.life && p.life.unit === 'lamp', note: '本体の交換ランプで知らせてくれます。' },
    ];
    if (ps.filter(p => p.life).length >= 2) freqHtml = `<h2 class="h2">交換の頻度で分けると</h2>
<p>${m.id} の消耗品を、メーカーが公表している交換めやすで並べ替えました。${buckets.filter(b => ps.some(b.test)).length >= 2 ? '「フィルター交換」と言っても、替える時期は部品によって大きく違います。' : ''}</p>
<table class="tbl freq"><thead><tr><th>頻度</th><th>部品</th><th>メモ</th></tr></thead><tbody>
${buckets.map(b => { const xs = ps.filter(b.test); return xs.length ? `<tr><th>${b.name}</th><td>${xs.map(p => `<a class="pn" href="${partUrl(p.id)}">${p.id}</a> <span class="sub">${esc(KINDS[p.kind].label)}</span>`).join('<br>')}</td><td class="sub">${esc(b.note)}</td></tr>` : ''; }).join('')}
</tbody></table>`;
  }

  const siblings = primary ? primary.models.filter(x => x !== m.id && ds.hasPage.has(x)) : [];
  // 同じ部品の機種が40を超えると一覧を出していない。Googleに残すページでは、残す機種だけを並べる
  const keptSiblings = siblings.length > 40 && !G.drop.has(modelUrl(ds, m.id)) ? siblings.filter(x => !G.drop.has(modelUrl(ds, x))) : [];
  if (keptSiblings.length) modelLinked.add(modelUrl(ds, m.id));
  const title = ds.modelTitle ? ds.modelTitle.replace(/\{id\}/g, m.id) : `${m.id} のフィルター交換｜部品番号・${hasPrice ? '価格・' : ''}交換時期（${maker.name} ${maker.category}）`;
  const keyIds = ps.filter(p => ((ds.primaryKinds || []).includes(p.kind) || p.kind === 'air') && p.kind !== 'battery').map(p => p.id);
  const batIds = ps.filter(p => p.kind === 'battery').map(p => p.id);
  const desc = `${maker.name} ${m.id}（${maker.category}）の${keyIds.length ? `${ds.partWord || 'フィルター'}交換に使う純正部品の部品番号は${keyIds.join('・')}${batIds.length ? `、交換バッテリーは${batIds.join('・')}` : ''}` : `交換バッテリーの部品番号は${batIds.join('・')}`}。${ds.hideLife ? `${hasPrice ? `${priceLabel}を` : '部品番号を'}メーカー公式の情報から確認できます。` : `${hasPrice ? `${priceLabel}と` : ''}交換のめやすをメーカー資料から確認できます。`}`;
  // 冒頭の結論：汚れ・ニオイで替えるフィルターを、交換めやすの短い順に
  const FIX = ds.answerKinds || ['vapor', 'humid', 'humidpre', 'pre', 'ag', 'dust', 'deo', 'combo', 'set', 'pfilter', 'vfilter', 'filter'];
  const isPrim = p => (ds.primaryKinds || []).includes(p.kind);
  const fixParts = ps.filter(p => FIX.includes(p.kind)).sort((a, b) => (ds.answerPrimaryFirst ? isPrim(b) - isPrim(a) : 0) || (ds.answerKinds ? ds.answerKinds.indexOf(a.kind) - ds.answerKinds.indexOf(b.kind) : 0) || lifeMonths(a.life) - lifeMonths(b.life)).slice(0, 5);
  const fixLabel = p => ds.hideLife ? p.name : p.kind === 'vapor' ? `気化フィルター（${p.type === 'care' ? 'お手入れ' : '使い捨て'}）` : ['pfilter', 'vfilter'].includes(p.kind) && p.name !== KINDS[p.kind].label ? `${KINDS[p.kind].label}（${p.name}）` : KINDS[p.kind].label;
  const vaporBoth = fixParts.some(p => p.kind === 'vapor' && p.type === 'care') && fixParts.some(p => p.kind === 'vapor' && p.type === 'disposable');
  const allLong = !ds.hideLife && fixParts.every(p => p.life && ['year', 'season', 'none'].includes(p.life.unit) && lifeMonths(p.life) >= 60);
  const answerHtml = fixParts.length ? `<div class="answer">
<p class="answer-h">${esc(ds.answerTitle || 'フィルターが汚れた・臭うときに確認する部品')}</p>
<ul class="answer-list">${fixParts.map(p => `<li><span>${esc(fixLabel(p))}：<a class="pn" href="${partUrl(p.id)}">${p.id}</a><span class="sub">${ds.hideLife ? (p.price || p.typeLabel ? `（${[p.price ? yen(p.price) : '', p.typeLabel ? esc(p.typeLabel) : ''].filter(Boolean).join('・')}）` : '') : `（交換のめやす：${esc(lifeLabel(p))}${p.price ? `・${yen(p.price)}` : ''}）`}</span></span>${amzBtn(ds, p, 'Amazon', 'btn-amz btn-xs')}</li>`).join('')}</ul>
${ds.hideLife && new Set(fixParts.map(p => p.kind)).size < fixParts.length ? '<p>同じ種類の部品が2つ以上あるときは、部品名とカッコ内の説明（上・下、本体色など）を確認してください。</p>' : ''}${vaporBoth ? '<p>気化フィルターは「お手入れタイプ」か「使い捨てタイプ」の<strong>どちらか一方</strong>を使います。お手入れタイプの「最大5シーズン」は、月1回のクエン酸洗浄をした場合の目安です。</p>' : ''}${allLong ? '<p>この機種のフィルターは、どれも交換の間隔が長い（または交換不要の）部品です。汚れやニオイが気になるときは、買い替える前に取扱説明書のお手入れ方法を確認してください。</p>' : ''}
<p class="sub">${ds.hideLife ? (fixParts.some(p => p.price) ? '価格はメーカー公表の希望小売価格（税込）です。そのほかの部品と購入先は下の表にあります。' : '部品番号はメーカー公式の別売品情報の記載です。購入先は下の表にあります。') : `${ds.answerPrimaryFirst ? '' : '交換のめやすの短い順。'}めやすはメーカー公表の値です。価格と購入先は下の表にあります。`}</p>
</div>` : '';
  // 型番だけで答えになる一文（検索結果・AIアシスタントが引用しやすいように、部品番号を文章でも書く）
  const answerGroups = [];
  for (const p of [...ps].filter(p => !p.stockNote).sort((a, b) => isPrim(b) - isPrim(a))) {
    const label = ds.hideLife ? p.name.replace(/（.*?）/g, '').trim() : p.kind === 'vapor' ? fixLabel(p) : KINDS[p.kind].label;
    const g = answerGroups.find(x => x.label === label);
    if (g) g.ids.push(p.id); else answerGroups.push({ label, ids: [p.id] });
  }
  const directAnswer = answerGroups.length ? `<br><strong>${esc(m.id)} に合う純正の${ds.hideLife ? '交換部品' : `交換${esc(ds.partWord || 'フィルター')}・部品`}の番号：</strong>${answerGroups.slice(0, 6).map(g => `${esc(g.label)}は ${g.ids.slice(0, 4).join('・')}${g.ids.length > 4 ? ` ほか${g.ids.length - 4}点` : ''}`).join('、')}${answerGroups.length > 6 ? ' など' : ''}。` : '';
  const srcUrl = m.source || ds.sourceUrl || maker.officialShop;
  const srcName = ds.modelSourceLabel ? ds.modelSourceLabel.replace('{id}', m.id) : ds.modelSourceName ? ds.modelSourceName.replace('{id}', m.id) : m.source ? `${maker.name} ${m.id} 取扱説明書（PDF）` : ds.sourceName || `${maker.name} 公式 別売部品ページ`;
  const srcKind = (ds.modelSourceName || ds.modelSourceLabel) ? ds.sourceKind : m.source ? '取扱説明書' : ds.sourceKind || 'メーカー直販サイト';

  const body = `
<h1 class="h1">${ds.modelTitle ? `${esc(maker.name)} ${m.id} の交換部品` : `${m.id} のフィルター交換｜部品番号と交換時期`}</h1>
<p class="lead">${esc(maker.nameFull)}の${esc(maker.category)}「${m.id}」に適合する純正の交換部品です。${srcKind}の記載（${fmtDate(ds.checkedAt)}確認）にもとづいています。${directAnswer}</p>
${answerHtml}
<table class="tbl spec"><tbody>
<tr><th>メーカー</th><td>${esc(maker.nameFull)}</td></tr>
<tr><th>製品</th><td>${esc(maker.category)}</td></tr>
<tr><th>シリーズ</th><td><a href="${makerUrl(ds)}#s-${m.series.key}">${esc(m.series.name)}</a></td></tr>
</tbody></table>

<h2 class="h2">適合する交換部品</h2>
<table class="tbl parts">
<thead><tr><th>部品</th><th>部品番号</th>${hasPrice ? `<th>${priceLabel}</th>` : ''}<th>購入先</th></tr></thead>
<tbody>
${partRows}
</tbody>
</table>
<p class="sub">${hasPrice ? (ds.priceLabel ? `${priceLabel}は${esc(ds.sourceKind || 'メーカーカタログ')}記載の税込価格です。` : '直販価格はメーカー直販サイトの税込価格です。') : ''}Amazonの価格は出品者によって変わります。</p>
${unitHtml(ds, m, ps)}
${(MODEL_DS[m.id] || []).filter(d => d !== ds).map(d => `<p>${m.id} は「${esc(d.maker.name)} ${esc(d.maker.category)}」の資料にも載っています。そちらに載っている部品は → <a href="${modelUrl(d, m.id)}">${esc(d.maker.category)}としての ${m.id} のページ</a></p>`).join('')}
${costHtml}${monthHtml}${freqHtml}${ds.maker.id === 'sharp' ? makerLifeLink(ds) : ''}${guideLink(ds)}${pickGuideLink(ds)}${ds.maker.id === 'dainichi' ? `<p>フィルターの交換時期の条件（「最大5シーズン」は月1回のクエン酸洗浄が前提）は → <a href="/guide/dainichi-filter-life/">ダイニチ加湿器のフィルター交換時期</a></p><p>お手入れタイプの洗い方（クエン酸4Lに約25g・30分〜2時間）は → <a href="/guide/dainichi-filter-citric-acid/">抗菌気化フィルターの洗い方</a></p><p>互換品と迷っているなら → <a href="/guide/dainichi-filter-genuine-vs-compatible/">純正品と互換品の違い（ダイニチ公式の比較結果）</a></p>` : ''}${ds.maker.id === 'sharp' && ps.some(p => p.kind === 'humid') ? `<p>加湿フィルターは、交換する前に洗うと長持ちします。→ <a href="/guide/sharp-humidifier-filter-care/">クエン酸・重曹での洗い方</a></p>` : ''}${extraGuideLink(ds, ps)}

<h2 class="h2">買う前に確認すること</h2>
<ul class="notes">
<li>${esc(maker.genuineNote)}Amazonで買う場合は、商品名に部品番号${primary ? `「${primary.id}」` : ''}が入っていること、出品者がメーカーまたは信頼できる販売店であることを確かめてください。</li>
<li>${esc(maker.modelNote)}</li>
<li>${esc(maker.partsPolicy)}</li>
${maker.partialNote ? `<li>${esc(maker.partialNote)}</li>` : ''}
</ul>

${primary && primary.models.length > 1 ? `<h2 class="h2">同じ${esc(KINDS[primary.kind].label)}（${primary.id}）が使える機種</h2>
<p class="sub">${primary.id} は全${primary.models.length}機種で共通です。${ds.hideLife ? '' : '家に複数台あれば、まとめ買いできます。'}<a href="${partUrl(primary.id)}">全${primary.models.length}機種の一覧</a></p>
${siblings.length && siblings.length <= 40 ? `<ul class="model-grid">${siblings.map(x => `<li><a href="${modelUrl(ds, x)}">${x}</a></li>`).join('')}</ul>` : ''}${keptSiblings.length ? `<p class="sub">主な機種</p>
<ul class="model-grid">${keptSiblings.map(x => `<li><a href="${modelUrl(ds, x)}">${x}</a></li>`).join('')}</ul>` : ''}` : ''}

<p class="src">出典：<a href="${esc(srcUrl)}" rel="noopener" target="_blank">${esc(srcName)}</a>（${fmtDate(ds.checkedAt)}確認）</p>`;

  return layout({
    title, desc, canonical: modelUrl(ds, m.id), ds, pr: true,
    crumbs: [{ name: `${maker.name} ${maker.category}`, url: makerUrl(ds) }, { name: m.series.name, url: `${makerUrl(ds)}#s-${m.series.key}` }, { name: m.id }],
    body, scripts: costHtml ? ['/assets/calc.js'] : [],
  });
}

// ---------- 部品ページ ----------
// 部品ページ → その部品を載せているガイドへの1行（2026-12-29）。ガイドからは部品へリンクしているのに、戻りのリンクが0本だった。
// 出すのは「ガイドの本文に実際に載っている部品」だけ。実験の対象は除く（第1〜3波の処置群・対照群、2013370093）
const GUIDE_LINKS_UPDATED = '2026-12-29';
const EXPERIMENT_PARTS = new Set(['/parts/2013370093/', ...['wave1-pr1', 'wave2-pr2', 'wave3-pr3'].flatMap(f => { const d = JSON.parse(fs.readFileSync(new URL(`./company/experiments/${f}.json`, import.meta.url), 'utf8')); return [...d.treatmentUrls, ...d.controlUrls].map(x => typeof x === 'string' ? x : x.url); })]);
const modelLinked = new Set(); // 主な機種へのリンクを足した機種ページ（sitemap の lastmod に使う）
const MODEL_LINKS_UPDATED = '2027-01-01'; // 反映する日に書き換える
const guideLinked = new Set(); // リンクを足したページ（sitemap の lastmod に使う）
const guidePartsCache = new Map();
function guideOfPart(ds, p) {
  const id = ds.maker.id;
  if (p.shared || EXPERIMENT_PARTS.has(partUrl(p.id))) return '';
  if (!guidePartsCache.has(id)) {
    const html = id === 'sharp' ? sharpScheduleGuide(ds) : id === 'dainichi' ? dainichiLifeGuide(ds) : id === 'sharp-tv' ? aquosRemoteGuide(ds) : id === 'sharp-fax' ? faxInkGuide(ds) : id === 'sharp-fridge' ? fridgeDoorGuide(ds) : id === 'sharp-healsio' ? healsioTankGuide(ds) : LIFE_GUIDES[id] ? lifeGuide(ds) : '';
    guidePartsCache.set(id, new Set([...html.matchAll(/href="(\/parts\/[^"#]+\/)"/g)].map(m => m[1])));
  }
  if (!guidePartsCache.get(id).has(partUrl(p.id))) return '';
  const link = makerLifeLink(ds) || guideLink(ds) || pickGuideLink(ds) || extraGuideLink(ds, [p]);
  if (link) guideLinked.add(partUrl(p.id));
  return link;
}
// 部品ページの冒頭の1文（2026-12-31）。PR #53 でボタンを上へ移したあと、見出しの直後がボタンと広告の開示だけになっていた。
// 何の部品か・どの機種に合うか・交換のめやすを、データにある事実だけで書く。/parts/2013370093/ は PR #58 の判定（1/23まで）が終わるまで変えない
const PART_LEAD_UPDATED = '2026-12-31';
const hasPartLead = p => !p.shared && partUrl(p.id) !== '/parts/2013370093/';
function partLeadHtml(ds, p) {
  if (!hasPartLead(p)) return '';
  const n = p.models.length;
  if (!n) return '';
  const who = `${esc(ds.maker.name)}の${esc(ds.maker.category)}`;
  const fit = `${n}機種（${p.models.slice(0, 3).join('・')}${n > 3 ? ' など' : ''}）`;
  return `<p class="lead">${p.id} は、${who}${fit}に適合する${esc(p.name)}です。${!ds.hideLife && p.life ? `交換のめやす：${esc(lifeLabel(p))}。` : ''}</p>\n`;
}
function partPage(ds, p) {
  const maker = ds.maker;
  const pair = p.pairId ? ds.partById[p.pairId] : null;
  const withPage = p.models.filter(x => ds.hasPage.has(x));
  const grouped = groupBySeries(ds, withPage.map(x => ({ id: x })));
  const noPage = p.models.filter(x => !ds.hasPage.has(x));
  // part-notes.json に title・desc があれば使う（{n} は適用機種数）
  const own = PART_NOTES[p.id] || {};
  const fill = t => t.replaceAll('{n}', p.models.length);
  const title = own.title ? fill(own.title) : `${p.id} ${p.name}の対応機種（適用機種）一覧｜全${p.models.length}機種・${maker.name} ${maker.category}`;
  const desc = own.desc ? fill(own.desc) : `${maker.name}の${p.name}（${p.id}）が使える${maker.category}の型番${p.models.length}機種の一覧。${p.price ? `${ds.priceLabel || '直販価格'}${yen(p.price)}、` : ''}${ds.hideLife ? '' : '交換のめやす、'}購入時の注意をまとめています。`;
  const srcs = p.sources ? p.sources : p.source ? [[p.source, `${maker.name} 公式 ${p.id}`]] : ds.sourceUrl ? [[ds.sourceUrl, ds.sourceName]] : withPage.map(x => ds.modelList.find(m => m.id === x)).filter(m => m && m.source).map(m => [m.source, `${m.id} 取扱説明書`]);

  const body = `
<h1 class="h1">${p.id} ${esc(p.name)} ${typeBadge(p)}<span class="h1-sub">対応機種（適用機種）${p.models.length}機種</span></h1>
${partLeadHtml(ds, p)}${amzThumb(maker.name, p) ? `<div class="buy-wrap">${amzThumb(maker.name, p)}` : ''}<div class="buy">
  ${p.noAmazon ? (rakutenShops(maker.id, p).length ? '' : RAKUTEN.items[maker.id + '|' + p.id] && RAKUTEN.items[maker.id + '|' + p.id].amazonNone ? `<p class="sub stock-note">※Amazonと楽天には現在存在しておりません（Amazon ${fmtDate(RAKUTEN.items[maker.id + '|' + p.id].amazonCheckedAt || ds.checkedAt)}・楽天 ${fmtDate(RAKUTEN.items[maker.id + '|' + p.id].checkedAt || RAKUTEN.checkedAt)}確認）。購入先は、出典のメーカー公式ページで確認してください。</p>` : `<p class="sub">購入先は、出典のメーカー公式ページで確認してください。Amazonでの取り扱い状況は変わることがあります（${fmtDate(ds.checkedAt)}時点）。</p>`) : `<a class="btn-amz" href="${esc(partAmazonUrl(maker.name, p))}" rel="sponsored nofollow noopener" target="_blank">Amazonで ${p.id} を見る</a>${p.asin || ASINS[p.id] ? '' : '<p class="sub search-note">検索結果には互換品や別の商品が出る場合があります。品番と純正品の表記を確認してください。</p>'}`}
  ${p.newer && partIndex[p.newer] && !p.noAmazon ? `<a class="btn-amz" href="${esc(partAmazonUrl(maker.name, partIndex[p.newer]))}" rel="sponsored nofollow noopener" target="_blank">Amazonで最新品番 ${p.newer} を見る</a>` : ''}
  ${p.source ? `<a class="off-link" href="${esc(p.source)}" rel="noopener" target="_blank">公式通販で見る</a>` : ''}
  ${(p.asin || ASINS[p.id]) && !p.noAmazon ? '' : rakutenHtml(maker.id, p)}
  ${!p.noAmazon || rakutenShops(maker.id, p).length ? '<p class="aff-note">当サイトはAmazonアソシエイト・楽天アフィリエイトに参加しています。リンク先での購入で紹介料を受け取ることがあります。</p>' : ''}
</div>${amzThumb(maker.name, p) ? '</div><script src="/assets/amz-img.js" defer></script>' : ''}
<table class="tbl spec"><tbody>
<tr><th>部品番号</th><td><strong class="pn-big">${p.id}</strong>${p.replaces ? `<span class="sub">（旧番号 ${p.replaces.join('・')} はこの番号に統合）</span>` : ''}</td></tr>
<tr><th>部品名</th><td>${esc(p.name)}${p.typeLabel ? `（${esc(p.typeLabel)}）` : ''}${p.stockNote ? `<br><strong>${esc(p.stockNote)}</strong>` : ''}</td></tr>
${p.newer && partIndex[p.newer] ? `<tr><th>最新品番</th><td><a class="pn" href="${partUrl(p.newer)}">${p.newer}</a><span class="sub">（メーカー公式で、${p.id} の最新品番として案内されています）</span></td></tr>` : ''}
<tr><th>入数</th><td>${esc(p.packLabel || `${p.pack}個`)}</td></tr>
${p.price ? `<tr><th>${ds.priceLabel === '希望小売価格' ? 'メーカー希望小売価格' : ds.priceLabel || 'メーカー直販価格'}</th><td class="price">${yen(p.price)}<span class="sub">（税込・${fmtDate(ds.checkedAt)}確認）</span></td></tr>` : ''}
${ds.hideLife ? '' : `<tr><th>交換のめやす</th><td>${esc(lifeLabel(p))}<br><span class="sub">${esc(p.lifeNote)}</span></td></tr>`}
${p.variants ? `<tr><th>入数違い</th><td>${esc(p.variants)}</td></tr>` : ''}
<tr><th>適用機種数</th><td>${p.models.length}機種</td></tr>
</tbody></table>

${comparesOf(p.id).length ? `<p>比べて選ぶ：${comparesOf(p.id).map(([a, b]) => `<a href="${compareUrl(a, b)}">${a} と ${b} の違い</a>`).join('、')}</p>` : ''}${guideOfPart(ds, p)}
${pair ? `<h2 class="h2">${pair.id}（${esc(pair.typeLabel)}）との違い</h2>
<p>同じ機種で使える気化フィルターに、${p.type === 'care' ? '洗わずに捨てられる使い捨てタイプ' : '洗って長く使うお手入れタイプ'}の <a href="${partUrl(pair.id)}">${pair.id}</a>（${yen(pair.price)}・${esc(pair.life.label)}）があります。${p.noCost ? '' : '5シーズン使った場合の費用比較は<a href="/guide/dainichi-filter-cost/">こちら</a>。'}</p>` : ''}

${aboutOf(ds, p) ? '' : togetherHtml(ds, p)}
${partNotesHtml(p)}${aboutHtml(ds, p)}
<h2 class="h2">適用機種一覧（${p.models.length}機種）</h2>
<p class="sub">${p.listNote ? esc(p.listNote) : p.source ? 'メーカー直販サイトの適用機種表' : ds.sourceUrl ? `${esc(ds.sourceKind || 'メーカー総合カタログ')}の適用機種表` : '各機種の取扱説明書の記載'}を、シリーズ別に並べたものです。</p>
${grouped.map(g => `<h3 class="h3">${esc(g.name)}</h3><ul class="model-grid">${g.models.map(x => `<li><a href="${modelUrl(ds, x.id)}">${x.id}</a></li>`).join('')}</ul>`).join('')}
${noPage.length ? `<h3 class="h3">その他の適用機種</h3><ul class="model-grid">${noPage.map(x => `<li><span>${x}</span></li>`).join('')}</ul>` : ''}${relatedHtml(ds, p)}

${(sharedUse[p.id] || []).map(u => `<h2 class="h2">${esc(u.ds.maker.name)} ${esc(u.ds.maker.category)}での適用機種（${u.p.models.length}機種）</h2>
<p class="sub">${esc(u.ds.sourceName)}に、${p.id} が使える機種として載っているものです（${fmtDate(u.ds.checkedAt)}確認）。</p>
<ul class="model-grid">${u.p.models.map(x => u.ds.hasPage.has(x) ? `<li><a href="${modelUrl(u.ds, x)}">${x}</a></li>` : `<li><span>${x}</span></li>`).join('')}</ul>`).join('')}
<p class="src">出典：${srcs.slice(0, 8).map(([u, n]) => `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(n)}</a>`).join('、')}${srcs.length > 8 ? ` ほか${srcs.length - 8}件` : ''}（${fmtDate(ds.checkedAt)}確認）</p>`;

  return layout({ title, desc, canonical: partUrl(p.id), ds, pr: true, crumbs: [{ name: '部品番号一覧', url: '/parts/' }, { name: p.id }], body });
}

// ---------- メーカーページ ----------
// 入力例：いちばん多くの機種で使う主要部品を持つ機種のうち、並びの最後のもの
const exampleModel = ds => { const top = topPartsOf(ds, 1)[0]; const xs = top ? ds.modelList.filter(m => m.parts.includes(top.id)) : ds.modelList; return xs[xs.length - 1].id; };
// Googleに残す部品ページへの入口（2026-12-26）。機種ページの多くを googlebot noindex にしたため、残す部品ページの一部は /parts/ からしかリンクされていなかった
const MAKER_PARTS_UPDATED = '2026-12-26';
function makerPartsHtml(ds) {
  const ps = ds.parts.filter(p => !p.shared && !G.drop.has(partUrl(p.id)));
  if (!ps.length) return '';
  const byName = new Map();
  for (const p of [...ps].sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || a.id.localeCompare(b.id, 'en', { numeric: true }))) {
    if (!byName.has(p.name)) byName.set(p.name, []);
    byName.get(p.name).push(p);
  }
  return `<h2 class="h2" id="parts">部品番号から探す<span class="h2-n">${ps.length}点</span></h2>
<p class="sub">部品番号が分かっているときは、ここから適用機種を確認できます。（ ）内は使える機種の数です。載せていない部品は<a href="/parts/#${ds.maker.id}">部品番号一覧</a>にあります。</p>
<dl class="pn-list">${[...byName].map(([name, xs]) => `<dt>${esc(name)}</dt><dd>${xs.map(p => `<span class="pn-i"><a href="${partUrl(p.id)}">${p.id}</a><span class="sub">（${p.models.length}）</span></span>`).join(' ')}</dd>`).join('')}</dl>
`;
}
// title に「交換時期」があるのに、本文に説明もガイドへの案内もなかった一覧2ページ（LIFE_GUIDES にないメーカー）。内容はそれぞれのガイドと同じ（2026-12-28）
const MAKER_LIFE_UPDATED = '2026-12-28';
const MAKER_LIFE = {
  dainichi: { url: '/guide/dainichi-filter-life/', h1: 'ダイニチ加湿器のフィルター交換時期と条件',
    text: 'お手入れタイプ（青）の抗菌気化フィルターは最大5シーズン、使い捨てタイプ（赤紫）のカンタン取替えフィルターは3カ月です。最大5シーズンは、月1回のクエン酸洗浄などメーカーの条件を満たした場合です。' },
  sharp: { url: '/guide/sharp-filter-schedule/', h1: 'シャープ加湿空気清浄機のフィルター交換時期一覧',
    text: '使い捨てのプレフィルターは約1カ月、Ag+イオンカートリッジは約1年です。加湿・集じん・脱臭フィルターは、目安の記載がある品番の多くが約10年です（加湿は約5年、集じん・脱臭一体型は約2年の品番もあります）。記載がない品番は取扱説明書で確認してください。' },
};
// 上にはガイドへの1行だけ（購入リンクを下げすぎない）、説明は購入ボックスの下
const makerLifeLink = ds => { const l = MAKER_LIFE[ds.maker.id]; return l ? `<p>交換時期をまとめて見るなら → <a href="${l.url}">${esc(l.h1)}</a></p>` : ''; };
const makerLifeText = ds => { const l = MAKER_LIFE[ds.maker.id]; return l ? `<p><b>交換時期の目安</b>：${esc(l.text)}</p>\n` : ''; };
function makerPage(ds) {
  const maker = ds.maker;
  const pw = ds.partWord || 'フィルター';
  const topIds = mainParts(ds, ds.modelList);
  const groups = groupBySeries(ds, ds.modelList);
  const primaryOf = g => mainParts(ds, g.models);
  const related = datasets.filter(d => d !== ds && d.maker.name === maker.name);
  const body = `
<h1 class="h1">${ds.makerH1 ? esc(ds.makerH1) : `${esc(maker.name)} ${esc(maker.category)}の交換${pw} 機種別一覧`}</h1>
<p class="lead">${ds.modelList.length}機種を収録。形名を選ぶと、その機種に合う交換部品の部品番号${ds.hideLife ? 'と価格' : 'と交換のめやす'}が表示されます。</p>
<div class="narrow" data-narrow><label for="nq">型番で絞り込む</label><div class="narrow-in"><input id="nq" type="search" autocomplete="off" inputmode="latin" placeholder="例：${esc(exampleModel(ds))}"></div><p class="sub" data-narrow-msg>本体のシールにある型番を入れると、下の一覧がその場で絞り込まれます。</p><ul class="narrow-hit" data-narrow-hit hidden></ul></div>
${makerLifeLink(ds)}${guideLink(ds)}${pickGuideLink(ds)}${extraGuideLink(ds, null)}
${buyBox(ds, topPartsOf(ds, 6), `よく使われる${pw}（使える機種が多い順）`, `${esc(maker.name)}の${esc(maker.category)}で、適用機種の多い純正部品です。自分の機種に合うかは、下の一覧から型番を選んで確認してください。`)}
${makerLifeText(ds)}<div class="jump">${groups.map(g => `<a href="#s-${g.key}">${esc(g.name)}</a>`).join('')}</div>
${groups.map(g => `<h2 class="h2" id="s-${g.key}">${esc(g.name)}<span class="h2-n">${g.models.length}機種</span></h2>
<p class="sub">主な${pw}：${primaryOf(g).slice(0, 6).map(id => `<a href="${partUrl(id)}">${id}</a>（${esc(shortType(ds.partById[id]))}${ds.partById[id].noAmazon ? '' : `・<a href="${esc(partAmazonUrl(maker.name, ds.partById[id]))}" rel="sponsored nofollow noopener" target="_blank">Amazon</a>`}）`).join('、')}${more(primaryOf(g), 6)}</p>
<ul class="model-grid">${g.models.map(m => `<li><a href="${modelUrl(ds, m.id)}">${m.id}</a></li>`).join('')}</ul>`).join('')}
${makerPartsHtml(ds)}${related.length ? `<h2 class="h2">${esc(maker.name)}のほかの製品</h2>
<ul class="link-row">${related.map(d => `<li><a href="${makerUrl(d)}">${esc(d.maker.category)}</a><span class="sub">（${d.modelList.length}機種）</span></li>`).join('')}</ul>` : ''}
<p class="src">出典：<a href="${esc(ds.sourceUrl || maker.officialShop)}" rel="noopener" target="_blank">${esc(ds.sourceName || `${maker.name} 公式サポート`)}</a>${ds.modelSources ? '・各機種の取扱説明書' : ''}（${fmtDate(ds.checkedAt)}確認）。ここにない形名は、まだ収録していないか、メーカーの部品供給が終わっている可能性があります。</p>`;
  return layout({
    title: ds.makerTitle || `${maker.name} ${maker.category}の交換${pw} 型番別一覧｜${topIds.slice(0, 2).join('・')}など${ds.modelList.length}機種の品番・価格${ds.hideLife ? '' : '・交換時期'}`,
    desc: ds.makerDesc || `${maker.name}の${maker.category}の交換${pw}・部品を型番から探せます。${topIds.slice(0, 3).join('・')}など、${ds.modelList.length}機種それぞれに合う純正部品の部品番号と価格をメーカー公式の情報から一覧にしています。`,
    canonical: makerUrl(ds), ds, crumbs: [{ name: `${maker.name} ${maker.category}` }], body, scripts: ['/assets/narrow.js'],
  });
}

// ---------- 部品一覧 ----------
function partsIndex() {
  const body = `
<h1 class="h1">部品番号一覧</h1>
<p class="lead">収録している交換部品の一覧です。部品番号から適用機種を確認できます。</p>
${datasets.map(ds => {
  const hasPrice = ds.parts.some(p => p.price);
  return `<h2 class="h2" id="${ds.maker.id}">${esc(ds.maker.name)} ${esc(ds.maker.category)}<span class="h2-n">${ds.parts.length}点</span></h2>
<table class="tbl parts">
<thead><tr><th>部品番号</th><th>部品名</th><th>種類</th>${hasPrice ? `<th>${ds.priceLabel || '直販価格'}</th>` : ''}<th>交換めやす</th><th>適用機種</th></tr></thead>
<tbody>${[...ds.parts].sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || a.id.localeCompare(b.id, 'en', { numeric: true })).map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a></td><td>${esc(p.name)}</td><td>${typeBadge(p)}</td>${hasPrice ? `<td class="price">${p.price ? yen(p.price) : '—'}</td>` : ''}<td>${ds.hideLife ? '—' : esc(lifeLabel(p))}</td><td>${p.models.length}機種</td></tr>`).join('')}</tbody>
</table>`;
}).join('')}`;
  return layout({ title: `部品番号一覧｜${cfg.siteName}`, desc: '収録している家電の交換部品の部品番号・交換めやす・適用機種数の一覧。', canonical: '/parts/', crumbs: [{ name: '部品番号一覧' }], body });
}

// ---------- トップ ----------
// トップの「主な交換部品」：季節の消耗品から、適用機種が多く、Amazonの純正品に直リンクできるもの
const TOP_PARTS = [['dainichi', 2], ['sharp', 3], ['panasonic', 1], ['panasonic-humidifier', 1], ['sharp-heater', 1]];
function topPage() {
  const hot = TOP_PARTS.flatMap(([id, n]) => topPartsOf(dsById[id], n, p => !p.noAmazon && !p.stockNote && (p.asin || ASINS[p.id])).map(p => ({ ds: dsById[id], p })));
  const guides = [
    ['/guide/sharp-filter-schedule/', 'シャープ空気清浄機のフィルター交換時期'], ['/guide/dainichi-filter-life/', 'ダイニチ加湿器のフィルター交換時期'], ['/guide/daikin-airpurifier-filter-life/', 'ダイキン空気清浄機のフィルター交換時期'],
    ['/guide/sharp-humidifier-filter-care/', 'シャープの加湿フィルターの洗い方'], ['/guide/dainichi-filter-cost/', 'ダイニチのフィルター、お手入れ用と使い捨てはどちらが安いか'], ['/guide/panasonic-humidifier-filter-life/', 'パナソニック加湿機のフィルター交換時期'],
    ['/guide/dyson-filter-battery-life/', 'ダイソンのフィルター・バッテリーの交換時期'], ['/guide/aquos-remote/', 'AQUOSの純正リモコンの違い'],
  ];
  const body = `
<section class="top-search">
  <h1 class="top-h">本体の型番から、合う交換部品がわかる</h1>
  <form action="/search/" method="get" role="search" class="big-search">
    <label class="vh" for="q2">型番</label>
    <input id="q2" name="q" type="search" autocomplete="off" placeholder="例：KI-RS50" data-suggest>
    <button type="submit">部品を調べる</button>
  </form>
  <ul class="suggest" data-suggest-list hidden></ul>
  <p class="top-hint">型番は本体の側面・背面・底面のシールにあります。「KI-RS50」は「RS50」でも探せます。<a href="/guide/find-model-number/">型番の確認方法</a></p>
</section>

<h2 class="h2">製品から探す</h2>
<div class="cats">${CATS.map(c => `<section class="cat" id="c-${c.key}"><h3>${esc(c.name)}</h3><ul>${c.ds.map(id => dsById[id]).map(d => `<li><a href="${makerUrl(d)}">${esc(d.maker.name)}${c.ds.filter(x => dsById[x].maker.name === d.maker.name).length > 1 || /[・]/.test(c.name) ? ` ${esc(d.maker.category.replace(/（.*?）/g, ''))}` : ''}</a><span class="n">${d.modelList.length}機種</span></li>`).join('')}</ul></section>`).join('')}</div>

<section class="buy"><h2 class="h2">主な交換フィルター</h2><p class="sub">加湿器・空気清浄機などで、使える機種の多い純正部品です。自分の機種に合うかは、部品番号を開いて適用機種を確認してください。</p>
<ul class="buy-list">${hot.map(({ ds, p }) => `<li><div class="buy-info"><a class="pn" href="${partUrl(p.id)}">${p.id}</a> <span class="sub">${esc(ds.maker.name)} ${esc(ds.maker.category)}・${esc(p.kind === 'vapor' ? `気化フィルター（${p.type === 'care' ? 'お手入れ' : '使い捨て'}）` : KINDS[p.kind].label)}</span><br><span class="sub">${p.price ? `${esc(ds.priceLabel || '直販価格')} ${yen(p.price)}・` : ''}交換のめやす：${esc(lifeLabel(p))}・${p.models.length}機種で共通</span></div>${amzBtn(ds, p)}</li>`).join('')}</ul></section>

<h2 class="h2">交換時期とお手入れ</h2>
<ul class="link-list">${guides.map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul>
<p><a href="/guide/">ガイドをすべて見る</a>・<a href="/compare/">似た部品番号の違いを比べる</a>・<a href="/parts/">部品番号から探す</a></p>

<h2 class="h2">データの出どころ</h2>
<p>部品番号・適用機種・価格・交換のめやすは、メーカー公式の別売品ページ・カタログ・取扱説明書・公式通販から転記し、各ページに出典と確認日を書いています。収録は${datasets.reduce((n, d) => n + d.modelList.length, 0).toLocaleString('ja-JP')}機種・部品${allParts.length.toLocaleString('ja-JP')}点です。<a href="/about/">データの集め方</a></p>`;

  return layout({
    title: `${cfg.siteName}｜家電の交換フィルター・部品を型番で検索`,
    desc: '空気清浄機・加湿器・浄水器・掃除機などの本体の型番を入れると、合う純正の交換フィルター・部品の部品番号、価格、交換のめやすがわかります。メーカー公式の資料から転記しています。',
    canonical: '/', body, scripts: ['/assets/suggest.js'],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: `${SITE}/search/?q={q}`, 'query-input': 'required name=q' } }],
  });
}

function searchPage() {
  const body = `
<h1 class="h1">検索結果</h1>
<div data-search-results data-amz-tag="${esc(cfg.amazonTag)}"><p class="sub">検索しています…</p></div>
<noscript><p>検索にはJavaScriptが必要です。メーカーの機種一覧から探してください。</p></noscript>`;
  return layout({ title: `検索結果｜${cfg.siteName}`, desc: '型番検索の結果', canonical: '/search/', crumbs: [{ name: '検索結果' }], body, scripts: ['/assets/results.js'], noindex: true });
}

// ---------- ガイド ----------
function costGuide(ds) {
  const parts = ds.parts;
  const pairs = parts.filter(p => p.kind === 'vapor' && p.type === 'care' && !p.noCost).map(c => [c, ds.partById[c.pairId]]);
  const scenarios = [[6, 5], [4, 5], [9, 5], [6, 1]];
  const label = c => c.models.some(m => /^HD-LX|^HD-ELXC/.test(m)) ? 'LX・LXC・ELXCタイプ' : c.models.some(m => /^HD-N3|^HD-RX3/.test(m)) ? 'N3xx・RX3xx・30xx系など' : 'RX・RXT・N5xx〜9xx系など';
  const mid = pairs.find(([c]) => c.id === 'H060518') || pairs[0];
  const body = `
<h1 class="h1">ダイニチ加湿器のフィルター、お手入れタイプと使い捨てタイプはいくら違う？</h1>
<p class="lead">ダイニチの加湿器は、同じ機種で2種類の気化フィルターが使えます。洗って最大5シーズン使う「お手入れタイプ（青）」と、3カ月ごとに捨てる「使い捨てタイプ（赤紫）」です。メーカー直販価格と、メーカーが示す交換のめやすだけを使って、総額を比べました。</p>
<h2 class="h2">計算の前提</h2>
<ul class="notes">
<li>価格はダイニチWebShopの税込価格（${fmtDate(ds.checkedAt)}確認）。</li>
<li>お手入れタイプ：1シーズン（6カ月、1日8時間運転）で月1回クエン酸洗浄した場合に最大5シーズン。洗浄しないと1シーズンもたないこともある、とメーカーは注記しています。</li>
<li>使い捨てタイプ：1個あたり3カ月（1日8時間運転）。2個入りで販売。</li>
<li>クエン酸の費用は含めていません。</li>
</ul>
<h2 class="h2">5シーズン使った場合の総額</h2>
<table class="tbl cmp">
<thead><tr><th>対象シリーズ</th><th>お手入れタイプ</th><th>使い捨てタイプ</th><th>差額</th></tr></thead>
<tbody>${pairs.map(([c, d]) => { const r = costs(c, d); return `<tr><td>${label(c)}</td><td><a href="${partUrl(c.id)}">${c.id}</a><br><span class="price">${yen(r.care)}</span></td><td><a href="${partUrl(d.id)}">${d.id}</a><br><span class="price">${yen(r.disp)}</span></td><td class="price">${yen(r.disp - r.care)}</td></tr>`; }).join('')}</tbody>
</table>
${buyBox(ds, pairs.flat().filter(Boolean), '比較したフィルターの購入先')}
<h2 class="h2">使う月数を変えるとどうなるか</h2>
<p>RX・RXT・N5xx〜9xx系（${mid[0].id} / ${mid[1].id}）で計算しました。</p>
<table class="tbl cmp">
<thead><tr><th>使い方</th><th>お手入れ</th><th>使い捨て</th><th>洗浄回数</th><th>洗浄1回あたりの差額</th></tr></thead>
<tbody>${scenarios.map(([mo, y]) => { const r = costs(mid[0], mid[1], y, mo); return `<tr><td>年${mo}カ月・${y}年</td><td class="price">${yen(r.care)}</td><td class="price">${yen(r.disp)}</td><td>${r.washes}回</td><td>${yen(Math.round((r.disp - r.care) / r.washes))}</td></tr>`; }).join('')}</tbody>
</table>
<h2 class="h2">どちらを選ぶか</h2>
<p>金額だけならお手入れタイプが大きく安くなります。ただしこの差は、月1回のクエン酸洗浄をきちんと続けた場合の話です。洗浄を忘れがちで、1〜2シーズンごとに買い替えているなら差は縮みます。</p>
<p>使い捨てタイプは、洗浄1回をおよそ数百円で外注しているのと同じです。つけ置きの手間とにおいの心配を減らしたい人、加湿器を使う月が短い人には十分に見合います。</p>
<p>どちらも同じ機種で使えるので、片方を使い切ったあとに切り替えることもできます。自分の機種で計算したい場合は、<a href="${makerUrl(ds)}">機種一覧</a>から型番のページを開くと、使用月数を変えて試算できます。</p>
<p class="src">出典：<a href="${esc(ds.maker.officialShop)}" rel="noopener" target="_blank">ダイニチWebShop 加湿器別売部品</a>（各部品ページの適用機種・交換めやすの記載）</p>`;
  return layout({
    title: 'ダイニチ加湿器フィルター お手入れタイプと使い捨てタイプの費用比較（5シーズン総額）',
    desc: 'ダイニチ加湿器の気化フィルター、お手入れタイプ（H060518等）と使い捨てタイプ（H060524等）を5シーズン使った総額で比較。メーカー直販価格と交換めやすから計算。',
    canonical: '/guide/dainichi-filter-cost/', ds, crumbs: [{ name: 'フィルター費用の比較' }], body,
  });
}

function dainichiLifeGuide(ds) {
  const U = '/guide/dainichi-filter-life/';
  const vapor = ds.parts.filter(p => p.kind === 'vapor');
  const cares = vapor.filter(p => p.type === 'care');
  const label = c => c.models.some(m => /^HD-(1500F|1800F|2400F|1[58]\d|24\d|PC|PN)/.test(m)) ? '大型（HD-152・PC・PNタイプなど）' : c.models.some(m => /^HD-LX|^HD-ELXC/.test(m)) ? 'LX・LXC・ELXCタイプ' : c.models.some(m => /^HD-N3|^HD-RX3/.test(m)) ? 'N3xx・RX3xx・30xx系など' : 'RX・RXT・ERXT・N5xx〜9xx系など';
  const others = ds.parts.filter(p => p.kind !== 'vapor');
  const body = `
<h1 class="h1">ダイニチ加湿器のフィルター交換時期｜お手入れタイプは最大5シーズン、使い捨ては3カ月</h1>
<p class="lead">ダイニチのハイブリッド式加湿器の気化フィルターには、洗って使う「お手入れタイプ（青）」と、洗わずに替える「使い捨てタイプ（赤紫）」の2種類があります。交換の時期はタイプでまったく違います。ダイニチ直営のWebShopに書かれている条件をそのまま整理しました。</p>

<h2 class="h2">交換のめやす</h2>
<table class="tbl freq">
<thead><tr><th>部品</th><th>交換のめやす</th><th>メーカーの前提条件</th></tr></thead>
<tbody>
<tr><th>抗菌気化フィルター<br><span class="sub">お手入れタイプ（青）</span></th><td><strong>最大5シーズン</strong></td><td>1シーズン6カ月・1日8時間運転・水道水の硬度50mg/L（全国平均）・<strong>月1回クエン酸洗浄</strong>した場合</td></tr>
<tr><th>カンタン取替えフィルター<br><span class="sub">使い捨てタイプ（赤紫）</span></th><td><strong>3カ月</strong></td><td>1日8時間運転・水道水の硬度50mg/Lの場合。洗浄は不要</td></tr>
<tr><th>抗菌エアフィルター・Ag+抗菌アタッチメント・トレイカバー・除菌フィルター</th><td>記載なし</td><td>販売ページに交換周期の記載はありません。取扱説明書で確認してください</td></tr>
</tbody></table>

<h2 class="h2">「最大5シーズン」は洗っている場合の話</h2>
<ul class="notes">
<li>お手入れタイプの5シーズンは、<strong>月に1回クエン酸で洗浄した場合</strong>の最大値です。クエン酸で洗わずに使い続けると寿命が短くなり、<strong>1シーズンに満たなくても交換が必要になる</strong>ことがあるとメーカーは書いています。</li>
<li>水道水の硬度が高い地域では、5シーズンより早くなることがあります。</li>
<li>めやすの期間内でも、汚れや水アカが落ちなくなったとき、傷みや型くずれがひどいときは交換します。</li>
<li>クエン酸洗浄の分量と手順は「<a href="/guide/dainichi-filter-citric-acid/">抗菌気化フィルターの洗い方</a>」にまとめています。</li>
<li>運転中にフィルターの上部が乾いているときは、クエン酸洗浄をします。何度洗っても上部が硬く乾いたままなら交換のサインです（ダイニチのよくある質問より）。</li>
</ul>

<h2 class="h2">機種別の部品番号と価格</h2>
<table class="tbl parts">
<thead><tr><th>対象</th><th>お手入れタイプ</th><th>使い捨てタイプ</th></tr></thead>
<tbody>${cares.map(c => { const d = ds.partById[c.pairId]; return `<tr><td>${esc(label(c))}<br><span class="sub">${c.models.length}機種</span></td><td><a class="pn" href="${partUrl(c.id)}">${c.id}</a><br><span class="price">${yen(c.price)}</span>${c.pack > 1 ? `<span class="sub">（${c.pack}個入り）</span>` : ''}</td><td>${d ? `<a class="pn" href="${partUrl(d.id)}">${d.id}</a><br><span class="price">${yen(d.price)}</span><span class="sub">（${d.pack}個入り）</span>` : '—'}</td></tr>`; }).join('')}</tbody>
</table>
<p class="sub">価格はダイニチWebShopの税込価格（${fmtDate(ds.checkedAt)}確認）。自分の型番に合う部品は、<a href="${makerUrl(ds)}">機種一覧</a>から型番のページを開くと確認できます。</p>
<p>お手入れタイプと使い捨てタイプで5シーズンの総額がいくら違うかは、「<a href="/guide/dainichi-filter-cost/">お手入れタイプと使い捨てタイプの費用比較</a>」で計算しています。</p>

<h2 class="h2">ほかの消耗品</h2>
<table class="tbl parts">
<thead><tr><th>部品番号</th><th>部品名</th><th>直販価格</th><th>適用機種</th></tr></thead>
<tbody>${others.map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a></td><td>${esc(p.name)}${p.typeLabel && p.kind === 'agatt' ? `（${esc(p.typeLabel)}）` : ''}${p.packLabel && !p.name.includes(p.packLabel) ? `<span class="sub">（${esc(p.packLabel)}）</span>` : ''}</td><td class="price">${yen(p.price)}</td><td>${p.models.length}機種</td></tr>`).join('')}</tbody>
</table>

<h2 class="h2">買うときの注意</h2>
<ul class="notes">
<li>ダイニチは、ダイニチ製を模した安価なコピー商品が出回っていると注意しています。純正品以外のフィルターを使うと規定の湿度まで上がらないことがあり、それが原因の不具合は<strong>保証期間内でも有償</strong>になります。</li>
<li>フィルターなどの消耗部品の保有期間は製造打ち切り後14年です。検索しても出てこない古い型式は、部品の供給が終わっている可能性があります。</li>
<li>型式は本体の側面または後面のシールに書かれています。末尾の「E3」「E6」なども含めて確認してください。</li>
</ul>

${buyBox(ds, [...vapor].sort((a, b) => b.models.length - a.models.length).slice(0, 6), '気化フィルターの購入先（使える機種が多い順）')}
<p class="src">出典：<a href="${esc(ds.maker.officialShop)}" rel="noopener" target="_blank">ダイニチWebShop 加湿器 別売部品</a>（各部品ページの適用機種・交換の期間の記載）、<a href="https://www.dainichi-net.co.jp/support/faq/hd/hd1504_2.html" rel="noopener" target="_blank">ダイニチ よくあるご質問（加湿器）</a>（${fmtDate(ds.checkedAt)}確認）</p>`;
  return layout({
    title: 'ダイニチ加湿器のフィルター交換時期｜お手入れタイプ最大5シーズン・使い捨て3カ月の条件',
    desc: 'ダイニチ加湿器の抗菌気化フィルター（お手入れタイプ）は最大5シーズン、カンタン取替えフィルター（使い捨て）は3カ月。メーカーの前提条件、交換のサイン、機種別の部品番号と直販価格をまとめました。',
    canonical: U, ds, crumbs: [{ name: 'ダイニチの交換時期' }], body,
  });
}

function dainichiCompatGuide(ds) {
  const U = '/guide/dainichi-filter-genuine-vs-compatible/';
  const SRC = 'https://www.dainichi-net.co.jp/products/mainichi-plus/46788/';
  const vapor = [...ds.parts].filter(p => p.kind === 'vapor').sort((a, b) => b.models.length - a.models.length);
  const body = `
<h1 class="h1">ダイニチ加湿器のフィルター、純正品と互換品の違い<span class="h1-sub">メーカーが挙げる4つの点と、Amazonで純正品を見分ける方法</span></h1>
<p class="lead">Amazonなどでは、ダイニチの気化フィルターと同じ形の「互換品」が純正品より安く売られています。ダイニチは公式サイトで、純正品と互換品を比べた試験の結果を公開しています。ここではその内容を要約し、純正品の部品番号と見分け方をまとめました。</p>

<h2 class="h2">純正品と互換品とは</h2>
<p>純正品はダイニチ工業が販売している気化フィルターです。互換品は、同じ機種に取り付けられるように他社が作ったものです。</p>

<h2 class="h2">ダイニチ公式が挙げている違い（要約）</h2>
<p class="sub">以下はダイニチ工業が自社で行った比較試験の結果として公開している内容です。カエドキで試験したものではありません。</p>
<ol class="notes">
<li><strong>加湿量</strong>：新品どうしで比べると、純正品は互換品（3メーカー）より加湿量が6〜9%程度多かったとしています。</li>
<li><strong>電気代</strong>：互換品では、純正品に比べて電気代が3カ月で500円以上、1シーズン（6カ月）で1,000円以上多くかかるというシミュレーション結果を示しています。</li>
<li><strong>クエン酸洗浄後の回復</strong>：6カ月洗わずに使ったあとクエン酸で洗った試験で、純正品は使い始めの性能まで戻り、互換品は約95%までだったとしています（ダイニチは月1回の洗浄を推奨）。</li>
<li><strong>保証</strong>：本体の3年保証について、互換品のフィルターを使ったことによる故障は保証の対象外になる場合があるとしています。</li>
</ol>
<p class="src">出典：<a href="${SRC}" rel="noopener" target="_blank">ダイニチ工業「加湿器の気化フィルター、純正品と互換品は何がちがう？ 純正品をおススメする理由。」</a>（2026/11/14確認）</p>

<h2 class="h2">Amazonで純正品を見分ける方法</h2>
<ul class="notes">
<li><strong>部品番号で確かめる</strong>：カエドキに載せているダイニチ純正の気化フィルターは、どれも「H0605」で始まる部品番号です（H060518 など）。純正品は商品名にこの番号が入っています。互換品の商品名にも純正の番号が「対応機種」として並ぶことがあるので、ブランド名（ダイニチ／Dainichi）と出品者もあわせて見ます。</li>
<li><strong>色で確かめる</strong>：ダイニチの気化フィルターは、お手入れタイプが青、使い捨てタイプ（カンタン取替えフィルター）が赤紫です（ダイニチWebShopの記載）。</li>
<li><strong>自分の機種に合う番号を先に調べる</strong>：機種ごとに使える部品番号が決まっています。<a href="${makerUrl(ds)}">ダイニチの機種一覧</a>から型番を選ぶと、合う純正品の番号が分かります。</li>
</ul>

${buyBox(ds, vapor.slice(0, 6), 'ダイニチ純正の気化フィルター（使える機種が多い順）', 'ボタンはAmazonの純正品の商品ページ、または部品番号での検索結果に移動します。')}

<h2 class="h2">あわせて読む</h2>
<ul class="notes">
<li><a href="/guide/dainichi-filter-cost/">お手入れタイプと使い捨てタイプ、どちらが安い？（5シーズンの総額）</a></li>
<li><a href="/compare/h060518-vs-h060524/">H060518 と H060524 の違い</a></li>
<li><a href="/guide/dainichi-filter-life/">ダイニチ加湿器のフィルター交換時期</a></li>
<li><a href="/guide/dainichi-filter-citric-acid/">お手入れタイプのクエン酸での洗い方</a></li>
</ul>`;
  return layout({
    title: 'ダイニチ加湿器のフィルター 純正品と互換品の違い｜メーカー公表の比較結果と純正品の見分け方',
    desc: 'ダイニチ加湿器の気化フィルターの純正品と互換品の違いを、ダイニチ公式の比較試験（加湿量・電気代・洗浄後の回復・保証）から要約。Amazonで純正品を見分ける方法と部品番号も。',
    canonical: U, ds, pr: true, crumbs: [{ name: 'ダイニチ 加湿器', url: makerUrl(ds) }, { name: '純正品と互換品の違い' }], body,
  });
}

function dainichiCareGuide(ds) {
  const U = '/guide/dainichi-filter-citric-acid/';
  const cares = ds.parts.filter(p => p.kind === 'vapor' && p.type === 'care');
  const body = `
<h1 class="h1">ダイニチ加湿器の抗菌気化フィルターの洗い方｜クエン酸は4Lに25g、つけ置き30分〜2時間</h1>
<p class="lead">ダイニチのお手入れタイプのフィルターが「最大5シーズン」もつのは、月1回クエン酸で洗った場合です。分量・時間・頻度を、ダイニチの取扱説明書と公式のよくある質問の記載どおりにまとめました。</p>

<h2 class="h2">洗う頻度</h2>
<table class="tbl freq">
<thead><tr><th>タイミング</th><th>やること</th></tr></thead>
<tbody>
<tr><th>給水のたび</th><td>タンクに少し水を入れて振り洗いし、新しい水道水に入れ替える</td></tr>
<tr><th>お手入れサイン（赤）が点滅したとき</th><td>抗菌気化フィルターを水洗いし、やわらかい布で汚れをふく。トレイも水洗い<br><span class="sub">サインは電源プラグを挿している時間が累計約2週間で点滅します</span></td></tr>
<tr><th>お手入れの2回に1回<br>（1カ月に1回程度）</th><td><strong>クエン酸で洗浄する</strong></td></tr>
<tr><th>吹き出す風が臭うとき</th><td>重曹（機種によっては指定の洗剤）で洗浄する</td></tr>
<tr><th>運転中にフィルターの上部が乾いているとき</th><td>クエン酸で洗浄する。くり返しても上部が硬く乾くなら交換</td></tr>
</tbody></table>
<p class="sub">使用時間が長い場合や、水道水の硬度が高い地域では、間隔を早めるようメーカーは案内しています。</p>

<h2 class="h2">クエン酸での洗い方（定期的に水アカを取る）</h2>
<ol class="steps">
<li>運転を止め、電源プラグを抜く。タンクを取り出し、トレイを引き出して抗菌気化フィルターを取り出す。</li>
<li>ぬるま湯（<strong>40℃以下</strong>）<strong>4.0L</strong>に、クエン酸を<strong>約25g（大さじ2杯半）</strong>溶かす。</li>
<li>抗菌気化フィルターを<strong>約30分〜2時間</strong>つけ置きする。水アカが取れにくいときは長め（最長2時間）に。</li>
<li>水道水でしっかりすすぐ（<strong>目安2分以上</strong>）。</li>
<li>フィルター・トレイ・タンクを本体に戻し、お手入れリセットボタンを「ピー」と鳴るまで約3秒押す。</li>
</ol>

<h2 class="h2">臭いが気になるとき</h2>
<p>吹き出す風が臭うときは、ぬるま湯4.0Lに<strong>重曹 約150g</strong>を溶かし、<strong>約60分</strong>つけ置きしてから2分以上すすぎます（HD-LXシリーズなどの取扱説明書の記載）。</p>
<p class="sub">古い機種（HD-5017E5など）の取扱説明書では、臭いのときは重曹ではなく指定の洗剤（花王「ワイドマジックリン」を4.0Lあたり約36g・約60分）となっています。お使いの機種の取扱説明書を確認してください。</p>

<h2 class="h2">やってはいけないこと</h2>
<ul class="notes">
<li><strong>クエン酸と重曹（または洗剤）を一緒に入れない。</strong></li>
<li>塩素系・酸性タイプの洗剤は使わない。有毒ガスが発生するおそれがあります。</li>
<li>40℃以上のお湯は使わない。部品が壊れる原因になります。</li>
<li>クエン酸を濃くしすぎない。濃度が高いと部品破損の原因になります。</li>
<li>フィルターに強い力を加えない。破れるおそれがあります。</li>
<li>すすぎが足りないと洗剤の成分が残り、臭いや故障の原因になります。</li>
<li>タンクキャップのAg+抗菌アタッチメントEXはクエン酸で洗わない（HD-LXシリーズの取扱説明書）。</li>
<li>フィルターを外したまま運転しない。</li>
</ul>

<h2 class="h2">洗っても戻らないときは交換</h2>
<p>くり返しクエン酸で洗っても上部が硬く乾く、汚れや水アカが落ちない、傷みや型くずれがひどいときは交換します。洗うのが面倒なら、洗浄不要の使い捨てタイプ（1個3カ月）に切り替える方法もあります。</p>
<table class="tbl parts">
<thead><tr><th>お手入れタイプ</th><th>直販価格</th><th>適用機種</th></tr></thead>
<tbody>${cares.map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a>${p.pack > 1 ? `<span class="sub">（${p.pack}個入り）</span>` : ''}</td><td class="price">${yen(p.price)}</td><td>${p.models.length}機種</td></tr>`).join('')}</tbody>
</table>
<p>交換時期の条件は「<a href="/guide/dainichi-filter-life/">ダイニチ加湿器のフィルター交換時期</a>」、お手入れタイプと使い捨てタイプの5シーズンの費用差は「<a href="/guide/dainichi-filter-cost/">費用比較</a>」にまとめています。自分の機種の部品番号は<a href="${makerUrl(ds)}">機種一覧</a>から確認できます。</p>

${buyBox(ds, [...cares].sort((a, b) => b.models.length - a.models.length).slice(0, 4), 'お手入れタイプの気化フィルター（交換用）', '洗っても汚れやにおいが取れなくなったら交換します。')}
<p class="src">出典：<a href="https://www.dainichi-net.co.jp/uploads/manual/humidifier/hd-lx1022_1222.pdf" rel="noopener" target="_blank">HD-LX1022・LX1222 取扱説明書</a>、<a href="https://www.dainichi-net.co.jp/uploads/manual/humidifier/hd5017e5.pdf" rel="noopener" target="_blank">HD-5017E5 取扱説明書</a>、<a href="https://www.dainichi-net.co.jp/support/faq/hd/hd1206_1.html" rel="noopener" target="_blank">ダイニチ よくあるご質問（定期的に水アカを取る）</a>、<a href="https://www.dainichi-net.co.jp/support/faq/hd/hd222.html" rel="noopener" target="_blank">同（お手入れサインが点滅している）</a>（2026/11/01確認）</p>`;
  return layout({
    title: 'ダイニチ加湿器のフィルターの洗い方｜クエン酸4Lに25g・30分〜2時間、重曹の分量と注意点',
    desc: 'ダイニチ加湿器の抗菌気化フィルターのクエン酸洗浄。ぬるま湯4Lにクエン酸約25g（大さじ2杯半）で30分〜2時間、臭いは重曹約150gで約60分。頻度、やってはいけないこと、交換の目安を取扱説明書からまとめました。',
    canonical: U, ds, crumbs: [{ name: 'ダイニチのフィルターの洗い方' }], body,
  });
}

// ---------- メーカー別の交換時期ガイド（データセットの公式データから生成） ----------
const LIFE_GUIDES = {
  'panasonic-humidifier': {
    url: '/guide/panasonic-humidifier-filter-life/',
    name: 'パナソニック加湿機の交換時期',
    h1: 'パナソニック加湿機のフィルター交換時期と品番一覧',
    title: 'パナソニック加湿機のフィルター交換時期｜約10年・約4シーズン・約1シーズンの品番一覧',
    costText: '加湿フィルターは機種ごとに使える品番が決まっているため、好きなものを選べるわけではありません。自分の機種のフィルターが、年にいくらくらいかかるかの参考にしてください。',
    costNote: '交換めやすは1日8時間運転した場合の目安で、使い方や水質によって変わります。',
    desc: 'パナソニック加湿機（FE-KX・FE-KF・FE-KXなど）の加湿フィルター・クリーニングフィルター・除菌剤の交換めやすと品番、1か月あたりの費用を、パナソニック公式の別売品資料からまとめました。',
    lead: 'パナソニックの加湿機の加湿フィルターは、品番によって交換のめやすが「約10年」「約4シーズン」「約1シーズン」と大きく違います。自分の機種のフィルターがどれかを、パナソニック公式の別売品資料の品番・価格・交換のめやすから確認できるように一覧にしました。',
    cost: true,
  },
  panasonic: {
    url: '/guide/panasonic-airpurifier-filter-life/',
    name: 'パナソニック空気清浄機の交換時期',
    h1: 'パナソニック加湿空気清浄機のフィルター交換時期と品番一覧',
    title: 'パナソニック加湿空気清浄機のフィルター交換時期｜加湿・集じん・脱臭フィルターの品番一覧',
    desc: 'パナソニック加湿空気清浄機（F-VXシリーズなど）の加湿フィルター・集じんフィルター・脱臭フィルターの交換めやすと品番・価格を、パナソニック公式カタログからまとめました。',
    lead: 'パナソニックの加湿空気清浄機の加湿・集じん・脱臭フィルターの交換めやすと品番を、パナソニック公式カタログの記載から一覧にしました。交換めやすの条件（1日の運転時間など）もあわせて載せています。',
  },
  daikin: {
    url: '/guide/daikin-airpurifier-filter-life/',
    name: 'ダイキン空気清浄機の交換時期',
    h1: 'ダイキン空気清浄機のフィルター交換時期と品番一覧',
    title: 'ダイキン空気清浄機のフィルター交換時期｜メーカーが公表している交換めやすと品番一覧',
    desc: 'ダイキン空気清浄機（MCK・ACKシリーズなど）の集じんフィルター・脱臭フィルター・加湿フィルター・ストリーマユニットなどの交換めやすと品番・価格を、ダイキン公式の情報からまとめました。',
    lead: 'ダイキンの空気清浄機の交換部品について、ダイキン公式通販と公式製品ページで交換めやすが公表されているものと、公表されていないもの（取扱説明書で確認が必要なもの）を分けて一覧にしました。',
  },
  cleansui: {
    url: '/guide/cleansui-cartridge-life/',
    name: 'クリンスイの交換時期',
    h1: 'クリンスイ浄水器のカートリッジ交換時期と品番一覧',
    title: 'クリンスイ浄水器のカートリッジ交換時期｜約3か月・約6か月・約1年の品番一覧',
    desc: 'クリンスイ浄水器（ポット型・蛇口直結型など）の交換用浄水カートリッジの交換めやすと品番・価格を、クリンスイ公式オンラインストアの記載からまとめました。',
    lead: 'クリンスイの浄水器の交換用カートリッジは、品番によって交換めやすが違います。クリンスイ公式オンラインストアの記載をもとに、交換めやすと品番・価格を一覧にしました。使用量や水質によって変わるため、めやすとして見てください。',
  },
};
Object.assign(LIFE_GUIDES, {
  'sharp-humidifier': {
    url: '/guide/sharp-humidifier-filter-life/',
    name: 'シャープ加湿機の交換時期',
    h1: 'シャープ加湿機のフィルター交換時期と品番一覧',
    title: 'シャープ加湿機（HV-シリーズ）のフィルター交換時期｜1シーズン・3シーズン・8シーズンの品番一覧',
    desc: 'シャープの加湿機（HV-シリーズ）の加湿フィルター・Ag+イオンカートリッジ・プラズマクラスターイオン発生ユニットの交換めやすと品番、1か月あたりの費用を、シャープ公式の別売オプション品ページからまとめました。',
    lead: 'シャープの加湿機（HV-シリーズ）の加湿フィルターは、品番によって交換めやすが「1シーズン」「3シーズン」「8シーズン」と違います。シャープ公式の別売オプション品ページの品番・価格・交換めやすを一覧にしました。',
    cost: true,
  },
  'sharp-heater': {
    url: '/guide/sharp-heater-filter-life/',
    name: 'シャープ加湿ファンヒーターの交換時期',
    h1: 'シャープ加湿セラミックファンヒーターのフィルター交換時期と品番一覧',
    title: 'シャープ加湿セラミックファンヒーターのフィルター交換時期｜加湿・脱臭フィルターの品番一覧',
    desc: 'シャープの加湿セラミックファンヒーター（HX-シリーズ）の加湿フィルター・脱臭フィルター・Ag+イオンカートリッジの交換めやすと品番、1か月あたりの費用を、シャープ公式の別売オプション品ページからまとめました。',
    lead: 'シャープの加湿セラミックファンヒーター（HX-シリーズ）の加湿フィルター・脱臭フィルター・Ag+イオンカートリッジの交換めやすと品番を、シャープ公式の別売オプション品ページの記載から一覧にしました。',
    cost: true,
  },
  'panasonic-water': {
    url: '/guide/panasonic-water-cartridge-life/',
    name: 'パナソニック浄水器の交換時期',
    h1: 'パナソニック浄水器・アルカリイオン整水器のカートリッジ交換時期と品番一覧',
    title: 'パナソニック浄水器・整水器のカートリッジ交換時期｜4か月・6か月・1年・2年の品番一覧',
    desc: 'パナソニックの浄水器（蛇口直結型・ポット型・据置型・ビルトイン型）とアルカリイオン整水器・還元水素水生成器の交換用カートリッジの交換目安と品番、1か月あたりの費用を、パナソニック公式の交換用カートリッジ対応一覧表（2025年4月現在）からまとめました。',
    lead: 'パナソニックの浄水器・アルカリイオン整水器のカートリッジは、品番によって交換目安が4か月・6か月・1年・2年と違います。パナソニック公式の交換用カートリッジ対応一覧表の品番・メーカー希望小売価格・交換目安を一覧にしました。',
    cost: true,
  },
  dyson: {
    url: '/guide/dyson-filter-battery-life/',
    name: 'ダイソンの交換時期',
    h1: 'ダイソンのフィルター・バッテリー交換時期と品番一覧',
    title: 'ダイソンのフィルター・バッテリー交換時期｜空気清浄機・掃除機の品番一覧',
    desc: 'ダイソンの空気清浄機のフィルターと、コードレス掃除機のフィルター・バッテリーの交換の目安と品番・価格を、ダイソン公式の交換用パーツページとよくある質問からまとめました。',
    lead: 'ダイソンは、空気清浄機のフィルターは本体やアプリが交換時期を知らせ、掃除機のフィルターは洗って使うとしています。バッテリーは運転時間が短くなったときが交換の目安です。ダイソン公式の情報から、交換の目安と品番を一覧にしました。',
  },
});
// 取扱説明書から作ったガイド（2026-12-21）への入口。機種ページは該当する部品がある機種だけ、メーカー一覧ページは常に出す
const extraGuideLink = (ds, ps) => {
  if (ds.maker.id === 'sharp-fridge' && (!ps || ps.some(p => p.name === '調節あし'))) return '<p>ドアが下がった・本体が傾くときの調節あしの調整は → <a href="/guide/sharp-fridge-door-adjust/">冷蔵庫のドアの調整と調節あしの部品番号</a></p>';
  if (ds.maker.id === 'sharp-healsio' && (!ps || ps.some(p => p.kind === 'wtank'))) return '<p>水タンクは本体色で部品番号が違うことがあります。→ <a href="/guide/healsio-water-tank/">ヘルシオの水タンクの選び方とお手入れ</a></p>';
  return '';
};
const guideLink = ds => { const g = LIFE_GUIDES[ds.maker.id]; return g ? `<p>${esc(ds.maker.name)}の${esc(ds.maker.category)}の交換時期をまとめて見るなら → <a href="${g.url}">${esc(g.h1)}</a></p>` : ''; };

function lifeGuide(ds) {
  const g = LIFE_GUIDES[ds.maker.id];
  const parts = ds.parts.filter(p => !p.shared);
  const kinds = [...new Set(parts.map(p => p.kind))].sort((a, b) => KINDS[a].order - KINDS[b].order);
  const pn = p => `<a class="pn" href="${partUrl(p.id)}">${p.id}</a>`;
  const top = (xs, n) => { const ys = [...xs].sort((a, b) => b.models.length - a.models.length); return ys.slice(0, n).map(p => `${pn(p)}${p.price ? ` <span class="sub">${yen(p.price)}${p.packLabel ? `（${esc(p.packLabel)}）` : ''}</span>` : ''}`).join('<br>') + (ys.length > n ? `<br><span class="sub">ほか${ys.length - n}点</span>` : ''); };
  const rows = kinds.flatMap(k => { const xs = parts.filter(p => p.kind === k); return [...new Set(xs.map(lifeLabel))].sort((a, b) => (a === '取扱説明書で確認') - (b === '取扱説明書で確認') || lifeMonths(xs.find(p => lifeLabel(p) === a).life) - lifeMonths(xs.find(p => lifeLabel(p) === b).life)).map(l => [k, l, xs.filter(p => lifeLabel(p) === l)]); });
  const notes = [];
  for (const [k, l, xs] of rows) for (const n of new Set(xs.filter(p => p.life || !ds.guideNotesLifeOnly).map(p => p.lifeNote).filter(Boolean))) { const ids = xs.filter(p => p.lifeNote === n); notes.push(`<li><strong>${esc(KINDS[k].label)}（${esc(l)}）</strong>${ids.length <= 3 ? `：${ids.map(p => p.id).join('・')}` : ''}<br>${esc(n)}</li>`); }
  const costRows = g.cost ? parts.filter(p => p.life && p.price && p.pack === 1 && !p.packLifeUnknown && ['month', 'season', 'year'].includes(p.life.unit)).map(p => ({ p, m: lifeMonths(p.life) })).sort((a, b) => a.p.price / a.m - b.p.price / b.m) : [];
  const groups = groupBySeries(ds, ds.modelList);
  const pk = (ds.primaryKinds || kinds).filter(k => kinds.includes(k)).slice(0, 3);
  const seriesCell = (gr, k) => { const cnt = {}; gr.models.flatMap(m => m.parts).filter(id => ds.partById[id] && ds.partById[id].kind === k).forEach(id => { cnt[id] = (cnt[id] || 0) + 1; }); const xs = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); return xs.length ? xs.slice(0, 3).map(id => `<a href="${partUrl(id)}">${id}</a><br><span class="sub">${esc(lifeLabel(ds.partById[id]))}</span>`).join('<br>') + (xs.length > 3 ? `<br><span class="sub">ほか${xs.length - 3}点</span>` : '') : '—'; };
  const body = `
<h1 class="h1">${esc(g.h1)}</h1>
<p class="lead">${esc(g.lead)}</p>

<h2 class="h2">交換のめやす（部品の種類別）</h2>
<table class="tbl freq">
<thead><tr><th>部品</th><th>交換のめやす</th><th>品番（適用機種の多い順）</th></tr></thead>
<tbody>${rows.map(([k, l, xs]) => `<tr><th>${esc(KINDS[k].label)}</th><td>${esc(l)}</td><td>${top(xs, 5)}</td></tr>`).join('')}</tbody>
</table>
<p class="sub">価格は${esc(ds.priceLabel || 'メーカー公式の価格')}（${esc(ds.sourceName)}の記載）で、Amazonの価格は出品者によって変わります。「取扱説明書で確認」は、公式の資料に交換めやすの記載がない部品です。</p>
${costRows.length ? `
<h2 class="h2">1か月あたりの費用（参考）</h2>
<p>${esc(ds.priceLabel || '公式の価格')}を、交換めやすの月数で割った金額です。${esc(g.costText || '交換用の部品は機種ごとに使える品番が決まっているため、好きなものを選べるわけではありません。自分の機種の部品が、年にいくらくらいかかるかの参考にしてください。')}</p>
<table class="tbl parts">
<thead><tr><th>品番</th><th>種類</th><th>価格</th><th>交換めやす</th><th>1か月あたり</th></tr></thead>
<tbody>${costRows.map(({ p, m }) => `<tr><td>${pn(p)}</td><td>${esc(KINDS[p.kind].label)}</td><td class="price">${yen(p.price)}</td><td>${esc(p.life.label)}</td><td class="price">約${yen(Math.round(p.price / m))}</td></tr>`).join('')}</tbody>
</table>
<p class="sub">1か月あたり＝価格÷交換めやすの月数（1シーズン＝約6か月）。${esc(g.costNote || '交換めやすは公式資料の記載で、使い方によって変わります。')}</p>` : ''}

<h2 class="h2">交換めやすの条件（公式の記載）</h2>
<ul class="notes">${notes.join('')}</ul>

<h2 class="h2">シリーズ別の主な品番</h2>
<table class="tbl sg">
<thead><tr><th>シリーズ</th>${pk.map(k => `<th>${esc(KINDS[k].label)}</th>`).join('')}</tr></thead>
<tbody>${groups.map(gr => `<tr><td><a href="${makerUrl(ds)}#s-${gr.key}">${esc(gr.name)}</a><br><span class="sub">${gr.models.length <= 6 ? gr.models.map(m => m.id).join('、') : `${gr.models.slice(0, 4).map(m => m.id).join('、')} ほか${gr.models.length - 4}機種`}</span></td>${pk.map(k => `<td>${seriesCell(gr, k)}</td>`).join('')}</tr>`).join('')}</tbody>
</table>
<p>自分の機種の品番は、<a href="${makerUrl(ds)}">${esc(ds.maker.name)} ${esc(ds.maker.category)}の機種一覧</a>から形名のページを開くと確認できます。型番の場所は「<a href="/guide/find-model-number/">型番の確認方法</a>」にまとめています。</p>
${buyBox(ds, topPartsOf(ds, 6), 'よく使われる交換部品（使える機種が多い順）')}
<p class="src">出典：<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>（品番・価格・交換めやす）。${fmtDate(ds.checkedAt)}確認</p>`;
  return layout({ title: g.title, desc: g.desc, canonical: g.url, ds, crumbs: [{ name: g.name }], body });
}

// ---------- 部品の選び方ガイド（データセットの公式データから生成） ----------
const PICK_GUIDES = {
  'sharp-tv': { url: '/guide/aquos-remote/', h1: 'AQUOSの純正リモコンの品番と違い（対応機種数つき）' },
  'sharp-fax': { url: '/guide/sharp-fax-ink-ribbon/', h1: 'シャープFAXのインクリボンの品番と1mあたりの価格' },
};
const pickGuideLink = ds => { const g = PICK_GUIDES[ds.maker.id]; return g ? `<p>品番の違いをまとめて見るなら → <a href="${g.url}">${esc(g.h1)}</a></p>` : ''; };
const eolMark = p => /生産終了/.test(p.stockNote || '') ? '<br><span class="sub">生産終了</span>' : '';
const cleanLabel = p => (p.typeLabel || '').replace(/、?生産終了[^、。]*/g, '').replace(/^オープン価格。?/, '').trim();

function aquosRemoteGuide(ds) {
  const g = PICK_GUIDES['sharp-tv'];
  const remotes = ds.parts.filter(p => p.kind === 'remote' && !p.shared);
  const named = remotes.filter(p => /^AN-/.test(p.id)).sort((a, b) => b.models.length - a.models.length);
  const bundled = remotes.filter(p => !/^AN-/.test(p.id));
  const body = `
<h1 class="h1">${esc(g.h1)}</h1>
<p class="lead">シャープの液晶テレビAQUOSで使えるリモコンは、シャープ公式の「AQUOS 動作確認情報」で、別売の「AQUOS純正リモコン」（AN-で始まる品番）と、機種ごとの「付属品／付属同等品のリモコン」（10桁の部品番号）に分かれて載っています。品番ごとの説明と、使える機種の数を一覧にしました。</p>

<h2 class="h2">AQUOS純正リモコン（別売品）</h2>
<table class="tbl parts">
<thead><tr><th>品番</th><th>公式の説明</th><th>使える機種</th><th>購入先</th></tr></thead>
<tbody>${named.map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a>${eolMark(p)}</td><td>${esc(cleanLabel(p)) || '—'}</td><td>${p.models.length}機種</td><td>${amzBtn(ds, p)}</td></tr>`).join('')}</tbody>
</table>
<p class="sub">「使える機種」は、シャープ公式の動作確認情報にその品番が載っている機種の数です。「生産終了」はシャープ公式ページの表示です。</p>

<h2 class="h2">付属品／付属同等品のリモコン</h2>
<p>テレビに付いていたリモコンと同じもの（または同等品）は、機種ごとに10桁の部品番号が決まっています。公式の動作確認情報には${bundled.length}種類が載っています。自分のテレビの部品番号は、<a href="${makerUrl(ds)}">AQUOSの機種一覧</a>から形名のページを開くと確認できます。</p>
<p>公式の説明が付いているものの例：</p>
<ul class="notes">${bundled.filter(p => cleanLabel(p)).slice(0, 8).map(p => `<li><a class="pn" href="${partUrl(p.id)}">${p.id}</a>：${esc(cleanLabel(p))}（${p.models.length}機種）</li>`).join('')}</ul>
<p>形名の場所がわからないときは「<a href="/guide/find-model-number/">型番の確認方法</a>」を見てください。</p>
<p class="src">出典：<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>。${fmtDate(ds.checkedAt)}確認</p>`;
  return layout({ title: 'AQUOSの純正リモコンの品番一覧｜AN-52RC5・AN-37RC2などの違いと対応機種数', desc: 'シャープの液晶テレビAQUOSの純正リモコン（AN-52RC5・AN-37RC1・AN-58RC1など）の違いと、それぞれが使える機種の数を、シャープ公式の動作確認情報からまとめました。付属品・付属同等品のリモコンの部品番号の探し方も載せています。', canonical: g.url, ds, crumbs: [{ name: 'AQUOSリモコンの品番' }], body });
}

function faxInkGuide(ds) {
  const g = PICK_GUIDES['sharp-fax'];
  const inks = ds.parts.filter(p => p.kind === 'ink' && !p.shared).map(p => {
    const len = +((p.name.match(/1本(\d+)m/) || [])[1] || 0); const n = +((p.name.match(/(\d+)本入/) || [])[1] || 1);
    return { p, len, n, perM: len && p.price ? p.price / (len * n) : null };
  }).sort((a, b) => b.p.models.length - a.p.models.length);
  const gearNote = (inks.find(x => /ギア/.test(x.p.typeLabel || '')) || {}).p;
  const body = `
<h1 class="h1">${esc(g.h1)}</h1>
<p class="lead">シャープのFAX（UX-シリーズ）のインクリボン・インクカートリッジの品番を、シャープ公式の別売オプション品ページの記載から一覧にしました。インクリボンは、希望小売価格を長さ（1本の長さ×本数）で割った「1mあたりの価格」も載せています。</p>

<h2 class="h2">インクリボン・インクの品番一覧</h2>
<table class="tbl parts">
<thead><tr><th>品番</th><th>内容</th><th>希望小売価格</th><th>1mあたり</th><th>使える機種</th><th>購入先</th></tr></thead>
<tbody>${inks.map(({ p, perM }) => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a>${eolMark(p)}</td><td>${esc(p.name)}</td><td class="price">${p.price ? yen(p.price) : '—'}</td><td class="price">${perM ? `約${perM.toFixed(1)}円` : '—'}</td><td>${p.models.length}機種</td><td>${amzBtn(ds, p)}</td></tr>`).join('')}</tbody>
</table>
<p class="sub">1mあたり＝希望小売価格÷（1本の長さ×本数）。インクカートリッジは長さの記載がないため「—」です。機種によって使える品番が決まっているので、自分の機種の品番は<a href="${makerUrl(ds)}">FAXの機種一覧</a>から形名のページで確認してください。</p>
${gearNote ? `<h2 class="h2">ギア付きタイプについて（公式の記載）</h2><p>${esc(gearNote.id)}：${esc(cleanLabel(gearNote))}</p>` : ''}
<p class="src">出典：<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>（品番・価格）。${fmtDate(ds.checkedAt)}確認</p>`;
  return layout({ title: 'シャープFAXのインクリボン品番一覧｜UXNR9G・UXNR5A4などの1mあたりの価格と対応機種数', desc: 'シャープのFAX（UX-シリーズ）のインクリボン（UXNR9G・UXNR5A4・UXNR2A4など）とインクカートリッジの品番・希望小売価格・1mあたりの価格・使える機種の数を、シャープ公式の別売オプション品ページからまとめました。', canonical: g.url, ds, crumbs: [{ name: 'FAXインクリボンの品番' }], body });
}

function sharpScheduleGuide(ds) {
  const order = ['pre', 'humidpre', 'ag', 'combo', 'set', 'humid', 'dust', 'deo', 'ion'];
  const byKind = order.map(k => [k, ds.parts.filter(p => p.kind === k)]).filter(([, xs]) => xs.length);
  const top = (xs, n) => { const ys = [...xs].sort((a, b) => b.models.length - a.models.length); return ys.slice(0, n).map(p => `<a class="pn" href="${partUrl(p.id)}">${p.id}</a>`).join('<br>') + (ys.length > n ? `<br><span class="sub">ほか${ys.length - n}点</span>` : ''); };
  const lifeRows = byKind.flatMap(([k, xs]) => [...new Set(xs.map(lifeLabel))].sort((a, b) => (a === '取扱説明書で確認') - (b === '取扱説明書で確認')).map(l => [k, l, xs.filter(p => lifeLabel(p) === l)]));
  const groups = groupBySeries(ds, ds.modelList);
  const body = `
<h1 class="h1">シャープ加湿空気清浄機のフィルター交換時期一覧</h1>
<p class="lead">シャープの加湿空気清浄機には、毎月替えるもの、毎年替えるもの、約10年もつものが混在しています。「フィルターを替えたい」と思ったときに、まず何を買えばいいかを、シャープ公式の別売品データと取扱説明書の記載から整理しました。</p>

<h2 class="h2">交換のめやす（部品の種類別）</h2>
<table class="tbl freq">
<thead><tr><th>部品</th><th>交換のめやす</th><th>品番</th></tr></thead>
<tbody>${lifeRows.map(([k, l, xs]) => `<tr><th>${esc(KINDS[k].label)}</th><td>${esc(l)}</td><td>${top(xs, 5)}</td></tr>`).join('')}</tbody>
</table>
<p class="sub">加湿フィルターは機種によって「約5年」（FZ-H40MF）のものがあります。「取扱説明書で確認」は、公式の別売品ページに交換めやすの記載がなく、まだ取扱説明書で確かめていない部品です。品番は適用機種の多い順に5点まで表示しています。</p>

<h2 class="h2">「ニオイがする」「加湿が弱い」ときに先に見るもの</h2>
<ul class="notes">
<li><strong>Ag+イオンカートリッジ</strong>は約1年で交換です。付けなくても加湿はできますが、ヌメリやニオイを抑える効果がなくなります。毎年の冬の前に替えるのが目安です。</li>
<li><strong>加湿フィルター</strong>の約10年は、1日8時間運転で加湿能力が半分になるまでの目安です。水アカが落ちない、ニオイが取れないときは早めに替えます。</li>
<li><strong>集じん・脱臭フィルター</strong>の約10年は、タバコ5本分を毎日吸い込んだ場合の目安です。10本なら約5年。ニオイの強い環境ではもっと早くなります。</li>
<li><strong>使い捨てプレフィルター</strong>は月1回。6枚入りで約半年分です。</li>
</ul>

<h2 class="h2">シリーズ別の主な品番</h2>
<table class="tbl sg">
<thead><tr><th>シリーズ</th><th>加湿</th><th>集じん</th><th>脱臭</th></tr></thead>
<tbody>${groups.map(g => {
  const ids = k => { const cnt = {}; g.models.flatMap(m => m.parts).filter(id => ds.partById[id].kind === k || (k === 'dust' && ['combo', 'set'].includes(ds.partById[id].kind))).forEach(id => { cnt[id] = (cnt[id] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); };
  const cell = k => { const xs = ids(k); return xs.slice(0, 3).map(id => `<a href="${partUrl(id)}">${id}</a>`).join('<br>') + (xs.length > 3 ? `<br><span class="sub">ほか${xs.length - 3}点</span>` : ''); };
  const cell0 = k => cell(k) || (k === 'deo' && ids('dust').some(id => ['combo', 'set'].includes(ds.partById[id].kind)) ? '<span class="sub">一体型・セット</span>' : '—');
  return `<tr><td><a href="${makerUrl(ds)}#s-${g.key}">${esc(g.name)}</a><br><span class="sub">${g.models.length <= 6 ? g.models.map(m => m.id).join('、') : `${g.models.slice(0, 4).map(m => m.id).join('、')} ほか${g.models.length - 4}機種`}</span></td><td>${cell0('humid')}</td><td>${cell0('dust')}</td><td>${cell0('deo')}</td></tr>`;
}).join('')}</tbody>
</table>
<p>自分の機種の品番は、<a href="${makerUrl(ds)}">機種一覧</a>から形名のページを開くと一覧で確認できます。</p>
<p>加湿フィルターを洗う手順と分量は「<a href="/guide/sharp-humidifier-filter-care/">加湿フィルターの洗い方（クエン酸・重曹）</a>」にまとめています。</p>
${buyBox(ds, topPartsOf(ds, 6), 'よく使われる交換フィルター（使える機種が多い順）')}
<p class="src">出典：<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>（品番・適用機種）、各機種の取扱説明書（交換のめやす）。${fmtDate(ds.checkedAt)}確認</p>`;
  return layout({
    title: 'シャープ加湿空気清浄機のフィルター交換時期一覧｜毎月・毎年・10年ごとに替えるもの',
    desc: 'シャープ加湿空気清浄機（KI・KCシリーズ）の加湿フィルター・集じんフィルター・脱臭フィルター・Ag+イオンカートリッジ・プレフィルターの交換時期と品番を公式データと取扱説明書から一覧化。',
    canonical: '/guide/sharp-filter-schedule/', ds, crumbs: [{ name: 'シャープの交換時期' }], body,
  });
}

// ── 取扱説明書の記載から作るガイド（2026-12-21）。書くのは data-src/part-notes.json に載せ済みの取扱説明書の記載（ページ番号つき）と、部品データベースの事実だけ
const noteLi = (it, model) => `<li><strong>${esc(it.h)}</strong><br>${esc(it.t)}${it.p ? `<span class="sub">（${esc(model)} 取扱説明書 ${esc(it.p)}ページ）</span>` : '<span class="sub">（シャープ公式の別売品ページ）</span>'}</li>`;
const partRow = (ds, p) => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a></td><td>${esc(p.typeLabel || '—')}</td><td>${p.models.length}機種<br><span class="sub">${esc(p.models.slice(0, 3).join('・'))}${p.models.length > 3 ? ' ほか' : ''}</span></td></tr>`;
function fridgeDoorGuide(ds) {
  const U = '/guide/sharp-fridge-door-adjust/';
  const A = PART_NOTES['2013010056'], B = PART_NOTES['2013010082'];
  const legs = ds.parts.filter(p => p.name === '調節あし').sort((a, b) => b.models.length - a.models.length);
  const body = `
<h1 class="h1">シャープ冷蔵庫のドアが下がる・傾くとき：調節あしの調整と部品番号</h1>
<p class="lead">シャープ冷蔵庫の取扱説明書（${esc(A.manual.model)}・${esc(B.manual.model)}）に書かれている「調節あし（調節脚）」の使い方と、交換用の調節あしの部品番号をまとめました。機種によって手順の細部が違うことがあるので、お使いの機種の取扱説明書もあわせて確認してください。</p>
<h2 class="h2">ドアが下がったとき（${esc(A.manual.model)} の取扱説明書）</h2>
<ul class="notes">${A.items.filter(i => i.p).map(i => noteLi(i, A.manual.model)).join('')}</ul>
<h2 class="h2">設置・ドアの調整・移動（${esc(B.manual.model)} の取扱説明書）</h2>
<ul class="notes">${B.items.filter(i => i.p).map(i => noteLi(i, B.manual.model)).join('')}</ul>
<h2 class="h2">交換用の調節あしの部品番号（${legs.length}点）</h2>
<p>シャープ公式の別売オプション品に「調節あし」として載っている部品です。備考に「左右共通」とあるものは、左右どちらの脚にも同じ部品番号を使います。本体色や左右で部品番号が分かれているものもあります。</p>
<div class="tbl-wrap"><table class="tbl parts"><thead><tr><th>部品番号</th><th>公式の備考</th><th>使える機種</th></tr></thead><tbody>${legs.map(p => partRow(ds, p)).join('')}</tbody></table></div>
<p>自分の機種の部品番号は、<a href="${makerUrl(ds)}">冷蔵庫の機種一覧</a>から形名のページを開くと確認できます。形名は${esc(ds.maker.modelLabelHint.replace(/^形名は/, ''))}</p>
<p class="src">出典：<a href="${esc(A.manual.url)}" rel="noopener" target="_blank">${esc(A.manual.model)} 取扱説明書</a>（${fmtDate(A.manual.checked)}確認）・<a href="${esc(B.manual.url)}" rel="noopener" target="_blank">${esc(B.manual.model)} 取扱説明書</a>（${fmtDate(B.manual.checked)}確認）・<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>（${fmtDate(ds.checkedAt)}確認）</p>`;
  return layout({
    title: 'シャープ冷蔵庫のドアが下がる・傾くとき｜調節あしの調整方法と部品番号',
    desc: `シャープ冷蔵庫のドアが下がったときの調節あし（調節脚）の調整を、取扱説明書（${A.manual.model}・${B.manual.model}）の記載から。交換用の調節あし${legs.length}点の部品番号と使える機種も。`,
    canonical: U, ds, crumbs: [{ name: 'ドアの調整と調節あし' }], body,
  });
}
function healsioTankGuide(ds) {
  const U = '/guide/healsio-water-tank/';
  const N = PART_NOTES['3504210016'];
  const tanks = ds.parts.filter(p => p.kind === 'wtank');
  const seriesOf = m => (ds.series || []).find(s => new RegExp(s.re).test(m));
  const groups = (ds.series || []).map(s => [s, tanks.filter(p => p.models.some(m => (seriesOf(m) || {}).key === s.key)).sort((a, b) => b.models.length - a.models.length)]).filter(g => g[1].length);
  const colored = tanks.filter(p => /系/.test(p.typeLabel || '')).length;
  const body = `
<h1 class="h1">ヘルシオの水タンク：部品番号の選び方と取扱説明書のお手入れ</h1>
<p class="lead">シャープ ヘルシオ（ウォーターオーブン）の水タンク・給水タンクは、シャープ公式の別売オプション品に${tanks.length}点載っています。そのうち${colored}点は備考に本体色（ホワイト系・レッド系など）が書かれていて、同じ機種でも本体色で部品番号が違います。</p>
<h2 class="h2">部品番号の選び方</h2>
<ol class="steps">
<li>本体の形名を確かめます。${esc(ds.maker.modelLabelHint)}</li>
<li>形名の末尾の色記号（-W・-R など）を確かめます。${esc(ds.maker.modelNote || '')}</li>
<li><a href="${makerUrl(ds)}">ヘルシオの機種一覧</a>から形名のページを開き、水タンクの部品番号と備考の色を照らし合わせます。</li>
</ol>
<h2 class="h2">取扱説明書に書かれている扱い方（${esc(N.manual.model)}）</h2>
<ul class="notes">${N.items.map(i => noteLi(i, N.manual.model.split('・')[0])).join('')}</ul>
<p class="sub">${esc(N.manual.model)} の取扱説明書の記載です。機種によって細部が違うことがあるので、お使いの機種の取扱説明書もあわせて確認してください。</p>
${groups.map(([s, ps]) => `<h2 class="h2">${esc(s.name)} の水タンク（${ps.length}点）</h2>
<div class="tbl-wrap"><table class="tbl parts"><thead><tr><th>部品番号</th><th>公式の備考</th><th>使える機種</th></tr></thead><tbody>${ps.map(p => partRow(ds, p)).join('')}</tbody></table></div>`).join('')}
<p class="sub">1つの部品が複数のシリーズで使える場合は、それぞれのシリーズに載せています。</p>
<p class="src">出典：<a href="${esc(N.manual.url)}" rel="noopener" target="_blank">AX-L1 取扱説明書</a>・<a href="${esc(N.manual.url2)}" rel="noopener" target="_blank">AX-S1 取扱説明書</a>（${fmtDate(N.manual.checked)}確認）・<a href="${esc(ds.sourceUrl)}" rel="noopener" target="_blank">${esc(ds.sourceName)}</a>（${fmtDate(ds.checkedAt)}確認）</p>`;
  return layout({
    title: 'ヘルシオの水タンクの部品番号と選び方｜本体色で違う・取扱説明書のお手入れ',
    desc: `シャープ ヘルシオの水タンク・給水タンク${tanks.length}点の部品番号をシリーズ別に。本体色で部品番号が違う点と、取扱説明書（${N.manual.model}）に書かれている水の入れかえ・洗い方。`,
    canonical: U, ds, crumbs: [{ name: 'ヘルシオの水タンク' }], body,
  });
}
function sharpCareGuide(ds) {
  const U = '/guide/sharp-humidifier-filter-care/';
  const humid = ds.parts.filter(p => p.kind === 'humid' && p.life && /^加湿/.test(p.name)).sort((a, b) => b.models.length - a.models.length);
  const body = `
<h1 class="h1">シャープ加湿空気清浄機の加湿フィルターの洗い方（クエン酸・重曹）</h1>
<p class="lead">加湿フィルターに白い固まりが付いた、吹き出す風がにおう。そんなときは、買い替える前にまず洗います。シャープの加湿フィルターは約10年もつ前提ですが、それは定期的にお手入れした場合の話です。手順と分量は、シャープ公式のお手入れページと取扱説明書の記載どおりにまとめました。</p>

<h2 class="h2">お手入れの頻度</h2>
<table class="tbl freq">
<thead><tr><th>部分</th><th>頻度</th><th>方法</th></tr></thead>
<tbody>
<tr><th>タンク</th><td>給水のたび</td><td>少量の水を入れて振り洗い。キャップのゴム部分も洗います。</td></tr>
<tr><th>加湿フィルター・トレー</th><td>約1カ月に1回</td><td>お手入れランプが点灯したとき、吹き出し口からにおうときも。下の手順で洗います。</td></tr>
<tr><th>後ろパネル・センサー部</th><td>約1カ月に1回</td><td>掃除機でほこりを吸い取ります。</td></tr>
<tr><th>集じん・脱臭フィルター</th><td>においが気になったとき</td><td>掃除機で表面のほこりを吸い取るだけ。<strong>水洗い・天日干しはしません。</strong></td></tr>
<tr><th>使い捨てプレフィルター</th><td>約1カ月に1回</td><td>洗わずに新しいものと交換します。</td></tr>
</tbody></table>
<p class="sub">取扱説明書（KI-SS50）の記載。機種によって細部が異なるので、お使いの機種の取扱説明書もあわせて確認してください。</p>

<h2 class="h2">クエン酸で洗う（白い固まり・水アカ）</h2>
<ol class="steps">
<li>水またはぬるま湯（<strong>40℃以下</strong>）1Lに、クエン酸を<strong>約6g</strong>（大さじ約2/3）溶かします。</li>
<li>加湿フィルターとトレーを<strong>約2時間</strong>つけ置きします。</li>
<li>クエン酸が残らないように、よくすすぎます。</li>
<li>汚れがひどいときは、何回か繰り返します。</li>
</ol>

<h2 class="h2">重曹で洗う（クエン酸のあとも水アカやにおいが残るとき）</h2>
<ol class="steps">
<li>水1Lに、重曹を<strong>約36g</strong>（大さじ約4）溶かします。</li>
<li><strong>30〜60分</strong>つけ置きします。</li>
<li>重曹が残らないように、よくすすぎます。</li>
</ol>

<h2 class="h2">やってはいけないこと</h2>
<ul class="notes">
<li><strong>クエン酸と重曹を混ぜない。</strong>泡が大量に出て、洗浄効果がなくなります。別々につけ置きします。</li>
<li>クエン酸や重曹が残ったまま使わない。においや変形・変色の原因になります。</li>
<li>水アカや白い固まりが付いたまま使わない。水漏れや異常音の原因になります。</li>
<li>加湿フィルターを分解して洗わない。形がくずれて加湿能力が落ちます。強くこするのも避けます。</li>
<li>シンナー・ベンジン・アルコール・漂白剤・クレンザーは使わない。</li>
<li>集じんフィルター・脱臭フィルターは水洗いしない。機能がなくなります。</li>
</ul>
<p class="sub">使い捨て加湿プレフィルターを付けている場合は、洗わずに新しいものに交換します。水やフィルターに赤・黄・白の色が付くのは、水道水のミネラルや鉄分によるもので、故障ではありません。</p>

<h2 class="h2">古い機種は分量が違います</h2>
<p>KC-C150・C100・C70 や KC-35C1 などの古い機種の公式ページでは、においを取る方法が「台所用合成洗剤（粉末）を水1Lに約9g・30〜60分」「重曹を水1Lに約60g・約30分」となっています。クエン酸（1Lに約6g・約2時間）は同じです。古い機種は取扱説明書の分量に従ってください。洗ったあとは運転を始めてから、リセットボタンを3秒以上押します。</p>

<h2 class="h2">洗っても落ちないときは交換</h2>
<p>洗っても水アカやにおいが取れない、変色や型くずれがひどいときは、10年たっていなくても交換します。主な加湿フィルターの部品番号です。</p>
<table class="tbl parts">
<thead><tr><th>部品番号</th><th>${esc(ds.priceLabel)}</th><th>交換のめやす</th><th>適用機種</th></tr></thead>
<tbody>${humid.slice(0, 8).map(p => `<tr><td><a class="pn" href="${partUrl(p.id)}">${p.id}</a>${p.packLabel ? `<br><span class="sub">${esc(p.packLabel)}</span>` : ''}</td><td class="price">${yen(p.price)}</td><td>${esc(p.life.label)}</td><td>${p.models.length}機種</td></tr>`).join('')}</tbody>
</table>
<p>自分の機種の部品番号は、<a href="${makerUrl(ds)}">機種一覧</a>から形名のページを開くと確認できます。ほかの消耗品の交換時期は「<a href="/guide/sharp-filter-schedule/">シャープのフィルター交換時期一覧</a>」にまとめています。</p>

${buyBox(ds, humid.slice(0, 6), '交換用の加湿フィルター（使える機種が多い順）', '洗っても白い固まりやにおいが取れなくなったら交換します。')}
<p class="src">出典：<a href="https://jp.sharp/support/advice/air_purifier/care_06.html" rel="noopener" target="_blank">シャープ 空気清浄機のお手入れ（加湿フィルター・トレーの汚れやニオイが取れないとき）</a>、<a href="https://jp.sharp/restricted/support/manual/air_purifier/kiss50_mn.pdf" rel="noopener" target="_blank">KI-SS50 取扱説明書</a>、<a href="https://jp.sharp/support/advice/air_purifier/care_kc_c02a.html" rel="noopener" target="_blank">KC-C150・C100・C70 加湿フィルターのお手入れ</a>、<a href="https://jp.sharp/support/advice/air_purifier/care_kc_c05a.html" rel="noopener" target="_blank">KC-35C1 加湿フィルターのお手入れ</a>（2026/10/23確認）</p>`;
  return layout({
    title: 'シャープ加湿空気清浄機の加湿フィルターの洗い方｜クエン酸6g・2時間、重曹の分量と注意点',
    desc: 'シャープ加湿空気清浄機の加湿フィルターとトレーのお手入れ方法。クエン酸は水1Lに約6gで約2時間、重曹は約36gで30〜60分。混ぜてはいけない理由や、洗っても落ちないときの交換用部品番号も。',
    canonical: U, ds, crumbs: [{ name: '加湿フィルターの洗い方' }], body,
  });
}

function findModelGuide() {
  const body = `
<h1 class="h1">家電の型番（形名）の確認方法</h1>
<p class="lead">交換部品は本体の型番で決まります。シリーズ名やサイズだけでは特定できないので、本体に書かれた型番を確認してください。</p>
${datasets.map(ds => `<h2 class="h2">${esc(ds.maker.name)}の${esc(ds.maker.category)}</h2>
<ul class="notes">
<li>${esc(ds.maker.modelLabelHint)}</li>
<li>${esc(ds.maker.modelNote)}</li>
</ul>`).join('')}
<h2 class="h2">型番が見つからないとき</h2>
<p>取扱説明書の表紙や裏表紙、保証書にも型番が書かれています。このサイトで検索しても出てこない場合は、メーカーの部品供給が終わっているか、まだ収録していない機種です。</p>`;
  return layout({ title: '家電の型番（形名）の確認方法｜ダイニチ・シャープ・パナソニック', desc: '交換フィルターを探すための、加湿器・加湿空気清浄機本体の型番の確認場所と入力のコツ。', canonical: '/guide/find-model-number/', crumbs: [{ name: '型番の確認方法' }], body });
}

// ---------- 固定ページ ----------
function staticPages() {
  write('about/index.html', layout({
    title: `運営者情報｜${cfg.siteName}`, desc: `${cfg.siteName}の運営者情報とデータの集め方`, canonical: '/about/', crumbs: [{ name: '運営者情報' }],
    body: `<h1 class="h1">運営者情報</h1>
<table class="tbl spec"><tbody>
<tr><th>サイト名</th><td>${esc(cfg.siteName)}</td></tr>
<tr><th>URL</th><td>${SITE}/</td></tr>
<tr><th>運営</th><td>${esc(cfg.operator)}</td></tr>
<tr><th>お問い合わせ</th><td><a href="/contact/">お問い合わせページ</a></td></tr>
</tbody></table>
<h2 class="h2">このサイトについて</h2>
<p>家電の消耗品は、本体の型番がわかっても、どの部品番号を買えばいいのかが探しにくいものです。${esc(cfg.siteName)}は、型番を入れるだけで合う交換部品がわかるように、メーカーが公開している適用機種表や取扱説明書の記載を機種ごとに並べ直しています。</p>
<h2 class="h2">データの集め方</h2>
<ul class="notes">
<li>適用機種・部品番号・価格・交換のめやすは、メーカー直販サイトまたはメーカー公式の取扱説明書から転記しています。各ページに出典と確認日を記載しています。</li>
<li>費用比較などの計算は、メーカーの公表値だけを使って当サイトが行ったものです。</li>
<li>口コミや使用感の掲載は行っていません。</li>
<li>誤りを見つけた場合は、お問い合わせからお知らせください。確認のうえ修正します。</li>
</ul>`,
  }));
  write('privacy/index.html', layout({
    title: `プライバシーポリシー・免責事項｜${cfg.siteName}`, desc: 'プライバシーポリシー・広告について・免責事項', canonical: '/privacy/', crumbs: [{ name: 'プライバシーポリシー・免責事項' }],
    body: `<h1 class="h1">プライバシーポリシー・免責事項</h1>
<h2 class="h2">広告について</h2>
<p>当サイトは、Amazon.co.jpを宣伝しリンクすることによってサイトが紹介料を獲得できる手段を提供することを目的に設定されたアフィリエイトプログラムである、Amazonアソシエイト・プログラムの参加者です。Amazonのアソシエイトとして、${esc(cfg.siteName)}は適格販売により収入を得ています。</p>
<p>Amazonへのリンクにはアフィリエイト用の識別子が含まれます。リンクから購入されても、購入者の支払額は変わりません。</p>
<h2 class="h2">アクセス解析について</h2>
<p>当サイトでは、サイトの改善のためにアクセス解析ツールを使用する場合があります。これらのツールはCookie等を使用してトラフィックデータを収集しますが、個人を特定する情報は含みません。Cookieはブラウザの設定で無効にできます。</p>
${cfg.ga4Id ? '<p>現在、Google LLC の「Google アナリティクス」を使用しています。閲覧したページ、外部の販売サイトへのリンクを押したこと、サイト内検索で見つからなかった語、ブラウザの種類などの情報が Google に送信されます。データの取り扱いは<a href="https://policies.google.com/technologies/partner-sites?hl=ja" rel="noopener" target="_blank">Google のポリシー</a>をご覧ください。</p>' : ''}${cfg.vercelAnalytics ? '<p>現在、Vercel Inc. の「Vercel Web Analytics」を使用しています。閲覧したページや参照元などが、個人を特定しない形で集計されます。</p>' : ''}
<p>Amazonアソシエイト・プログラムでは、リンク経由の購入を計測するためにAmazonがCookieを使用します。</p>
<p>当サイトは楽天アフィリエイトにも参加しています。楽天市場へのリンク経由の購入を計測するために、楽天がCookieを使用します。</p>
<h2 class="h2">免責事項</h2>
<p>掲載している適用機種・価格・交換のめやすは、確認日時点のメーカー公表情報にもとづきますが、正確性を保証するものではありません。部品の購入前に、販売ページおよび取扱説明書で適用機種を必ずご確認ください。当サイトの情報を利用したことによる損害について、当サイトは責任を負いかねます。</p>
<h2 class="h2">著作権</h2>
<p>当サイトの文章・計算結果の無断転載はご遠慮ください。出典としてメーカーのページを記載しています。</p>`,
  }));
  write('contact/index.html', layout({
    title: `お問い合わせ｜${cfg.siteName}`, desc: 'お問い合わせ', canonical: '/contact/', crumbs: [{ name: 'お問い合わせ' }],
    body: `<h1 class="h1">お問い合わせ</h1>
<p>掲載内容の誤り、収録してほしい機種、その他のご連絡は下記からお願いします。</p>
${cfg.contactUrl ? `<p><a class="btn-off" href="${esc(cfg.contactUrl)}" rel="noopener" target="_blank">お問い合わせフォームを開く</a></p>` : '<p class="sub">お問い合わせフォームは準備中です。</p>'}
<p class="sub">部品の在庫や注文については、各販売店またはメーカーへお問い合わせください。</p>`,
  }));
  write('404.html', layout({ title: `ページが見つかりません｜${cfg.siteName}`, desc: 'ページが見つかりません', canonical: '/404.html', aside: false, noindex: true,
    scripts: ['/assets/notfound.js'],
    body: `<h1 class="h1">ページが見つかりません</h1>
<div data-notfound data-amz-tag="${esc(cfg.amazonTag)}"></div>
<p>本体の型番か部品番号で探せます。</p>
<form action="/search/" method="get" role="search" class="big-search nf-search"><label class="vh" for="q3">型番</label><input id="q3" name="q" type="search" autocomplete="off" placeholder="例：KI-RS50"><button type="submit">部品を調べる</button></form>
<h2 class="h2">製品から探す</h2>
<div class="cats">${CATS.map(c => `<section class="cat"><h3>${esc(c.name)}</h3><ul>${c.ds.map(id => dsById[id]).map(d => `<li><a href="${makerUrl(d)}">${esc(d.maker.name)} ${esc(d.maker.category.replace(/（.*?）/g, ''))}</a></li>`).join('')}</ul></section>`).join('')}</div>` }));
}

// メーカーの注記に「〇〇の代用品／代替品」とある旧部品番号 → 今の部品（旧番号で検索しても見つかるように）
// 旧番号がサイトに部品ページを持つもの、2つ以上の部品の代用品になっているものは除く
function oldPartMap() {
  const cand = {};
  for (const p of allParts) {
    if (!p.typeLabel || !/代用品|代替品/.test(p.typeLabel)) continue;
    for (const old of p.typeLabel.match(/[A-Z]{2}-[A-Z0-9]+|\d{10}/g) || []) if (!partIndex[old]) (cand[old] ||= new Set()).add(p);
  }
  return Object.fromEntries(Object.entries(cand).filter(([, xs]) => xs.size === 1).map(([old, xs]) => [old, [...xs][0]]));
}

// ---------- アセット ----------
function assets() {
  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'src'))) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(OUT, 'assets', f));
  // 商品画像のURL（20時間以内に取得したものがあるときだけ。無い日は作らない＝前日の分は配置時に消える）
  if (AMZ_IMG) fs.writeFileSync(path.join(OUT, 'amz-img.json'), JSON.stringify({ exp: AMZ_IMG.exp, items: AMZ_IMG.items }));
  console.log(AMZ_IMG ? `商品画像: ${Object.keys(AMZ_IMG.items).length}件（${new Date(AMZ_IMG.exp).toISOString()} まで表示）` : '商品画像: なし（取得していないか、20時間を過ぎた）');
  // src-root/ のファイル（favicon.svg・.htaccess・.kaedoki-site 等）は dist/ のルートへコピーする
  for (const f of fs.readdirSync(path.join(ROOT, 'src-root'))) { const src = path.join(ROOT, 'src-root', f); if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(OUT, f)); }
  const index = [
    ...datasets.flatMap(ds => ds.modelList.map(m => ({ k: m.id, u: modelUrl(ds, m.id), t: 'm', s: `${ds.maker.name}・${m.series.name}` }))),
    ...datasets.flatMap(ds => Object.entries(ds.aliases || {}).filter(([, id]) => ds.hasPage.has(id)).map(([a, id]) => ({ k: a, u: modelUrl(ds, id), t: 'm', s: `${ds.maker.name} ${id}（型式 ${a}）` }))),
    ...allParts.map(p => ({ k: p.id, u: partUrl(p.id), t: 'p', s: `${p.maker.name} ${p.name}（${shortType(p)}）` })),
    ...Object.entries(oldPartMap()).map(([old, p]) => ({ k: old, u: partUrl(p.id), t: 'p', s: `${p.maker.name} ${p.id} ${p.name}（${old} の代用品・メーカー公表）` })),
  ];
  fs.writeFileSync(path.join(OUT, 'search-index.json'), JSON.stringify(index));
}

function seo(urls) {
  const latest = datasets.map(d => d.checkedAt).sort().pop();
  // データセットのページは、そのデータの確認日を lastmod にする
  // ページの作りを変えた日（全ページに影響する変更をしたら更新する）
  const TEMPLATE_UPDATED = '2026-12-22';
  const maxd = (a, b) => (a > b ? a : b);
  // サイトマップは製品カテゴリ（データセット）ごとに分け、/sitemap.xml をその索引にする。
  // Search Console の「ページのインデックス登録」をサイトマップで絞り込むと、カテゴリごとの登録数が見られる。
  const partSlug = Object.fromEntries(allParts.map(p => [slug(p.id), p]));
  const groupOf = u => {
    const pm = u.match(/^\/parts\/([^/]+)\/$/);
    if (pm && partSlug[pm[1]]) return 'parts-' + partSlug[pm[1]].ds.maker.id;
    const d = datasets.find(d => u.startsWith(makerUrl(d)));
    return d ? d.maker.id : 'core';
  };
  const partLeadUrls = new Set(allParts.filter(p => hasPartLead(p) && p.models.length).map(p => partUrl(p.id)));
  const dateOf = u => modelLinked.has(u) ? maxd(baseDateOf(u), MODEL_LINKS_UPDATED) : partLeadUrls.has(u) ? maxd(baseDateOf(u), PART_LEAD_UPDATED) : guideLinked.has(u) ? maxd(baseDateOf(u), GUIDE_LINKS_UPDATED) : baseDateOf(u);
  const baseDateOf = u => { const mds = datasets.find(d => makerUrl(d) === u); if (mds) return MAKER_LIFE[mds.maker.id] ? MAKER_LIFE_UPDATED : MAKER_PARTS_UPDATED; const pm = u.match(/^\/parts\/([^/]+)\/$/); if (pm && partSlug[pm[1]] && (PART_NOTES[partSlug[pm[1]].id] || {}).updated) return maxd(partSlug[pm[1]].ds.checkedAt, PART_NOTES[partSlug[pm[1]].id].updated); if (pm && partSlug[pm[1]]) return PART_ABOUT[partSlug[pm[1]].ds.maker.id + '|' + partSlug[pm[1]].id] ? maxd(partSlug[pm[1]].ds.checkedAt, PART_ABOUT[partSlug[pm[1]].ds.maker.id + '|' + partSlug[pm[1]].id].updated || ABOUT_UPDATED) : partSlug[pm[1]].ds.checkedAt; const d = datasets.find(d => u.startsWith(makerUrl(d))); return d ? d.checkedAt : latest; };
  const groups = {};
  // Googleに残すページと残さないページを別のファイルに分ける（more-*）。残さないページも載せるのは、Googlebotに noindex を早く読んでもらうためと、Bingなどに見つけてもらうため
  for (const u of urls) (groups[(G.drop.has(u) ? 'more-' : '') + groupOf(u)] ||= []).push(u);
  fs.mkdirSync(path.join(OUT, 'sitemaps'), { recursive: true });
  const names = Object.keys(groups).sort((a, b) => (a === 'core' ? -1 : b === 'core' ? 1 : a.localeCompare(b)));
  for (const g of names) {
    fs.writeFileSync(path.join(OUT, 'sitemaps', `${g}.xml`), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${groups[g].map(u => `<url><loc>${SITE}${u}</loc><lastmod>${maxd(dateOf(u), TEMPLATE_UPDATED)}</lastmod></url>`).join('\n')}
</urlset>`);
  }
  const gdate = g => groups[g].map(u => maxd(dateOf(u), TEMPLATE_UPDATED)).sort().pop();
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${names.map(g => `<sitemap><loc>${SITE}/sitemaps/${g}.xml</loc><lastmod>${gdate(g)}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`);
  // 測るための索引を2つ追加。Search Console に個別に送信すると、
  // 「ページのインデックス登録」を「残すページだけ」「残さないページだけ」で見られる（company/google-index/README.md）
  // sitemap-google.xml の中身は google-*.xml という新しい名前で書く（<名前>.xml と同じ内容）。
  // <名前>.xml は 2026-12-22 まで全URLを載せていたため、Googleが読み直すまで古い件数で数えられる（12/26 は 59ファイル中30が絞り込み前のままで、1,583 が 7,004 になった）
  const kept = names.filter(g => !g.startsWith('more-'));
  for (const g of kept) fs.copyFileSync(path.join(OUT, 'sitemaps', `${g}.xml`), path.join(OUT, 'sitemaps', `google-${g}.xml`));
  const sets = { 'sitemap-google.xml': kept.map(g => [`google-${g}`, g]), 'sitemap-more.xml': names.filter(g => g.startsWith('more-')).map(g => [g, g]) };
  for (const [file, xs] of Object.entries(sets)) {
    fs.writeFileSync(path.join(OUT, file), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xs.map(([name, g]) => `<sitemap><loc>${SITE}/sitemaps/${name}.xml</loc><lastmod>${gdate(g)}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`);
  }
  // 測る対象がずれたら止める：残す側に googlebot noindex のページが混ざらない・残さない側と合わせて全URLになる
  const sum = gs => gs.reduce((n, g) => n + groups[g].length, 0);
  if (kept.some(g => groups[g].some(u => G.drop.has(u))) || sum(kept) + sum(sets['sitemap-more.xml'].map(x => x[1])) !== urls.length) throw new Error('測定用サイトマップの中身が合わない');
  console.log(`測定用サイトマップ: 残す ${sum(kept)}（${kept.length}ファイル）・残さない ${urls.length - sum(kept)}（${names.length - kept.length}ファイル）`);
  if (Object.values(groups).reduce((n, a) => n + a.length, 0) !== urls.length) throw new Error('サイトマップのURL数が合わない');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nDisallow: /search/\nSitemap: ${SITE}/sitemap.xml\n`);
}

// ---------- 部品の比較ページ ----------
// 比べるのはデータにある事実（価格・入数・交換めやす・適用機種）と、各データの出典の記載だけ
const COMPARE = [
  ['H060518', 'H060524', '同じ機種で使える、お手入れタイプと使い捨てタイプの気化フィルターです。ダイニチの加湿器は、どちらか一方を使います。'],
  ['H060517', 'H060518'],
  ['H060523', 'H060524'],
  ['FZ-L75MF', 'FZ-Y80MF'],
  ['FZ-AX80MF', 'FZ-Y80MF'],
  ['FZ-D50HF', 'FZ-D50DF', 'シャープ公式の別売品では、集じんフィルターと脱臭フィルターは別の部品として分かれています。'],
  ['MDC01S', 'MDC03SW', 'どちらも MONO シリーズ用です。公式の交換ガイドでは、除去物質数が「17+3」（MDC01S）と「11+3」（MDC03SW）に分かれています。'],
  ['HGC9S', 'HGC9SW', '同じカートリッジの1個入り（HGC9S）と2個入り（HGC9SW）です。'],
  ['CBC03W', 'CBC06', '公式の交換ガイドでは、3ヶ月交換タイプ（ホワイト）と6ヶ月交換タイプ（グレー）に分かれています。'],
  ['FE-ZGE05', 'FE-ZGE07'],
];
const compareUrl = (a, b) => `/compare/${slug(a)}-vs-${slug(b)}/`;
const comparesOf = id => COMPARE.filter(([a, b]) => a === id || b === id);
// 価格 ÷ 交換めやすの月数（1シーズン＝6か月）。「1個あたり」の表記なら個数分の月数で割る
const monthlyCost = p => { if (p.packLifeUnknown) return null; if (!p.price || !p.life || !['month', 'season'].includes(p.life.unit)) return null; const m = p.life.unit === 'season' ? p.life.value * 6 : p.life.value; return Math.round(p.price / (m * (p.pack > 1 ? p.pack : 1))); };
function comparePage([aId, bId, note]) {
  const A = partIndex[aId], B = partIndex[bId];
  if (!A || !B) throw new Error(`比較の部品がない: ${aId} ${bId}`);
  const ds = A.ds;
  const ma = new Set(A.models), mb = new Set(B.models);
  const both = A.models.filter(x => mb.has(x)), onlyA = A.models.filter(x => !mb.has(x)), onlyB = B.models.filter(x => !ma.has(x));
  const mc = [monthlyCost(A), monthlyCost(B)];
  const typeOf = p => p.kind === 'vapor' ? `気化フィルター（${p.type === 'care' ? 'お手入れ' : '使い捨て'}）` : KINDS[p.kind].label;
  const modelLinks = (dsx, xs) => `<ul class="model-grid">${xs.map(x => dsx.hasPage.has(x) ? `<li><a href="${modelUrl(dsx, x)}">${x}</a></li>` : `<li><span>${x}</span></li>`).join('')}</ul>`;
  const facts = [];
  if (!both.length) facts.push(`<strong>使える機種が重なっていません。</strong>公式の適用機種表に、${aId} と ${bId} の両方が載っている機種はありません。どちらを買うかは、お使いの機種で決まります。`);
  else if (!onlyA.length && !onlyB.length) facts.push(`<strong>使える機種は同じです（${both.length}機種）。</strong>`);
  else facts.push(`両方が使える機種は ${both.length}機種。${aId} だけが ${onlyA.length}機種、${bId} だけが ${onlyB.length}機種です。`);
  if (A.price && B.price) facts.push(`価格は ${aId} が ${yen(A.price)}${A.pack > 1 ? `（${A.pack}個入り）` : ''}、${bId} が ${yen(B.price)}${B.pack > 1 ? `（${B.pack}個入り）` : ''}。`);
  facts.push(lifeLabel(A) !== lifeLabel(B) ? `交換のめやすは ${aId} が「${esc(lifeLabel(A))}」、${bId} が「${esc(lifeLabel(B))}」。` : `交換のめやすはどちらも「${esc(lifeLabel(A))}」。`);
  if (mc[0] && mc[1]) facts.push(`交換のめやすどおりに使った場合の1か月あたりの費用は、${aId} が約${yen(mc[0])}、${bId} が約${yen(mc[1])}。`);
  const row = (h, f) => `<tr><th>${h}</th><td>${f(A)}</td><td>${f(B)}</td></tr>`;
  const body = `
<h1 class="h1">${aId} と ${bId} の違い<span class="h1-sub">価格・交換時期・対応機種を比較（${esc(ds.maker.name)} ${esc(ds.maker.category)}）</span></h1>
${note ? `<p class="lead">${esc(note)}</p>` : ''}
<div class="answer"><p class="answer-h">違いのまとめ</p><ul>${facts.map(f => `<li>${f}</li>`).join('')}</ul></div>
<table class="tbl cmp">
<thead><tr><th></th><th><a class="pn" href="${partUrl(aId)}">${aId}</a></th><th><a class="pn" href="${partUrl(bId)}">${bId}</a></th></tr></thead>
<tbody>
${row('部品名', p => esc(p.name))}
${row('種類', p => esc(typeOf(p)) + (p.typeLabel && p.kind !== 'bio' ? `<br><span class="sub">${esc(p.typeLabel)}</span>` : ''))}
${row('入数', p => esc(p.packLabel || `${p.pack}個`))}
${row(esc(ds.priceLabel || '直販価格'), p => p.price ? `<span class="price">${yen(p.price)}</span>${p.pack > 1 ? `<br><span class="sub">1個あたり ${yen(Math.round(p.price / p.pack))}</span>` : ''}` : '—<br><span class="sub">公式で確認できず</span>')}
${row('交換のめやす', p => `${esc(lifeLabel(p))}<br><span class="sub">${esc(p.lifeNote || '')}</span>`)}
${mc[0] && mc[1] ? row('1か月あたり', p => `約${yen(monthlyCost(p))}`) : ''}
${row('使える機種', p => `${p.models.length}機種`)}
${row('購入', p => amzBtn(ds, p))}
</tbody></table>
${mc[0] && mc[1] ? '<p class="calc-note">1か月あたりの費用は「価格 ÷ 交換のめやすの月数」で計算しました（1シーズン＝6か月、複数個入りは個数分の月数）。使い方や水質で交換の時期は変わります。</p>' : ''}
${both.length ? `<h2 class="h2">両方が使える機種（${both.length}機種）</h2>${modelLinks(ds, both)}` : ''}
${onlyA.length ? `<h2 class="h2">${aId} だけが使える機種（${onlyA.length}機種）</h2>${modelLinks(ds, onlyA)}` : ''}
${onlyB.length ? `<h2 class="h2">${bId} だけが使える機種（${onlyB.length}機種）</h2>${modelLinks(B.ds, onlyB)}` : ''}
${[aId, bId].includes('H060518') && [aId, bId].includes('H060524') ? '<p>5シーズン使った総額の比較は → <a href="/guide/dainichi-filter-cost/">お手入れタイプと使い捨てタイプの費用比較</a></p>' : ''}
<p class="src">出典：<a href="${esc(ds.sourceUrl || ds.maker.officialShop)}" rel="noopener" target="_blank">${esc(ds.sourceName || `${ds.maker.name} 公式`)}</a>${A.source ? `、<a href="${esc(A.source)}" rel="noopener" target="_blank">${aId}</a>` : ''}${B.source ? `、<a href="${esc(B.source)}" rel="noopener" target="_blank">${bId}</a>` : ''}（${fmtDate(ds.checkedAt)}確認）</p>`;
  return layout({
    title: `${aId}と${bId}の違い｜価格・交換時期・対応機種を比較（${ds.maker.name} ${ds.maker.category}）`,
    desc: `${ds.maker.name}の${aId}と${bId}の違いを、メーカー公表の価格・入数・交換のめやす・適用機種で比較。${both.length ? `両方使える機種は${both.length}機種。` : '使える機種は重なっていません。'}`,
    canonical: compareUrl(aId, bId), ds, pr: true, crumbs: [{ name: '部品の比較', url: '/compare/' }, { name: `${aId}と${bId}` }], body,
  });
}
function compareIndex() {
  const body = `<h1 class="h1">交換部品の比較</h1>
<p class="lead">番号が似ていて迷いやすい部品を、メーカー公表の価格・交換のめやす・適用機種で比べました。</p>
<ul class="notes">${COMPARE.map(([a, b]) => `<li><a href="${compareUrl(a, b)}">${a} と ${b} の違い</a><span class="sub">（${esc(partIndex[a].ds.maker.name)} ${esc(partIndex[a].ds.maker.category)}）</span></li>`).join('')}</ul>`;
  return layout({ title: `交換部品の比較一覧｜${cfg.siteName}`, desc: '似た番号の交換フィルター・カートリッジの違いを、価格・交換時期・対応機種で比較した一覧。', canonical: '/compare/', crumbs: [{ name: '部品の比較' }], body });
}

// ---------- 実行 ----------
// 部品番号の重複チェック（URLが衝突するため）
const seen = new Set();
for (const p of allParts) { if (seen.has(p.id)) throw new Error(`部品番号が重複: ${p.id}`); seen.add(p.id); }

fs.rmSync(OUT, { recursive: true, force: true });
const urls = ['/', '/parts/', '/guide/find-model-number/', '/about/', '/privacy/', '/contact/'];
write('index.html', topPage());
write('parts/index.html', partsIndex());
write('search/index.html', searchPage());
write('guide/find-model-number/index.html', findModelGuide());
let nModels = 0;
for (const ds of datasets) {
  write(`${ds.maker.id}/index.html`, makerPage(ds)); urls.push(makerUrl(ds));
  for (const m of ds.modelList) { write(`${ds.maker.id}/${slug(m.id)}/index.html`, modelPage(ds, m)); urls.push(modelUrl(ds, m.id)); nModels++; if (ds.maker.id === 'sharp') guideLinked.add(modelUrl(ds, m.id)); }
  for (const p of ds.parts.filter(p => !p.shared)) { write(`parts/${slug(p.id)}/index.html`, partPage(ds, p)); urls.push(partUrl(p.id)); }
  if (ds.maker.id === 'dainichi') { write('guide/dainichi-filter-cost/index.html', costGuide(ds)); urls.push('/guide/dainichi-filter-cost/'); }
  if (ds.maker.id === 'dainichi') { write('guide/dainichi-filter-life/index.html', dainichiLifeGuide(ds)); urls.push('/guide/dainichi-filter-life/'); }
  if (ds.maker.id === 'dainichi') { write('guide/dainichi-filter-citric-acid/index.html', dainichiCareGuide(ds)); urls.push('/guide/dainichi-filter-citric-acid/'); }
  if (ds.maker.id === 'dainichi') { write('guide/dainichi-filter-genuine-vs-compatible/index.html', dainichiCompatGuide(ds)); urls.push('/guide/dainichi-filter-genuine-vs-compatible/'); }
  if (ds.maker.id === 'sharp') { write('guide/sharp-filter-schedule/index.html', sharpScheduleGuide(ds)); urls.push('/guide/sharp-filter-schedule/'); }
  if (ds.maker.id === 'sharp') { write('guide/sharp-humidifier-filter-care/index.html', sharpCareGuide(ds)); urls.push('/guide/sharp-humidifier-filter-care/'); }
  if (ds.maker.id === 'sharp-fridge') { write('guide/sharp-fridge-door-adjust/index.html', fridgeDoorGuide(ds)); urls.push('/guide/sharp-fridge-door-adjust/'); }
  if (ds.maker.id === 'sharp-healsio') { write('guide/healsio-water-tank/index.html', healsioTankGuide(ds)); urls.push('/guide/healsio-water-tank/'); }
  if (LIFE_GUIDES[ds.maker.id]) { write(LIFE_GUIDES[ds.maker.id].url.slice(1) + 'index.html', lifeGuide(ds)); urls.push(LIFE_GUIDES[ds.maker.id].url); }
  if (ds.maker.id === 'sharp-tv') { write('guide/aquos-remote/index.html', aquosRemoteGuide(ds)); urls.push('/guide/aquos-remote/'); }
  if (ds.maker.id === 'sharp-fax') { write('guide/sharp-fax-ink-ribbon/index.html', faxInkGuide(ds)); urls.push('/guide/sharp-fax-ink-ribbon/'); }
}
write('compare/index.html', compareIndex()); urls.push('/compare/');
for (const c of COMPARE) { write(`compare/${slug(c[0])}-vs-${slug(c[1])}/index.html`, comparePage(c)); urls.push(compareUrl(c[0], c[1])); }
// ガイドの一覧ページ（書き出した /guide/*/ の見出しから作る）と、AIアシスタント向けの llms.txt
{
  const gdir = path.join(OUT, 'guide');
  const items = fs.readdirSync(gdir).filter(d => fs.existsSync(path.join(gdir, d, 'index.html'))).map(d => {
    const h = fs.readFileSync(path.join(gdir, d, 'index.html'), 'utf8');
    const h1 = (h.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] || d;
    const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    return { url: `/guide/${d}/`, h1, desc };
  }).sort((a, b) => a.url.localeCompare(b.url));
  const body = `
<h1 class="h1">交換時期・お手入れガイド一覧</h1>
<p class="lead">メーカー公式の資料（別売品ページ・取扱説明書・公式通販）にもとづいて、交換部品の交換時期・費用・お手入れの方法をまとめたガイドの一覧です。</p>
<ul class="notes">${items.map(g => `<li><a href="${g.url}"><strong>${g.h1}</strong></a><br><span class="sub">${g.desc}</span></li>`).join('')}</ul>
<p>型番の場所がわからないときは「<a href="/guide/find-model-number/">型番の確認方法</a>」を見てください。</p>`;
  write('guide/index.html', layout({ title: '交換時期・お手入れガイド一覧｜メーカー公式資料から作成', desc: 'ダイニチ・シャープ・パナソニック・ダイキン・ダイソン・クリンスイの交換フィルター・部品の交換時期、費用、お手入れ方法のガイド一覧。メーカー公式の資料にもとづいています。', canonical: '/guide/', crumbs: [{ name: 'ガイド一覧' }], body }));
  urls.push('/guide/');
  const llms = `# ${cfg.siteName}

> 家電の型番から、合う純正の交換部品（フィルター・リモコン・内釜など）の部品番号・メーカー価格・交換のめやすを調べられるサイトです。部品番号と対応機種は、メーカー公式の資料（別売品ページ・カタログ・公式通販）だけから転記しています。互換性の推測はしていません。

## メーカー・カテゴリ別の機種一覧
${datasets.map(d => `- [${d.maker.name} ${d.maker.category}（${d.modelList.length}機種）](${SITE}${makerUrl(d)})${d.sourceName ? `: 出典 ${d.sourceName}` : ""}`).join('\n')}

## ガイド
${items.map(g => `- [${g.h1}](${SITE}${g.url})`).join('\n')}

## URLの形
- 機種ページ: ${SITE}/<メーカー>/<型番を小文字にしたもの>/ （例 ${SITE}${modelUrl(datasets[0], datasets[0].modelList[0].id)}）
- 部品ページ: ${SITE}/parts/<部品番号を小文字にしたもの>/
- 部品番号の一覧: ${SITE}/parts/
`;
  fs.writeFileSync(path.join(OUT, 'llms.txt'), llms);
}
staticPages();
assets();
seo(urls);
// ---------- IndexNow（scripts/indexnow.mjs が使う） ----------
// 本文（<main>）が変わったページだけを知らせるための、URLごとのハッシュ。日によって変わる商品画像の枠は除く
if (cfg.indexNowKey) {
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(cfg.indexNowKey)) throw new Error('indexNowKey の形が違う');
  fs.writeFileSync(path.join(OUT, `${cfg.indexNowKey}.txt`), cfg.indexNowKey);
  const state = {};
  for (const u of urls) {
    const h = fs.readFileSync(path.join(OUT, u, 'index.html'), 'utf8');
    const t = (h.match(/<title>.*?<\/title>/) || [''])[0] + h.slice(h.indexOf('<main>'), h.indexOf('</main>')).replace(/<a class="amz-thumb".*?<\/a>/g, '').replace(/<div class="buy-wrap">/g, '').replace(/<\/div><script src="\/assets\/amz-img\.js(?:\?v=[0-9a-f]+)?" defer><\/script>/g, '');
    state[u] = crypto.createHash('sha1').update(t).digest('hex').slice(0, 8);
  }
  fs.mkdirSync(path.join(ROOT, '.cache'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/indexnow-state.json'), JSON.stringify(state));
}
// Googleに残すページ数の見張り：方針の変更ミスで大きく増減したら止める
{
  const google = urls.length - G.drop.size;
  if (google < 800 || google > 2000) throw new Error(`Googleに残すページが想定（800〜2000）から外れた: ${google}`);
  console.log(`Googleに残すページ: ${google} / ${urls.length}（実績 ${G.why.evidence}・代表の機種 ${G.why.representative}・部品 ${G.why.part}・その他 ${google - G.kept}）`);
}
// ---------- 収益の見張り ----------
// Amazonリンクにトラッキングタグがないページがあれば止める。
// Amazonリンクのあるページ数・リンク数・URL数が基準値（data-src/link-baseline.json）より2%以上減ったら止める（デプロイされない）。
// 意図して減らすとき・増えた分を基準にするときは BASELINE=update node build.mjs で基準値を書き換えてコミットする。
{
  if (LINKS.untagged.length) throw new Error(`トラッキングタグのないAmazonリンク: ${[...new Set(LINKS.untagged)].slice(0, 5).join(', ')} ほか`);
  const now = { pagesWithAmazon: LINKS.pages, amazonLinks: LINKS.links, urls: urls.length };
  const bp = path.join(ROOT, 'data-src/link-baseline.json');
  if (process.env.BASELINE === 'update' || !fs.existsSync(bp)) {
    fs.writeFileSync(bp, JSON.stringify(now, null, 1) + '\n');
    console.log(`基準値を書き込みました: ${JSON.stringify(now)}`);
  } else {
    const base = JSON.parse(fs.readFileSync(bp, 'utf8'));
    const drops = Object.keys(base).filter(k => now[k] < base[k] * 0.98).map(k => `${k} ${base[k]}→${now[k]}`);
    if (drops.length) throw new Error(`Amazonリンクのあるページ・リンク・URLが基準値から2%以上減りました（${drops.join('、')}）。意図した変更なら BASELINE=update node build.mjs で基準値を更新してください`);
    console.log(`収益の見張り: Amazonリンクのあるページ ${now.pagesWithAmazon}（基準 ${base.pagesWithAmazon}）・リンク ${now.amazonLinks}（基準 ${base.amazonLinks}）・URL ${now.urls}（基準 ${base.urls}）`);
  }
}
console.log(`built: ${datasets.length} datasets, ${nModels} model pages, ${allParts.length} part pages, ${urls.length} urls${cfg.amazonTag ? '' : '  (amazonTag 未設定)'}`);
