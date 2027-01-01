# 野外分肢試作

在各自的 .cjs 用 module.exports={id:'straw-guard', rig(view,t){ return [ ... ]; }}。view 為 'side'、'front'、'back'，side 使用完整原畫 blank 的原方向（面朝左），其餘使用 views/id.webp 等寬左右兩半，左正右背。每個視角先按 alpha >= 18 裁到最小外框，外框左上 (0,0)，右下 (1000,1000)。t 為一圈步距 0..1，八幀，0 是站相，0.25 和 0.75 交替跨步。

每個部位是一個物件 {name:'左蹄',poly:[x,y, x,y, x,y, ...],pivot:[x,y],angle,dx,dy,z,parent}。poly 為裁切多邊形，pivot 為轉軸，angle 順時針度數，dx,dy 為同座標位移。選填 parent 設為另一個部位 name 串接關節。z 小於 0 在本體後，大於 0 在前，預設 1。部位互相重疊處依陣列**排在前面優先取得**，故下腿先於大腿。未指定的原畫像素保留作為中央身軀。生成器自動延伸關節邊緣，避免小縫。擺幅請克制，動作要看得出換腳。避免身體整張拉伸，不用自己處理身體整體起伏。遊戲已提供方向、地表對位、翻面與陰影。

會在同目錄提供 node bake.cjs knight --proof /workspace/fauna0812/knight，輸出單張預覽 jpg。進度另告知。製作端使用 Node 與 @napi-rs/canvas，遊戲沒有新增依賴。
