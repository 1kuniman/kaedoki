// Amazonの商品画像のURLを Creators API から取り直す（毎日のデプロイの前に実行）
//   node scripts/amazon-images.mjs   → .cache/amz-img.json（git管理外）
// 規約（アソシエイト・プログラムIPライセンスおよび利用要件 第2条(h)、2026-12-16確認）：
//   画像そのものは保存・キャッシュしない。画像へのリンク（URL）は最長24時間まで保存できる。
//   → このファイルにはURLだけを入れ、build.mjs は取得から20時間を過ぎたものを使わない。
// 対象：純正品と判定して直リンクにしている部品のASINだけ（検索リンクの部品は対象外）。
// 商品名などの文字は取得しない・保存しない。失敗してもデプロイは止めない（画像なしでビルドされる）。
import fs from 'node:fs';
import path from 'node:path';
import { hasCredentials, getItems } from './creators-api.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, '.cache/amz-img.json');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const summary = (s) => { console.log(s); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + '\n'); };
fs.rmSync(OUT, { force: true }); // 前のファイルは必ず消す（失敗した日に古いURLが残らないように）

if (!hasCredentials()) { summary('商品画像：Creators API の認証情報がないため取得しませんでした（画像なしで公開）'); process.exit(0); }

const ASINS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/asins.json'), 'utf8'));
const asins = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
  for (const p of d.parts) { const a = p.asin || ASINS[p.id]; if (a && !p.noAmazon) asins.add(a); }
}

try {
  const fetchedAt = new Date().toISOString();
  const got = await getItems([...asins], cfg.amazonTag, ['images.primary.medium']);
  const items = {};
  for (const [a, it] of Object.entries(got)) {
    const m = it?.images?.primary?.medium;
    if (m && /^https:\/\/m\.media-amazon\.com\/images\//.test(m.url || '')) items[a] = [m.url, m.width || 0, m.height || 0];
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ fetchedAt, items }) + '\n');
  const sizes = Object.values(items).map(x => Math.max(x[1], x[2]));
  summary(`商品画像：対象ASIN ${asins.size}件・画像URLを取得 ${Object.keys(items).length}件（取得 ${fetchedAt}、最大辺 ${Math.min(...sizes)}〜${Math.max(...sizes)}px）`);
} catch (e) {
  fs.rmSync(OUT, { force: true });
  summary(`商品画像：取得に失敗したため画像なしで公開します（${String(e.message).slice(0, 200)}）`);
  console.log('::warning::商品画像の取得に失敗（画像なしで公開）');
}
