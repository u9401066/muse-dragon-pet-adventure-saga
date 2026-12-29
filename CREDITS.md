# 來源與致謝

## 製作群

| 掛名 | 負責 |
|---|---|
| 高子平 | 作者。企劃、監製與世界觀定案 |
| Yui | 五年級。出點子、試玩 |
| yuki | 三年級。出點子、試玩 |
| Claude（Anthropic） | 程式、劇本、題庫與系統設計，維護 `main` |
| Codex（OpenAI） | 美術、戰鬥演出與商品 |
| Muse | 英文配音、實機測試、戰鬥平衡、支線插圖與 space 整合 |

> 不務正業的醫師工程師，透過 AI，終於有機會致敬劍灣的三位醫師前輩。——高子平

Claude、Codex、Muse 是 AI 協作者。名字與致敬的話由作者在 2026-12-27 親自指定。

| 內容 | 來源 | 說明 |
|---|---|---|
| 英文配音（`assets/voice/`） | Muse 內建的文字轉語音工具 | **AI 生成語音，不是真人聲音。** 聲線：希爾薇 Lily、旁白 TruthTeller、湯瑪 hubert、蘿絲 paloma、小布 chip、小龍 rumi（皆為 `avocado_v2`）。2026-12-25 由主人試聽選定並同意收入本專案。工具的使用條款網址待 Muse 補上 |
| 沒有錄音的英文台詞 | 玩家裝置內建的英文語音 | 只在播放時產生，不收進專案 |
| 音樂與音效 | 本專案原創 | 由程式即時合成，沒有第三方素材，見 [`docs/audio.md`](docs/audio.md) |
| 字型：正文 | 芫荽 Iansui（ButTaiwan） | SIL Open Font License 1.1；遊戲只收錄用到的字，以下各套相同 |
| 字型：書頁、署名、海語 | 思源宋體 Noto Serif TC、辰宇落雁體（王立宇、劉韋辰）、Great Vibes、Quintessential（Astigmatic）、昭源環方 Chiron GoRound TC | SIL Open Font License 1.1，授權全文在 [`src/ui/fonts/licenses`](src/ui/fonts/licenses) |
| 字型：介面、章名、喚名 | 粉圓 Huninn（justfont）、思源宋體 Noto Serif TC、正風毛筆 Masa Font（改作自青柳衡山的毛筆字） | SIL Open Font License 1.1，授權全文在 [`src/ui/fonts/licenses`](src/ui/fonts/licenses) |
| 字型：古字 | 霞鶩篆書 LXGW Seal、Noto Sans Runic、Uncial Antiqua、UnifrakturMaguntia | 同上 |
| 字型：隸書（名字石） | 中華民國教育部「教育部隸書」3.0 版 | 創用 CC 姓名標示－禁止改作 3.0 臺灣版。遊戲使用教育部提供的完整原檔，沒有縮小或改作；[下載處](https://language.moe.gov.tw/material/info?m=9fe3fb11-c3d5-41f2-b029-6d18a2c2fd0d)，授權說明在 [`src/ui/fonts/licenses/moe-li.txt`](src/ui/fonts/licenses/moe-li.txt) |
| 美術 | Codex 與 Muse 以 AI 繪圖工具製作 | 逐檔來源見 [`assets/MANIFEST.md`](assets/MANIFEST.md) |
| 劇本與閱讀題 | 本專案原創 | 引用的古典詩文為公版，出處寫在各檔的 `source` |
| 題庫 | 大部分自編；少數取自 MIT 授權的 congcong-school；約 1,400 題取自 classroom-hub 與 taiwan-exam-bank | **後面這兩份的原作者沒有標示授權**，原作者若有意見會撤下。逐份來源見 [`data/SOURCES.md`](data/SOURCES.md)，授權全文見 [`data/licenses`](data/licenses) |
| 國語題的查證 | 中華民國教育部（Ministry of Education, R.O.C.）《國語辭典簡編本》（2014_20260929）、《重編國語辭典修訂本》（2015_20260929）、《國語小字典》（2019_20260929）、《成語典》（2020_20260929） | 創用 CC 姓名標示－禁止改作 3.0 臺灣版。**只用來核對字音、部首和典故，沒有收錄辭典的條目。** 編號是 2026-12-29 官網上最新的版本，較早核對的題目當時沒有記下版本。教育部的使用說明和授權全文在 [`data/licenses`](data/licenses)，也收進網站的 `licenses.txt` |
| 手札小篆與歸名印 | 維基共享資源[古漢字計畫](https://commons.wikimedia.org/wiki/Commons:Ancient_Chinese_characters)《說文解字》字形 | 六字皆屬公有領域。感謝 Richard Sears、中央研究院與數位圖檔作者，詳見[逐字來源與署名](assets/ui/legacy/README.md) |
