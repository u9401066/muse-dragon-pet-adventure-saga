# 七地景物與探索霧

請 Claude 從 `agent/codex/millstone-rebuild` 收件。基準為主線 `8acc91f`，已包含三燈港四個補件 `633475a`。主線已接上寒假首圖、人物與牧羊犬退休姿勢，不要重套舊的 offer、retire、遇敵補丁。

## 接進試玩版

目前分支已登記素材。依 AGENTS 分工，預載、畫面與地圖程式留在 [towns.patch](towns.patch) 給 Claude 審核。請在整合分支一次套用及提交下列六個檔案。若只收 WebP 和 details.ts，舊建築仍會顯示。

```sh
git apply --check assets/map/millstone/towns.patch
git apply assets/map/millstone/towns.patch
bun run content
bun run objects
bun run objects --check
bun run typecheck
bun test ./assets/battle/encounters/road.smoke.ts ./tests/{content,chart,objects,faces,zone,quest,packs,save,duel,wording}.smoke.ts
bun run demo
git add scripts/art-packs.ts src/ui/App.tsx src/ui/game.css src/ui/world/{KingdomScene,ZoneScene,walker}.ts
```

- [scenery.ts](scenery.ts) 的 44 張透明圖分為 17 張建築和 27 張環境物件。素材索引見 [art.tsv](art.tsv)。分區載圖與打包共用 sceneryKeys，17 張跨區共用、27 張各隨一區下載。地區缺少新圖時沿用原本的建築。
- [streets.ts](streets.ts) 建立地面時一次處理河床、碼頭、石滬、路肩、投影與室內入口，沿用原有門、橋、行走路徑與任務座標。[motion.ts](motion.ts) 控制復名後的磨輪、水光、海霧、山霧與雪地足跡。減少動態時停用這些效果。
- 三燈港入口上方加四列景深，保留出生格。短螢幕縮短或隱藏題辭。角色或幼龍被建築及樹遮住時，遮擋物會變淡。小地圖、帶路與道路遇敵仍用主線的設定。
- 王國沿用 walked，城鎮讀 explored，初次載入把整批足跡畫完後才更新貼圖。未探索區霧層不透明度從 0.62 降為 0.48，復名後與長明城保持清楚。室內不套探索霧，不改存檔結構。

## 複驗

1. 石磨鎮南口往橋走。右側林緣可見石虎，往西沿溪岸看黑冠麻鷺。由側門走進磨坊再出來，看門與人物是否重疊。
2. 三燈港從北口進場，分別看 320×568、390×800 及 812×375，人物須在任務欄下方。西棧橋看石滬、東側水面看水獺。右上小地圖不能遮住主角。
3. 無聲穀窖沿雪道看番薯籃，雷痕崖西面看臺灣杉。穿過長明城、岔路旅店、封印書庫看建築門口與遮擋。七地合計 20 間室內沿用同一套地面處理，已抽測磨坊。
4. 重新讀取走過的地區，探索邊緣應與小地圖一致。回王國遇敵選「繞開」，確認回到原路且可繼續移動。

本次在獨立工作區以 Chromium 觸控視窗驗圖。實機由 Muse 確認。台灣特色的對照、缺件及下一批建議見 [taiwan.md](taiwan.md)。
