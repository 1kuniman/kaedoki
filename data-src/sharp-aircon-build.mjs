// シャープ公式サポート「エアコン 別売オプション品」のうち、リモコン・フィルター・プラズマクラスターイオン発生ユニットから data/sharp-aircon.json を作る。
// 出典：https://jp.sharp/support/air_con/option.html （ページが読み込む option_data.js・product_option_data.js の内容。2026-12-02 取得）
// 使い方: node data-src/sharp-aircon-build.mjs
// 対象：名前が「リモコン」で終わる部品（リモコンホルダーを除く）と、名前に「フィルター」「プラズマクラスター」を含む部品。
// data-src/sharp-aircon-options.tsv の形式：
//   「番号|部品番号|品名|価格|注記|」の行と、「#番号,番号|機種,機種…」の行（同じ部品の組み合わせを持つ機種をまとめたもの）。
//   機種は「AY-」を省略。「~」で始まるものは形名そのまま（AC-・JH-）。
// 取得元の「部品:機種」は6,189組だが、AZ-AC7W1:AY-40TVE5 が2回入っているので、重複を除いた6,188組・2,157機種で照合する。
// 取得元には末尾に空白のある部品番号（「2056380713 」など）が別の行としてあるので、空白を除いて1つの部品にまとめる。
// 交換の目安は公式の注記にあるものだけを、部品の説明（typeLabel）にそのまま載せる。交換めやすの欄は出さない（hideLife）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://jp.sharp/support/air_con/option.html';

const kindOf = name => {
  if (/リモコン$/.test(name)) return 'remote';
  if (/^エアーフィルター/.test(name)) return 'acfilter';
  if (/プラズマクラスター/.test(name)) return 'pcu';
  if (/フィルター/.test(name)) return 'acclean';
  throw new Error('種類が決まらない: ' + name);
};

const AMZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/sharp-aircon-amazon.json'), 'utf8'));
const lines = fs.readFileSync(path.join(ROOT, 'data-src/sharp-aircon-options.tsv'), 'utf8').trim().split('\n');
const opts = {};
const pairSet = new Set();
for (const l of lines) {
  if (l.startsWith('#')) {
    const [k, ms] = l.slice(1).split('|');
    for (const m of ms.split(',')) {
      const model = m.startsWith('~') ? m.slice(1) : 'AY-' + m;
      for (const i of k.split(',')) pairSet.add(`${opts[i].rawId}:${model}`);
    }
  } else {
    const [i, rawId, name, price, note] = l.split('|');
    opts[i] = { rawId, name, price, note };
  }
}
const pairs = [...pairSet].sort().join('|');
let h = 0; for (const ch of pairs) h = (h * 31 + ch.charCodeAt(0)) % 1000000007;
if (h !== 132155287 || pairs.length !== 117558 || pairSet.size !== 6188) throw new Error(`転記が取得元と一致しない: hash=${h} len=${pairs.length} pairs=${pairSet.size}`);

// 部品番号の空白を除いてまとめる
const byId = {};
for (const [, o] of Object.entries(opts)) {
  const id = o.rawId.trim();
  if (byId[id] && (byId[id].name !== o.name || byId[id].price !== o.price)) throw new Error('空白違いの部品で内容が違う: ' + id);
  byId[id] ||= { id, name: o.name, price: o.price, note: o.note, models: new Set() };
}
for (const pr of pairSet) { const [raw, model] = pr.split(':'); byId[raw.trim()].models.add(model); }

const clean = s => s.replace(/([。、])?\s*<br>\s*/g, (m, q) => q === '。' ? '。' : '、').replace(/、$/, '').replace(/：、/g, '：').trim();
const parts = Object.values(byId).filter(o => o.models.size).map(o => {
  const p = { id: o.id, name: o.name.replace(/\(([^)）]*)）/, '（$1）'), kind: kindOf(o.name), pack: 1 };
  const labels = [];
  if (o.price && !/^\d+$/.test(o.price)) labels.push(o.price);
  if (o.note) labels.push(clean(o.note));
  if (labels.length) p.typeLabel = labels.join('。');
  if (/^\d+$/.test(o.price)) p.price = Number(o.price);
  const a = AMZ[o.id];
  if (!a) throw new Error('Amazonの確認結果がない: ' + o.id);
  if (a.asin) p.asin = a.asin;
  else if (a.search) p.amazonQuery = o.id;
  else p.noAmazon = true;
  p.life = null;
  p.lifeNote = 'シャープ公式の別売品ページの注記に交換の目安がある部品は、部品の説明に載せています。';
  p.models = [...o.models].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return p;
});

