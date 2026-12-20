// 部品ページの「この部品について」（固有情報）を作る：data-src/part-about.json
// 2026-12-19 第1波 PR-1：シャープ ヘルシオ（ウォーターオーブン）のうち、Amazonで出品が見つからなかった部品（noAmazon）
//   から、取扱説明書の記載を載せ済みの部品（data-src/part-notes.json）を除いたもの。
// 書くのはメーカー公式の別売オプション品データ（data-src/sharp-healsio-options.tsv。取得元は option_data.js・
// product_option_data.js、2026-12-06 取得）とサイトの部品データベースにある事実だけ。推測は書かない。
//   - 交換の目安：取扱説明書で確認したものだけ（PR-1 時点で確認済みのものはなし → 載せない）
//   - 販売終了：取得元の「生産終了」欄が立っているものだけ（ヘルシオは該当なし → 載せない）
//   - 似た品番との違い：同じ品名で、対応機種が重なるか部品番号が隣り合う部品がデータベースに実在するときだけ
// 使い方: node data-src/part-about-build.mjs （build.mjs の前に。出力をコミットする）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const NOTES = rd('data-src/part-notes.json');
const out = {};
// 対象のデータセット。PR-1：ヘルシオ（出品なし全件）、PR-2：冷蔵庫（出品なしのうち適用機種5以下）、PR-3：冷蔵庫（出品なしのうち適用機種6以上）
const CFG = [
  { id: 'sharp-healsio', tsv: 'data-src/sharp-healsio-options.tsv', modelUrl: 'https://jp.sharp/support/healsio/option_result.html', filter: () => true, pr: 'PR-1',
    similarTail: '本体色によって部品番号が違うことがあるので、形名の末尾の色記号と備考を照らし合わせてください。' },
  { id: 'sharp-fridge', tsv: 'data-src/sharp-fridge-options.tsv', modelUrl: 'https://jp.sharp/support/refrigerator/option_result.html', filter: p => p.models.length <= 5, pr: 'PR-2',
    similarTail: '備考に使う場所（上下・左右など）の違いが書かれているときは、取り付ける場所と照らし合わせてください。' },
  // PR-3（2026-12-20）：冷蔵庫の残り（出品なしのうち適用機種6以上）。サイトマップの lastmod は updated の日付
  { id: 'sharp-fridge', tsv: 'data-src/sharp-fridge-options.tsv', modelUrl: 'https://jp.sharp/support/refrigerator/option_result.html', filter: p => p.models.length > 5, pr: 'PR-3', updated: '2026-12-20',
    similarTail: '備考に使う場所（上下・左右など）の違いが書かれているときは、取り付ける場所と照らし合わせてください。' },
];
for (const cfg of CFG) {
const ds = rd(`data/${cfg.id}.json`);
const SRC = { name: ds.sourceName, url: ds.sourceUrl, checked: ds.checkedAt };
const MODEL_SRC = { name: 'シャープ 各機種の別売オプション品（機種別の検索結果）', url: cfg.modelUrl, checked: ds.checkedAt };

// 取得元の「生産終了」欄（TSV 6列目）
const eol = {};
for (const l of fs.readFileSync(path.join(ROOT, cfg.tsv), 'utf8').trim().split('\n')) {
  if (l.startsWith('#')) continue;
  const [, id, , , , e] = l.split('|');
  eol[id.trim()] = e === '1';
}

const parts = ds.parts;
const byId = Object.fromEntries(parts.map(p => [p.id, p]));
const seriesOf = m => ds.series.find(s => new RegExp(s.re).test(m));
const targets = parts.filter(p => p.noAmazon && !p.shared && !NOTES[p.id] && cfg.filter(p));

const NUM = s => Number(String(s).replace(/\D/g, ''));
const listModels = (ms, n) => ms.slice(0, n).join('・') + (ms.length > n ? ` ほか${ms.length - n}機種` : '');
// 公式の備考（色・組み合わせ）を分ける
// 公式の備考を「、」で分ける。代用品の案内など1つの文になっている備考（「※」「代用品」を含む）は分けない
const noteParts = p => /※|代用品/.test(p.typeLabel || '') ? [(p.typeLabel || '').trim().replace(/。$/, '')] : (p.typeLabel || '').split('、').map(s => s.trim().replace(/。$/, '')).filter(Boolean);
const colorOf = p => noteParts(p).find(s => /系/.test(s)) || '';

for (const p of targets) {
  const items = [];
  const facts = new Set();
  const ms = [...p.models].sort();
  // 1. どんな部品か（品名・部品番号・入数）
  items.push({ h: '公式の品名', t: `${p.id} は、シャープ公式の別売オプション品に「${p.name}」として載っている部品です（入数${p.pack}個）。`, src: 'official' });
  facts.add('部品番号'); facts.add('品名');
  // 2. 公式の備考
  const np = noteParts(p);
  if (np.length) {
    items.push({ h: '公式の備考', t: `別売オプション品の備考欄には「${np.join('」「')}」と書かれています。`, src: 'official' });
    facts.add('公式の備考');
  }
  // 3. 対応機種（シリーズごとの内訳）
  const bySeries = {};
  for (const m of ms) { const s = seriesOf(m); (bySeries[s ? s.name : 'その他'] ||= []).push(m); }
  const sNames = Object.keys(bySeries);
  const modelText = ms.length <= 5
    ? `使える機種は ${ms.join('・')} の${ms.length}機種です。`
    : `使える機種は${ms.length}機種で、${sNames.map(n => `${n.replace(/（.*）/, '')}の${bySeries[n].length}機種（${listModels(bySeries[n], 3)}）`).join('、')}です。`;
  items.push({ h: '使える機種', t: modelText, src: 'models' });
  facts.add('対応機種');
  // 4. 似た品番との違い（データベースに実在する部品だけ）
  const same = parts.filter(q => q.id !== p.id && q.name === p.name);
  const overlap = same.map(q => ({ q, common: q.models.filter(m => p.models.includes(m)) })).filter(x => x.common.length);
  if (overlap.length) {
    const x = overlap.sort((a, b) => b.common.length - a.common.length || NUM(a.q.id) - NUM(b.q.id))[0];
    const qc = colorOf(x.q), pc = colorOf(p);
    const diff = qc && pc && qc !== pc ? `備考の色が「${pc}」と「${qc}」で違います` : x.q.typeLabel ? `${x.q.id} の備考は「${noteParts(x.q).join('」「')}」です` : `${x.q.id} には備考がありません`;
    items.push({ h: '似た品番との違い', t: `${listModels(x.common, 3)}では、同じ「${p.name}」に ${x.q.id} もあります。${diff}。${cfg.similarTail}`, src: 'official', ref: x.q.id });
    facts.add('似た品番');
  } else if (same.length) {
    const near = same.sort((a, b) => Math.abs(NUM(a.id) - NUM(p.id)) - Math.abs(NUM(b.id) - NUM(p.id)))[0];
    items.push({ h: '似た品番との違い', t: `品番が近い ${near.id} も同じ「${p.name}」ですが、使える機種は ${listModels([...near.models].sort(), 3)} で、${p.id} と共通の機種はありません。`, src: 'official', ref: near.id });
    facts.add('似た品番');
  }
  // 5. 販売終了（取得元の生産終了欄が立っているときだけ）
  if (eol[p.id]) { items.push({ h: '販売終了', t: `シャープ公式の${ds.sourceName.replace(/^シャープ /, '')}で、${p.id} は「生産終了」と表示されています。`, src: 'official' }); facts.add('生産終了'); }
  // 6. 同じ機種で使う他の部品（使える機種が5機種以下のとき、最初の機種について）。
  //    PR-3（適用機種6以上）では、ここまでの本文が200字に届かないときだけ同じ形で足す
  if (ms.length <= 5 || (cfg.pr === 'PR-3' && items.map(i => i.t).join('').length < 200)) {
    const others = parts.filter(q => q.id !== p.id && q.models.includes(ms[0]));
    if (others.length) { items.push({ h: `${ms[0]} の他の部品`, t: `${ms[0]} の別売オプション品には、ほかに${others.map(q => `${q.name}（${q.id}）`).slice(0, 4).join('・')}${others.length > 4 ? `など${others.length}点` : ''}が載っています。`, src: 'models' }); facts.add('同じ機種の部品'); }
  }
  const t = items.map(i => i.t).join('');
  out[`${cfg.id}|${p.id}`] = {
    about: items,
    about_source: [SRC, MODEL_SRC],
    about_category: np.length ? 'A' : 'B',
    facts: [...facts],
    len: t.length,
    ...(cfg.updated ? { updated: cfg.updated } : {}),
  };
}

}
fs.writeFileSync(path.join(ROOT, 'data-src/part-about.json'), JSON.stringify({
  _説明: '部品ページの「この部品について」。メーカー公式の別売オプション品データとサイトの部品データベースにある事実だけ（作り方は data-src/part-about-build.mjs）。about_category：A＝公式の備考（色・組み合わせ）あり、B＝備考なし。',
  wave: [{ pr: 'PR-1', target: 'sharp-healsio noAmazon（part-notes 済みを除く）', generated: '2026-12-19' }, { pr: 'PR-2', target: 'sharp-fridge noAmazon のうち適用機種5以下（part-notes 済みを除く）', generated: '2026-12-19' }, { pr: 'PR-3', target: 'sharp-fridge noAmazon のうち適用機種6以上（part-notes 済みを除く）', generated: '2026-12-20' }],
  items: out,
}, null, 1) + '\n');
const lens = Object.values(out).map(v => v.len).sort((a, b) => a - b);
console.log(`part-about: ${Object.keys(out).length}件（A ${Object.values(out).filter(v => v.about_category === 'A').length}・B ${Object.values(out).filter(v => v.about_category === 'B').length}） 文字数 最小${lens[0]}・中央${lens[lens.length >> 1]}・最大${lens[lens.length - 1]}`);
