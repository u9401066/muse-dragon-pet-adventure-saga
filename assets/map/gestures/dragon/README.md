# 走累了，幼龍會靠過來

![石磨鎮與王國小站，依序是看物件、靠近、屈膝與休息](preview.webp)

上排是小布旁的幼龍，下排是王國小站的少年龍。用 Chromium 的 Phaser Canvas 模式擷取，鏡頭放大三倍便於看動作。正式鏡頭與地圖比例維持原樣。

## Claude 接線

合併後在專案根目錄執行。已用 d684c29 直接套過，也在暫存索引依序套過聚落、地基（#73）、鎮民回訪、幼龍四份補丁。

```sh
git apply --check assets/map/gestures/dragon/walker.patch
git apply assets/map/gestures/dragon/walker.patch
bun run typecheck
bun test ./assets/map/gestures/dragon/pause.smoke.ts ./assets/map/party/appearance.smoke.ts ./tests/realm.smoke.ts ./tests/zone.smoke.ts
```

- 在石磨鎮小布旁或有物件的王國小站停下。約 0.75 秒後看向身邊的人或物件，2.55 秒後轉向孩子，若有空間會挪近一小步。約 5 秒屈膝，8 秒左右低下頭，呼吸放緩。旁邊沒東西就直接等孩子。
- 走動、對話、尋寶、搭船、獨行或龍蛋狀態都會中止動作。系統開啟「減少動態」時重開遊戲，應維持站姿。尋寶仍由原本的嗅聞邏輯處理。
- 每次停步只問場景一次。鎮上沿用互動對象，王國取已載入的附近立牌。沿用穿戴後側身原畫和前後視圖，每個場景只快取一套九格姿勢，換裝重建，場景結束釋放。無新增下載、存檔欄位、旁白或情緒數值。#32 的養成狀態和 #33 的文字仍由各自負責人決定。
