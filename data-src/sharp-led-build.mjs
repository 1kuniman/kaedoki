// シャープ公式サポート「LEDシーリングライト 別売オプション品」から data/sharp-led.json を作る。
// 出典：https://jp.sharp/support/led_ceiling/option.html （option_data.js・product_option_data.js。2026-12-12 取得）
// 使い方: node data-src/sharp-led-build.mjs
// 転記：data-src/sharp-led-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/led_ceiling/option.html';
const kindOf = name => {
  return 'remote';
};
const series = [
  { re: '^DL-C2', key: 'c2', name: 'DL-C2' },
  { re: '^DL-C3', key: 'c3', name: 'DL-C3' },
  { re: '^DL-C4', key: 'c4', name: 'DL-C4' },
  { re: '^DL-C5', key: 'c5', name: 'DL-C5' },
  { re: '^DL-C6', key: 'c6', name: 'DL-C6' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-led'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-led-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-led-amazon.json', prefix: 'DL-',
  check: [374430359, 1013, 50], models: 50, kindOf, series, shared: SHARED, skip, modelFilter: '^DL-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-led', name: 'シャープ', navName: 'シャープLED照明', nameFull: 'シャープ', category: 'LEDシーリングライト',
    modelLabelHint: '形名は「DL-C」から始まる英数字です。',
    modelNote: '',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「LEDシーリングライト 別売オプション品」の内容です（取扱説明書・メニュー集類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋部品番号」での検索結果を開きます。互換品も表示されることがあるので、商品名の部品番号で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'リモコンはAmazonに互換品（汎用リモコン）も多く出品されています。純正品は商品名に部品番号または部品コード（CRMC-A0xxSDEZ）と「シャープ」が入っています。',
  },
  checkedAt: '2026-12-12',
  sourceUrl: SRC,
  sourceName: 'シャープ LEDシーリングライト 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/led_ceiling/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: 'リモコン',
  modelTitle: '{id} のリモコン｜部品番号（シャープ LEDシーリングライト）',
  makerH1: 'シャープ LEDシーリングライトのリモコン 機種別一覧',
  makerTitle: 'シャープ LEDシーリングライトのリモコン 型番別一覧｜DL-Cシリーズ{n}機種の部品番号'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのLEDシーリングライト（DL-C206V・DL-C303Vなど）のリモコンの部品番号（部品コード CRMC-A0xxSDEZ）を、シャープ公式の別売オプション品ページから{n}機種分まとめました。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["remote"],
  answerKinds: ["remote"],
  answerTitle: 'リモコンを買い替えるときの部品番号',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-led.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-led', parts, allModels);
