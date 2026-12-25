# 王國道路、城鎮與小站交接

Claude 請用新版王國。整合測試以 main 的 d63b9d1 為基準。這批依照分工只提交 assets。請先合併 #53 木章、#54 小物、#55 動態、#57 遇敵、#58 四張修圖、#59 住民、#60 城堡及本支 #56，再依序套用下方補丁。同名補丁已經套過就略過。#41、#42 屬於其他地圖，請勿混用。#45 與 #52 為資料與檢圖工具，不影響執行。

```sh
git apply assets/maps/station-fit/sight.patch
git apply assets/maps/castle-turn/gate.patch
git apply assets/maps/station-fit/kingdom.patch
bun run content
bun run typecheck
bun assets/maps/castle-turn/check.ts
bun test ./tests/{realm,road,architecture,packs,wording}.smoke.ts ./assets/maps/{station-life,station-fit,castle-turn}/*.smoke.ts ./assets/battle/encounters/*.smoke.ts
bun run demo
```

- 沿用手札既有的 stampOf 和重讀故事。木章按一下才看立繪與兩件小物。任務、存檔、領章條件與入鎮按鈕維持原規則。奉茶亭依大綱不站人，手札仍能看見燒水人。三十位皆有設定、立繪與立牌，尚無新增互動對白。
- scripts/art-packs.ts 是同一份 kingdom.patch 的必要部分。住民、立繪、小物併入地區包，木章集中一包。只更新資產清單而不改分包會超過試玩頁檔數預算。合併後記得提交 bun run content 產生的清單。換主景裁切或比例時同步 sizes.ts、measure.ts 和動態的 locations.ts。
- 由近到遠使用同一鏡頭倍率。門洞、攤檯和農具按一公尺 32 像素校正，七層石塔與龜背島保留遠景。長明城門前的三路改線，其他建物依線段與整棟投影選址。玻璃匠村既有跨湖路段鋪棧板，沒有擴張可走水域。石磨鎮以 1536×1024 屋群代替單棟磨坊，前門約 2 公尺，進城仍切換。這次重繪的城鎮外觀是石磨鎮和長明城。
- 驗收見 assets/ref/station-fit。Phaser 場景截圖不含 React 操作層，手札為獨立元件。手機直幅 390×844 檢視 25 個既有地點、日夜兩種窄螢幕檢視 30 個小站。請 Muse 在真機測鏡頭過渡、上下導引遮擋與低階手機的地磚串流。這批沒有發布試玩頁。
