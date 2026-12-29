# 小龍 RPG — 現成資料集/題庫/Repo 來源清單

整理日期：2026-12-24。目的：避免重複造輪子浪費 token。與 `../REFERENCES.md`（玩法/平台參考）互補，本檔專收**可直接取用的結構化資料與產生器**。授權欄位以搜尋當下公開標示為準，正式取用前逐一複查 LICENSE 原文。

## 一、課綱/領綱結構化資料

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 用途 |
|---|---|---|---|---|---|
| zetria-org/curriculum（台灣十二年國教資料集） | https://github.com/zetria-org/curriculum/blob/HEAD/README.md | 108 課綱各版本課本章節對照、文字版課綱與索引、課綱重點摘要、教學資源列表 | 文字/結構化檔案（適合 LLM 處理） | **MIT**（除非另註明；保留版權聲明即可商用/改作） | **直接用**：學科地圖與單元對照骨架，省去自己爬 PDF 整理 |
| 國教院課程綱要資料集（TAIDE 資料源） | 經政府開放資料/TAIDE 清單（搜尋「國教院課程綱要 十二年國教 資料集」） | 總綱＋各科目領綱共 110 筆、約 10MB | 文件 | 不受著作權保護（政府公告） | 直接用：領綱原文對照條目編號 |
| FW1201/tw-edu-skills | https://github.com/FW1201/tw-edu-skills | 台灣 K-12 教師 36 個 AI Skills，含課綱對應/課程地圖/評量命題的 schema 與範例 | Markdown + JSON schema + Python | 取用前查 LICENSE | 參考結構：命題 schema 與課綱回查流程 |
| cn-math-taxonomy（中國 K-12 知識圖譜） | https://www.itnotetk.com/2026/11/09/cn-math-taxonomy-knowledge-graph/ | 3,383 知識點、4,873 先修邊、數千題題庫，topics/dependencies/questions 三個 JSON | JSON | CC BY-NC 4.0（非商用）；內容 AI 生成未經教師審核 | 參考結構：先修 DAG 與適性診斷設計；課綱為中國版、題目不可直接用於台灣產品 |

## 二、國語文資料集（注音/國字/成語/辭典）

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 用途 |
|---|---|---|---|---|---|
| 教育部國語辭典公眾授權網 | https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/index.html | 重編國語辭典修訂本、簡編本、國語小字典、成語典（釋義/音讀/典故/例句） | xlsx（需轉 JSON） | **CC BY-ND 3.0 TW**：可商用、需標示、**禁止改作**（格式轉換可，文字內容不可改寫後散布） | 直接用（原樣呈現+標示）：成語典供成語題、簡編本供字詞注音；題目敘述自編、釋義引用原文 |
| g0v 萌典 moedict 系列 | https://github.com/g0v/moedict.tw | 教育部辭典完整詞條、發音清單、主題分類 dict-cat.json | JSON/txt | 程式 CC0-1.0；辭典內容 CC BY-ND 3.0 TW | 直接用：已整理好的 JSON，省轉檔工；注意內容授權同上 |
| wastu01/chinese_dictionary_collection | https://hackmd.io/@DCT/chinese_dictionary_collections | 萌典+教育部辭典彙整，附 xlsx→JSON 轉檔腳本與轉好 JSON | JSON | 依來源（CC BY-ND 3.0 TW 等） | 直接用：現成轉檔成果，查證後取用 |
| gitqwerty777/Chinese-Characters-Standards | https://github.com/gitqwerty777/Chinese-Characters-Standards | 教育部國字標準字體表：常用字 4,808、次常用 6,343、罕用/異體字，含注音/拼音/解釋 | JSON | 取用前查 LICENSE（資料源為教育部異體字字典） | 直接用/參考：國字分級（常用字表）對應年級識字量、注音查詢 |
| pwxcoo/chinese-xinhua | https://docsearch.algolia.com/mcp/docs/repo/pwxcoo/chinese-xinhua | 成語 31,648、詞語 264,334、漢字 16,142、歇後語 14,032（簡體為主） | JSON | 取用前查 LICENSE | 參考結構/備用：量大但簡體與用語差異，台灣國小需繁簡轉換與篩選，不建議直接用 |

## 三、英語字彙表

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 用途 |
|---|---|---|---|---|---|
| 108 課綱英語文領綱附錄五參考字彙表 | 國教署課綱專區 PDF（附錄五表一基本 1,200 字詞、表二其他常用 800 字、表三主題分類） | 約 2,000 字詞（基本 1,211 條）；國小畢業門檻約 300 字 | PDF（需自行整理成 JSON） | 政府公告文件 | **直接用**：英語區字彙範圍的權威依據；注意坊間流傳版與現行版差約 ±60 字，以官方附錄為準 |
| 整理版 1200 字表（附中譯/Excel/CSV） | https://americanenglish.com.tw/moe-1200-words-guide/ | 1,211 條逐條核對版，附 PDF/Excel/CSV 下載 | xlsx/csv | 免費下載，授權未明示 | 參考/省工：中譯與主題分類可參考，正式字表回官方附錄核對，勿整包複製其編輯成果 |
| Cool English 酷英網（教育部委辦） | 教育部國教署委辦平台（搜尋 Cool English 酷英網） | 國中小聽說讀寫/字彙文法/遊戲，字彙對應課綱字表 | 平台 | 平台內容 | 參考結構：字彙分級與遊戲化呈現 |

