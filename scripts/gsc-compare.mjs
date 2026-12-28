// Search Console の2期間を比べて、落ちたページの種類と、施策2の候補を出す（サイトには影響しない。手元で動かす）
// 使い方：node build.mjs のあと
//   node scripts/gsc-compare.mjs 前のフォルダ 後のフォルダ
// フォルダに入れるもの（CSVか、画面の表を貼り付けたタブ区切り。1行目は見出し）
//   days.csv ＝「日付」の表 ／ pages.csv ＝「ページ」の表 ／ ai-days.csv・ai-pages.csv ＝ 生成AIレポートの同じ表
//   totals.json ＝ 画面上部の期間合計 {"clicks":9,"impressions":264,"aiClicks":8,"aiImpressions":174}
// 日別の合計が期間合計と合わない・生成AIが全体を上回る日があるときは、読み取りの誤りとして止める
// ページの表にサイトにないページが混ざっている・実績の一覧（gsc-evidence.txt）と食い違うときも止める（2026-12-28 追加。転記した表の上位10件のうち8件が、サイトにないページだったため）
import fs from 'node:fs';
import path from 'node:path';
import { readEvidence } from '../google-index.mjs';

const num = s => { const v = String(s ?? '').replace(/[,％%\s]/g, ''); if (v === '' || v === '-' || v === '~') return 0; const n = Number(v); if (!Number.isFinite(n)) throw new Error(`数字として読めない: ${s}`); return n; };
export function parseTable(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  const split = l => l.includes('\t') ? l.split('\t') : [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => (m[1] ?? m[2] ?? '').replaceAll('""', '"'));
  const head = split(lines[0]).map(h => h.trim());
  const at = re => head.findIndex(h => re.test(h));
  const c = at(/クリック|clicks/i), i = at(/表示回数|表示|impressions/i);
  if (c < 1 || i < 1) throw new Error(`見出しにクリック数・表示回数がない: ${lines[0]}`);
  return lines.slice(1).map(split).map(r => ({ key: r[0].trim(), clicks: num(r[c]), impressions: num(r[i]) }));
}
export const sum = rows => rows.reduce((a, r) => ({ clicks: a.clicks + r.clicks, impressions: a.impressions + r.impressions }), { clicks: 0, impressions: 0 });
export const dayKey = s => { const m = String(s).match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/); if (!m) throw new Error(`日付として読めない: ${s}`); return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; };
// 読み取りの点検。問題を文章の配列で返す
export function checkPeriod({ days, aiDays, totals }) {
  const bad = [], t = sum(days), a = sum(aiDays);
  const eq = (name, got, want) => { if (got !== want) bad.push(`${name}：日別の合計 ${got} と期間合計 ${want} が合わない`); };
  eq('クリック', t.clicks, totals.clicks); eq('表示', t.impressions, totals.impressions);
  eq('生成AIのクリック', a.clicks, totals.aiClicks); eq('生成AIの表示', a.impressions, totals.aiImpressions);
  const all = new Map(days.map(d => [dayKey(d.key), d])), ai = new Map(aiDays.map(d => [dayKey(d.key), d]));
  if (all.size !== days.length || ai.size !== aiDays.length) bad.push('同じ日付が2回ある');
  for (const k of new Set([...all.keys(), ...ai.keys()])) {
    const d = all.get(k), x = ai.get(k);
    if (!d || !x) bad.push(`${k}：片方の表にしかない`);
    else if (x.impressions > d.impressions || x.clicks > d.clicks) bad.push(`${k}：生成AI（${x.impressions}/${x.clicks}）が全体（${d.impressions}/${d.clicks}）より多い`);
  }
  return bad;
}
export const toPath = u => { const p = new URL(u, 'https://kaedoki-navi.com').pathname; return p.endsWith('/') ? p : p + '/'; };

