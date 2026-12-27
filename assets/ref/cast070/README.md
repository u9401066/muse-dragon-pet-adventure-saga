# 國一支線人物交班

對照 `docs/npc-list.md` 國一支線 80 個代號。新增 76 張一般立繪、228 張正側背立牌、17 張台詞用表情與 1 張備用表情。透明 WebP 共 322 張，5,013,548 位元組。地圖立牌 512×768，原畫每公尺 128 像素，腳點 0.94，側面朝右。

- 船長與杜恩沿用 `captain`、`duen`。沒有重複收圖。
- `nobi` 和 `feig` 只出現在插圖。兩人各四張放在此目錄供繪製參考，不進遊戲包。
- 九歲的奧利與年長的歐麗同用 `ollie`。請先套一次 `git apply assets/ref/cast070/ollie.patch`，讓奧利載入 `ollie-boy`。劇本角色代號不動，保留歐麗的舊圖。
- `box-girl` 為坐姿，保留在定點，不宜當走路圖。芙洛阿嬤的 `flo-gentle` 作為備用表情，尚未指定台詞。
- 劇本有的人物只說話，有的人物只在任務中現身。立牌齊備不等於每個人都會在地圖上走動。

在專案根目錄依序執行，前兩步重建清冊，後兩步核對劇本及地圖比例。

```sh
bun run content
bun run objects
bun assets/ref/cast070/check.ts
bun assets/map/measure.ts
```
