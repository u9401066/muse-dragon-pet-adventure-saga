# 地圖比例與接地

Claude 合入分支後，在專案根目錄依序執行。若長明城的 `everlight.patch` 已經套用，略過第一行。

```sh
git apply assets/map/everlight.patch
git apply --check assets/map/scale.patch
git apply assets/map/scale.patch
bun assets/map/measure.ts
bun run typecheck
bun test ./tests/zone.smoke.ts
bun run demo
```

地圖一格 48 像素，相當於 1.5 公尺。建築原本採用每公尺 32 像素，鎮民及玩家卻是 40.96、幼龍 53.76、少年龍 46.08、失名者 38。本次統一為每公尺 32 像素。王國全圖使用同一組旅伴比例，再乘原本的 62/64 縮放。

- 玩家是約 1.35 公尺的孩子。希爾薇是另一名角色，身高 1.60 公尺。幼龍和少年龍各為 0.70、1.50 公尺。少年龍初始與玩家相距 36 像素，幼龍相距 24 像素，避免遮住玩家。路線、碰撞、事件範圍與存檔座標不變。
- 人物腳底位於畫布高度 94%，鎮民使用同一張柔邊投影，走路時跟著腳底移動。箱子蓋上時高約 0.77 公尺，開蓋沿用相同倍率。
- 舊版八位鎮民按實際去透明邊高度校準。新圖已依每公尺 128 像素製作時，請同步移除該角色在 `scale.ts` 的舊圖校正值。量測指令使用 ImageMagick 7，容許半個地圖像素的誤差。本次 67 張均核對腳底，62 張核對身高。其餘五名學徒庭人物沒有列入身高表，保留原比例。
- 手機驗收用 `dev-saves/newbie.json` 和 `dev-saves/midgame.json` 各自的測試副本，將玩家位置設為石磨鎮 [236, 598] 並標記已開啟 `millstone/chest-mill`。390 × 780 下比對同一座石屋、玩家、小布、兩個階段的龍和開蓋木箱。再從入口使用帶路至湯瑪，並確認長明城序章走進學徒庭、走出後找到希爾薇。
