# カエドキ

家電の本体型番から、合う交換部品（部品番号・メーカー直販価格・交換めやす）を引けるサイト。
現在の収録：ダイソン 空気清浄機・コードレス掃除機 41機種／部品30点（2026-11-03 確認）、ダイキン空気清浄機 474機種／部品68点（2026-11-03 確認）、ダイニチ加湿器 281機種／部品16点（2026-10-27 確認）、シャープ加湿空気清浄機・空気清浄機 375機種／部品151点（2026-10-23 確認）、パナソニック加湿空気清浄機 75機種／部品9点（2026-10-19 確認）、パナソニック加湿機 180機種／部品25点（2026-11-10 確認）、クリンスイ浄水器 80機種／カートリッジ18点（2026-11-12 確認）、シャープ加湿機 128機種／部品33点（2026-11-22 確認）。

## 構成

- `data/*.json` … 部品ごとの適用機種リスト（メーカー直販サイトから転記。出典URL付き）
- `site.config.json` … サイト名・URL・AmazonトラッキングID・問い合わせURL
- `build.mjs` … 依存パッケージなしの静的サイト生成。`node build.mjs` で `dist/` に全ページを出力
- `src/` … CSS と JS（検索・候補表示・費用計算）

## 公開手順

1. ドメイン取得後、`site.config.json` の `siteUrl` を本番URLに変更
2. GitHub に push → Vercel で Import（`vercel.json` があるので設定不要）
3. Search Console に登録して `/sitemap.xml` を送信（`/sitemap.xml` はサイトマップインデックスで、中身は `/sitemaps/core.xml`・データセットごとの機種ページ `/sitemaps/<データセット>.xml`・部品ページ `/sitemaps/parts-<データセット>.xml`。カテゴリごとのインデックス数を Search Console で見るため）
4. Amazonアソシエイトに登録し、トラッキングID（例：`xxxxx-22`）を `amazonTag` に入れて再デプロイ
5. Googleフォーム等でお問い合わせフォームを作り、URLを `contactUrl` に入れる

## データ更新

部品を追加するときは `data/` のJSONに1件足して `node build.mjs`。
機種ページ・部品ページ・サイトマップ・検索インデックスは自動で再生成される。
価格改定があったら `price` と `checkedAt` を更新する。

## データファイルの形式

1ファイル＝1メーカー×1カテゴリ。主なキー：
- `maker` … 表示名・型番の注意書きなど
- `series` … 形名の正規表現とシリーズ名（一覧ページの見出しになる）
- `primaryKinds` … この種類の部品を持つ機種だけページを作る
- `modelSources` … 機種ごとの出典URL（取扱説明書PDFなど）
- `parts[].models` … その部品が使える形名の一覧（ここから機種ページを逆引き生成）

## シャープのデータ

`data/sharp-airpurifier.json` は手で編集せず、`data-src/sharp-options.tsv`（シャープ公式「交換用フィルター・別売品」検索のデータ）から作る。

    node data-src/sharp-convert.mjs && node build.mjs

交換めやすは取扱説明書で確認できた部品だけ `sharp-convert.mjs` の `KNOWN` に書く。ないものは「取扱説明書で確認」と表示される。

## Amazon商品ページへの直リンク

`data-src/asins.json` に `{"FZ-L75MF": "B0XXXXXXXX"}` の形で部品番号とASINを書くと、その部品のAmazonリンクが検索ページではなく商品ページ（`/dp/ASIN?tag=…`）になる。ファイルがなければ全部検索リンクのまま。

## ダイキンのデータ

`data/daikin-airpurifier.json` は `data-src/daikin-options.tsv`（ダイキン公式通販「リモコン・フィルタ等のご購入」の空気清浄機別売品）から作る。

    node data-src/daikin-convert.mjs && node build.mjs

## ダイソンのデータ

`data/dyson.json` は `data-src/dyson-build-data.py` に公式「交換用パーツ」の機種別ページから転記したデータから作る（`python3 data-src/dyson-build-data.py`）。型式の別名（SV10→V8など）は `aliases` に書くと検索で引ける。