// ページの表の点検。pages・ai は Map(パス → {clicks, impressions})、site はサイトにあるパス、evidence は 2026-10-18〜12-20 に表示5以上かクリックのあった機種・部品ページ
export const EVIDENCE_END = '2026-12-20';
export function checkPages({ pages, ai, site, evidence, lastDay }) {
  const bad = [], show = xs => `${xs.slice(0, 8).join(' ')}${xs.length > 8 ? ` ほか${xs.length - 8}件` : ''}`;
  const none = [...new Set([...pages.keys(), ...ai.keys()])].filter(u => !site.has(u));
  if (none.length) bad.push(`サイトにないページが${none.length}件：${show(none)}`);
  const over = [...ai].filter(([u, x]) => x.impressions > (pages.get(u)?.impressions ?? 0) || x.clicks > (pages.get(u)?.clicks ?? 0)).map(([u]) => u);
  if (over.length) bad.push(`生成AIの値が全体より多いページが${over.length}件：${show(over)}`);
  if (lastDay <= EVIDENCE_END) {
    const lack = [...pages].filter(([u, x]) => site.get(u) === 'item' && (x.clicks >= 1 || x.impressions >= 5) && !evidence.has(u)).map(([u]) => u);
    if (lack.length) bad.push(`表示5以上かクリックがあるのに、実績の一覧（〜${EVIDENCE_END}）にないページが${lack.length}件：${show(lack)}`);
  }
  return bad;
}

