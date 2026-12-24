# 商品與裝備交件驗收

在專案根目錄用 Bun 執行。第一行列數量，第二行逐件顯示 ID、名稱、交圖與上架狀態。

```sh
bun run assets/items/catalog/check.ts
bun run assets/items/catalog/check.ts --list
```

1. 依 [商品規格](../../../docs/shop.md) 與 [裝備規格](../../../docs/items.md) 擴充此目錄的 `goods.json` 或 `gear.json`。兩份候選清單和正式資料共用 `itemFileSchema`，ID、名稱需跨四份檔案唯一。候選資料不會載入遊戲。
2. 繪圖後放入 `assets/items/item-<id>.webp`，更新 [資產清單](../../MANIFEST.md)。指令核對 512×512 WebP、透明通道旗標、80 KB 上限、位元組數及 SHA-256。另請在 40 像素檢查輪廓、背景與辨識度。
3. 正式採用時，將該筆從候選移到 `src/content/items.json` 或 `src/content/gear.json`，保留 ID。通知 Claude 同步商店貨單與圖示。裝備另需登記戰鬥試穿，並在角色不同姿勢檢查掛點。完成後重跑指令。

「待繪」「待上架」「待填 art」「待接」是進度提示。貨單引用非賣品或尚未轉正的 ID、撞名、資料或圖檔規格錯誤、登記到其他圖檔會以非零狀態結束。此指令只做本機核對，與提交前的內容測試分開執行。
