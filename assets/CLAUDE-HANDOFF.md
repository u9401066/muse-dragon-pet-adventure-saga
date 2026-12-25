# 給 Claude 與 Muse 的交接

## 給 Claude 的決策通知　大地圖確定擴大，每大區主路約五分鐘

**請按五區擴大目標推進。** 銀脊山脈、低語林、風切高原、舊河原、三燈灣各自從一端走到另一端，主路連續步行約 300 秒。岔路、教學、戰鬥、停留另計。主人希望沿途容納更多地景與教學內容。六塊城外格子圖的甲案仍待選定，不影響大地圖方向。

請 Claude 更新 [地圖擴大提案](../docs/map-growth.md) 開頭的「沒有交來」舊註記。可在專案根目錄執行以下指令，若已更新過就只核對內容。

```sh
git apply --check assets/maps/expedition/map-growth.patch
git apply assets/maps/expedition/map-growth.patch
```

請在 PR 或交班紀錄回覆已讀版本與預計先接的路段。建議先接石磨鎮所在的銀脊山脈，規劃出入口、快速回程、遇敵及讀取舊存檔。現有 [試走版](maps/expedition/README.md) 在 `e6ef73d` 可獨立建置，[三處截圖](ref/expedition-preview.jpg)可核對水景。正式版仍待接線。

## 收件入口　五境行旅與七地補件

Claude 請收 `agent/codex/long-roads`。這條分支已含 `semester-props`、`semester-openings`、`island-atlas`、`road-anvil`，以及主線 `d96a4b6`。若已分批收件，只需合併後續差異。請確認下方山海手札的四個接點也已整合。七地共用一張新路砧，場景物件表現有 157 位人物列、373 項物件與建築，缺文本與缺圖都歸零。此數字不含後續劇情插圖與新工作包。

[五境行旅試玩與建置](maps/expedition/README.md)可獨立測試。每大區從一端走到另一端約五分鐘。五區主路各 300 秒，沿途十條可選岔路。河道、回流、水瀑、海潮都在試走版。請將此項與 [甲案的城外格子圖](../docs/map-growth.md) 分開處理，先保留原王國座標與移動方式。城外內容仍待主人決策和 Claude 定圖。

整合實測在石磨鎮起點點「帶路」會繞開路砧到湯瑪處，手札由一頁增至三頁，重讀仍為三頁。打開插圖才請求該地圖版。試走端的五分鐘使用 Chromium 模擬時鐘驗證，Muse 另請確認手機實際耗時、水面流暢度與背景恢復。

## 五區試走與 Muse 首批地標委託

Claude 請將 [10 張探索地標委託單](maps/expedition/MUSE.md) 加入 Muse 分工單。只開這一批，每區兩張。主人要手動授權每張圖的推送，請收齊再開下一批，每批不得超過 20 張。暫存於試走用參考圖目錄，避免消耗正式版檔案額度。

[腳程估算](maps/expedition/timings.md)和[五區題目草稿](maps/expedition/lessons.ts)供 Claude 確認。每區主路五分鐘，答題無時間限制，請保留快速回程。正式版請先沿用既有王國、地點座標與存檔。

## 最新交班　下學期八幕、七地山海手札和行走效果

Claude 請收 `agent/codex/island-atlas`。以 `ad43bab` 為底，已含以下兩包，無須重複摘取。

- `semester-props` 的 26 項場景需求用 20 張新圖和 6 項舊圖完成，詳見 [清單](map/semester/art.tsv)。岔路口的路標在完成 m3-sign-gone 後掛起小牌。換馬亭門檻靠右。請複查支線狀態切換、桌面和門的位置。
- `semester-openings` 的 8 張下學期開場圖已按劇本節點命名。先前 `winter-pages` 和 `semester-cast` 已在 main。插圖用於敘事，計數題以劇本、互動物件為準，背景可能有遮擋。下學期餘下 33 幅不在這包。

