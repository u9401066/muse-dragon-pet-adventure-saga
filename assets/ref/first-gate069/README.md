# 長明城的旅伴與出城時機

請 Claude 套用 `wire.patch` 並提交其中的 src 和 tests。單獨合併這個美術參考資料夾不會改變玩家畫面。以 main 的 3038d222 為底，也確認能接在 #181 至 #187 的七份補丁之後。

## 為什麼已經遇見小龍，城門卻還叫人回塔下？

原本城門在序章結束前一律叫人回塔下。走路時隊伍也等到整篇結束才顯示，旅伴頁則會看手上的故事有幾篇。接到支線時，主線甚至可能提早指到城外。

現在 `quest.ts` 的 `departure()` 從正式主線進度算出是否獨行、城門是否開放和目前要找的對象。重讀或多接一件委託都不改變正式進度，不增加存檔欄位。

- 空城堡對話結束，目標換成爸爸時，希爾薇和幼龍就跟上來。大廳不再多站一位希爾薇。進化圖鑑也能看了。
- 爸爸、老師、布蘭、媽媽的送行還是要走完。城門改問「出城前還要做什麼？」，按下去只提示眼前這一步。城門、離開與驛馬出發前都核對最新進度。
- 讀完序章才開放出城、全圖與龍巢。選單入口和分頁共用 `tabsOf()`。後續劇情的旅伴暫離仍依 `company.ts` 處理。

## 套用與驗收

```sh
git apply --check assets/ref/first-gate069/wire.patch
git apply assets/ref/first-gate069/wire.patch
bun test ./tests/trigger.smoke.ts -t '長明城每段'
bun test ./tests/walk.smoke.ts ./tests/quest.smoke.ts ./tests/trigger.smoke.ts --timeout 30000
bun run typecheck
bun run web
```

用 Chromium 的 390 × 844 手機視窗，從進空城堡、按帶路到和希爾薇談完，確認同伴當場出現。另載入塔下、找爸爸、序章結束三份進度，在城門分別確認塔下提示、找爸爸提示、進入王國大道。

![空城堡談完，兩位旅伴跟上來了](met.jpg)
![主線和城門都指向燭火商鋪](gate.jpg)
