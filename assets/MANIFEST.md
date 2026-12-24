# 美術資產清單（MANIFEST）

依 SPEC §2.8 登記每個可上線資產。`assets/ref/` 為風格參考圖，不在此列。
圖檔必須以**原始二進位**進 repo（不可存成 base64 文字）；搬進 space 後以
位元組數與 SHA-256 核對，兩者相符才算完整。

| 檔案 | 用途 | 尺寸 / 格式 | 位元組 | SHA-256 | 來源與授權 |
|---|---|---|---|---|---|
| `items/item-star-berry.webp` | 星莓果：幼龍食物，餵食按鈕與背包圖示 | 512×512 WebP，透明背景 | 72374 | `3949a6fed33cfc83aff9e8939d0442ce16d9082d1ce16c94d11d443f2949f56c` | 本專案以 SVG 自繪；原始檔 `items/src/item-star-berry.svg`（供修改，不載入遊戲） |
| `maps/kingdom.webp` | 洛恩王國全圖 | 1800×2520 WebP | 365528 | `c44d430779950ef2be4aec0c36151633e5a452dc9e376ed2a737c181db4ea7a0` | 本專案以程式繪製（`scripts/maps/draw-kingdom.ts`）；字型霞鶩文楷 TC（OFL） |
