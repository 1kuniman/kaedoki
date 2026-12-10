// シャープ公式サポート「電話機 別売オプション品」から data/sharp-tel.json を作る。
// 出典：https://jp.sharp/support/tel/option.html （option_data.js・product_option_data.js。2026-12-10 取得）
// 使い方: node data-src/sharp-tel-build.mjs
// 転記：data-src/sharp-tel-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/tel/option.html';
const kindOf = name => {
  if (/子機/.test(name)) return 'handset';
  if (/充電池/.test(name)) return 'cell';
  return 'acc';
};
const series = [
  { re: '^JD-K', key: 'jdk', name: 'JD-K（増設子機）' },
  { re: '^JD-', key: 'jd', name: 'JD-（デジタルコードレス電話機）' },
  { re: '^CJ-K', key: 'cjk', name: 'CJ-K（増設子機）' },
  { re: '^CJ-[A-L]', key: 'cjal', name: 'CJ-A〜L' },
  { re: '^CJ-[M-Z0-9]', key: 'cjmz', name: 'CJ-M〜X・数字' },
  { re: '^CL-', key: 'cl', name: 'CL-' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-tel'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-tel-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-tel-amazon.json', prefix: 'CJ-',
  check: [852445318, 15175, 872], models: 298, kindOf, series, shared: SHARED, skip, modelFilter: '^[A-Z0-9-]+$',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-tel', name: 'シャープ', navName: 'シャープ電話機', nameFull: 'シャープ', category: '電話機',
    modelLabelHint: '形名は親機・子機の底面や電池ぶたの内側のラベルと、取扱説明書の表紙に書かれています。「JD-」「CJ-」から始まる英数字です。',
    modelNote: '形名の末尾の「CL」「CW」は親機・子機の構成を表す記号です。',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '品番は、シャープ公式サポート「電話機 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: '充電池はAmazonに互換品も多く出品されています。純正品は商品名に品番と「シャープ」「純正」が入っています。',
  },
  checkedAt: '2026-12-10',
  sourceUrl: SRC,
  sourceName: 'シャープ 電話機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/tel/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '充電池・子機',
  modelTitle: '{id} の充電池・増設子機｜品番（シャープ 電話機）',
  makerH1: 'シャープ 電話機の充電池・増設子機 機種別一覧',
  makerTitle: 'シャープ 電話機の充電池・増設子機 型番別一覧｜JD-・CJ-シリーズ{n}機種'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのコードレス電話機（JD-・CJ-シリーズ）の交換用充電池・増設子機を型番から探せます。{n}機種それぞれに対応する品番を、メーカー公式の別売オプション品情報から一覧にしています。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["cell", "handset"],
  answerKinds: ["cell", "handset"],
  answerTitle: '充電池・増設子機の品番',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-tel.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-tel', parts, allModels);