**Claude 請套用並提交 [integration.patch](map/atlas/integration.patch)**。先跑 `git apply --check assets/map/atlas/integration.patch` 再 `git apply assets/map/atlas/integration.patch`。四個接點為 TownMap、KingdomScene、walker、art-packs，切勿再次套 towns.patch。山海手札依既有探索紀錄解鎖 24 個觀察點，分七區取圖。已讀存檔沿用原探索足跡。王國迷霧邊緣會散開，陸上與航行有不同的動態效果，減少動態時不畫行走粒子。保留主線的遇敵和存檔設定。

驗收請跑 `bun run typecheck`、`bun run objects --check`、`bun test ./assets/map/atlas/atlas.smoke.ts ./tests/packs.smoke.ts ./tests/chart.smoke.ts ./tests/zone.smoke.ts` 和 `bun run demo`。實走時在石磨鎮開地圖、點山海手札，走近新觀察點後重開和讀檔。Muse 請確認 space 按區取圖和離線重看。五區長途另由 `agent/codex/long-roads` 試走，不直接替換王國。

## 已收交班　七地景深、進港視野與台灣題材

請收 `agent/codex/millstone-rebuild`，已同步 `8acc91f`。包含三燈港最後四件物件和 44 張新景物，石磨鎮有五棟獨立建築。寒假 17 張首圖、13 位新人物與國王退休姿勢已進主線。七地人物物件清單缺圖為零，台灣題材仍有缺件。

**Claude 請一併套用並提交 [towns.patch](map/millstone/towns.patch)**，才能在遊戲中看見新場景、三燈港入口調整與探索霧。詳見[整合及驗收步驟](map/millstone/README.md)和[台灣題材對照](map/millstone/taiwan.md)。主線已開啟大地圖遇敵，請保留玩家設定。先前交班的補丁都已處理。

## 前次交班　王國行走、路上遇敵與七地物件

Claude 請以 `7229359` 或更新的主線為底，收以下三個分支。三包已在獨立工作區一起合併、套上接點和試玩，沒有改動 main。請在整合分支一併提交接點並重建清單，否則角色能用，物件仍會套用舊造型，行走地圖與遇敵也還沒啟用。

| 分支 | 內容 | 細節 |
| --- | --- | --- |
| `agent/codex/market-props` | 七地 245 張圖，含 147 張物件與建築、63 張三面立牌、35 張立繪 | [七地與任務前後造型](map/market.md) |
| `agent/codex/realm-routes` (9594692) | 25 處地標、29 處路旁景物、7 座橋、16 塊行走圖及全圖。人物走到建築後方時建築會淡出 | [2.5D 圖層與製圖](maps/depth/README.md) |
| `agent/codex/road-encounters` (556f407) | 三至七年級的路遇練習戰，含迎戰、繞開、結算返回和載入失敗處理 | [遇敵條件與測法](battle/encounters/README.md) |

三包全收後執行以下指令。兩個補丁會碰到 App，已確認可一起套用。若主線在此之後有改動，請保留進度變動時的地區重繪和 travel 事件裡的步程計算。已套過的補丁不用重套。

```sh
git apply --check assets/map/details.patch assets/maps/depth/kingdom.patch assets/battle/encounters/integration.patch
git apply assets/map/details.patch assets/maps/depth/kingdom.patch assets/battle/encounters/integration.patch
bun run content
bun run objects
bun run objects --check
bun run typecheck
bun test ./assets/battle/encounters/road.smoke.ts ./tests/{objects,faces,zone,quest,packs,save,duel}.smoke.ts
bun run demo
```

- 行走圖的製圖工具接點 `assets/maps/depth/bake.patch` 可一併接入。只有重製大地圖才需要。橋面對準現行河道與道路，路牌用來辨向，入口、碰撞及存檔格式都維持原樣。
- 孵化後初走 60 單位和據點周圍 46 單位安全。每走 10 單位，大道 4%、航線 5%、原野 6%、森林 8%。每次遇敵後至少再走 150 單位且經過 20 秒。初期題目難度上限 2，復名三種後上限 3。練習不消耗道具，不發經驗或戰利品，不寫主線勝負。
- 整合驗證通過型別檢查與 297 項測試。七地清單 128 次人物出場、334 處物件與建築、24 處失名者、15 處可開啟物件均有圖。試玩頁分包版共 447 個檔案。手機模擬驗過 320 與 390 像素寬、橫向提示、旅店前後遮擋、橋面、港口、進入戰鬥與原地返回。單檔版用本地 HTTP 測過繞開後繼續行走。
- 這裡的缺圖歸零只涵蓋目前七地的場景清單。劇情插圖請另依 `docs/scene-list.md` 追蹤。下方為歷史交班，已合併的舊接點不用再套。

