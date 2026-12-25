# 銀脊山脈路邊故事插圖

五則故事各兩幅，登記方式與主線插圖一樣。第一批為三年級的〈會爬坡的水〉、〈橋板下的名字〉、〈多出來的那只碗〉、〈霧裡的紅繩〉、〈山那邊在下雨〉。雅妮的淡灰色雙眼張開，側耳辨認走路的人。雲斑魚與長尾雉的真實原型見手札小註。

## 給 Claude

`scripts/list-content.ts` 的 SCENE 原本只收 `ch`、`q`、`m`。第一次接路邊故事插圖要加上 `w`，否則圖雖已分包，對話仍然找不到。接點和對應的長路檢查在同一份補丁。如果已經更新過索引規則，請跳過已套用的部分。

```sh
git apply --check assets/scenes/roads/wiring.patch
git apply assets/scenes/roads/wiring.patch
bun run content
bun test ./tests/road.smoke.ts ./tests/packs.smoke.ts ./tests/content.smoke.ts
```

實機可在〈霧裡的紅繩〉檢查 `b06` 與 `b14` 兩個旁白節點，並核對雅妮的表情。插圖用現有 `taleArt` 讀取，不變更故事節點或存檔。
