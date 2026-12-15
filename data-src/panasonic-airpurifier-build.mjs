// パナソニック 空気清浄機・加湿空気清浄機のデータを作る
//   node data-src/panasonic-airpurifier-build.mjs
// 材料：
//   data-src/panasonic-airpurifier-catalog.json … 総合カタログ（PDF）から作った元のデータ（交換めやすはここだけ）
//   data-src/panasonic-airpurifier-site.tsv     … パナソニック公式「消耗品・別売品」空気清浄機カテゴリの各商品ページ
//   data/panasonic-humidifier.json              … 加湿機の別売品資料に載っている加湿フィルターのうち、空気清浄機で使うもの（shared）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CHECKED = '2026-12-16';
const SITE = id => `https://panasonic.jp/consumables/products/${id}.html`;

// ---- 公式サイトの取得内容（取得時の内容と同じか検査）----
const tsv = rd('data-src/panasonic-airpurifier-site.tsv');
const lines = tsv.split('\n').filter(l => l && !l.startsWith('#'));
let h = 0; for (const c of lines.join('\n')) h = (h * 31 + c.codePointAt(0)) >>> 0;
if (lines.length !== 60 || h !== 2359228693) throw new Error(`site.tsv が取得時と違う: ${lines.length}行 hash=${h}`);
const site = lines.map(l => {
  const [id, name, eol, old, newer, price, store, models] = l.split('\t');
  return { id, name, eol: eol === '1', old: old ? old.split(',') : [], newer: newer || null, price: price ? +price : null, models: models.split('/') };
});

// 色柄コード（-CK・-T）の付いた品番は、同じ表に本体品番があるのでまとめる
// （パナソニックの表に「品番末尾に「-K」や「-W」がある場合は、色柄コードです。」とある）
const base = m => m.replace(/-(CK|T)$/, '');
const normModels = ms => {
  const set = new Set(ms);
  for (const m of ms) if (m !== base(m) && !set.has(base(m))) throw new Error(`色柄コードの本体品番が表にない: ${m}`);
  return [...new Set(ms.map(base))];
};

// 部品の種類：公式の商品名に書かれていることだけで決める（「空気清浄機交換フィルター」などは種類を書かない）
const kindOf = name => /加湿/.test(name) ? 'humid' : /一体型/.test(name) ? 'combo' : /セット/.test(name) ? 'set' : /集じん/.test(name) ? 'dust' : /脱臭/.test(name) ? 'deo' : 'pfilter';
const nameOf = name => name.replace(/･/g, '・').replace(/^空気清浄機(?=集じん)/, '');

// ---- 元のデータ（総合カタログ）----
const cat = JSON.parse(rd('data-src/panasonic-airpurifier-catalog.json'));
const hum = JSON.parse(rd('data/panasonic-humidifier.json'));

const parts = [];
const siteById = Object.fromEntries(site.map(s => [s.id, s]));
// 1) カタログにある部品：交換めやす・機種はそのまま。公式サイトの対応機種を足す（価格はカタログと同じことを確認）
for (const p of cat.parts) {
  const s = siteById[p.id];
  if (!s) { parts.push(p); continue; }
  if (s.price !== p.price) throw new Error(`価格がカタログと違う: ${p.id} ${p.price} / ${s.price}`);
  const add = normModels(s.models).filter(m => m.startsWith('F-') && !p.models.includes(m));
  parts.push({ ...p, models: [...p.models, ...add], sources: [[cat.sourceUrl, cat.sourceName], [SITE(p.id), `パナソニック公式 消耗品・別売品 ${p.id}`]], listNote: 'パナソニック総合カタログと公式の消耗品・別売品サイトの適用機種表' });
}
// 2) 公式サイトだけにある部品（フロントパネルは消耗品ではないので除く）
const catIds = new Set(cat.parts.map(p => p.id));
for (const s of site) {
  if (catIds.has(s.id) || /^FFJ/.test(s.id)) continue;
  const models = normModels(s.models).filter(m => m.startsWith('F-'));
  if (!models.length) continue; // 加湿機（FE-）だけで使う部品は加湿機のデータにある
  const fromHum = hum.parts.find(p => p.id === s.id);
  if (fromHum) {
    // 加湿機のデータに部品ページがある部品：ここでは適用機種だけ持つ
    if (fromHum.price !== s.price) throw new Error(`価格が加湿機データと違う: ${s.id}`);
    parts.push({ ...fromHum, models, shared: true });
    continue;
  }
  const note = [s.eol ? '生産終了（パナソニック公式）' : '', s.newer ? `最新品番は ${s.newer}` : ''].filter(Boolean).join('。');
  parts.push({
    id: s.id, name: nameOf(s.name), kind: kindOf(s.name), pack: 1, price: s.price, life: null,
    lifeNote: 'パナソニック公式の消耗品・別売品ページには交換のめやすの記載がありません。取扱説明書で確認してください。',
    models, source: SITE(s.id),
    ...(note ? { stockNote: note } : {}),
    ...(s.old.length ? { replaces: s.old } : {}),
    ...(s.newer ? { newer: s.newer } : {}),
  });
}
// 3) 加湿機の別売品資料にある加湿フィルターのうち、公式サイトの空気清浄機の機種で使うもの（サイトの空気清浄機カテゴリには無い）
const siteModels = new Set(parts.flatMap(p => p.models));
for (const p of hum.parts) {
  if (parts.some(x => x.id === p.id)) continue;
  const ms = p.models.filter(m => m.startsWith('F-') && siteModels.has(m));
  if (ms.length) parts.push({ ...p, models: ms, shared: true });
}

