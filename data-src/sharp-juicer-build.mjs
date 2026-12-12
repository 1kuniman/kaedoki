// シャープ公式サポート「ブレンダー／ジューサー 別売オプション品」から data/sharp-juicer.json を作る。
// 出典：https://jp.sharp/support/juicer/option.html （option_data.js・product_option_data.js。2026-12-12 取得）
// 使い方: node data-src/sharp-juicer-build.mjs
// 転記：data-src/sharp-juicer-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/juicer/option.html';
const kindOf = name => {
  if (/取扱説明書|クックブック|メニュー集/.test(name)) return 'manual';
  if (/スクリュー(?!パッキン)/.test(name)) return 'screw';
  if (/パッキン/.test(name)) return 'packing';
  if (/フィルター/.test(name)) return 'filter';
  if (/タンク(?!クリーナー|パッキン)/.test(name)) return 'jtank';
  if (/ブラシ|クリーナー/.test(name)) return 'brush';
  if (/カップ|フタ|キャップ|ストッパー|プッシャー/.test(name)) return 'jlid';
  return 'acc';
};
const series = [
  { re: '^EJ-', key: 'ej', name: 'EJ-' },
  { re: '^EM-', key: 'em', name: 'EM-' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-juicer'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-juicer-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-juicer-amazon.json', prefix: 'EJ-',
  check: [610689023, 1983, 105], models: 9, kindOf, series, shared: SHARED, skip, modelFilter: '^(EJ|EM)-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-juicer', name: 'シャープ', navName: 'シャープジューサー', nameFull: 'シャープ', category: 'ジューサー・ブレンダー',
    modelLabelHint: '形名は「EJ-」「EM-」から始まる英数字です。',
    modelNote: '',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「ブレンダー／ジューサー 別売オプション品」の内容です（取扱説明書・メニュー集類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋部品番号」での検索結果を開きます。互換品も表示されることがあるので、商品名の部品番号で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: '部品番号は「218 292 0008」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-12',
  sourceUrl: SRC,
  sourceName: 'シャープ ブレンダー／ジューサー 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/juicer/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の交換部品（スクリュー・フィルター・パッキン）｜部品番号（シャープ）',
  makerH1: 'シャープ ジューサー・ブレンダーの交換部品 機種別一覧',
  makerTitle: 'シャープ ジューサー（EJ-）・ブレンダー（EM-）の交換部品 型番別一覧｜スクリュー・フィルター・パッキン'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのスロージューサー（EJ-CP10A・EJ-GP1など）とブレンダー（EM-SB1など）の交換部品（スクリュー・フィルター・パッキン・タンク・ジュースカップ）の部品番号と希望小売価格を、シャープ公式の別売オプション品ページから{n}機種分まとめました。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["screw", "filter", "packing", "jtank", "jlid", "brush"],
  answerKinds: ["screw", "filter", "packing", "jtank"],
  answerTitle: 'スクリュー・フィルター・パッキンの部品番号',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-juicer.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-juicer', parts, allModels);
