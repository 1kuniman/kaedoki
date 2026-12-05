// シャープ公式サポート「ヘルシオ（ウォーターオーブン） 別売オプション品」から data/sharp-healsio.json を作る。
// 出典：https://jp.sharp/support/healsio/option.html （option_data.js・product_option_data.js。2026-12-06 取得）
// 使い方: node data-src/sharp-healsio-build.mjs
// 転記：data-src/sharp-healsio-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。取扱説明書・クックブック類は除いた。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/healsio/option.html';
const kindOf = name => {
  if (/タンク/.test(name)) return 'wtank';
  if (/つゆ受け/.test(name)) return 'tsuyu';
  if (/皿|トレー/.test(name)) return 'tray';
  if (/網/.test(name)) return 'rack';
  return 'acc';
};
const series = [
  { re: '^AX-\\d', key: 'num', name: 'AX-1000・2000' },
  { re: '^AX-[A-H]', key: 'ah', name: 'AX-A〜H（AX-AW500・CA450・GX3・HC4ほか）' },
  { re: '^AX-[J-R]', key: 'jr', name: 'AX-J〜R（AX-LSX3D・MP300・PX3・RS1Dほか）' },
  { re: '^AX-[S-X]', key: 'sx', name: 'AX-S〜X（AX-SA100・UA30・XA30・XW600ほか）' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-healsio'] || [];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-healsio-options.tsv', amazonFile: 'data-src/sharp-healsio-amazon.json', prefix: 'AX-',
  check: [204438252, 9123, 486], models: 86, kindOf, series, shared: SHARED,
});
const ds = {
  maker: {
    id: 'sharp-healsio', name: 'シャープ', navName: 'シャープ ヘルシオ', nameFull: 'シャープ', category: 'ヘルシオ（ウォーターオーブン）',
    modelLabelHint: '形名は本体の扉を開けた内側や側面に貼られたラベルと、取扱説明書の表紙に書かれています。「AX-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-R」「-B」などは本体色を表す記号です。検索するときは省いて入力してください。本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「ヘルシオ（ウォーターオーブン） 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/06確認）。',
    officialShop: SRC,
    genuineNote: '純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「350 421 0145」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-06',
  sourceUrl: SRC,
  sourceName: 'シャープ ヘルシオ（ウォーターオーブン） 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/healsio/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の水タンク・つゆ受け・角皿｜部品番号（シャープ ヘルシオ）',
  makerH1: 'シャープ ヘルシオの水タンク・つゆ受け・角皿 機種別一覧',
  makerTitle: 'シャープ ヘルシオの交換部品 型番別一覧｜AX-シリーズ86機種の水タンク・つゆ受け・角皿',
  makerDesc: 'シャープのヘルシオ（ウォーターオーブン、AX-シリーズ）の水タンク・つゆ受け・角皿・調理網を型番から探せます。86機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ["wtank", "tsuyu", "tray", "rack"],
  answerKinds: ["wtank", "tsuyu", "tray", "rack"],
  answerTitle: '水タンク・つゆ受け・角皿を買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-healsio.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-healsio', parts, allModels);
