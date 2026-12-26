#!/usr/bin/env bash
# 把 dist/web 放上 gh-pages 分支（docs/packs.md「網站版」）。先執行 bun run web。
# 只在原來的紀錄後面加一筆，不改寫歷史；圖檔與 main 相同，repo 不會跟著變大。
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f dist/web/index.html ] || { echo '先執行 bun run web'; exit 1; }
[ -z "$(git status --porcelain -uno)" ] || { echo '還有沒提交的改動'; exit 1; }
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' package.json); from=$(git rev-parse --short=8 HEAD)
git fetch -q origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=''
index=$(mktemp -u); export GIT_INDEX_FILE="$index"
git --work-tree=dist/web add -A -f .
tree=$(git write-tree); rm -f "$index"; unset GIT_INDEX_FILE
commit=$(printf '網站版：%s（來自 %s）\n\n%s\n' "$version" "$from" "${TRAILER:-}" | git commit-tree "$tree" ${parent:+-p "$parent"})
git push origin "$commit:refs/heads/gh-pages"