## パナソニック加湿機のデータ

`data/panasonic-humidifier.json` は `data-src/panasonic-humidifier-build.mjs` から作る（`node data-src/panasonic-humidifier-build.mjs`）。
出典は公式PDF「加湿機をかしこく使うためのオプション（別売品）」（2025-08版）。PDFの文字は画像のため、表を目視で転記している。
空気清浄機（`panasonic-airpurifier.json`）と分けるため、URLは `/panasonic-humidifier/`、ナビの表示名は `maker.navName`。

## クリンスイ浄水器のデータ

`data/cleansui.json` は `data-src/cleansui-build.mjs` から作る（`node data-src/cleansui-build.mjs`）。
出典は公式「浄水カートリッジ交換ガイド」（本体→カートリッジ、生産終了品の対応）と公式オンラインストアの各カートリッジのページ（価格・交換目安・対応機種）。
蛇口直結型は、ガイドの「同じシリーズなら、どの交換用浄水カートリッジでもご利用いただけます」にもとづき、シリーズの全機種を適用機種にしている。
ビルトイン型（アンダーシンク等）・業務用は未収録。`partWord`／`modelTitle` で「フィルター」を「カートリッジ」に置き換えている。

## アクセス解析（任意）

`site.config.json` の `ga4Id` に GA4 の測定 ID（`G-XXXX`）を入れると、全ページに GA4 のタグと、外部の販売サイトへのリンクのクリック計測（イベント名 `outbound_shop_click`）が入る。`vercelAnalytics` を `true` にすると Vercel Web Analytics のスクリプトが入る（Vercel 側で有効化が必要）。どちらもプライバシーポリシーに記載が自動で追加される。

## 部品の比較ページ

`build.mjs` の `COMPARE` に `[部品番号A, 部品番号B, 補足]` を足すと `/compare/a-vs-b/` が生成される。比較に使うのはデータにある事実（価格・入数・交換めやす・適用機種）と、補足に書く公式の記載だけ。

## 2026-12-10 追加分

- シャープの液晶テレビ（AQUOS、`data/sharp-tv.json`）・FAX（`sharp-fax`）・電話機（`sharp-tel`）・オーブンレンジ（`sharp-oven`）・ブルーレイレコーダー（`sharp-bd`）を `data-src/sharp-<名前>-build.mjs` から作る。取得元の「機種」欄に別売品自体の品番が入っているため、`modelFilter` で機種から外している（照合は外す前に済ませる）。取扱説明書・クックブック類は除く。
- この5つはAmazonの出品を確認できていない（`data-src/sharp-<名前>-amazon.json` が `unchecked`）。ボタンは「シャープ＋品番」の検索リンク。確認したら asin / search / {} に置き換える。
- `/guide/` はガイドの一覧ページ（`dist/guide/*/` の見出しから自動で作る）。`/llms.txt` はAIアシスタント向けのサイト説明。
- 交換時期ガイド（`LIFE_GUIDES`）にシャープ加湿機・シャープ加湿セラミックファンヒーター・ダイソンを追加。

## Amazon出品の確認（Creators API、2026-12-15追加）

ブラウザでAmazonを開かずに、Amazon公式の Creators API で出品を確認する。

- Secrets（ackovia と同じ名前）：`CREATORS_API_CREDENTIAL_ID` / `CREATORS_API_CREDENTIAL_SECRET`
- 実行：Actions → `amazon-check` → Run workflow
  - `search`：ASINがなく判定もまだの部品（ほかのデータセットと共有の部品を除く）を「メーカー名＋部品番号」で検索して、asin / search / なし を判定
  - `verify`：登録済みのASINが今も取得できるか、商品名に部品番号が入っているかを確認
