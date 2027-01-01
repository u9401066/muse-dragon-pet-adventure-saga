# 野外分肢動畫製作規格

在各自的 .cjs 用 module.exports={id:'straw-guard', rig(view,t){ return [ ... ]; }}。view 為 'side'、'front'、'back'，side 使用完整原畫 blank 的原方向（面朝左），其餘使用 views/id.webp 等寬左右兩半，左正右背。每個視角先按 alpha >= 18 裁到最小外框，外框左上 (0,0)，右下 (1000,1000)。t 為一圈步距 0..1，八幀，0 是站相，0.25 和 0.75 交替跨步。

每個部位是一個物件 {name:'左蹄',poly:[x,y, x,y, x,y, ...],pivot:[x,y],angle,dx,dy,z,parent}。poly 為裁切多邊形，pivot 為轉軸，angle 順時針度數，dx,dy 為同座標位移。選填 parent 設為另一個部位 name 串接關節。z 小於 0 在本體後，大於 0 在前，預設 1。部位互相重疊處依陣列**排在前面優先取得**，故下腿先於大腿。未指定的原畫像素保留作為中央身軀。生成器自動延伸關節邊緣，避免小縫。擺幅請克制，動作要看得出換腳。避免身體整張拉伸，不用自己處理身體整體起伏。遊戲已提供方向、地表對位、翻面與陰影。

會在同目錄提供 node bake.cjs knight --proof /workspace/fauna0812/knight，輸出單張預覽 jpg。進度另告知。製作端使用 Node 與 @napi-rs/canvas，遊戲沒有新增依賴。

## 製作與重算

遊戲端只匯入 `assets/map/field-motion/sheet.ts` 及其 WebP。此處是開發素材，以本作戰鬥原畫作為外觀參照，用 ImageGen 補繪正背面。每對圖保持兩欄等寬，去掉投影、地面與不隨動的建築。器物照機件自身的重心動。分件和透視校正由每種的製作檔管理。四種共用小工具列在各檔的 includes，動到工具時會連帶檢查相依圖集。

在根目錄執行。製作環境以 Node、@napi-rs/canvas 0.1.100、sharp 0.35.5 產圖。遊戲和檢查指紋都不需要安裝這兩個繪圖套件。

```sh
node assets/ref/field-motion/bake.cjs horse --proof /tmp/horse
node assets/ref/field-motion/publish.cjs lost-courier-horse
node assets/ref/field-motion/publish.cjs --check
```

第一行用檔名，試作三種分別為 knight、horse、griffin。第二行用野外名單代號，可列多種，省略時會把全部重算。第三行核對圖檔和製作來源指紋，另比對身高、圖格清冊和打包路徑。修改製作工具要重算對應的圖，連同 motion-index.ndjson 和 sheet.ts 一起提交。原畫、動作與年代另依 art-review070 的流程看過再登記。

- `anchorX` 按視角填千分比，校準握矛、飄帶等偏心構圖。必要時以 `heightScale` 校正視角高度。右向原稿需填 `right: true`。
- `hidden` 將地面、屋簷等排除在動作外。`pad` 控制內切口下層延伸量，預設最多圖高的 3%。舊犁的 wheel 參數是輪面投影的寬高比和斜率。
- 上限每格寬 256，圖集不超過 2048。依原始身高和視角寬度選取樣尺寸，必要時以 maxTall 限制。每張目標 215,000 位元組，細節密集時保留畫質，驗收上限 250,000 位元組。
