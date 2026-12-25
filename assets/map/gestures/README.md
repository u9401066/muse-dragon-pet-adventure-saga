# 下學期鎮民動作

給 Claude。依現行分工，圖片與動作表放在美術目錄，兩處載入與繪圖的接點在同目錄的補丁。基準為已接好支線後景的 `cd4f553`。無須重套舊物件補丁。

```sh
git apply --check assets/map/gestures/wiring.patch
git apply assets/map/gestures/wiring.patch
bun run typecheck
bun test ./assets/map/gestures/gestures.smoke.ts ./tests/faces.smoke.ts ./tests/zone.smoke.ts ./tests/packs.smoke.ts
```

接點只改 `src/ui/world/props.ts` 的分區載入和 `src/ui/world/ZoneScene.ts` 的初始姿態、走近反應。若已套用，`git apply --reverse --check assets/map/gestures/wiring.patch` 應成功。立牌畫布 512 × 768，腳底位置 0.94，對話和碰撞座標沿用場景設定。

| 場景 | 角色與物件 | 請在手機驗收 |
| --- | --- | --- |
| 岔路旅店池塘 | 魯伯 `straw-rupert` | 坐在矮凳上，靠近伸手，遠離收手，籃子留在身旁 |
| 岔路旅店沙地 | 米洛 `salt-milo` | 趴著數鹽，靠近時抬頭。任務結束後 `salt-milo-after` 在大廳站立，仍可轉身 |
| 岔路旅店南坡 | 傑洛 `reed-maker` | 盤腿吹笛，換氣放下，玩家走近時停下來聽。只切換姿態，沒有播放音樂 |
| 封印書庫菜圃 | 西蒙 `pw-simon` | 蹲著讀紙，走近藏到背後。完成〈紫色的字〉後恢復一般站姿 |
| 封印書庫墨車 | 帕克 `md-parker` | 蹲著看墨方，每隔一會打呵欠，任務結束依劇本離場 |
| 封印書庫門外 | 艾德溫 `shoe-edwin` | 赤腳抱靴，沿用一般三向轉身。芮塔和白鵝只在對話立繪內現身 |

減少動態時各保留一個固定姿態。圖包缺少動作時沿用一般立牌。測試時請走到角色前後兩側，確認不會突然站起來或擋住鄰格互動。
