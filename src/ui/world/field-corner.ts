import { SCALE, type Pt } from '../../engine/realm.ts';
import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { terraces } from '../../../assets/maps/route-land/fields.ts';

// 百塘的支渠是田間小景，沿著同一條田埂進水，不增加一條會阻擋行走的河。
export const sluiceAt:Pt=[838.25,902.8];
const x=sluiceAt[0]*SCALE, y=sluiceAt[1]*SCALE;
export const paddy={x:x+52,y:y+78,rx:93,ry:51,kind:'rice' as const,seed:817,place:'hundred-ponds'};
// 千階田西南坡的小塊梯田，避開站口、指路石和接駁小徑。
const steps={x:537*SCALE,y:589*SCALE,rx:93,ry:51,kind:'rice' as const,seed:1861,place:'thousand-steps'};
export const paddies=[paddy,steps];
export function byDitch(a:number,b:number){
  return (Math.abs(a-steps.x)<120 && Math.abs(b-steps.y)<90) || a>x-74 && a<x+169 && b>y-39 && b<y+138;
}

export function paddyOnTile(X:number,Y:number,tile:number) {
  return paddies.some(p=>X<=p.x+168 && X+tile>=p.x-168 && Y<=p.y+117 && Y+tile>=p.y-158);
}

function atPond(X:number,Y:number,tile:number) {
  return X<=x+220 && X+tile>=x-110 && Y<=y+195 && Y+tile>=y-80;
}

export function fieldCorner(g:CanvasRenderingContext2D, scratch:HTMLCanvasElement,
  art:Record<string,HTMLImageElement>, X:number,Y:number,tile:number, term:Term='first') {
  if(!paddyOnTile(X,Y,tile))return;
  if (!atPond(X,Y,tile)) { terraces(g,scratch,[steps],art,term);return; }
  terraces(g,scratch,[paddy],art,term);
  g.save();
  g.translate(x,y);
  const race=new Path2D();
  race.moveTo(-43,-3);
  race.bezierCurveTo(-20,-5,-6,-15,1,0);
  race.bezierCurveTo(11,24,38,23,43,43);
  g.lineCap='round';
  const pool=new Path2D();
  pool.moveTo(-18,-4);
  pool.bezierCurveTo(-12,-17,-48,-17,-55,-9);
  pool.bezierCurveTo(-70,3,-47,15,-35,10);
  pool.bezierCurveTo(-26,9,-21,4,-18,-4);
  pool.closePath();
  const water=g.createLinearGradient(0,-16,4,12);
  water.addColorStop(0,'#35443a');
  water.addColorStop(.62,'#55817a');
  water.addColorStop(1,'#97b2a0');
  for(const [w,color] of [[21,'#69522e6a'],[17,'#af915a'],[14,'#51462f'],[11,'#456e6b'],[7,'#83adaa']] as const) {
    g.strokeStyle=color; g.lineWidth=w; g.stroke(race);
    g.lineWidth=w*.76;
    g.stroke(pool);
    g.fillStyle=w===7?water:color;
    g.fill(pool);
  }
  g.strokeStyle='#fffee092';g.lineWidth=1;
  for(const [a,b] of [[-52,3],[-41,-5],[-33,5],[7,10],[14,16],[32,27]] as const) {
    g.beginPath();g.moveTo(a,b);g.lineTo(a+5,b-.5);g.stroke();
  }
  // 田埂背光側留石塊和草根，使用既有地圖貼圖，位置固定，換磚不跳動。
  for(const [a,b,w] of [[-58,-5,15],[-54,-11,11],[-32,-13,13],[-46,14,11],[-26,13,12],
    [2,15,9],[16,9,14],[29,31,9],[40,24,10]] as const) {
    const stone=art[w%2?'rock-a':'rock-b'];
    if(stone?.naturalWidth)g.drawImage(stone,a-w/2,b-w*.52,w,w*.74);
    const grass=art.reed;
    if(w>10 && grass?.naturalWidth)g.drawImage(grass,a-w*.8,b-w,w*1.15,w);
  }
  g.restore();
}
