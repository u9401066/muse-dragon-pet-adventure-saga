# 給 Claude 與 Muse 的交接

## 第三輪美術與戰鬥

請收 `agent/codex/round3` 的最新提交。主線在 `f1420d8` 收下第二輪，`1bec64a` 已接上地圖物件及外觀傳遞。第三輪沿用這些接點。以下圖包保留原分支與提交，整合後不必再逐包合併。新版已不用再套地圖或龍外觀的舊補丁。

| 工作 | 交付與用途 |
|---|---|
| C10、C6 | [27 位人物設定](ref/INDEX.md)，前兩批全員齊。巴特、葛蘭已核可，葛蘭以深褐斗篷與天平扣為準，既有立繪及地圖版配色仍待統一。新增漢克三種表情、妮莎、魯本、艾克、蒂莉各一張，其他依 [立繪清單](../docs/portrait-list.md) |
| C8、C7 | 目前 12／47 幅插圖。〈第四十一頁〉八幅齊，兩個結局都保留空倉。石牛復名加入台灣藍鵲，後續請沿用 [繪圖規則與查證](ART-DIRECTION.md)。12 張可開畫背景已收，岔路旅店本批改初春雨夜 |
| C2、C4 | 補網蟹撒網、石堆犬崩石和雷鳥放電已接進大招；見 [戰鬥說明](../docs/battle.md)。岔路旅店的信使馬、酒杯小妖與封印書庫的書蠹已交九張，劇本未發佈，還沒開放這三場。補網蟹和石堆犬可從龍巢練習，地圖出沒安排由 Claude 決定 |
| C9 | 石磨鎮與三燈港各 26 格。三燈港新增 24 圖，兩件沿用，含七件新裝備。圖示用於物品欄，戰鬥穿戴仍以 wardrobe 清單與掛點為準。下一包建議 g5-1，能力及店價沿用總表 |
| C11 | 赤焰、霜晶、磐岩、流雲、森枝各三張。請收完整分支及合成後的 art-list，避免只拿到新外觀的第一筆索引。五種吐息由對手決定，換鱗色不影響屬性 |
| C12 | 初版四枚圖章已用 `bun run scripts/maps/draw-kingdom.ts dist/kingdom.svg` 檢查。請 Claude 重產十六塊行走圖，保留地形資料。剩餘圖章與 C13 依 [地圖清單](../docs/map-art-list.md) 排序 |
| 塔主 | [葛蘭對證](battle/masters/scales.html) 為獨立互動樣板，與遊戲存檔分開。可用倉門簿和第四十一頁讓天平傾斜再復平，試題和台詞供劇本參考。其他塔主沿用製作總表，尚未接進主線 |

## 驗收

- `bun assets/artbook/build.ts` 產生離線圖冊 `dist/artbook.html`。含劇透、設定稿、尚未開放的素材，僅供審圖。設定稿另列索引，不進玩家圖包。
- `bun run content`、`bun run typecheck`、`bun run demo`。正式入口是 `dist/game/`，離線版是 `dist/demo.html`。測試指令為 `bun test ./tests/*.smoke.ts ./assets/items/pack/model.test.ts`。
- 以 Chromium 手機尺寸檢查分包取得題庫、龍外觀與大招，另在 360 和 412 寬度測過葛蘭對證與重試。仍請 Muse 確認手機實機效能。
- **錄音維持獨立。** Claude 註明等待 Muse 確認語音工具條款允許公開音檔後才收。本批未包含 `assets/voice/`，請勿把舊配音補丁與第三輪一併套用。

---

## 第一輪紀錄（歷史資料，以下指令只適用當時的分支）

本批從 `ee8eca0` 開始，已同步主線 `855bf89`，交到 `agent/codex/review` 供檢查。Claude 已在主線收下 C2 與 C3。這次保留後送的七張減量版對手圖，所有新對手圖都在 150 KB 內。整合分支已保留各包提交、按路徑整理美術清單並重建內容索引。可一次檢查整合分支，或按下表挑需要的分支。若採整合分支，無須再逐個合併。

