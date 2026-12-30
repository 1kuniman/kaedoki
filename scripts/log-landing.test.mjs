import assert from 'node:assert/strict';
import { parseLine, botOf, fromChatGPT, pagePath, tally } from './log-landing.mjs';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
const L = (d, url, st, ref = '-', ua = UA) => `[${d}/Dec/2026:09:00:00 +0900] "GET ${url} HTTP/2" ${st} 1234 "${ref}" "${ua}"`;
assert.deepEqual(parseLine(L('29', '/sharp/', 200)), { day: '2026-12-29', url: '/sharp/', status: 200, ref: '-', ua: UA });
assert.equal(parseLine('192.0.2.1 - - ' + L('29', '/', 200)), null); // IPを消していない行は読まない
assert.equal(botOf('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), 'Googlebot');
assert.equal(botOf('Mozilla/5.0 AppleWebKit/537.36; compatible; ChatGPT-User/1.0; +https://openai.com/bot'), 'ChatGPT-User');
assert.equal(botOf(UA), ''); assert.equal(botOf('-'), 'other');
assert.ok(fromChatGPT('/a/?utm_source=chatgpt.com', '-') && fromChatGPT('/a/?x=1&utm_source=openai', '-') && fromChatGPT('/a/', 'https://chatgpt.com/'));
assert.ok(!fromChatGPT('/a/', 'https://example.com/?u=chatgpt.com') && !fromChatGPT('/a/', 'https://notchatgpt.com/'));
assert.equal(pagePath('/parts/FZ-Y80MF/?q=1'), '/parts/FZ-Y80MF/'); assert.equal(pagePath('/assets/style.css?v=1'), null); assert.equal(pagePath('/parts/<b>x/'), null); assert.equal(pagePath('/parts/a|b/'), null);
const r = tally([
  L('28', '/parts/2019561144/?utm_source=chatgpt.com', 200), L('28', '/parts/FZ-Y80MF/', 404, 'https://chatgpt.com/'), L('29', '/sharp/', 200, 'https://www.google.com/'),
  L('29', '/wp-login.php', 404), L('29', '/secret-mail@example.com/', 404), L('29', '/parts/x1/', 404), L('29', '/sharp/', 301, 'https://chatgpt.com/'),
  L('29', '/sharp/kc-h50/', 200, '-', 'compatible; Googlebot/2.1'), L('29', '/sharp/kc-h50/', 200, '-', 'compatible; Googlebot/2.1'), L('29', '/sharp/', 403, '-', 'compatible; OAI-SearchBot/1.0'), 'こわれた行', '',
], new Set(['parts', 'sharp']));
assert.deepEqual([r.lines, r.unread], [11, 1]);
assert.deepEqual(r.days.get('2026-12-28'), { all: 2, chat: 2, chat404: 1, people404: 1 });
assert.deepEqual([...r.nf.keys()], ['/parts/FZ-Y80MF/', '/parts/x1/']); // サイトのURLの形でない404は出さない
assert.equal(r.chat.get('/parts/2019561144/').n, 1); assert.equal(r.bots.get('Googlebot|2026-12-29').size, 1);
assert.equal(r.refused.get('OAI-SearchBot|2026-12-29'), 1); assert.equal(r.bots.has('OAI-SearchBot|2026-12-29'), false);
console.log('log-landing：全テスト合格');
