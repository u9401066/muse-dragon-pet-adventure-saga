# 洛恩十景 · 原畫與實景對照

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

- 十景各拍走動前後，兩次各保留有介面與隱藏介面的照片。隱藏介面時保留畫布內的人名、互動圈和對話。畫面中的「檢查」來自測試模式。拍攝時鎖定遊戲日期，天色與天候依取景個別設定。這些照片及原畫都不會包進遊戲。
- 十景使用 390 × 844 的 Chromium 手機視窗與 Canvas。另拍兩處 WebGL，分別看[長明城東樹根](field/depth-01-start.jpg)與[石磨鎮北街遠景](field/depth-02-end.jpg)。[視差紀錄](depth.json)保留實測位移，另測減少動態。SwiftShader 使用處理器模擬繪圖，測試機上的短程幀距不能換算成手機耗電、溫度或持續幀率。
- [技術紀錄](records.json)記錄建置、座標、貼圖、幀距和檔案指紋。[目視紀錄](notes.json)逐景說明下一次可改之處。三個角色在視窗內仍可能互相遮住，請開原尺寸照片檢查。水下古城、拱門等構想以實際進度為準。
- 原畫、取景設定、直接關聯的地圖、視差程式或實拍變更時，執行 check 會要求重新核對。指紋範圍見 review.cjs 的 fingerprint。替換其他貼圖、調整光照或重排建物時，仍須人工決定重拍範圍。

## 重拍與驗收

在專案根目錄使用安裝了 Playwright 和 Chromium 的環境。先以本機 HTTP 伺服器提供同一份網站版建置，GAME 指向網站根目錄。以下十景和專項分開保存，避免同號照片互相覆蓋。只重拍個別場景時，可在 capture.cjs 後加兩位數的編號。請保留同一版的全套原始輸出，跨版必須重拍。

```sh
export GAME=http://127.0.0.1:4180/
tool=scripts/play/landscape
OUT=/tmp/ten MODE=canvas node "$tool/capture.cjs"
OUT=/tmp/webgl MODE=webgl HUD=game FOREST=1 NORTH=1 node "$tool/capture.cjs" 01 02
OUT=/tmp/still MODE=canvas HUD=game REDUCED=1 NORTH=1 node "$tool/capture.cjs" 02
OUT=/tmp/plain MODE=canvas HUD=game RICH=plain NORTH=1 node "$tool/capture.cjs" 02
node "$tool/review.cjs" depth /tmp/webgl/02.json /tmp/webgl/01.json /tmp/still/02.json
```

檢查每個畫面的旅伴、遮擋、樹根與地面接點、紋理和邊緣。確定要更新清冊時才執行下面兩個寫入動作，並同步修訂 notes.json。程式不會自動核發美術通過標記。

```sh
node "$tool/review.cjs" record /tmp/ten
node "$tool/review.cjs" depth /tmp/webgl/02.json /tmp/webgl/01.json /tmp/still/02.json --save
```

已有清冊可直接核對或輸出單檔圖冊。圖冊可離線切換地點、前後畫面及操作介面。第 01、02 景另有視差實測按鈕。

```sh
node scripts/play/landscape/review.cjs check
node scripts/play/landscape/review.cjs html /tmp/lorne.html
```

## 手機幀距複驗

先結束其他測試，分別把 GAME 指向基準版與開發版，用不同 OUT 存結果。這項測量不產生截圖。石磨鎮磨坊南岸從 x 130 往右走到 185 再折返，以實際位置為準，先暖身兩趟，接著六趟記錄動畫幀距和長工作。等候轉向時也計入。建議一併在實機測量持續遊玩時的溫度與電量。

```sh
OUT=/tmp/laps MODE=canvas DPR=2 LAPS=1 node scripts/play/landscape/capture.cjs 02
```

[本批折返紀錄](performance.json)採同一主機的 Chromium、Canvas 和兩倍像素密度。每輪各量六趟，單位為毫秒。最初兩組交換先後順序，接著連跑兩輪調整後的版本。每次都重新開啟瀏覽器。

| 測試內容 | 第 95 百分位幀距 | 最長幀 | 超過 50 毫秒的幀數 |
| --- | --- | --- | --- |
| 0.8.11 | 51、44 | 255、112 | 15、6 |
| 第一版視差 | 58、69 | 369、284 | 26、30 |
| Canvas 跳過樹冠節點，南側街道沿用原本的取景 | 43、37 | 205、351 | 5、6 |

調整後兩輪較少出現長幀，仍有 351 毫秒的單幀尖峰需要追查。兩輪不足以排除測試主機負載波動。實機請分開跑 WebGL 與 Canvas，記錄裝置、室溫、畫質模式和持續時間，並檢查進出城鎮、有無樹蔭與切回前景的差異。

### 重拍紀錄

長明城東取景曾在軟體 WebGL 匯出走動後的照片時超過 90 秒。這一輪判定失敗，沒有採用單張照片或其他版本的照片補位。取景工具把 WebGL 匯出等待上限調整為每張 180 秒，拍攝和匯出都在幀距測量區間之外。這個設定只影響開發用截圖。
