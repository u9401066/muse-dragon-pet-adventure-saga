# 下學期支線的街景物件

分工單 29 列包含 19 列新物件、4 列沿用失名者和 6 位由人物組處理的角色。新物件各畫一張，另做石墩、麥稈棚、盔甲的完成版與單靴揭曉圖，加上三張人物後景，共 26 張。岔路旅店載入 16 張，封印書庫 10 張。

## 給 Claude 的接點

在專案根目錄執行下列指令。補丁只接上地區場景與說故事畫面，不改任務狀態、碰撞或地圖座標。

```sh
git apply --check assets/map/errands/wiring.patch
git apply assets/map/errands/wiring.patch
bun run content
bun run objects
bun run typecheck
bun test ./tests/objects.smoke.ts ./tests/zone.smoke.ts ./tests/packs.smoke.ts ./tests/content.smoke.ts ./tests/architecture.smoke.ts
```

- 瓊安、圖克、索恩在場時，才各自顯示書頁色的好運字條攤、樟樹下的灰馬和兩輪小墨車。西蒙、帕克、華特只用人物組的圖。三處後景的偏移量在 `stands.ts`。
- 〈鴨子不肯下水了〉的兩棵老樹人用原任務的前後代號，保留對話和光環。場景優先顯示專屬圖，避免被非同步載入的通用戰鬥圖蓋掉。
- 〈只有左腳的客人〉門口先是旅人的靴堆，直到 `c07` 敘事時才露出空的左腳接頭。若日後有正式章回插圖則優先顯示該圖。任務結束後門口的盔甲才穿好兩隻鐵靴。
- 〈過溪一根麥稈〉完成後，七塊石墩加上繩子，十六捆麥稈只餘五捆。印章告示依〈誰的印章〉保管單畫出圓錐、圓柱、六角柱、六角錐與三角柱。
- 四列共用原圖包含地名錄的鎖鏈書兩態、守椅子的盔甲兩態、河彎老樹人兩態與印章盒的寶箱怪。共七個物件代號，保留原本失名者的顯示方式。
