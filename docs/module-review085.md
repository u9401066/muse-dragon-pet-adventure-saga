# 0.8.5 全專案模組盤點與調整順序

道路製作與驗收已分開，接著建議量測封面預載與場景共用的程式，再處理商店和戰鬥的反向引用。三個入口的執行期循環為零。現有風險主要來自同一件事跨多層組裝，更動一層時另一層可能悄悄失效。

## 誰負責哪一層

原本的內容、規則、存檔、畫面和宿主已有分層。最值得補的界線在畫面內部。建議由各場景安排先後順序，路網、地表、角色等各自提供資料和繪製入口。畫面需要除錯時帶入觀察器，不在規則層引入測試工具。

```mermaid
flowchart TD
  host["宿主"] --> ui["畫面與場景"]
  ui --> save["存檔"]
  save --> engine["遊戲規則"]
  ui --> engine
  engine --> content["內容資料"]
  ui --> surface["路面與土地用途"]
  ui --> paint["路面、草甸、路肩、故事接頭"]
  surface --> engine
  paint --> surface
  qa["開發巡檢"] -->|"傳入 RoadProbe"| ui
  qa -->|"獨立核對路網、水面與互動圈"| engine
```

箭頭指向被使用的一方，只列主要方向。存檔型別的例外見下表。拿維克補石牆來看，存檔決定哪段路開放，規則決定角色能走到哪裡，場景提供田界及淨空查詢，繪圖程式共用同一路形。驗收同時看原地圖和實際上色結果。只要其中一層沒有畫、畫偏或伸進水面，都要能指出是哪個故事點。

## 重跑與解讀

在專案根目錄執行。第一行會輸出 JSON，後兩行沿用原本的摘要與查詢介面。

```sh
bun run modules --review
bun run modules
bun run modules src/ui/world/land.ts assets/map/road051/verge.ts
```

量測基準為 `96439699` 上的 0.8.5 工作樹，含 `land-use.ts`、`tread.ts`、`surface.ts` 和故事彎道。工作樹持續改動時請以重跑結果為準。這次以原版與新版 `graph()` 逐檔比對，1,482 檔的引用清單與順序相同。用 `road` 查道路層的逆向路徑，`coverToGround` 查封面通往地磚的靜態鏈，`upward` 查全專案的分層例外。只有指定 `--review` 時才另讀 TypeScript 語法樹。

| 入口 | 只追靜態 | 連動態一起追 |
| --- | ---: | ---: |
| 網站分包版 `src/ui/main-packs.ts` | 447 | 854 |
| 單檔版 `src/ui/main-single.ts` | 534 | 866 |
| Muse 伺服端 `src/host/server.ts` | 144 | 144 |

三個入口合併去重共 **872 檔**。畫面 349、美術夾 293、引擎 194、內容 22、存檔 10、宿主 4。美術夾分布在 94 個目錄，包含只登記圖鍵的 `sheet.ts`，不能直接和 [舊盤點](audit-structure.md) 的程式目錄數相減。

| 直接引用方向 | 執行期 | 僅型別 |
| --- | ---: | ---: |
| 畫面 → 引擎 | 492 | 59 |
| 畫面 → 美術夾 | 444 | 20 |
| 美術夾 → 畫面 | 48 | 43 |
| 美術夾 → 引擎 | 136 | 17 |
| 美術夾 → 存檔 | 3 | 10 |
| 引擎 → 美術夾或畫面 | 0 | 0 |
| 引擎 → 存檔 | 1 | 31 |
| 所有方向，含同層 | 3,018 | 745 |

- 執行期含 3,000 組靜態引用與 18 組動態引用。網站分包入口可透過動態引用再觸及 407 檔。動態入口包括 `world-door.ts`、`inside-door.tsx`、題目產生器、辭典、沙盤、天氣等，逐筆見 `dynamic`。沒有發現以變數組出路徑的遊戲 `import()`。
- 依 [架構分層](../ARCHITECTURE.md) 核對全 `src/`，越層例外都指向 `src/save/types.ts`。其中 `src/engine/gear.ts` 的 `wornGear` 會實際走訪 `SLOTS`。未來若要收窄例外，可把欄位順序與 `Slot` 一起移到內容層，由存檔端保留舊匯出，先比對舊檔配裝結果。其餘 31 組只用型別。
- 遊戲執行期沒有引用 `assets/ref/`，未發現循環或找不到的本地程式檔。目錄間雙向往來仍可能使單一功能難以隔離。用 `artUsesUI` 查每條回到畫面層的路徑。

## 依風險排序

### 1. 道路畫法和驗收一起改，避免測到過期的形狀