## 四、數學題目產生器（程式產生、免題庫）

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 用途 |
|---|---|---|---|---|---|
| ArtemZhyto/math-tasks-generator | https://@github.com/ArtemZhyto/math-tasks-generator | TypeScript 函式庫：四則運算、分數、小數、周長、單位換算，變數約束+自動答案+自動產生選擇題選項 | TS | **Apache-2.0** | **直接用**：與我們 TS 全棧同語言，數學計算題無限產生，省大量出題 token |
| prasannassp/mathgenerator | https://github.com/prasannassp/mathgenerator | 40+ 種產生器（四則、LCM、面積、代數等） | Python | **MIT** | 參考結構：產生器清單與參數設計，移植 TS 或挑國小適用項 |
| namishu/arithmetic | https://@github.com/namishu/arithmetic | 68 級整數/分數/小數四則（含缺數題、括號、混合運算），可固定種子 | Python | **MIT**（產生之題目可自由使用/販售） | 參考結構：難度分級設計對應年級 |
| januschung/math-worksheet-generator | https://github.com/januschung/math-worksheet-generator | 基本四則練習卷產生 | Python | GPL-2.0 | 僅參考概念，程式不併入（copyleft） |
| 中文國小數學文字問題語料庫（中研院） | https://www.iis.sinica.edu.tw/papers/ma/20261-F.pdf | 台灣三家出版社授權之國小數學應用題，依年級分層、XML 標註 | XML | 學術研究授權（出版社授權提供） | 不可用於產品；僅參考應用題題型分類 |

## 五、題庫/教材資料集與 OER

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 用途 |
|---|---|---|---|---|---|
| kentxchang-goedutw/KentQuiz_game（好學小學堂） | https://github.com/kentxchang-goedutw/KentQuiz_game | 答題闖關遊戲+題庫系統，內建 6 份範例題庫（國語/數學/自然/社會/生活/台灣文化各 30 題）+題庫資料夾範例（五下社會、六年級自然、五年級數學分數 CSV） | HTML/CSV/JSON 匯入匯出 | 取用前查 LICENSE（題目自述原創） | 參考結構：題庫 CSV/JSON 格式、題庫組合比例出題、AI 出題提示詞流程 |
| 均一教育平台課程內容 | https://taiwanlens.dream-coders.com/tool/junyi-academy | 國小至高中對應 108 課綱影片+互動習題+評量 | 平台 | **CC BY-NC-SA 3.0 TW**：非商用、標示、相同方式分享 | 條件式可用：若產品非商用且願 SA 釋出可改作；商用則不可。先確認產品定位再決定 |
| 教育大市集（教育部） | https://copeneduc.org/oers/%e7%b6%90%e5%90%88%e8%b3%87%e6%ba%90/ | 全國 22 縣市+部屬機構資源逾 15 萬筆，國小至高中職考卷/學習單/簡報逾 11 萬筆 | 多格式 | 多為創用 CC，逐筆標示 | 直接用（逐筆查授權）：自然/社會學習單與考卷素材來源，篩 CC BY 或 BY-SA 者 |
| lianghsun/tw-textbook（Hugging Face） | https://huggingface.co/datasets/lianghsun/tw-textbook | 台灣國小至大專各科中文教育文本（志工筆記/講義改寫，非教科書原文） | HF dataset | CC BY-NC-SA 4.0 | 參考/生成素材：出題語料參考，非商用限制注意 |
| 因材網社會領域教案（教育大市集範例） | https://market.cloud.edu.tw/resources/web/1842780 | 國小社會高年級教案，含學習內容條目對照 | zip/web | CC BY-NC-ND 3.0 TW | 參考結構：條目對照寫法；ND 不可改作、NC 非商用 |

## 六、結論：最省 token 的取用策略

1. **課綱骨架**直接用 zetria-org/curriculum（MIT），不要自己解析領綱 PDF。
2. **國語**用教育部成語典/簡編本（CC BY-ND，原樣引用+標示）＋國字標準字體表分級，不自建辭典。
3. **英語**字表以官方附錄五為準整理一次成 JSON，之後只查表。
4. **數學計算題**用產生器（TS 的 math-tasks-generator，Apache-2.0）無限產生，只自編應用題情境模板。
5. **自然/社會**題目素材從教育大市集篩 CC BY/BY-SA 逐筆取用改編；均一內容有 NC-SA 限制，產品若商用避開。
6. 真正需要自編的只剩：應用題情境、閱讀理解短文、Boss 綜合題組——token 花在刀口上。

## 七、三、五年級進階與英文學科補充（2026-12-24 增補）

小孩為國小三年級與五年級，題目需較難並含英文。國小英語課綱門檻：畢業聽說讀應用 300 字、拼寫 180 字；1200 基本字彙為國中小範圍，五年級可往 800 常用字與 CEFR A1–A2 延伸。

