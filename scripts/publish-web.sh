#!/usr/bin/env bash
# 把 dist/web 放上 gh-pages 分支（docs/packs.md「網站版」）。先執行 bun run web。
# 只在原來的紀錄後面加一筆，不改寫歷史；圖檔與 main 相同，repo 不會跟著變大。
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f dist/web/index.html ] || { echo '先執行 bun run web'; exit 1; }
[ -z "$(git status --porcelain -uno)" ] || { echo '還有沒提交的改動'; exit 1; }
# 有一定要修的就不出版（docs/audit-assets.md）
bun run doctor || { echo '先修好「一定要修」的，再出版'; exit 1; }
# 主人 2026-12-27 定：整站大小上限 900 MB～1 GB，接近時先告訴主人，由主人決定怎麼處理
size=$(du -sm --apparent-size dist/web | cut -f1); echo "整站 $size MB（上限 900 MB）"
[ "$size" -lt 900 ] || { echo '到上限了，先問主人怎麼處理'; exit 1; }
[ "$size" -lt 800 ] || echo '注意：快到上限了，請告訴主人'
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' package.json); from=$(git rev-parse --short=8 HEAD)
git fetch -q origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=''
index=$(mktemp -u); export GIT_INDEX_FILE="$index"
git --work-tree=dist/web add -A -f .
# 上一版的程式檔多留一版：網頁還開著的人，才拿得到還沒下載的那一半
if [ -n "$parent" ]; then
  last=$(git show "$parent:index.html" | grep -oE '(game|part)-[a-z0-9]+\.(js|css)' || true); parts=$(git show "$parent:game-$(echo "$last" | sed -n 's/^game-\(.*\.js\)$/\1/p' | head -1)" | grep -oE 'part-[a-z0-9]+\.js' | sort -u || true)
  for f in $last $parts; do blob=$(git rev-parse -q --verify "$parent:$f") && git update-index --add --cacheinfo "100644,$blob,$f" || true; done
fi
tree=$(git write-tree); rm -f "$index"; unset GIT_INDEX_FILE
commit=$(printf '網站版：%s（來自 %s）\n\n%s\n' "$version" "$from" "${TRAILER:-}" | git commit-tree "$tree" ${parent:+-p "$parent"})
git push origin "$commit:refs/heads/gh-pages"
