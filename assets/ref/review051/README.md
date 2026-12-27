# 劇本與用語增量共讀

從儲存庫根目錄執行。只讀本機已有的 Git 提交，不改稿、不連網、不觸發建置。表格和未定稿的對話放在工作樹外。

```sh
git fetch origin main
bun assets/ref/review051/read.ts origin/main > /tmp/full.tsv
bun assets/ref/review051/read.ts origin/main 11f9fba7 > /tmp/changed.tsv
```

- 第一個版本是要讀的新稿。省略第二個版本就掃描全文，輸出有提示的欄位。提供第二個版本時，以它為舊稿，比對改動檔案，列出所有新增、修改、移除的中文欄位，包含沒有觸發規則的新臺詞。舊稿請填上次比對的提交，另存還沒看完的清單。
- 讀取 src/content、data/questions、data/knowledge 的 JSON、docs/novel 小說及 src、assets、daemon 的 TypeScript 和 TSX 中文字串。略過測試、assets/ref、出處與英文欄位。偵測沿用 scripts/check-lines.ts，另找稱呼、字形和旁白代答。介面字串可能包括偵錯訊息，題庫可能刻意出錯。沒有標記也要讀上下文。
- JSON 用檔名和節點定位。陣列優先取 id 或 object，同名再加序號。沒有識別碼的陣列換序可能產生多筆差異。程式和小說只按同檔文字出現次數比較，移行不重報，改一句會列成一刪一增。這種比對看不到純順序、遊戲條件或分支連線的改變，仍須查 Git 差異。
- 每批挑 8 到 12 段。看角色、前後三格、不同結局與回訪，核對有無重複解釋、預先說破答案或改變事實。每題給原段、原因與完整替代。先前決定保留的段落，原文和情境不變就不再提。遇到同一處兩人都改，對照新版後再送審。依主人的選擇逐段交 Claude 定稿，連帶核對題目、翻譯和語音。
- 驗證時用 21150c10 對 5b093999，可得 41 份任務共 89 欄新增。以相同版本比對，只有表頭。

## 主人已決定

1. 以 11f9fba7 的 `src/content/story/ch-g7-sixth-chair.json` 為準，國一〈五位塔主都來了〉的 b32 採 C，完整保留原段，包含「你一點也沒有辦法討厭他。」這項決定只適用這一段。
2. 三年級蚵棚村〈十串空殼〉選 A。核定稿見 `shells.patch`，調整任務簡介和 a04，讓孩子第一眼找不到蚵，留待後面自己辨認。保留葛倫的指控和蚵殼穿孔串繩的細節，不更改答案、選項或結局。

3. 國一〈康拉送來從缺單〉c09 選 A。希爾薇先說出兩人的顧慮，再問「可是門裡那個人呢？」。conrad.patch 依核定中文同步調整英文，請重建錄音清單。

## 給 Claude

請只套已核定的修改。若原段已更新，先與核定稿比對，避免重複覆蓋。第 1 題不用改。第 2 題請重建故事清單，才會同時更新選單簡介。

```sh
git apply --check assets/ref/review051/shells.patch
git apply assets/ref/review051/shells.patch
git apply --check assets/ref/review051/conrad.patch
git apply assets/ref/review051/conrad.patch
bun run content
bun run voice
bun run progress
bun test --timeout 60000 ./tests/{wording,road,content,quest,check-quests}.smoke.ts
git add src/content/roads/s3-ten-empty-shells.json src/content/catalog.ts src/content/quests/m7-blank-slips.json docs/voice-lines.tsv docs/quest-progress.md
```
