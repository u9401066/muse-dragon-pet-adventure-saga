#!/usr/bin/env bash
# 把 dist/web 放上 gh-pages 分支（docs/packs.md「網站版」）。先執行 bun run web。
#   bun run publish-web                        出版（讀不出上次從哪個提交出版時會停；查清楚以後用 PUBLISHED=<提交> 告訴它）
#   bun run publish-web rollback [gh-pages 的提交]   整站退回上一版，先讀 docs/rollback.md
# 只在原來的紀錄後面加一筆，不改寫歷史，也不強制推送；圖檔與 main 相同，repo 不會跟著變大。
# REMOTE 可以換成本機的假遠端，用來演練。
set -euo pipefail
cd "$(dirname "$0")/.."
remote=${REMOTE:-origin}
stop() { echo "$1"; exit 1; }
if git fetch -q "$remote" gh-pages 2>/dev/null; then parent=$(git rev-parse FETCH_HEAD)
else
  # 連不上和「還沒有這個分支」要分清楚：連不上就不可以當成第一次出版
  code=0; git ls-remote --exit-code "$remote" refs/heads/gh-pages >/dev/null 2>&1 || code=$?
  [ "$code" = 2 ] || stop '拿不到已出版的版本，看看網路再試'
  parent=''
fi
# 出版紀錄的標題寫著「（來自 xxxxxxxx）」，那就是 main 上的提交
source_of() { git log -1 --format=%s "$1" | sed -n 's/.*來自 \([0-9a-f]*\).*/\1/p'; }

index=$(mktemp -u); export GIT_INDEX_FILE="$index"; trap 'rm -f "$index"' EXIT
# 某一版自己的程式、字型、圖與內容多留著：網頁還開著的人，才拿得到還沒下載的那一半。檔名都帶指紋，內容沒變的不佔空間
keep_from() {
  local files
  files=$(git show "$1:release.json" 2>/dev/null | grep -oE '"(packs/|img/)?[a-z0-9-]+\.(js|css|json|woff2|ttf)"' | tr -d '"' || true)
  # 0.6.17 以前沒有 release.json：程式從首頁找起，內容整個 packs 留著
  if [ -z "$files" ]; then
    files=$(git show "$1:index.html" | grep -oE '(game|part)-[a-z0-9]+\.(js|css)' || true)
    files="$files $(git show "$1:$(echo "$files" | grep -m1 '\.js$')" 2>/dev/null | grep -oE 'part-[a-z0-9]+\.js' | sort -u || true) $(git ls-tree --name-only "$1" packs/)"
  fi
  # 圖和字型走到才下載，換了名字或拿掉就會空白：那一版自己有、這一版沒有的都留著。它替更早的版本留的寫在 kept.txt，不再往下傳
  local g='git -c core.quotepath=off' before
  before=$($g show "$1:kept.txt" 2>/dev/null || true)
  files="$files $(LC_ALL=C comm -23 <($g ls-tree -r --name-only "$1" img/ | LC_ALL=C sort) <({ $g ls-files img/; echo "$before"; } | LC_ALL=C sort -u))"
  local n=0 f blob kept=''
  for f in $files; do
    git ls-files --error-unmatch "$f" >/dev/null 2>&1 && continue
    blob=$(git rev-parse -q --verify "$1:$f") && git update-index --add --cacheinfo "100644,$blob,$f" && n=$((n + $(git cat-file -s "$blob"))) && kept="$kept$f"$'\n' || true
  done
  # 退回去的那一版自己也有一張
  blob=$({ git show ":kept.txt" 2>/dev/null || true; printf '%s' "$kept"; } | git hash-object -w --stdin); git update-index --add --cacheinfo "100644,$blob,kept.txt"
  echo "多留 $1 的程式、字型、圖與內容，整站因此多 $((n / 1048576)) MB"
}
# 主人 2026-12-27 定：整站大小上限 900 MB～1 GB，接近時先告訴主人，由主人決定怎麼處理
send() {
  local tree size commit
  tree=$(git write-tree); size=$(git ls-tree -r -l "$tree" | awk '{ n += $4 } END { printf "%d", n / 1048576 }')
  echo "整站 $size MB（上限 900 MB）"
  [ "$size" -lt 900 ] || stop '到上限了，先問主人怎麼處理'
  [ "$size" -lt 800 ] || echo '注意：快到上限了，請告訴主人'
  commit=$(printf '%s\n\n%s\n' "$1" "${TRAILER:-}" | git commit-tree "$tree" ${parent:+-p "$parent"})
  git push "$remote" "$commit:refs/heads/gh-pages"
}

