// 純資料規則。長度與座標一律是未縮放的世界像素，腳點是地面占用範圍的中心。
export type XY = readonly [number,number];
export type Card = {
  id:string; image:string; foot:XY; metres:{width:number;depth:number;height:number};
  solid:boolean; light:null|{radius:number;colour:string};
  variants:Partial<Record<'春'|'夏'|'秋'|'冬'|'雪',string>>;
  region:string; era:string; space:'室內'|'室外'; habitats:string[]; minWeight:number;
  slopeDeg:number; water:XY; road:XY; repeat:{limit:number;gap:number};
  review:string;
};
export type Place = {card:Card; at:XY};
export type Guard = {at:XY; radius:number; kind:string};
export type Terrain = {
  metre:number; depthRatio:number; space:Card['space']; region:string; eras:string[];
  guards:Guard[]; placed:Place[];
  test:(at:XY)=>{habitat:Record<string,number>;slopeDeg:number;water:number;road:number;ground:boolean};
  visible:(at:XY,stand:XY,w:number,d:number,h:number)=>boolean;
  approach:(stand:XY,at:XY,w:number,d:number)=>XY[];
  canStand:(at:XY)=>boolean;
};
export function size(c:Card,t:Pick<Terrain,'metre'|'depthRatio'>){
  const w=c.metres.width*t.metre,d=c.metres.depth*t.metre*t.depthRatio;
  return {w,d,h:c.metres.height*t.metre,r:Math.hypot(w,d)/2};
}
const diff=([x,y]:XY,[u,v]:XY)=>Math.hypot(x-u,y-v);
export function inspect(card:Card,at:XY,world:Terrain){
  const {w,d,h,r}=size(card,world),[x,y]=at,site=world.test(at);
  const bad=new Set<string>();
  if(!card.review||!card.image||!card.id||card.foot.some(v=>!(v>=0&&v<=1))||
    ![w,d,h].every(v=>Number.isFinite(v)&&v>0))throw Error('圖卡尺寸、腳點或審圖編號有誤');
  if(!site.ground)bad.add('地面');
  if(world.space!==card.space||world.region!==card.region||!world.eras.includes(card.era))bad.add('地區或年代');
  if(!card.habitats.some(k=>(site.habitat[k]??0)>=card.minWeight))bad.add('棲地');
  if(site.slopeDeg>card.slopeDeg)bad.add('坡度');
  // 用外接圓保守留邊，窄處交美術複查。以整體淨距判定，中心點合格仍可能壓路。
  if(site.road-r<card.road[0])bad.add(site.road-r<0?'壓路':'離路太近');
  if(site.road-r>card.road[1])bad.add('離路太遠');
  if(site.water-r<card.water[0]||site.water-r>card.water[1])bad.add('水岸');
  const stand:XY=[x,y+d/2+23];
  if(!world.canStand(stand))bad.add('站位不可達');
  for(const g of world.guards){
    if(diff(g.at,at)<r+g.radius||diff(stand,g.at)<14+g.radius)bad.add(g.kind);
  }
  const same=world.placed.filter(p=>p.card.image===card.image);
  if(same.length>=card.repeat.limit)bad.add('重複數量');
  for(const p of world.placed){
    const other=size(p.card,world);
    if(diff(p.at,at)<r+other.r||diff(p.at,stand)<14+other.r)bad.add('物件重疊');
    if(p.card.image===card.image&&diff(p.at,at)<card.repeat.gap)bad.add('相同圖太近');
  }
  const near=same.filter(p=>diff(p.at,at)<card.repeat.gap*3);
  for(const [i,{at:[a,b]}] of near.entries())for(const {at:[u,v]} of near.slice(i+1)){
    const area=Math.abs((a-x)*(v-y)-(b-y)*(u-x));
    if(area<12*Math.max(1,Math.hypot(a-u,b-v),Math.hypot(a-x,b-y)))bad.add('同圖排成直線');
  }
  if(!world.visible(at,stand,w,d,h))bad.add('畫面遮擋');
  const path=bad.size?[]:world.approach(stand,at,w,d);
  if(!bad.size&&!path.length)bad.add('接不到路');
  return {at,stand,path,w,d,h,road:site.road-r,water:site.water-r,slopeDeg:site.slopeDeg,
    errors:[...bad],bounds:card.solid?[x-w/2,y-d/2,w,d]:null};
}
// 手動位置保留原始錯誤，絕不悄悄搬走。自動選位使用固定的螺旋，候選全失敗就回報。
export function arrange(card:Card,anchor:XY,world:Terrain,limit:number,lock=false){
  const original=inspect(card,anchor,world);
  if(lock||!original.errors.length)return original;
  let selected=original,best=Infinity;
  for(let i=1;i<=240;i++){
    const theta=2.39996323*i+card.id.length,dist=limit*Math.sqrt(i/240);
    const at:XY=[anchor[0]+Math.round(Math.cos(theta)*dist),anchor[1]+Math.round(Math.sin(theta)*dist)];
    if(diff(at,anchor)>limit)continue;
    // 改址時同時顧及離原址多遠、孩子得繞多遠。路肩淨距是保守下界。
    const move=diff(at,anchor);
    if(move>=best)break;
    const edge=world.test(at).road-size(card,world).r;
    if(move+.75*Math.max(0,edge-23)>=best)continue;
    const next=inspect(card,at,world);
    if(next.errors.length)continue;
    let walk=0;
    for(let k=1;k<next.path.length;k++)walk+=diff(next.path[k-1]!,next.path[k]!);
    const cost=move+.75*walk;
    if(cost<best){selected=next;best=cost}
  }
  return selected;
}
