// シャープ公式サポートの別売オプション品（option_data.js・product_option_data.js）を
// 「番号|部品番号|品名|価格|注記|生産終了」の行と「#番号,番号|機種,機種」の行で転記した TSV から、データセットを作る共通処理。
// 機種は prefix（例 "SJ-"）を省略して書き、「~」で始まるものは形名そのまま。
// 照合：取得元の「部品:機種」の組（重複を除く）のハッシュと件数が一致しないと止まる。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function buildGrouped(cfg) {
  const AMZ = JSON.parse(fs.readFileSync(path.join(ROOT, cfg.amazonFile), 'utf8'));
  const lines = fs.readFileSync(path.join(ROOT, cfg.tsv), 'utf8').trim().split('\n');
  const opts = {};
  const pairSet = new Set();
  for (const l of lines) {
    if (l.startsWith('#')) {
      const [k, ms] = l.slice(1).split('|');
      for (const m of ms.split(',')) {
        const model = m.startsWith('~') ? m.slice(1) : cfg.prefix + m;
        for (const i of k.split(',')) pairSet.add(`${opts[i].id}:${model}`);
      }
    } else {
      const [i, id, name, price, note, eol] = l.split('|');
      opts[i] = { id, name: name.trim(), price, note, eol: eol === '1' };
    }
  }
  const pairs = [...pairSet].sort().join('|');
  let h = 0; for (const ch of pairs) h = (h * 31 + ch.charCodeAt(0)) % 1000000007;
  const [hash, len, count] = cfg.check;
  if (h !== hash || pairs.length !== len || pairSet.size !== count) throw new Error(`転記が取得元と一致しない: hash=${h} len=${pairs.length} pairs=${pairSet.size}`);

  const byId = {};
  for (const o of Object.values(opts)) byId[o.id] = { ...o, models: new Set() };
  for (const pr of pairSet) { const [id, model] = pr.split(':'); byId[id].models.add(model); }

  // modelFilter（正規表現の文字列）：取得元の「機種」欄に入っている別売品自体の品番などを機種から外す（照合は外す前に済ませる）
  if (cfg.modelFilter) { const mf = new RegExp(cfg.modelFilter); for (const o of Object.values(byId)) for (const m of [...o.models]) if (!mf.test(m)) o.models.delete(m); }
  const clean = s => s.replace(/\\n/g, '').replace(/([。、])?\s*<br>\s*/g, (m, q) => q === '。' ? '。' : '、').replace(/、+/g, '、').replace(/^、|、$/g, '').trim();
  const parts = Object.values(byId).filter(o => o.models.size && !(cfg.skip || []).includes(o.id)).map(o => {
    const p = { id: o.id, name: o.name, kind: cfg.kindOf(o.name), pack: 1 };
    if ((cfg.shared || []).includes(o.id)) p.shared = true;
    const labels = [];
    if (o.price && !/^\d+$/.test(o.price)) labels.push(o.price);
    if (o.note && clean(o.note)) labels.push(clean(o.note));
    if (labels.length) p.typeLabel = labels.join('。');
    if (o.eol) p.stockNote = `生産終了（シャープ公式の${cfg.pageName || '別売品ページ'}の表示）`;
    if (/^\d+$/.test(o.price) && !p.shared) p.price = Number(o.price);
    const a = AMZ[o.id];
    if (!a) throw new Error('Amazonの確認結果がない: ' + o.id);
    if (a.asin) p.asin = a.asin;
    else if (a.search) p.amazonQuery = o.id;
    else if (a.unchecked) { /* Amazon未確認：メーカー名＋品番の検索リンク（ほかの未確認データと同じ扱い） */ }
    else p.noAmazon = true;
    p.life = null;
    p.lifeNote = `シャープ公式の${cfg.pageName || '別売品ページ'}の注記に交換の目安がある部品は、部品の説明に載せています。`;
    p.models = [...o.models].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    return p;
  });

  const res = cfg.series.map(s => new RegExp(s.re));
  const allModels = [...new Set(parts.flatMap(p => p.models))];
  const unmatched = allModels.filter(m => !res.some(r => r.test(m)));
  if (unmatched.length) throw new Error('シリーズ未分類: ' + unmatched.join(' '));
  if (allModels.length !== cfg.models) throw new Error(`機種数が取得元（${cfg.models}）と違う: ${allModels.length}`);
  return { parts, allModels };
}

export function summary(name, parts, allModels) {
  const kinds = {};
  for (const p of parts) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
  console.log(`${name}: ${parts.length} parts (${Object.entries(kinds).map(([k, v]) => k + ' ' + v).join(', ')}), ${allModels.length} models, Amazon直リンク ${parts.filter(p => p.asin).length}・検索 ${parts.filter(p => p.amazonQuery).length}・なし ${parts.filter(p => p.noAmazon).length}`);
}
