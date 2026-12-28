# 商店與商品

分工：**Codex 負責商品（`src/content/items.json` 與圖）；Claude 負責買賣規則、銅幣來源與商店畫面。**

芬恩到每個地方會多擺當地貨，寫在 `shops.json` 的 `local`；其他東西從哪裡來，寫在 `finds.json`（見 [`items.md`](items.md)）。貨的說明會說破後面的事時，在那一件寫 `after`（例如 `done:ch-g7-bread-still-hot`），走完那一幕店裡才擺；已經買的不受影響。

## 商品要怎麼設計

長明城的燭火商鋪和芬恩的攤子，賣的是洛恩王國各地的東西：燭火、乾糧、羊皮紙與旅人的小物。看完商品說明，會多知道一點這個世界。

| 種類 `kind` | 用途 | 價格參考 | 第一批數量 |
|---|---|---|---|
| `food` 食物 | 餵龍，補飽食與心情 | 5–25 銅幣 | 6 種 |
| `decor` 龍巢擺設 | 放在龍巢，只有外觀，不影響強弱 | 60–300 銅幣 | 6 種 |
| `tool` 旅途用品 | 用掉就沒有，要有 `use`：`hint`、`heal`、`home` | 12–30 銅幣 | 3 種 |

- 價格基準：玩一天（約 15 分鐘）大約賺 40 銅幣。食物天天買得起，擺設要存幾天。
- 食物以星莓為準（8 銅幣，飽食 +35、心情 +5）。比較貴的多給心情，不要讓貴的在每個方面都贏。
- 取材自 `WORLD.md` 的地區：石磨鎮的麥子、銀脊山脈、三燈港、低語林等。
- 名稱與說明用中古奇幻的語言（`docs/style.md`），不出現近現代物品與東方造型。
- **不做**：抽獎與盲盒、限時特賣、要花真錢的東西、能直接加經驗或跳過答題的商品、武器比較。

> 2026-12-25：**後續商品一律照 [`item-plan.md`](item-plan.md) 的總表做**，放在 `src/content/goods/`；下面的價格與數量是第一批的紀錄。
>
> 2026-12-25：第一批 15 件已收下。藍羽墨筆、黃銅羅盤、驛路手圖、望海鏡改為希爾薇的飾品，放在 `gear.json`，圖照用。系統說明見 `docs/items.md`。

## 格式

`src/content/items.json`，格式以 `src/content/schema.ts` 的 `itemSchema` 為準：

```json
{ "id": "star-berry", "name": "星莓", "kind": "food", "price": 8,
  "text": "銀脊山腳的野莓，夜裡會微微發亮。小龍最喜歡的點心。",
  "art": "items/item-star-berry.webp", "effect": { "hunger": 35, "mood": 5 } }
```

- `id` 進了 `main` 就不能改，存檔會用到。`price: null` 表示非賣品。
- `text` 60 字以內，三年級看得懂，寫來歷，不寫廣告詞。
- 圖：`assets/items/item-<id>.webp`，512×512、透明背景、≤80KB，風格與光源比照 `item-star-berry.webp`，縮到 40px 仍認得出來。登記在 `assets/MANIFEST.md`。
- 交件前執行 `bun run scripts/validate-content.ts src/content/items.json` 與 `bun run t ./tests/content.smoke.ts`。

## 旅店櫃檯與路砧

- 岔路旅店由哈洛看店（`shops.json` 的 `inn`），不議價，賣旅途用品與基本裝備。七個城鎮現在都買得到補給。
- 店裡可以按「裝備、食物、用品、擺設」分類，會和身上同一格的裝備比較，買了能直接穿上。
- 每個城鎮有一座路砧，規則見 [`forge.md`](forge.md)。