| 名稱 | 連結 | 內容規模 | 格式 | 授權 | 年級涵蓋 | 用途 |
|---|---|---|---|---|---|---|
| HowWeiChi-app/JuanGo | https://github.com/HowWeiChi-app/JuanGo | words.json 10,492 字含分級/例句/相似字，含教育部國中小 1200 基本字彙標記 | JSON | 程式 PolyForm Noncommercial；字表依原授權（教育部附錄五） | 國小–高中 | **直接用字表標記**：1200 字已整理成 JSON 省轉檔；程式不可商用不併入 |
| skywind3000/ECDICT | https://github.com/skywind3000/ECDICT | 英漢辭典 340 萬+詞條，音標/詞性/詞頻/詞形變化/考試標籤 | CSV/SQLite | **MIT** | 全齡（以詞頻篩 A1–A2） | **直接用**：1200/800 字表補中文釋義、音標、詞形變化（過去式/複數）出文法題，簡體釋義需轉繁篩選 |
| amirj4m/openjam | https://github.com/amirj4m/openjam | 英文單字資料庫，CEFR 分級/詞頻/主題/例句，目標 3 萬字 | JSON/SQL/API | **MIT**（含資料） | CEFR A1–C2 | 直接用：CEFR 分級對照年級難度（三年級 A1、五年級 A1–A2），例句出題 |
| cagoooo/Word-Wiz-Kids | https://github.com/cagoooo/Word-Wiz-Kids | 國小英語單字平台，CSV 匯入、聽力測驗、錯題本 | Web/CSV | 取用前查 LICENSE（阿凱老師工具多為 MIT） | 國小 3–6 | 參考結構：聽力題型與 CSV 單字格式 |
| cagoooo/pirls-questioncraft | https://cagoooo.github.io/Akai/tool/4/ | PIRLS 四層次閱讀理解出題（訊息提取/直接推論/詮釋整合/評估批判），依年級改寫文章 | Web/Next.js | 取用前查 LICENSE | 國小 3–6 | 參考結構：五年級閱讀 Boss 題組的四層次配比與解析寫法 |
| openai/grade-school-math（GSM8K） | https://huggingface.co/datasets/openai/gsm8k | 8.5K 國小數學應用題（英文、多步驟推理） | JSONL | **MIT** | 國小高年級程度 | 直接用/改編：五年級進階應用題與 Boss 題，翻譯改寫成繁中情境；三年級挑單步驟題 |
| SVAMP / MAWPS | https://github.com/LYH-YF/MWPToolkit | SVAMP 1,000 題、MAWPS 1,921 題數學文字題 | JSON | MIT | 國小 | 直接用/改編：三年級應用題變式（換數字/換問法）產生器種子 |
| ASDiv（中研院） | 經 ThoughtSource 整合 | 國小各主題數學題，標年級/運算/解析 | JSON | CC BY-NC 4.0 | 國小 1–6 分級 | 條件式：非商用可用，年級標籤最完整；商用避開 |
| zzqlwh/quanlan（全览数学） | https://github.com/zzqlwh/quanlan | 1–6 年級 1,712 題、428 知識點、基礎/標準/挑戰三級 | Web | All Rights Reserved（題目） | 國小 1–6（中國人教版） | 僅參考結構：三級難度配比與知識點圖譜，題目不可複製 |
| 數學腦開發中（wuzongzhan） | https://wuzongzhan.github.io/courses/elementary/ | 台灣康軒/南一/翰林三版單元對照，小三–小六每單元 11–16 題、一題多解 | Web | 未明示 | 國小 3–6 | 參考結構：三、五年級單元清單與進階題型（一題多解）對照課本進度，題目自編 |

### 三、五年級取用策略
1. **英文**：JuanGo 的 1200 字 JSON 為底 + ECDICT 補釋義音標詞形 + openjam CEFR 分級定難度；三年級鎖基本字彙前段與自然發音，五年級加 800 常用字、過去式/比較級等文法題。
2. **數學進階**：GSM8K 改編供五年級多步驟應用題，SVAMP 變式供三年級；計算題仍用產生器。
3. **國語閱讀**：PIRLS 四層次配比出五年級閱讀題組，成語典供進階成語題。
4. 授權地雷：ASDiv NC、quanlan 版權保留、JuanGo 程式非商用——只取資料/結構不複製題目程式。

## 八、可重用資源查證（2026-12-24 第二次增補）

**取用順序（主人指示：結構化題庫優先）**：① 授權明確、已是 JSON/CSV/Parquet 的題庫 → ② 程式出題器
→ ③ 取得授權後的其他結構化題庫 → ④ 自編。匯入一律保留來源、原始 id 與授權，先標 `draft`，
校對答案與年級後才改 `published`；殘卷閱讀題與劇情綁定，仍須自編。

以下授權是直接讀原始頁面的結果；「未標示」代表沒看到 LICENSE，依著作權法預設**不可取用**，須先取得作者同意。

### 題庫

