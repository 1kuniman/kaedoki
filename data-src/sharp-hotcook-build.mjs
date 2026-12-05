// シャープ公式サポート「ヘルシオ ホットクック 別売オプション品」から data/sharp-hotcook.json を作る。
// 出典：https://jp.sharp/support/hotcook/option.html （option_data.js・product_option_data.js。2026-12-06 取得）
// 使い方: node data-src/sharp-hotcook-build.mjs
// 転記：data-src/sharp-hotcook-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。取扱説明書・クックブック類は除いた。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/hotcook/option.html';
const kindOf = name => {
  if (/内鍋/.test(name)) return 'pot';
  if (/パッキン/.test(name)) return 'packing';
  if (/^内ぶた/.test(name)) return 'lid';
  if (/蒸気口/.test(name)) return 'steam';
  if (/まぜ技ユニット$/.test(name)) return 'mixer';
  if (/つゆ受け/.test(name)) return 'tsuyu';
  if (/電源コード/.test(name)) return 'power';
  return 'acc';
};
const series = [
  { re: '^KN-H', key: 'h', name: 'KN-HT・HW（KN-HW16G・HW24Hほか）' },
  { re: '^KN-[M-S]', key: 'ms', name: 'KN-MN・SH（KN-MN16H・SH16Wほか）' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-hotcook'] || [];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-hotcook-options.tsv', amazonFile: 'data-src/sharp-hotcook-amazon.json', prefix: 'KN-',
  check: [83626597, 4395, 225], models: 21, kindOf, series, shared: SHARED,
});
const ds = {
  maker: {
    id: 'sharp-hotcook', name: 'シャープ', navName: 'シャープ ホットクック', nameFull: 'シャープ', category: 'ヘルシオ ホットクック',
    modelLabelHint: '形名は本体の底面や背面に貼られたラベルと、取扱説明書の表紙に書かれています。「KN-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-R」「-B」などは本体色を表す記号です。検索するときは省いて入力してください。本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「ヘルシオ ホットクック 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/06確認）。',
    officialShop: SRC,
    genuineNote: '純正品は商品名に品番（例：TJ-KN1FBA）または部品番号と「シャープ」「純正」が入っています。品番で照合してください。',
  },
  checkedAt: '2026-12-06',
  sourceUrl: SRC,
  sourceName: 'シャープ ヘルシオ ホットクック 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/hotcook/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の内鍋・まぜ技ユニット・内ぶた｜部品番号（シャープ ホットクック）',
  makerH1: 'シャープ ホットクックの内鍋・まぜ技ユニット・内ぶた 機種別一覧',
  makerTitle: 'シャープ ホットクックの交換部品 型番別一覧｜KN-シリーズ21機種の内鍋・まぜ技ユニット',
  makerDesc: 'シャープのヘルシオ ホットクック（KN-シリーズ）の内鍋・まぜ技ユニット・内ぶた・パッキン・蒸気口カバーを型番から探せます。21機種それぞれに合う純正部品の品番を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ["pot", "mixer", "lid", "packing", "steam", "tsuyu"],
  answerKinds: ["pot", "mixer", "lid", "packing", "steam"],
  answerTitle: '内鍋・まぜ技ユニット・内ぶたを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-hotcook.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-hotcook', parts, allModels);
