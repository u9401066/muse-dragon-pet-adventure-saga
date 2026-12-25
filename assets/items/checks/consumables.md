# 行囊、龍巢與回城用品

給 Claude。依分工，畫面與存檔結算請在合併後套用。沒有新增欄位，存檔與伺服器共用既有動作。

```sh
git apply --check assets/items/checks/consumables.patch
git apply assets/items/checks/consumables.patch
bun run typecheck
bun test ./assets/items/checks/consumables.smoke.ts ./tests/{save,finds,wording}.smoke.ts
```

- **食物 27 件**。行囊與龍巢顯示當下能增加的飽食和心情，睡著或已吃飽會說明原因並停用按鈕。商店仍顯示食物原值。餵食與其他照顧一起結算親密與經驗，沿用每日 5 點與 30 點上限。測試逐件購買，飽食 10 時逐件確認龍息變強，飽食 94 與心情 99 時核對實得值。
- **用品 4 件**。歸途符石與城門火漆印要等大地圖備妥才扣一件，回城後立即記下位置並送出存檔。人在長明城內、城門附近或開場不能出城時不消耗。已經關閉行囊或切換存檔的回呼失效。木籤和熱湯罐在這包檢查購買與扣存量，戰場效果另由戰鬥包驗證。
- **擺設 17 件、見聞 39 件**。逐件確認擺放與收回、已擺設的最後一件不能出售，見聞保留故事且無消耗用途。這兩類沿用收藏用途，不增加戰力。
- **物品格**。用所有 151 件物品的測試存檔，Chromium 直幅模擬 320×568、390×844、430×932，六個頁籤逐格捲動後看中心點是否點到自己。修正前 390 寬時見聞每格高 71 像素，下一列只隔 34 像素；修正後相隔 76 像素。三種尺寸共 453 格可正確點選。另操作餵食、擺設、見聞、商店分類與長明城禁用。截圖在 `assets/ref/item-consume/`，未做手機實機測試。

| 見聞修正前 | 見聞修正後 | 行囊餵食 | 龍巢餵食 |
|---|---|---|---|
| ![原畫面](../../ref/item-consume/keepsake.jpg) | ![修正後](../../ref/item-consume/installed.jpg) | ![行囊](../../ref/item-consume/bag.jpg) | ![龍巢](../../ref/item-consume/nest.jpg) |
