# 十三種路砧材料與九款當地食物

這批 22 張透明圖各為 256×256，供「行囊、路砧、龍巢與商店」使用。主線尚未分包時單檔上傳會超出試玩頁保留額度，故先放在不上傳的參考圖區。請 Claude 先合入 `agent/codex/goods-packs` 並依 `assets/items/icons/README.md` 套用接點，接著在專案根目錄執行下列指令。

```sh
bun assets/ref/item-staging/install.ts
bun run typecheck
bun test ./tests/content.smoke.ts ./tests/finds.smoke.ts ./tests/reading.smoke.ts ./tests/packs.smoke.ts
```

腳本會核對 SHA-256、把圖複製至 `assets/items/`、補各物品的 `art`、將本目錄的清單併入 `assets/MANIFEST.md`，再執行 `bun run content`。腳本可重跑。合併時請連同這些變更與自動產生的 `src/ui/art-list.ts` 一起提交。

## 給 Claude 的資料對照

- 三包的 10、11 兩格均為復名材料。岔路旅店為信使馬、酒杯小妖，雷痕崖為石堆犬、雷鳥，封印書庫為書蠹、鎖鏈書。
- 分工單指定 13 種對手，三包總表共 6 格掉落。其餘 7 種暫列 `items.json` 共用候選，保留原本的第 12 格給尋得物。對應石像鬼、魔導書頁、寶箱怪、船首塞壬像、空盔甲、墨漬鬼影、補網蟹。所有掉落按 `finds.foes` 綁定，沿用既有鍛造與每日練習規則。
- 每包第 13 至 15 格按總表定價，餵食效果沿用無聲穀窖三檔。岔路旅店向櫃檯購買，雷痕崖及封印書庫向芬恩購買。井水搓搓凍、爐灰蜜根、迎風米絲湯參照 `docs/taiwan-notes.md` 的愛玉、番薯與風乾米粉。
