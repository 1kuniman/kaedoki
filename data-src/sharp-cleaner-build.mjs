// シャープ公式サポート「掃除機 別売オプション品」のうち、フィルターとバッテリーから data/sharp-cleaner.json を作る。
// 出典：https://jp.sharp/support/cleaner/option.html （ページが読み込む option_data.js・product_option_data.js の内容。2026-12-01 取得）
// 使い方: node data-src/sharp-cleaner-build.mjs
// 対象：名前に「フィルター」「HEPA」「バッテリー」を含み、「カバー」「ケース」「ホルダー」を含まない部品。
// 取得した内容は data-src/sharp-cleaner-options.tsv に「|」区切りで転記してある（列は sharp-washer と同じ。機種は「EC-」を省略）。
// 取得元の「部品:機種」445組・157機種・159部品と一致することをハッシュで検査する。
// 掃除機の別売品ページには交換めやすの記載がないため、hideLife: true にしている。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://jp.sharp/support/cleaner/option.html';

const kindOf = name => {
  if (/^バッテリー/.test(name)) return 'battery';
  if (/^HEPA/.test(name)) return 'hepa';
  if (/^筒型フィルター/.test(name)) return 'tube';
  if (/^高性能プリーツフィルター/.test(name)) return 'pleat';
  if (/^プレフィルター/.test(name)) return 'pre';
  if (/^クリーンフィルター/.test(name)) return 'motor';
  if (/^吸気/.test(name)) return 'intake';
  if (/^排気/.test(name)) return 'exhaust';
  if (/フィルター/.test(name)) return 'vfilter';
  throw new Error('種類が決まらない: ' + name);
};

const AMZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-cleaner-amazon.json'), 'utf8'));
const lines = fs.readFileSync(path.join(ROOT, 'data-src/sharp-cleaner-options.tsv'), 'utf8').trim().split('\n').map(l => l.split('|'));
const alias = Object.fromEntries(lines.filter(r => r[0].startsWith('@')).map(r => [r[0], r[1].split(',')]));
const rows = lines.filter(r => !r[0].startsWith('@')).map(([id, name, price, note, eol, list]) => ({
  id, name, price, note: note.replace(/<br>/g, '。'), eol: eol === '1',
  models: list.split(',').flatMap(t => alias[t] || [t]).map(m => 'EC-' + m),
}));

const pairs = rows.flatMap(r => r.models.map(m => `${r.id}:${m}`)).sort().join('|');
let h = 0; for (const ch of pairs) h = (h * 31 + ch.charCodeAt(0)) % 1000000007;
if (h !== 506495509 || pairs.length !== 8307 || rows.length !== 159) throw new Error(`転記が取得元と一致しない: hash=${h} len=${pairs.length} rows=${rows.length}`);

const parts = rows.map(r => {
  const p = { id: r.id, name: r.name.replace('HEPA(ヘパ)', 'HEPA（ヘパ）'), kind: kindOf(r.name), pack: 1 };
  if (r.note) p.typeLabel = r.note;
  if (r.eol) p.stockNote = '生産終了（シャープ公式の別売品ページの表示）';
  if (/^\d+$/.test(r.price)) p.price = Number(r.price);
  const a = AMZ[r.id];
  if (!a) throw new Error('Amazonの確認結果がない: ' + r.id);
  if (a.asin) p.asin = a.asin;
  else if (a.search) p.amazonQuery = r.id;
  else p.noAmazon = true;
  p.life = null;
  p.lifeNote = 'シャープ公式の別売品ページには交換めやすの記載がありません。';
  p.models = r.models.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return p;
});

const series = [
  { re: '^EC-A', key: 'a', name: 'EC-A（EC-AR11・AS700・AX200ほか）' },
  { re: '^EC-[B-D]', key: 'bd', name: 'EC-B〜D（EC-BP7・CT12・DX100ほか）' },
  { re: '^EC-[F-H]', key: 'fh', name: 'EC-F〜H（EC-FR11・G8X・HR8・HX150ほか）' },
  { re: '^EC-[K-N]', key: 'kn', name: 'EC-K〜N（EC-KR3・KP15F・MS330・NX500ほか）' },
  { re: '^EC-[P-S]', key: 'ps', name: 'EC-P〜S（EC-PR10・PX700・SR11・SX530ほか）' },
  { re: '^EC-[T-Z]', key: 'tz', name: 'EC-U〜Z（EC-VR3S・VX700・WX310・XR3ほか）' },
];
const res = series.map(s => new RegExp(s.re));
const allModels = [...new Set(parts.flatMap(p => p.models))];
const unmatched = allModels.filter(m => !res.some(r => r.test(m)));
if (unmatched.length) throw new Error('シリーズ未分類: ' + unmatched.join(' '));
if (allModels.length !== 157) throw new Error('機種数が取得元（157）と違う: ' + allModels.length);
const primaryKinds = ['hepa', 'tube', 'pleat', 'pre', 'motor', 'intake', 'exhaust', 'vfilter', 'battery'];
const noPrimary = allModels.filter(m => !parts.some(p => primaryKinds.includes(p.kind) && p.models.includes(m)));
if (noPrimary.length) throw new Error('主要部品がない機種: ' + noPrimary.join(' '));

const ds = {
  maker: {
    id: 'sharp-cleaner', name: 'シャープ', navName: 'シャープ掃除機', nameFull: 'シャープ', category: '掃除機',
    modelLabelHint: '形名は本体に貼られたラベルと、取扱説明書の表紙に書かれています。「EC-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-N」「-P」などは本体色を表す記号です。検索するときは省いて入力してください。筒型フィルターなど、本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「掃除機 別売オプション品」のうち、フィルターとバッテリーです。ヘッド・ホース・ダストカップなどの部品は、出典の公式ページで確認してください。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/01確認）。',
    officialShop: SRC,
    genuineNote: 'Amazonには互換フィルター・互換バッテリーも出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「217 337 0576」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-01',
  sourceUrl: SRC,
  sourceName: 'シャープ 掃除機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/cleaner/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: 'フィルター',
  modelTitle: '{id} のフィルター・バッテリー｜部品番号（シャープ 掃除機）',
  makerH1: 'シャープ 掃除機のフィルター・バッテリー 機種別一覧',
  makerTitle: 'シャープ 掃除機のフィルター・バッテリー 型番別一覧｜EC-シリーズ157機種の部品番号',
  makerDesc: 'シャープの掃除機（EC-シリーズ）の筒型フィルター・HEPAクリーンフィルター・高性能プリーツフィルター・バッテリーを型番から探せます。157機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds,
  answerKinds: primaryKinds,
  answerTitle: '掃除機のフィルター・バッテリーを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-cleaner.json'), JSON.stringify(ds, null, 1) + '\n');
const c = k => parts.filter(p => p.kind === k).length;
console.log(`sharp-cleaner: ${parts.length} parts (${primaryKinds.map(k => k + ' ' + c(k)).join(', ')}), ${allModels.length} models, Amazon直リンク ${parts.filter(p => p.asin).length}・検索 ${parts.filter(p => p.amazonQuery).length}・なし ${parts.filter(p => p.noAmazon).length}`);
