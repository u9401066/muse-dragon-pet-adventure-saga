# 歸名物語｜當世界忘了名字

## 交班 Claude

本包依 `docs/opening.md` 的直式分層規格交付，接線前仍可使用主線的五張暫圖。請合併後**同一次套用兩份補丁並提交**。只收圖會沿用舊的播放方式，也會多打包一份暫圖。補丁不改存檔格式及主線。

```sh
git apply --check assets/opening/player.patch assets/opening/retire.patch
git apply assets/opening/player.patch assets/opening/retire.patch
bun run typecheck
bun test ./tests/{opening,packs,wording,architecture}.smoke.ts
bun run demo
```

- `player.patch` 更新 `src/ui/Opening.tsx`、`src/ui/Title.tsx`、`src/ui/opening.css` 與 `tests/opening.smoke.ts`。維持新書自動播放、從「看開場」重播後回封面、手動換幕與略過。減少動態沿用靜態封面與手動翻頁。保留主線最新試玩清單。
- `retire.patch` 只搬移五張暫圖至 `assets/ref/opening/` 並改原有清單路徑，保留參考圖。若 `MANIFEST.md` 尾端已有新資產，請以這五筆的檔名為準。兩份補丁都套用後再執行建置。沿用現成的 `opening-cover` 和 `opening` 圖包。
- 全部 16 張原圖均為 1080×2400 WebP，合計 2,558,670 位元組。封面由下往上是 `sky`、`city`、`lamp`、`party`、`front`，與靜態合成圖 `flat` 都用 `cover-` 開頭。城和燈要共用座標與縮放。人物圖層的 CSS 類別用 `travellers`，避免沿用戰鬥隊伍面板的樣式。
- 書名、字幕、書上和街上的字皆由程式繪製。沒有新增配音或音樂。第一幕讓藍鵲停在窗邊，第三幕五排學徒面對白書。封面和出城一幕沿用同一組夥伴、芒草、層疊山稜與雲海。

## 手機驗收

| 幕 | 時間 | 取景 |
|---|---|---|
| 1 | 0–5 秒 | 由塔內書桌推近，文字浮現在編年史左頁 |
| 2 | 5–10 秒 | 橫移穿過無字路牌，街景上的五個名字逐漸散掉 |
| 3 | 10–14 秒 | 教室收暗，指尖旁的兩行墨跡顯現 |
| 4 | 14–19 秒 | 銀白龍蛋由暗轉亮，裂光與音效同步 |
| 5 | 19–24 秒 | 從背影抬向城門外的遠山，再接回封面 |

檢查 320×568、390×844、480×940 與較長的手機。畫面小時可往上捲出聲音設定及其他存檔。進入新書後略過要進「早課」，從封面重播後略過要回到選書畫面。分鏡參照 `assets/ref/opening-sequence.jpg`。
