# 銀脊山脈路邊故事插圖

十則故事各兩幅，登記方式與主線插圖一樣。第一批為三年級的〈會爬坡的水〉、〈橋板下的名字〉、〈多出來的那只碗〉、〈霧裡的紅繩〉、〈山那邊在下雨〉。雅妮的淡灰色雙眼張開，側耳辨認走路的人。雲斑魚與長尾雉的真實原型見手札小註。

第二批為五年級的〈三號吊籃〉、〈沒有羊的羊圈〉、〈只進不出的腳印〉、〈兩個人都說自己近〉、〈一座山，三個名字〉。第一幅交代現場，第二幅讓讀者看見線索或結局。

| 檢視節點 | 對照故事中的線索 |
| --- | --- |
| `w3-red-rope-in-fog--b14` | 從翅膀後方數，帝雉的長尾有十二道白紋，對應十二個結。 |
| `w5-shells-on-the-ridge--b06` | 石塊裡的圓形貨幣石與故事虛構的扇形貝殼。 |
| `w5-empty-fold--a01`、`f05` | 籬內外的小樹密度不同，門開了才看見梅花鹿。 |
| `w5-tracks-going-in--d03` | 石堆上的小黃鼠狼褐背白腹。 |
| `w5-both-shorter--f03` | 左側山脊綠斗篷，右側山谷紅帽子。 |
| `w5-three-names-one-peak--f02` | 葛溫蹲到女孩的高度，一起望向山峰。 |

## 給 Claude

`scripts/list-content.ts` 的 SCENE 原本只收 `ch`、`q`、`m`。第一次接路邊故事插圖要加上 `w`，否則圖雖已分包，對話仍然找不到。接點和對應的長路檢查在同一份補丁。如果已經更新過索引規則，請跳過已套用的部分。

```sh
git apply --check assets/scenes/roads/wiring.patch
git apply assets/scenes/roads/wiring.patch
bun run content
bun test ./tests/road.smoke.ts ./tests/packs.smoke.ts ./tests/content.smoke.ts
```

實機可在〈霧裡的紅繩〉檢查 `b06` 與 `b14` 兩個旁白節點，並核對雅妮的表情。插圖用現有 `taleArt` 讀取，不變更故事節點或存檔。
