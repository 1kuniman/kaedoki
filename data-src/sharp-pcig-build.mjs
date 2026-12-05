// シャープ公式サポート「プラズマクラスターイオン発生機 別売オプション品」から data/sharp-pcig.json を作る。
// 出典：https://jp.sharp/support/pcig/option.html （option_data.js・product_option_data.js。2026-12-05 取得）
// 使い方: node data-src/sharp-pcig-build.mjs
// 転記：data-src/sharp-pcig-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。134部品・51機種・267組で照合。
// Ag+イオンカートリッジ（FZ-AG01K1/K2/K4）と IZ-C75P・IZ-C75S・IZ-C90MR は、空気清浄機のデータに部品ページの本体があるので shared。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/pcig/option.html';
const kindOf = name => {
  if (/プラズマクラスターイオン発生ユニット/.test(name)) return 'pcu';
  if (/^Ag\+/.test(name)) return 'ag';
  if (/加湿フィルター|加湿エアフィルター/.test(name)) return 'humid';
  if (/フィルター/.test(name) && !/カバー|ワク|オサエ/.test(name)) return 'filter';
  if (/アダプター|USB|充電池|電池ケース/.test(name)) return 'power';
  if (/タンク/.test(name)) return 'pctank';
  return 'acc';
};
const series = [
  { re: '^IG-[A-D0-9]', key: 'ad', name: 'IG-A〜D（IG-B20・C20・DK100ほか）' },
  { re: '^IG-[E-Z]', key: 'ez', name: 'IG-E〜N（IG-EK100・FK100・GK100・NM1Sほか）' },
];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-pcig-options.tsv', amazonFile: 'data-src/sharp-pcig-amazon.json', prefix: 'IG-',
  check: [166405108, 4941, 267], models: 51, kindOf, series, shared: ['FZ-AG01K1', 'FZ-AG01K2', 'FZ-AG01K4', 'IZ-C75P', 'IZ-C75S', 'IZ-C90MR'],
});
const ds = {
  maker: {
    id: 'sharp-pcig', name: 'シャープ', navName: 'シャープ イオン発生機', nameFull: 'シャープ', category: 'プラズマクラスターイオン発生機',
    modelLabelHint: '形名は本体の底面や背面のラベルと、取扱説明書の表紙に書かれています。「IG-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-B」「-R」などは本体色を表す記号です。検索するときは省いて入力してください。フィルターやタンクは本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号・価格・交換目安は、シャープ公式サポート「プラズマクラスターイオン発生機 別売オプション品」の内容です。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/05確認）。',
    officialShop: SRC,
    genuineNote: '交換用ユニットはAmazonに互換品も出品されています。純正品は商品名に品番（例：IZ-C90M）と「シャープ」「純正」が入っています。品番で照合してください。',
  },
  checkedAt: '2026-12-05',
  sourceUrl: SRC,
  sourceName: 'シャープ プラズマクラスターイオン発生機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/pcig/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '交換ユニット',
  modelTitle: '{id} の交換用プラズマクラスターイオン発生ユニット・フィルター｜品番と価格（シャープ）',
  makerH1: 'シャープ プラズマクラスターイオン発生機の交換ユニット・フィルター 機種別一覧',
  makerTitle: 'シャープ プラズマクラスターイオン発生機の交換ユニット 型番別一覧｜IG-シリーズ51機種',
  makerDesc: 'シャープのプラズマクラスターイオン発生機（IG-シリーズ）の交換用イオン発生ユニット・フィルター・加湿フィルター・ACアダプターを型番から探せます。51機種それぞれに合う純正部品の品番と希望小売価格を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ['pcu', 'filter', 'humid', 'ag'],
  answerKinds: ['pcu', 'filter', 'humid', 'ag'],
  answerTitle: '交換用ユニット・フィルターを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-pcig.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-pcig', parts, allModels);
