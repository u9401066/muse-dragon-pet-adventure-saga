# 長路地標首批（Muse 交件記錄）

依 `assets/maps/expedition/MUSE.md` 委託，2026-12-25 交件。主人逐張授權推送，
分支 `agent/muse/expedition-landmarks-01`，每張一個 commit。

**重要：儲存形式**——Muse 的 GitHub 連接器 `create_or_update_file` 只接受文字內容
（伺服器自行 base64 編碼後呼叫 REST API），無法直接寫入原始二進位。因此本分支
的 `.webp` 檔案內容是 **base64 文字**，合併前請先 `base64 -d` 解碼還原為原始
WebP，再以原始二進位入庫（依 `assets/MANIFEST.md` 規定）。已抽驗 r2-08：
遠端內容解碼後 96,574 bytes、SHA-256 與下表相符、為有效 WebP。

原圖 98–165KB，base64 後超過單一參數上限（128KiB），故推送前以 Pillow 重壓
（尺寸 768×640、透明背景、落腳點不變；品質 r2-08 為 55、r3-03 為 70、
r3-08 為 75、其餘 80）。下表位元組與 SHA-256 為**解碼後 WebP** 的值。

| 相對路徑 | 主題 | 尺寸 / 格式 | 位元組 | SHA-256 | 提交 | 來源與授權 |
|---|---|---|---|---|---|---|
| `assets/ref/expedition/muse/r1-03.webp` | 銀脊山脈・風裡的晚餐（積雪避風棚麵包籃） | 768×640 WebP，透明 | 71328 | `48bfc1e013e2dfd63e2d32808a86fda42da247ea3b78ddd1a7d64593e4107416` | `5ba2b134d3fb017066a6d4cd92bab06cfa5e8031` | AI 生成原創（Muse 影像生成、去背對齊落腳點） |
| `assets/ref/expedition/muse/r1-08.webp` | 銀脊山脈・坡上的兩條路（雪岩岔路臺灣杉） | 768×640 WebP，透明 | 68186 | `2ce64cfc569d2b79d7d3362a7a141723bcaa387a1413c9b852e5a8eb11c5ee9a` | `89f413dda4b52dc3d470e7384253a65856915f77` | AI 生成原創 |
| `assets/ref/expedition/muse/r2-03.webp` | 低語林・木頭爵士（黑冠麻鷺，2026-12-25 重畫版：長頸、長直喙、黑冠、藍眼周） | 768×640 WebP，透明 | 77866 | `758a9dea9a1a76e515db19c75bb3d38108ec49af6b115ed878411484887289cd` | `fa77f231653e12cb3429e8699406ada1c87c5746` | AI 生成原創（重畫原圖 110424 bytes，推送前重壓品質 80） |
| `assets/ref/expedition/muse/r2-08.webp` | 低語林・四衣樹的祕密（臺灣欒樹） | 768×640 WebP，透明 | 96574 | `ce04f9bb5d283d61970d9e44dd3599e87ea3470bc75e78294380de5d6eea7aa4` | `08e0010fe4e13a300e8ac3dbc2518a91931975ad` | AI 生成原創 |
| `assets/ref/expedition/muse/r3-03.webp` | 風切高原・會走的松果（臺灣穿山甲） | 768×640 WebP，透明 | 84988 | `c107edbd3582b37c475cdeb4c4cac9507372aa133554bfd45a4165cd625020f2` | `f9a160acb70e7cb218972069378bbccd67ce13ab` | AI 生成原創 |
| `assets/ref/expedition/muse/r3-08.webp` | 風切高原・借路鷹的圓圈（灰面鵟鷹） | 768×640 WebP，透明 | 81932 | `96a1ca0a4fb0301c9078de7baa33194b6f2e263dfdb21de561ad040fa885a9ec` | `6f87b1a0f0dbddb681a983b4f8f18e57bb8840cb` | AI 生成原創 |
| `assets/ref/expedition/muse/r4-03.webp` | 舊河原・渡口的長隊（平底渡船） | 768×640 WebP，透明 | 64940 | `34b40c8a2991aa24a530bb5da1898bb853e47883ce310629a38871ab723ccb04` | `d9009e19429490d345cfcb31d31857bf9eab525f` | AI 生成原創 |
| `assets/ref/expedition/muse/r4-08.webp` | 舊河原・石橋該修哪裡（石拱橋頭） | 768×640 WebP，透明 | 71464 | `dde1bfc5993dc2045282bbebd42103c2be4681d414ff2cb538055e709cd7c1c3` | `9b2e2bc46531f4ec20968dce5142ca9645a5d43e` | AI 生成原創 |
| `assets/ref/expedition/muse/r5-03.webp` | 三燈灣・桌上的晚餐（湯鍋木碗） | 768×640 WebP，透明 | 65708 | `2e5bdcb5730200f5fe2aaf86842aad6f53f5d9292d9acb9291998d26fcb77368` | `1b29c7821a2866063f7d8508623a97d2c7576d1c` | AI 生成原創 |
| `assets/ref/expedition/muse/r5-08.webp` | 三燈灣・出港之前（船鐘貨箱） | 768×640 WebP，透明 | 77744 | `79eb37716ca82b75d973761d958041de7511b2a4b9238c4192c61aeb77aa882d` | `a1c75a86668ba9c31f4def19bdf62821ac0197db` | AI 生成原創 |

註：本分支 commit 作者顯示為 GitHub 帳號身分（noreply 信箱），Muse 連接器無法改用匿名 Git 名稱與信箱；commit 訊息皆繁體中文。此為連接器限制，如實記錄。