| 名稱 | 連結 | 內容 | 授權（查證結果） | 用途 |
|---|---|---|---|---|
| 縣市學生學習能力檢測（國立臺中教育大學） | https://saaassessment.ntcu.edu.tw/ExamReleases | 106、108–115 年題本，三、五年級共 49 份（國 18、數 18、英 9、自 4）；抽查 3 份為每份 25–30 題，PDF 題本＋xlsx 答案，免登入 | 頁面**未標示授權**，僅有 © 臺中教育大學。著作權法第 9 條第 1 項第 5 款排除「依法令舉行之各類考試試題」，但本檢測是否適用須向主辦單位確認 | 現在：難度與題型基準，不收錄原題。確認後：可考慮收錄 |
| congcong-school（台灣版） | https://github.com/ismylofe/congcong-school | 台灣版只有三上數學 9 單元 124 題（JSON，四級難度）；三上國語尚未有內容 | **MIT**；README 自述題目全部原創 | **已匯入** `data/questions/math-grade3-congcong.json`：逐題讀過並以程式驗算；難度 4 併入 3；授權全文在 `data/licenses/`，打包時收進網站的 `licenses.txt`。**同 repo 其餘數百檔簡體題庫不可用**：對應大陸教科書，部分依課本 OCR 出題，MIT 不涵蓋教材權利，課綱也不同 |
| classroom-hub | https://github.com/chrisyeh891216-ui/classroom-hub | 1–6 年級國英數社自 2,617 題，JSON，附 108 課綱代碼，無解析 | **未標示**；程式註解自述「自原創」，提交紀錄為與 Claude 協作產生。五年級約 198 題出自「1F library」，原始來源不明且無法逐題辨識 | **主人 2026-12-24 指示使用**；**已匯入**三、五年級 891 題（`data/questions/*-hub.json`）：不看原答案重新解題，894 題答案全部一致，補寫解析後上架；二、四、六年級待輪到該區時匯入。作者若有異議即下架 |
| taiwan-exam-bank | https://github.com/sancola1219-collab/taiwan-exam-bank | 國小三至六年級國英數社自 624 題、國一 7 科 216 題，JSON，**每題附詳解** | **未標示**；README 自述教師原創，規範明文禁止抄襲試題與課文 | **主人 2026-12-24 同意使用，已匯入** 526 題（`data/questions/*-teb.json`）：先不看答案獨立作答，528 題全部一致，再逐題校對解析；修訂 60 題，2 題保留未收 |
| 國教院數學素養試題（第一期，2020） | https://www.naer.edu.tw/upload/1/10/doc/2687/數學-「素養導向試題研發人才培訓計畫（第一期）」數學科試題研發成果.pdf | 約 38 個生活情境題組，多數為五年級，附評分說明；PDF、多為非選擇題 | 文件內載明 **CC 姓名標示-非商業性-相同方式分享**（優先於官網的資料開放宣告） | 本遊戲免費時可改寫為五年級情境題；須獨立檔案、標示出處、同授權釋出 |
| 國教院官網其他文件 | https://www.naer.edu.tw/PageDoc?fid=324 | 政府網站資料開放宣告 | 允許無償重製、改作、再授權，須註明出處；**個別文件另有聲明者從其聲明**（例：多份教師培訓簡報為「非商業性、禁止改作」） | 逐份確認後使用 |
| TASA 範例試題（國教院） | https://tasal.naer.edu.tw/dsa/dsa | 國小國語、數學、英語、自然、社會部分釋出題，PDF | 尚未確認（本環境連不上該站） | 待確認 |
| 四年級國語學力檢測整理 | https://github.com/floralinlolo-max/xueli-chinese-g4 | 110–115 年官方題本 180 題，JSON，解析為 AI 整理 | 整理者未標示授權；試題本身見上列學力檢測的著作權說明，選文可能另有著作權 | 待確認學力檢測可用後，四年級國語優先 |
| 國中教育會考歷屆試題 | https://cap.rcpet.edu.tw/examination.html | 107–115 年官方題本 | 智慧局簡報把依《國民小學及國民中學成績評量準則》舉行的試題列為不受著作權保護，但提醒應向主管機關確認；題中引用的文章、圖片可能另有權利 | 九年級程度，國一只能挑選，非優先 |
| yuhuanstudio/gsm8k_zhtw | https://huggingface.co/datasets/yuhuanstudio/gsm8k_zhtw | GSM8K 繁中機器翻譯 | Apache-2.0 | 譯文生硬（同一人名前後不一、用美元），只當改寫底稿 |
| TIMSS／PIRLS 公開題 | https://www.sec.ntnu.edu.tw/ 、https://cacler.hku.hk/hk/content/basic/5675 | 四年級科學、閱讀 | IEA 保留權利，用於評量或教材須事先取得許可 | 只當難度參考 |
| 不採用 | sanguo-learning-tactics（明文不轉授權）、renmei-grade5-review 與 grade4-exam（綁定課文或含出版社題庫）、mathtest（臺南市檢測，題目為圖片） | — | — | — |
| learning-island-grade3 | https://github.com/SinLiongToo/learning-island-grade3 | 三至九年級，README 自述三年級逾千題 | **未標示** | 須先請作者授權 |
| KentQuiz_game | https://github.com/kentxchang-goedutw/KentQuiz_game | 內建 180 題範例與匯入格式 | **未標示** | 僅參考結構 |
| GSM8K | https://huggingface.co/datasets/openai/gsm8k | 英文數學應用題 | **MIT** | 五年級應用題改寫 |
| ARC（AI2） | https://huggingface.co/datasets/allenai/ai2_arc | 英文自然科選擇題 7,787 題，未標年級 | **CC BY-SA 4.0**（改作須同授權釋出） | 自然科改寫，須獨立檔案並標示授權 |
| TMMLU+ | https://huggingface.co/datasets/ikala/tmmluplus | 繁中評測題 | MIT，但子集名稱沒有國小級別 | 不採用 |
| 全國中小學題庫網 | https://data.gov.tw/dataset/29027 | 段考卷 | 網站已關閉、資料集下架 | 不採用 |

