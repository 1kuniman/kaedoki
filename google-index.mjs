// Googleの検索結果に残すページを決める（2026-12-22〜）。
// 残さないページには <meta name="googlebot" content="noindex"> を付ける。Googlebot だけに効き、BingやOAI-SearchBotには直接は効かない（ChatGPTがGoogleの検索結果を使う場合は影響しうる。company/google-index/README.md）。
// ページそのものは消さない（サイト内検索・一覧・Bing・ChatGPTからは今までどおり開ける）。
//
// 残すページ
//  1. 機種・部品ページ以外（トップ・一覧・ガイド・比較など）は全部
//  2. Search Consoleで実績のあるページ（company/google-index/gsc-evidence.txt）と、ChatGPTから来て購入クリックがあったページ（ga4-chatgpt-evidence.txt、2026-12-29〜）
//  3. 機種ページ：CORE のデータセットで、部品の組み合わせが同じ機種のうち代表1つ（Amazonの直リンクがある組だけ。組の中に2.のページがあればそれを代表にする）
//  4. 部品ページ：Amazonの直リンクか楽天リンクがあり、適用機種が3以上のもの。取扱説明書の記載を載せた部品
import fs from 'node:fs';

// 定期的に買い替える消耗品（フィルター・カートリッジ・内釜など）が中心のデータセット
export const CORE = new Set(['cleansui', 'daikin', 'dainichi', 'dyson', 'panasonic', 'panasonic-humidifier', 'panasonic-water', 'sharp', 'sharp-humidifier', 'sharp-heater', 'sharp-ricecooker', 'sharp-dehumid', 'sharp-pcig', 'sharp-washer']);
const MIN_MODELS = 3;

export function readEvidence(file) {
  const out = new Set();
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [dir, rest] = line.split(':');
    for (const s of rest.trim().split(/\s+/)) out.add(`/${dir.trim()}/${s}/`);
  }
  return out;
}

export function googleIndex({ datasets, evidenceFiles, modelUrl, partUrl, isDirect, hasRakuten, hasNotes }) {
  const evidence = new Set(evidenceFiles.flatMap(f => [...readEvidence(f)]));
  const all = new Set(), keep = new Set();
  const why = { evidence: 0, representative: 0, part: 0 };
  for (const ds of datasets) {
    const prim = new Set(ds.primaryKinds || []);
    const groups = new Map();
    for (const m of ds.modelList) {
      const u = modelUrl(ds, m.id);
      all.add(u);
      const key = [...m.parts].sort().join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ u, m });
      if (evidence.has(u)) { keep.add(u); why.evidence++; }
    }
    if (CORE.has(ds.maker.id)) for (const xs of groups.values()) {
      if (xs.some(x => keep.has(x.u))) continue;
      if (!xs[0].m.parts.some(id => prim.has(ds.partById[id].kind) && isDirect(ds.partById[id]))) continue;
      keep.add(xs[xs.length - 1].u); why.representative++;
    }
    for (const p of ds.parts.filter(p => !p.shared)) {
      const u = partUrl(p.id);
      all.add(u);
      if (evidence.has(u)) { keep.add(u); why.evidence++; }
      else if (hasNotes(p) || (p.models.length >= MIN_MODELS && (isDirect(p) || hasRakuten(ds, p)))) { keep.add(u); why.part++; }
    }
  }
  const missing = [...evidence].filter(u => !all.has(u));
  if (missing.length) throw new Error(`実績の一覧（gsc-evidence.txt・ga4-chatgpt-evidence.txt）に存在しないページがある: ${missing.slice(0, 5).join(', ')}`);
  return { drop: new Set([...all].filter(u => !keep.has(u))), kept: keep.size, total: all.size, why };
}
