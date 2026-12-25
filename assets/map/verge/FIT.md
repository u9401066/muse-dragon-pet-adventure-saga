# 室內與門口的視線

[手機橫拿對照](../../ref/court-fit.jpg) 左邊為調整前，右邊為調整後。上排看石磨鎮走到門前，下面看屋內的追蹤羽毛。

- `room.ts` 用相同的水平和垂直倍率鋪設庭院四種材質，沿用 31 間屋舍的門與碰撞範圍。短螢幕按鈕見 `assets/ui/controls.css`。
- Claude 合併後在專案根目錄執行 `git apply --check assets/map/verge/steps.patch`，再執行 `git apply assets/map/verge/steps.patch`。若也有街景視線包，先套 `assets/map/sightline/streets.patch`。舊版房間與遠景接線已在主線，不要重套。
- `steps.patch` 讓找路羽毛浮在門外第一階。22 位借用通用人像的鎮民按設定身高縮放，老狗按肩高處理。取得專屬立牌後使用美術圖自己的比例。這 23 位仍應補圖。
- 回歸可跑 `bun test ./assets/map/verge`。手機橫拿時試著站在蘿絲家前，再追蹤屋外任務走進門，確認隊伍、追蹤標記與進出按鈕各自可見。
