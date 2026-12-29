import { seatBank } from '../../../src/ui/world/bridge-contact.ts';
import { SCALE, type Realm } from '../../../src/engine/realm.ts';
import type { SpanArt } from './span.ts';

// 東岸碼頭的小徑斜著貼岸。最後一塊木板跨過削掉的土路邊，棧面順海岸法線向西伸出。
// 只畫陸路盡頭的靠岸設施，不改上下船、行走或海岸判斷。
export const landing={x:701.5*SCALE,y:1170*SCALE,angle:-.2112};
export function landDeck(g:CanvasRenderingContext2D,a:SpanArt,X:number,Y:number,size:number,r:Realm){
  const {x,y,angle}=landing;
  if(x+120<X||y+120<Y||x-120>X+size||y-120>Y+size)return;
  const plank=a['span-wood'],tie=a['span-pile'];
  if(!plank?.naturalWidth||!tie?.naturalWidth)return;
  // 棧板從 -97 到 50、寬 70，中心線在 -4。西端懸在水上。
  const c=Math.cos(angle),s=Math.sin(angle);
  seatBank(g,r,{x:x+50*c+4*s,y:y+50*s-4*c,angle,width:70});
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.fillStyle='#20150850';g.fillRect(-88,-18,140,60);
  g.fillStyle='#473422';g.fillRect(-94,-33,141,62);
  g.drawImage(plank,-97,-39,147,70);
  for(const side of [-1,1]){
    const front=side>0,v=front?28:-33;
    if(!front){
      g.beginPath();g.moveTo(-87,v-14);g.quadraticCurveTo(-55,v-2,-27,v-14);
      g.strokeStyle='#4a3017';g.lineWidth=3;g.stroke();g.strokeStyle='#c5a164';g.lineWidth=1;g.stroke();
    }
    for(const u of (front?[-87,-27,37]:[-87,-27])) {
      g.save();g.translate(u,v);g.rotate(-angle);
      g.drawImage(tie,-8,-26,16,33);g.restore();
    }
  }
  g.restore();
}
