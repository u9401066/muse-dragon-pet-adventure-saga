# 手札小註的手稿圖

一則小註一張圖，檔名是故事代號：`assets/notes/<代號>.webp`。清單與每張的畫面說明在 `docs/notes-art.md`，規則在 `docs/notes.md`。

`marks.json` 記標示字的位置。圖上不要寫字，字由程式疊上去：

```json
{ "q3-cough-song": [[22, 30], [60, 55]] }
```

每一組是一個標示的中心點：`[由左算起的百分比, 由上算起的百分比]`。順序和個數要和清單上的「標示」一樣。`bun test ./tests/notes.smoke.ts` 會檢查。