- 結果：Artifacts の `amazon-decisions`（ASINと判定のみ、7日）と `amazon-review`（商品名を含む確認用、1日）
- 結果の受け取り：Claudeの作業環境からは Artifacts を取れないため、ジョブのログにも同じ内容を出す。読み取ったら `gh api -X DELETE repos/1kuniman/kaedoki/actions/runs/<run_id>/logs` でログを消す（商品名は24時間以内に破棄）
- `recheck`：前回「ボタンなし」だった部品を同じ基準で見直す
- 反映：`amazon-review` を見て、互換品・別番号の出品を除く部品番号を決め、`node scripts/apply-amazon-decisions.mjs amazon-decisions.json --exclude=ID,ID` → シャープの別売品データは `node data-src/sharp-<名前>-build.mjs` → `node build.mjs`
- 判定ルールは `scripts/amazon-rules.mjs`。Amazonから取得した商品名はリポジトリに保存しない（アソシエイト・プログラム・ポリシーのIPライセンス2(h)：画像以外も最長24時間。ASINは期限なしで保存可）
- 未確認：marketplace の値（`www.amazon.co.jp`）、searchItems のURL、リクエスト上限。最初は `limit` を小さくして試す

## パナソニック 浄水器・アルカリイオン整水器（2026-12-15追加）

`data/panasonic-water.json` は `node data-src/panasonic-water-build.mjs` で作る。転記元はパナソニック「交換用カートリッジ対応一覧表」PDF（記載内容は2025年4月現在）で、転記は `data-src/panasonic-water-rows.mjs`。PDFのテキスト層と照合し、各カートリッジ品番の出現回数と転記の行数が一致することを確認した。入数のある品番（2個入り）は、交換目安が1個あたりか書かれていないので1か月あたりの費用を出さない（`packLifeUnknown`）。洗浄用カートリッジなどの「その他消耗品」は未転記。

## 収益の見張り（2026-12-15追加）

`node build.mjs` の最後に、Amazonリンクにトラッキングタグ（`-22`）がないページがないか、Amazonリンクのあるページ数・リンク数・URL数が `data-src/link-baseline.json` より2%以上減っていないかを確かめる。どちらかに当たるとビルドが失敗し、mixhostへの配置も止まる。ページやリンクが増えたPRでは `BASELINE=update node build.mjs` で基準値を更新してコミットする（減らすのが意図した変更のときも同じ）。

## 2026-12-12 追加分

- シャープのジューサー・ブレンダー（`sharp-juicer`）・DVDレコーダー（`sharp-dvd`）・LEDシーリングライト（`sharp-led`）・ヘルシオ グリエ／トースター（`sharp-wateroven`）を追加。Amazonは未確認（`unchecked`）。
- 液晶テレビ・ブルーレイの取得元はシャープ公式の「動作確認情報」ページ（別売オプション品ページではない）。`sharp-grouped-lib.mjs` の `pageName` で表示を切り替える。
- 部品の選び方ガイド（`PICK_GUIDES`）：`/guide/aquos-remote/`（AQUOS純正リモコンの違いと対応機種数）、`/guide/sharp-fax-ink-ribbon/`（FAXインクリボンの1mあたりの価格）。
- 2026-12-10追加分の形名の説明（ラベルの場所・末尾の記号の意味）は取得元で確認できなかったため、データから確かめられる「〇〇から始まる英数字」だけにした。

## 交換時期ガイド（自動生成）

`build.mjs` の `LIFE_GUIDES` に書いたデータセット（パナソニック加湿機・パナソニック空気清浄機・ダイキン・クリンスイ）は、`/guide/<名前>/` に交換時期ガイドを自動で作る。中身はデータセットの品番・価格・交換めやす・`lifeNote` だけから作り、機種一覧ページと機種ページからリンクする（2026-12-07追加）。

## シャープ加湿機のデータ

