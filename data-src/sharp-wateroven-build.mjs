// シャープ公式サポート「ヘルシオ トースター／ヘルシオ グリエ／ヘルシオ グリエレンジ 別売オプション品」から data/sharp-wateroven.json を作る。
// 出典：https://jp.sharp/support/wateroven/option.html （option_data.js・product_option_data.js。2026-12-12 取得）
// 使い方: node data-src/sharp-wateroven-build.mjs
// 転記：data-src/sharp-wateroven-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/wateroven/option.html';
const kindOf = name => {
  if (/取扱説明書|クックブック|メニュー集/.test(name)) return 'manual';
  if (/水タンク/.test(name)) return 'wtank';
  if (/焼き網/.test(name)) return 'rack';
  if (/トレイ|トレー/.test(name)) return 'tray';
  return 'acc';
};
const series = [
  { re: '^AX-', key: 'ax', name: 'AX-' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-wateroven'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-wateroven-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-wateroven-amazon.json', prefix: 'AX-',
  check: [438084295, 807, 47], models: 6, kindOf, series, shared: SHARED, skip, modelFilter: '^AX-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-wateroven', name: 'シャープ', navName: 'シャープ グリエ', nameFull: 'シャープ', category: 'ヘルシオ グリエ・トースター',
    modelLabelHint: '形名は「AX-」から始まる英数字です。',
    modelNote: '',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「ヘルシオ トースター／ヘルシオ グリエ／ヘルシオ グリエレンジ 別売オプション品」の内容です（取扱説明書・メニュー集類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋部品番号」での検索結果を開きます。互換品も表示されることがあるので、商品名の部品番号で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: '部品番号は「350 421 0084」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-12',
  sourceUrl: SRC,
  sourceName: 'シャープ ヘルシオ トースター／ヘルシオ グリエ／ヘルシオ グリエレンジ 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/wateroven/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: '部品',
  modelTitle: '{id} の水タンク・トレイ・焼き網｜部品番号（シャープ ヘルシオ）',
  makerH1: 'シャープ ヘルシオ グリエ・トースターの交換部品 機種別一覧',
  makerTitle: 'シャープ ヘルシオ グリエ・トースターの交換部品 型番別一覧｜水タンク・トレイ・焼き網'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのヘルシオ グリエ・ヘルシオ トースター・ヘルシオ グリエレンジ（AX-H1・AX-GR1など）の水タンク・トレイ・焼き網の部品番号と希望小売価格を、シャープ公式の別売オプション品ページから{n}機種分まとめました。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["wtank", "tray", "rack"],
  answerKinds: ["wtank", "tray", "rack"],
  answerTitle: '水タンク・トレイ・焼き網の部品番号',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-wateroven.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-wateroven', parts, allModels);