function main([beforeDir, afterDir]) {
  if (!beforeDir || !afterDir) throw new Error('使い方：node scripts/gsc-compare.mjs 前のフォルダ 後のフォルダ');
  const root = path.join(import.meta.dirname, '..'), sm = path.join(root, 'dist/sitemaps');
  const urls = pre => new Set(fs.readdirSync(sm).filter(f => f.startsWith(pre)).flatMap(f => [...fs.readFileSync(path.join(sm, f), 'utf8').matchAll(/<loc>([^<]+)/g)].map(m => toPath(m[1]))));
  const keep = urls('google-'), drop = urls('more-');
  const sets = fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'))).filter(d => d.maker && d.parts);
  const makers = new Set(sets.map(d => d.maker.id));
  const kind = u => { const s = u.split('/').filter(Boolean); return s[0] === 'parts' && s[1] ? '部品' : makers.has(s[0]) ? (s[1] ? '機種' : '一覧') : s[0] === 'guide' ? 'ガイド' : 'その他'; };
  const site = new Map([...keep, ...drop].map(u => [u, ['機種', '部品'].includes(kind(u)) ? 'item' : 'other']));
  const evidence = readEvidence(path.join(root, 'company/google-index/gsc-evidence.txt'));
  const load = dir => {
    const rd = f => parseTable(fs.readFileSync(path.join(dir, f), 'utf8'));
    const p = { days: rd('days.csv'), pages: rd('pages.csv'), aiDays: rd('ai-days.csv'), aiPages: rd('ai-pages.csv'), totals: JSON.parse(fs.readFileSync(path.join(dir, 'totals.json'), 'utf8')) };
    const bad = checkPeriod(p);
    if (bad.length) throw new Error(`${dir} の読み取りを確かめてください\n- ${bad.join('\n- ')}`);
    const m = rows => { const o = new Map(); for (const r of rows) { const k = toPath(r.key), x = o.get(k) || { clicks: 0, impressions: 0 }; o.set(k, { clicks: x.clicks + r.clicks, impressions: x.impressions + r.impressions }); } return o; };
    const page = m(p.pages), ai = m(p.aiPages);
    const wrong = checkPages({ pages: page, ai, site, evidence, lastDay: p.days.map(d => dayKey(d.key)).sort().at(-1) });
    if (wrong.length) throw new Error(`${dir} のページの表を確かめてください\n- ${wrong.join('\n- ')}`);
    return { ...p, n: p.days.length, page, ai };
  };
  const B = load(beforeDir), A = load(afterDir);
  const per = (v, P) => (v / P.n).toFixed(1);
  const row = c => `| ${c.join(' | ')} |`, out = [];
  const table = (head, rows) => out.push(row(head), row(head.map(() => '---')), ...rows.map(row), '');
  out.push('## 期間の合計（1日あたり）', '');
  table(['', '前', '後'], [['全体の表示', per(B.totals.impressions, B), per(A.totals.impressions, A)], ['生成AIの表示', per(B.totals.aiImpressions, B), per(A.totals.aiImpressions, A)], ['AI以外の表示（下限の目安）', per(B.totals.impressions - B.totals.aiImpressions, B), per(A.totals.impressions - A.totals.aiImpressions, A)], ['クリック（うち生成AI）', `${per(B.totals.clicks, B)}（${per(B.totals.aiClicks, B)}）`, `${per(A.totals.clicks, A)}（${per(A.totals.aiClicks, A)}）`]]);
  const all = [...new Set([...B.page.keys(), ...A.page.keys()])];
  const g = (P, u) => P.page.get(u) || { clicks: 0, impressions: 0 };
  const byGroup = (title, f) => {
    const m = new Map();
    for (const u of all) { const k = f(u), x = m.get(k) || [0, 0, 0, 0, 0]; const b = g(B, u), a = g(A, u); m.set(k, [x[0] + 1, x[1] + b.impressions, x[2] + a.impressions, x[3] + b.clicks, x[4] + a.clicks]); }
    out.push(`## ${title}`, ''); table(['', 'ページ数', '表示/日 前', '表示/日 後', 'クリック 前', 'クリック 後'], [...m].sort((x, y) => y[1][1] - x[1][1]).map(([k, x]) => [k, x[0], per(x[1], B), per(x[2], A), x[3], x[4]]));
  };
  const state = u => keep.has(u) ? '残す' : drop.has(u) ? '残さない' : 'サイトにない';
  byGroup('種類別', u => `${kind(u)}・${state(u)}`);
  const partDs = new Map(sets.flatMap(d => d.parts.map(p => [`/parts/${p.id.toLowerCase()}/`, d.maker.id])));
  byGroup('製品別', u => { const k = kind(u); return k === '部品' ? partDs.get(u) || '不明' : k === '機種' || k === '一覧' ? u.split('/')[1] : k; });
  // 施策2の候補：残す機種ページのうち、使う部品の組み合わせがまったく同じもの。どれも検索で実績のあるページなので、まとめる（外す）より書き分けを先に考える
  const groups = new Map();
  for (const d of sets) {
    const parts = new Map(); for (const p of d.parts) for (const id of p.models) { if (!parts.has(id)) parts.set(id, []); parts.get(id).push(p.id); }
    for (const [id, ps] of parts) { const u = `/${d.maker.id}/${id.toLowerCase()}/`; if (!keep.has(u)) continue; const k = d.maker.id + '|' + [...new Set(ps)].sort().join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(u); }
  }
  const dup = [...groups.values()].filter(x => x.length > 1).map(us => ({ us, b: us.reduce((n, u) => n + g(B, u).impressions, 0), a: us.reduce((n, u) => n + g(A, u).impressions, 0) })).sort((x, y) => y.b - x.b);
  out.push(`## 施策2の候補：部品の組み合わせが同じ、残す機種ページ（${dup.length}組・${dup.reduce((n, x) => n + x.us.length, 0)}ページ）`, '');
  table(['ページ', '表示 前', '表示 後'], dup.slice(0, 30).map(x => [x.us.join(' '), x.b, x.a]));
  const lost = all.map(u => ({ u, b: g(B, u), a: g(A, u), ai: B.ai.get(u)?.impressions || 0 })).sort((x, y) => (y.b.impressions / B.n - y.a.impressions / A.n) - (x.b.impressions / B.n - x.a.impressions / A.n)).slice(0, 30);
  out.push('## 表示の減りが大きいページ（上位30）', '');
  table(['ページ', '種類', '表示 前（うち生成AI）', '表示 後', 'クリック 前→後'], lost.map(x => [x.u, `${kind(x.u)}・${state(x.u)}`, `${x.b.impressions}（${x.ai}）`, x.a.impressions, `${x.b.clicks}→${x.a.clicks}`]));
  out.push('注意：「ページ」の表は最大1,000行で、集計の単位も違うため、ページ別の合計は期間合計と一致しない。');
  console.log(out.join('\n'));
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); } }
