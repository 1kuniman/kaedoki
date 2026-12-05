// シャープ公式サポート「冷蔵庫 別売オプション品」から data/sharp-fridge.json を作る。
// 出典：https://jp.sharp/support/refrigerator/option.html （option_data.js・product_option_data.js。2026-12-05 取得）
// 使い方: node data-src/sharp-fridge-build.mjs
// 転記：data-src/sharp-fridge-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。618部品・441機種・5,688組で照合。
// 冷蔵庫の別売品ページには交換めやすと（床保護プレート以外の）価格の記載がない。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/refrigerator/option.html';
const kindOf = name => {
  if (/浄水フィルター/.test(name)) return 'wfilter';
  if (/給水タンク/.test(name)) return 'wtank';
  if (/製氷皿|貯氷ケース|シャベル/.test(name)) return 'ice';
  if (/ポケット|たまごしきり/.test(name)) return 'pocket';
  if (/棚|トレー|トレイ/.test(name)) return 'shelf';
  if (/ケース|フタ|カバー|ボックス/.test(name)) return 'case';
  return 'acc';
};
const series = [
  { re: '^SJ-\\d', key: 'num', name: 'SJ-14E・17E・23A・61SSRほか（数字で始まる形名）' },
  { re: '^SJ-[A-D]', key: 'ad', name: 'SJ-A〜D（SJ-AF50H・D15K・D23Jほか）' },
  { re: '^SJ-[E-G]', key: 'eg', name: 'SJ-E〜G（SJ-F501F・GD15R・GK50K・GT47Dほか）' },
  { re: '^SJ-[H-M]', key: 'hm', name: 'SJ-H〜M（SJ-HV50K・KW42R・MF46R・MW46Rほか）' },
  { re: '^SJ-P', key: 'p', name: 'SJ-P（SJ-PD28K・PF46C・PW42Bほか）' },
  { re: '^SJ-[S-V]', key: 'sv', name: 'SJ-S〜V（SJ-SF50P・SV50F・TF49Cほか）' },
  { re: '^SJ-[W-Z]', key: 'wz', name: 'SJ-W〜Z（SJ-WA35W・X500M・XF47S・XW46Rほか）' },
  { re: '^JH-', key: 'jh', name: 'JH-（JH-DT50D・DT55B）' },
];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-fridge-options.tsv', amazonFile: 'data-src/sharp-fridge-amazon.json', prefix: 'SJ-',
  check: [803264139, 110910, 5688], models: 441, kindOf, series,
});
const ds = {
  maker: {
    id: 'sharp-fridge', name: 'シャープ', navName: 'シャープ冷蔵庫', nameFull: 'シャープ', category: '冷蔵庫',
    modelLabelHint: '形名は冷蔵室の内側の側面に貼られたラベルと、取扱説明書の表紙に書かれています。「SJ-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-H」「-T」などは本体色を表す記号です。検索するときは省いて入力してください。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「冷蔵庫 別売オプション品」の内容です。価格の記載はありません。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/05確認）。',
    officialShop: SRC,
    genuineNote: '浄水フィルターなどはAmazonに互換品も出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「201 337 0093」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-05',
  sourceUrl: SRC,
  sourceName: 'シャープ 冷蔵庫 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/refrigerator/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の浄水フィルター・製氷皿・ドアポケット｜部品番号（シャープ 冷蔵庫）',
  makerH1: 'シャープ 冷蔵庫の浄水フィルター・製氷皿・ポケット・棚 機種別一覧',
  makerTitle: 'シャープ 冷蔵庫の交換部品 型番別一覧｜SJ-シリーズ441機種の浄水フィルター・製氷皿・ドアポケット',
  makerDesc: 'シャープの冷蔵庫（SJ-シリーズ）の浄水フィルター・給水タンク・製氷皿・ドアポケット・棚・ケースを型番から探せます。441機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ['wfilter', 'wtank', 'ice', 'pocket', 'shelf', 'case'],
  answerKinds: ['wfilter', 'wtank', 'ice'],
  answerTitle: '自動製氷の浄水フィルター・給水タンク・製氷皿',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-fridge.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-fridge', parts, allModels);
