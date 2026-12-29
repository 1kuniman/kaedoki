import assert from 'node:assert/strict';
import { parseLanding, checkTotals, classify, candidates, evidenceLines, isChatGPT } from './ga4-landing.mjs';
const csv = `\uFEFF# ----------------------------------------
# 20261214-20261221
# ----------------------------------------

ランディング ページ + クエリ文字列,セッションの参照元 / メディア,セッション,総ユーザー数,outbound_shop_click
,,12,11,15
/parts/2019561144/?utm_source=chatgpt.com,chatgpt.com / ai-assistant,4,4,7
/parts/2019561144/,openai / organic,2,2,3
/parts/FZ-Y80MF/,openai / organic,1,1,1
/sharp/kc-500y6/,openai / (not set),1,1,0
/parts/2801580059/,openai / organic,"1",1,4
(not set),chatgpt.com / ai-assistant,1,1,0
/sharp/,bing / organic,2,1,0
`;
const all = parseLanding(csv), rows = all.filter(r => isChatGPT(r.src));
assert.equal(all.length, 7); assert.equal(rows.length, 6);
assert.deepEqual(checkTotals(rows, 10, 15), []);
assert.deepEqual(checkTotals(rows, 9, 15), []);
assert.ok(checkTotals(rows, 11, 15)[0].includes('欠けて'));
assert.ok(checkTotals(rows, 10, 14)[0].startsWith('outbound'));
const xs = classify(rows, { keep: new Set(['/parts/fz-y80mf/', '/sharp/']), drop: new Set(['/parts/2019561144/', '/sharp/kc-500y6/']) });
const by = Object.fromEntries(xs.map(x => [x.page, x]));
assert.deepEqual([by['/parts/2019561144/'].sessions, by['/parts/2019561144/'].outbound, by['/parts/2019561144/'].state], [6, 10, '残さない']);
assert.deepEqual([by['/parts/fz-y80mf/'].state, by['/parts/fz-y80mf/'].upper], ['残す', true]);
assert.equal(by['/parts/2801580059/'].state, 'サイトにない'); assert.equal(by['(not set)'].state, '不明');
assert.deepEqual(evidenceLines(candidates(xs)), ['parts: 2019561144']); // クリック0の kc-500y6 と、サイトにないURLは入らない
assert.throws(() => parseLanding('ページ,セッション\n/a/,1')); assert.throws(() => parseLanding(csv.replace(',outbound_shop_click', ',イベント数')));
assert.ok(!isChatGPT('google / organic') && !isChatGPT('(direct) / (none)'));
console.log('ga4-landing：全テスト合格');
