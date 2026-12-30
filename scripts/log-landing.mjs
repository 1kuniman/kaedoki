// サーバーのアクセスログから、件数だけを出す（GA4が開けないときの代わり。サイトには影響しない）
// 使い方：node build.mjs のあと  node scripts/log-landing.mjs ログ.txt
// 入力は、行の先頭から [日時] の前まで（IPアドレスなど）を消したログ。ふだんは .github/workflows/access-log.yml から動かす
// このリポジトリは公開なので、出すのは件数と、サイトのURLの形をしたパスだけ。ログの行・IP・UA・参照元のURLは出さない
// 分からないこと：購入クリック（ログに残らない）、訪問（セッション）の数。数えているのはページの表示回数
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { classify } from './ga4-landing.mjs';

const LINE = /^\[(\d{2})\/(\w{3})\/(\d{4}):[\d:]+ [+-]\d{4}\] "(?:GET) (\S+) [^"]*" (\d{3}) \S+(?: "((?:[^"\\]|\\.)*)" "((?:[^"\\]|\\.)*)")?/;
const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
export function parseLine(l) {
  const m = l.match(LINE);
  return m && MON[m[2]] ? { day: `${m[3]}-${MON[m[2]]}-${m[1]}`, url: m[4], status: +m[5], ref: m[6] || '', ua: m[7] || '' } : null;
}
// 名乗っているUAで分ける（本物かどうかは確かめていない）
export const BOTS = [['Googlebot', /Googlebot/i], ['bingbot', /bingbot/i], ['OAI-SearchBot', /OAI-SearchBot/i], ['ChatGPT-User', /ChatGPT-User/i], ['GPTBot', /GPTBot/i]];
export const botOf = ua => BOTS.find(([, re]) => re.test(ua))?.[0] || (!ua || ua === '-' || /bot|crawl|spider|slurp|curl|wget|python|java\/|go-http|headless|monitor|preview|externalhit|http-client|axios|node-fetch/i.test(ua) ? 'other' : '');
export const fromChatGPT = (url, ref) => /[?&]utm_source=(chatgpt\.com|openai)\b/i.test(url) || /^https?:\/\/([a-z0-9-]+\.)*chatgpt\.com(\/|$)/i.test(ref);
export const pagePath = url => { const p = url.replace(/[?#].*$/, ''); return /^\/(?:[A-Za-z0-9._-]+\/){0,2}[A-Za-z0-9._-]*$/.test(p) && !/\.(?!html?$)[a-z0-9]{2,5}$/i.test(p) ? p : null; };

export function tally(lines, sections) {
  const r = { days: new Map(), lines: 0, unread: 0, chat: new Map(), nf: new Map(), bots: new Map(), refused: new Map() };
  const inc = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n);
  for (const l of lines) {
    if (!l.trim()) continue;
    r.lines++;
    const x = parseLine(l);
    if (!x) { r.unread++; continue; }
    const d = r.days.get(x.day) || { all: 0, chat: 0, chat404: 0, people404: 0 };
    d.all++; r.days.set(x.day, d);
    const p = pagePath(x.url), known = p && (p === '/' || sections.has(p.split('/')[1].toLowerCase()));
    const bot = botOf(x.ua);
    if (known && bot && bot !== 'other' && (x.status >= 500 || [401, 403, 406, 415, 429].includes(x.status))) inc(r.refused, `${bot}|${x.day}`);
    if (!known || ![200, 304, 404].includes(x.status)) continue;
    if (bot) { if (bot !== 'other' && x.status !== 404) { const k = `${bot}|${x.day}`; if (!r.bots.has(k)) r.bots.set(k, new Map()); inc(r.bots.get(k), p); } continue; }
    if (x.status === 404) { d.people404++; inc(r.nf, p); }
    if (fromChatGPT(x.url, x.ref)) { d.chat++; if (x.status === 404) d.chat404++; const c = r.chat.get(p) || { n: 0, nf: 0 }; c.n++; if (x.status === 404) c.nf++; r.chat.set(p, c); }
  }
  return r;
}

async function main([file]) {
  if (!file) throw new Error('使い方：node scripts/log-landing.mjs ログ.txt');
  const sm = path.join(import.meta.dirname, '../dist/sitemaps');
  const urls = pre => new Set(fs.readdirSync(sm).filter(f => f.startsWith(pre)).flatMap(f => [...fs.readFileSync(path.join(sm, f), 'utf8').matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname)));
  const site = { keep: urls('google-'), drop: urls('more-') };
  const sections = new Set([...site.keep, ...site.drop].map(u => u.split('/')[1]).filter(Boolean));
  const lines = []; for await (const l of readline.createInterface({ input: fs.createReadStream(file) })) lines.push(l);
  const r = tally(lines, sections), out = [], row = c => `| ${c.join(' | ')} |`;
  const table = (head, rows) => out.push(row(head), row(head.map(() => '---')), ...rows.map(row), '');
  const days = [...r.days.keys()].sort();
  out.push('## アクセスログの集計（表示回数）', '', `${r.lines}行（読めない・GET以外 ${r.unread}行）。残っている期間：${days[0] || 'なし'} 〜 ${days.at(-1) || 'なし'}。最初と最後の日は、1日分そろっていないことがある。`, '');
  if (days.length) {
    table(['日付', '全リクエスト', 'ChatGPTから', 'うち404', '人の404'], days.map(d => { const x = r.days.get(d); return [d, x.all, x.chat, x.chat404, x.people404]; }));
    const xs = classify([...r.chat].map(([page, c]) => ({ page, sessions: c.n, users: 0, outbound: 0 })), site);
    out.push('### ChatGPTから来たページ', ''); table(['扱い', 'ページ数', '表示'], ['残す', '残さない', 'サイトにない'].map(s => { const y = xs.filter(x => x.state === s); return [s, y.length, y.reduce((n, x) => n + x.sessions, 0)]; }));
    table(['ページ', '扱い', '表示', '備考'], xs.slice(0, 100).map(x => [x.page, x.state, x.sessions, x.upper ? '大文字のURL' : '']));
    out.push('### 人が404になったURL（多い順に50件）', ''); table(['URL', '回数', '小文字のページ'], [...r.nf].sort((a, b) => b[1] - a[1]).slice(0, 50).map(([p, n]) => { const u = p.toLowerCase().replace(/\/?$/, '/'); return [p, n, site.keep.has(u) || site.drop.has(u) ? 'ある' : 'ない']; }));
    out.push('### 検索・AIのロボットが読んだページ数（1日の中の重複は除く。残す／残さない）', '');
    const cell = (b, d) => { const m = r.bots.get(`${b}|${d}`); if (!m) return '0／0'; const u = new Set([...m.keys()].map(p => p.toLowerCase().replace(/\/?$/, '/'))); return `${[...u].filter(x => site.keep.has(x)).length}／${[...u].filter(x => site.drop.has(x)).length}`; };
    table(['日付', ...BOTS.map(b => b[0])], days.map(d => [d, ...BOTS.map(b => cell(b[0], d))]));
    out.push('### ロボットが断られた回数（401・403・406・415・429・5xx）', '', 'サーバーの保護機能がログより手前で止めた分は、ここに出ないことがある。', '');
    table(['日付', ...BOTS.map(b => b[0])], days.map(d => [d, ...BOTS.map(b => r.refused.get(`${b[0]}|${d}`) || 0)]));
  }
  console.log(out.join('\n'));
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
