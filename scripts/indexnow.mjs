// 変わったページだけを IndexNow（Bing など）に知らせる。デプロイの後に動かす。
// 使い方: node scripts/indexnow.mjs <配置前の .indexnow-state.json>  （--dry で送信せず件数だけ）
// dist/.indexnow-state.json は build.mjs が作る「URL → 本文のハッシュ」。配置前にサーバーにあったものと比べて、増えた・変わったURLを送る。
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const prevFile = args.find(a => !a.startsWith('--'));
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const now = read(new URL('../dist/.indexnow-state.json', import.meta.url));
const prev = prevFile ? read(prevFile) : {};
if (!cfg.indexNowKey || !Object.keys(now).length) { console.log('IndexNow: 設定または状態ファイルがないため送信しません'); process.exit(0); }
const site = cfg.siteUrl.replace(/\/$/, '');
const changed = [...Object.keys(now).filter(u => prev[u] !== now[u]), ...Object.keys(prev).filter(u => !(u in now))];
console.log(`IndexNow: 変更 ${changed.length}件 / 全${Object.keys(now).length}件`);
if (dry || !changed.length) process.exit(0);
let bad = 0;
for (let i = 0; i < changed.length; i += 10000) {
  const urlList = changed.slice(i, i + 10000).map(u => site + u);
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).host, key: cfg.indexNowKey, keyLocation: `${site}/${cfg.indexNowKey}.txt`, urlList }),
  });
  console.log(`IndexNow: ${urlList.length}件 送信 → HTTP ${r.status}`);
  if (!r.ok) { bad++; console.log((await r.text()).slice(0, 300)); }
}
process.exit(bad ? 1 : 0);
