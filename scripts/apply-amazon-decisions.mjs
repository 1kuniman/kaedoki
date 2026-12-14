// amazon-check（search）の判定結果を、データの元ファイルに反映する。
// 使い方: node scripts/apply-amazon-decisions.mjs amazon-decisions.json [--exclude=ID,ID]
//   シャープの別売品データ（data-src/sharp-<名前>-amazon.json があるもの）→ そのファイルの該当部品を置き換え、
//     その後 node data-src/sharp-<名前>-build.mjs を手で実行する
//   それ以外（ダイニチ・ダイキンなど）→ data-src/asins.json に ASIN だけを追加（search/なし は今まで通り検索リンク）
// --exclude で、確認用ファイルを見て外すと決めた部品番号を除く（その部品は変更しない）。
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [file, ...opts] = process.argv.slice(2);
const exclude = new Set((opts.find(o => o.startsWith('--exclude=')) || '').slice(10).split(',').filter(Boolean));
const dec = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!['search', 'recheck'].includes(dec.mode)) throw new Error('search・recheck の結果だけを反映できます');
const asinsPath = path.join(ROOT, 'data-src/asins.json');
const asinsText = fs.readFileSync(asinsPath, 'utf8');
const asins = JSON.parse(asinsText);
const added = [];
const summary = {};
for (const [ds, res] of Object.entries(dec.results)) {
  const amzPath = path.join(ROOT, `data-src/${ds}-amazon.json`);
  const s = summary[ds] = { asin: 0, search: 0, none: 0, skipped: 0 };
  if (fs.existsSync(amzPath)) {
    const a = JSON.parse(fs.readFileSync(amzPath, 'utf8'));
    for (const [id, d] of Object.entries(res)) {
      if (exclude.has(id) || !(id in a)) { s.skipped++; continue; }
      a[id] = d; s[d.asin ? 'asin' : d.search ? 'search' : 'none']++;
    }
    a.checkedAt = dec.checkedAt;
    a.rule = `${dec.rule}。判定後に確認用ファイルを見て、互換品・別番号の出品を除いた`;
    fs.writeFileSync(amzPath, JSON.stringify(a, null, 1) + '\n');
  } else {
    for (const [id, d] of Object.entries(res)) {
      if (exclude.has(id) || !d.asin || asins[id]) { s.skipped++; continue; }
      asins[id] = d.asin; added.push([id, d.asin]); s.asin++;
    }
  }
}
// asins.json は書式を変えないよう、末尾の } の前に行を足すだけにする
if (added.length) {
  const indent = (asinsText.match(/\n(\s+)"/) || [, '  '])[1];
  const i = asinsText.lastIndexOf('}');
  const body = asinsText.slice(0, i).replace(/\s*$/, '');
  fs.writeFileSync(asinsPath, body + added.map(([id, a]) => `,\n${indent}${JSON.stringify(id)}: ${JSON.stringify(a)}`).join('') + '\n' + asinsText.slice(i));
}
console.log(JSON.stringify(summary));