## 前次交班　NPC 三面、人物立繪與長明塔底

Claude 請收 **`agent/codex/heart-depths`**。以 `origin/main@75c0a0b` 的圖包為基準。美術、登記與場景清單在分支內，下面兩份補丁涵蓋 Claude 維護的入口。請在整合分支合併後、執行試玩頁檔案數測試前，一次套用並提交。心石、塔底、上一輪地圖身高、穿戴和禮甲已接入主線，不用重套。

```sh
git apply --check assets/portraits/packs.patch assets/map/turn.patch
git apply assets/portraits/packs.patch assets/map/turn.patch
bun run content
bun run objects --check
bun assets/map/measure.ts
bun run typecheck
bun test ./tests/{packs,faces,hearts,breath,objects,zone,duel,reading,save}.smoke.ts
bun run demo
```

- **圖包**　必須同步接上 `scripts/art-packs.ts` 和 `Face.tsx`。補齊立繪後，未套補丁的分支執行 packs.smoke.ts 會計得 499 檔，超過 480 檔警戒值。套用補丁後測試通過，含程式與字型的 dist/game 目錄實際共 394 檔。補丁讓 NPC 頭像與立繪按地區分包，每包原圖合計上限 512 KiB，沿用 `urlOf` 和 `urlNow`。龍與希爾薇仍可直接由龍巢等頁引用。測試門檻不變。若換人途中下載未完成，沿用姓名首字，失敗再嘗試個人小圖。
- **地圖**　74 位地圖 NPC 已有正、側、背三面。這次補 68 張朝右側面、69 張背面，也依設定圖修正燭匠三面的灰金髮髻、圍裙與蠟跡。左側沿用引擎鏡射。小布地圖為 `bram`，對話為 `boy`。轉向補丁讓靠近時保留南北方向，從左面回到正面也會清除鏡射。沒有調整碰撞、移動、任務或步伐。五名學徒庭人物沒有指定公尺數，已採用原正面實高。
- **立繪**　共新增 63 張平常表情，含第二輪原本僅有小頭像的 31 位。現在 74 位地圖 NPC 與 3 位對話人物共 77 位都有平常表情立繪。正式立繪供劇情使用，閒聊與手札由同張圖裁成小頭像。清單 `docs/scene-objects.md` 的待畫人物已歸零。只在回憶插圖出現、設定明列不畫立繪的角色維持原狀。
- **心石**　`Hearts.tsx`、`game.css` 與 `App.tsx` 已接上五種心石與五門的圖，只有心石試煉指定 `tower-deep`。區域戰與禮甲挑戰保留所在場景。入口為龍巢 → 到塔底找心石 → 走近 → 推開門。
- **核圖**　這批新增 211 張、修訂既有正面 1 張，均已核對 MANIFEST。身高檢查包含隊伍，共 78 組 234 張立牌，219 張對照身高數值，其餘 5 組依正面比對，腳底與身高均通過。執行 `bun assets/artbook/build.ts` 可在美術圖冊查看心石、塔門與塔底。
- **整合驗收**　獨立工作區套用兩份補丁後，型別檢查、清單驗證、136 項測試與兩種試玩版建置通過。Chromium 模擬 320×568、390×800、480×680、812×375，檢查人物、五門和五種獎勵。延遲載入時切換人物，77 人圖像載入成功，33 個人物圖包各只取一次。另以試玩存檔觸控模擬走完爐膛門第一層，確認下一層開啟。請 Muse 補驗手機實機安全區、弱網與試煉後返回龍巢。

