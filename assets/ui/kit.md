# 旅人手札第一批介面

開啟 [展示頁](./gallery.html) 可逐一查看七種元件。最上方能重播整頁，升級橫幅有自己的重播鍵。展示頁會保留升級示意，遊戲中的橫幅會自動收起。

## 共用材質

在 `.phone` 內，`background: var(--rpg-paper)` 提供原有的羊皮紙紋與米色底，`box-shadow: var(--rpg-rim)` 是不占版面寬度的黃銅內緣。小面積描線用 `--rpg-brass`，文字與木件用 `--rpg-wood`。向前翻頁、開始喚名等主要動作用 `--rpg-wax`，選中的頁籤用深木色與底線。選項標籤要保留相對定位，讓隱藏的單選鈕取得焦點時只捲動內頁。

## 接入畫面

在遊戲入口載入一次 `kit.css`，搭配既有的 `controls.css`。下例從 `src/ui/` 匯入。展示頁的檔案不用打包到遊戲裡。

```tsx
import '../../assets/ui/kit.css'
import { XPBar, VitalBar, LevelUp, StarRow, LootCard, QuestBanner, SaveMark } from '../../assets/ui/kit.tsx'

<XPBar size="party" value={27} max={90} label="希爾薇的經驗"/>
<XPBar size="result" before={87} beforeMax={90} value={12} max={100} leveled/>
<XPBar size="companion" before={12} value={27} max={100}/>
<VitalBar state="danger" label="隊伍體力" before={7} value={2} max={10}/>
<VitalBar state="true" value={3} max={5} compact/>
<StarRow before={2} value={4} ready/>
<LevelUp key={eventId} name="希爾薇" portrait={faceUrl} level={3} gain="體力上限增加 5 點" onClose={done}/>
<LootCard items={[{ name: '林間巢蜜', image: honeyUrl, quantity: 3 }]}/>
<QuestBanner state="progress" title="到河邊聽小布唱歌"/>
<SaveMark key={writeId} failed={saveFailed}/>
```

- 經驗請傳本級內的經驗量與本級總需求量，升級時另給舊級需求量與 `leveled`。只傳本次數字就直接就位。跨級演一次滿格後歸零，最後停在新值。旅伴牌用短槽，能放在 `Status.tsx` 的 `.who` 文字欄。
- 體力由引擎指定 `safe`（足夠）、`worn`（已耗過半）、`danger`（危急）。傳入 `before` 會讓扣掉的部分稍後退去。真名傳 `true` 字串與已復原的進度。在戰鬥原有的銘文下面用 `compact` 保留讀屏標籤並省去重複標題。隊伍欄可直接用 `label` 寫名稱。
- 星星放在 `BattlePanel.tsx` 的 `.status` 計時器前。傳入前後顆數及是否有可用的技能 `ready`，費用和出招時機由引擎處理。
- 升級、掉落放進可捲動的結算區。每次升級換一個事件 `key`。點擊或 1.42 秒後會收起並呼叫一次 `onClose`，保留常駐結算文字方便重讀。物品按清單順序顯示前三件，其餘按清單列數統計。頭像和物品圖都傳已解析的網址。
- 任務橫幅放在原任務提示的欄位，三種狀態為 `accepted`、`progress`、`completed`。對話期間由宿主暫緩顯示，避免和對話框搶空間。存檔記號放在存檔文字原位，每次寫入換 `key` 可重播。
- 元件都跟著版面排開。小螢幕保留題目、選項與底部列原位，戰鬥作答時不插入橫幅。系統開啟「減少動態效果」或外層套用 `c17-still` 時，直接呈現結果。

## 更新展示頁

執行 `bun assets/ui/gallery.tsx` 以同一套元件產出靜態頁，再執行 `bun test ./assets/ui/kit.smoke.ts`。展示圖沿用現有的場景、物品、立繪與字型，金屬槽、蠟封與羽毛筆均由樣式或行內向量繪製。
