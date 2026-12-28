# 三燈港・上古望海鏡

**透鏡小註還沒接上，留給以後。** 現在遊戲裡只看得到 `hill.webp`（d18a 的插圖）和 `instrument.webp`（喚名那一頁）；`lenses.webp` 只有 `src/ui/LookoutSlip.tsx` 的 `LookoutSlip` 引用，而它沒有放進任何一頁。要接的話，照下面的設計。

〈不靠岸的船〉讀完後，手札的〈在海上等四十天〉底下多一張透鏡小註。展開才載入手稿，再展開重演才載入大圖。這份重演只供試看，沒有戰利品或存檔變更。由「望□鏡」配浪花紋找回「海」。未喚名看不到塔。成功會讓鏡片上的霧散去。若沒把塔移到正中間就放大，會看不到塔，可以縮回去重試。

## 給 Claude

- 正文和任務仍由 Claude 整合。可從 src/ui/LookoutSlip.tsx 引入 LookoutGlass，傳入 named（實際喚名成功旗標）和 onCall（進入既有喚名流程）。失敗或退出不能設為成功。手札的選字練習不能代替任務喚名。16、64 倍及名稱為演示用，畫面沒有按實際視角比例縮放。
- hill.webp 是西北丘的故事大圖，放在抵達瞭望臺的段落。請勿提前掛在港口借小鏡看羊的位置。instrument.webp 為透明物件，放在臺上時注意底座在圖寬約 44%、圖高約 99%，不要照圖寬中心壓影子。lenses.webp 是透鏡拆解手稿。前兩張已接進故事，第三張還沒有用到。使用位置、尺寸和雜湊列於本目錄的清冊。
- 只有眼前的古鏡會發熱。高倍率視野較窄，海霧和地球曲率照樣影響觀察。塔燈未亮，人影未動。港口販售的手持鏡、芬恩砸腳的小鏡和船上的鏡筒各自保留。十四年日誌第二年是船上看港口，毋須改成登丘。

## 透鏡小註查核

- [NASA 太空小站](https://spaceplace.nasa.gov/telescopes/en/) 的曲面玻璃聚光介紹。
- [折射式望遠鏡](https://en.wikipedia.org/wiki/Refracting_telescope) 的物鏡成像與目鏡放大。手稿只畫兩種鏡片，省略調焦和正像光路。
- [加熱環實例](https://www.celestron.com/products/dew-heater-ring-8in) 的加熱防露原理。實物用電，符文是故事設定。
- [NASA 觀測安全](https://science.nasa.gov/eclipses/safety/) 提醒不可把一般望遠鏡對準太陽。
| 檔案 | 用途 | 尺寸 | 位元組 | SHA-256 | 來源與授權 |
|---|---|---|---|---|---|
| hill.webp | 西北丘插圖 | 1080x720 | 185184 | 301b594208891d3d5ed9d61c42dd207a29b599cd52777caf43f535172e9aeec9 | OpenAI ImageGen 原創，ImageMagick 轉檔 |
| instrument.webp | 喚名石座 | 640x427 | 56592 | 0ad0a4ff4a8f7c4bc4f8e3bd624105f60b3929870a64a9692b9c42f655d7035f | OpenAI ImageGen 原創，ImageMagick 轉檔 |
| lenses.webp | 透鏡小註 | 960x640 | 40920 | 9093cadb04c38ed6f54dbcbf66cd1ed1ae55e01a09ffa4776434b27a8ff5b058 | OpenAI ImageGen 原創，ImageMagick 轉檔 |
