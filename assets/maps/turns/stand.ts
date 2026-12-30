import {SCALE, sample} from '../../../src/engine/realm.ts';
import {annualRain,habitatElevation} from '../../../src/engine/landform/ecology.ts';
import type {Growth} from '../../../src/ui/world/land.ts';
import {crowns,species} from '../grounding/community.ts';

export const woody=(g:Growth)=>!!crowns[species(g.key)];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>v*v*(3-2*v);

// 腐葉、地被與喬木都沿著這些寬窄不同的林帶生長。兩層取樣先錯開方向，再用大片林隙調節。
export function forestBelt(x:number,y:number){
  const belt=field(x+.34*y,y-.34*x,425,8137);
  const edge=field(x-.16*y,y+.16*x,164,8143);
  return clamp(.54+1.02*(belt-.5)+.54*(edge-.5));
}
// 山坳和林隙各用一個尺度，立足於世界座標，不讓斑塊在地磚邊緣重新開始。
function field(x:number,y:number,span:number,seed:number){
  const i=Math.floor(x/span),j=Math.floor(y/span),u=ease(x/span-i),v=ease(y/span-j);
  const row=(b:number)=>sample(i,b,seed)*(1-u)+sample(i+1,b,seed)*u;
  return row(j)*(1-v)+row(j+1)*v;
}
export function standAt(x:number,y:number){
  const u=x/SCALE,v=y/SCALE;
  // 與林下植被相同，年雨量和向陽坡影響保水。日夜、換季與相機遠近不搬動樹根。
  const e=habitatElevation(u+4,v),w=habitatElevation(u-4,v);
  const n=habitatElevation(u,v-4),s=habitatElevation(u,v+4);
  const slope=Math.hypot(e-w,s-n);
  // 北半球南面高、北面低的坡較背陽。比較四周高程，谷地保水，凸出的山肩較乾。
  const hollow=Math.max(-1,Math.min(1,((e+w+n+s)*.25-habitatElevation(u,v))/85));
  const wet=clamp((annualRain(u,v)-850)/1200+.32*(s-n)/Math.max(440,slope)+.25*hollow);
  const patch=.62*field(x+.38*y,y-.38*x,410,8107)+.38*field(x,y,185,8173);
  return clamp(.52+(patch-.5)*2.5+(wet-.5)*.58-.18*clamp(slope/440));
}

// 樹冠可以交疊。根心與主幹保留硬底線，前後錯落比同列更能靠近。
// 只篩選已通過地形、溪岸與路肩限制的候選，沒有挪樹、複製樹或擴張碰撞。
export function competes(a:Growth,b:Growth,limit:number){
  const x=a.x-b.x,y=a.y-b.y;
  if(Math.abs(x)>=limit||Math.abs(y)>=limit)return false;
  const w=a.w+b.w,h=a.h+b.h;
  const near=standAt((a.x+b.x)/2,(a.y+b.y)/2);
  const same=species(a.key)===species(b.key);
  const relaxed=ease(clamp(near*1.12));
  const horizontal=Math.min(limit,w*(.50-.31*relaxed+(same ? .025 : 0)));
  const vertical=Math.min(limit,h*(.36-.20*relaxed));
  if((x/horizontal)**2+(y/vertical)**2<1)return true;
  // 較高的一株在前面時，兩頂樹冠投影可能剛好套在一起。
  return Math.hypot(x/(.37*w),(y-.62*(a.h-b.h))/(.29*h))<.48;
}

// 林隙也能零星長樹。草原和林線的疏密上限仍由棲地掌握，不能因為在山坳就變成密林。
export function germination(x:number,y:number,dense:number,belt:number){
  return clamp(dense*(.15+.62*belt+.83*standAt(x,y)));
}
