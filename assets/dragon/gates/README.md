# 交班 Claude｜主線點燈與進化

依分工只交補丁。合併這個分支不會自動改動遊戲，請在專案根目錄套用並提交變更。

```sh
git apply --check assets/dragon/gates/gates.patch && git apply assets/dragon/gates/gates.patch
bun run content
bun run typecheck
bun test ./tests/hearts.smoke.ts ./tests/save.smoke.ts ./tests/architecture.smoke.ts ./tests/packs.smoke.ts ./tests/quest.smoke.ts
```

## 判定

- WORLD §8、SPEC §2.2 以同年級的地點計燈。SPEC 中「對證勝利」按地點主線結案解讀。現行腳本的單場勝利、第一幕、序章、支線、路邊故事與塔底試煉不各自點燈。
- `bun run content` 從已出版的城鎮章回與四個後續主線任務產生地點、年級與合法結局清單。五幕都有結局才算一盞，任何結局皆可。重玩、換結局不疊加。缺幕的地點先不收錄。以後若主線改為其他幕數或獨立塔主戰，請一併調整 `scripts/list-content.ts`。
- 讀檔、完成結局、切換年級都重算。進化時再核對劇情紀錄，避免誤用快取。舊檔只有總數、無法辨識地點的部分，保存在原年級的 `lampBase`。取舊數與可查地點數的較大值，可能要再完成一個地點才會超出舊數。新檔沒有這筆保底。
- 開門仍需同科 30 題、正確率六成。保留舊檔剛好達標的氣息，避免下一題答錯收回。蓋章沿用 `trials[氣息].won` 和 `last`，第三層才入帳，每門每日一顆。這次驗證結算，不另做蓋章介面或調整戰鬥。
- 進化先驗條件、心石種類、數量、外觀，再扣石。三、五年級各有三地，完成一地可達青年龍的燈數，三地可達成年龍的燈數。**新檔還無法靠正式內容取得五盞燈**。古龍仍需 80 級、五種心石各一、同級五盞燈與親密 100。後續各級還需補足兩地，不跨級借燈。
