import { armors, type Armor } from '../../battle/worn/armor/atlas.ts';
import { battleArmor, battlePattern, layout, walkingArmor, walkingPattern } from '../../battle/worn/armor/cut.ts';
import { bounds, columns, count, size } from '../../map/party/frames/play.ts';
import { directions, poses, type Adjustment } from '../../battle/worn/armor/fitting.ts';

declare global {
  interface Window { studio: { art:Record<string,string>; names:Record<string,string>; parts:import('./parts.ts').Parts } }
}
const sources:Record<string,HTMLImageElement>={};
export async function image(url:string) {
  const img=new Image();
  img.src=url;
  await img.decode();
  return img;
}
export async function ready() {
  const items=Object.entries(armors).map(([id,o])=>[id,o.url] as const);
  await Promise.all([...Object.entries(window.studio.art),...items].map(async ([key,url])=>{sources[key]=await image(url);}));
}
export const original=(id:string)=>sources[id]!;
export function canvas(w:number,h:number) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return c;
}
export type State = { mode:number; at:number; hat:boolean };
export const labels=['戰鬥','正面','側面','背面'];
export const verbs=['待機','舉劍','揮劍','格擋','受擊'];
export const title=(s:State)=>s.mode ? s.at ? '步伐 '+s.at : '站姿' : verbs[s.at]!;
export const frames=(mode:number)=>mode ? count+1 : poses.length;
export function pose(s:State) {
  const suit=s.hat?'road-3':'road-3-coat', face=directions[s.mode-1];
  const side=face==='front'?'':'-'+face;
  const key='actor-'+suit+'-'+poses[s.at];
  const pattern=s.mode ? walkingPattern(side,s.at-1) : battlePattern(key)!;
  return {suit,face,side,key,...pattern};
}
export function anchors(s:State, a:Armor) {
  const p=pose(s), m=layout(a,p.view,p.fit,p.part);
  const x=m.x+(s.mode?0:180), y=m.y+(s.mode?0:120);
  return {m, points:[
    {x,y,name:'領口'},
    {x:x+m.w/2,y:y+m.slope*m.w/2,name:'肩線'},
    {x:x+m.length*m.lean,y:y+m.length,name:'下襬'},
  ]};
}

/** 同一份遊戲裁片、步態圖與角色腳點，另留透明圖層供檢查。 */
export function render(s:State,id:string,img:HTMLImageElement,adjustment:Adjustment,onlyLayer=false) {
  const {suit,face,side,key}=pose(s), a={id,image:img,adjustment};
  const layer=s.mode?canvas(size,size):canvas(1200,1024), h=layer.getContext('2d')!;
  if(s.mode) walkingArmor(h,a,side,s.at-1);
  else battleArmor(h,a,key);
  if(onlyLayer)return layer;
  const c=canvas(layer.width,layer.height),g=c.getContext('2d')!;
  if(s.mode) {
    const frame=s.at-1;
    if(frame<0){
      const still=sources[suit+face+'-still']!;
      g.drawImage(still,128-still.width/2,226-Math.round(.94*still.height));
    } else {
      const {left,top,w,h:height}=bounds(suit);
      g.drawImage(sources[suit+face]!,frame%columns*size+left,Math.floor(frame/columns)*size+top,w,height,left,top,w,height);
    }
  } else {
    g.drawImage(sources[suit+poses[s.at]]!,0,0,c.width,c.height);
  }
  g.drawImage(layer,0,0);
  layer.width=0;
  return c;
}

// 抓漏畫、空白裁片、越過步態裁切框等問題。遮擋是否自然仍須目視。
export function inspect(id:string,img:HTMLImageElement,get:(s:State)=>Adjustment) {
  const bad:string[]=[];
  let total=0;
  const test=canvas(256,256), g=test.getContext('2d',{willReadFrequently:true})!;
  for(const hat of [false,true])for(let mode=0;mode<4;mode++)for(let at=0;at<frames(mode);at++){
    const s={mode,at,hat}, layer=render(s,id,img,get(s),true);
    g.clearRect(0,0,256,256);
    g.drawImage(layer,0,0,256,256);
    const pixels=g.getImageData(0,0,256,256).data;
    const box=bounds(pose(s).suit);
    let n=0, edge=false;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]!>60){
      n++;
      const x=(i>>2)%256, y=i>>10;
      if(mode && at && (x<box.left || x>=box.left+box.w || y<box.top || y>=box.top+box.h)) edge=true;
    }
    if(n<24 || edge)bad.push((hat?'戴盔':'未戴盔')+labels[mode]+title(s));
    total++;
    layer.width=0;
  }
  return {total,bad};
}
