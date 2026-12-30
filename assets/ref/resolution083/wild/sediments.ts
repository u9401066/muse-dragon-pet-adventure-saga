/** bun assets/ref/resolution083/wild/sediments.ts
 * 全境每 0.25 格查一次原地圖，從沉積帶往四方各走 0.1 格，比對原本的分類跳變與實際混色。
 * 只查畫筆會落下的陸地，水面邊界不列入色差。不能以繪圖的粗篩框圈範圍，免得漏報。
 */
import { habitatElevation, sedimentAt } from '../../../../src/engine/landform/ecology.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { sedimentMix } from '../../../map/road051/mix.ts';

const r=realm().retreat(4);
const raw=(x:number,y:number)=>sedimentAt(r,x,y,habitatElevation(x,y));
const land=(x:number,y:number)=>r.isLand(x,y) && !r.isLake(x,y);
const row=(名稱:string)=>({名稱,取樣:0,漏畫:0,相鄰對照:0,原分類跳變:0,最大權重差:0});
const counts={
  marsh:row('淡水草澤'),mudflat:row('河口泥灘'),silt:row('故道泥地'),
  badland:row('泥岩惡地'),dune:row('海岸沙丘'),
};
const directions=[[.1,0],[-.1,0],[0,.1],[0,-.1]] as const;
let east=0,south=0;
for(const line of r.coast.lines)for(const [x,y] of line) {
  east=Math.max(east,x);
  south=Math.max(south,y);
}
for(let y=0;y<=south;y+=.25)for(let x=0;x<=east;x+=.25){
  const kind=raw(x,y);
  if(!kind||!land(x,y))continue;
  const record=counts[kind], weight=sedimentMix(r,x,y)[kind];
  record.取樣++;
  if(!weight)record.漏畫++;
  for(const [dx,dy] of directions) {
    const u=x+dx,v=y+dy;
    if(!land(u,v))continue;
    record.相鄰對照++;
    if(raw(u,v)!==kind)record.原分類跳變++;
    record.最大權重差=Math.max(record.最大權重差,Math.abs(sedimentMix(r,u,v)[kind]-weight));
  }
}
console.table(Object.values(counts));
for(const item of Object.values(counts)) {
  if(!item.取樣||!item.原分類跳變||item.漏畫||item.最大權重差>.08)
    throw Error('請複查'+item.名稱+'的漸變範圍');
}