`data/sharp-humidifier.json` は `data-src/sharp-humidifier-build.mjs` から作る（`node data-src/sharp-humidifier-build.mjs`）。
`data/sharp-fridge.json`・`data/sharp-pcig.json` は `data-src/sharp-grouped-lib.mjs`（共通処理）を使う `data-src/sharp-fridge-build.mjs`・`data-src/sharp-pcig-build.mjs` から作る。
`data/sharp-washer.json`・`data/sharp-cleaner.json`・`data/sharp-aircon.json` も同じ（`data-src/sharp-washer-build.mjs`・`data-src/sharp-cleaner-build.mjs`・`data-src/sharp-aircon-build.mjs`。Amazonの確認結果は `data-src/sharp-*-amazon.json`）。
`data/sharp-dehumid.json`（除湿機）・`data/sharp-fan.json`（扇風機・イオンファン・サーキュレーター）・`data/sharp-hotcook.json`（ホットクック）・`data/sharp-healsio.json`（ヘルシオ）は `data-src/sharp-grouped-lib.mjs` を使う `data-src/sharp-<名前>-build.mjs` から作る（2026-12-06追加）。ほかのデータセットと同じ部品番号は `data-src/sharp-shared-parts.json` に書き、価格は先にあるデータセットの値を使う。
`data/sharp-heater.json`・`data/sharp-ricecooker.json` も同じ（`data-src/sharp-heater-build.mjs`・`data-src/sharp-ricecooker-build.mjs`。取得した内容は `data-src/*-options.tsv`）。
部品に `noAmazon: true` があるとAmazonのボタンを出さない（検索しても出品が見つからなかった部品）。`amazonQuery` があると、その語でAmazonを検索する。
データセットの `hideLife: true` は交換めやすの欄を出さない（メーカーが交換めやすを公表していない製品）。`answerKinds`・`answerTitle` は機種ページ冒頭の囲みに出す部品の種類と見出し。
部品の注記（`typeLabel`）に「〇〇の代用品／代替品」とある旧部品番号は、サイト内検索で今の部品ページが出る（`oldPartMap`）。
出典はシャープ公式サポート「加湿器 別売オプション品」（ページが読み込む option_data.js・product_option_data.js）。取得元の「部品:機種」432組と一致することを、スクリプト内のハッシュで検査している。
FZ-AG01K1・IZ-C90MR は空気清浄機のデータにもある部品なので `shared: true` を付けている。`shared` の部品は部品ページを新しく作らず、既存の部品ページに「加湿機での適用機種」を追記する。

## パナソニック空気清浄機のデータ（2026-12-16 拡張）

`data/panasonic-airpurifier.json` は手で編集せず `node data-src/panasonic-airpurifier-build.mjs` で作る。材料は3つ。

- `data-src/panasonic-airpurifier-catalog.json`：拡張前のデータ（総合カタログPDFから作ったもの）。交換めやすはここにある9点だけ。
- `data-src/panasonic-airpurifier-site.tsv`：パナソニック公式「消耗品・別売品」の空気清浄機カテゴリ（52点）と、その旧品番・最新品番でたどれた生産終了品（8点）の各商品ページ。対応機種は「もっと見る」で省略される前の全リスト。スクリプトが行数とハッシュで取得時の内容と同じか検査する。
- `data/panasonic-humidifier.json`：加湿機の別売品資料にある加湿フィルターのうち、空気清浄機で使うもの（FE-ZDE05・FE-ZBE05・FE-ZHG10）は `shared`（部品ページは加湿機側）。

ルール：部品の種類は公式の商品名だけで決める（「空気清浄機交換フィルター」は種類を書かない `pfilter`）。色柄コード（-CK・-T）は本体品番にまとめる。FE-で始まる加湿機の機種は加湿機のデータにあるので入れない。フロントパネルは入れない。生産終了品は `stockNote`、最新品番は `newer`（部品ページに最新品番のリンクとAmazonボタン）。拡張前の機種がすべて残っていることをスクリプトで検査する。

同じ型番が2つのデータセットにある機種（F-VXD40など15機種：加湿機の資料にも載っている）は、機種ページどうしをリンクする（`MODEL_DS`）。

## 部品ページの「この部品について」（2026-12-16〜）

