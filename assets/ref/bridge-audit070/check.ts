/** 離線核對王國橋面、步跡和道路。退霧後讀地形，側移量不計建物和樹木。 */
import '../../../src/ui/packs-all.ts';
import { realm } from '../../../src/ui/realm.ts';
import { zones } from '../../../src/ui/content.ts';
import { SCALE as S, paceOf, type Pt } from '../../../src/engine/realm.ts';
import { surface } from '../../map/atlas/surface.ts';
import { bridgeSites } from '../../../src/engine/bridges.ts';

const r = realm().retreat(3);
const list = bridgeSites(r);
console.log('候選',r.bridges.length,'繪出',list.length);
for (const [i,b] of list.entries()) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const key = Math.abs(c)>Math.cos(.25)?'石橋':Math.abs(c)>Math.cos(.62)?'繩橋':'木板橋';
  const point = (d: number, side=0): Pt => [(b.x+c*d-s*side)/S,(b.y+s*d+c*side)/S];
  let dust = 0, gap = 0, shut = 0;
  for (let n = 0; n<=100; n++) {
    const [x,y]=point(b.span*(n/100-.5));
    const tile = r.ground(x,y);
    if (!paceOf(tile)) shut++;
    gap = Math.max(gap,(r.roads.near(x,y,2)?.d ?? 2)*S);
    if (surface(r,x*S,y*S,tile)==='earth') dust++;
  }
  // 橋心沿法線逐像素側推。遇到阻擋便停，不能跨過一格水再繼續。
  const edges = [-1,1].map(sign=>{
    let [x,y]=point(0), width=0;
    for(;width<120;width++) {
      const k=sign/S/paceOf(r.ground(x,y));
      const p=r.step(x,y,-s*k,c*k);
      if (Math.abs((p.y-y)*c-(p.x-x)*s)*S<.999) break;
      x=p.x;y=p.y;
    }
    return width;
  });
  const at=point(0);
  const closest = [...r.stops,...r.stations].sort((a,z)=>Math.hypot(a.at[0]-at[0],a.at[1]-at[1])-Math.hypot(z.at[0]-at[0],z.at[1]-at[1]))[0]!;
  console.log(i+1,key,closest.name,at.map(v=>v.toFixed(2)).join(','),'跨度',b.span.toFixed(1),'中心線偏差',gap.toFixed(1),'受阻',shut,'土路',dust,'左右側推',edges.join('/'));
}
for (const b of r.bridges) if(r.rivers.near(...b.at,1)?.line===r.rivers.lines.length-1) {
  console.log('湖岸',b.at.map(v=>v.toFixed(2)).join(','),surface(r,b.at[0]*S,b.at[1]*S,r.ground(...b.at)));
}
for(const z of zones) {
  const cells = new Set<string>();
  z.rows.forEach((row,y)=>[...row].forEach((k,x)=>{ if(k==='B') cells.add(x+','+y); }));
  if(!cells.size) continue;
  const count=cells.size;
  let groups=0;
  for (const key of cells) {
    groups++;
    const queue=[key];
    while(queue.length) {
      const k=queue.pop()!;
      if(!cells.delete(k))continue;
      const [x,y]=k.split(',').map(Number) as [number,number];
      queue.push((x-1)+','+y,(x+1)+','+y,x+','+(y-1),x+','+(y+1));
    }
  }
  console.log(z.name,count,'格',groups,'區');
}
