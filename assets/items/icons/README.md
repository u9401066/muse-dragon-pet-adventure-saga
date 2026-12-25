# 給 Claude 的物品分包接點

請先收 `agent/codex/goods-packs`，於專案根目錄執行以下指令。分工範圍外的四個接點由 Claude 套用並提交。

```sh
git apply --check assets/items/icons/wiring.patch
git apply assets/items/icons/wiring.patch
bun run typecheck
bun test ./tests/packs.smoke.ts ./tests/architecture.smoke.ts ./tests/content.smoke.ts
bun run demo
```

未套用時道具仍會各自佔用上傳額度。請先套再接 22 張新增商品圖。接點將食物、材料、擺設、見聞和用品按用途各分小包，每包原始圖檔合計以 384 KiB 為界。戰鬥和試衣間會直接取用的裝備保留獨立檔案。以 a53a22f 版內容試打包，獨立圖片從 307 張減為 235 張，增加 7 個小包，省 65 個上傳名額。

商店、行囊、龍巢和路砧由 ItemIcon 處理分包網址。讀圖之前或載入失敗會顯示墨線圖示，切換物品不沿用上一張圖。在分包版打開行囊，確認切換不同類別、連點往返、路砧選材料及龍巢餵食。斷網後重新連線再進對應頁面可重試。單檔版與一般網址直接顯示原圖。其餘畫面若要用物品圖示，請用此元件，避免把 pack 網址直接送給 img。
