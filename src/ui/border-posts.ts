import heron from '../../assets/map/millstone/night-heron.webp';
import guard from '../../assets/map/roads074/posts/guard.webp';
import arch from '../../assets/map/roads074/posts/arch.webp';
import raftArt from '../../assets/map/roads074/posts/raft.webp';
import flag from '../../assets/map/roads074/posts/flag.webp';
import towerArt from '../../assets/maps/depth/road-tower.webp';
import { lookout } from '../engine/landform/reefs.ts';
import { roadTower, smallArch, raft } from '../engine/landform/cape-journey.ts';
import type { RoadPage } from './realm.ts';

export const keep = {
  id:'road-tower',name:'路塔的塔院',url:towerArt,at:roadTower,topic:'馬要先喝水',
  look:'井邊的木牌寫著「先給馬喝」。從井旁走到大門，地上兩道車轍，中間全是蹄印。',
  note:'潮塔替船看潮水，路塔守的是陸路。騎士從這裡出發，把命令送到各個路口。要是井乾了，馬得走到哪裡才有水喝？',
};
// 圖的接地點和人站的位置分開。這些是見聞，不改封路、跨河或上下船的判定。
export const borderPosts: RoadPage[] = [
  {
    id:'border-rope',region:'old-riverbed',at:[982,1123],art:[982,1119.8],url:guard,reach:1.6,tall:2.15,
    name:'岔路的哨屋',action:'看看門邊的繩子',topic:'哨口和塔院',
    look:'屋簷下掛著好幾捲繩子。你挑最淡的那捲，撥開繩結，裡頭還是紅的。',
    note:'從塔院看不見每個轉彎。路口得有人換繩、掛告示，還得有人騎馬把消息送回去。站在這裡，試著找找下一段路往哪裡彎。',
  },{
    id:'border-arch',region:'old-riverbed',at:[smallArch[0],smallArch[1]+1.2],art:[smallArch[0],smallArch[1]+.52],url:arch,reach:1.6,tall:1.25,
    name:'三步長的石橋',action:'看看橋下的石頭',topic:'橋下的小河',
    look:'踏上石橋，才走三步就到了另一頭。橋洞裡的石頭有一截顏色特別深。',
    note:'從路塔往東走一公里又兩百公尺，就到了這座橋。石頭顏色深的地方可能還沒乾。想知道水曾經漲到哪裡，再看看岸邊的草，有沒有掛著枯枝？',
  },{
    id:'border-raft',region:'old-riverbed',at:[raft[0],raft[1]-1.3],art:[raft[0],raft[1]-.32],url:raftArt,reach:1.6,tall:1.45,
    name:'第二村的竹筏',action:'看看繫在岸邊的筏子',topic:'筏頭明明對著正前方',
    look:'男孩拿竹竿指著對岸的一顆石頭。水面上漂過一片葉子，轉眼就漂到石頭下游去了。',
    note:'愛爾莎量的這一段河寬六十公尺。竹筏往對岸走，河水也一直推著它往下游走。你想靠在石頭旁邊，會把筏頭轉向哪一邊？',
  },{
    id:'border-flag',region:'old-riverbed',at:[lookout[0]-1,lookout[1]-.6],art:[...lookout],url:flag,reach:1.6,tall:1.85,
    name:'海角旗臺',action:'看看旗臺下的礁石',topic:'腳下的礁石',
    look:'你往後退了幾步。遠處的礁石還在，最近的那一排卻不見了。',
    note:'岬角的崖邊擋住了視線。旗臺只提醒附近的人留意近礁。這裡沒有大船靠岸的碼頭。臺東三仙台也能看到海浪長年沖刷留下的岩塊。',
  },
];

// 這隻鳥已跟著 land 包進場。舊河原草坡不會隨機放同一隻鳥，讓牠單獨站在岔口南側。
// 查證見 docs/taiwan-notes.md A15，臺灣物種名錄 https://taicol.tw/zh-hant/taxon/t0064796 。
export const borderWildlife: RoadPage[] = [{
  id:'border-heron',region:'old-riverbed',at:[1005.375,1135.625],art:[1007.85,1135.75],url:heron,reach:1.5,tall:.78,
  name:'會眨眼的木樁',action:'看看草裡的木樁',topic:'黑冠麻鷺在等什麼？',
  look:'「那根木樁剛才眨了一下眼睛。」幼龍小聲說。你們站在路邊等了好久。木樁忽然一低頭，從草裡拉出一條蚯蚓。',
  note:'在臺灣，公園的草地上也有這樣的「木樁」。黑冠麻鷺頭頂黑黑的，會站在草地上等獵物。下回碰見牠，隔遠一點看，牠的眼睛盯著哪裡？',
}];
