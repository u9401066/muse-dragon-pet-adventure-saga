import {type Recipe, parts, paint, fit, hash, identity, W,H} from './tree.ts';
import {stems} from './parts.ts';

export interface Road {
  name:string; n:number;old:number; duplicates:number; selected:number[];prior:number[];
}
export interface Data {
  stock:Recipe[]; rows:Road[]; assignment:[number,number][]; pictures:Record<string,string>;prior:string[];
}
declare const DATA: Data;
export const data=DATA;
const assigned=new Map(data.assignment);
export async function load(pictures:Record<string,string>){
  const art=new Map<string,CanvasImageSource>();
  await Promise.all(Object.entries(pictures).map(async ([key,url])=>{
    const img=new Image();img.src=url;await img.decode();art.set(key,img);
  }));
  return art;
}
export function draw(art:Map<string,CanvasImageSource>,recipe:Recipe,scale:number){
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const ctx=canvas.getContext('2d')!;
  ctx.scale(canvas.width/W,canvas.height/H);
  ctx.imageSmoothingQuality='high';
  paint(ctx,art,recipe);
  return canvas;
}

// 本機試走才載入，畫布由地磚借用與歸還。路線外仍按座標選樹。
export async function install(){
  const art=await load(data.pictures);
  if(art.size!==parts.length)throw Error('缺圖');
  return (g:{x:number;y:number;w:number;h:number;flip:boolean})=>{
    const key=identity(g.x,g.y),id=assigned.get(key)??hash(key)%data.stock.length;
    const recipe=data.stock[id]!;
    const [span,cx,y]=stems[recipe[0]]!.root;
    const size=fit(recipe,g);
    const scale=size.w<=W/4?.5:1;
    return {id:'land-banyan-trial-'+id+'-'+scale,...size,
      root:[span/W,cx/W,y/H],draw:()=>draw(art,recipe,scale)};
  };
}
