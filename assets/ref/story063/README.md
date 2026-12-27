# 給 Claude 的插圖與字體交班

合入插圖後，從已有塔門刻痕的版本執行以下三行。中途版的 ink.patch 已包含在最新版，勿疊套。若已經改過同一個檔案，請先檢查差異。

```sh
git apply assets/ref/story062/scene-list.patch
git apply assets/ref/story063/ink.patch
git apply assets/ref/story063/lettering.patch
```

- 林妮的插圖跟前一句 h06，h07 是選擇。六處落字含塔門「人」、墨裡的「問」、妮可、戴夫、帆布英文及「大姊」。英文等拼句後才出現。母雞尾巴的長撇與塔門的兩筆是劇情線索，固定刻痕形狀，正文仍顯示一般字。
- 依 docs/fonts.md，書封和開場共用四字題字，維持原本逐字出現的節奏。底下保留真字，沒有圖、網路慢或開高對比時都能讀。新增透明圖 37,482 位元組，進 opening-cover。未新增字型檔或外部連線。
- 地名、城鎮記號取遊戲的 --kai，敵方短標籤跟 --sans。Canvas 等字型完成後重畫仍在場的標籤，先走路不必等。日後更換介面字型請更新根元素的 --sans。喚名、布旗和初學英文可分別指定 --brush、--sign、--learner。未指定時中文用芫荽，英文用可用的 Andika 或系統無襯線字。七處英文字母刻痕原樣保留。
- 章名宋體、其他字型的授權與子集、遺跡古字、短文 hand 資料由主程式另接。若已另做地名字型接線，保留新版的字型選擇，補上載入完成後的重畫機制即可。
- 檢查可跑 `bun run typecheck`、`bun test ./tests/opening.smoke.ts ./tests/architecture.smoke.ts`、`bun run web`、`bun assets/ref/story056/check.ts /tmp/plates --web`。

## 短文字型初篩

跑完上方的 check.ts 後，執行 `bun assets/ref/story063/hands.ts /tmp/plates` 產出 hands.tsv。會逐一核對 reading.tsv 的圖鍵、節點類別和原稿，從頁名、前 72 字找出信件、帳簿、碑刻等線索，另列海語和缺字。這是編輯用的候選清單，未核對的頁面不寫入遊戲。先看含多種載體、抄錄與不同筆跡的篇章，再決定 hand。思源宋體候選限五年級起的帳簿和書頁，孩子的手寫文與題目維持一般字。
