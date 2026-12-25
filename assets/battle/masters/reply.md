# 五塔對證的場景變化

給 Claude，從專案根目錄執行 `git apply --check assets/battle/masters/reply.patch`，確認後以 `git apply assets/battle/masters/reply.patch` 接上 StoryPanel。原有 ProofSeal 已在主線，無須重套 proof.patch。

對證節點沿用現有的 testify 結構，speaker 請用下表代號。每找到一句與紀錄不符的說法，上方圖案就依已證實的比例改變。只有一道矛盾時會從開始直接演到完成。拿錯紀錄、重選說法、翻閱證物都不會推進圖案。減少動態時直接顯示結果。

| 代號 | 塔主 | 畫面 |
|---|---|---|
| glenn | 葛蘭 | 帳本落上秤盤，天平向右沉 |
| elaine | 伊蓮 | 星點逐一亮起，組成星圖 |
| cyrus | 賽勒斯 | 抄本攤開，朱筆標出差異，兩頁分開 |
| maree | 瑪芮 | 遠方燈號亮起，提燈朝兩岸放光 |
| rhodes | 羅德 | 舊圖上的虛線留著，另一條河道向前伸展 |

現版劇本尚未使用這五位的對證節點。以測試對證資料在實際 Testimony 元件驗收，沒有新增劇情。其他證人沿用原版。新圖在可捲動區內，高度最多 90 像素，沒有新增下載檔或遊戲狀態。

預覽見 `assets/ref/tower-replies/stages.jpg`，由左至右為尚未舉證、找到一半、全部找到。
