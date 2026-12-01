// シャープ公式サポート「洗濯機 別売オプション品」のうち、名前に「フィルター」を含む部品から data/sharp-washer.json を作る。
// 出典：https://jp.sharp/support/washer/option.html （ページが読み込む option_data.js・product_option_data.js の内容。2026-12-01 取得）
// 使い方: node data-src/sharp-washer-build.mjs
// 取得した内容は data-src/sharp-washer-options.tsv に「|」区切りで転記してある。
//   列：部品番号|品名|価格|注記|生産終了(1)|適用機種（「ES-」を省略。「!」で始まるものは形名そのまま。「@n」は末尾の機種リスト）
// 取得元の「部品:機種」2060組・563機種・83部品と一致することをハッシュで検査する。
// 適用機種が1つもない部品（ES-LT1・ES-LP2ほか）は、取得元に機種の対応がないのでサイトには載せない。
// 洗濯機の別売品ページには交換めやすの記載がないため、hideLife: true にしている。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://jp.sharp/support/washer/option.html';

const kindOf = name => {
  if (/^糸くずフィルター/.test(name)) return 'lint';
  if (/^乾燥フィルター/.test(name)) return 'dry';
  if (/^吸気フィルター/.test(name)) return 'intake';
  if (/^排気フィルター/.test(name)) return 'exhaust';
  if (/^給水弁用フィルター/.test(name)) return 'valve';
  if (/^ふろ水/.test(name)) return 'bath';
  if (/^タンクフィルター/.test(name)) return 'tank';
  if (/^フィルターキャップ/.test(name)) return 'acc';
  throw new Error('種類が決まらない: ' + name);
};

const AMZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-washer-amazon.json'), 'utf8'));

const lines = fs.readFileSync(path.join(ROOT, 'data-src/sharp-washer-options.tsv'), 'utf8').trim().split('\n').map(l => l.split('|'));
const alias = Object.fromEntries(lines.filter(r => r[0].startsWith('@')).map(r => [r[0], r[1].split(',')]));
const model = m => m.startsWith('!') ? m.slice(1) : 'ES-' + m;
const rows = lines.filter(r => !r[0].startsWith('@')).map(([id, name, price, note, eol, list]) => ({
  id, name, price, note, eol: eol === '1',
  models: list ? list.split(',').flatMap(t => alias[t] || [t]).map(model) : [],
}));

const pairs = rows.flatMap(r => r.models.map(m => `${r.id}:${m}`)).sort().join('|');
let h = 0; for (const ch of pairs) h = (h * 31 + ch.charCodeAt(0)) % 1000000007;
if (h !== 198988948 || pairs.length !== 38556 || rows.length !== 83) throw new Error(`転記が取得元と一致しない: hash=${h} len=${pairs.length} rows=${rows.length}`);

const parts = rows.filter(r => r.models.length).map(r => {
  const p = { id: r.id, name: r.name, kind: kindOf(r.name), pack: 1 };
  const labels = [];
  if (r.price && !/^\d+$/.test(r.price)) labels.push(r.price);
  if (r.note) labels.push(r.note);
  if (labels.length) p.typeLabel = labels.join('。');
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
  { re: '^ES-\\d', key: 'num', name: 'ES-45E8・55E9・7S1ほか（数字で始まる形名）' },
  { re: '^ES-[A-F]', key: 'af', name: 'ES-A〜F（ES-A200・D75E2・FG55Jほか）' },
  { re: '^ES-G[A-E]', key: 'ge', name: 'ES-GE（ES-GE5K・GE6K・GE7Kほか）' },
  { re: '^ES-G', key: 'g', name: 'ES-G・GV・GW・GX（ES-G110・GV10L・GX9Aほか）' },
  { re: '^ES-[H-P]', key: 'hp', name: 'ES-H〜P（ES-H10G・KS70W・PW11K・PX10Bほか）' },
  { re: '^ES-S', key: 's', name: 'ES-S（ES-S7K・SW11L・SV8Lほか）' },
  { re: '^ES-T', key: 't', name: 'ES-T・TG・TX（ES-T717・TG60L・TX8Lほか）' },
  { re: '^ES-[U-Z]', key: 'uz', name: 'ES-U〜Z（ES-V600・W114・X12C・Z300ほか）' },
  { re: '^ESN', key: 'other', name: 'その他' },
];
const res = series.map(s => new RegExp(s.re));
const allModels = [...new Set(parts.flatMap(p => p.models))];
const unmatched = allModels.filter(m => !res.some(r => r.test(m)));
if (unmatched.length) throw new Error('シリーズ未分類: ' + unmatched.join(' '));
if (allModels.length !== 563) throw new Error('機種数が取得元（563）と違う: ' + allModels.length);
const primaryKinds = ['lint', 'dry', 'intake', 'exhaust', 'bath', 'valve', 'tank'];
const noPrimary = allModels.filter(m => !parts.some(p => primaryKinds.includes(p.kind) && p.models.includes(m)));
if (noPrimary.length) throw new Error('主要部品がない機種: ' + noPrimary.join(' '));

const ds = {
  maker: {
    id: 'sharp-washer', name: 'シャープ', navName: 'シャープ洗濯機', nameFull: 'シャープ', category: '洗濯機',
    modelLabelHint: '形名は本体に貼られたラベルと、取扱説明書の表紙に書かれています。「ES-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-N」「-RL」「-RR」などは本体色やドアの開き方を表す記号です。検索するときは省いて入力してください。乾燥フィルターなど、本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「洗濯機 別売オプション品」のうち、名前に「フィルター」が付く部品です。ふた・タンク・ホースなどの部品は、出典の公式ページで確認してください。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/01確認）。',
    officialShop: SRC,
    genuineNote: 'Amazonには互換の糸くずフィルターも多く出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「210 337 0474」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-01',
  sourceUrl: SRC,
  sourceName: 'シャープ 洗濯機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/washer/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: 'フィルター',
  modelTitle: '{id} の糸くずフィルター・乾燥フィルター｜部品番号（シャープ 洗濯機）',
  makerH1: 'シャープ 洗濯機の糸くずフィルター・乾燥フィルター 機種別一覧',
  makerTitle: 'シャープ 洗濯機の糸くずフィルター・乾燥フィルター 型番別一覧｜ES-シリーズ563機種の部品番号',
  makerDesc: 'シャープの洗濯機（ES-シリーズ）の糸くずフィルター・乾燥フィルター・吸気フィルターなどを型番から探せます。563機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds,
  answerKinds: primaryKinds,
  answerTitle: '洗濯機のフィルターを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-washer.json'), JSON.stringify(ds, null, 1) + '\n');
const c = k => parts.filter(p => p.kind === k).length;
console.log(`sharp-washer: ${parts.length} parts (lint ${c('lint')}, dry ${c('dry')}, intake ${c('intake')}, exhaust ${c('exhaust')}, valve ${c('valve')}, bath ${c('bath')}, tank ${c('tank')}, acc ${c('acc')}), ${allModels.length} models, Amazon直リンク ${parts.filter(p => p.asin).length}・検索 ${parts.filter(p => p.amazonQuery).length}・なし ${parts.filter(p => p.noAmazon).length}`);
