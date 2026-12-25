# 大地圖的十四處聚落

給 Claude 的接手說明。基準為 `c62d6eb`，套用後再建正式圖包。既有的石磨鎮與長明城只重壓 WebP，保留尺寸和入口。其餘十四處的圖名沿用，地圖鍵、門檻、燈位與圖包以 `streets.ts` 為準。

```sh
git apply --check assets/maps/boroughs/kingdom.patch
git apply assets/maps/boroughs/kingdom.patch
bun run typecheck
bun test ./assets/maps/boroughs/*.smoke.ts ./assets/maps/station-fit/*.smoke.ts ./tests/packs.smoke.ts
bun run demo
```

- 補丁連接 `country.ts` 與 `scripts/art-packs.ts`。主程式還沒接上時，部分地點仍使用舊的單棟房屋。各區沿用既有圖包，避開城內與城外同檔名的素材。
- 每公尺 32 世界像素，依主入口淨高 2 至 2.55 公尺計算屋群寬度。燭匠街量到懸燈下緣，無聲穀窖保留能過運糧車的雙扇門。各地依地表選用不同石色。
- 主入口、屋群、97 個光點一起縮放。玻璃匠村保留湖上棧橋停靠點，屋基退回乾岸。地圖目的地、路線、進城操作與存檔不變。五座塔、雷痕崖、東橋遺址、晚鐘號、回頭礁仍維持單一地標。
- 驗收時請看手機直幅下的屋頂、名牌和腳下，尤其是玻璃匠村的棧橋、雲上牧場的屋簷、三燈港的第三盞暗燈。石磨鎮內的秤具另見 `agent/codex/mill-weighing`。
