# 部品ページ・シャープ空気清浄機の機種ページから、ガイドへのリンクを追加

- 反映日時：（このPRのマージ後のデプロイ完了日時を記入）。境界日は前後どちらにも入れない
- 理由（2026-12-29 にビルド結果で確認）：
  - ガイドは部品ページへリンクしているのに、部品ページからガイドへの戻りリンクは0本だった（ダイニチの費用比較6件を除く）
  - `/guide/sharp-filter-schedule/` は、機種ページからのリンクも0本だった。ダイキン・パナソニックなどの交換時期ガイドには、残す機種ページから22〜49本ある
- 変えたもの：751ページに1行ずつ（部品376・機種375。うち残すページは部品275・機種156）。出すのは、ガイドの本文に実際に載っている部品だけ
- 変えていないもの：購入ボタンと広告リンク（位置も同じ）・title・URL・第1〜3波の処置群と対照群・`/parts/2013370093/`・メーカー一覧29ページ
- ほかの判定への影響：12/31 判定（境界日 2026-12-22）と PR #58 の対象ページは変更なし。PR #61 で比べる一覧9ページも変更なし

## 判定
- 反映後28日で、リンクを足したガイド14ページと、足していないガイド・比較17ページの表示とクリックを、検索パフォーマンスの**画面上部の合計**で比べる（全体と生成AIの両方）
- リンクを足した14ページの式：
```
^https://kaedoki-navi\.com/guide/(sharp-filter-schedule|dainichi-filter-life|aquos-remote|cleansui-cartridge-life|panasonic-water-cartridge-life|daikin-airpurifier-filter-life|panasonic-humidifier-filter-life|panasonic-airpurifier-filter-life|dyson-filter-battery-life|sharp-fax-ink-ribbon|sharp-heater-filter-life|sharp-fridge-door-adjust|healsio-water-tank|sharp-humidifier-filter-life)/$
```
- ガイド・比較31ページの全体の表示は 11/25〜12/1 が349回・9クリック、12/19〜25 が11回・0クリック
- 14ページの表示が28日で100回未満なら判定不能と書く。サイト全体の回復と区別できないので、「リンクの効果」とは断定しない
