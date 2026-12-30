import { stems, tops, boughs, front } from './parts.ts';

export const parts = [...stems,...tops,...boughs,...front];
export type Part = typeof parts[number];
export type Recipe = readonly [stem:number, top:number, left:number, right:number, accent:number];
export const W=624, H=542;

export function layers([s,t,l,r,a]:Recipe): [Part,boolean][] {
  return [[stems[s]!,false],[boughs[l]!,false],[boughs[r]!,true],[tops[t]!,false],[front[a]!,false]];
}

export function paint(ctx:CanvasRenderingContext2D, art:Map<string,CanvasImageSource>, recipe:Recipe){
  for(const [part,flip] of layers(recipe)){
    if(flip){ctx.save();ctx.translate(W,0);ctx.scale(-1,1)}
    ctx.drawImage(art.get(part.file)!,part.x,part.y,part.w,part.h);
    if(flip)ctx.restore();
  }
}

// 根心對齊勘地座標，冠幅限制在原本留給樹的空間。翻轉仍用同一配方。
export function fit(recipe:Recipe, g:{x:number;w:number;h:number;flip:boolean}) {
  const [span,cx,bottom]=stems[recipe[0]]!.root;
  const k=Math.min(g.w/(W+2*Math.abs(cx-W/2)),g.h/H,.5);
  return {x:g.x-(cx-W/2)*(g.flip?-1:1)*k, w:W*k,h:H*k, foot:bottom/H,base:span/W};
}

export function hash(n:number){
  n = Math.imul(n ^ (n>>>16),0x7feb352d);
  n = Math.imul(n ^ (n>>>15),0x846ca68b);
  return (n ^ (n>>>16))>>>0;
}

// 同一樹形只取一次。左右擺向隨樹形固定，避免總是短枝在同一側。
export function* candidates(): Generator<Recipe> {
  for(let s=0;s<stems.length;s++)for(let t=0;t<tops.length;t++)
    for(let l=0;l<boughs.length;l++)for(let r=l+1;r<boughs.length;r++){
      const seed=hash((((s*16+t)*16+l)*16+r)+115);
      const accent=(seed>>>1)%front.length;
      yield seed&1?[s,t,l,r,accent]:[s,t,r,l,accent];
    }
}

export function shape([,t,l,r]:Recipe){return t*256+Math.min(l,r)*16+Math.max(l,r)}
export function identity(x:number,y:number){return Math.round(y)*100000+Math.round(x)}
