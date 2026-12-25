# C3 長明城立牌交接

基於 `025debd`。合入素材後，請 Claude 在專案根目錄執行以下兩行，以啟用序章新圖。

```sh
git apply --check assets/map/everlight.patch
git apply assets/map/everlight.patch
```

- 三張皆以底部中央 97% 對齊，縮放 0.25。長明塔正門留窄縫，塔頂另有光暈。三件只在出場區域載入，保留原程式繪製的備援。
- `everlight.json` 將學徒庭的 `sprite` 改為 `school`，門口與事件位置不變。
- `ZoneScene.ts` 讓長明城戶外的背景向北多畫兩排山壁地色，鏡頭略向上，避免任務提示遮住塔燈。道路、碰撞、可走區域與存檔座標維持原狀。
- 驗收時用手機直式走向北方，塔燈應在任務框下緣露出。再由帶路進學徒庭，確認左側是書牌尖窗、右側是木鐘架，並能往返教室。