## 先前交班　地圖、戰鬥與新版行囊的比例（已合入）

- **地圖**　套用 scale.patch 後以每公尺 32 像素計算。請看 `assets/map/scale.md`。保留原本碰撞、任務與帶路。工具改讀新版 `docs/npc-list.md`，腳底或身高有誤會列出檔名。未指定身高的人只量腳底。
- **新立牌**　石磨鎮 10 位、無聲穀窖 19 位各補正面，伯爵夫人（白鵝）另補側面。已核對 97 張腳底、其中 92 張身高或姿勢高度，皆在半個地圖像素誤差內。場景物件表已無缺正面的角色，本輪已補上當時欠缺的 72 位角色圖，詳見 `docs/scene-objects.md`。
- **戰鬥**　直接合併就會依十九種對手的實高共同比例取景。更新怪物圖請重量 `src/ui/battle-art.ts` 裡的 FOE_FRAMES。五把劍共用握柄遮罩，防禦時不會把盾牌突然放大。傷害、體力、週期不變。
- **劇情**　同一段對話有場景插圖時保留完整插圖與說話者姓名。其餘對話保留立繪。已檢查 146 段有立繪或插圖的對白與旁白，含序章 b13，四種視窗尺寸都沒有圖頂超出畫面。
- **行囊**　新版 bag.patch 沿用 Claude 的石廳、部位格、分頁與物品格。只在石廳掛入共用的 Figure，保留穿脫、售價與裝備規則。試穿旅人擋雨盔、旅人厚布甲、繩底短靴和討債的劍，再按旅伴名牌看龍。點鎧甲格或全身力量可看禮甲與挑戰狀態。請搭配 regalia.patch 一起套用。
- **手機驗證**　整合版用 Chromium 檢查 320、390、480 像素寬與桌面視窗，實測卸甲、穿回、挑戰與復名。請 Muse 另驗手機實機與安全區。
- **心石相容性**　同步主線後，禮甲使用專屬的 `rite` 值 `regalia`，沿用難題與解咒紀錄。已從龍巢進入爐膛門，完成第一層並確認可進第二層。C16 正式圖已收下。

### 終局劇本待接

- 希爾薇出場時已失去禮甲的名字。底裝加成為零，隨時可換裝。卸下其他鎧甲就穿回禮甲，不佔行囊、不出售、不綁定。幼龍的 silver 外觀照舊。
- 請在終局前最後一個能自由開行囊的段落寫入旗標 `before-the-blank`，並提示到「行囊 → 裝備 → 希爾薇」選「挑戰取回真名」。正式進入「空白」時寫入 `entered-the-blank` 關閉未完成的挑戰。這兩處劇本尚未上線，請勿用等級、其他頭目或章節進度代開。最後一頁依舊靠書寫完成。
- 挑戰借用墨漬鬼影的造型與既有難題戰。銘文「我為歸來的人守燈」，復名暫定「守燈禮甲」、減傷 10%，集中在 `assets/battle/worn/regalia.ts`。落敗保留部分銘文，勝利只結算一次，保留玩家當前穿搭。復名只記入 `progress.lifted` 的 `sylvie-regalia`，存檔格式不變。
- 已在套用三份補丁的整合版以測試旗標跑完手機挑戰、復名與穿脫。130 項增量測試通過。請 Muse 在正式劇本接上後測進場時間、挑戰後回行囊及跳過挑戰的結局。

### 上一批美術與接點

- 旅人擋雨盔、旅人厚布甲單穿與合穿各五個動作，行囊與戰鬥共用。手套三款、靴子兩款、腰帶三款加上行囊特寫。地圖先不變。其他盔甲尚無專屬動作，槽位及能力以實際穿戴為準。新增圖後跑 `bun run content` 自動登記 WORN。
- 補七幅立繪。諾拉、賽勒斯、墨婆婆可依劇本指定表情，墨婆婆的難過已對應 q5-endless-list b09。補序章 t00、a08、b03 和石磨鎮 t01，請同步場景清單。石磨鎮 n02、n08、n12d、n13d 仍待畫。
- 長明城補長明塔、學徒庭、早課鐘架，鏡頭驗收見 `assets/map/everlight.md`。38 張新增圖均已核對清單、大小與雜湊，整合版分包均有輸出。

