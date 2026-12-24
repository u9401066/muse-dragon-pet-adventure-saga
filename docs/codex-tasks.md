# Codex 分工單：可以同時進行的工作包

2026-12-25。每一包互不修改對方的檔案，**可以各派一個 subagent**，各用一條分支 `agent/codex/<包名>`。
開工前先讀 `docs/style.md`（中古世紀奇幻，全作最高風格準則）。交件由 Claude 檢查後合併，請不要直接推 `main`。
Git 名稱與信箱用匿名設定；commit 用繁體中文；圖檔規格見 `docs/art-tasks.md` 的「交件規格」。

| 包 | 內容 | 可以改的檔案 | 優先 |
|---|---|---|---|
| **C1 戰鬥主角動作** | 希爾薇攻擊、守護、受傷；幼龍待機、龍息、受傷；少年龍待機、龍息。並接上程式 | `assets/battle/actors/**`、`src/ui/battle-art.ts`、`src/ui/world/BattleScene.ts` | 1 |
| **C2 失名者圖鑑** | 見下表。每隻三張：`-blank`、`-charge`、`-restored` | `assets/foes/**`（登記檔由 C1 或 Claude 接） | 1 |
| **C3 小地圖立牌** | 見下表，一批可以組出所有城鎮 | `assets/map/**` | 1 |
| **C4 戰鬥手感與平衡** | 演出節奏、命中停頓、技能特效、五種對手行為差異、數值；`docs/battle.md` 接手說明 | `src/engine/{duel,battle}.ts`、`src/ui/BattlePanel.tsx`、`src/ui/battle.css`、`tests/duel.smoke.ts` | 2 |
| **C5 裝備與用品圖** | `gear.json` 與 `items.json` 裡沒有 `art` 的 12 件，512×512、≤80KB | `assets/items/**` | 2 |
| **C6 人物立繪** | 葛蘭 3 表情、巴特、芬恩、蘿絲、米菈、小布各 1；重畫一張不含東方元素的石磨鎮封面 | `assets/portraits/**`、`assets/scenes/**` | 2 |
| **C7 戰鬥背景** | 無聲穀窖（山腹石窖、燭光）、三燈港、雷痕崖、森林，1600×900 | `assets/battle/*.webp` | 3 |

`assets/MANIFEST.md` 每包都會用到：各自在自己分支加在檔尾，衝突由 Claude 處理。

## C2 失名者圖鑑

紙鳶與門獅是東方造型，已從遊戲移除，圖請不要再沿用。

| 檔名開頭 | 描述 |
|---|---|
| `parchment-wyvern` | 手抄本書頁折成的小飛龍，翼膜是羊皮紙，紅黑墨字與藤蔓邊飾，火漆印當眼睛，翼展 1.6 公尺 |
| `gate-gargoyle` | 城門石像鬼，哥德式，蝠翼、短角、蹲踞在斷裂的簷座上，1.9 公尺 |
| `straw-guard` | 稻草騎士：破舊罩袍、鐵盔、長矛、胸前一塊木牌（不要寫字），1.8 公尺 |
| `grain-measure` | 會走路的石製量麥斗，邊緣箍鐵，裂縫裡漏出麥粒，1.2 公尺 |
| `loose-page` | 鎖鏈魔導書散落的書頁，圍著一條斷掉的鎖鏈飛舞，1.3 公尺 |
| `stone-ox` | 重畫：石牛魔像，去掉雲紋，改為粗鑿石面、結繩紋與磨坊木軛，1.6 公尺 |

## C3 小地圖立牌

正面略俯視（約 30 度），光從左上，透明背景，不畫地面影子，縮到遊戲尺寸仍清楚。比例：1 公尺＝128 px。

| 檔名（`assets/map/`） | 內容 |
|---|---|
| `player.webp`、`dragon.webp`、`sylvie.webp` | 主角三人全身，512×768。能多交 `-back`（背面）與 `-side`（側面）更好 |
| `npc-{thomas,rose,bram,glenn,bart,mira,finn,clerk}.webp` | 鎮民全身，同上規格 |
| `house-{a,b,c}.webp`、`inn.webp`、`smithy.webp`、`mill.webp`、`granary.webp` | 石砌底木桁架房屋，門要看得清楚（門寬約 1.2 公尺） |
| `tree-{oak,pine,birch}.webp`、`bush.webp`、`rock-{a,b}.webp`、`cliff.webp` | 自然物 |
| `prop-{well,barrel,crate,cart,haystack,signpost,noticeboard,brazier,lamp,lamp-lit,chest,chest-open,gravestone,fence,stall}.webp` | 物件 |
| `in-{hearth,bookshelf,desk,bed,table,ladder,sacks,door}.webp` | 室內 |
| `ground-{grass,dirt,cobble,plank,snow,stone}.webp` | 512×512 **四邊可無縫拼接**的地面材質，低對比 |

先交 `house-a`、`tree-oak`、`prop-well`、`ground-grass` 四張確認風格，再畫其他。
