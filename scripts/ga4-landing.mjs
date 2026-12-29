// GA4のランディングページ別CSV（ChatGPT系）を、残す・残さない・サイトにない に仕分ける（サイトには影響しない。手元で動かす）
// 使い方：node build.mjs のあと
//   node scripts/ga4-landing.mjs A.csv <Aのセッション> <Aのoutbound> [B.csv <Bのセッション> <Bのoutbound>]
// 数は、GA4の画面で見た ChatGPT系3行（chatgpt.com・openai/organic・openai/(not set)）の合計。CSVの合計と合わないときは、行の欠けや読み取りの誤りとして止める
// 手順は company/google-index/ga4-landing.md
import fs from 'node:fs';
import path from 'node:path';

const num = s => { const v = String(s ?? '').replace(/[,\s]/g, ''); if (v === '' || v === '-') return 0; const n = Number(v); if (!Number.isFinite(n)) throw new Error(`数字として読めない: ${s}`); return n; };
const split = l => l.includes('\t') ? l.split('\t') : [...(',' + l).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => (m[1] ?? m[2] ?? '').replaceAll('""', '"')); // 先頭が空の行（合計行）でも列がずれないように、頭に , を足してから分ける
export const isChatGPT = s => /chatgpt\.com|^openai\b/i.test(s.trim());

export function parseLanding(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
  const h = lines.findIndex(l => /ランディング|landing/i.test(l));
  if (h < 0) throw new Error('見出しに「ランディング ページ」の列がない');
  const head = split(lines[h]).map(x => x.trim());
  const at = (name, re) => { const i = head.map((x, k) => re.test(x) ? k : -1).filter(k => k >= 0); if (i.length !== 1) throw new Error(`「${name}」の列が${i.length}個ある: ${head.join(' | ')}`); return i[0]; };
  const c = { page: at('ランディング ページ', /ランディング|landing/i), src: at('参照元/メディア', /参照元|source/i), ses: at('セッション', /^(セッション|セッション数|sessions)$/i), out: at('outbound_shop_click', /outbound/i) };
  const u = head.findIndex(x => /ユーザー|users/i.test(x));
  return lines.slice(h + 1).map(split)
    .filter(r => r[c.src]?.trim() && !/^(合計|総計|totals?|grand total)$/i.test(r[c.page].trim()))
    .map(r => ({ page: r[c.page].trim(), src: r[c.src].trim(), sessions: num(r[c.ses]), users: u < 0 ? 0 : num(r[u]), outbound: num(r[c.out]) }));
}
// GA4の合計は推定値なので、セッションは行の合計が少し多くなることがある。足りないときだけ止める
export function checkTotals(rows, sessions, outbound) {
  const s = rows.reduce((n, r) => n + r.sessions, 0), o = rows.reduce((n, r) => n + r.outbound, 0), bad = [];
  if (s < sessions) bad.push(`セッション：行の合計 ${s} が画面の合計 ${sessions} より少ない（行が欠けている）`);
  if (o !== outbound) bad.push(`outbound：行の合計 ${o} と画面の合計 ${outbound} が合わない`);
  return bad;
}
const lc = p => { try { p = new URL(p, 'https://kaedoki-navi.com').pathname; } catch { return p; } p = p.toLowerCase(); return p.endsWith('/') ? p : p + '/'; };
// keep・drop はパスの Set。大文字のURLは、小文字のページがあればそのページとして数え、印を付ける
export function classify(rows, { keep, drop }) {
  const m = new Map();
  for (const r of rows) {
    const raw = r.page.replace(/[?#].*$/, ''), set = /^\(not set\)$|^$/i.test(raw), u = set ? '(not set)' : lc(raw);
    const x = m.get(u) || { page: u, state: set ? '不明' : keep.has(u) ? '残す' : drop.has(u) ? '残さない' : 'サイトにない', sessions: 0, users: 0, outbound: 0, upper: false };
    x.sessions += r.sessions; x.users += r.users; x.outbound += r.outbound; if (!set && raw !== raw.toLowerCase()) x.upper = true;
    m.set(u, x);
  }
  return [...m.values()].sort((a, b) => b.outbound - a.outbound || b.sessions - a.sessions);
}
export const candidates = xs => xs.filter(x => x.state === '残さない' && x.outbound >= 1);
export function evidenceLines(xs) {
  const g = new Map();
  for (const x of xs) { const [dir, id] = x.page.split('/').filter(Boolean); if (!g.has(dir)) g.set(dir, []); g.get(dir).push(id); }
  return [...g].map(([d, ids]) => `${d}: ${ids.join(' ')}`);
}

function main(args) {
  if (![3, 6].includes(args.length)) throw new Error('使い方：node scripts/ga4-landing.mjs A.csv <Aのセッション> <Aのoutbound> [B.csv <Bのセッション> <Bのoutbound>]');
  const root = path.join(import.meta.dirname, '..'), sm = path.join(root, 'dist/sitemaps');
  const urls = pre => new Set(fs.readdirSync(sm).filter(f => f.startsWith(pre)).flatMap(f => [...fs.readFileSync(path.join(sm, f), 'utf8').matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname)));
  const site = { keep: urls('google-'), drop: urls('more-') };
  const out = [], row = c => `| ${c.join(' | ')} |`;
  const table = (head, rows) => out.push(row(head), row(head.map(() => '---')), ...rows.map(row), '');
  for (let i = 0; i < args.length; i += 3) {
    const name = i ? '期間B' : '期間A', text = fs.readFileSync(args[i], 'utf8');
    const all = parseLanding(text), rows = all.filter(r => isChatGPT(r.src));
    const bad = checkTotals(rows, num(args[i + 1]), num(args[i + 2]));
    if (bad.length) throw new Error(`${name}（${args[i]}）の読み取りを確かめてください\n- ${bad.join('\n- ')}`);
    const xs = classify(rows, site);
    out.push(`## ${name}`, '', ...text.split(/\r?\n/).filter(l => /^#.*\d{8}/.test(l)).map(l => `CSVの期間：${l.replace(/^#\s*/, '')}`), `ChatGPT系 ${rows.length}行（ほかの流入元 ${all.length - rows.length}行は除いた）`, '');
    table(['扱い', 'ページ数', 'セッション', 'outbound'], ['残す', '残さない', 'サイトにない', '不明'].map(s => { const y = xs.filter(x => x.state === s); return [s, y.length, y.reduce((n, x) => n + x.sessions, 0), y.reduce((n, x) => n + x.outbound, 0)]; }));
    table(['ページ', '扱い', 'セッション', 'outbound', '備考'], xs.map(x => [x.page, x.state, x.sessions, x.outbound, x.upper ? 'GA4では大文字のURL' : '']));
    if (!i) { const c = candidates(xs); out.push(`### 残す側へ戻す候補（残さない側で、購入クリック1回以上）：${c.length}件`, '', '```', ...evidenceLines(c), '```', ''); }
  }
  console.log(out.join('\n'));
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); } }