更正：第一節 zetria-org/curriculum 授權確為 MIT，但頂層的課本單元對照只有國中與高中，未見國小；國小仍以領綱文件為準。

### 遊戲程式

| 名稱 | 連結 | 可重用部分 | 授權 |
|---|---|---|---|
| phaserjs/template-react-ts | https://github.com/phaserjs/template-react-ts | Phaser 4 + React 19 橋接（`PhaserGame.tsx`、`EventBus.ts`）；不要帶入會對外連線的 `log.js` | MIT |
| rexrainbow/phaser3-rex-notes | https://github.com/rexrainbow/phaser3-rex-notes | Phaser 外掛集（搖桿等，Phaser 4 相容性待實測） | MIT |
| studyquest | https://github.com/youseftahboub/studyquest | 走地圖、NPC、答題戰鬥、Leitner 錯題間隔複習 | MIT |
| battlemath | https://github.com/JesseRWeigel/battlemath | 四則題目產生、適性難度、逐步提示 | MIT |
| math-tasks-generator | https://github.com/ArtemZhyto/math-tasks-generator | TS 數學出題器（分數、單位、選項） | Apache-2.0 |
| mathemagicum | https://github.com/ivankovic/mathemagicum | 7–12 歲數學 RPG，僅參考玩法 | PolyForm Noncommercial；美術 CC BY-NC-ND |
| quotientquest、math-quest-game、idiom-rpg | https://github.com/jesse-spevack/quotientquest 、https://github.com/jhzymkx/math-quest-game 、https://github.com/lulumiaw/idiom-rpg | 僅參考玩法 | **未標示** |

### 字型、圖示、聲音

| 名稱 | 連結 | 用途 | 授權 |
|---|---|---|---|
| 字嗨注音 bpmfvs | https://github.com/ButTaiwan/bpmfvs | 注音字型，支援破音字 | 程式 Apache-2.0；字型 README 寫「OTF 1.1」，下載時以隨附授權檔為準 |
| game-icons.net | https://game-icons.net/about.html | 技能、道具圖示 | CC BY 3.0（須標示作者） |
| Kenney 音效包 | https://kenney.nl/assets | 介面、RPG 音效與短樂句 | 第三方頁面標 CC0；官網無法讀取，下載時以包內 License 檔為準 |
| 教育部辭典公眾授權網 | https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/index.html | 成語典、簡編本、小字典 | CC BY-ND 3.0 TW（可商用、不可改作）。使用說明整份原文與授權全文在 `data/licenses/`（`moe-*-terms.txt`、`cc-by-nd-3.0-tw.txt`） |

## 九、課綱與劇情對照表用到的官方來源（2026-12-25）

`docs/curriculum-map.md` 與 `data/curriculum-map.json` 的代碼，都在下列領綱 PDF 裡逐條找到。摘要是自己寫的，不是原文。

總目錄：https://www.naer.edu.tw/PageSyllabus?fid=52 （國家教育研究院，十二年國民基本教育課程綱要）

