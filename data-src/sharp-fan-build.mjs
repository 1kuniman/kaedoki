// シャープ公式サポート「扇風機 別売オプション品」から data/sharp-fan.json を作る。
// 出典：https://jp.sharp/support/e_fan/option.html （option_data.js・product_option_data.js。2026-12-06 取得）
// 使い方: node data-src/sharp-fan-build.mjs
// 転記：data-src/sharp-fan-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。取扱説明書・クックブック類は除いた。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/e_fan/option.html';
const kindOf = name => {
  if (/^リモコン$/.test(name)) return 'remote';
  if (/^羽根/.test(name)) return 'blade';
  if (/スピンナー/.test(name)) return 'spinner';
  if (/ガード$/.test(name)) return 'guard';
  if (/アダプター|ケーブル/.test(name)) return 'power';
  if (/プラズマクラスター/.test(name)) return 'pcu';
  if (/^フィルター/.test(name)) return 'filter';
  return 'acc';
};
const series = [
  { re: '^PJ-[A-H]', key: 'ah', name: 'PJ-A〜H（PJ-B3CXH・F3DS・H2DSほか）' },
  { re: '^PJ-[J-U]', key: 'ju', name: 'PJ-J〜U（PJ-J3AS・N3DG・S2DS・U3DSほか）' },
  { re: '^PF-', key: 'pf', name: 'PF-（PF-ETC1・JTH1ほか）' },
  { re: '^PK-', key: 'pk', name: 'PK-（PK-18S01・18S03ほか）' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-fan'] || [];
const { parts, allModels } = buildGrouped({
  tsv: 'data-src/sharp-fan-options.tsv', amazonFile: 'data-src/sharp-fan-amazon.json', prefix: 'PJ-',
  check: [839271292, 8981, 468], models: 81, kindOf, series, shared: SHARED,
});
const ds = {
  maker: {
    id: 'sharp-fan', name: 'シャープ', navName: 'シャープ扇風機', nameFull: 'シャープ', category: '扇風機',
    modelLabelHint: '形名は本体のスタンドや背面に貼られたラベルと、取扱説明書の表紙に書かれています。「PJ-」「PF-」「PK-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-R」「-B」などは本体色を表す記号です。検索するときは省いて入力してください。本体色によって部品番号が違うものがあります。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「扇風機 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/06確認）。',
    officialShop: SRC,
    genuineNote: 'リモコンなどはAmazonに互換品も出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「214 638 0088」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-06',
  sourceUrl: SRC,
  sourceName: 'シャープ 扇風機 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/e_fan/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} のリモコン・羽根・スピンナー｜部品番号（シャープ 扇風機）',
  makerH1: 'シャープ 扇風機のリモコン・羽根・部品 機種別一覧',
  makerTitle: 'シャープ 扇風機のリモコン・羽根 型番別一覧｜PJ-・PF-・PK-シリーズ81機種',
  makerDesc: 'シャープの扇風機・サーキュレーター（PJ-・PF-・PK-シリーズ）のリモコン・羽根・スピンナー・ガード・電源アダプターを型番から探せます。81機種それぞれに合う純正部品の部品番号を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds: ["remote", "blade", "spinner", "guard", "power", "pcu", "filter"],
  answerKinds: ["remote", "blade", "spinner", "power", "pcu"],
  answerTitle: 'リモコン・羽根を買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-fan.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-fan', parts, allModels);
