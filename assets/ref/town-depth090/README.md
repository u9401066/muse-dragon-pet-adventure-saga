# 32 區街景修補與 79 間室內實景複核

以 44c43d89 為基準。三人分區看過 32 張戶外全景，含城區、塔、船和遺址。另逐間檢視 79 個室內空間，並測量基本配置的可達性。沒有把單張原畫、地圖縮圖或「可以通行」當成整個街區通過美術驗收。這些指令只在開發電腦執行。

## 閱讀清冊

- review.jsonl 留下原始畫面問題與處方，16 區高優先、16 區中優先。zones.csv 每區兩列，比對本批連同街道補丁的結果。不要把任務前後的同一棟算成兩張新圖。
- 基礎建築任務前 171 件，後 173 件。另計 434 組背景街景，含牆段、相連屋排、畜棚等，其中 260 組以借圖合成。另 15 組田地。借圖數不能直接當缺圖數。
- 路面遮擋候選由 16 件降為 9 件。從出生點到各門及出口的最短路，前期 139 條中有風險的由 4 條降為 1 條，後期 141 條由 5 條降為 1 條。兩次都是南門市集出口穿過城門，門楣原本就在人前方。這些數量是淡出前的風險，並非受困次數。其餘一般街面候選分布在書塔、東境哨站、晚鐘號及長明城。任務後把角色放到這 9 件物件可能遮人的 12 個格心，逐一確認站位沒有被移走，前景透明度都降到 38%。實際帶路穿過市集拱門後透明度回到 100%。
- 取可達格中心，以腳點向上 51 像素、左右各 8 像素，採 5 × 11 點。單件位在前景且透明度通道至少 128 的取樣達 28 點便記錄。街道含泥路、石板與橋板。遮罩採 Phaser 實際材質完整輪廓，保守涵蓋屋頂切片，不計動畫中透明度、人物移動偏心、數件疊加及操作面板。街景借圖以實際合成結果量測。用 present 的前後基本配置，不包含每種任務進度下的臨時物件。
- 這是基準記錄。後續重測要用同版工具，重跑兩個版本，不把這批結果回填為 scene-check071 全面簽核。

## 合併時

**2026-12-28 已併進 0.8.0**：streets.patch 套過了，不要再套一次。撒雪、積雪的地面和換地圖的規則一起留著；塔院矮牆、水槽和木廊畫在雪堆上面，雪地裡的石板邊改用淡藍的影子，水岸的草也撒雪。tests/trace.smoke.ts 的缺圖例外已經拿掉。合併後三處和任務檢查對不上，已經挪開：岔路旅店樹叢後的木箱改到 (3,1)，讓出菜圃；回頭礁的船錨改到 (23,31)，讓出礁石上的直路；〈唱著歌找里程石〉岔開的靴印改繞換馬亭外牆，到 (18,17)。下面是交件時寫的說明。

美術部分可獨立合併。長明城等十三座塔院按原有 H 格烘入矮牆，門前不加碰撞。住家上下層共用圖檔，只有隊伍經過時上半部淡出。北倉依當地台詞標六百袋，石磨鎮不變。潮塔改用船塢，量麥粥的石斗改用既有量具。孤立土格及草島只在四面都能柔化時收角。

請 Claude 套用本版完整 streets.patch 一次。若已試過舊版，先移除舊補丁，避免重複套用。共 20 個檔，含 16 張地圖、七井街景與產生街景時要預留的岩壁、換馬亭占格、哨塔外梯、南門拱楣分片與潮塔點燈。補長明城住家、把後街北移，書塔北路西繞，灰渡移開擋路樹，東境哨站、星塔與岔路旅店連接路面。無聲穀窖、雷痕崖與回頭礁各留一處不須追蹤任務也能選到線索的站位。門、出口及房間代號不變。未套用補丁時會少一段石階，潮塔外觀無法跟著任務點亮，地圖與碰撞也不會更新。請把程式與圖一起整合再發布。

逐區修改見 results.cjs 和 zones.csv 最後一欄。兩批共 84 個 WebP，合計 3,992,144 位元組，含一座外梯拆出的兩段，依地圖預載。美術審查見 assets/ref/art-review070/records/town-depth090.jsonl 與街景第二批 streets090.jsonl。包含 79 個室內空間在內，111 個場景共 222 組前後狀態、2,682 筆配置未發現無法抵達的站位。實景採 Chromium 的 Phaser Canvas 模式，尚未在實體手機測試。

```sh
bun assets/ref/town-depth090/check.ts
git apply --check assets/ref/town-depth090/streets.patch
git apply assets/ref/town-depth090/streets.patch
bun assets/ref/town-depth090/check.ts --patched
bun assets/ref/scene-check071/scan.ts /tmp/town-inspection
bun test --timeout 60000 ./assets/map/millstone/quarters.smoke.ts ./tests/zone.smoke.ts ./tests/streets.smoke.ts ./assets/map/paths049/paths.smoke.ts ./assets/map/ratio048/scenes.smoke.ts ./assets/map/old-city/city.smoke.ts
```

## 重做實景量測