`data-src/part-notes.json` に、部品ごとにメーカー公式の取扱説明書（PDF）に書かれている内容をページ番号つきで書く。書かれていないこと（推測）は書かない。対象の機種と取扱説明書のURL・確認日も入れる。ソフト404と判定された部品ページ（2013010056・2013010082・3504210016）から始め、Amazonの出品がない部品（`noAmazon`、1,028件）を適用機種の少ない順・検索表示のある順に足していく。

`noAmazon` の部品ページの文言は「出品は見つかりませんでした」をやめ、「購入先は、出典のメーカー公式ページで確認してください。Amazonでの取り扱い状況は変わることがあります（確認日時点）。」にした（ページ自体が「存在しない」と読まれないように）。

## Amazonの商品画像（2026-12-16〜）

部品ページの購入エリアに、Amazonの商品画像（Creators API の images.primary.medium）を小さく出す。

- 対象：純正品と判定して直リンクにしている部品だけ（検索リンク・ボタンなしの部品には出さない）。価格・商品名は出さない。
- 規約（アソシエイト・プログラムIPライセンスおよび利用要件 第2条(h)）：画像そのものは保存しない。画像URLの保存は24時間まで。→ `scripts/amazon-images.mjs` が `.cache/amz-img.json`（git管理外）にURLだけを書き、`build.mjs` は取得から20時間を過ぎたものを使わない。
- スマートフォン幅（768px未満）では出さない（同 第2条(d)：携帯電話での使用を意図したサイトでの使用は事前の書面承諾が必要。判断がつかないため、スマホ幅では画像URLの一覧も画像も読み込まない）。
- 画像URLはHTMLに書かない。`dist/amz-img.json` に出し、`src/amz-img.js` が画面幅768px以上のときだけ読み込んで枠に入れる。枠は160×160pxで固定（PC幅でだけ表示、読み込み前後でずれない）。画像は lazy loading。有効期限（取得から20時間）を枠と `amz-img.json` に埋め込み、過ぎていたら枠ごと消す。
- 更新：`deploy-mixhost.yml` が12時間ごと（日本時間 0:17・12:17）と main へのプッシュのたびに、画像URLを取り直してビルド・配置する。取得に失敗した回は画像なしでビルド・配置する（前回の `amz-img.json` は rsync --delete で消える）。結果は実行ページの Summary に「商品画像：…件」と出る。
- 収益の見張りは、画像のリンクを数えない（日によって有無が変わるため）。

## 楽天市場のリンク（2026-12-16〜、APIなし方式）

Amazonで直リンクになっていない部品（検索リンク133件・出品なし364件）だけに、部品ページの購入エリアで「楽天市場で見る：ショップ名」を出す。価格・画像は出さない（APIなしでは自動更新できないため）。

- 照合：楽天市場の検索結果を部品番号で確認（2026-12-16）。結果は `data-src/rakuten.json`（部品番号・判定・商品URL・ショップ名・確認日だけ。楽天の商品名・価格は保存しない）。
- 判定：部品番号が商品名に完全一致／互換・汎用・〇〇用・〇〇対応・中古・後継・同等・代替を含まない／メーカー名か「純正」を含む／ショップは `shopTypes` の量販店・家電部品専門店のみ／商品URLの末尾や商品名に別の部品番号があるものは除外。後継品のみの部品（`successor`）は今は出さない。
- リンク：楽天アフィリエイトの公式リンク作成ツール（「URLを入力してリンクを作成」→「リンクのみ」）で商品ごとに作ったURLを `aff` に入れる。pc の差し替えでは作らない。`build.mjs` は pc が商品URLと一致するものだけ出す。
- 計測：`src/track.js` が `affiliate_click`（network=rakuten、item=部品番号）も送る（既存の `outbound_shop_click` はそのまま）。
- 開示：購入エリアに「当サイトはAmazonアソシエイト・楽天アフィリエイトに参加しています。」。フッター・プライバシーポリシーにも楽天を追記。


