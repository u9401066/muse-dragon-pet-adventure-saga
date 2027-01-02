# 手機圖包與長路資源

## 開場預抓與進城讀圖（2026-12-29）

網站版用附帶版本指紋的圖片網址。開場的 `World.fetchTown` 先抓四張，抓完一張再補一張。先前只等下載完，進城時同一張再走一次 `steady`，即使瀏覽器已經快取，也要再讀串流、重建 Blob。現在同一個 `World` 的預抓、立牌、地面與屋影共用 `sheet.ts` 的 `TownFiles`，跳過已掛上的貼圖，還在抓的同一網址也只等一份。略過開場就停排新圖。進城取走、備料結束或取消換場都會釋放暫存，遲到的圖不回填。失敗仍可重試。

只暫存壓縮檔。瀏覽器回報記憶體超過 4 GiB 時上限 8 MiB，其餘含沒有回報的裝置用 4 MiB。額度滿了以小換大，減少重讀次數。上限不含下載中的檔案、瀏覽器快取、解碼後的像素或顯示卡貼圖。

### 實測

以 `262563b6` 的載入器為基準。長明城內容包加入後，隊伍與城鎮共 211 個鍵、207 個網址、7,580,218 B。每次從全新的瀏覽器環境開始，隊伍還沒載入。表中的「進城呼叫」是載入場景圖才發出的 `fetch` 次數。伺服器計數則含預抓和進城兩段，只算圖片。

| 情境 | 進城呼叫 fetch（改前 → 改後） | 伺服器收到的請求（改前 → 改後） |
|---|---|---|
| 預抓完，HTTP 快取可用，8 MiB | 207 → 0 | 207 → 207 |
| 預抓完，HTTP 快取可用，4 MiB | 207 → 23 | 207 → 207 |
| 預抓完，伺服器指定 no-store，8 MiB | 207 → 0 | 414 → 207 |
| 沒有預抓，8 MiB | 207 → 207 | 207 → 207 |

本機 Chromium 156、390×844 視窗、同機 HTTP，覆寫 `deviceMemory` 選額度。以 Bun 分別打包兩版的 `sheet.ts`，預抓並行 4 張，進城將去重後的網址交給 `loadSheet` 或 `loadDrawn`，並行 24 張。用一般圖片路徑逐張等 `img.decode()`，兩版都解開 207 張，共 46,414,318 像素。若同時以 RGBA 展開，約 177 MiB，因此不把解碼後整套圖片留在預抓暫存。沒有測 WebGL 上傳、地面合成、整場換景或實機。瀏覽器快取可用時，省下的是應用程式的重讀，不應把 7.23 MiB 當成省下的網路流量。

在共用電腦上，8 MiB 且 HTTP 快取可用時，預抓完成後讀圖與解碼三次分別為 3,554、2,971、3,369 ms，接手 Blob 後為 2,578、2,180、1,157 ms。機器忙碌程度有差，時間只供參考。另測完全未預抓時，第一版連沒預抓的圖也排入暫存佇列，三次的中位數從 1,767 增至 2,313 ms。因此最後只讓已預抓或正在預抓的圖走這條路，沒預抓的圖沿用原本流程。最後重測兩組完全沒預抓的情況，前後為 4,081 → 5,635 ms、5,641 → 5,558 ms，兩邊都取 207 張，沒有證據顯示冷啟動變快。

### 重跑讀檔計數

在專案根目錄執行。以真圖代替網路回應，依清單順序讀取，不量秒數。0 MiB 模擬預抓完就丟棄。4 MiB 這次保留 184 張，剩 23 張、3,482,560 B 要再讀。並行時圖的到達順序可能改變保留名單。

```sh
bun run t ./assets/runtime/town-files.smoke.ts
bun - <<'TS'
import { packsOf } from './scripts/list-content.ts';
import { addPack, homeZone as z } from './src/ui/content.ts';
import { spritesOf } from './src/ui/sprites.ts';
import { SHEETS, partySheets, townSheets } from './src/ui/world/props.ts';
import { TownFiles } from './src/ui/world/sheet.ts';
addPack(packsOf().everlight);
const keys = [...partySheets(), ...townSheets(spritesOf(z), z.ground)];
const urls = [...new Set(keys.map(k => SHEETS[k].url))];
for (const mib of [0, 4, 8]) {
  let calls = 0, bytes = 0;
  const files = new TownFiles(mib * 1024 * 1024);
  globalThis.fetch = async url => {
    const file = Bun.file(url);
    calls++; bytes += file.size;
    return new Response(file);
  };
  for (const u of urls) await files.keep(u);
  const total = bytes;
  calls = bytes = 0;
  for (const u of urls) await files.take(u);
  console.log({ mib, keys: keys.length, files: urls.length, total, calls, bytes });
}
TS
```

