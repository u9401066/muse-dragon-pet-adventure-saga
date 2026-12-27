# 大地圖路旁見聞實景複核

從專案根目錄執行，依遊戲的 `roadPages` 列出每個互動位置和圖檔。已撤下的手札舊圖不列入。原畫另查 [art-review070](../art-review070/README.md)。

```sh
bun assets/ref/wayside-check073/scan.ts > /tmp/waysides.jsonl
rg turtle-lookout /tmp/waysides.jsonl
```

每處依 [#204](https://github.com/u9401066/muse-dragon-pet-adventure-saga/pull/204) 的實景格式在 `reviews/` 留一份單行 JSONL。從清冊取 `id`、`signature`，截圖用檔案 SHA-256 加副檔名命名。複核者只填有證據的項目。缺項維持 `review`，五項確認後才可簽 `pass`。重複、未知位置或截圖缺損會中止掃描。位置、原畫或共用繪製程式變動後要重新看圖。

## 三燈灣・烏龜島望臺

| 修前 a00559a2 | 修後 agent/codex/shore073 |
| --- | --- |
| ![石座下方有一團分離的黑影](reviews/d993bb74b3e94fb2f1ccfd4c0cce4d1e9bed3e39192835462634d6638bb3e9a6.jpg) | ![陰影收回石座下緣](reviews/aa6454a139c1ea830a451ea0e3c15fba5ca3dcaa0e410ad1ed8d62fa9c5dff54.jpg) |

Chromium 模擬 390 × 780，遊戲大地圖引擎、五年級、倍率 1、未疊介面。在 (574.7, 1109.6) 向北看 (574.7, 1108) 的石座。原圖 768 × 640，顯示尺寸維持 97.92 × 81.6 世界像素。錨點由 0.94 改為 536/640，陰影依石座可見寬度縮短。兩張截圖僅供核對接地與陰影。尋路、繞行遮擋與手機實機介面仍待複核。

## 同批修後截圖

沿用相同條件，從各自的互動點查看。

| 地區 | 實景 | 核對位置 |
| --- | --- | --- |
| 銀脊山脈 | [搓凍泉](reviews/c402bee6a9f65fc5ee37e1dd80409202fa1ec7f210b7865b8e6378a9ce196ad0.jpg) | 藤架、泉邊石塊與碗底 |
| 銀脊山脈 | [雪線石柱](reviews/41e902063791aebdaa4c51883a7ed00b0e90e46a683019676d1bbdb549c9b662.jpg) | 石柱下的覆雪石堆 |
| 風切高原 | [接雨的木桶](reviews/f7c3fdb8d16ab984f1323f77613d60e5d8207d73fbf285078724ce8d756e24f2.jpg) | 白花旁的兩只桶底 |
| 舊河原 | [河口圖亭](reviews/720154bdfabc0a2e2ea52475eca765d1ca7fe8bb443c070297f1717312001c1e.jpg) | 木腳與橫板下的草地 |
