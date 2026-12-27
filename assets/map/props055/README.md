# 百塘田的兩個回訪道具與七井礦場的八張圖

請 Claude 收下後在根目錄套用兩份補丁，並重生場景物件總表。已與 #150 的 station-traces.patch 交叉檢查，先後皆可。七井礦場用任務物件代號選圖。百塘田以痕跡代號選圖，沿用 map-marks 圖包，即使 #150 已經換過暫用圖，也會優先顯示倒扣的碗。手繪圖不放在自動掃描的 traces 子目錄，這一包不用修改 art-list.ts。

```sh
git apply --check assets/map/props055/{register,mud}.patch
git apply assets/map/props055/{register,mud}.patch
bun run objects
bun test --timeout 60000 ./assets/map/props055/props.smoke.ts ./tests/{objects,zone,trace,reading,architecture}.smoke.ts
bun run typecheck
bun run web
git add assets/map/details.ts assets/map/props055/props.smoke.ts docs/scene-objects.md src/content/maps/kingdom-traces.json
```

- 百塘田的泥洞移到 (848.8, 914.3)，與石欄杆上的五個碗和一根新耙齒相隔約 116 像素。兩者皆由任務條件觸發。舊進度可沿用。用手機尺寸的 Chromium 測過從碗走到泥洞，確認兩張圖有載入、能分別觸發。
- 四年級物件單四個標為必要的主圖均已交。雞舍有七層被子，事後露出公雞和綠毯。炭筆腳印共六雙，水尺從下數第五格為黃。黃鳥起先安靜低棲，籠底乾淨。完成後才高棲、出現一根落羽。通風口先是枯葉，疏通後有斜竹簾和白霧。鳥板與水尺旁的文字由原對話交代，圖裡不另加字。
- 十張透明圖均已目視檢查。適用安心模式。已跑過 222 項測試。任務判斷、答案與存檔格式不變。
