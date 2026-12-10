// シャープ公式サポート「液晶テレビ（AQUOS） 別売オプション品」から data/sharp-tv.json を作る。
// 出典：https://jp.sharp/support/aquos/option.html （option_data.js・product_option_data.js。2026-12-10 取得）
// 使い方: node data-src/sharp-tv-build.mjs
// 転記：data-src/sharp-tv-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/aquos/option.html';
const kindOf = name => {
  if (/リモコン/.test(name)) return 'remote';
  if (/電源コード|ACアダプタ/.test(name)) return 'power';
  if (/壁掛け|天吊り|壁寄せ|壁ごと/.test(name)) return 'mount';
  if (/シアター|サウンド/.test(name)) return 'sound';
  return 'stand';
};
const series = [
  { re: '^8T-', key: 't8', name: '8T-（8K AQUOS）' },
  { re: '^4T-', key: 't4', name: '4T-（4K AQUOS）' },
  { re: '^2T-', key: 't2', name: '2T-（2K AQUOS）' },
  { re: '^LC-([0-3]|H)', key: 'lc1', name: 'LC-（13〜37型ほか）' },
  { re: '^LC-[4-9]', key: 'lc2', name: 'LC-（40型以上ほか）' },
  { re: '^LV-', key: 'lv', name: 'LV-' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-tv'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-tv-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-tv-amazon.json', prefix: 'LC-',
  check: [649841330, 117686, 6227], models: 689, kindOf, series, shared: SHARED, skip, modelFilter: '^(LC|2T|4T|8T|LV)-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-tv', name: 'シャープ', navName: 'シャープAQUOS', nameFull: 'シャープ', category: '液晶テレビ（AQUOS）',
    modelLabelHint: '形名は本体の背面に貼られたラベルと、取扱説明書の表紙に書かれています。「4T-C」「2T-C」「8T-C」「LC-」などから始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-B」などは本体色を表す記号です。',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '品番は、シャープ公式サポート「液晶テレビ（AQUOS） 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'リモコンはAmazonに互換品（汎用リモコン）も多く出品されています。純正品は商品名に品番と「シャープ」「純正」が入っています。',
  },
  checkedAt: '2026-12-10',
  sourceUrl: SRC,
  sourceName: 'シャープ 液晶テレビ（AQUOS） 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/aquos/option.html',
  modelSourceName: 'シャープ 液晶テレビ（AQUOS） 別売オプション品',
  partWord: 'リモコン・オプション',
  modelTitle: '{id} のリモコン・壁掛け金具｜品番（シャープ AQUOS）',
  makerH1: 'シャープ AQUOS（液晶テレビ）のリモコン・壁掛け金具 機種別一覧',
  makerTitle: 'シャープ AQUOSのリモコン・壁掛け金具 型番別一覧｜4T-C・2T-C・LC-シリーズ{n}機種'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープの液晶テレビAQUOS（4T-C・2T-C・8T-C・LC-シリーズ）の純正リモコン・付属同等リモコン・壁掛け金具・電源コードを型番から探せます。{n}機種それぞれに対応する品番を、メーカー公式の別売オプション品情報から一覧にしています。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["remote", "mount", "sound", "power", "stand"],
  answerKinds: ["remote", "power"],
  answerTitle: 'リモコンを買い替えるときの品番',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-tv.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-tv', parts, allModels);