需要本機 Bun、Node、Playwright 和 Chromium。從專案根目錄開 site.mjs，只監聽本機 4976。另一個終端機執行 run.cjs，若用系統瀏覽器可設 CHROMIUM 為執行檔路徑。設 SHOTS=1 可存手機進場畫面，WIDE=1 則拉遠鏡頭看全景。切換版本時要重開伺服器。兩份輸出分開放。

```sh
bun assets/ref/town-depth090/site.mjs
SHOTS=1 node assets/ref/town-depth090/run.cjs /tmp/town-old
WIDE=1 node assets/ref/town-depth090/run.cjs /tmp/town-new
node assets/ref/town-depth090/cover.cjs /tmp/town-new
node assets/ref/town-depth090/rooms.cjs /tmp/town-rooms
node assets/ref/town-depth090/compare.cjs /tmp/town-old /tmp/town-new /tmp/zones.csv
```

## 第二批與室內

原先中優先的十六區也已逐區處理。石磨鎮側門的圖向磨坊移 34 像素，門格、巡路和水車不動。南門市集兩個穿門格共用原圖，以裁切分出拱楣與雙塔。站在拱楣下只有中央淡到 38%，左右仍為 100%。七井留出坑口後方的岩壁，保留 35 戶背景。編排街景時一起檢查地圖和產生器。

interiors.csv 依區域及房間代號記錄 79 張實景，含觀察、缺圖數和本次截圖的 SHA-256。截圖由 752 × 704 的 Chromium 視窗取得，燈火和人物會動，重拍不會有相同指紋。這一輪特別調整了長明塔圓桌、路塔靴子與路線、七井礦坑和星塔觀星石。當時另記「可再改善」的九間已在下一輪重拍，結果見下方。晚梨村康拉家的襪子依初見繪製，隔天改掛四雙仍待另外接任務狀態。

未窮舉全部支線結局和世界痕跡。跟主線版本核對時，請保留 0.7.6 找不到疊圖時略過的保護。塔前廣場「手套裡的花」另補 1 張 22,956 位元組的透明圖。沿用原來的任務觸發與互動格。after049 將掛在塔上的盔甲移到門上方的石窗，不再落地。

整合 0.7.6 時，請 Claude 把 tests/trace.smoke.ts 裡 tr-glove-flower 唯一缺圖的預期改成空陣列，移除該段舊註解，保留找不到圖就略過的保護。已在本機用 5e2021a7 的場景和測試，套用上述調整及完整街景補丁，實測喚出公用讀圖流程與進度判斷。重現方式為開啟前述 site.mjs 後執行下列指令。

```sh
node assets/ref/town-depth090/window.cjs /tmp/town-window
bun test ./assets/map/after049/revisit.smoke.ts ./tests/trace.smoke.ts
```

## 九間室內與石磨鎮冷爐複驗

以 `wip/v080` 的 `81e51022` 為底，重拍原來九間與石磨鎮空屋。十張初見實景都沒有缺圖，截圖檔名與 SHA-256 已更新到 interiors.csv。其餘六十九張保留原紀錄。這批新增 23 張 WebP，共 702,690 位元組，審查分冊逐張記錄用途、材質與畫面觀察。

依 `docs/style.md` 核對十三、十四世紀歐洲中古奇幻的工藝與比例。書桌採拱形木雕、皮裝冊與拴書鐵鍊，爐身採砌石和鍛鐵。臥鋪以靛藍粗織毯與手縫布梨區別，洗衣用箍木盆和炭火熨斗。船艙以木肋、釘縫、麻繩、錫杯與舷側透光表現深度，失事船的海平面保持水平。對白指定的紙船燈用小船與西式方燭匣，尚未點火。銅框圓窗和有護條的固定爐是本作船具的奇幻設計，不作年代考證。未套用雁歸驛的東方造型例外。

另取四張結局實景，缺圖均為零。城根借火後窗板打開，貝蒂跟傑可回家，碗架、床鋪及爐火歸位。第十一鈴剪掉、解開布條時用 `trace-chime-free`，放鬆布條時用 `trace-chime-two-rounds`，三者都保留原木架。未窮舉其他任務組合。室內測試另走遊戲進度與圖包流程，檢查家具、門、走道及互動格。

開啟上述 site.mjs 後可用區域代號，或用 `區域--房間` 單獨取景。要複驗特定結局時可以指定 ROOM_ENDINGS。

```sh
node assets/ref/town-depth090/rooms.cjs /tmp/rooms chime-watch--tower-top crossroads-inn--stable-hall east-post--laundry-room evening-bell--galley evening-bell--store everlight-oldwall--quiet-room sealed-library--library-hall tower-square--sleep-room turnback-reef--cabin millstone--empty-house
ROOM_ENDINGS='{"q4-borrowed-embers":"lid-name"}' node assets/ref/town-depth090/rooms.cjs /tmp/lid-name everlight-oldwall--quiet-room
for ending in ribbon-loosened ribbon-untied ribbon-cut; do
  ROOM_ENDINGS="{\"m3-eleventh-ring\":\"$ending\"}" node assets/ref/town-depth090/rooms.cjs "/tmp/$ending" chime-watch--tower-top
done
bun test ./assets/map/rooms069/rooms.smoke.ts ./assets/map/verge/room.smoke.ts
```
