import {SCALE, sample} from '../../../src/engine/realm.ts';
import {annualRain,habitatElevation} from '../../../src/engine/landform/ecology.ts';
import type {Growth} from '../../../src/ui/world/land.ts';
import {crowns,species} from '../grounding/community.ts';

export const woody=(g:Growth)=>!!crowns[species(g.key)];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>v*v*(3-2*v);

// 山坳和林隙各用一個尺度，立足於世界座標，不讓斑塊在地磚邊緣重新開始。
function field(x:number,y:number,span:number,seed:number){
  const i=Math.floor(x/span),j=Math.floor(y/span),u=ease(x/span-i),v=ease(y/span-j);
  const row=(b:number)=>sample(i,b,seed)*(1-u)+sample(i+1,b,seed)*u;
  return row(j)*(1-v)+row(j+1)*v;
}
export function standAt(x:number,y:number){
  const u=x/SCALE,v=y/SCALE;
  // 與林下植被相同，年雨量和向陽坡影響保水。日夜、換季與相機遠近不搬動樹根。
  const east=habitatElevation(u-4,v)-habitatElevation(u+4,v);
  const south=habitatElevation(u,v-4)-habitatElevation(u,v+4);
  const slope=Math.hypot(east,south);
  // 海拔取樣跨 8 格，每格 250 公尺。22% 的陡坡相當於落差 440 公尺。
  const wet=clamp((annualRain(u,v)-850)/1200-.32*south/Math.max(440,slope));
  const patch=.62*field(x+.38*y,y-.38*x,410,8107)+.38*field(x,y,185,8173);
  return clamp(.52+(patch-.5)*2.5+(wet-.5)*.42-.18*clamp(slope/440));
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
