# 0.8.2 美術複查與城鎮巡訪

以主線 0.8.1（e720370e）為對照，在 #230 分批檢查。這份紀錄保留當時數量，後續交件請重跑清冊。

## 原圖與動作

- Git 追蹤的 7,411 張包括 7,084 張遊戲原圖、327 張開發參考圖。依內容和用途比對，沿用 6,186 筆沒變的通過紀錄。分組重看 842 張劇情相關圖片及 56 張其他圖片，改判通過 11 張。現有 6,197 張原圖通過，887 張有具體待辦（劇情 832、其餘 55）。未見、缺檔皆為零。另有 29 筆規格提示，可能和上述項目重疊。
- [優先順序](triage.csv) 含優先 501 張、待核對 157 張、等定稿 229 張。[首批 26 張](first.csv) 已含在清單中。先核對會影響解題的數量和形狀。改稿中的劇情按節點等定稿再畫。評語、原圖或用途改動，要同步核對兩份清單。
- 另有 152 張有年代、材質與奇幻風格專項依據。舊的原圖通過紀錄不自動取得這一項。移往開發參考區的兩張樑木不再列為遊戲原圖。
- 共用行走程式改動，重看 33 組三向步態，含玩家背包換邊校正。側、正、背一輪合計 630 格。同方向內無相同畫格，重播兩輪同格像素一致。腳點、轉身、循環觀察見 [動作紀錄](motion.jsonl)。範圍限行走圖，不含戰鬥合成和過場特效。

## 城鎮

[實景觀察](../town-depth090/walk082.csv) 每處一列，附初見與完成時的夜巡目標和四張截圖的 SHA-256。日間看入口，夜間用遊戲的帶路、碰撞和最近互動物件判定，走往一處較遠的可互動目標。沿用已喚名的橋，跳過未挖出的物件。東境哨站埋在土裡的球不列入當時能查看的物件。首次喚名另用 focus 檢查。

32 處戶外、79 間室內，初見與完成共 222 種配置。2,682 筆基本擺位未見不可達。夜間 222 次停步皆可與指定對象互動。共看 444 張手機比例畫面，屋前殘影、名牌被切等變更處另行重拍。12 處標有「留意」，包括爐光、地下採光、坑口和觀星室的擺設及回頭礁岩池。任務物件與世界痕跡另以程式查過 1,023 次情境，涵蓋 2,047 筆變化，沒有漏跑或站位異常。

截圖用 390 × 760 的 Chromium 和 Phaser Canvas，分批留存。只拍遊戲世界，未含完整操作介面。夜間與日間鏡頭所在位置不同。這輪不代簽 [多角度實景驗收](../scene-check071/README.md)。行走、地面、街屋和名牌程式變動會讓舊場景簽核失效。依本批掃描，仍有 266 筆場景或條件需按正式規格複核，包含已巡訪的地點。

## 重跑

在專案根目錄執行。重播及實景工具使用本機 Node、Playwright、Chromium，可用 CHROMIUM 指定執行檔。報表及截圖放在遊戲目錄之外。

```sh
out=$(mktemp -d)
bun assets/ref/scene-check071/scan.ts "$out"
bun assets/ref/art-review070/complete.ts "$out"
bun assets/ref/art-review070/period.ts "$out" e720370e
bun assets/ref/art-review070/triage.ts "$out"
bun assets/ref/art-review070/review.ts --out "$out/play" --motion-board
node assets/ref/art-review070/replay.cjs "$out/play"
mkdir -p "$out/events"
bun assets/ref/placing-kit/variants.ts "$out/events"
node assets/ref/placing-kit/town-run.cjs "$out/entry" all
node assets/ref/placing-kit/town-run.cjs "$out/night" night
node assets/ref/placing-kit/town-run.cjs "$out/focus" focus
```

單獨重拍可在 all 或 night 後加場景代號，例如 millstone/granary-hall 或 east-post/@。重拍請使用新目錄。畫面有時間和動態差異，雜湊只供核對當次留存的原始截圖。夜巡有未抵達、站位被擋或目標不符時會保留 guide.json 並回報失敗。
