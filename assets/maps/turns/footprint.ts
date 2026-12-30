import { footprints as roots } from '../grounding/variants.ts';

type Growth = { key:string; x:number; y:number; w:number; h:number; flip?:boolean };
export const MAX_FOOTPRINT_RADIUS = 17;
export type Footprint = Readonly<{x:number; y:number; rx:number; ry:number}>;
type Allowed = (x:number, y:number, toX:number, toY:number) => boolean;

/** 只在配置時量一次。世界像素的落腳點不跟著坡面投影、樹冠或風擺移動。 */
export function footprint({key,x,y,w,h}:Growth):Footprint|null {
  if (!(w>0 && h>0) || !Number.isFinite(w+h+x+y)) return null;
  // rock-a、rock-b 是路邊碎石。只收自然大岩塊和有登記根盤的樹，保留任務物件的原有規則。
  const stone = (key==='crag' || key==='basalt' || key==='snow-rock') && h>=54 && w>=36;
  if (!stone && !Object.prototype.hasOwnProperty.call(roots,key)) return null;
  // 根盤外緣可以踩。幹心和岩腳多留 3 像素，連最寬處也要能走進目標的 26 像素內。
  const core = stone ? Math.min(w*.29,h*.32) : w*roots[key==='fir-snow'?'fir':key==='rain-tree-winter'?'rain-tree':key]![0]*.18;
  const rx = Math.min(MAX_FOOTPRINT_RADIUS,Math.max(6,core+3));
  return {x,y,rx,ry:rx*(stone ? .68 : .58)};
}

// 把橢圓換算成單位圓，找整段最早進入內部的時間。只碰到邊緣可以通行。
export function firstHit(feet:readonly Footprint[],x:number,y:number,dx:number,dy:number) {
  const l=Math.min(x,x+dx), r=Math.max(x,x+dx), t=Math.min(y,y+dy), b=Math.max(y,y+dy);
  let first:Footprint|undefined, time=1;
  for (const f of feet) {
    if (f.x+f.rx<=l || f.x-f.rx>=r || f.y+f.ry<=t || f.y-f.ry>=b) continue;
    const u=(x-f.x)/f.rx, v=(y-f.y)/f.ry, a=dx/f.rx, c=dy/f.ry;
    const approach=-(u*a+v*c);
    // 舊存檔可能已站在樹根上。往外或沿切線走就放行，朝內走仍然擋。
    if (approach<=1e-10) continue;
    const speed=a*a+c*c, closest=Math.min(1,approach/speed);
    if ((u+closest*a)**2+(v+closest*c)**2>=1-1e-10) continue;
    const gap=u*u+v*v-1;
    const hit=gap<=0 ? 0 : gap/(approach+Math.sqrt(Math.max(0,approach*approach-speed*gap)));
    if (hit<time) { first=f; time=hit; }
  }
  return first && {foot:first,time};
}

/** 參數為線段兩端的絕對世界座標。即使兩端在外，穿過幹心也會被擋。 */
export function blockedByFootprints(feet:readonly Footprint[],x:number,y:number,toX:number,toY:number) {
  return !!firstHit(feet,x,y,toX-x,toY-y);
}

/** 手動與帶路共用。輸入這一步的位移，回傳能直走到的絕對座標。 */
export function footprintStep(feet:readonly Footprint[],x:number,y:number,dx:number,dy:number,allowed?:Allowed) {
  if (!dx && !dy) return {x,y};
  const hit=firstHit(feet,x,y,dx,dy);
  if (!hit) return !allowed || allowed(x,y,x+dx,y+dy) ? {x:x+dx,y:y+dy} : {x,y};

  const {foot:f,time}=hit;
  const px=x+time*dx, py=y+time*dy;
  const nx=(px-f.x)/(f.rx*f.rx), ny=(py-f.y)/(f.ry*f.ry);
  // 接觸點的切線留在橢圓外。迎面撞上也用完剩餘步幅，持續往目標走就能繞過。
  const side=nx*dy-ny*dx<0 ? -1 : 1;
  const span=Math.min(Math.max(f.rx,f.ry),Math.hypot(dx,dy)*(1-time))/Math.hypot(nx,ny);
  // 從起點重驗整段，避免截過第二棵樹、河岸或關卡。兩側都不通時只走到接觸點。
  for (const turn of [side,-side,0]) {
    const tx=px-turn*ny*span, ty=py+turn*nx*span;
    if (!blockedByFootprints(feet,x,y,tx,ty) && (!allowed || allowed(x,y,tx,ty))) return {x:tx,y:ty};
  }
  return {x,y};
}
