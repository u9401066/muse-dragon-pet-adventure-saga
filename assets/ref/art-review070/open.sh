#!/usr/bin/env bash
# 從儲存庫根目錄執行，只取尚未合併的自家美術分支。
set -eu
out=${1:-/tmp/art-review070}
if (( $# )); then shift; fi
mkdir -p "$out"
gh pr list --base main --state open --limit 500 --json headRefName,isCrossRepository --jq '.[] | select(.isCrossRepository == false) | .headRefName | select(startswith("agent/codex/") or startswith("agent/muse/"))' >"$out/open.txt"
branches=()
refs=('refs/heads/main:refs/remotes/origin/main')
while IFS= read -r branch;do
  git check-ref-format "refs/heads/$branch"
  refs+=("refs/heads/$branch:refs/remotes/origin/$branch")
  branches+=("--branch=origin/$branch")
done <"$out/open.txt"
git fetch origin "${refs[@]}"
bun assets/ref/art-review070/review.ts --out "$out" --include-open "${branches[@]}" "$@"