const series = [
  { re: '^AY-\\d', key: 'num', name: 'AY-22NXE9・40TVE5ほか（数字で始まる形名）' },
  { re: '^AY-[A-D]', key: 'ad', name: 'AY-A〜D（AY-A40SX・C40DX・D56SXほか）' },
  { re: '^AY-[E-H]', key: 'eh', name: 'AY-E〜H（AY-F40X2・G40D・H56H2ほか）' },
  { re: '^AY-[J-N]', key: 'jn', name: 'AY-J〜N（AY-J40X2・L40H・N56D2ほか）' },
  { re: '^AY-[P-S]', key: 'ps', name: 'AY-P〜S（AY-P40X2・R40D・S56E2ほか）' },
  { re: '^AY-[T-Z]', key: 'tz', name: 'AY-T〜Z（AY-T40V・U40E・W40RL2・Z40SXほか）' },
  { re: '^AC-', key: 'ac', name: 'AC-（AC-22PFH・AC-40SFE2・AC-G28ATCほか）' },
  { re: '^JH-', key: 'jh', name: 'JH-（JH-D406J2ほか）' },
];
const res = series.map(s => new RegExp(s.re));
const allModels = [...new Set(parts.flatMap(p => p.models))];
const unmatched = allModels.filter(m => !res.some(r => r.test(m)));
if (unmatched.length) throw new Error('シリーズ未分類: ' + unmatched.join(' '));
if (allModels.length !== 2157) throw new Error('機種数が取得元（2157）と違う: ' + allModels.length);
const primaryKinds = ['remote', 'acfilter', 'pcu', 'acclean'];

const ds = {
  maker: {
    id: 'sharp-aircon', name: 'シャープ', navName: 'シャープ エアコン', nameFull: 'シャープ', category: 'エアコン',
    modelLabelHint: '形名は室内機の側面や前面パネルの内側に貼られたラベルと、取扱説明書の表紙に書かれています。「AY-」または「AC-」から始まる英数字です。',
    modelNote: '形名の末尾の「-W」「-N」などは本体色を表す記号です。検索するときは省いて入力してください。',
    partsPolicy: 'シャープ公式の別売品ページには、購入はお買いあげの販売店かシャープ製品取扱店へ相談するよう書かれています。一部は公式ストア「COCORO STORE」でも購入できます。',
    partialNote: '部品番号と価格は、シャープ公式サポート「エアコン 別売オプション品」のうち、リモコン・フィルター・プラズマクラスターイオン発生ユニットです。リモコンホルダーや室外機用の部品は、出典の公式ページで確認してください。Amazonのボタンは、部品番号で検索して出品が見つかった部品にだけ付けています（2026/12/02確認）。',
    officialShop: SRC,
    genuineNote: 'エアコンのリモコンは、Amazonに互換品（「〇〇用」「for SHARP」などと書かれたもの）が多く出品されています。純正品は商品名に部品番号と「シャープ」「純正」が入っています。部品番号が「205 638 0877」のように区切って書かれていることもあるので、数字が同じかを照合してください。',
  },
  checkedAt: '2026-12-02',
  sourceUrl: SRC,
  sourceName: 'シャープ エアコン 別売オプション品',
  sourceKind: 'メーカー公式の別売品検索',
  priceLabel: '希望小売価格',
  modelSourceUrl: 'https://jp.sharp/support/air_con/option_result.html?productId={id}',
  modelSourceName: 'シャープ {id} の別売オプション品',
  partWord: 'リモコン・フィルター',
  modelTitle: '{id} のリモコン・フィルター｜部品番号と価格（シャープ エアコン）',
  makerH1: 'シャープ エアコンのリモコン・フィルター 機種別一覧',
  makerTitle: 'シャープ エアコンのリモコン・フィルター 型番別一覧｜AY-・AC-シリーズ2,157機種の部品番号と価格',
  makerDesc: 'シャープのエアコン（AY-・AC-シリーズ）の純正リモコン・エアーフィルター・プラズマクラスターイオン発生ユニットを型番から探せます。2,157機種それぞれに合う部品の部品番号と希望小売価格を、メーカー公式の別売品情報から一覧にしています。',
  primaryKinds,
  answerKinds: primaryKinds,
  answerTitle: 'エアコンのリモコン・フィルターを買い替えるときの部品',
  answerPrimaryFirst: true,
  hideLife: true,
  showFrequency: false,
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/sharp-aircon.json'), JSON.stringify(ds, null, 1) + '\n');
const c = k => parts.filter(p => p.kind === k).length;
console.log(`sharp-aircon: ${parts.length} parts (${primaryKinds.map(k => k + ' ' + c(k)).join(', ')}), ${allModels.length} models, Amazon直リンク ${parts.filter(p => p.asin).length}・検索 ${parts.filter(p => p.amazonQuery).length}・なし ${parts.filter(p => p.noAmazon).length}`);
