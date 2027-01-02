# 洛恩十景 · 原畫與實景對照

[梯田路、石磨鎮和野外 35 種失名者的實拍對照](layers.md)

另見[樹木比例與地景翻新計畫](trees.md)，可對照林間土路、石磨鎮河岸與斜坡林地三處相同位置的前後畫面。

這本圖冊供開發時驗收。原畫中的同行者依現有角色設定，包含孩子、銀髮紅披風的希爾薇（Sylvie）和小龍。原畫採較低的觀看角度，遊戲採俯視鏡頭。比對時先認地標，再看行走時前後景有沒有分開，以及地面接點是否穩定。

[石磨鎮原畫](plates/02.webp) ｜ [磨坊南岸](field/02-end-clean.jpg) ｜ [開啟介面](field/02-end.jpg) ｜ [北街走動前](field/depth-02-start.jpg) ｜ [北街走動後](field/depth-02-end.jpg)

| 地點 | 概念圖 | 實拍 | 重看時先找 |
| --- | --- | --- | --- |
| 長明城南 | [田間大道](plates/01.webp) | [走動前](field/01-start-clean.jpg) · [走動後](field/01-end-clean.jpg) | 車轍、田埂、林蔭 |
| 石磨鎮 | [磨坊](plates/02.webp) | [走動前](field/02-start-clean.jpg) · [走動後](field/02-end-clean.jpg) | 水車、溪岸樟樹和橋頭 |
| 七井礦場 | [礦街](plates/03.webp) | [走動前](field/03-start-clean.jpg) · [走動後](field/03-end-clean.jpg) | 雨中坑口、燈火和礦車 |
| 北倉鎮外 | [雪槽](plates/04.webp) | [走動前](field/04-start-clean.jpg) · [走動後](field/04-end-clean.jpg) | 坡腳和積雪邊界 |
| 風切高原 | [風鈴哨塔](plates/05.webp) | [走動前](field/05-start-clean.jpg) · [走動後](field/05-end-clean.jpg) | 風口的旗幟和塔前地形 |
| 鏡湖 | [湖心島](plates/06.webp) | [走動前](field/06-start-clean.jpg) · [走動後](field/06-end-clean.jpg) | 西側出湖口和岸線 |
| 三燈港 | [港燈](plates/07.webp) | [走動前](field/07-start-clean.jpg) · [走動後](field/07-end-clean.jpg) | 碼頭木樁、水面和燈光 |
| 銀脊山區 | [霧林瀑布](plates/08.webp) | [走動前](field/08-start-clean.jpg) · [走動後](field/08-end-clean.jpg) | 用銀脊的落水岩檻對照南部霧林提案，兩地不同 |
| 環形谷 | [古龍校場](plates/09.webp) | [走動前](field/09-start-clean.jpg) · [走動後](field/09-end-clean.jpg) | 南口溪谷、車道和環壁 |
| 長明城 | [下城](plates/10.webp) | [走動前](field/10-start-clean.jpg) · [走動後](field/10-end-clean.jpg) | 市集街口的前後遮擋 |

## 這次怎麼看

