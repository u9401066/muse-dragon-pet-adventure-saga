import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import type { Habitat } from '../../../src/engine/landform/ecology.ts';
import type { Growth } from '../../../src/ui/world/land.ts';
import type { Term } from '../../map/daylight/calendar.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';

// 同種樹可有不同樹形，積雪、落葉與春夏換色另外記。角度、大小和左右翻轉都不計入張數。
interface Crown {
  name:string; second?:string; seasonal?:string; high?:boolean;
  root?:readonly [width:number, center:number, bottom:number];
}
export const crowns: Readonly<Record<string,Crown>> = {
  banyan:{name:'榕樹',second:'form-banyan',root:[.49,.46,.92]},
  camphor:{name:'樟樹',second:'form-camphor',root:[.39,.56,.96],seasonal:'camphor-winter'},
  'rain-tree':{name:'臺灣欒樹',second:'form-rain-tree',root:[.24,.42,.94],seasonal:'rain-tree-winter'},
  'fern-tree':{name:'樹蕨',second:'form-fern-tree',root:[.29,.51,.96]},
  cypress:{name:'扁柏',second:'form-cypress',root:[.57,.395,.95]},
  'red-cypress':{name:'紅檜',second:'form-red-cypress',root:[.5,.38,.92],high:true},
  taiwania:{name:'臺灣杉',second:'form-taiwania',root:[.55,.53,.97],high:true},
  fir:{name:'冷杉',second:'form-fir',root:[.35,.38,.92],seasonal:'fir-snow',high:true},
  juniper:{name:'圓柏',second:'form-juniper',root:[.59,.64,.9],high:true},
};
export const species = (key:string) => key==='fir-snow'?'fir':key.replace(/-winter$/,'');
export const forms=[...Object.values(crowns).flatMap(c=>c.second?[c.second]:[]),'form-autumn','form-winter','form-snow'];
export const formKey=(key:string,term?:Term)=>key==='fir-snow'?'form-snow':key==='rain-tree'?
  (term==='winter'?'form-winter':term==='second'||term==='summer'?'form-rain-tree':'form-autumn'):crowns[key]?.second;
export function formRoot(key:string,term?:Term){
  switch(formKey(key,term)){
    case 'form-autumn':return [.47,.63,.94] as const;
    case 'form-winter':return [.48,.58,.92] as const;
    case 'form-snow':return [.48,.58,.94] as const;
    default:return crowns[key]?.root;
  }
}
export const alternative=(key:string,term:Term|undefined,winter?:string)=>
  winter==='camphor-winter'?undefined:formKey(key,term);
// 畫得更細不會讓舊有的植株佔地或長高。
const designHeight:Readonly<Record<string,number>>={cypress:324,'fern-tree':324,banyan:271,'fir-snow':324,camphor:316,taiwania:424,fir:228,'red-cypress':294,'rain-tree':320,'rain-tree-winter':320};
export function sourceHeight(key:string,h:number){return Math.min(h,designHeight[key]??h);}
export const highForms=new Set([...Object.values(crowns).flatMap(c=>c.high&&c.second?[c.second]:[]),'form-snow']);
export const beds=['闊葉林下','向陽林緣','針葉林下','溪畔苔石'] as const;
type Bed=0|1|2|3;
// 裸岩、海水與沙丘不強塞林下植物。表內數字對應原畫的列；混生帶仍可依樹種換成針葉。
export const habitatBed={
  sea:null,shore:null,stream:3,ravine:3,marsh:3,mudflat:null,silt:null,badland:null,dune:null,
  scrub:2,alpine:null,frost:null,fir:2,cloud:0,pasture:1,dry:1,grove:0,meadow:1,
} satisfies Record<Habitat['id'],Bed|null>;

