# 行囊裡的兩種手藝

給 Claude 的接手說明。主人希望裝備透過劇情或任務取得。這包有新圖、裝備內容、穿戴和互動，正式來源與相關台詞留給 Claude。

| 裝備 | 取得情境建議 | 行囊裡能做的事 |
| --- | --- | --- |
| 分穀戒 `grain-share-ring` | 石磨鎮，分完麥餅還記得最後一個孩子 | 三年級先讀分數，自己取餅再對照兩份。五年級用不同切法分出等量的餅。共四組 |
| 稜線引路墜 `ridge-wayfinder` | 銀脊山，在起霧前帶迷路的人回旅店 | 三年級辨方位、繞山壁。五年級另從每格代表的公尺數算路程，繞遠也按實際格數。共三張小圖 |

兩件都給希爾薇，戒指多 3% 作答時間，飾品多 3% 探路範圍，沿用既有上限。附加能力可依平衡微調。收在行囊或穿在身上都可以試，練習不計時、不扣物品、不記答題成績，也不改變幼龍的進化條件。小圖是手藝練習，沒有移動地圖上的玩家。

## 接進主線

1. 合併後在專案根目錄執行下列指令。補丁只包住物品明細，其他物品維持原版。若同時合併其他物品圖，用 `bun run content` 重新整理自動產生的 `src/ui/art-list.ts`。
2. 選定有關聯的劇情或任務，在 `src/content/finds.json` 的 `endings` 對應章節或任務代號的陣列中**追加**上表的物品代號，保留原獎勵。也可改由該篇每條結局的 `rewards` 各給同一件，兩種方式擇一。既有 `apply` 只在首次完成時發放。若選了已有玩家通關的章節，請另安排尚未做過的任務或補領方案，重讀舊結局不會發放。
3. 取得對話可引導孩子從行囊點選新裝備，試「一起分麥餅」或「循著紅針走」。正式劇情由 Claude 撰寫。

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