## この部品について（固有情報・第1波）
- `data-src/part-about.json`（`node data-src/part-about-build.mjs` で作る）：部品ごとの `about`（項目）・`about_source`（出典名・URL・確認日）・`about_category`（A＝公式の備考あり／B＝なし）
- 書くのはメーカー公式の別売品データとサイトの部品データベースにある事実だけ。交換の目安は取扱説明書で確認したもの、販売終了は取得元の生産終了欄が立っているものだけ
- 部品ページでは購入エリアの下（取扱説明書の記載の下）に「この部品について」、適用機種一覧の後に「関連する部品」（最大8件）
- 品質ゲート：`node scripts/check-part-about.mjs`（ビルド後）。本文の完全一致・実データ3要素・出典・禁止表現（最安・No.1など）・価格・旧文言・120字
- 対象：PR-1 ヘルシオ（出品なし全件）、PR-2 冷蔵庫（出品なしのうち適用機種5以下）、PR-3 冷蔵庫（出品なしのうち適用機種6以上）。PR-3の部品ページの lastmod は項目の updated（2026-12-20）。対象は `data-src/part-about-build.mjs` の CFG
- 効果判定の記録：`company/experiments/wave1-pr1.json`（処置群・対照群のURL、GA4基準値）、`company/experiments/wave2-pr2.json`・`wave3-pr3.json`

## Googleに残すページを絞る（2026-12-22〜）

`google-index.mjs` が、機種・部品ページのうちGoogleの検索結果に残すものを決める。残さないページには `<meta name="googlebot" content="noindex">` を付ける（Googlebotだけに効く。Bing・ChatGPT検索には全ページが今までどおり見える。`robots` のほうに書くとBing・ChatGPTからも消えるので書かない）。

- 経緯と数字：`company/google-index/README.md`
- 実績のあるページ：`company/google-index/gsc-evidence.txt`（ここに足せばそのページは残る）
- サイトマップ：残すページは `sitemaps/<名前>.xml`、残さないページは `sitemaps/more-<名前>.xml`。測定用の `/sitemap-google.xml` は、残すページと同じ内容の `sitemaps/google-<名前>.xml` を指す（古い件数で数えられるのを避けるため）。Search Console の「ページ」をサイトマップで絞ると、残すページの登録数と、外れた数を別々に見られる
- ビルドの最後に「Googleに残すページ：n / 全体」を出し、800〜2,000を外れたら止める
- 機種ページ・部品ページを大量に足すときは、足した分が自動で残る側に入りすぎていないか、この数で確かめる

## IndexNow（2026-12-22〜）

配置のたびに、本文が変わったページのURLだけを IndexNow（Bing など）に送る。`build.mjs` が `.cache/indexnow-state.json`（URL→本文のハッシュ）を作り、`deploy-mixhost.yml` がサーバーの `.indexnow-sent.json`（前回送信に成功したときの状態）と比べる。送信に成功したときだけ `.indexnow-sent.json` を更新するので、失敗した分は次の配置で送り直される。キーは `site.config.json` の `indexNowKey`（公開される値。`/<キー>.txt` に同じ文字列を置くことで所有者の確認になる）。

- 件数の確認だけ：`node scripts/indexnow.mjs <前の状態.json> --dry`
- 全件の再送：ビルド後に `node scripts/indexnow.mjs`（前の状態を渡さない）

## 画面（2026-12-22 改訂）

- メニューとトップは `build.mjs` の `CATS`（製品カテゴリ）から作る。データセットを足したら `CATS` にも入れる（入れ忘れるとビルドが止まる）
- 一覧ページ：`src/narrow.js` で型番の絞り込み
- 機種ページ：冒頭に部品番号を文章で書く一文、部品代の合計（メーカー公表価格の足し算。種類が重なる機種・価格が欠ける機種・「交換不要」の部品は合計しない）と本体のAmazon検索リンク（`UNIT_NAME`）
- 部品ページ：購入ボタンを仕様表の上に。「同じ機種で使う、ほかの交換部品」
- 404・検索0件：URLや入力から近い型番を出す。なければAmazonの検索リンク（適合を確認していないことを明記）
- 計測：`outbound_shop_click` に `pos`（押された場所）を追加。`page_not_found`・`search_no_result` を追加

