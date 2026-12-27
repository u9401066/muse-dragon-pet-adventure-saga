# 灰河的新舊河道

王國全圖的「故道」和等高線圖的虛線都指向同一條舊河床。從舊渡口往南，先找東橋遺址，再看兩條線朝哪個方向出海。對照圖只畫當下看得到的河段。白霧裡看不見的線留白，不能從空白處推斷那裡沒有河。

## 舊地圖上的渡口

- 四年級〈[舊渡口的船停在草地上](../../../src/content/story/ch-g4-grass-boat.json)〉a04–a06 寫埃德在草上划船，槳碰到草尖，聽起來很像在划水。
- 五年級〈[河搬走了](../../../src/content/story/ch-g5-river-moved.json)〉a02 寫東橋斷成兩截，橋下只有石頭。p02 是羅恩家三代人刻的門板。393 年冬天畫圖的人親眼見過渡口，399 年繫船樁已離水太遠。402 年的大水讓從門走到水邊的距離一晚少了 300 步。407 年兩岸合力蓋橋。413 年 1 月 8 日，家人看到橋已斷，水也不在橋下了。春天，羅恩到上游才找到轉彎的河水。
- 門板記的是從同一扇門往東走到岸邊的步數。沒有每一步的長度，也沒有完整的歷年測量圖。虛線表示舊河床的大致位置，不能拿來量出門板上的步數，也不能把某一場大水當成橋斷的確切原因。

## 讀圖依據

[美國國家公園管理局的曲流圖解](https://www.nps.gov/articles/meandering-stream.htm)說明河彎外側容易沖刷、內側容易堆積的現象。這能解釋羅恩的沙溝示範。若要追查某一次改道，還得對照實地留下的痕跡和不同年代的紀錄。

臺灣的例子可從[國立臺灣歷史博物館](https://the.nmth.gov.tw/nmth/zh-tw/Special/SpecialDetail/1f317b78-c5dd-4ae3-bf83-65bfd7c585a7)看起。館址曾是臺江內海的一部分。[臺灣地景保育網](https://landscape.forest.gov.tw/Front/LandscapeNews/communication/Periodicals.aspx?id=7KShBTi6PLM%3D&Cn=22&Sn=160)記載 1823 年曾文溪改道，泥沙大量進入臺江，後續幾場風雨也加快了陸化。可以開啟[中央研究院臺灣百年歷史地圖](https://gissrv4.sinica.edu.tw/gis/twhgis/)，以相同地點為準，比較不同時期的水道。遊戲的年代與地理均屬虛構。

## 更新與驗證

- [製圖腳本](../../../scripts/maps/draw-kingdom.ts)保留原來的五段中點位移，以免共用亂數影響現河、橋和路。執行 `bun run scripts/maps/draw-kingdom.ts --old-river` 只印出供 [kingdom-shape.json](../../../src/content/maps/kingdom-shape.json) 的 `oldRiver` 點列，不寫檔，也不必載入城鎮圖章。
- [對照圖](../../../src/ui/river-history.ts)用行走引擎的 `dry.lines[0]` 與 `rivers.lines[1]`。調整後舊渡口和東橋遺址中心各距故道約 1.6、1.5 格。只有現行水域參與涉水判定。渡船和門板的提示各自等玩家讀完對應章節才顯示。
- 執行 `bun test ./assets/map/height074/history.smoke.ts`，核對製圖點列、兩站位置、穿過乾河床的道路、五階段退霧及章節提示。高程與道路縱坡另見 `terrain.smoke.ts`。調整故道後要一併重繪王國全圖和等高線圖。
