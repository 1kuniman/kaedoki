// シャープ公式サポート「オーブンレンジ・電子レンジ 別売オプション品」から data/sharp-oven.json を作る。
// 出典：https://jp.sharp/support/oven/option.html （option_data.js・product_option_data.js。2026-12-10 取得）
// 使い方: node data-src/sharp-oven-build.mjs
// 転記：data-src/sharp-oven-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/oven/option.html';
const kindOf = name => {
  if (/取扱説明書|クックブック|メニュー集/.test(name)) return 'manual';
  if (/つゆ受け/.test(name)) return 'tsuyu';
  if (/丸皿|回転網/.test(name)) return 'plate';
  if (/角皿/.test(name)) return 'tray';
  if (/水タンク/.test(name)) return 'wtank';
  if (/スチームカップ/.test(name)) return 'steamcup';
  if (/調理網/.test(name)) return 'rack';
  return 'acc';
};
const series = [
  { re: '^RE-[0-9A-C]', key: 'ac', name: 'RE-A〜C・数字' },
  { re: '^RE-[D-L]', key: 'dl', name: 'RE-D〜L' },
  { re: '^RE-[M-R]', key: 'mr', name: 'RE-M〜R' },
  { re: '^RE-S', key: 's', name: 'RE-S' },
  { re: '^RE-[T-Z]', key: 'tz', name: 'RE-T〜Z' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-oven'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-oven-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-oven-amazon.json', prefix: 'RE-',
  check: [957385117, 15984, 844], models: 510, kindOf, series, shared: SHARED, skip, modelFilter: '^RE-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-oven', name: 'シャープ', navName: 'シャープレンジ', nameFull: 'シャープ', category: 'オーブンレンジ・電子レンジ',
    modelLabelHint: '形名は本体のドアを開けた内側や背面に貼られたラベルと、取扱説明書の表紙に書かれています。「RE-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-B」などは本体色を表す記号です。',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '品番は、シャープ公式サポート「オーブンレンジ・電子レンジ 別売オプション品」の内容です（取扱説明書・クックブック類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: '丸皿・角皿はAmazonに汎用品も出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「350 293 0130」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-10',
  sourceUrl: SRC,
  sourceName: 'シャープ オーブンレンジ・電子レンジ 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/oven/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の丸皿・角皿・水タンク｜部品番号（シャープ オーブンレンジ）',
  makerH1: 'シャープ オーブンレンジ・電子レンジの丸皿・角皿・水タンク 機種別一覧',
  makerTitle: 'シャープ オーブンレンジの丸皿・角皿・水タンク 型番別一覧｜RE-シリーズ{n}機種'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのオーブンレンジ・電子レンジ（RE-シリーズ）の丸皿・角皿・水タンク・つゆ受け・スチームカップ・調理網を型番から探せます。{n}機種それぞれに合う純正部品の品番を、メーカー公式の別売オプション品情報から一覧にしています。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["plate", "tray", "wtank", "tsuyu", "steamcup", "rack"],
  answerKinds: ["plate", "tray", "wtank", "tsuyu", "rack"],
  answerTitle: '丸皿・角皿・水タンクの品番',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-oven.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-oven', parts, allModels);