| 階段 | 正式流程 | 驗收應共用的資料 |
| --- | --- | --- |
| 能走的位置 | `engine/realm.ts` 的路網與 `verge`、`engine/creeks.ts` 的 `approaches`、`engine/bridges.ts` 和 `engine/kingdom-walk.ts` | 路心、橋、水面、互動點都以原地圖及開路狀態為準 |
| 勘地與預載 | `ui/world/KingdomScene.ts`、`survey.ts`、`district.ts` | 同一個 `Realm`、圖鍵、地標、季節與繪圖密度 |
| 地磚底色與土路 | `ui/world/land.ts` 的 `Ground.layers`，先用 `road051/land-use.ts` 供草甸與路肩查田界，再用 `road051/surface.ts` 的 `roadSurface` 供路面、草叢、砂礫共用可見路徑，彎道取自 `road051/bends.ts` | 取實際套用岸線與橋面裁切後的路徑及寬度，避開未開放段 |
| 路肩與故事點 | `road051/shoulder.ts`、`tread.ts`、`verge.ts` 繪出車轍和草石，`storyGround` 續接故事圖腳，橋涵收尾 | 主路、小徑與末段故事彎一起量，檢查彎心、淨空與水線 |
| 投影和前景 | `country.ts` 用 `landArt.layers` 分幀製磚，經 `relief.project` 投影。`Survey.sow` 另排樹石前景 | 投影前檢查路心，投影後比鄰磚接縫，前景另查遮擋 |

巡檢位在 `assets/ref/span080/inspect/`。`plan.ts` 枚舉沿路及城門地磚，`scan.ts` 用正式 `Survey`、`Ground.tile` 與投影，`stories.ts` 查故事路尾。正式路網與候選路網須分開記錄。只跑候選路網會漏掉正式的故事圖腳。

**這次已實作取樣介面。** 開發版傳入選用的 `RoadProbe`，在共用的鋪路和故事填色邊界取樣。正式遊戲不匯入巡檢。移除以字串搜尋程式碼的舊接法前後，948 塊地磚的巡檢 JSON 逐位元組相同，詳見[步驟與前後實景](../assets/ref/span080/inspect/README.md)。同步製磚的巡檢無法涵蓋分幀中途換景，仍須用手機進出城及折返，檢查圖塊遺失和回收。

### 2. 先量首屏，再調整預載入口

網站版靜態可達 `src/ui/world/` 內 47 檔。一路是 `App.tsx → usePlay.ts → cover.ts → world/country.ts → world/land.ts`。封面只需 `landArt.enter`，卻從管理地磚、樹叢和快取的 `country.ts` 取得。先用 `scripts/weight.ts` 與打包產物查哪些程式真的進首屏。若有負擔，把那一份 `LandImages` 實例移到靠近 `district.ts` 的載圖端，封面與場景共用。驗收冷開封面、續讀野外、回封面改讀另一冊，核對首屏體積、重複抓圖與首磚等待時間。

### 3. 先拆具體的反向依賴

- **商店與戰鬥**　`assets/items/economy/advice.ts` 同時引用 `src/ui/content.ts` 與 `src/ui/useBattle.ts`。讓呼叫方傳入裝備查詢和組隊函式，試算與實戰共用 `teamFor`，比對換裝前後、詛咒與關閉計時三種結果。
- **大地圖已調整**　場景透過 `tileUse` 提供田界、溝渠、地標和探索區的淨空查詢。`landUse` 把查詢交給草甸與路肩。七個道路模組的直接及間接引用都不會回到 UI。測試會刻意讓草甸透過田界繞回農作畫面，確認掃描器攔得下來。最早整合草坡時美術程式回頭引用畫面的路徑有 54 組，整理後剩 48 組。此處比較的是同一批開發過程，不能當成與 0.8.4 正式版的差值。
- **城鎮**　直接引用最多的四檔為 `ZoneScene.ts` 79、`land.ts` 58、`KingdomScene.ts` 50、`country.ts` 46。先選城鎮一種反覆建立的裝飾，把建立、更新、離場清理放在一起。反覆出入檢查物件和監聽器數量。戰鬥場景 27 組，暫緩拆分。

### 4. 共用型別與內容先維持單一來源

執行期被直接引用最多的是 `src/ui/content.ts` 99、`src/engine/realm.ts` 90、`src/engine/map.ts` 76。純型別則是 `src/content/schema.ts` 145 與 `src/save/types.ts` 135。若只要資料形狀，優先明寫 `import type`。日誌 `Journal.tsx` 和劇情 `StoryPanel.tsx` 分別引用 38、34 檔，先查是否已經有共用查詢，避免另算一次任務進度。

## 量測界線

- 沿用 `scripts/modules.ts` 的 `graph`、`reach`、`loops`，掃描 `src`、`assets`、`scripts`、`tests`、`daemon` 下的 TS、TSX、CSS。只追相對路徑且明寫上述副檔名的程式，排除宣告檔。外部套件、JSON、圖檔、字型、CJS 驗收驅動和建置時插入的程式不列入計數。
- 一組引用以來源與目標檔案去重。靜態含 CSS 匯入，動態依 Bun 的 `dynamic-import` 分類。語法樹補出只出現在型別宣告的檔案關係，混用值與型別時歸執行期。未明寫 `type` 的一般匯入可能在打包時消除。檔數無法直接推算下載量或幀率。
- 具名函式宣告中，函式本體至少 120 個字元且原文完全相同的重複組為零。此法不辨認箭頭函式、類別方法、改名改寫或流程重疊。上面的重複責任另依實際呼叫點查核。
