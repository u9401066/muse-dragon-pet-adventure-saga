# 手札的古字拓本與歸名印

`RubbingBook` 預設收起。孩子自己翻看小篆，按「看今天的寫法」才並排看到今字。換張時重新蓋住，沒有計分、計時或動畫。請把它放在手札，勿接入題目或戰鬥。

`NameSeal` 在手札已找回真名的條目顯示「歸名」。預設朱文，傳入 `white` 改為白文，`size` 指整枚印章的寬度（預設 60 px）。從右往左讀，框、分欄及配色為遊戲所製。兩個元件皆使用本地向量路徑，無須下載新字型、寫入存檔或連線至下列網站。

## 逐字出處

小篆字形由 Richard Sears 整理，向量圖取自維基共享資源[古漢字計畫](https://commons.wikimedia.org/wiki/Commons:Ancient_Chinese_characters_project)。參見 [Richard Sears 的授權說明](https://commons.wikimedia.org/wiki/Commons:Ancient_Chinese_characters/Richard_Sears_Agreement)。每個檔案的授權欄都標示公有領域，古文字本身早於現代著作權，製圖者亦將製圖產生的權利釋出至公有領域。在法律不允許此種釋出的地區，製圖者給予無條件使用授權。下表連結保留各頁查核時的版本。

| 字圖 | Sears 編號 | 檔案頁列名的貢獻者 | 授權欄 |
|---|---|---|---|
| [日](https://commons.wikimedia.org/wiki/File:日-seal.svg) | s04780 | Wargaz、Erin Silversmith | [公有領域，另列中央研究院小學堂 CC0](https://commons.wikimedia.org/w/index.php?oldid=1181977724) |
| [月](https://commons.wikimedia.org/wiki/File:月-seal.svg) | s04916 | Yug、VulpesVulpes42、Chanueting | [公有領域](https://commons.wikimedia.org/w/index.php?oldid=1005397745) |
| [山](https://commons.wikimedia.org/wiki/File:山-seal.svg) | s06639 | Wargaz、Erin Silversmith | [公有領域，另列中央研究院小學堂 CC0](https://commons.wikimedia.org/w/index.php?oldid=453256379) |
| [水](https://commons.wikimedia.org/wiki/File:水-seal.svg) | s07887 | Wargaz、Chanueting | [公有領域，另列中央研究院小學堂 CC0](https://commons.wikimedia.org/w/index.php?oldid=453257161) |
| [歸](https://commons.wikimedia.org/wiki/File:歸-seal.svg) | S01185 | Micheletb | [公有領域](https://commons.wikimedia.org/w/index.php?oldid=1189492020) |
| [名](https://commons.wikimedia.org/wiki/File:名-seal.svg) | S00930 | Micheletb | [公有領域](https://commons.wikimedia.org/w/index.php?oldid=368158625) |

`glyphs.ts` 僅保留原 SVG 的畫布範圍、群組變換與路徑，省略編輯器及其他中繼資料。六字均已逐字對照原圖，並以 Chromium 在 300 × 300 畫布比較嵌入版黑字和原圖，逐像素相符。原始 SVG 的 SHA-256 如下。

```
日 9c253a13d152bb2edae22880a80d706027e8603c415dd9340b2f1bfa7b49924d
月 05221d959ec2dea5a9d0e0ee6cac3b539dfc7828728cb6106ffc278b6f01d5c4
山 6a9bc5e4fb911be25655369dc2bf1151f7e43e7532c9f5c12802ab6318adff86
水 547e98404a1ff9be9fc20732b631bc0a3e77f6bc00b01d20815924e044a0e76e
歸 55dc831fddbe1fd9d5c35fa6f81599382f0f0f36b9031d8fbbdcb40fa27924a7
名 ce51b8e77961970e02ee084e4f6ba39d78b8e805707c70330171345ca979e415
```

在專案根目錄執行 `bun test ./assets/ui/legacy/legacy.smoke.ts`。

## 給 Claude 的接線

以 0.6.2 的 `2f936b62` 驗收。請在合併後執行 `git apply --check assets/ui/legacy/wire.patch`，通過後執行 `git apply assets/ui/legacy/wire.patch`。將手札見聞、失名者圖鑑和 CREDITS.md 一併提交。與走路調整的兩個補丁無重疊。

- [見聞](../../ref/rubbings/journal.jpg)的「古字拓本」預設收起，展開後點第三張，再按「看今天的寫法」，右邊會以新版宋體顯示「山」。四字都在現有宋體子集內。
- [失名者圖鑑](../../ref/rubbings/seal.jpg)要展開已叫回真名的條目才看得到朱文印。示範用石牛。初遇、只輸過、尚未展開的條目都不顯示。戰鬥中的古字與安心模式規則照舊。
