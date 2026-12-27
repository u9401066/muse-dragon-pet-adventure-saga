import { terraces } from '../engine/landform/settlements.ts';
import { beacon, towerHills } from '../engine/landform/towers.ts';
import { crater, saddle, southBasin } from '../engine/landform/south.ts';

const views:Record<string,string> = {
  石磨鎮:'鎮東有條泉溝。水車和放穀子的倉庫，哪個要蓋在高處？',
  北倉鎮:'跟著糧車往衡塔走。哪一段得多套一匹馬？',
  無聲穀窖:'雨水往低處流。你會把糧袋放在谷底，還是旁邊的平地？',
  七井礦場:'礦車停在陡坡容易滑。哪裡有平地能卸貨？',
  雲上牧場:'往牧場兩側量量看，哪一邊適合趕羊？',
  雷痕崖:'從崖邊往內陸找，哪裡的等高線隔得比較遠？',
  羊皮紙坊:'到河邊提水近。雨下個不停時，紙要搬去哪裡？',
  封印書庫:'把書庫和河岸的高度比一比。書最怕什麼？',
  玻璃匠村:'村子在鏡湖東岸。湖水漲了，該往哪裡搬？',
  岔路旅店:'沿路數一數，從幾個方向來的客人會經過這裡？',
  燭匠街:'要把一車蠟燭送去市集，哪條路少爬坡？',
  騎士校場:'這裡的等高線很疏。騎士為什麼挑這裡練馬？',
  學徒庭:'找一塊蓋得下整排工坊，又方便運貨的地。',
  東境哨站:'站在這裡，往哪個方向看得到來往的車隊？',
  舊渡口:'船得靠水。等著裝船的貨放在哪裡比較安全？',
  東橋遺址:'從橋頭量到河邊。現在河水走哪條路？',
  三燈港:'碼頭得靠海。存放乾糧的倉庫也該蓋在岸邊嗎？',
  梨坡關:'順著路找一找，車隊要從哪兩道坡之間穿過去？',
  晚梨村:'雨後哪裡會積水？想種梨樹，你會挑哪塊坡地？',
  灰渡:'沿著河岸量一量。河水漲起來時，你會往哪裡走？',
  長明塔:'幾條大道都往城裡去。試著沿路量到第一個岔口。',
  衡塔:'沿東南方的運糧路，量量北倉鎮比塔低多少。',
  書塔:'沿東北方的路找河谷，哪一段坡最陡？',
  風鈴哨塔:'從西南方上高原，先經過哪個山口？',
  星塔:'星塔在高原北緣的山頭。往南找鞍部，再往西南找更高的山。',
  路塔:'往西北沿路量一量，舊河原哪裡最低？',
  潮塔:'從西北方接近海島，先看到塔還是岸邊的船？',
};

/** 地圖上的讀圖提示。點在同一山區時鼓勵比較周邊，避免提示直接洩漏未解鎖的地名。 */
export function mapHint([x,y]:readonly [number,number]) {
  const near=([a,b]:readonly [number,number],r:number)=>Math.hypot(x-a,y-b)<r;
  const hill=towerHills.find(t=>near(t.at,6));
  if(hill)return views[hill.name]!;
  const town=terraces.find(t=>near(t.at,6));
  if(town)return views[town.name]!;
  if(near(beacon,4))return '七層石塔在島上，船停在南邊。兩地相差多高？';
  if(near(crater.center,47)) return '這座古老的隕石坑寬約 15 公里。谷底的水從哪個缺口流出去？';
  if(y>956 && y<=1070 && Math.abs(x-525)<28) return '這是南嶺東段。找一找山脊在哪裡轉向北方。';
  if(near(saddle,18)) return '這是埡口。沿山稜往兩旁量，哪邊更高？';
  if(near(southBasin,34)) return '這裡是盆地。往西北找找看，水能流到哪裡？';
  if(y>1070 && y<1220 && Math.abs(y+.625*x-1400)<32) return '沿著南嶺找一找，哪裡比較容易翻過去？';
  if(y<470 && x<820) return '沿河往下游量，看看海拔怎麼變。';
  if(x>820 && y<659) return '高原上也有平地。試著量量牧場和崖邊。';
  return '低於 200 公尺，每 50 公尺一條線。再往上每 200 公尺一條。';
}
