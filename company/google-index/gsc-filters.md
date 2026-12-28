# Search Console の絞り込みの式（ページの種類別に合計を読む）

行の転記をやめ、**画面上部の合計（クリック・表示）だけ**を読むための式。2026-12-28 に作成し、サイトの全URLに当てて件数を確かめた。

使い方：検索パフォーマンス → 「フィルタを追加」→「ページ」→「カスタム（正規表現）」→「正規表現に一致」に貼る。期間は 2026-11-25〜12-01 と 2026-12-19〜25。同じ式を「生成AI」レポートでも使う。

- ページで絞ると集計がページ単位になるため、種類別の合計は全体の合計（3,839・264）と一致しなくてよい

## 1. 種類別（最優先。4つ × 2期間 × 全体・生成AI ＝ 16組）

### 一覧（29ページ）
```
^https://kaedoki-navi\.com/(cleansui|daikin|dainichi|dyson|panasonic|panasonic-humidifier|panasonic-water|sharp|sharp-aircon|sharp-bd|sharp-cleaner|sharp-dehumid|sharp-dvd|sharp-fan|sharp-fax|sharp-fridge|sharp-healsio|sharp-heater|sharp-hotcook|sharp-humidifier|sharp-juicer|sharp-led|sharp-oven|sharp-pcig|sharp-ricecooker|sharp-tel|sharp-tv|sharp-washer|sharp-wateroven)/$
```

### 機種（7597ページ）
```
^https://kaedoki-navi\.com/(cleansui|daikin|dainichi|dyson|panasonic|panasonic-humidifier|panasonic-water|sharp|sharp-aircon|sharp-bd|sharp-cleaner|sharp-dehumid|sharp-dvd|sharp-fan|sharp-fax|sharp-fridge|sharp-healsio|sharp-heater|sharp-hotcook|sharp-humidifier|sharp-juicer|sharp-led|sharp-oven|sharp-pcig|sharp-ricecooker|sharp-tel|sharp-tv|sharp-washer|sharp-wateroven)/[^/]+/$
```

### 部品（2695ページ）
```
^https://kaedoki-navi\.com/parts/[^/]+/$
```

### ガイド・比較（31ページ）
```
^https://kaedoki-navi\.com/(guide|compare)/
```

## 2. 施策2の候補（部品の組み合わせが同じ機種。全体だけ、2期間）

### 同じ組み合わせの機種（sharp、86ページ）
```
^https://kaedoki-navi\.com/sharp/(fp-u120|fu-h50|fu-l50|fu-m1200|kc-30k1|kc-30k2|kc-30t2|kc-30t3|kc-40th5|kc-40th7|kc-500y5|kc-500y9|kc-50e2|kc-50th7|kc-65e7|kc-b50|kc-d50|kc-f50|kc-g40|kc-g50|kc-gd70|kc-h50|kc-h500y|kc-hd70|kc-j50|kc-l50|kc-n50|kc-n500y|kc-p50|kc-r50|kc-s50w|kc-t50|kc-y65|kc-z65|ki-50se5|ki-750y8|ki-bx50|ki-dx50|ki-ex75|ki-fx75|ki-gs70|ki-hs70|ki-hx75|ki-j75yx|ki-jp100|ki-js40|ki-js70|ki-jx75|ki-ld50|ki-lp100|ki-ls40|ki-ls70|ki-lx75|ki-n75yx|ki-nd50|ki-np100|ki-ns40|ki-ns50|ki-ns70|ki-nx75|ki-pd50|ki-ps40|ki-ps50|ki-px100|ki-px70|ki-px75|ki-rd50|ki-rs50|ki-rx100|ki-rx70|ki-rx75|ki-ss50|ki-sx100|ki-sx70|ki-sx75|ki-td50|ki-ts50|ki-tx70|ki-tx75|ki-ud50|ki-ux100|ki-ux70|ki-ux75|ki-ws50|ki-wx70|ki-wx75)/$
```

### 同じ組み合わせの機種（panasonic、15ページ）
```
^https://kaedoki-navi\.com/panasonic/(f-vc70xj|f-vc70xr|f-vc70xs|f-vxj50|f-vxk70|f-vxm55|f-vxp90|f-vxr90|f-vxt55|f-vxt90|f-vxu90|f-vxv70|f-vxv90|f-vxw70|f-vxw90)/$
```

### 同じ組み合わせの機種（sharp-heater、15ページ）
```
^https://kaedoki-navi\.com/sharp-heater/(hx-129cx|hx-12e3|hx-12e4|hx-a120|hx-b120|hx-c120|hx-d120|hx-e120|hx-g120|hx-j120|hx-l120|hx-pk12|hx-rk12|hx-sk12|hx-tk12)/$
```

### 同じ組み合わせの機種（sharp-ricecooker、8ページ）
```
^https://kaedoki-navi\.com/sharp-ricecooker/(ks-c5e|ks-c5f|ks-c5h|ks-c5j|ks-c5k|ks-c5l|ks-s10j|ks-z101)/$
```

### 同じ組み合わせの機種（daikin、7ページ）
```
^https://kaedoki-navi\.com/daikin/(mck40z|mck505a|mck55z|mck55zn|mck707an|mck70z|mck70zy)/$
```

### 同じ組み合わせの機種（dainichi、5ページ）
```
^https://kaedoki-navi\.com/dainichi/(hd-lx1225|hd-lxc1200e|hd-rxc700c|hd-rxt725|hd-rxt925)/$
```

### 同じ組み合わせの機種（sharp-aircon、4ページ）
```
^https://kaedoki-navi\.com/sharp-aircon/(ac-56rfx2|ay-40sxe4|ay-56rxe3|ay-s25yx)/$
```

### 同じ組み合わせの機種（sharp-dehumid、2ページ）
```
^https://kaedoki-navi\.com/sharp-dehumid/(cv-ph140|cv-rh140)/$
```

### 同じ組み合わせの機種（sharp-humidifier、2ページ）
```
^https://kaedoki-navi\.com/sharp-humidifier/(hv-p55|hv-r75)/$
```
