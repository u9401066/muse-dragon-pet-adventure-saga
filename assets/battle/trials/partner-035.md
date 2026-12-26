# 夥伴出招與玩家偏好

[戰前、夥伴出招與手動](../../ref/partner-035/control.jpg)

請 Claude 合併時一併套用 `auto-skills.patch`。依分工，存檔與 App 的修改都放在這份補丁。單獨合併戰鬥面板只能試玩預設開啟，需套上補丁才會跨場保留。前端與伺服器需一起更新，舊版伺服器還不認得新動作。

```sh
git apply --check assets/battle/trials/auto-skills.patch
git apply assets/battle/trials/auto-skills.patch
bun run typecheck
bun test ./tests/save.smoke.ts ./tests/chart.smoke.ts ./tests/duel.smoke.ts ./assets/battle/trials/*.smoke.ts
```

- 版本 3 的存檔增添布林值 `settings.autoSkills`。缺少欄位時讀為開啟，舊值為 false 時照舊。每本存檔各自記錄，沿用其他設定的動作佇列與伺服器驗證。切換就送出，離開或落敗都不用等下一次勝利。
- 開場、路上殘影、看解析時共用同一個開關。選「改成手動」可隨時接手。當回合已經手動出招，切回夥伴也不再代放。夥伴不選答案、不消耗物品。
- 手機尺寸驗收用 320 × 568、390 × 844 的 Chromium 與模擬存檔，測試兩個存檔交替使用、切選項後重新載入。另以遊戲結算程式驗證舊檔、往返儲存與重送，尚待 Muse 實機和跨裝置驗收。