0.8.13 候選版以 53b152a1 重拍下列十景及六張補拍。石磨鎮北街向右走，地面、山脊與遠屋分別往左移 6.19、5.36、0.99 個畫面像素。另走一趟並開啟減少動態，地面和山脊同移 17.56 像素，遠屋不動。兩趟移動距離不同，只在同一趟內比較景物的相對位移。另見[野外步態與候選版量測](motion.md#候選版複驗)。

- 十景各拍走動前後，兩次各保留有介面與隱藏介面的照片。隱藏介面時保留畫布內的人名、互動圈和對話。畫面中的「檢查」來自測試模式。拍攝時使用瀏覽器原生時鐘，依取景設定天色與天候。北倉要用第五學年冬季的進度，單獨指定降雪只會改變天氣。這些照片及原畫都不會包進遊戲。
- 十景使用 390 × 844 的 Chromium 手機視窗與 Canvas。另拍兩處 WebGL，分別看[長明城東樹根](field/depth-01-start.jpg)與[石磨鎮北街遠景](field/depth-02-end.jpg)。[視差紀錄](depth.json)保留實測位移，另測減少動態。SwiftShader 使用處理器模擬繪圖，測試機上的短程幀距不能換算成手機耗電、溫度或持續幀率。
- [技術紀錄](records.json)記錄建置、座標、貼圖、幀距和檔案指紋。[目視紀錄](notes.json)逐景說明下一次可改之處。三個角色在視窗內仍可能互相遮住，請開原尺寸照片檢查。水下古城、拱門等構想以實際進度為準。
- 原畫、取景設定、直接關聯的地圖、視差程式或實拍變更時，執行 check 會要求重新核對。指紋範圍見 review.cjs 的 fingerprint。替換其他貼圖、調整光照或重排建物時，仍須人工決定重拍範圍。

## 四處近看

- **北倉運糧道**　看雪槽外側的[融雪帶](field/depth-04-start.jpg)。薄雪之間會露出原來的芒草、碎石和土色。沿路肩檢查兩道車轍是否接得上，切到相鄰地磚時草根不該換位置。
- **環形谷南口**　溪線有六段明流和三段潛流。走到水面縮窄處，應先露出淺色礫石，再接乾溪床。水道依原本的地勢和下滲點繪製，西岸車道和東岸哨樓的位置不變。
- **石磨鎮北街**　遠屋下半部疊入山嵐，近屋保留屋角的亮邊、簷下的陰影和牆腳短影。站在門前看腳點與門檻。陰影在製作地面或載入街屋時畫好。
- **長明城東林地**　樹冠對應林床的落葉、蕨和碎光。只替夠高的樹投影，至多共用十個影子物件和一張貼圖。來回走時看樹根，留意樹蔭是否跨過路面蓋住人物。

## 重拍與驗收

在專案根目錄使用安裝了 Playwright 和 Chromium 的環境。先以本機 HTTP 伺服器提供同一份網站版建置，GAME 指向網站根目錄。以下十景和專項分開保存，避免同號照片互相覆蓋。只重拍個別場景時，可在 capture.cjs 後加兩位數的編號。請保留同一版的全套原始輸出，跨版必須重拍。

```sh
export GAME=http://127.0.0.1:4180/
tool=scripts/play/landscape
OUT=/tmp/ten MODE=canvas node "$tool/capture.cjs"
OUT=/tmp/melt MODE=canvas HUD=clean MELT=1 node "$tool/capture.cjs" 04
OUT=/tmp/webgl MODE=webgl HUD=game FOREST=1 NORTH=1 node "$tool/capture.cjs" 01 02
OUT=/tmp/still MODE=canvas HUD=game REDUCED=1 NORTH=1 node "$tool/capture.cjs" 02
OUT=/tmp/plain MODE=canvas HUD=game RICH=plain NORTH=1 node "$tool/capture.cjs" 02
node "$tool/review.cjs" depth /tmp/webgl/02.json /tmp/webgl/01.json /tmp/still/02.json --melt /tmp/melt/04.json
```

檢查每個畫面的旅伴、遮擋、樹根與地面接點、紋理和邊緣。確定要更新清冊時才執行下面兩個寫入動作，並同步修訂 notes.json。程式不會自動核發美術通過標記。

```sh
node "$tool/review.cjs" record /tmp/ten
node "$tool/review.cjs" depth /tmp/webgl/02.json /tmp/webgl/01.json /tmp/still/02.json --melt /tmp/melt/04.json --save
```

已有清冊可直接核對或輸出單檔圖冊。圖冊可離線切換地點、前後畫面及操作介面。第 01、02 景另有視差實測，第 04 景可切換融雪帶。

```sh
node scripts/play/landscape/review.cjs check
node scripts/play/landscape/review.cjs html /tmp/lorne.html
```

## 石磨鎮折返的測法與前一批地面繪製紀錄

這一節保留 34f6cec 的數據。樹木調整後重跑的結果見[林緣與折返複驗](trees.md#林緣與折返複驗)。

清空同機的其他測試，分別把 GAME 指向基準版與開發版，用不同 OUT 存結果。石磨鎮磨坊南岸從 x 130 往右走到 185 再折返，先暖身兩趟，接著六趟記錄動畫幀距和長工作。等待轉向也計入。TRACE 只在驗收時收集 Phaser 更新、繪製、按鍵和瀏覽器長動畫幀，各次請重新開啟瀏覽器。

```sh
OUT=/tmp/laps MODE=canvas DPR=2 LAPS=1 TRACE=1 node scripts/play/landscape/capture.cjs 02
node scripts/play/landscape/review.cjs trace /tmp/laps/02.json
```

[折返紀錄](performance.json)保留上一輪的原始數值，本批詳見 current。上次的 351 毫秒只留下整輪摘要，無法還原那一幀。舊測試固定日期時也接管了動畫回呼和高精度時鐘。以 CLOCK=fixed 複測，三輪最高 335 毫秒。另開瀏覽器追蹤的一輪出現 360 毫秒，其中 Phaser 更新佔 3 毫秒、繪製佔 140 毫秒，其餘 217 毫秒。瀏覽器也錄到一次約 139 毫秒的 Canvas 畫面提交，這些計時可能重疊，不能直接相加。

本次改用原生時鐘，以下用同一台主機的 Chromium、Canvas、390 × 844 視窗和兩倍像素密度。每欄依輪次列值。前三輪基準與未裁切組交錯測量。最後一列是實拍用的 1/1 08:00・34f6cec。

| 測試內容 | 第 95 百分位幀距（毫秒） | 最長幀（毫秒） | 超過 50 毫秒的幀數 |
| --- | --- | --- | --- |
| 原分支 1d6fcc0c | 50、33.4、33.4 | 66.7、116.7、50 | 5、3、0 |
| 地景整合，地面未裁切 | 33.4、50、49.9 | 266.6、149.9、116.7 | 8、12、7 |
| 試行裁切 | 50、33.4、50 | 283.3、200、166.6 | 7、4、11 |
| 地面取樣 34f6cec | 49.9、33.4、50 | 216.7、183.3、266.7 | 7、7、15 |

追蹤時曾量到單張地面圖的繪製耗時約 69 毫秒。現在以原解析度取出可見範圍，四周多留八像素，鏡頭震動或旋轉時回到完整繪製。石磨鎮行走前後，用同一鏡頭分別重畫兩張地面圖，780 × 1688 畫布的 RGBA 逐一比較都相同，來源矩形總面積縮小約 85%。這個百分比只描述送入 Canvas 的矩形面積。各輪仍有長幀，還不能認定耗時或耗電同步降低。

請在實機分別驗證 WebGL 與 Canvas，記錄裝置、室溫、畫質模式、遊玩時間、電量與溫度。先跑磨坊南岸，再看轉向、切回前景、進出有樹蔭的城鎮，逐幀比對更新、繪製與其餘等待時間。

### 重拍紀錄

長明城東取景曾在軟體 WebGL 匯出走動後的照片時超過 90 秒。這一輪判定失敗，沒有採用單張照片或其他版本的照片補位。取景工具把 WebGL 匯出等待上限調整為每張 180 秒，拍攝和匯出都在幀距測量區間之外。這個設定只影響開發用截圖。