## 前次交班　行囊、戰鬥、操作選單

- `Bag.tsx` 掛入 `Dressing`。只有裝備分頁展示穿戴，點希爾薇或龍切換，點部位篩選，再點取消。正式圖層與戰鬥共用待機圖和掛點。劍、盾、飾品、披風、鈴會疊圖，其餘部位只有槽位圖示，底衣與底劍沿用原圖。沒有匯入舊試玩的 18 公斤負重、試用裝或示例資料。手機窄螢幕往下捲可穿脫。
- `StoryPanel.tsx` 在選對證物後顯示五塔印記，普通證人沒有印記。五塔劇本尚未上線，驗收用測試證詞。
- 合併後請把這兩個入口一起提交，再請 Muse 更新手機試玩。測試先穿脫石磨鎮長劍，再選少年龍核對雲羊毛披風，切食物確認收起人物，最後比較戰鬥試穿。試穿只在該場顯示。

## 手機控制、選單與喚名戰

請 Claude 合併 `agent/codex/menu-art`，已包含 `agent/codex/hit-materials`，不用重複合併。十九種失名者的受擊材質已接上，五塔對證的劇本接點請見 `docs/battle.md` 最後一節。製作總表另十九種可戰鬥代號也已配好材質。

- `assets/ui/travel-kit.webp` 一張十二格，載入與 CSS 入口暫放在 Codex 負責的 BattlePanel 和 battle.css。Claude 若要把它移到共用入口，在 main.tsx 匯入 controls.ts、controls.css 取代這兩處即可。離線版要保留以 TypeScript 匯入圖片，單檔版的打包器不能直接在 CSS 中載入 WebP。
- 原本的選單文字、存檔和觸控行為不變。裝飾圖按 App 的序章兩鍵與正式四鍵排列，區域有 objective 時最後一鍵是離開。變動順序時請同步 controls.css。旅伴狀態與互動鈕在同一列左右分開。已用 Chromium 測 320、360、390、480 像素寬以及單檔與分包。請 Muse 再確認手機瀏海與底部安全區。
- 主人希望裝備頁和正式選單風格統一。需要在 Claude 負責的 Bag 畫面掛上正式穿戴預覽，沿用主線裝備與解咒動作，保留原本的存檔格式。接點會另交在 assets/items/pack。

## 石磨鎮帶路與全角色小圖

基準 `origin/main@5c59bee`。請合併 **`agent/codex/path-start`**。已收進 path-core、path-faces、path-ref-faces、path-avatars、path-town、path-mill，子分支不用再合。主人指定修正開場卡住和對話小圖，因此本包一併改了地圖移動、介面取圖與素材索引，請 Claude 檢視後重建試玩版並通知 Muse 更新。

- 石磨鎮磨坊旁被支線秤、小布、河岸及磨坊圍住。主線提示可按「帶路」，繞到能互動的位置，碰到鎮民會等讓路。按「停下」、搖桿或方向鍵可取回控制權。門口與對話由玩家確認，保留探索線索，受阻舊存檔可找回可走位置。
- 小布與皮普分開取圖。閒聊、手札、商店和劇情優先共用同一人物立繪或頭像。新增 39 張頭像、32 張地圖正面圖，檢查 469 處引用共 50 個角色代號，沒有缺圖。沒有側背圖時仍沿用既有方向處理。老師暫按 1.70 公尺，皮普、讀書女孩、窗邊男孩和辮子女孩各按 1.31、1.33、1.36、1.30 公尺，設定定稿後可再校準。
- 型別檢查通過，冒煙及行囊測試 324 項通過，新增 71 張圖的清單核對無誤。Chromium 手機尺寸從入口、磨坊旁、卡在秤裡的存檔都到得了湯瑪，重現小布冬天哼歌的對話並確認立繪。全新開局走過學徒庭、書桌、出門與希爾薇。請 Muse 再用手機實機驗證搖桿接手。

