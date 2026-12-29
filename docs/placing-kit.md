# 物件試放與實景複驗

本次只做開發試作。接 [八段新路的預覽](../assets/ref/span080/README.md)，讀取[劇本地點](ruins090/sites.json)與實際地磚、前景、門檻。圖卡和檢查器都留在 [assets/ref/placing-kit](../assets/ref/placing-kit/)。沒有改任務座標、路線、碰撞或存檔。以下兩件都用灰模，沒有標記為美術通過。

## 怎麼看

從根目錄執行。使用本機的 Bun、Node、Playwright 及 Chromium。瀏覽器路徑預設 /usr/bin/chromium，可用 CHROMIUM 指定。預覽只讀本機圖檔，不發布伺服器。每個前綴各產生一張 PNG 與一份 JSON，藍點從互動位置接到可走的路，白點是腳點，黃圈是入口、住民或測試站位。紅框表示要修正。

```sh
node assets/ref/placing-kit/preview.cjs 躺在地上的門 /tmp/door
node assets/ref/placing-kit/preview.cjs tickle /tmp/wall
node assets/ref/placing-kit/preview.cjs door /tmp/road 956.6 1192.1
node assets/ref/placing-kit/preview.cjs tickle /tmp/stand 444.3333 521.2917 --stand
node assets/ref/placing-kit/check.cjs /tmp/placement
```

指定座標便鎖住該位置。第三、四行故意壓住路和試放一個額外站位，預期結束碼 2 並保留畫面。最後一行會走完兩種情境、兩個反例和中文別名重跑，確認同一份輸入輸出一致。工具錯誤回 1。結束碼 0 仍須看圖和審核劇情，跨出預留區會標示 outside。

| 試放 | 看見的衝突 | 建議 |
|---|---|---|
| [躺在地上的門](../assets/ref/placing-kit/door.jpg) | (950,1186) 落進月牙荒地小站的屋頂，半徑兩格 240 個候選全未通過 | (955.0208,1183.375) 在小站東北。腳點離路緣約 1.90 公里，離路塔約 17.13 公里。站位回到路面 33 段。超出原保留區，請先決定能否移動保留區。 |
| [怕癢的老牆](../assets/ref/placing-kit/wall.jpg) | (450,520) 是七井礦場門口，還要留兩座橋的進出空間 | (444.3333,521.2917) 在礦場西側。站位回到路面 12 段。草地上還缺山壁與一號坑封口，正式圖宜嵌入礦壁，露出敲過的凹洞。 |

門的試算先只驗腳點時，曾選出引道切過泥岩的解。加入前景後，最省路的解又離大道過近。最後把「離大道約兩公里」也列入條件。請 Claude 複驗故事進度下能否從大道靠近、存讀後能否走回原路。畫面右側是開發建議，原故事地點沒有搬移。保留區以 [codex.md](ruins090/codex.md) 為準。

## 一件物件一張卡

建議讓美術先填 [cards.ts](../assets/ref/placing-kit/cards.ts)，每次使用再附地點、腳點和手動鎖定旗標。[rules.ts](../assets/ref/placing-kit/rules.ts) 只收資料和外部提供的地表查詢，其他遊戲可以換掉 [scene.ts](../assets/ref/placing-kit/scene.ts)。直接用 TypeScript 有型別與圖片鍵檢查，較適合試作。獨立 JSON 配結構驗證便於外部編輯與跨引擎交換，但要多維護版本與驗證器。等兩款遊戲共用時，再從同一來源匯出有版本的 JSON。

