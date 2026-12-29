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

用 `bun assets/ref/span080/paths/visitors.ts` 比對 [逐路落點](paths/visitors.csv)。若路線或生態已更新，確認差異後再加 `--write` 重製。讀取遊戲圖幅，沿用 preview.ts 的路網和 Ground.scatter 的實際落腳點。以 390 像素寬、鏡頭置中、等倍為準，保留離路心 176 像素以內的動物。用地圖格與折線求最近位置，登錄起點算起的里程與左右側。相交道路可看到同一隻動物，統計時共用一個地磚物件。

本批巡過 1,520 塊地磚。原本共 243 處，林緣與岸邊補上 9 處山羌及 6 處小白鷺，共 258 處、8 種野生動物，依道路分列為 269 筆。石磨鎮往七井礦場約 16.08 公里左側可找山羌。這是候選落點，日夜、天候、霧、鏡頭與遮蔽仍會影響玩家實際看見的動物。羊群、任務人物及遠景飛鳥不列入。

26 段在這個範圍沒有近路的野生動物。三燈港往蚵棚村口沿線約 43 公里，後續可先看潮池、礁岸與沙丘帶適合的物種。舊鹽路口往星塔、雲上牧場往雷痕崖均有大片高原草坡，可沿牧場核對羊群與飛鳥。保留裸坡和迎風面的空地。
