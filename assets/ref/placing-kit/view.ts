// 預覽只用灰模，先審查落腳、進出與尺度。小圖畫在同一張畫布，避免對照時縮放不同。
import type { Card, Guard, XY, inspect } from './rules.ts';
import type { Realm } from '../../../src/engine/realm.ts';
import { SCALE as S } from '../../../src/engine/realm.ts';
import type { Survey } from '../../../src/ui/world/survey.ts';
export type Sprite={image:CanvasImageSource;x:number;y:number;w:number;h:number;flip?:boolean;tile?:boolean};
type Check=ReturnType<typeof inspect>;
type Report={position:Check;original:Check;guards:Guard[];name:string;locked:boolean;outside:boolean};
const ink='#183c38',red='#a03120',light='#fff8e5',gold='#dbaf5e';
const round=(v:number)=> +v.toFixed(2);
const coords=(p:XY)=>p.map(v=>round(v/S)).join('，');
export function paint(card:Card,meta:Report,sprites:Sprite[],world:Realm,survey:Survey){
  const board=document.createElement('canvas');
  board.width=1040;board.height=650;document.body.appendChild(board);
  const g=board.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function text(s:string,x:number,y:number,sz:number,c:string,limit=470){
    g.fillStyle=c;g.font='600 '+sz+'px "Noto Sans CJK TC", sans-serif';g.fillText(s,x,y,limit);
  }
  function dot(x:number,y:number,r:number,c:string){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function model(test:Check){
    const {at:[x,y],w,d,h}=test;
    const left=x-w*card.foot[0],top=y-(h+d)*card.foot[1];
    g.save();g.translate(left,top);
    rect(1,h+4,w,d,'#372f2455');
    rect(0,0,w,h+d,'#595650');rect(1,1,w-2,d-1,'#b7b6aa');
    rect(2,d,w-4,h-1,'#84837b');
    if(card.id==='door'){
      rect(5,5,w-10,d-10,'#9f9e95');rect(w/2-1,5,2,d-10,'#33393a');
      for(const i of [8,w-13])for(const j of [8,d-15])rect(i,j,5,7,'#716854');
    }else for(let i=0;i<4;i++)dot(w*.19+w*i*.21,d+h*.47,6,'#504e4b');
    g.restore();
  }
  rect(0,0,1040,650,'#f5efd9');rect(0,0,1040,84,ink);
  text('遺跡試放　／　'+meta.name,24,39,25,light);
  text(card.region+'　·　'+card.era+'　·　灰模 '+card.metres.width+' × '+card.metres.depth+' 公尺　厚度或高度 '+card.metres.height+' 公尺',25,68,15,'#e9d7a7',900);
  text('定位校對　 /　 01',865,39,16,gold);
  const layers=sprites.filter(s=>!s.tile).sort((a,b)=>a.y-b.y);
  function frame(test:Check,left:number,title:string){
    const [x,y]=test.at,fail=!!test.errors.length,c=fail?red:ink;
    const top=135;
    text(title+'　（'+coords(test.at)+'）',left,119,18,c);
    g.save();g.beginPath();g.rect(left,top,490,370);g.clip();
    g.translate(left+245-x,top+185-y);
    for(const s of sprites)if(s.tile)g.drawImage(s.image,2,2,s.w,s.h,s.x,s.y,s.w,s.h);
    const draw=(s:Sprite)=>{
      g.save();g.translate(s.x,s.y);if(s.flip)g.scale(-1,1);
      g.drawImage(s.image,-s.w/2,-s.h,s.w,s.h);g.restore();
    };
    for(const s of layers)if(s.y<=y)draw(s);
    model(test);
    for(const s of layers)if(s.y>y)draw(s);
    // 標示淨距，不把樹冠或透明邊當作碰撞邊界。
    for(const p of meta.guards){
      if(!['門口','互動站位','測試站位','住民'].includes(p.kind))continue;
      const [u,v]=p.at;
      dot(u,v,p.radius,'#f1cd7077');dot(u,v,4,'#ffe79b');
    }
    for(const [u,v] of test.path){dot(u,v,3.5,'#16444e');dot(u,v,2.2,'#9cfcff')}
    const [a,b]=test.stand;
    dot(a,b,14,'#073f47bb');dot(a,b,10,'#7be9e7');
    g.lineWidth=2;g.strokeStyle=fail?'#ff5034':'#fefde4';
    if(test.bounds)g.strokeRect(...test.bounds as [number,number,number,number]);
    dot(x,y,6,ink);dot(x,y,4,light);
    const lift=survey.relief.lift(x,y);
    if(Math.abs(lift)>2){
      g.beginPath();g.moveTo(x,y);g.lineTo(x,y-lift);g.stroke();
    }
    g.restore();
    rect(left,top+370,490,38,c);
    const label=fail?'需修正　'+test.errors.join('、'):'可雙向走回路面　·　'+(test.path.length-1)+' 段 × 12 px';
    text(label,left+12,top+396,16,light);
    text('路緣 '+round(test.road)+' px　水岸 '+(test.water>700?'至少 700':round(test.water))+' px　坡度 '+round(test.slopeDeg)+'°',left,572,15,ink);
    text('站位（'+coords(test.stand)+'）　'+(world.ground(x/S,y/S)==='='?'道路或廣場':'野地'),left,596,15,ink);
  }
  frame(meta.original,20,'原始落點');
  frame(meta.position,530,meta.locked?'指定位置':meta.outside?'候選位置 · 超出保留區':'建議落點');
  rect(0,612,1040,38,ink);text('白點　腳點　　　矩形　占地　　　藍點　站位與試走線　　　黃圈　既有站位或測試遮擋　　　座標以地圖格表示',25,637,15,light,996);
}
