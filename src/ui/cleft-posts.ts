import outside from '../../assets/map/roads074/posts/cleft-outside.webp';
import inside from '../../assets/map/roads074/posts/cleft-inside.webp';
import sign from '../../assets/map/roads074/posts/cleft-sign.webp';
import pen from '../../assets/map/roads074/posts/cleft-pen.webp';
import wall from '../../assets/map/roads074/posts/cleft-wall.webp';
import chisel from '../../assets/map/roads074/posts/cleft-chisel.webp';
import { cleftEnds } from '../engine/landform/school.ts';
import type { RoadPage } from './realm.ts';

// 縫口圖對準石臺。讀圖點各退到同一側的平地，靠近石臺時也能讀。穿越另由劇情處理。
const [outer,inner] = cleftEnds;
export const cleftPosts: RoadPage[] = [{
  id:'cleft-sign',region:'cleft',at:[740.1,1074],art:[740.8,1073.6],url:sign,tall:1.55,
  name:'趕羊人的木牌',action:'瞧瞧木牌上的羊',topic:'羊往哪裡去了？',
  look:'有人拿炭筆畫了一隻羊，圓滾滾的肚子卡在兩塊石頭中間。木牌右邊的泥地上，倒有一串小小的腳印。',
  note:'羊蹄分成兩瓣，踩在軟泥上，會留下一對並排的印子。往東找找，哪裡還有一樣的腳印？',
},{
  id:'cleft-outside',region:'cleft',at:[outer[0]-1.75,outer[1]-1.75],art:[...outer],url:outside,tall:4.1,reach:1.65,
  name:'瘦羊縫外口',action:'順著蹄印看岩縫',topic:'岩壁上的白線',
  look:'蹄印在岩縫前排成一列。你側過身，才看清裡頭的石壁。一道白線斜斜地穿過好幾層石頭。',
  note:'水沿著岩石的裂縫流，水裡的礦物慢慢結晶，有時會留下一道淺色的礦脈。找找看，白線跟石頭一層層的紋路，往同一個方向延伸嗎？',
},{
  id:'cleft-inside',region:'cleft',at:[inner[0]+1.75,inner[1]+1.75],art:[...inner],url:inside,tall:4.1,reach:1.65,
  name:'瘦羊縫內口',action:'看看石壁上的羊毛',topic:'誰把岩縫鑿寬了？',
  look:'一撮羊毛勾在石角上。你彎下腰，正好看見一排凹痕，每一道都差不多長。',
  note:'石頭裂開，裂紋有深有淺，還會轉彎。這一排痕跡卻朝同一邊斜，間隔也很近。要是趕羊的人拿鑿子來修路，你猜他會先敲掉哪個石角？',
},{
  id:'cleft-pen',region:'cleft',at:[755,1085.6],art:[755.3,1084.8],url:pen,tall:2.05,
  name:'谷裡的羊圈',action:'看看老羊在嚼什麼',topic:'吃過的草，還能再嚼？',
  look:'老羊縮著四條腿，安安穩穩地趴在石牆裡。你等了好一會兒，沒見牠低頭咬草，嘴巴卻又動了起來。',
  note:'羊吃草時會先把草吞下去，休息時再把草送回嘴裡，慢慢嚼碎。這叫做「反芻」。你看過牛這樣吃草嗎？',
}];

// 兩張岩壁左右可相接。翻開小註才取近照，不把整塊方形岩壁當作野外立牌。
export const cleftWalls: Readonly<Partial<Record<string,string>>> = {
  'cleft-outside':wall, 'cleft-inside':chisel,
};
