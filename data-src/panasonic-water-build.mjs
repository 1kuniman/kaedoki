// パナソニック 浄水器・アルカリイオン整水器・還元水素水生成器の交換用カートリッジ → data/panasonic-water.json
// 出典：パナソニック「水関連商品 交換用カートリッジ対応一覧表」（TK-JJ028-25A、記載内容は2025年4月現在）
//       https://panasonic.jp/content/dam/panasonic/jp/ja/alkaline/common/pdf/cartridge_list_202505.pdf
// 転記：data-src/panasonic-water-rows.mjs（2026-12-15。PDFのテキスト層と照合し、各カートリッジ品番の出現回数が転記の行数と一致することを確認）
// 使い方: node data-src/panasonic-water-build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS, EOL, PACK, NOTE } from './panasonic-water-rows.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://panasonic.jp/content/dam/panasonic/jp/ja/alkaline/common/pdf/cartridge_list_202505.pdf';
const LIFE = {
  '1y': { unit: 'year', value: 1, label: '1年' }, '2y': { unit: 'year', value: 2, label: '2年' },
  '6m': { unit: 'month', value: 6, label: '6か月' }, '4m': { unit: 'month', value: 4, label: '4か月' }, '3m': { unit: 'month', value: 3, label: '3か月' },
};

const byId = {};
for (const s of SECTIONS) for (const [models, carts] of s.rows) for (const [id, role, price, removes, life] of carts) {
  const p = byId[id] ||= { id, price, removes, life, roles: new Set(), models: new Set() };
  if (p.price !== price || p.removes !== removes || p.life !== life) throw new Error(`${id} の価格・除去物質数・交換目安が行によって違う`);
  p.roles.add(role);
  models.forEach(m => p.models.add(m));
}
const parts = Object.values(byId).map(o => {
  const soft = o.roles.has('軟水');
  const p = { id: o.id, name: soft ? '軟水カートリッジ' : '交換用カートリッジ', kind: 'cartridge', pack: PACK[o.id] || 1 };
  // 入数のある品番は、一覧表の交換目安が1個あたりか1箱あたりか書かれていないので、1か月あたりの費用を計算しない
  if (PACK[o.id]) { p.packLabel = `${PACK[o.id]}個入り`; p.packLifeUnknown = true; }
  p.price = o.price;
  p.typeLabel = [soft ? '除去性能：硬度成分' : `除去性能${o.removes}物質`, NOTE[o.id] && !soft ? NOTE[o.id] : ''].filter(Boolean).join('、');
  if (EOL.includes(o.id)) p.stockNote = '生産終了品のため在庫のみの取り扱い（パナソニックの一覧表の表示）';
  p.life = LIFE[o.life];
  p.lifeNote = 'パナソニック「交換用カートリッジ対応一覧表」の交換目安（2025年4月現在）。';
  p.models = [...o.models].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return p;
});

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const series = SECTIONS.map(s => ({ re: `^(${[...new Set(s.rows.flatMap(r => r[0]))].map(esc).join('|')})$`, key: s.key, name: s.name }));
const allModels = [...new Set(parts.flatMap(p => p.models))];

const ds = {
  maker: {
    id: 'panasonic-water', name: 'パナソニック', navName: 'パナソニック浄水器', nameFull: 'パナソニック', category: '浄水器・アルカリイオン整水器',
    modelLabelHint: '本体品番は「TK-」「PJ-」「TK」などから始まる英数字です。',
    modelNote: '',
    partsPolicy: 'パナソニックの一覧表では、本体ごとに「標準（装着品）」と「交換可能」のカートリッジが分かれています。どちらも、その本体に使えるカートリッジとして載っています。',
    partialNote: 'このページは、パナソニック「交換用カートリッジ対応一覧表」（記載内容は2025年4月現在）の、本体とカートリッジの対応・メーカー希望小売価格・除去性能・交換目安です。洗浄用カートリッジなどの「その他消耗品」はまだ載せていません。Amazonのボタンは「パナソニック＋品番」での検索結果を開きます。互換品も表示されることがあるので、商品名の品番で純正品かを確認してください。',
    officialShop: SRC,
    genuineNote: 'Amazonには互換カートリッジも出品されています。純正品は商品名に品番と「パナソニック」「Panasonic」が入っています。品番で照合してください。',
  },
  checkedAt: '2026-12-15',
  sourceUrl: SRC,
  sourceName: 'パナソニック 交換用カートリッジ対応一覧表（2025年4月現在）',
  sourceKind: 'メーカー公式の対応一覧表（PDF）',
  priceLabel: 'メーカー希望小売価格',
  partWord: 'カートリッジ',
  modelTitle: '{id} の交換用カートリッジ｜品番・価格・交換目安（パナソニック 浄水器・整水器）',
  makerH1: 'パナソニック 浄水器・アルカリイオン整水器の交換用カートリッジ 機種別一覧',
  makerTitle: `パナソニック 浄水器・アルカリイオン整水器のカートリッジ 型番別一覧｜TK-HS92C1・TK-CJ24C1など${allModels.length}機種`,
  makerDesc: `パナソニックの還元水素水生成器・アルカリイオン整水器・浄水器（蛇口直結型・ポット型・据置型・ビルトイン型）${allModels.length}機種の交換用カートリッジの品番、メーカー希望小売価格、除去性能、交換目安を、パナソニック公式の交換用カートリッジ対応一覧表からまとめました。`,
  primaryKinds: ['cartridge'],
  series,
  parts,
};
fs.writeFileSync(path.join(ROOT, 'data/panasonic-water.json'), JSON.stringify(ds, null, 1) + '\n');
console.log(`panasonic-water: ${parts.length} parts, ${allModels.length} models, 生産終了 ${parts.filter(p => p.stockNote).length}`);
