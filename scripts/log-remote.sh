# サーバー（mixhost）の上で動かす。カエドキのアクセスログだけを読み、行の先頭から [日時] の前まで（IPアドレス・利用者名）を消して出す。読むだけで、何も書かない・消さない
# 同じサーバーのほかのサイトのログは開かない
n=0
for f in "$HOME"/access-logs/* "$HOME"/logs/*; do
  [ -f "$f" ] && [ -r "$f" ] || continue
  b=${f##*/}
  case "$b" in *bytes_log*|*error*|ftp*) continue ;; kaedoki-navi.com*|www.kaedoki-navi.com*) ;; *) continue ;; esac
  n=$((n+1))
  gzip -cdf < "$f" | sed -n 's/^[^[]*\[/[/p'
done
echo "読んだログ：${n}ファイル" >&2
