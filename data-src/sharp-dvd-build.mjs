// シャープ公式サポート「DVDレコーダー・プレーヤー 別売オプション品」から data/sharp-dvd.json を作る。
// 出典：https://jp.sharp/support/dvd/option.html （option_data.js・product_option_data.js。2026-12-12 取得）
// 使い方: node data-src/sharp-dvd-build.mjs
// 転記：data-src/sharp-dvd-options.tsv（形式は data-src/sharp-grouped-lib.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildGrouped, summary } from './sharp-grouped-lib.mjs';

const SRC = 'https://jp.sharp/support/dvd/option.html';
const kindOf = name => {
  if (/リモコン/.test(name)) return 'remote';
  return 'power';
};
const series = [
  { re: '^DV-A', key: 'a', name: 'DV-A（DV-AC52ほか）' },
  { re: '^DV-[G-N]', key: 'gn', name: 'DV-G〜N（DV-HRD20ほか）' },
  { re: '^DV-[R-T]', key: 'rt', name: 'DV-R〜T' },
];
const SHARED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-shared-parts.json'), 'utf8'))['sharp-dvd'] || [];
const SKIP_KINDS = ['manual'];
const TSV = 'data-src/sharp-dvd-options.tsv';
const skip = fs.readFileSync(path.join(ROOT, TSV), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')).filter(f => SKIP_KINDS.includes(kindOf(f[2].trim()))).map(f => f[1]);
const { parts, allModels } = buildGrouped({
  tsv: TSV, amazonFile: 'data-src/sharp-dvd-amazon.json', prefix: 'DV-',
  check: [520415314, 2146, 109], models: 76, kindOf, series, shared: SHARED, skip, modelFilter: '^DV-',
});
const N = allModels.length;
const ds = {
  maker: {
    id: 'sharp-dvd', name: 'シャープ', navName: 'シャープDVD', nameFull: 'シャープ', category: 'DVDレコーダー・プレーヤー',
    modelLabelHint: '形名は「DV-」から始まる英数字です。',
    modelNote: '',
    partsPolicy: 'シャープ公式の別売オプション品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号は、シャープ公式サポート「DVDレコーダー・プレーヤー 別売オプション品」の内容です（取扱説明書・メニュー集類は除く）。価格の記載がない部品は「—」と表示しています。Amazonのボタンは「シャープ＋部品番号」での検索結果を開きます。互換品も表示されることがあるので、商品名の部品番号で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'リモコンはAmazonに互換品も多く出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。',
  },
  checkedAt: '2026-12-12',
  sourceUrl: SRC,
  sourceName: 'シャープ DVDレコーダー・プレーヤー 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/dvd/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: 'リモコン',
  modelTitle: '{id} のリモコン｜部品番号（シャープ DVDレコーダー）',
  makerH1: 'シャープ DVDレコーダー・プレーヤーのリモコン 機種別一覧',
  makerTitle: 'シャープ DVDレコーダーのリモコン 型番別一覧｜DV-シリーズ{n}機種の部品番号'.replace('{n}', N.toLocaleString('en-US')),
  makerDesc: 'シャープのDVDレコーダー・プレーヤー（DV-AC52・DV-ACW55・DV-HRD20など）の付属リモコン・電源コードの部品番号を、シャープ公式の別売オプション品ページから{n}機種分まとめました。'.replace('{n}', N.toLocaleString('en-US')),
  primaryKinds: ["remote", "power"],
  answerKinds: ["remote", "power"],
  answerTitle: 'リモコンを買い替えるときの部品番号',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-dvd.json'), JSON.stringify(ds, null, 1) + '\n');
summary('sharp-dvd', parts, allModels);
