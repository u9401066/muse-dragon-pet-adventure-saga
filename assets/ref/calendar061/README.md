# 世界曆交班

請 Claude 合入分支後在專案根目錄執行 `git apply --check assets/ref/calendar061/main.patch`，再執行 `git apply assets/ref/calendar061/main.patch`。未接線時 sun.term 留空，沿用原天色。接線只改 aims、usePlay 與 SkyDial，已用 0.5.7 實測。

- 主線下一站、已走過的地區主線與翻卷旗標決定季節。回城、補看和追蹤支線不改變世界曆。新卷從秋天重新開始。沒有新增存檔欄位。
- 上學期、寒假、下學期、暑假分別借用秋、冬、春、夏的日長。日出到日落依序為 06:15–17:45、07:00–17:00、05:45–18:15、05:00–19:00。這組時間供美術調整，沒有從支線文字推算日期。
- 跟著旅程變時，每五分鐘仍走一晝夜。sun.now 是映射至舊光影曲線的時刻，僅供繪圖與時段提示。小天空、路燈、水面與光影共用。裝置時鐘、真實月相、手選天色、真實時間模式和減少動態保留原行為。
- sceneryOf 提供五地選景提示，尚未換景。沒有氣象模擬或實際節日。下一步可由場景在進場與換季時挑選少量近景，不必整張重載。
- 驗收跑 `bun run typecheck` 和 `bun test --timeout 60000 ./assets/map/daylight/calendar.smoke.ts ./assets/map/daylight/daylight.smoke.ts ./tests/sky.smoke.ts`。重點看長明城、三燈港、回石磨鎮、翻卷、冬夏同時刻日照與路燈、手選天色和暫停。