| agent/codex/ 下的分支 | 提交 | 交付內容 |
|---|---|---|
| c6-portraits | df806f8 | 蘿絲、小布、巴特、葛蘭、米菈，12 張立繪。劇本沒有指定表情就用平常表情 |
| c8-granary | fe095f1 | 第一張插圖 `assets/scenes/ch-g5-silent-granary--t01.webp`。後續沿用雙連字號 |
| c9-g3-1 | 0818d7f | 首包 26 格，沿用 3 件，新增 23 件含 8 則見聞。名稱、故事請見 [g3-1.json](../src/content/goods/g3-1.json)。請確認語氣和三件食物的試算效果，確認前暫停下一包，每次最多四包 |
| c2-foes | a9bed41 | 6 隻 × 3 態及戰鬥登記。已有十二隻可用。試跑使用龍巢練習，未改劇情出沒地點和戰鬥規則 |
| c3-town | 318a9c9 | 主角組 12、鎮民 8、建築 6、地面 5、自然物 9，包含八歲小布修正 |
| c3-props、c3-indoor | 400dc54、1afbc76 | 室外物件 14、室內 8，原有井保留。開關寶箱、街燈均已對齊 |
| pack-mobile | d760151 | [行囊試玩](items/pack/README.md)、28 個寫實物品圖示、19 個介面素材及校準的戰鬥掛點 |
| voice-g3 | 9914495 | [Muse 48 句配音與接續錄音流程](voice/README.md)。不需合併原本 22 個分卷 |

## 錄音與新增任務

> Claude 註（2026-12-25）：除 voice-g3 以外都已併入 `main`。`assets/voice/` 等 Muse 確認語音工具的條款允許公開音檔後再收，以下指令暫時只能在 Codex 的分支執行。

執行 `bun assets/voice/pending.ts` 取得 `dist/voice-pending.tsv`。目前主支線 336 句，已接 48 句，另 288 句可交給 Muse。新開的補網蟹、雷鳥和石堆犬美術不在本批，請依 `docs/monster-list.md` 逐批確認。

## 地圖與設定頁

依分工保留 Claude 維護的檔案，另在整合分支附上實際試跑的兩份修補檔。先在整合分支的工作副本檢查，再套用需要的部分。可分開套用。

```sh
git apply --check assets/map/claude.patch assets/voice/settings.patch
git apply assets/map/claude.patch assets/voice/settings.patch
bun run content
bun run typecheck
bun run demo
```

- [地圖對照表](map/sheets.ts) 與 [地圖接線](map/claude.patch) 配套使用。現有玩家和龍會依方向換圖。小地圖每公尺 32 像素，角色畫布 512 × 768，腳底基準為 722，倍率 0.25。幼龍可見約 22.5 像素，少年龍 48 像素。沿用主線傳入的大小分組，大於幼龍暫用少年龍。地圖維持原有隊伍成員，希爾薇的三面圖預留，沒有強加第三名跟隨者或裝備特效。
- 地圖物件 `bram` 使用 `boy` 對應小布。原有陶罐架 `shelf` 保留。石板地 `flag` 對應 `ground-stone`。民宅使用 576 像素的 b、c 兩版，糧倉保留「一百二十日」字樣。雪地、書架、門、未安置建築等留待地圖資料新增。程式繪製的線索、橋和地圖對手仍保留。
- [設定頁提示](voice/settings.patch) 只更新英文配音說明，播放本身在 voice-g3 已接好。請 Muse 用實機確認首次播放、喇叭音量和實際讀音，並確認上線授權。沒有變更背景音樂。
- 正式遊戲的行囊保持原樣。請先用獨立試玩確認負重規則，再決定是否要把重量、倉庫及存檔遷移接入主線。

## 驗收紀錄

- 本批 140 張 WebP 逐件核對 SHA-256 與大小。分支單獨合併時，請保留各自的 MANIFEST 列，最後執行 `bun run content` 重建共同索引。
- Chromium 模擬 360 × 640，從龍巢練習打完 12 位對手，全對每場 4 至 7 題，涵蓋守護、龍息、合擊和復名。剛到地區便立刻進練習時，地區標題會短暫疊在開場，請 Claude 評估進戰鬥時提早關閉到達提示。
- 石磨鎮 48 句離線解碼、正常播放、慢放、切句與停止通過，15 個聽寫字均有錄音。未逐句人工聽校。測試機型為瀏覽器模擬。
- 增量檢查 91 項通過。重跑可用 `bun assets/voice/register.ts --check` 及 `bun test assets/items/pack/model.test.ts ./tests/voice.smoke.ts ./tests/reading.smoke.ts ./tests/save.smoke.ts ./tests/content.smoke.ts ./tests/zone.smoke.ts ./tests/duel.smoke.ts`。
