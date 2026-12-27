# 城鎮、旅途和手札的補圖機會

從專案根目錄用 Bun 執行本目錄的 extra.ts。預設重建同目錄的 extra.md 與 extra.tsv，可用 --out=目錄 改位置。交件分支尚未合併時可加 --wheel=水車工作樹根目錄 --props=物件工作樹根目錄，兩者只查資產，不假定已接進本機畫面。

|畫面或資料|盤點列數|結果|
|---|---:|---|
|地圖物件|1165|原景 822、借圖待查 168、人物待查 67、前後圖 108|
|地圖目標|118|指引 118|
|封路提示|12|文字 12|
|跨區回聲|73|共用小圖 73|
|城鎮變化|44|階段文字 44|
|城鎮痕跡|440|沿用 239、專圖 192、缺指定圖 9|
|大道痕跡|60|專圖 17、沿用 41、待接 2|
|小站|30|主景雙物木章 30|
|觀察牌|10|圖文 10|
|拾得物|104|道具圖 104|
|旅途對話|63|文字 46、待接 17|
|手札線索|314|文字 314|
|幕間摘要|191|文字 191|
|想一想|4|情境文字 4|
|拾得紙頁|56|文字 56|
|英語題源|1315|不建議配答案圖 1315|
|夥伴習慣|3|情境文字 3|
|心石試煉|5|門與心石 5|
|失名者圖鑑|38|恢復圖 38|

## 怎麼看這些數字

- 每列都能回到一筆遊戲內容。類別會重疊，不能累加成缺圖總數。明列專圖代號卻沒有對應成品的痕跡共 9 筆，指的是正在借圖，不是畫面空白。待接表示有資產可用，還需套用交件補丁、登記圖包或檢查選圖優先順序。待核不算缺圖。
- 27 區、74 間室內的原生物件共 1165 筆，其中 1109 筆有對話、236 筆另有 later。依 ZoneScene、props、details、towns 解析一般模式基本圖，比對開箱、對手恢復及本區主線完成後的固定選圖。另用 scripts/scene-objects.ts 的 rowsOf 核對原生物件，人物待查 67 筆、借圖待查 168 筆、其他待查 0 筆。此欄優先列出，頭像缺額或圖名匹配是規則提示，不等於每筆都需要新畫。例子是東境哨站軍旗 post-flag 目前使用燈柱。會動的姿勢、服裝、安心替身、任務注入、運行時遮擋與全排列不在此數。封路和目標是 UI 提示，不為每個指引製圖。
- 城鎮依 trace.art、artOf、settle 核對，包含掛在建築或桌上的物件。大道依 useTravel 的 bodyOf(markObject) 核對。共享同一張圖可有多列。跨區回聲按 39 條 routes 拆開不同結局，共用 12 枚小圖。Changes 手札只列變化，實景由地圖呈現。小站一站一列，列出主景、兩件物品、木章。拾得物依 finds 的三種來源逐件算，對照 ITEM，8 個 placed 批號不另計。
- 旅途以對話 id 計，另有 7 個條件版本不重複算。對照 Overheard、HeardBook 與 wheel055 的 pictures。手札線索 74 條，拆成 273 片與 41 個解答。幕間一幕一列，想一想 3 題按結局分頁。英語題源是各年級 heard 清單，不是旁白，不要用圖洩漏單字答案。夥伴與想一想原有頭像或龍身不算情境圖。
- Clues、Tasks、Ponder、Journal 的拾得紙頁目前不傳情境圖。最後欄的原章圖檔只供回查，同章插圖不代表該線索已有配圖，不應自動展示。書庫 Reading 已有 art 入口。未盤劇本節點、任務物件與長路故事正文，另由專表處理。

## 明列的待補專圖

- crossroads-inn/tr-green-cape　green-cape：牆上的木釘掛著一件深綠色斗篷，領口兩顆木釦子（1×1 格）。現用 assets/map/prop-river-cloth.webp
- crossroads-inn/tr-cough-sheet　cough-sheet：釘在井邊的歌譜，中間畫著一張張開的嘴巴和一個豬鼻子（1×1 格）。現用 assets/map/prop-noticeboard.webp
- crossroads-inn/tr-quiet-sheet　quiet-sheet：釘在井邊的歌譜，中間空兩格，格子裡有兩個小手印（1×1 格）。現用 assets/map/prop-noticeboard.webp
- east-bridge/tr-donkey-clinic　donkey-clinic：路邊拴驢子的矮木柱，釘一塊空白小木板，地上半根紅蘿蔔（不畫字，1×1 格）。現用 assets/map/prop-donkey-rail.webp
- east-post/tr-smithy-horse　smithy-wooden-horse：舊木箱上站著一匹手掌大的木刻小馬（1×1 格）。現用 assets/map/prop-crate.webp
- millstone/tr-smoke-stool　smoke-stool：靠窗的小凳子，窗框上畫著一排彎彎的煙（1×1 格）。現用 assets/map/in-door-bench.webp
- millstone/tr-whose-turn　whose-turn：門邊的木牌，掛著五片小木片，最前面一片畫著湯鍋（1×1 格）。現用 assets/map/in-notice.webp
- three-lamps-harbor/tr-fourth-rule　fourth-rule：港口的木牌底下多一片新木板，纏著三圈黃蠟線（1×1 格）。現用 assets/map/prop-harbor-sign.webp
- three-lamps-harbor/tr-happy-mackerel　happy-mackerel：刻著水痕的石頭上有兩條小鯖魚，一條頭朝下，一條頭朝上（1×1 格）。現用 assets/map/rock-a.webp

## 最值得先畫的地方

1. 石磨鎮朝東路標的舊釘孔（cl-blank/1），先只畫拆下牌子留下的痕跡。岔路旅店第六支空牌（cl-blank/4）另畫，等兩段都解鎖才能並排看。
2. 書塔 window-desk，同角度的桌上多了燈、點心盤與朝左的筆。東境哨站 post-flag 比對補丁針腳。先在行走中看原物，回訪時才開放放大比對。
3. 四年級 cl-g4-three-dots 的拓片保留看不清楚的地方，筆畫用實際字形排版校對。六年級 cl-g6-forty-sacks 的數量圖等孩子讀到分圈辦法才出現，讓程式排組，避免畫錯數量。
4. 紙頁 r3-012 只給一封正對窗外的圓洞信，先別畫製皮原因。r3-004 借鍋簿的清點結果留到讀完。手札機制先共用圖檔，條件分歧不共用結局圖。
