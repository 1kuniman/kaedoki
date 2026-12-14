// Amazonの出品判定のルール（scripts/amazon-check.mjs で使う。判定基準の説明は amazon-check.mjs の冒頭）
export const BRAND = {
  'シャープ': /シャープ|SHARP/i, 'パナソニック': /パナソニック|PANASONIC/i, 'ダイキン': /ダイキン|DAIKIN/i,
  'ダイニチ': /ダイニチ|DAINICHI/i, 'ダイソン': /ダイソン|DYSON/i, 'クリンスイ': /クリンスイ|CLEANSUI|三菱ケミカル/i,
};
export const COMPAT = /互換|対応品|並行輸入|非純正|汎用|代替|代用|同等品|後継|ノーブランド|FOR\s*(SHARP|PANASONIC|DAIKIN|DAINICHI|DYSON)|(シャープ|パナソニック|ダイキン|ダイニチ|ダイソン)用/i;
export const BAD = /セット|まとめ|\d+\s*個セット|×\s*\d|電池付/;
const norm = s => String(s || '').normalize('NFKC').toUpperCase().replace(/(\d{3})\s+(\d{3})\s+(\d{4})/g, '$1$2$3').replace(/[\-‐－―]/g, '').replace(/\s+/g, ' ');
export function own(id, title) {
  const k = norm(id), n = norm(title);
  let i = n.indexOf(k), hit = false;
  while (i >= 0) {
    const prev = n[i - 1] || '', next = n[i + k.length] || '';
    if (!/[A-Z0-9]/.test(prev) && !/[A-Z0-9]/.test(next)) { hit = true; break; }
    i = n.indexOf(k, i + 1);
  }
  if (!hit) return false;
  if (/^\d{10}$/.test(k)) return (n.match(/\d{10,}/g) || []).every(r => r === k);
  return true;
}
