import assert from 'node:assert/strict';
import { parseTable, checkPeriod, checkPages, toPath, dayKey } from './gsc-compare.mjs';
const D = s => s.split(';').map(x => { const [key, impressions, clicks] = x.trim().split(' '); return { key: '2026/' + key, impressions: +impressions, clicks: +clicks }; });
// 2026-12-19〜25 の実測（全体）と、生成AI
const days = D('12/25 38 2;12/24 22 1;12/23 39 0;12/22 35 1;12/21 33 2;12/20 36 3;12/19 61 0');
const ok = D('12/25 22 2;12/24 14 1;12/23 22 0;12/22 15 1;12/21 23 2;12/20 27 2;12/19 51 0');
const misread = D('12/25 22 2;12/24 10 0;12/23 39 0;12/22 23 2;12/21 27 2;12/20 27 2;12/19 51 0');
const totals = { clicks: 9, impressions: 264, aiClicks: 8, aiImpressions: 174 };
assert.deepEqual(checkPeriod({ days, aiDays: ok, totals }), []);
const bad = checkPeriod({ days, aiDays: misread, totals });
assert.ok(bad.some(x => x.includes('生成AIの表示')) && bad.some(x => x.startsWith('2026-12-22')));
assert.ok(checkPeriod({ days: days.slice(1), aiDays: ok, totals }).some(x => x.includes('片方の表')));
assert.deepEqual(parseTable('\uFEFF上位のページ,クリック数,表示回数,CTR,掲載順位\n"https://kaedoki-navi.com/sharp/",3,"1,204",0.2%,9.1\n'), [{ key: 'https://kaedoki-navi.com/sharp/', clicks: 3, impressions: 1204 }]);
assert.deepEqual(parseTable('日付\tクリック数\t表示回数\n2026/12/25\t2\t38'), [{ key: '2026/12/25', clicks: 2, impressions: 38 }]);
assert.throws(() => parseTable('a,b\n1,2'));
assert.throws(() => parseTable('日付,クリック数,表示回数\n2026/12/25,2,約38'));
assert.equal(toPath('https://kaedoki-navi.com/parts/x/#a'), '/parts/x/');
assert.equal(dayKey('2026-12-5'), '2026-12-05');
// ページの表の点検（2026-12-28 に送られた表と同じ種類の誤り）
const M = o => new Map(Object.entries(o).map(([k, [impressions, clicks]]) => [k, { impressions, clicks }]));
const site = new Map([['/sharp/', 'other'], ['/parts/2013370093/', 'item'], ['/sharp-fridge/sj-gk46k/', 'item']]), evidence = new Set(['/parts/2013370093/']);
const P = (pages, ai, lastDay) => checkPages({ pages: M(pages), ai: M(ai), site, evidence, lastDay });
assert.deepEqual(P({ '/sharp/': [66, 1], '/parts/2013370093/': [144, 2] }, { '/parts/2013370093/': [144, 2] }, '2026-12-25'), []);
assert.ok(P({ '/parts/2993370413/': [21, 0] }, {}, '2026-12-25')[0].includes('サイトにないページが1件'));
assert.ok(P({ '/sharp/': [3, 0] }, { '/sharp/': [4, 0] }, '2026-12-25')[0].includes('生成AIの値が全体より多い'));
assert.ok(P({ '/sharp-fridge/sj-gk46k/': [35, 0] }, {}, '2026-12-01')[0].includes('実績の一覧'));
assert.deepEqual(P({ '/sharp-fridge/sj-gk46k/': [35, 0] }, {}, '2026-12-25'), []);
console.log('gsc-compare：全テスト合格');
