// シャープ公式サポート「除湿機 別売オプション品」から data/sharp-dehumid.json を作る。
// 出典：https://jp.sharp/support/dehumid_con/option.html （option_data.js・product_option_data.js。2026-12-06 取得）
// 使い方: node data-src/sharp-dehumid-build.mjs
// 転記：data-src/sharp-dehumid-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。取扱説明書・クックブック類は除いた。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/dehumid_con/option.html';
const kindOf = name => {
  if (/排水タンク/.test(name)) return 'drain';
  if (/タンクふた|フロート/.test(name)) return 'drainpart';
  if (/プラズマクラスター/.test(name)) return 'pcu';
  if (/脱臭フィルター/.test(name)) return 'deo';
  if (/集じんフィルター/.test(name)) return 'dust';
  if (/フィルター/.test(name) && !/パネル/.test(name)) return 'filter';
  return 'acc';
};
const series = [
  { re: '^CV-[D-H]', key: 'dh', name: 'CV-D〜H（CV-DF100・EF120ほか）' },
  { re: '^CV-[J-N]', key: 'jn', name: 'CV-J〜N（CV-J120・L71・NH140ほか）' },
  { re: '^CV-[P-U]', key: 'pu', name: 'CV-P〜U（CV-P60・RH140・T190・UH160ほか）' },
  { re: '^CM-', key: 'cm', name: 'CM-（CM-J100〜U100）' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-dehumid'] || [];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-dehumid-options.tsv', amazonFile: 'data-src/sharp-dehumid-amazon.json', prefix: 'CV-',
  check: [746747475, 3074, 164], models: 41, kindOf, series, shared: SHARED,
});
const ds = {
  maker: {
    id: 'sharp-dehumid', name: 'シャープ', navName: 'シャープ除湿機', nameFull: 'シャープ', category: '除湿機',
    modelLabelHint: '形名は本体の背面や側面に貼られたラベルと、取扱説明書の表紙に書かれています。「CV-」または「CM-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-R」「-B」などは本体色を表す記号です。検索するときは省いて入力してください。本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「除湿機 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/06確認）。',
    officialShop: SRC,
    genuineNote: '純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「202 421 0088」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-06',
  sourceUrl: SRC,
  sourceName: 'シャープ 除湿機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/dehumid_con/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の排水タンク・フィルター｜部品番号（シャープ 除湿機）',
  makerH1: 'シャープ 除湿機の排水タンク・フィルター 機種別一覧',
  makerTitle: 'シャープ 除湿機の排水タンク・フィルター 型番別一覧｜CV-・CM-シリーズ41機種',
  makerDesc: 'シャープの除湿機（CV-・CM-シリーズ）の排水タンク・タンクふた・フロート・フィルター・プラズマクラスターイオン発生ユニットを型番から探せます。41機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ["drain", "drainpart", "filter", "deo", "dust", "pcu"],
  answerKinds: ["drain", "drainpart", "filter", "deo", "dust", "pcu"],
  answerTitle: '排水タンク・フィルターを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-dehumid.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-dehumid', parts, allModels);