// 同一塊地的樹先過路寬、遮擋與間距檢查，再按座標順序配樹形。只在現有空間內縮放。
// 跨磚不依載入順序，首棵依世界座標抽取。相鄰磚邊界的重複也交給離線巡檢量。
export function formsFor(tile:readonly Growth[],term:Term|undefined) {
  const batch=tile.filter(g=>formKey(g.key,term))
    .sort((a,b)=>a.y-b.y||a.x-b.x);
  const picked=new Map<Growth,{second:boolean;col:number}>();
  for(const [i,g] of batch.entries()){
    let near:Growth|undefined, best=310**2;
    for(let j=i-1;j>=0;j--){
      const q=batch[j]!;
      if(g.y-q.y>310)break;
      if(q.key!==g.key)continue;
      const d=(q.x-g.x)**2+(q.y-g.y)**2;
      if(d<best){near=q;best=d;}
    }
    const a=Math.round(g.x),b=Math.round(g.y);
    const second=near?!picked.get(near)!.second:sample(a,b,718)<.5;
    // 三種林下構圖先避開同樹形的近鄰，再避開別種樹下剛用過的圖。雪地仍由 bedding 留白。
    const cost=[0,0,0];
    for(let j=i-1;j>=0;j--){
      const q=batch[j]!;
      if(g.y-q.y>245)break;
      const d=(q.x-g.x)**2+(q.y-g.y)**2;
      if(d>245**2)continue;
      const other=picked.get(q)!;
      const weight=q.key!==g.key?1:other.second===second?16:4;
      cost[other.col]=cost[other.col]!+weight*(2-d/245**2);
    }
    const seed=Math.floor(sample(a,b,714)*3);
    let col=seed;
    for(let k=1;k<3;k++){
      const option=(seed+k)%3;
      if(cost[option]!<cost[col]!)col=option;
    }
    picked.set(g,{second,col});
  }
  return picked;
}

export function fitForm(g:Growth, img:{width:number;height:number}) {
  const k=Math.min(g.w/img.width,g.h/img.height,.5);
  return {w:img.width*k,h:img.height*k};
}

export function bedding(r:Realm,key:string,at:Habitat['id']|'snow',x:number,y:number,w:number,h:number,col?:number) {
  if(at==='snow'||key==='fir-snow'||key.endsWith('-winter')||!crowns[key])return;
  let row:Bed|null=habitatBed[at];
  if(row===null)return;
  if(row!==3 && (key==='fir'||key==='juniper'||key==='taiwania'||key==='red-cypress'))row=2;
  const a=Math.round(x),b=Math.round(y),u=x/SCALE,v=y/SCALE;
  // 繪圖用實際樹根中心。連同蕨葉及碎石末端一起退到路肩與水線外。
  const desired=Math.min(104,Math.max(w*.82,h*.54)*(1+.27*sample(a,b,711)));
  const room=r.verge(u,v,2)*SCALE-10;
  const span=Math.min(desired,room*1.64);
  if(span<32)return;
  const radius=.61*span/SCALE;
  if(!r.dryLand(u,v,radius)||inCreek(u,v,radius))return;
  return {row,col:col??Math.floor(sample(a,b,714)*3),span};
}

// 先鋪林床再畫田地、水面和車道。用同一片地表的混合權重，沒有沿道路另造的一排樹。
export function humus(cover:readonly number[],belt:number) {
  const [snow,wood,,,sand]=cover;
  return Math.min(1,Math.max(0,(wood!-.06)*1.4))*Math.max(0,1-snow!-sand!)*(.55+.45*belt);
}

export function forestSoil(ctx:CanvasRenderingContext2D,litter:HTMLImageElement,
  wash:(x:number,y:number,w:number,h:number,color:string,alpha:number)=>void,
  x:number,y:number,t:(n:number)=>number,strength:number,z:number) {
  if(strength<=.01)return;
  wash(x,y,75+t(8)*43,40+t(9)*30,t(5)<.62?'#453522':'#243922',strength*.55);
  if(t(3)>strength*.44)return;
  const row=z>2050?2:t(11)<strength?0:1;
  ctx.save();
  ctx.globalAlpha=strength*.66;
  // 斷續的落枝順坡錯開。大樹腳下的立葉另畫，不把同一片樹影印在地磚上。
  ctx.translate(x,y);ctx.rotate((t(6)-.5)*.55);
  if(t(7)<.5)ctx.scale(-1,1);
  const span=36+56*t(4);
  ctx.drawImage(litter,Math.floor(t(13)*3)*256,row*128+10,256,117,-span/2,-span*.16,span,span*.32);
  ctx.restore();
}
