import type { Pt } from '../realm.ts';

// 銀脊東峰西側的冰斗，東面集雪，西緣岩檻溢流。測的是水面，湖底尚未知。
export const tarnCenter:Pt=[768,378], tarnLevel=3300;
const offset=(u:number)=>.65*u*(1-u*u);
function radius(x:number,y:number){
  const u=(x-768)/4;
  // 岸線外的偏移逐步收束，避免曲線在冰斗範圍邊界被切斷。
  const fade=Math.min(1,Math.max(0,(2.2-Math.abs(u))/.9));
  return Math.hypot(u,(y-378-offset(u)*fade*fade*(3-2*fade))/2.6);
}
export function alpineLake(x:number,y:number){
  return x>=764 && x<=772 && y>=375 && y<=381 && radius(x,y)<=1;
}
export const tarnBank=Array.from({length:72},(_,i):Pt=>{
  const a=i*Math.PI/36, u=Math.cos(a);
  return [768+4*u,378+offset(u)+2.6*Math.sin(a)];
});
export const spill:Pt[]=[[764,378],[761,378],[758,378],[755,378],[752,378]];
export function cirque(x:number,y:number,z:number){
  if(x<745 || x>780 || y<369 || y>387)return z;
  const d=radius(x,y);
  if(d<=1)return tarnLevel;
  if(d<2.7){
    const u=(d-1)/1.7;
    z=tarnLevel+(z-tarnLevel)*u*u*(3-2*u);
  }
  if(x<=764 && Math.abs(y-378)<2.5){
    const w=(1-((y-378)/2.5)**2)**2;
    z+=Math.min(0,tarnLevel-(764-x)*7-z)*w;
  }
  return z;
}
