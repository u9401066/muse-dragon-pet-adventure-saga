# 旅行木章

依 [王國小站表](../../../docs/stations.md) 的代號取用 `assets/maps/stations/<代號>-stamp.webp`。30 枚均為 256 × 256 透明無損 WebP，建議手札用淺色羊皮紙，最小檢視尺寸 48 × 48。以胡桃褐墨色 `#4c2c1d` 印製，木紋以透明度表示。圖片不含站名與地域真名，請用介面文字和替代文字標出站名。

每區用不同的印邊。王畿是八角，銀脊山脈十角，舊河原圓角方印，三燈灣珠點，低語林葉刻，風切高原箭羽。以主要輪廓分站，水筆仔用下垂的胎生苗，湯匙鳥澤用加寬的喙端，七層石塔保留七層窗，燈籠夜市用鐵框掛燈和攤篷。

[blocks.cjs](blocks.cjs) 是逐枚原創向量刻稿。若修改線條，在專案根目錄執行以下命令。第一行會覆寫 30 枚印章和清單對應列，第二行只做檢查。重製需 Node、Inkscape 與 ImageMagick（支援 WebP），驗證只需 Node 與 ImageMagick。遊戲端只讀 WebP。

```sh
node assets/ref/station-stamps/print.cjs
node assets/ref/station-stamps/verify.cjs
```

交給 Claude 的範圍為圖和製作檔。取得木章、章冊進度、集齊獎勵和儲存仍由引擎處理。
