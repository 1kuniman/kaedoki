// シャープ公式サポート「ブルーレイディスクレコーダー 動作確認情報」から data/sharp-bd.json を作る。
// 出典：https://jp.sharp/support/bd/option.html （option_data.js・product_option_data.js。2026-12-10 取得）
// 使い方: node data-src/sharp-bd-build.mjs
// 転記：data-src/sharp-bd-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/bd/option.html';
const kindOf = name => {
  if (/リモコン/.test(name)) return 'remote';
  return 'power';
};
const series = [
  { re: '^4B-', key: 'b4', name: '4B-' },
  { re: '^2B-', key: 'b2', name: '2B-' },
  { re: '^BD-[A-N]', key: 'an', name: 'BD-A〜N（BD-NW520ほか）' },
  { re: '^BD-[S-W]', key: 'sw', name: 'BD-S〜W（BD-W1800ほか）' },
  { re: '^TU-', key: 'tu', name: 'TU-' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-bd'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-bd-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-bd-amazon.json', prefix: 'BD-',
  check: [190900319, 12380, 638], models: 167, kindOf, series, shared: SHARED, skip, pageName: '動作確認情報ページ', modelFilter: '^(BD|2B|4B|TU)-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-bd', name: 'シャープ', navName: 'シャープBD', nameFull: 'シャープ', category: 'ブルーレイレコーダー（AQUOSブルーレイ）',
    modelLabelHint: '形名は「4B-C」「2B-C」「BD-」などから始まる英数字です。',
    modelNote: '',
    partsPolicy: '',
    partialNote: '品番は、シャープ公式サポート「BDレコーダー・プレーヤー／4Kレコーダー 動作確認情報」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'リモコンはAmazonに互換品も多く出品されています。純正品は商品名に品番と「シャープ」「純正」が入っています。',
  },
  checkedAt: '2026-12-10',
  sourceUrl: SRC,
  sourceName: 'シャープ BDレコーダー・プレーヤー／4Kレコーダー 動作確認情報',
  sourceKind: 'メーカー公式の動作確認情報',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/bd/option.html',
  modelSourceName: 'シャープ BDレコーダー・プレーヤー／4Kレコーダー 動作確認情報',
  partWord: 'リモコン',
  modelTitle: '{id} のリモコン｜品番（シャープ AQUOSブルーレイ）',
  makerH1: 'シャープ AQUOSブルーレイのリモコン・電源コード 機種別一覧',
  makerTitle: 'シャープ AQUOSブルーレイのリモコン 型番別一覧｜BD-・2B-C・4B-Cシリーズ{n}機種'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのブルーレイディスクレコーダー（BD-・2B-C・4B-Cシリーズ）の純正リモコン・付属同等リモコン・電源コードを型番から探せます。{n}機種それぞれに対応する品番を、メーカー公式の別売オプション品情報から一覧にしています。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["remote", "power"],
  answerKinds: ["remote", "power"],
  answerTitle: 'リモコンを買い替えるときの品番',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-bd.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-bd', parts, allModels);
