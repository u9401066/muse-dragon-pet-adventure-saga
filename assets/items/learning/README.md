# 行囊裡的兩種手藝

主線已於 e864c5a 在三個正式結局給出裝備，請勿重複加入其他獎勵表。這包交付新圖、裝備內容、穿戴與手藝互動。

| 裝備 | 主線取得方式 | 行囊裡能做的事 |
| --- | --- | --- |
| 分穀戒 `grain-share-ring` | 石磨鎮《希爾薇的第一條麵包》結局「兩倍大」 | 三年級先讀分數，自己取餅再對照兩份。五年級用不同切法分出等量的餅。共四組 |
| 稜線引路墜 `ridge-wayfinder` | 銀脊山脈長路第 10 個路口《一座山，三個名字》的兩種結局都會給 | 三年級辨方位、繞山壁。五年級另從每格代表的公尺數算路程，繞遠也按實際格數。共三張小圖 |

兩件都給希爾薇，戒指多 3% 作答時間，飾品多 3% 探路範圍，沿用既有上限。附加能力可依平衡微調。收在行囊或穿在身上都可以試，練習不計時、不扣物品、不記答題成績，也不改變幼龍的進化條件。小圖是手藝練習，沒有移動地圖上的玩家。

## 接進主線

1. 合併後在專案根目錄執行下列指令。補丁只包住物品明細，其他物品維持原版。若同時合併其他物品圖，用 `bun run content` 重新整理自動產生的 `src/ui/art-list.ts`。
2. 正式來源為 `q3-first-loaf`、`w5-three-names-one-peak` 結局的 `rewards`。既有 `apply` 只在首次完成時發放。舊存檔若已完成任務，重讀也拿不到這兩件。建議由 Claude 安排原場景補領，檢查對應任務已完成且缺少該件，僅補發那件裝備。
3. 取得後從行囊點選裝備，試「一起分麥餅」或「循著紅針走」。

```sh
git apply --check assets/items/learning/bag.patch
git apply assets/items/learning/bag.patch
bun run typecheck
bun test ./assets/items/learning/practice.smoke.ts ./tests/finds.smoke.ts ./tests/duel.smoke.ts
bun run demo
```

## 在本機試玩

用分包版 `dist/game/` 的本機 HTTP 網址開一個**全新的瀏覽器測試環境**，勿連接正式存檔。以下開發指令只在本機產生三年級和五年級假存檔，供開發工具匯入。沒有測試開關進正式版。

```sh
bun -e 'import {defaultSave} from "./src/save/types.ts"; for (const grade of [3,5]) { const s=defaultSave("測試冒險者",grade); s.inventory.push({item:"grain-share-ring",count:1},{item:"ridge-wayfinder",count:1}); s.player.mapPos={zone:"millstone",at:[408,1080]}; await Bun.write("dist/gear-"+grade+".json",JSON.stringify(s)); }'
```

在瀏覽器開發工具的本機儲存空間中，用兩個空欄位 `dragon-book-1` 與 `dragon-book-2` 分別貼入上述兩個 JSON 檔內容。重新整理後分別選書，進場開行囊。

- 先取太少按「比一比」，觀察提示，補足後確認兩排等長，再試下一條。
- 穿上引路墜，從飾品格開啟。試著往西越界、往北撞山，再繞開。五年級在旅店先填偏小的距離，接著按實際格數換算，看看能否換下一條路。
- 試脫下、穿回、開其他物品，以及進出練習，確認物品和金幣沒有變化。

擴充時在 `Practice.tsx` 的 `lessons` 登記物品代號、標題和操作元件，用年級、輪次和下一輪回呼帶動練習。涉及獎勵或存檔時須另走正式結算。