| 名稱 | 連結 | 用途 |
|---|---|---|
| 國語文 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/806/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E5%AD%B8%E6%A0%A1(%E8%AA%9E%E6%96%87%E9%A0%98%E5%9F%9F%E2%94%80%E5%9C%8B%E8%AA%9E%E6%96%87).pdf>) | 代碼、學習階段 |
| 英語文 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/812/(%E7%99%BC%E5%B8%83%E7%89%88)%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E5%AD%B8%E6%A0%A1-%E8%AA%9E%E6%96%87%E9%A0%98%E5%9F%9F-%E8%8B%B1%E8%AA%9E%E6%96%87%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81.pdf>) | 代碼、學習階段 |
| 健康與體育 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/814/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E5%AD%B8%E6%A0%A1-%E5%81%A5%E5%BA%B7%E8%88%87%E9%AB%94%E8%82%B2%E9%A0%98%E5%9F%9F.pdf>) | 代碼、學習階段 |
| 數學 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/815/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E5%AD%B8%E6%A0%A1-%E6%95%B8%E5%AD%B8%E9%A0%98%E5%9F%9F.pdf>) | 逐年代碼（N、S、R、D、G、A） |
| 綜合活動 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/817/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E6%A0%A1-%E7%B6%9C%E5%90%88%E6%B4%BB%E5%8B%95%E9%A0%98%E5%9F%9F.pdf>) | 代碼、學習階段 |
| 藝術 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/818/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E6%A0%A1-%E8%97%9D%E8%A1%93%E9%A0%98%E5%9F%9F.pdf>) | 代碼、學習階段 |
| 社會 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/819/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E6%A0%A1-%E7%A4%BE%E6%9C%83%E9%A0%98%E5%9F%9F.pdf>) | 代碼、學習階段 |
| 自然科學 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/820/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E5%9C%8B%E6%B0%91%E4%B8%AD%E5%B0%8F%E5%AD%B8%E6%9A%A8%E6%99%AE%E9%80%9A%E5%9E%8B%E9%AB%98%E7%B4%9A%E4%B8%AD%E7%AD%89%E6%A0%A1-%E8%87%AA%E7%84%B6%E7%A7%91%E5%AD%B8%E9%A0%98%E5%9F%9F.pdf>) | 代碼、學習階段 |
| 閩南語文 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/1278/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E8%AA%9E%E6%96%87%E9%A0%98%E5%9F%9F-%E6%9C%AC%E5%9C%9F%E8%AA%9E%E6%96%87(%E9%96%A9%E5%8D%97%E8%AA%9E%E6%96%87)-%E7%99%BC%E5%B8%83%E7%89%88.pdf>) | 代碼、學習階段 |
| 客語文 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/1280/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E8%AA%9E%E6%96%87%E9%A0%98%E5%9F%9F-%E6%9C%AC%E5%9C%9F%E8%AA%9E%E6%96%87(%E5%AE%A2%E8%AA%9E%E6%96%87)-%E7%99%BC%E5%B8%83%E7%89%88.pdf>) | 代碼、學習階段 |
| 原住民族語文 | [領綱 PDF](<https://www.naer.edu.tw/upload/1/16/doc/1282/%E5%8D%81%E4%BA%8C%E5%B9%B4%E5%9C%8B%E6%B0%91%E5%9F%BA%E6%9C%AC%E6%95%99%E8%82%B2%E8%AA%B2%E7%A8%8B%E7%B6%B1%E8%A6%81%E8%AA%9E%E6%96%87%E9%A0%98%E5%9F%9F-%E6%9C%AC%E5%9C%9F%E8%AA%9E%E6%96%87(%E5%8E%9F%E4%BD%8F%E6%B0%91%E6%97%8F%E8%AA%9E%E6%96%87)-%E7%99%BC%E5%B8%83%E7%89%88.pdf>) | 代碼、學習階段 |

- 連結於 2026-12-25 實測可開；若日後失效，從總目錄點進各領域即可。
- **使用條件**：課程綱要由教育部發布，屬著作權法第 9 條的法律、命令或公文，不得為著作權標的；引用時註明出處。網站的版面、圖片與其他文章不在此列。

| 名稱 | 連結 | 用途 | 使用條件 |
|---|---|---|---|
| 彰化縣國中小課程計畫（114 學年度） | https://www.curriculum.chc.edu.tw/years/114/plans | 統計康軒、南一、翰林三個版本的數學、自然科學、社會在上、下學期各教哪些代碼 | 各校文件，未標示授權。**只取「哪個學期教」這個事實**，不轉載內文、題目與圖表，也不保留檔案 |
| zetria-org/curriculum | https://github.com/zetria-org/curriculum | 國中各版本章節順序，用來估計國一的學期 | MIT（同第一節） |

限制：計畫樣本裡，三年級與六年級數學沒有翰林版；部分南一版社會計畫沒有列代碼。遇到版本不一致，對照表寫「各版本不同」。

## 十、四、六年級與國一出題程式的查證來源（2026-12-26）

題目、句子和卡片都是自寫，下列來源只用來核對事實，沒有轉載文字。

| 名稱 | 連結 | 核對什麼 |
|---|---|---|
| 教育部《重編國語辭典修訂本》（經萌典查詢） | https://www.moedict.tw/ | 國語題的詞目、注音、部首、成語 |
| 原住民族委員會「原住民族 16 族簡介」 | https://www.cip.gov.tw/zh-tw/tribe/grid-list/index.html | 各族的祭典、居住地與文化 |
| 交通部觀光署「原住民慶典」 | https://www.taiwan.net.tw/m1.aspx?sNo=0001023 | 戰祭、打耳祭、矮靈祭 |
| 全國法規資料庫《中華民國憲法》 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=A0000001 | 五院的職權 |
| 監察院出版品 | https://www.cy.gov.tw/ | 彈劾、糾正、審計 |
| 臺中市文化資產處考古資料 | https://www.tchac.taichung.gov.tw/ | 牛罵頭、營埔、番仔園文化 |
| 國立自然科學博物館館訊 | https://libknowledge.nmns.edu.tw/ | 史前文化的分期 |
| 世界衛生組織、聯合國體系介紹 | https://www.who.int/about 、https://www.un.org/about-us/un-system | 國際組織的總部 |
| 無國界醫生 | https://msf.hk/en/about-us/who-we-are/history-milestones | 成立的年份 |
| 行政院「國情簡介：土地」 | https://www.ey.gov.tw/state/4447F4A951A1EC45/52515c49-bcc0-45f5-bd5f-78c22c9d3f45 | 山脈與主峰 |

## 十一、四、六年級與國一動手題和知識卡的查證來源（2026-12-26）

動手題的步驟、年代、配對（`src/engine/hands-tables467.ts`）和第二批知識卡都是自寫，下列來源只用來核對事實，沒有轉載文字。

### 動手題

| 名稱 | 連結 | 核對什麼 |
|---|---|---|
| 中華民國政府入口網「History」年表 | https://www.taiwan.gov.tw/content_3.php | 1624、1626、1642、1662、1885、1895、1912、1945、1947、1949、1971、1979、1987、1996、2000、2002 年的大事 |
| 國立臺灣圖書館館訊〈從瑯嶠禁地到設縣治理〉 | https://www.ntl.edu.tw/public/Attachment/551910444895.pdf | 牡丹社事件（1874） |
| 國立臺灣歷史博物館「臺南文史研究資料庫」 | https://tainanstudy.nmth.gov.tw/ | 朱一貴事件（1721）、林爽文事件（1786）、西來庵事件（1915） |
| 國立臺灣圖書館〈霧社事件九十周年〉、〈日治時期的讀報社〉 | https://wwwacc.ntl.edu.tw/public/Attachment/0112013474327.pdf 、https://www.ntl.edu.tw/public/Attachment/512910162679.pdf | 霧社事件（1930）、臺灣文化協會（1921） |
| 國立臺灣歷史博物館線上博物館「臺灣史上首次選舉」 | https://the.nmth.gov.tw/nmth/zh-tw/Item/Detail/dfcfc427-f9af-4477-bae2-60a78c8602dd | 1935 年第一次地方選舉 |
| 國家文化記憶庫「臺灣縱貫鐵路興築歷程」 | https://tcmb.culture.tw/zh-tw/detail?id=236232&indexCode=Culture_Event | 縱貫鐵路 1908 年全線通車 |
| 國家文化記憶庫「舊台北鐵路局」 | https://tcmb.culture.tw/zh-tw/detail?indexCode=online_metadata&id=146676 | 清朝的鐵路 1893 年到新竹 |
| 交通部高速公路局歷史專區 | https://www.freeway.gov.tw/Publish.aspx?cnid=3005 | 第一條高速公路 1978 年全線通車 |
| 全國法規資料庫《消費者保護法》第 43、44 條 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001 | 先向店家申訴，再找消保官，最後申請調解 |
| 全國法規資料庫《兒童權利公約》 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=Y0000062 | 兒童的權利 |
| 經濟部地質調查及礦業管理中心「地方特色地質網：離島」 | https://twgeoref.gsmma.gov.tw/GeoWeb/cp.do?kt=2748 | 各離島的位置與成因 |

### 知識卡

四、六年級與國一的自然、社會各加了一到兩類「特徵卡」。每一類的 `source` 欄也寫了出處；來源沒講、或說法不一的特徵一律填「不確定」，不會拿來出題。

| 名稱 | 連結 | 核對什麼 |
|---|---|---|
| 農業知識入口網「水生植物主題館」 | https://kmweb.moa.gov.tw/subject/subject.php?id=16865 、https://kmweb.moa.gov.tw/subject/subject.php?id=16866 | 挺水、浮葉、沉水、漂浮的分法；荷花、睡蓮、布袋蓮、大萍是外來種 |
| 農業知識入口網〈臺灣水生植物〉 | https://kmweb.moa.gov.tw/theme_data.php?theme=news&sub_theme=variety&id=54306 | 臺灣萍蓬草、青萍、槐葉蘋的生活方式 |
| 林業試驗所〈臺灣的原生種：臺灣萍蓬草〉、臺北植物園「芡」 | https://www.tfri.gov.tw/News_Content.aspx?n=7747&s=1902 、https://tpbg.tfri.gov.tw/mobile/plant.php?rid=666 | 萍蓬草是原生種（不再寫特有種）、芡實的葉與花 |
| 國立自然科學博物館館訊第 289 期、臺南區農業改良場〈菱角栽培〉 | https://libknowledge.nmns.edu.tw/nmns/lib/PDF/100/289/a-2.pdf 、https://book.tndais.gov.tw/Brochure/tech79.htm | 漂浮的蕨類、菱角葉柄的氣囊 |
| 國立自然科學博物館昆蟲展示與學習手冊、農業知識入口網 | http://web2.nmns.edu.tw/Exhibits/88/Bug/bugcolor1-2.html 、https://dobug.nmns.edu.tw/repos/4/data/files/C02-008.pdf 、https://kmweb.moa.gov.tw/subject/subject.php?id=7719 、https://kmweb.moa.gov.tw/subject/subject.php?id=65701 | 昆蟲的口器、有沒有蛹 |
| 科技大觀園〈動物的變態〉 | https://scitechvista.nat.gov.tw/Article/C000009/detail?ID=8f06be38-ab83-41f7-964f-23041238f1be | 昆蟲與兩生類的變態 |
| 農業部《陸域保育類野生動物名錄》修正對照表 | https://www.moa.gov.tw/redirect_files.php?id=25681 | 哪些動物是保育類 |
| 臺北市立動物園動物圖鑑、林業及自然保育署保育專題與山林悠遊網 | https://www.zoo.gov.taipei/ 、https://conservation.forest.gov.tw/File.aspx?fno=61732 、https://conservation.forest.gov.tw/File.aspx?fno=61736 、https://recreation.forest.gov.tw/Forest/RA?typ_id=0200002 | 特有種（攀蜥、樹蛙、藍鵲、帝雉、獼猴） |
| 臺北市生物多樣性資料庫「外來種」 | https://biodiv.gov.taipei/BiodivIntro/ExoticSpecies | 外來動物 |
| 中央氣象署數位科普網 | https://edu.cwa.gov.tw/PopularScience/wt/wt_7.html 、https://edu.cwa.gov.tw/PopularScience/wt/wt_37.html | 雨量筒、風速計、風向計（箭頭指向風吹來的方向） |
| 國立科學工藝博物館「生命科學概念」、臺大科學教育發展中心〈棘皮動物門〉 | https://biotech.nstm.gov.tw/LifeScienceConcept/BeginningC/Beginning04.htm 、https://highscope.ch.ntu.edu.tw/wordpress/?p=59299 | 動物的分門與特徵 |
| 雪霸國家公園「臺灣櫻花鉤吻鮭」、水產試驗所、科技大觀園〈探索海洋生物〉 | https://salmon.spnp.gov.tw/fish-fishfile-intro04.html 、https://www.tfrin.gov.tw/theme_data.php?theme=epaper_data&sub_theme=G&id=418 、https://scitechvista.nat.gov.tw/Article/C000003/detail?ID=8e8a59c9-a4fa-4af9-9ca4-2e7b218d86d8 | 魚和海膽的體外受精與變態 |
| 海洋委員會《海龜保育計畫》、教育百科「鴨嘴獸」 | https://www.oca.gov.tw/userfiles/A47020000A/files/1130524%E6%B5%B7%E9%BE%9C%E4%BF%9D%E8%82%B2%E8%A8%88%E7%95%AB(%E6%A0%B8%E5%AE%9A%E7%89%88).pdf 、https://pedia.cloud.edu.tw/Entry/Detail/?title=鴨嘴獸 | 綠蠵龜上岸產卵、鴨嘴獸卵生又哺乳 |
| 交通部觀光署景點介紹 | https://www.taiwan.net.tw/ | 二沙灣砲臺、安平古堡、艋舺與鹿港龍山寺、彰化與臺南孔子廟的位置與年代 |
| 國家文化記憶庫、國家文化資產網 | https://tcmb.culture.tw/ 、https://nchdb.boch.gov.tw/ | 紅毛城、北門、朝天宮、霧峰林家、臺中火車站等的年代與用途 |
| 臺南市、桃園市、高雄市、澎湖縣的文化局資料 | https://historic.tainan.gov.tw/ 、https://culture.tycg.gov.tw/ 、https://www.penghu.gov.tw/ebook/07/files/basic-html/page14.html | 億載金城、赤嵌樓、李騰芳古宅、鳳山縣舊城、澎湖天后宮、西嶼西臺 |
| 外交部「國家與地區」 | https://www.mofa.gov.tw/CountryAreaInfo.aspx?casn=5&n=5&sms=33 | 二十八國的位置、語言與人口（2026-12-26 查閱） |
| 經濟部地質調查及礦業管理中心「地方特色地質網：離島」與地質新聞 | https://twgeoref.gsmma.gov.tw/GeoWeb/cp.do?kt=2748 、https://twgeoref.gsmma.gov.tw/GipOpenWeb/wSite/ct?xItem=148205&ctNode=1407&mp=6 | 離島的成因、龜山島是活火山 |
| 蘭陽博物館〈龜山社島社區〉 | https://www.lym.gov.tw/ch/education/learning-source/Community-Tour-Guide/ | 龜山島居民遷到本島 |
| 交通部《交通年鑑》112 年民用航空篇 | https://www.motc.gov.tw/ch/app/yearbook/doc?id=21&year=112&module=directory&detailNo=2&serno=10031&type=s | 哪些離島有載客的機場 |
| 水利署「中央管及跨省市河川基本資料」、「讓我們看河去」 | https://www.wra.gov.tw/cp.aspx?n=3164 、https://www.wra.gov.tw/cp.aspx?n=3291 | 十四條河的長度、流域面積、發源地與出海口 |
| 國立自然科學博物館館訊（蠶的一生） | https://libknowledge.nmns.edu.tw/nmns/upload/lib/000005740/209000c/2.pdf | 蠶蛾有蛹的時期（12-26 補查，搜尋摘要核對） |
| 新北市輔導團教案（昆蟲的成長） | https://lgt.ntpc.edu.tw/TeachPlanFile_Upload/2022/plan/470_plan.pdf | 螞蟻、蜜蜂都經過卵、幼蟲、蛹、成蟲（12-26 補查，搜尋摘要核對） |
| FAO AGRIS：疣尾蝎虎雌性儲存精子的研究 | https://agris.fao.org/search/zh/records/65de3c4e4c5aef494fdb1fe9 | 壁虎體內受精、產卵，一次一到兩顆（12-26 補查，搜尋摘要核對） |
