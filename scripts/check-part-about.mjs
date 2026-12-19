// 第1波（固有情報）の品質ゲート：node scripts/check-part-about.mjs （node build.mjs のあとに実行）
// 1つでも基準を満たさなければ終了コード1。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const A = rd('data-src/part-about.json').items;
const RK = rd('data-src/rakuten.json');
const OLD = '出品は見つかりませんでした';
const errs = [];
const res = {};

// データ
const byCat = {};
const bodies = {};
for (const [k, v] of Object.entries(A)) {
  const [ds, id] = k.split('|');
  const d = rd(`data/${ds}.json`);
  const p = d.parts.find(x => x.id === id);
  if (!p) { errs.push(`${k}: 部品がデータにない`); continue; }
  const body = v.about.map(i => i.t).join('');
  (bodies[ds] ||= {})[body] = (bodies[ds][body] || 0) + 1;
  if (v.facts.length < 3) errs.push(`${k}: 部品固有の実データが${v.facts.length}要素`);
  if (!v.about_source.length || v.about_source.some(s => !s.name || !s.url || !/^\d{4}-\d{2}-\d{2}$/.test(s.checked || ''))) errs.push(`${k}: 出典（名前・URL・確認日）が欠けている`);
  for (const i of v.about) if (!['official', 'models', 'manual'].includes(i.src)) errs.push(`${k}: 出典のない文「${i.h}」`);
  if (/最安|No\.?\s?1|ナンバーワン|一番|最高|業界初|必ず/.test(body)) errs.push(`${k}: 禁止表現`);
  if (/[¥￥]|\d円/.test(body)) errs.push(`${k}: 価格の記載`);
  if (body.includes(OLD)) errs.push(`${k}: 旧文言`);
  if (body.length < 120) errs.push(`${k}: ${body.length}字（120字未満）`);
  (byCat[v.about_category] ||= 0); byCat[v.about_category]++;
  if (p.models.length <= 5 && body.length < 200) (res.under200 ||= []).push(`${id}:${body.length}字`);
}
let dup = 0;
for (const ds of Object.keys(bodies)) for (const n of Object.values(bodies[ds])) if (n > 1) dup += n;
if (dup) errs.push(`同一カテゴリ内で本文が完全一致：${dup}件`);
res.items = Object.keys(A).length; res.category = byCat; res.duplicate = dup;
res.facts = Object.values(A).reduce((m, v) => (m[v.facts.length] = (m[v.facts.length] || 0) + 1, m), {});

// 楽天：商品名・価格を保存していない（店名・URL・判定だけ）
for (const [k, v] of Object.entries(RK.items)) for (const s of v.shops || []) {
  const extra = Object.keys(s).filter(x => !['url', 'shop', 'shopType', 'aff'].includes(x));
  if (extra.length) errs.push(`rakuten.json ${k}: 余分な項目 ${extra.join(',')}`);
}

// ビルド成果物
let oldHits = 0, cheapest = 0, rendered = 0, shortSec = 0;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : /\.(html|json|xml|js)$/.test(e.name) ? [path.join(d, e.name)] : []);
for (const f of walk(DIST)) {
  const h = fs.readFileSync(f, 'utf8');
  if (h.includes(OLD)) { oldHits++; errs.push(`旧文言: ${path.relative(DIST, f)}`); }
  if (f.endsWith('.html') && /最安|No\.1|ナンバーワン/.test(h)) { cheapest++; errs.push(`禁止表現（最安・No.1）: ${path.relative(DIST, f)}`); }
}
for (const k of Object.keys(A)) {
  const id = k.split('|')[1];
  const h = fs.readFileSync(path.join(DIST, 'parts', id.toLowerCase(), 'index.html'), 'utf8');
  const m = h.match(/<h2 class="h2">この部品について（メーカー公式[\s\S]*?<p class="src">/);
  if (!m) { errs.push(`${id}: 部品ページに「この部品について」がない`); continue; }
  rendered++;
  const text = m[0].replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  if (text.length < 120) { shortSec++; errs.push(`${id}: セクション${text.length}字`); }
}
res.dist = { oldHits, cheapest, rendered, shortSec };
console.log(JSON.stringify(res, null, 1));
if (errs.length) { console.error(errs.slice(0, 50).join('\n')); process.exit(1); }
console.log('品質ゲート：すべて合格');
