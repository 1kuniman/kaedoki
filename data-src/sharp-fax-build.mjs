// シャープ公式サポート「ファクシミリ 別売オプション品」から data/sharp-fax.json を作る。
// 出典：https://jp.sharp/support/fax/option.html （option_data.js・product_option_data.js。2026-12-10 取得）
// 使い方: node data-src/sharp-fax-build.mjs
// 転記：data-src/sharp-fax-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/fax/option.html';
const kindOf = name => {
  if (/ギア（/.test(name)) return 'gear';
  if (/インク/.test(name)) return 'ink';
  if (/紙|ペーパー/.test(name)) return 'paper';
  if (/充電池/.test(name)) return 'cell';
  if (/子機/.test(name)) return 'handset';
  return 'acc';
};
const series = [
  { re: '^UX-\\d', key: 'n', name: 'UX-（数字の機種：UX-2・UX-11ほか）' },
  { re: '^UX-[A-D]', key: 'ad', name: 'UX-A〜D（UX-D27CLほか）' },
  { re: '^UX-[E-N]', key: 'en', name: 'UX-E〜N（UX-E1CL・F2CLほか）' },
  { re: '^UX-[O-Z]', key: 'oz', name: 'UX-T〜Y（UX-W60CLほか）' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-fax'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-fax-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-fax-amazon.json', prefix: 'UX-',
  check: [545062472, 34674, 1963], models: 218, kindOf, series, shared: SHARED, skip, modelFilter: '^UX-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-fax', name: 'シャープ', navName: 'シャープFAX', nameFull: 'シャープ', category: 'ファクシミリ（FAX）',
    modelLabelHint: '形名は本体の底面や背面に貼られたラベルと、取扱説明書の表紙に書かれています。「UX-」から始まる英数字です。',
    modelNote: '形名の末尾の「CL」「CW」は親機・子機の構成（子機1台付き・2台付きなど）を表す記号です。',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '品番は、シャープ公式サポート「ファクシミリ 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'インクリボンや充電池はAmazonに互換品も多く出品されています。純正品は商品名に品番と「シャープ」「純正」が入っています。',
  },
  checkedAt: '2026-12-10',
  sourceUrl: SRC,
  sourceName: 'シャープ ファクシミリ 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/fax/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '消耗品',
  modelTitle: '{id} のインクリボン・充電池｜品番（シャープ FAX）',
  makerH1: 'シャープ FAXのインクリボン・記録紙・充電池 機種別一覧',
  makerTitle: 'シャープ FAXのインクリボン・充電池 型番別一覧｜UX-シリーズ{n}機種の品番'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのFAX（UX-シリーズ）のインクリボン（UX-NR8G・UX-NR9Gなど）・感熱記録紙・充電池・増設子機を型番から探せます。{n}機種それぞれに対応する品番と希望小売価格を、メーカー公式の別売オプション品情報から一覧にしています。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["ink", "paper", "gear", "cell", "handset"],
  answerKinds: ["ink", "paper", "cell"],
  answerTitle: 'インクリボン・記録紙・充電池の品番',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-fax.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-fax', parts, allModels);
