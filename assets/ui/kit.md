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
- 星星放在 `src/ui/battle/Question.tsx` 的 `.status` 計時器前。傳入前後顆數及是否有可用的技能 `ready`，費用和出招時機由引擎處理。
- 升級、掉落放進可捲動的結算區。每次升級換一個事件 `key`。點擊或 1.42 秒後會收起並呼叫一次 `onClose`，保留常駐結算文字方便重讀。物品按清單順序顯示前三件，其餘按清單列數統計。頭像和物品圖都傳已解析的網址。
- 任務橫幅放在原任務提示的欄位，三種狀態為 `accepted`、`progress`、`completed`。對話期間由宿主暫緩顯示，避免和對話框搶空間。存檔記號放在存檔文字原位，每次寫入換 `key` 可重播。
- 元件都跟著版面排開。小螢幕保留題目、選項與底部列原位，戰鬥作答時不插入橫幅。系統開啟「減少動態效果」或外層套用 `c17-still` 時，直接呈現結果。

## 更新展示頁

執行 `bun assets/ui/gallery.tsx` 以同一套元件產出靜態頁，再執行 `bun test ./assets/ui/kit.smoke.ts`。展示圖沿用現有的場景、物品、立繪與字型，金屬槽、蠟封與羽毛筆均由樣式或行內向量繪製。

## 裝備與旅程

第二批同樣從 `kit.tsx` 匯入，樣式包含在已載入的 `kit.css`。展示頁「裝備與旅程」列出所有狀態，連對、路砧與章節可分別重播。圖檔一律傳已解析的網址，元件不會額外要求下載。

```tsx
import { AnvilWork, BuffIcon, ChapterCard, Combo, CompareMark, ItemFrame, Loading } from '../../assets/ui/kit.tsx'

<ItemFrame state="engraved" name={item.name}><ItemIcon item={item}/></ItemFrame>
<CompareMark state="better"/>
<BuffIcon state="ember"/>
<Combo key={eventId} count={3}/>
<AnvilWork key={eventId} action="polish" anvil={anvilUrl}/>
<ChapterCard chapter="岔路旅店" act="第六支路標" landmark={innUrl}/>
<Loading proverb={proverb} dragonSide={dragonUrl}/>
```

| 元件 | 接法 |
|---|---|
| `ItemFrame` | 放入 `.item` 首欄，包住原有的 `ItemIcon` 或 `img`。平常 `plain` 方框、打磨 `polished` 削角、刻銘 `engraved` 盾尖、鑲邊 `edged` 盾尖加寬金邊、詛咒 `cursed` 棘齒、當地 `local` 圓徽。預設 44px，大圖可在父層設定 `--c17-item-size`。 |
| `CompareMark` | 同欄位裝備比較，由宿主傳入 `better`、`worse`、`same`。空位或無法直接比較時不放。 |
| `BuffIcon` | 32×32，餘燼 `ember`、夥伴幫忙 `friend`、肚子餓 `hungry`、吃飽 `full`、詛咒 `curse`。在旅伴牌現有圖欄或開戰說明旁使用，不另佔地圖上的操作區。 |
| `Combo` | 只傳 2、3、5。放在 `.battle` 的直接子層，作答演出時掛上，演出結束時移除。徽章置於戰場內，不攔截觸控。 |
| `AnvilWork` | `polish` 打磨、`engrave` 刻銘、`edge` 鑲邊。確認動作成功後與 `clang` 同時開始，三次接觸在 0、320、640 毫秒。使用 `map/prop-road-anvil.webp`，一秒後保留靜態結果，重播時換 `key`。 |
| `ChapterCard` | 放在有高度的獨立頁內，由宿主負責前進。地標用 `maps/depth/<地點>.webp` 的透明建築圖。 |
| `Loading` | 使用 `map/dragon-side.webp` 原尺寸與腳底留白。預設畫墨線地圖，有已載入的地圖分塊可傳 `mapTile`。諺語由劇本傳入。 |

兩種整頁內容都在換場時使用，不與作答或搖桿併排。開啟減少動態或加上 `c17-still` 時，章節文字、路砧與小龍都會直接顯示靜態畫面。元件不播放聲音，存檔、前進與按鈕狀態不依賴動畫結束事件。

## 路砧成品顯示與圖檔覆蓋

Claude 請一併套用 [Forge 呼叫端補丁](forge.patch)。三種加工沿用 ItemIcon，收槌後同一格顯示本件成品。減少動態、缺鐵砧圖時直接顯示。未套用呼叫端的舊版只有鐵砧與共用金屬條。示範見 gallery.html，靜態替代使用原來欄位墨圖，未換裝備或改能力。

從專案根目錄執行 `bun assets/ui/coverage.ts`，由作物、物品、裝備、商品的註冊代號回查 iconOf。基於 23715af4 共 551 件，446 件指到現有 WebP，105 件走通用圖示，包含國一 104 件與沒刮過的新羊皮紙。可強化 192 件中 31 件走通用圖示，水閘圓盾已有原圖。清單見 [gaps.csv](gaps.csv)。本檢查不驗證線上封包與圖意。
