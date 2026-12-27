import { existsSync } from 'node:fs';
import { relative,resolve } from 'node:path';
import { roadPages } from '../../../../src/ui/realm.ts';
import { world,write } from './routes.ts';

const base=resolve(import.meta.dir,'../../../..');
const items=roadPages.map(({id,name,at,art,url,look})=>{
  const file=relative(base,url);
  const near=world.roads.near(...at,150);
  if(!existsSync(url)||!near)throw Error('缺圖或無道路 '+id);
  const test=/船|沙灘|海邊|潮水|海岸|礁石|碼頭|漁網/.test(look)?'海岸或泊點':
    /水|井|河|溪|橋|渡口|泉/.test(look)?'水系與橋位':
    /坡|石壁|山谷|山路|岩壁/.test(look)?'坡向與岩壁':/樹|森林|林子/.test(look)?'林帶':'路肩與視線';
  return [id,name,file,at.join('／'),art.join('／'),'路'+near.line,near.d.toFixed(2),'留圖，重對'+test];
});
const fixed=[
 ['maps/depth/arch-bridge','石拱橋','留輪廓，另畫跨距與橋墩'],
 ['maps/depth/plank-bridge','板橋','留短跨，不把一節拉成寬河橋'],
 ['maps/depth/rope-bridge','繩橋','留給行人，不載糧車'],
 ['maps/depth/stone-bridge','石橋','留，梨坡關另補木板面與三柏'],
 ['maps/depth/east-bridge','東橋遺址','留，置於故道乾岸'],
 ['maps/depth/old-ferry','舊渡口','留聚落外觀，新渡口另繪兩岸泊點'],
 ['map/crossings070/timber','木橋橋面','留前欄及碰撞基準，長跨拆段'],
 ['map/crossings070/pier','斷橋橋墩','留東橋刻字，五號路另畫兩組殘墩'],
 ['maps/depth/waystone','里程石','留石身，里程按路線重算'],
 ['map/prop-milestone','里程碑','留，方向和文字逐處核對'],
 ['map/prop-signpost','木路標','留，按岔口重定方向'],
 ['maps/depth/signpost','岔路牌','留，另補大橡樹分路'],
 ['maps/depth/arrow','方向牌','留，依來向旋轉'],
 ['map/ground-dirt','土路','留，補車轍與碎石路肩'],
 ['map/ground-stone','石路','留，補橋頭接縫'],
] as const;
for(const [file,name,action] of fixed){
  const path='assets/'+file+'.webp';
  if(!existsSync(resolve(base,path)))throw Error('缺少 '+path);
  items.push(['通用',name,path,'—','—','—','—',action]);
}
write('art','代號,名稱,資產,舊互動座標,舊美術座標,最近大道,距路格數,暫定處理',items);
