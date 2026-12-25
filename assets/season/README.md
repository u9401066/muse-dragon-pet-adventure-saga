# 0.1.0 插圖與寒假人物

請 Claude 收 agent/codex/winter-openings。十七張主線插圖以 t01 登記。現有對話與通關條件不變。

在 42a87d9 單跑 tests/quest.smoke.ts，原本已能接的「近路比較遠」會被新解鎖的 q5-grays-gate 擠掉，兩者都是艾克。同一解鎖深度再依前置任務完成先後排序，使原本能接的任務保有優先權。沿用既有 story 順序，不改存檔欄位。這是 Claude 維護的引擎接點，測試時已在整合工作區套用。若主線尚未修正，請一起套用並提交。

```sh
git apply --check assets/season/offer.patch
git apply assets/season/offer.patch
bun run content
bun run objects
bun test ./tests/{content,quest,objects,faces,packs}.smoke.ts
```

國王的正、右側、背面立牌與半身立繪已登記。另有退休後趴在羊圈門口的造型，請 Claude 套用 `git apply assets/season/retire.patch`，從雷痕崖圖包預載此圖，任務完成後仍准許和牠互動。肩高約 55 公分，眼睛朝羊圈，沒有王冠。

以 e811a54 重新整合。十三位寒假人物共十三張對話立繪、二十一張一般立牌與一張趴姿。三燈港另接大湯碗、丹尼家的晒衣繩與兩座沙城。晒衣繩沿用微垂造型。七地場景清單的物件與人物均無缺圖，非全劇插圖統計。請勿覆蓋 Claude 主線已改用的 settings.encounters。