| 欄位 | 量法與責任 |
|---|---|
| id、image、review | 物件代號、圖片鍵、圖卡審查代號。草模用 draft 鍵，進正式庫時換成清冊檔名與摘要。 |
| foot、metres | 腳點以畫布左上 (0,0)、右下 (1,1) 為準。畫面尺度採 32 世界像素／公尺。地面深度投影暫取 0.55，另計垂直高度。主角 1.60 公尺約 51 像素。野外地圖每格 48 世界像素、里程 250 公尺，兩種尺分別用於人物比例與地理位置。 |
| solid、bounds、stand | 地面占地和互動站位分開。bounds 為左上角與寬深，沒有碰撞時為 null。草模站位留在前緣往下 23 像素。屋簷另查遮擋，不拿圖框當實牆。 |
| light、variants | 光源半徑與色值、四季與積雪圖鍵。本例無燈與變體。正式由畫面層決定雪景優先、當季次之、原圖保底。 |
| region、era、space | 這批用劇本地點綁定區域及年代，限定室外。任意座標只在同一地點附近十二格內試放。城內要另提供室內、年代及區域資料。 |
| habitats、minWeight、slopeDeg | 取實際地表適性，只要一種達門檻即可，容許過渡帶。以地理格的坡度推算角度。 |
| water、road | 陣列依序為最小、最大淨距，單位為世界像素。路、水都扣除占地外接圓。水岸查主河、支流、海岸、湖及新增溪溝，最遠探測 16 格。 |
| repeat | 同圖最大件數和最小間距。會檢查附近三件同圖的排列。批次排圖要先把手動物件放入 placed，再按穩定代號加入成功結果。兩件遺跡各只允許一件，尚未整批搬移。 |

## 實景與路徑

1. 先保留原點，遇到衝突才進行固定角度的螺旋取樣。空間分布按半徑平方根展開。以搬移距離加上 0.75 倍試走長度排序，限制搜索半徑並保留原錯誤。動態角色、未開放區域與夜景尚需另看。
2. 除了地面淨距，另讀實際前景高度至少 38 像素的圖層。透明度高於 63／255 的像素列入遮擋遮罩，用面積累計表查物件和整段人物框。雨滴和影子不列入。CPU 讀回只供開發機驗收。
3. [局部通路](../assets/ref/placing-kit/approach.ts) 每 12 世界像素走一段，連中點也驗，沿四個方向搜尋到路面。用 TownPaths.step 和 Realm.step 正反踏過，排除圖層遮擋、住民、橋下水和候選物件的占地。試驗只驗局部路面連接，不改引擎帶路。留意手動坐標與鎖定站位的反例。
4. 每張原圖只審一次，不同地點各有簽核。換檔或調整腳點、比例、遮擋、周圍物件時，重算原圖摘要和場景簽章，僅重開有變動的用途。場景依序核對預覽、遊戲內手機直幅、任務前後，再由複核人登錄。未經實機驗收維持待審。

## 可沿用的工具

| 工具與根目錄指令 | 輸入、輸出與去留 |
|---|---|
| `bun run objects --check` | 各地區與室內物件對照場景物件總表，保留為來源索引。 |
| `bun scripts/streets.ts all --view` | 街景 JSON 量手機視窗可見數，保留取景與既有門前退讓。 |
| `bun test ./assets/maps/station-fit/frame.smoke.ts` | 三十站材質與人物身高換算視野，保留 frame 與 measure 的尺。 |
| `bun assets/ref/station-audit/audit.ts > /tmp/stations.json` | 王國與三十站套正式路線和步進，輸出通路資料，保留驗路器。 |
| `bun assets/ref/scene-check071/scan.ts /tmp/scene-check` | 地區、房間、圖檔轉腳點、門格、互動站位、前後景和簽章。保留 contract，舊物件先讀不寫。 |
| `bun assets/ref/scene-check071/album.ts /tmp/scene-check /tmp/entrances` | 由掃描與場景截圖製作入口對照，保留作人工判讀。 |
| `bun assets/ref/art-review070/review.ts --out /tmp/qa` | 圖檔、摘要與既有記錄比對，保留待審與退回原因。 |
| `bun assets/ref/span080/drain/clearance.ts` | 讀取道路和溪溝，核對最短淨距，保留跨圖層規則。 |
| `bun assets/ref/span080/inspect/interval.ts` | 路段與旅程換算停步空檔，核對路肩候選表。列入候選不等於已有遊戲內容。 |
| `node assets/ref/placing-kit/check.cjs /tmp/placement` | 讀試鋪路網與兩個地點，輸出附註畫面和可重現的檢查資料。本批開發用。 |