if [ "${1:-}" = rollback ]; then
  [ -n "$parent" ] || stop '還沒有出版過，沒有東西可以退'
  if [ -n "${2:-}" ]; then target=$(git rev-parse -q --verify "$2^{commit}") && git merge-base --is-ancestor "$target" "$parent" || stop "$2 不是出版過的版本"
  else
    # 剛退過一次的話，「上一版」就是壞掉的那一版，要自己說清楚退到哪
    ! git log -1 --format=%s "$parent" | grep -q '^網站版：退回' || { git log -8 --format='%h %s' "$parent"; stop '現在就是退回來的版本。還要再往前，請從上面選一個：bun run publish-web rollback <提交>'; }
    target=$(git rev-parse -q --verify "$parent^") || stop '只出版過一次，沒有上一版'
  fi
  [ "$target" != "$parent" ] || stop '這就是現在的版本'
  old=$(source_of "$target"); now=$(source_of "$parent"); title=$(git log -1 --format=%s "$target" | sed -E 's/^網站版：(退回 )?//; s/（來自.*//')
  echo "現在：$(git log -1 --format='%h %s' "$parent")"; echo "退回：$(git log -1 --format='%h %s' "$target")"
  # 舊的讀檔程式讀不懂現在的存檔時，退回去會讓孩子的書打不開
  if ! bun run release-check saves "$old" "$now"; then
    [ "${ANYWAY:-}" = 1 ] || stop '沒有退。改用只退有問題的功能（docs/rollback.md）；真的別無他法，再加 ANYWAY=1'
  fi
  git read-tree "$target"
  # 開著新版網頁的人也要拿得到剩下的那一半，並且看得到「有新的一版」
  keep_from "$parent"
  blob=$(printf '{"version":"%s","build":"退回・%s"}' "$title" "$(git rev-parse --short=8 "$parent")" | git hash-object -w --stdin)
  if ! git rev-parse -q --verify "$target:version.json" >/dev/null; then git update-index --add --cacheinfo "100644,$blob,version.json"; fi
  send "網站版：退回 $title（來自 $old）"
  exit
fi
[ -z "${1:-}" ] || stop "看不懂「$1」：只有 rollback 這一個動作"

[ -f dist/web/index.html ] || stop '先執行 bun run web'
[ -z "$(env -u GIT_INDEX_FILE git status --porcelain -uno)" ] || stop '還有沒提交的改動'
pending=$(env -u GIT_INDEX_FILE git ls-files --others --exclude-standard -- src assets data scripts) || stop '無法核對未追蹤的遊戲檔'
[ -z "$pending" ] || stop '有未追蹤的原始碼或素材，請確認後重打包'
# 打包好的那一包，要真的是現在這個提交
head=$(git rev-parse HEAD); packed=$(sed -n 's/.*"commit": "\([0-9a-f]*\)".*/\1/p' dist/web/release.json 2>/dev/null || true)
[ "$packed" = "$head" ] || stop "dist/web 是從 ${packed:0:8} 打包的，現在是 ${head:0:8}。先執行 bun run web"
grep -q '"dirty": false' dist/web/release.json || stop 'dist/web 打包時還有沒提交的改動。先執行 bun run web'
# 有一定要修的就不出版（docs/audit-assets.md）
# 測試只跑上次出版到現在改到的，所以把上次的提交告訴它。空的只代表真的第一次出版；出版過卻讀不出來就停，不可以當成沒有要測的
last=''
if [ -n "$parent" ]; then
  last=${PUBLISHED:-$(source_of "$parent")}
  [ -n "$last" ] || stop "一定要修：讀不出上次是從哪個提交出版的，算不出要測哪些。上次的標題是「$(git log -1 --format=%s "$parent")」，應該要有「（來自 提交代號）」。查出是哪個提交，再執行 PUBLISHED=<提交> bun run publish-web"
fi
env -u GIT_INDEX_FILE PUBLISHED="$last" bun run doctor || stop '先修好「一定要修」的，再出版'
if [ -n "$parent" ]; then
  # 和最近三次出版比：孩子的書可能停在任何一次裡
  # 手動指出的上一版也要驗舊存檔。先換成完整提交代號，避免同一版因縮寫長度不同而重複跑。
  past=()
  while read -r ref; do
    [ -n "$ref" ] || continue
    rev=$(git rev-parse --verify --end-of-options "$ref^{commit}") || stop "找不到上一版 $ref"
    [[ " ${past[*]} " == *" $rev "* ]] || past+=("$rev")
  done < <(printf '%s\n' "$last"; for c in $(git rev-list -3 "$parent"); do source_of "$c"; done)
  env -u GIT_INDEX_FILE bun run release-check "${past[@]}" || stop '沒有出版。照上面的說明修好，或先問主人'
fi
[[ "$(git rev-parse HEAD)" == "$head" ]] || stop '檢查途中換了提交，請重新打包'
git --work-tree=dist/web add -A -f .
[ -z "$parent" ] || keep_from "$parent"
send "網站版：$(sed -n 's/.*"version": "\(.*\)".*/\1/p' package.json)（來自 $(git rev-parse --short=8 HEAD)）"
