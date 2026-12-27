# 城鎮巡路與落腳 0.6.6

基準 19ac1c05。請 Claude 合併後另外套用並提交 src。這批可獨立套用，亦已測試先套 #176 → #177 → #178，再套本包的順序。程式檔分屬不同人，僅合這個分支不會改到遊戲。

```sh
git apply --check assets/ref/folkstep066/wire.patch
git apply assets/ref/folkstep066/wire.patch
bun assets/ref/folkstep066/census.ts > /tmp/town-npc.tsv
bun test ./tests/gait.smoke.ts ./assets/map/folk066/patrol.smoke.ts
bun run web
```

## 怎麼算

掃過 src/content 下有 at 的 npc，590 筆擺位、541 個不同代號、419 種顯示名稱。不同人可同名，同一人可以換代號，以上都不能當作劇中總人口。城鎮與室內共有 38 個代號有巡路，出現在 22 張城鎮圖，依 bodyOf 的實際選圖共用 27 套。下表的「原有」只代表原先能進步伐分支，不保證腳點吻合。其餘包含原地轉身及手勢，沒有額外替他們加路線。王國小站常駐人物、戰鬥對手和跟隨隊伍屬於其他系統。

## 驗收

- 23 位原先只能旋轉整張立牌，新增 21 套步幅設定。其餘 15 位一起調整。保留既有正、側、背素材，按衣襬、鞋距和比例產生各 12 格，不另外下載 972 張圖片。第一次用到該方向才畫，模式分開，沿用原地區的紋理釋放流程。
- 遇牆依實際位移換方向及步伐。站定後落腳，保留朝向。無聲穀窖葛蘭、封印書庫貝絲回程原本會撞上鐵砧或門石，現在經原來的轉角不停留。玩家靠近、帶路、任務標記仍會讓人停步。系統偏好減少動態時照走，但去掉身體起伏與側晃。
- 依城鎮原始圖的主線前後兩種擺位，24、30、60、90、120 Hz 各走一次。葛蘭只在完成後出現，因此 375 圈。修正前 15 次沒到終點，修正後全部到達。未涵蓋所有支線同時生效的擺位。
- 使用瀏覽器讀入 81 個方向的實圖，兩模式共 1,944 格，逐格檢查內容、邊界與圖集大小。手機尺寸 Chromium 在石磨鎮先驗證任務目標停步，再於測試階段解除蘿絲和小布的任務標記驗證巡路。未在實體手機逐人試走。這是以現有立牌程式產生的步態，長裙和重疊的腳仍是近似動作。

## 巡路清單

| 地點 | 人物 | 代號 | 立牌 | 原有步伐 |
|---|---|---|---|---|
| 書塔 | 提水的小學徒 | apprentice-kid | npc-ochre | 有 |
| 雲上牧場 | 牧場的大嬸 | pasture-people | npc-apron | 有 |
| 雲上牧場 | 撿羊毛的女孩 | pasture-girl | npc-ochre | 有 |
| 岔路旅店 | 多恩 | dorn | npc-dorn | 缺 |
| 岔路旅店 | 瑪琳 | marin | npc-marin | 缺 |
| 東橋遺址 | 擺渡人 | ferryman | npc-ferryman | 缺 |
| 東橋遺址 | 哈爾 | hal | npc-dugan | 缺 |
| 東橋遺址 | 席拉 | sheila | npc-apron | 有 |
| 晚鐘號 | 老水手 | old-sailor | npc-shipwright | 有 |
| 長明塔 | 皮普 | pip-tower | npc-pip | 缺 |
| 長明城 | 茉莉 | molly | npc-molly | 缺 |
| 灰渡 | 埃德 | ed7 | npc-ruben | 缺 |
| 晚梨村 | 康拉 | conrad | npc-conrad | 缺 |
| 石磨鎮 | 蘿絲 | rose | npc-rose | 缺 |
| 石磨鎮 | 小布 | bram | npc-bram | 缺 |
| 舊渡口 | 來玩的牧場孩子 | pasture-visitor | npc-braid-girl | 缺 |
| 羊皮紙坊 | 海瑟 | hather | npc-apron | 有 |
| 羊皮紙坊 | 小學徒 | paper-boy | npc-bill | 缺 |
| 路塔 | 愛爾莎 | elsa | npc-apron | 有 |
| 路塔 | 踩石頭的女孩 | road-girl | npc-ochre | 有 |
| 衡塔 | 佩格 | peg | npc-apron | 有 |
| 衡塔 | 扛空袋子的叔叔 | yona-queue | npc-flax | 有 |
| 衡塔 | 排隊的小女孩 | queue-kid | npc-braid-girl | 缺 |
| 封印書庫 | 貝絲 | bess | npc-bess | 缺 |
| 七井礦場 | 赫姆 | hemm | npc-ewan | 缺 |
| 七井礦場 | 艾文 | evan | npc-anno | 有 |
| 七井礦場 | 數井的女孩 | counting-girl | npc-ochre | 有 |
| 無聲穀窖 | 葛蘭 | glenn | npc-glenn | 缺 |
| 無聲穀窖 | 米菈 | mira | npc-mira | 缺 |
| 星塔 | 賣熱栗子的女孩 | market-girl | npc-ochre | 有 |
| 三燈港 | 安諾 | arno | npc-anno | 有 |
| 雷痕崖 | 葛妲 | gerda | npc-shepherd | 缺 |
| 雷痕崖 | 妮莎 | nisha | npc-nisha | 缺 |
| 雷痕崖 | 席恩 | copyist | npc-cian | 缺 |
| 潮塔 | 拉斯 | las | npc-indigo | 有 |
| 潮塔 | 扛木頭的船工 | dock-man | npc-bruno | 缺 |
| 回頭礁 | 朵兒 | dorrie | npc-dorrie | 缺 |
| 回頭礁 | 比爾 | bill | npc-bill | 缺 |
