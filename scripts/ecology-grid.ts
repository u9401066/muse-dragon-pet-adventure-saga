// 地形或季風更新後重跑 bun scripts/ecology-grid.ts。生態取樣，不供高程判讀與通行判斷。
import kingdom from '../src/content/maps/kingdom.json';
import { heights } from '../src/engine/landform/index.ts';
import { climate } from '../src/engine/landform/climate.ts';

import shape from '../src/content/maps/kingdom-shape.json';
import { wind } from '../src/engine/landform/wind.ts';
import type { Pt } from '../src/engine/realm.ts';

const field = heights();
const [w, h] = kingdom.size as [number,number];
function grid(step: number, unit: number, measure: (x: number, y: number) => number) {
  // 一格一個可印字元，避開引號與反斜線。每行可以不解壓直接索引。
  const rows: string[] = [];
  for (let y = 0; y <= h; y += step) {
    let row = '';
    for (let x = 0; x <= w; x += step) {
      const n = Math.round(measure(x,y)/unit);
      if (!(n >= 0 && n <= 91)) throw Error(`環境取樣超界 ${x},${y}: ${n}`);
      row += String.fromCharCode(n+35);
    }
    rows.push(row);
  }
  return {step, unit, rows};
}
// 只在製圖時追溯上風處。遊戲讀氣候格，西風、東南風和年雨量沿用同一次計算。
const cells = new Map<number,ReturnType<typeof climate>>();
function air(x:number,y:number) {
  const key=y*(w+1)+x;
  if(!cells.has(key)) cells.set(key,climate(field,x,y));
  return cells.get(key)!;
}

const shores=[shape.land,...shape.isles].map(line=>wind(line as unknown as Pt[],3.3,.5,[],true));
const km=kingdom.geo.kmPerUnit;
function inland(x:number,y:number) {
  if(field.elevation(x,y)<=0)return 0;
  let best=Infinity;
  for(const line of shores) {
    let a=line[line.length-1]!;
    for(const b of line) {
      const dx=b[0]-a[0],dy=b[1]-a[1],u=x-a[0],v=y-a[1];
      const t=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
      best=Math.min(best,(u-t*dx)**2+(v-t*dy)**2);
      a=b;
    }
  }
  return Math.sqrt(best)*km;
}
// 八方向各取 4、8、12 公里內最高的屏障，抬高 400 公尺以上算完全遮蔽。
// 這是盆地受山勢包圍的程度，無法用來判斷積水深度。
function shelter(x:number,y:number){
  const z=field.elevation(x,y);
  if(z<=0)return 0;
  let total=0;
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,dx=Math.cos(angle)/km,dy=Math.sin(angle)/km;
    let ridge=z;
    for(const d of [4,8,12]) ridge=Math.max(ridge,field.elevation(x+d*dx,y+d*dy));
    total+=Math.min(1,(ridge-z)/400);
  }
  return total/8;
}
const data = {
  height: grid(4, 70, field.elevation),
  rain: grid(16, 35, (x,y) => air(x,y).rain),
  west: grid(16, .03, (x,y) => air(x,y).west),
  sea: grid(16, .03, (x,y) => air(x,y).sea),
  inlandKm: grid(16, 2, inland),
  basin: grid(16, .0125, shelter),
};
const file = new URL('../src/engine/landform/ecology-grid.json', import.meta.url);
const json = JSON.stringify(data,null,2)+'\n';
if (process.argv.includes('--check')) {
  if (await Bun.file(file).text() !== json) throw Error('地形或雨量變動，請重跑 bun scripts/ecology-grid.ts');
} else await Bun.write(file,json);