## 外部選項

這次未新增相依套件。下列程式都可在命令列呼叫，等主人同意才引入。正式遊戲優先沿用既有索引。圖像差異工具只在開發機使用。

| 候選 | 授權、用途與取捨 |
|---|---|
| [RBush](https://github.com/mourner/rbush) | MIT。大量動態矩形可做局部篩選，仍須像素複核。 |
| [Ajv](https://github.com/ajv-validator/ajv) | MIT。多款遊戲交換 JSON 時可驗結構，不能代替通路驗算。 |
| [Flatbush](https://github.com/mourner/flatbush) | ISC。靜態大圖查詢省空間，但要整批建立。本案先列為離線工具。 |
| [pixelmatch](https://github.com/mapbox/pixelmatch) | ISC。批次比對兩版畫面時排除反鋸齒，光線與鏡頭要先固定。只評估離線使用。 |

## 城鎮、房間與劇情換景

保留原圖審核與擺放審核兩份紀錄。門口看得見的道具，在任務完成後可能擋住另一條路。先查場景版本，再帶角色實走。本機需要 Bun、ImageMagick 及現有的 Playwright 與 Chromium，這些工具不進遊戲包。

```sh
bun assets/ref/scene-check071/scan.ts /tmp/places
bun assets/ref/placing-kit/towns.ts /tmp/places
bun assets/ref/placing-kit/variants.ts /tmp/places
node assets/ref/placing-kit/town-run.cjs /tmp/focus
node assets/ref/placing-kit/town-run.cjs /tmp/entrances all
```

- `stands.csv` 逐一檢查物件和出入口，對照圖檔摘要、地圖與引擎版本。32 區、111 個室內外場景各查復原前後，合計 2,682 個物件位置與 438 個出入口。用遊戲的格距、站位、可達格和互動判定檢查。任務指定目標與一般格心分列，格心有其他目標時仍可能在同一格挪半步選到。
- 把站位前方各層的透明度依深度疊合，量腳底到頭頂被蓋住的比例。原始擺圖超過一半時列為優先複核，室內偏移與磨坊側門依遊戲校正。未計入角色動作、植栽特效、拆屋頂與淡出。帶路會先挑看得見的站位，最多多繞六格。若沒有更好的站位就沿用原路，過橋喚名、出入門與手動走路照舊。
- `witnesses.csv` 記錄每件任務物品或痕跡第一次驗到的進度。1,023 組進度去掉相同配置後，檢查 1,010 張配置。2,047 筆添置或變化都曾出現。分季看市集的籃子，北倉鎮做到一半也要看雪牆。這批測的是代表進度，沒有窮舉存檔的所有旗標組合。
- `warnings.txt` 列出走不到、按不到和直路兩側都繞不過去的位置。岔路旅店的木桶移到井旁、灰渡的矮牆靠岸挪一格、三燈港的洗魚盆西移一格，保留三根燈柱的位置。重跑後沒有警示。
- [實景試走](../assets/ref/placing-kit/town-stops.jpg) 使用 390 × 760 的 Chromium 視窗。預設走 15 趟，包含三個任務現場，以及東橋遺址、東境哨站、長明舊牆、石磨鎮的前後對照。石磨橋先驗未喚名會停步，再模擬喚名成功繼續走。程式核對最後選中的目標、視線與缺圖，將停步點寫入 `guide.json`。加 `all` 拍 222 張進場照。固定天候取樣點，沒有測每個季節或實體手機。縮圖和自動檢查不會替美術人員簽核。
