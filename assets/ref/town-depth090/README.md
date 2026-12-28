# 城鎮實景複核與首批修補

以 44c43d89 為基準。三人分區看過 32 張戶外全景，含城區、塔、船和遺址。另跑 79 個室內空間的靜態可達性。沒有把單張原畫、地圖縮圖或「可以通行」當成整個街區通過美術驗收。這些指令只在開發電腦執行。

## 閱讀清冊

- review.jsonl 留下原始畫面問題與處方，16 區高優先、16 區中優先。zones.csv 每區兩列，比對本批連同街道補丁的結果。不要把任務前後的同一棟算成兩張新圖。
- 基礎建築任務前 171 件，後 173 件。另計 434 組背景街景，含牆段、相連屋排、畜棚等，其中 260 組以借圖合成。另 15 組田地。借圖數不能直接當缺圖數。
- 路面遮擋候選由 16 件降為 12 件。從出生點到各門及出口的最短路，前期 139 條中有風險的由 4 條降為 1 條，後期 141 條由 5 條降為 1 條。兩次都是南門市集出口穿過城門，門楣原本就在人前方。這些數量是淡出前的風險，並非受困次數。其餘一般街面候選仍見書塔、東境哨站、晚鐘號、長明城、灰渡、北倉鎮。
- 取可達格中心，以腳點向上 51 像素、左右各 8 像素，採 5 × 11 點。單件位在前景且透明度通道至少 128 的取樣達 28 點便記錄。街道含泥路、石板與橋板。遮罩採 Phaser 實際材質完整輪廓，保守涵蓋屋頂切片，不計動畫中透明度、人物移動偏心、數件疊加及操作面板。街景借圖以實際合成結果量測。用 present 的前後基本配置，不包含每種任務進度下的臨時物件。
- 這是基準記錄。後續重測要用同版工具，重跑兩個版本，不把這批結果回填為 scene-check071 全面簽核。

## 合併時

美術部分可獨立合併。長明城等十座塔院按原有 H 格烘入矮牆，門前不加碰撞。住家上下層共用圖檔，只有隊伍經過時上半部淡出。北倉依當地台詞標六百袋，石磨鎮不變。潮塔改用船塢，量麥粥的石斗改用既有量具。孤立土格及草島只在四面都能柔化時收角。

請 Claude 另套用 streets.patch，含九張地圖和換馬亭出現時的地籍。補長明城住家、把後街北移，書塔北路西繞，灰渡移開擋路樹，東境哨站、星塔與岔路旅店連接路面。無聲穀窖、雷痕崖與回頭礁各留一處不須追蹤任務也能選到線索的站位。門、出口及房間代號不變。未套用補丁時只會看到美術調整。

```sh
bun assets/ref/town-depth090/check.ts
git apply --check assets/ref/town-depth090/streets.patch
git apply assets/ref/town-depth090/streets.patch
bun assets/ref/town-depth090/check.ts --patched
bun assets/ref/scene-check071/scan.ts /tmp/town-inspection
bun test ./tests/zone.smoke.ts ./tests/streets.smoke.ts ./assets/map/paths049/paths.smoke.ts ./assets/map/ratio048/scenes.smoke.ts ./assets/map/old-city/city.smoke.ts
```

## 重做實景量測

需要本機 Bun、Node、Playwright 和 Chromium。從專案根目錄開 site.mjs，只監聽本機 4976。另一個終端機執行 run.cjs，若用系統瀏覽器可設 CHROMIUM 為執行檔路徑。設 SHOTS=1 會額外存手機進場畫面。切換版本時要重開伺服器。兩份輸出分開放。

```sh
bun assets/ref/town-depth090/site.mjs
SHOTS=1 node assets/ref/town-depth090/run.cjs /tmp/town-old
SHOTS=1 node assets/ref/town-depth090/run.cjs /tmp/town-new
node assets/ref/town-depth090/compare.cjs /tmp/town-old /tmp/town-new /tmp/zones.csv
```

接下來先為灰渡鈴樓與燈臺、羊皮紙坊晾架及地窖、東境哨站軍帳另畫。重畫前先定地面占格、門檻格、屋脊越界範圍及側面朝向。普通門洞以 61 世界像素為起點。屋後有人行道的房子，先在手機上試後街、側巷、入門與出門，再補最後的屋頂與窗光。
