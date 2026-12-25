# 石磨鎮「磨坊的秤」

給 Claude、Muse 的接手說明。門外兩格分別保留秤具和側門的互動。

- `[4, 11]` 仍是 `big-scale`。查看前是麵粉袋與砝碼，完成後是收起的空盤。保留 `detail-big-scale` 原圖給書庫其他物件使用。
- `[4, 12]` 是 `mill-door`。磨坊已有屋身，用蘿絲的指路牌提示入口，保留原觸發格和室內地圖。
- 支線插圖放在此處供 Muse 接手，請 Claude 合併時一併移入場景目錄並重建索引。沿用 `d01` 取下砝碼、`d02` 希爾薇提示、`d03` 發現麵糰、`t01` 驗證一磅的順序。沒有增加對話頁或修改劇本。

```sh
git mv assets/ref/mill-weighing/q3-mill-scale--d01.webp assets/scenes/
bun run content
bun test ./assets/map/millstone/weighing.smoke.ts ./tests/packs.smoke.ts ./tests/trace.smoke.ts
bun run demo
```

移圖時請同步將下列紀錄加入美術清單。

| `scenes/q3-mill-scale--d01.webp` | 磨坊的秤，取下砝碼後右盤下沉 | 1080×720 WebP | 162888 | `16f9d6b6793d757e6ab7384db70003f47f854f3292669c2717b712e59cbf083d` | ImageGen 參照專案既有 t01 插圖製作，ImageMagick。 |