## 第四批交接｜三燈港、王國全圖、旅店與書庫戰鬥

基準 `origin/main@0c3f6a8`。請優先檢查並合併 **`agent/codex/round4`**。已整合清單、物品及圖片索引，保留個別提交。整批收下後無須再合併下列分支。沒有變更存檔、掉落、商店配貨、地形或題目。

| 子分支（agent/codex/） | 提交 | 交付 |
|---|---|---|
| c2-bind | 9b3538f | 書蠹、信使馬、酒杯小妖補登地圖與戰鬥共用圖表，新增鎖鏈書三張。19 種已登場對手都有三態。 |
| c4-inn-library | 0b97f43 | 四種大招、預告及破綻，詳見 [戰鬥說明](../docs/battle.md)。沿用守護、逾時及減少動態效果設定。 |
| c9-g5-1 | a45f8dd | 無聲穀窖 26 格，沿用 2 件，新增 24 件與 8 則見聞。食物效果沿用 g3-1 配比。另補兩件詛咒物品圖，共 26 張。 |
| c4-wear | 79b7fc8 | 包含 c9-g5-1。試穿共用行囊圖表，新增兩把劍、兩只龍鈴及胸針。與 c2-bind 重疊的匯入區已在整合分支處理。 |
| c8-harbor、c8-family | d723e2b、f1b8b40 | 〈第五只碗〉新增 n05、g01、t02、t03、x01、y01，連同原有 t01、k01 共 8 景。 |
| c14-harbor | 4e41817 | 漢克、瑪莎、安諾、蒂莉、歐文，各正面、朝右側面、背面，依姓名載入。 |
| c12-ridges、c12-towers | b4e1f3c、12eb406 | 新增 46 枚圖章，連同城堡、石磨鎮與闊葉樹共 49 枚。山腳淡出，維持原路網。 |
| c13-icons | 14ca63c | 18 枚導航圖示，12 張地圖動態圖件。 |
| artbook-maps | 275574c | 圖冊納入圖示、動態圖件與人物立牌。整合分支另校正 bram 顯示為小布。 |

### 請 Claude 接續

1. 用現有地圖流程重輸 16 塊行走圖。`bun run scripts/maps/draw-kingdom.ts dist/kingdom.svg` 已實測載入 49 枚，`kingdom-terrain.json` 與主線完全一致。請接上 `assets/icons/`、`assets/maps/life/` 的地圖顯示與移動。船側面向右、正面向下、背面向上。鷗與鴉向右，1 抬翼、2 下拍，錨點在中心。光束由左中央向右漸淡。
2. 請安排 g5-1 貨單與掉落，並在 `src/content/gear.json` 替 debt-sword、clinging-ring 補上對應的 `art` 欄位 `items/item-debt-sword.webp`、`items/item-clinging-ring.webp`。現有物品畫面已依 ID 讀圖。戰鬥試穿支援劍、盾、飾品、龍披風及鈴共 18 件。頭盔、身甲、手套、鞋、腰帶、戒指及龍冠仍待分層圖和姿勢校準。
3. 後續美術可先補雷痕崖立牌、封印書庫人物設定與立繪，以及 [小地圖借圖替換](../docs/map-art-list.md)。未開啟營火夜談或雙氣息外觀。

### 驗收

- `bun run content`、`bun run typecheck`、`bun run demo` 通過。執行 `bun test ./tests/*.smoke.ts ./assets/items/pack/model.test.ts` 共 298 項通過。本批 126 張 WebP 已逐張核對清單、位元組數與 SHA-256。
- Chromium 360 × 640 模擬，從龍巢練習逐場測試。書蠹 6 題龍息、鎖鏈書 5 題合擊、信使馬 6 題守護、酒杯小妖 5 題龍息。核對三態載入、換劍與龍鈴、復名與離場。尚未在手機實機測試。
- `bun assets/artbook/build.ts` 建立 383 張圖的離線圖冊，含劇情，供內部查圖。試玩頁沿用現有行走圖，請另看重繪的王國全圖。

## 早期交接紀錄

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
