# 遠方的回音

## 交班 Claude

請沿用正式結局，校訂 `echoes.ts` 中每個物件的短句，接續議題 #31。主線、支線、拾物和原本的對話仍先處理。走到當地看完最後一句，才在該存檔記下回音。手札只揭示有變化的地點，讀完才顯示對應信物和內容。同地可按「帶我去看看」，沿用小地圖的尋路。兩條回程必須先聽過去程才會出現。

合併後套用一次。若晝夜已經接線，也可直接套用。

```sh
git apply --check assets/map/memory/memory.patch
git apply assets/map/memory/memory.patch
bun run typecheck
bun test ./assets/map/memory/echoes.smoke.ts ./tests/{quest,zone,architecture,packs,wording}.smoke.ts
bun run demo
```

存檔沿用 `progress.story` 和 `progress.flags`。回音只讀正式結局，回訪地區也要完成當地第一章。沒有跨檔共用狀態，沒有補選、重發獎勵或新存檔欄位。舊存檔可直接回訪。回音代號會寫進已讀旗標，請保持穩定。若劇本替換了結局代號，一起更新對照和已讀轉換。

## 例子

石磨鎮和三燈港都過關後，到石磨鎮屋簷下的木桌旁看燈或船鐘。重開同一存檔後，信物還在，手札可重讀。另可完成石磨鎮分餅支線，到旅店看窗下的木欄杆，再回鎮找湯瑪。若他有任務優先接任務。

## 逐條校稿

| 回音 | 來源 | 結局代號 | 回訪地點 | 人或物 |
|---|---|---|---|---|
| count | 牆上的數字 `ch-g3-millstone-wall` | seventy-six、fourth-count | 三燈港 | 疊起來的木箱 `crates` |
| bowl | 第五個碗 `ch-g3-harbor-bowl` | lamp-at-door、dinner-at-pier | 石磨鎮 | 屋簷下的木桌 `count-desk` |
| road | 少一支的路標 `ch-g3-missing-sign` | sixth-sign、sign-by-window | 風鈴哨塔 | 指路的石頭 `post-stone` |
| chime | 第十一個風鈴 `ch-g3-eleventh-chime` | tap-for-eleven、cup-and-note | 岔路旅店 | 路標 `post` |
| guest | 從不寫「出」的人 `ch-g3-never-out` | tea-first、griffin-first | 長明城 | 水井 `city-well` |
| share | 八塊還是八戶 `q3-eight-homes` | count-them-in、just-knocking | 岔路旅店 | 窗下的木欄杆 `window-bench` |
| return-basket | 八塊還是八戶 `q3-eight-homes` | count-them-in、just-knocking | 石磨鎮 | 湯瑪 `thomas` |
| fourth | 第四聲鐘 `q3-fourth-bell` | bell-soup、bell-barrels | 東境哨站 | 石桌 `stone-table` |
| horse | 信使馬的第一趟差事 `q3-first-errand` | say-the-place、knows-the-road | 三燈港 | 漢克 `hank` |
| ribbon | 從頭數到第十一響 `m3-eleventh-ring` | ribbon-cut、ribbon-untied、ribbon-loosened | 東境哨站 | 軍旗 `post-flag` |
| edge | 四件小事 `m3-four-small-things` | edge-sign、edge-bell | 長明城 | 早課的鐘 `bell` |
| cuts | 第四十一頁 `ch-g5-silent-granary` | five-cuts、cold-soup | 雷痕崖 | 崖邊的石椅 `cliff-seat` |
| slip | 刮掉的一行 `ch-g5-cliff-line` | empty-box、eleventh-slip | 無聲穀窖 | 倉門簿 `door-book` |
| words | 少了一個字 `ch-g5-missing-word` | held-lamp、waste-basket | 回頭礁 | 西岸的舊燈架 `west-lamp` |
| tide | 退潮以後 `ch-g5-low-tide` | sat-all-night、read-it-to-me | 封印書庫 | 會漏字的老樹 `reading-tree` |
| river | 河搬走了 `ch-g5-river-moved` | ten-years-only、ask-the-riverside | 回頭礁 | 停石號 `stop-boat` |
| ladles | 三支勺子 `q5-three-ladles` | fifteen-lines、ask-first | 東橋遺址 | 沒有水的渡船 `dry-ferry` |
| dog | 國王退休 `q5-king-retires` | rule-crossed、rule-answered | 回頭礁 | 老狗 `old-dog` |
| card | 幼龍的借書證 `q5-dragon-card` | honest-form、new-question | 長明城 | 布告板 `board` |
| write | 龍寫的第一個字 `q5-dragon-writes` | kept-close、twelve-sheets | 雷痕崖 | 路口的木板 `forecast-board` |
| rest | 牠還扛著 `m5-still-holding` | all-twelve-read、soup-first | 無聲穀窖 | 看門人的石墩 `keeper-seat` |
| back-to-bridge | 牠還扛著 `m5-still-holding` | all-twelve-read、soup-first | 東橋遺址 | 路口的提燈架 `board-lantern` |
| winter | 同一個冬天 `m5-same-winter` | what-happened-next、one-more-bowl | 長明城 | 布蘭 `bran` |
