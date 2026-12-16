// Creators API で、部品の Amazon 出品を確認する（GitHub Actions の amazon-check から手動実行）。
//
// 使い方:
//   node scripts/amazon-check.mjs search [データセットID,...] [最大件数]
//     … ASINがなく「ボタンなし」「検索」の判定もまだの部品を、メーカー名＋部品番号で検索して判定する
//   node scripts/amazon-check.mjs recheck [データセットID,...] [最大件数]
//     … 前回「ボタンなし」だった部品を同じ基準で見直す
//   node scripts/amazon-check.mjs verify
//     … 登録済みのASINが今も取得できるか、商品名に部品番号が入っているかを確かめる
//
// 出力:
//   amazon-decisions.json … 判定結果（ASINと判定だけ。商品名は入れない）。これをもとにClaudeがPRを作る
//   amazon-review.md      … 確認用（商品名を含む）。Amazonから取得した情報なので保存・転載しない（Artifactは1日で消える）
//
// 判定ルール（2026-12-06 からの手作業の基準と同じ）:
//   asin  … 商品名に部品番号がそのまま入り（前後に英数字が続かない。10桁の番号は別の10桁番号を含まない）、
//            メーカー名（日本語・英字）か「純正」が入り、互換・代替・セットなどの語を含まない出品
//   search… asin の条件は満たさないが、部品番号がそのまま入っていて互換などの語を含まない出品がある
//   {}    … どちらもない（ボタンなし）
// ログには件数だけを出し、商品名は出さない。
import fs from 'node:fs';
import path from 'node:path';
import { hasCredentials, searchItems, getItems } from './creators-api.mjs';
import { BRAND, COMPAT, BAD, own } from './amazon-rules.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const [mode = 'search', dsArg = '', limitArg = ''] = process.argv.slice(2);
const onlyDs = dsArg ? new Set(dsArg.split(',').map(s => s.trim()).filter(Boolean)) : null;
const limit = +limitArg || Infinity;

const titleOf = it => it?.itemInfo?.title?.displayValue || '';
const brandOf = it => it?.itemInfo?.byLineInfo?.brand?.displayValue || '';

function loadParts() {
  // ASINは data/*.json の asin と data-src/asins.json（ビルド時に足される分）の両方を見る
  const ASINS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src/asins.json'), 'utf8'));
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter(f => f.endsWith('.json')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
    for (const p of d.parts) if (!p.shared) out.push({ ds: d.maker.id, maker: d.maker.name, p: ASINS[p.id] && !p.asin ? { ...p, asin: ASINS[p.id] } : p });
  }
  return out;
}

if (!hasCredentials()) { console.log('Creators API の認証情報がないため終了します（Secrets: CREATORS_API_CREDENTIAL_ID / CREATORS_API_CREDENTIAL_SECRET）。'); process.exit(0); }
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 日本時間の日付
const RES = ['itemInfo.title', 'itemInfo.byLineInfo'];

if (mode === 'search' || mode === 'recheck') {
  // search：まだ判定していない部品。recheck：前回「ボタンなし」だった部品（その後に出品されたかを見直す）
  const targets = loadParts().filter(x => !x.p.asin && (mode === 'recheck' ? x.p.noAmazon : !x.p.noAmazon && !x.p.amazonQuery) && (!onlyDs || onlyDs.has(x.ds))).slice(0, limit);
  const results = {}; const count = { asin: 0, search: 0, none: 0, error: 0 };
  let md = `# Amazon出品の確認（search、${new Date().toISOString()}）\n\nAmazonから取得した商品名を含むため、保存・転載しない（24時間以内に破棄）。\n`;
  for (const { ds, maker, p } of targets) {
    md += `\n## ${ds} / ${p.id}（${p.name || ''}）\n`;
    try {
      const items = await searchItems(`${maker} ${p.id}`, cfg.amazonTag, RES, 10);
      const rows = items.map(it => {
        const t = titleOf(it), b = brandOf(it), o = own(p.id, t), c = COMPAT.test(t), bad = BAD.test(t);
        // ブランド欄（byLineInfo.brand）がメーカーのものだけを純正とみなす（2026-12-16：互換品メーカーが商品名にメーカー名を入れているため、商品名では判定しない）
        const br = (BRAND[maker] || /$^/).test(b);
        return { asin: it.asin, t, b, o, c, bad, gen: o && !c && !bad && br, ok: o && !c };
      });
      const pick = rows.find(r => r.gen && /純正/.test(r.t)) || rows.find(r => r.gen);
      const dec = pick ? { asin: pick.asin } : rows.some(r => r.ok) ? { search: true } : {};
      (results[ds] ||= {})[p.id] = dec;
      count[pick ? 'asin' : dec.search ? 'search' : 'none']++;
      md += `判定: ${pick ? `asin ${pick.asin}` : dec.search ? 'search' : 'なし'}\n`;
      for (const r of rows) md += `- \`${r.asin}\` ${r.gen ? '◎' : r.ok ? '○' : '×'}${r.c ? '［互換等］' : ''}${r.bad ? '［セット等］' : ''} ${r.t.slice(0, 90)}${r.b ? `（${r.b}）` : ''}\n`;
    } catch (e) {
      count.error++; md += `取得失敗: ${e.message.slice(0, 120)}\n`;
      if (count.error <= 3) console.error(`取得失敗（${p.id}）: ${e.message.slice(0, 300)}`); // APIのエラー文のみ。商品名は含まない
      if (/token/.test(e.message)) { console.error(e.message); break; }
    }
  }
  fs.writeFileSync('amazon-decisions.json', JSON.stringify({ mode, checkedAt: today, rule: 'scripts/amazon-check.mjs の判定ルール（Creators API searchItems、メーカー名＋部品番号、上位10件。ASINはAmazonのブランド欄がメーカーのものに限る）', results }, null, 1) + '\n');
  fs.writeFileSync('amazon-review.md', md);
  console.log(`対象 ${targets.length} 件：asin ${count.asin}・search ${count.search}・なし ${count.none}・失敗 ${count.error}`);
} else if (mode === 'verify') {
  const all = loadParts().filter(x => x.p.asin && (!onlyDs || onlyDs.has(x.ds)));
  const byAsin = {}; for (const x of all) (byAsin[x.p.asin] ||= []).push(x);
  const asins = Object.keys(byAsin);
  const got = await getItems(asins, cfg.amazonTag, ['itemInfo.title']);
  const results = {}; const count = { ok: 0, mismatch: 0, missing: 0 };
  let md = `# 登録済みASINの確認（verify、${new Date().toISOString()}）\n\nAmazonから取得した商品名を含むため、保存・転載しない（24時間以内に破棄）。\n`;
  for (const a of asins) for (const { ds, p } of byAsin[a]) {
    const it = got[a]; const st = !it ? 'missing' : own(p.id, titleOf(it)) ? 'ok' : 'mismatch';
    count[st]++; (results[ds] ||= {})[p.id] = { asin: a, status: st };
    if (st !== 'ok') md += `- ${ds} / ${p.id} \`${a}\` ${st}${it ? `：${titleOf(it).slice(0, 90)}` : ''}\n`;
  }
  fs.writeFileSync('amazon-decisions.json', JSON.stringify({ mode, checkedAt: today, results }, null, 1) + '\n');
  fs.writeFileSync('amazon-review.md', md);
  console.log(`ASIN ${asins.length} 件：ok ${count.ok}・商品名に部品番号なし ${count.mismatch}・取得できず ${count.missing}`);
} else {
  console.error(`mode は search・recheck・verify のどれか: ${mode}`); process.exit(1);
}