### 其餘資源的載入時機

以下按 `scripts/art-packs.ts` 的 `artPacks()` 前綴分組，組內檔名去重，原檔位元組以 `Bun.file(path).size` 計。圖包限額則按 `assets/runtime/media.smoke.ts` 的 data URL 長度計。這些是全作清單，打開首頁不會一起下載。

| 類別 | 範圍 | 目前做法 |
|---|---|---|
| 地圖 | `map-*` 41 包、1,631 檔、40,831,754 B | 鎮內按網址共用下載與解圖佇列。大地圖保留前一區和本區，長路離開時釋放。戰鬥由 `BattleImages` 管當場大圖。 |
| 插圖、臉 | `scene-*` 3,139 張、503,455,974 B，`face-*` 618 張、69,792,548 B | `packs.ts` 合併同一份劇本請求。網站進區最多先抓一張主線圖、兩張普通立繪，`DialogueImages` 順著下一句先解一至兩張。省流量或弱網跳過預抓。 |
| 音效、語音 | `voice-*` 48 檔、1,861,056 B | 音效由 Web Audio 合成。英文有對應錄音才用 Audio，沒有對應錄音用裝置語音。分包版配音另有 4 MiB，現有一包 2,482,512 B。 |
| 字型 | 封面兩套、補字及空白共 411,216 B，整套芫荽與粉圓共 2,173,564 B | `typeface.ts` 先等封面小字型，再依連線狀態抓整套。同一套重用下載工作，失敗只重抓缺的。 |

### 首段三城的分包與回收

分包版仍交給 `MediaCache`，單檔版直接使用內嵌內容。原本 `map-common` 的 399 張圖合計 12,094,833 B，進一個鎮就可能把小裝置的 12 MiB 快取占去九成以上。現在建置時用 `spritesOf` 與 `townSheets` 算出前三站需要哪些圖，港邊山丘併入三燈港。兩站以上共用的圖留在 `map-common`（83 張，3,433,505 B），只在其中一站出現的放進該站的 `map-links-*`，其餘回到 `map-shared`。每張仍只放在一包。預抓與進城的佇列按圖包第一次出現的先後，把同一包的網址排在一起。地面仍先排，影子仍有獨立佇列。

| 各站首次讀隊伍與鎮景 | 原本需要的各包合計 | 重分後 | 減少 |
|---|---:|---:|---:|
| 長明城 | 23,079,055 B | 13,343,069 B | 42.2% |
| 石磨鎮 | 22,030,372 B | 10,622,536 B | 51.8% |
| 三燈港 | 20,467,564 B | 9,802,957 B | 52.1% |

32 區逐一計算，每區同名包只算一次。連同港口兩區及東橋遺址共六區下降，其餘持平，部分區域多開一至三包。全作圖與聲音共 6,614 檔，360 包增為 363 包。上表只計包內 data URL 長度，網路傳輸及解碼另計。網站版仍逐張取圖。

另將建置清單中的 WebP 依檔名轉成各包的 JSON，讓本機 `fetch` 回傳這些內容，交由正式 `MediaCache.urlOf` 讀取。從空快取開始，依長明城、石磨鎮、三燈港、石磨鎮、長明城的順序，每站重播隊伍和鎮景的完整網址清單，先排除同站重複的網址。下表是累計開包次數，包含回收後重讀。這項壓力測試沒有加入引擎的貼圖留存、分開的地面與影子佇列或實際網路延遲。

| 快取 | 同時讀 4 張，改前 → 改後 | 同時讀 24 張，改前 → 改後 |
|---|---:|---:|
| 12 MiB | 176 → 27 | 76 → 26 |
| 24 MiB | 18 → 16 | 17 → 16 |

合併後用下方 `?assetStats` 在手機進城、出城、回城，比較 `downloads`、`image.evicted` 與 `missing`。新增地景後，若手機反覆讀回同一包，先檢查該圖實際在哪幾站使用。

## 交給 Claude

