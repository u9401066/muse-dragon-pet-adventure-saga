# 隨身辭典與詞義核對

手札的「見聞」可以輸入字詞。文章中點虛線先看當頁解釋，按「查辭典」才開完整查詢。閱讀面板中一般正文可按住約半秒選詞，瀏覽器支援斷詞時會先選一個詞，仍可修改。按鈕、輸入欄、戰鬥和答題區不搶長按。圖片、畫布上的字和語音沒有可直接選取的文字。

## 三種資料分開維護

- 文章和劇情的 glossary 保存情境短解。word 是顯示詞頭，同頁長詞優先，英文整字比對，必要時在 termsIn 明列詞形。詞頭清冊按需載入，不提前顯示未讀劇情。
- words-index.json 只標記遊戲詞頭是否出現在教育部的文字資料。來源為[公眾授權網](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/index.html)的[簡編本](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_concised_download.html)與[重編本](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_reviseddict_download.html)文字檔，這一版均用 20260929。國語查詢優先簡編本。英文另查韋氏。沒有完整符合的詞頭只提供試查，確認離站才把選定詞頭帶入網址。詞頭相符不保證義項相符。
- words-senses.json 只登記逐條核對後的自撰淺釋、參考書別和原書字詞號。字詞號與網站網址的 ID 不相同。多義詞、虛構名稱和口語搭配保留語境。像杯子「倒扣」不能用考卷扣分的意思。未核對者不顯示通義。官方原文、試算表和錄音均不隨遊戲散布。

## 更新和複驗

1. 從上列兩頁下載文字壓縮檔，分別取試算表第一欄字詞名，去掉欄名，另存成 UTF-8 每行一詞。記錄版本日期。執行 `bun scripts/lexicon.ts --update 簡編詞頭.txt 重編詞頭.txt`，檢查收錄差異。
2. 執行 `bun scripts/lexicon.ts --report > /tmp/words.tsv`，依詞頭核對每段語意、書別和讀音。保留不同情境，原詞消失或書別有變化就複查字詞號。新淺釋用臺灣兒童看得懂的話寫。
3. 執行 `bun scripts/lexicon.ts` 查漏詞，再用 `bun scripts/check-note-art.ts /tmp/note-audit` 逐頁點開、收起、檢查配圖。候選插畫須看實圖確認，場景圖不能算作專屬手稿。
