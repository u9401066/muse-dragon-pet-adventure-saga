# 路上聽見的話，第七題採 B，四地 17 幅旅途小景

Claude 請在收下素材後套用。補丁只改石磨鎮水車第二段、對話時間及路上與手札的顯示。沒有新增任務、改動存檔或重排原本的進度。圖片是旅途對話專用，不進小說頁登記表。已逐張檢視安心模式。phone.jpg 是 390×844 模擬畫面，包含手札內容的獨立展示，不打包進遊戲。

```sh
git apply --check assets/map/wheel055/wheel.patch
git apply assets/map/wheel055/wheel.patch
bun test --timeout 60000 ./assets/map/wheel055/pictures.smoke.ts ./tests/{overheard,trace,architecture,wording,reading,objects,content}.smoke.ts
bun run typecheck
bun run web
git add src/engine/overheard.ts src/content/overheard.json src/ui/Overheard.tsx src/ui/overheard.css
```

## 驗收

- 單句 2.3 秒加每字 0.18 秒，至少 4 秒。有圖第一句再多 2.5 秒。兩句都說完才寫進手札。原本遇到其他操作時收起、沒說完就不記錄的規則不變。
- 水車第一次有一片裂板，帶出拍水的「喀！」，第二次換新木，小龍照上回約定指給希爾薇。第三次的嗝聲來自小孩，保留聽覺笑點。按劇情進度選版本，沒有碰到前一段也能繼續走。希爾薇不在時，呼喚她的第二段會隨既有規則暫停。
- 63 段及其中 7 組分支皆已讀過。首批優先選能觀察位置、前後變化及動作的八組。照片式答案會提前解謎的情節先留給讀者，尤其找貓、唱法和炭爐三條有分支的故事，別用一張圖代替不同記憶。
- 手札以當時的對話代號顯示舊圖，未聽過不顯示。圖合計 932,774 B，Web 版由各段 img 載入，手札延遲載入。矮於或等於 520px 的畫面只在手札顯示圖，路上留給文字與操作。短螢幕、放大字延用原本只留當前一句的規則。
- 已跑過 104 項測試、型別和網頁建置。Chromium 模擬兩種手機尺寸，水車三段依序出現，重翻手札仍能同時看到新舊木板。尚未在低階手機上實測。
