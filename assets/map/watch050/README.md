# 長明城外的山城與市集

![長明城出城實景](exit.jpg)

由左至右為 0.5.1 原景、本批出城、往石磨鎮走、夜晚回望城門。實景使用 Phaser 的地圖與隊伍，不含選單。

## 給 Claude

以 main 2869ea2b（0.5.1，已含 #139）為準。合併時請套用本目錄的補丁一次，把 country.ts 一併提交。石埕地面、夜燈和新圖都已放進分支，免重套舊版補丁。

```bash
git apply --check assets/map/watch050/world.patch
git apply assets/map/watch050/world.patch
bun run typecheck
bun test --timeout 60000 ./assets/map/{watch050,kingdom048,route-depth,daylight,living049}/*.smoke.ts ./assets/maps/{station-fit,grounding,turns}/*.smoke.ts ./assets/runtime/media.smoke.ts ./assets/runtime/capacity/*.smoke.ts ./tests/{realm,road,packs,zone}.smoke.ts
bun assets/runtime/capacity/audit.ts
bun run web
git add src/ui/world/country.ts
```

- 城門位置與隊伍比例沿用 0.5.1。鏡頭左右移動時，屋群最多平移 15 像素，遠山最多 32 像素。開啟減少動態時兩層固定。
- 臺灣杉與樟樹收住兩側山腳，石埕留出通道。八芒旗、守衛和柑橘攤只有景物與投影，不加入碰撞、互動或任務。
- 新圖集與城堡共用 map-realm-1。長明城內預先解碼，出城不等裝飾，遲到的圖淡入。解碼後單張 RGBA 約 2.69 MiB，沿用 6 MiB 閒置貼圖預算，進鎮清除。驗收照不載入遊戲。
- 驗收可從長明城出發，往石磨鎮走到看不見城門再折返，沿城牆繞到北面，切換夜晚後重新進城。請在手機上再看第一次出城、折返的流暢度和含選單的構圖。
