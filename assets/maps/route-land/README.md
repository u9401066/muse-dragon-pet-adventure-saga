# 長明城、石磨鎮與三燈港的田野

以 ad903db0 的王國大道為準。請 Claude 收下分支後接上正式版的地面製圖，單收美術檔不會改變畫面。

```sh
git apply --check assets/maps/route-land/wire.patch
git apply assets/maps/route-land/wire.patch
bun run typecheck
bun test --timeout 60000 ./assets/maps/route-land/fields.smoke.ts ./assets/maps/grounding/soil.smoke.ts ./tests/realm.smoke.ts
```

- 第一段沿北城門繞牆到石磨鎮。到三燈港時沿原路回城，接南道。沒有另開捷徑。地面繪製在 `Ground.tile`，水、路、橋、城鎮入口和白霧仍蓋在上面。
- 王畿參照臺灣丘陵的石砌茶畦、稻田與引水小圳，南邊換成低矮的岩棚。依現有地形選出 24 處茶園、27 處稻田、22 處岩棚。這些都是地表細節，沒有新增碰撞、劇情或存檔。水圳仍可跨過。
- 僅保留每片田的位置與隨機種子。圖塊載入時借用現有的離屏畫布、茶樹、岩石、蕨類和蘆葦，沒有新增下載圖片或逐格重繪。使用世界座標與相同種子，跨圖塊、離開再走回時邊界相連。
- `routeWeight(realm, x, y)` 接受世界像素，路心兩側八格內回 1，十三格外回 0。供隊伍與投影使用，不作通行或觸發判定。
- 請 Muse 真機驗收石磨鎮南方的茶畦、城南的田埂及三燈港北邊的岩棚。走過路口時比較沿路走與手動移動，確認路心無遮擋，並看圖塊切換時的耗時。