// 最新品番があるなら、生産終了品の部品ページから最新品番へ
const ids = new Set(parts.map(p => p.id));
for (const p of parts) if (p.stockNote && /最新品番は (\S+)/.test(p.stockNote)) {
  const n = p.stockNote.match(/最新品番は (\S+)/)[1];
  if (!ids.has(n)) throw new Error(`最新品番の部品がない: ${p.id} → ${n}`);
}

const out = {
  ...cat,
  maker: {
    ...cat.maker,
    modelLabelHint: '品番は本体の側面または背面のラベルに書かれています。「F-VX」「F-VC」「F-PX」「F-PD」などから始まる英数字です。',
    partialNote: 'このページの部品は、パナソニック総合カタログの交換フィルター表と、パナソニック公式の消耗品・別売品サイト（空気清浄機）に載っているものです。どちらにもない部品は、取扱説明書で確認してください。交換のめやすはカタログに載っている部品だけ表示しています。',
    officialShop: 'https://panasonic.jp/consumables/',
  },
  checkedAt: CHECKED,
  guideNotesLifeOnly: true, // 交換時期ガイドの「条件」には、交換めやすがある部品だけ載せる
  primaryKinds: ['humid', 'dust', 'deo', 'combo', 'set', 'pfilter'],
  sourceKind: 'メーカー総合カタログ・公式の消耗品・別売品サイト',
  sourceName: 'パナソニック 空気清浄機 総合カタログ 2025-26（PDF）・パナソニック公式 消耗品・別売品',
  series: [
    { re: '^F-VX70D$', key: 'vx70d', name: 'F-VX70D' },
    { re: '^F-VX(H|G|GB|F|E|D|C|B)\\d|^F-VX\\d|^F-VE|^F-VDC|^F-VR|^F-VX[A-Z]{1,2}35', key: 'old', name: 'F-VXH・F-VXG・F-VXF系ほか' },
    { re: '^F-VX[A-Z]{1,2}(70|80S|90)$|^F-VC70X', key: 'v70', name: 'F-VX◯70・90' },
    { re: '^F-VX[A-Z]5[05]$|^F-VC5[05]X', key: 'v55', name: 'F-VX◯55' },
    { re: '^F-VX[A-Z]40$', key: 'v40', name: 'F-VX◯40' },
    { re: '^F-VK', key: 'vk', name: 'F-VK◯20' },
    { re: '^F-PX', key: 'px', name: 'F-PX（空気清浄機）' },
    { re: '^F-PD|^F-PJD', key: 'pd', name: 'F-PD・F-PJD（空気清浄機）' },
    { re: '^F-P', key: 'pother', name: 'F-PS・F-PSAほか（空気清浄機）' },
  ],
  parts,
};
// 元のデータにあった機種が全部残っていることを確認（URLを消さない）
const before = new Set(cat.parts.flatMap(p => p.models));
const after = new Set(out.parts.filter(p => !p.shared).flatMap(p => p.models).concat(out.parts.filter(p => p.shared).flatMap(p => p.models)));
for (const m of before) if (!after.has(m)) throw new Error(`機種が消える: ${m}`);
const re = out.series.map(s => new RegExp(s.re));
const noSeries = [...after].filter(m => !re.some(r => r.test(m)));
if (noSeries.length) throw new Error(`シリーズに入らない機種: ${noSeries.join(',')}`);

fs.writeFileSync(path.join(ROOT, 'data/panasonic-airpurifier.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`panasonic-airpurifier: ${after.size}機種・部品${out.parts.filter(p => !p.shared).length}点（ほか加湿機データと共通${out.parts.filter(p => p.shared).length}点）`);
