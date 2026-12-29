# 梨坡關新路網的開發預覽

本批按 [交班的八段變更](https://github.com/u9401066/muse-dragon-pet-adventure-saga/pull/222#issuecomment-8171682767) 試鋪。正式的 routes、bridges、crossings 由 Claude 換檔。開發適配在 [plan082.ts](plan082.ts)，請勿匯入遊戲。正式換檔後要重跑下列各項，並重製 paths 的 walk、water、routes、ecology、alerts、visitors 六表。舊版 endpoints.patch 已撤回。

[十二處驗收圖](check082.jpg) · [180 處圖鍵與實景摘要](scenes082.csv) · [溪溝淨距](drain/README.md) · [動態巡檢、旅程與剖面](inspect/README.md)

驗收圖從左到右，第一排為繫鐘橋、石碑橋、石磨溪踏石、第二村溪踏石。第二排為 C06、C10、〈奧拉不敲鐘〉與〈地窖裡的龍〉。第三排為梨坡短溝、四號路第二橋、oyster、post-gate。最後兩張保留現址，供複算前後比對。小站與故事口依可見輪廓重測 80 處，距路緣最少 12.16 像素，距互動圈至少 16.86 像素。

## 整合與複算

- 56 個橋渡編號中先畫 55 處，另畫 45 處 C 編號、50 處故事口及 30 座小站。共溝的兩條路要分別放行，榕樹橋西側支路也要放行。建立世界地點時先傳入 art 腳點，再做水面與主景避讓。引擎的擋水、正式帶路、存檔和霧牆由 Claude 整合。
- 在根目錄執行 `bun assets/ref/span080/inspect/network.ts /tmp/network.json`。按各路開放及退霧階段雙向檢查，81 段共 767,304 步無偏離。44 趟含一段海路與一趟雪地隨車。梨坡關四趟須接 pass-spur。pear-village 要退霧兩次，village-ford、north-bank-east 三次。保留六年級的 38.85 公里捷徑及 C65 徒步繞行。試算十個舊路落腳區間和一例等比進度，尚待以正式存檔讀寫複驗。
- `bun assets/ref/span080/ford082.ts` 按 125、250 公尺格求集水線與道路交點。125 公尺格下蘆洲橋在 (900.250,1193.526)，路程 43.365 公里，離原址 922 公尺。另一解析度得 (901.500,1194.352)，差約 375 公尺，暫緩。oyster (483.580,1207.080) 路程 42.290 公里，離原址 205 公尺，宜一併複核近岸引道。post-gate (783.437,839.437) 路程 40.443 公里，離原址 187 公尺。先前 143 公尺量的是到溪的最短距離。
- 梨坡兩側各四格是人工排水，三點高程 166.1、166.6、160.7 公尺，由路頂向兩側排。石碑橋下是護城溝，339.3、338.3、330.9 公尺。四號路第二橋在斜坡上，513.3、492.7、473.8 公尺，集水約 31.1 平方公里。四村石橋下留乾石床。

---

# 前批記錄（0.8.1，表格、指令和統計留供比對）
# 道路、橋渡與生態巡檢

這份資料給整合與美術複查用。遊戲不載入本目錄。80 段開放陸路、灰渡及封路按定案圖在開發環境建圖，未改正式路網與存檔。美術有 54 處橋渡、75 道涵洞、50 處故事、30 座小站。33 張新增 WebP 搭配現有主圖、位置、朝向、材質與岸邊組件，地點數與檔案數分開計算。

[地磚與角色實景](proof.jpg) · [路肩及近岸細部](details.jpg) · [逐點圖鍵與截圖摘要](scenes.csv) · [地表量測](survey.csv) · [涵洞](drain/places.csv) · [路口](forks/places.csv)

## 接入

先依進度建立 Realm，再從 assets/map/crossings070/works.ts 引入並呼叫
`installSpans(realm, visibleRoadIds, visibleStoryAndStationIds, { cartWidth: 79, movingFerry: false })`，兩組代號皆為 Set。請在建立 Ground 和開始區域預載前呼叫。進度換圖時重建該 Realm 與地磚，切換窄版車道時同步傳入實際寬度。行船期間另畫船身，避免渡頭畫出兩艘船。封路只顯示遺跡，通行、喚名及上船仍由事件層處理。路旁物件用 art 的像素偏移，互動仍用 at 的格座標。

內部巡檢取用與遊戲共用的 assets/map/road051/mix.ts、transition.ts、flora.ts。高度、坡度、雨量、林界和水岸可同時影響一處。16 種棲地各自保留適性，可重疊、離開後再出現。6 種地表按比例混合，17 種樹木、矮草、岩石按適性與座標穩定選取。矮草沿用已載入的圖和原有位置。巡檢以相鄰適性與配色的變化量找異常，不代表單棵樹或每一張畫面都通過人工驗收。

## 複查

```sh
bun assets/ref/span080/paths/ecology.ts
bun assets/ref/span080/paths/walk.ts
git apply --check assets/ref/span080/paths/endpoints.patch
```

[生態與坡度核對方式](paths/ecology.md) · [尋路、水面與待處理項目](paths/README.md)。補丁只供整合者比較，未套在正式引擎。

在兩個終端分別執行以下指令。第二個終端需有 Playwright，CHROMIUM 可指定瀏覽器路徑。輸出為 390 × 620 的地磚、路線與實際人物圖，無介面和存檔，灰渡另有船身。可在輸出目錄後加地點代號只複查一處。無人版供檢視涵洞口。

```sh
PORT=5091 bun assets/ref/span080/site.ts
PORT=5091 node assets/ref/span080/shoot.cjs /tmp/route-inspection
```

## 離線圖冊

拍完全套之後可在專案根目錄重製。逐點資料約 200 MB，圖冊約 40 MB，都放在遊戲目錄外。產生時核對每條路的三組樣點數與里程、逐點欄位、圖冊地點與清冊。截圖與清冊的 SHA-256 不同時會標示待複查，請確認差異後再更新清冊。

```sh
bun assets/ref/span080/paths/ecology.ts --samples > /tmp/route-inspection/samples.csv
node assets/ref/span080/report.cjs /tmp/route-inspection/samples.csv /tmp/route-inspection /tmp/route-inspection/atlas080.html
```

用瀏覽器開啟輸出的 atlas080.html。點照片下方的「看附近生態」，可沿該段前後拖曳，對照路心與兩側。圖表顯示季初的地理適性，樹木和岩石以已登記的素材種類標示。判斷突變請以原始精度計算的 alerts.csv 為準。

### 沿途生物

用 `bun assets/ref/span080/paths/visitors.ts` 比對 [逐路落點](paths/visitors.csv)。若路線或生態已更新，確認差異後再加 `--write` 重製。讀取遊戲圖幅，沿用 preview.ts 的路網，依 Survey.sow 通過城門、路面和固定見聞牌避讓後的落腳點製表。以 390 像素寬、鏡頭置中、等倍為準，保留離路心 176 像素以內的動物。用地圖格與折線求最近位置，登錄起點算起的里程與左右側。相交道路可看到同一隻動物，統計時共用一個地磚物件。

本批巡過 1,520 塊地磚。前一版散景清冊 258 處，新增 5 處、再扣掉一處被畫面避讓排除的河烏，得到 262 處、8 種野生動物，依道路分列 273 筆。日夜、天候、霧、鏡頭與遮蔽仍會影響玩家實際看見的動物。羊群、任務人物及遠景飛鳥不列入。

試接的 80 段陸路中，有 59 段在路心 176 世界像素內有動物落點。原先缺少動物的 26 段都補了觀察位置，其中 5 段兩者都有。另 21 段保留潮池、草坡、碎石等空地，從棲地與痕跡認識動植物。舊路線只開放符合原路心和乾地的 3 處。詳見[地磚與手札巡檢](inspect/README.md)。