**主線 769e757 已收下下列兩份補丁。** 後續只需在整合分支執行 `git apply --check assets/runtime/travel.patch` 和 `git apply assets/runtime/travel.patch`。這份差異補上同行掛件、成長外觀、小螢幕鏡頭、旅程估時、結局共用和手札插圖。

下列指令僅供未接線的舊版本查閱。

```sh
git apply --check assets/runtime/wiring.patch
git apply assets/runtime/wiring.patch
# terrain.ts 已匯出 releaseTerrain 時再執行下面兩行
git apply --check assets/runtime/release.patch
git apply assets/runtime/release.patch
```

- `src/ui/bundle.ts` 沿用 `urlNow`、`urlOf`，保留一般網址、內嵌單檔與即時配音。沒有改存檔、遊戲規則或伺服器。
- `src/ui/road/art.ts` 必須取得地面、主要建築、路標、故事地標和隊伍。失敗照原畫面重試。花草等裝飾在讀圖失敗或超過 5 秒時留白，下次進入再試，不會在玩家面前突然換圖。`paint.ts` 跳過未解碼的裝飾。
- `LongRoad.tsx` 在走進岔路時預取尚未讀完的故事中排在前面的插圖一包。未走進去、網路忙碌、省流量、背景分頁、離線、慢速連線均不預取。這只是提早下載，沒有額外獎勵或存檔動作。
- `App.tsx` 離開長路後清空已解碼圖集參照。第二份補丁另清除對應地形區塊，其他區域不受影響。

## 測試與量測

```sh
bun run typecheck
bun test ./assets/runtime/*.smoke.ts ./assets/map/gestures/gestures.smoke.ts ./tests/packs.smoke.ts ./tests/road.smoke.ts ./tests/voice.smoke.ts ./tests/architecture.smoke.ts
bun assets/map/measure.ts
bun run demo
```

腳底校準需 ImageMagick 7。已有隊伍旅行裝時會一同檢查。沒有身高設定的角色按正面身高比較側、背面。特殊動作只要求有圖、畫布尺寸和腳底正確。

在正式分包版的網址加 `?assetStats`，在瀏覽器開發工具讀取 `window.museAssetStats()`。未加參數時沒有這個入口。資料僅供本機讀取。

- `fps` 沿用既有畫面回報。實機請在同一支手機依序走五境、進城、聽配音、再返回，確認計數變化及手感。
- `image`、`voice` 分別保留最近用過的包，命中就移到最後。圖包上限 24 MiB，瀏覽器回報裝置記憶體不超過 4 GiB 時用 12 MiB。語音獨立 4 MiB。超額回收最久未用的整包，`evicted` 累計回收次數。已交給畫面和播放器的網址仍可使用。
- `bytes` 是保留的 ASCII data URL 長度，`limit` 只限制此項。暫時下載、瀏覽器自身快取、JS 物件及解碼後的 GPU 記憶體另計。已回收的包在分包版仍需要網路或瀏覽器快取才能重讀，完全離線請用單檔版。
- `lastRoad` 為上次成功上路時的區域、準備時間（毫秒）、未取得的裝飾及解碼後 RGBA 大小估計，並非當下的常駐記憶體。圖包讀取統計包括請求、併發共用、失敗、缺檔、預取與下載時間。
- 大地圖的 `kingdom.steps` 記錄步態圖集數、使用者數與預留的 RGBA 位元組。含下載中與排隊中的圖，同種共用。另有瀏覽器快取與顯示晶片的用量。

要查卡頓時，在分包版加 `?frameStats=1&assetStats=1`。呼叫 `window.museFrameTrail(true)` 取出紀錄後歸零，走完路再用 `window.museFrameTrail()` 讀取。只留在本機，未加 `frameStats` 時不記錄。

- `count` 是前景繪製間隔超過 50.5 毫秒的次數。`slow` 保留最近 40 次，列出完成時間、總間隔、更新、繪製與上一幀完成到這一幀開始的間隔。背景與蓋住地圖的時段不計。
- `spans` 保留最近 120 段工作，與長幀共用 `performance.now()`。可對照圖集請求到載入、非同步解碼、掛入、歸還、視野更新與地磚掛圖的起訖時間。各段可能重疊，掛入耗時只量到呼叫傳回，無法得知 GPU 何時完成。詳見[步態複驗](../../docs/landscape/motion.md)。
