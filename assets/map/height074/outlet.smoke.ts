import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { lakeLevel } from '../../../src/engine/landform/valleys.ts';
import { Lines, paceOf, SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { spill } from './lake.ts';

test('鏡湖西口與湖面等高，逐段八等分驗算直到海面，兩岸保留河谷',()=>{
  const world=realm(), { elevation }=heights(), line=new Lines([outletPath]);
  const head=outletPath[0]!;
  expect(world.isLake(...head)).toBe(true);
  expect(world.isLand(...outletPath.at(-1)!)).toBe(false);
  let height=elevation(...head);
  expect(height).toBe(28);
  for(let i=1;i<outletPath.length;i++){
    const [x,y]=outletPath[i-1]!, [u,v]=outletPath[i]!;
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
    // 沿路走以東西位置區分河段。兩岸都要有不必過橋的路。
    expect(dx).toBeLessThan(0);
    for(let k=1;k<=8;k++){
      const a=x+dx*k/8,b=y+dy*k/8,z=elevation(a,b);
      expect(z,`出湖河第 ${i} 段 ${k}/8`).toBeLessThan(height);
      expect(world.ground(a,b)).toBe('~');
      expect(world.verge(a,b)).toBeGreaterThan(3);
      height=z;
    }
    for(const d of [-6,-3,-2,2,3,6]){
      const a=(x+u)/2-d*dy/length,b=(y+v)/2+d*dx/length;
      if(!world.isLand(a,b) || world.isLake(a,b)) continue;
      const river=line.near(a,b,7)!;
      const margin=world.coast.near(a,b,14) ? .3 : .001;
      expect(elevation(a,b)).toBeGreaterThanOrEqual(elevation(...river.at)-margin);
    }
  }
  expect(height).toBe(0);
  for(const step of [2,1,.5]) expect(spill(step).level).toBe(lakeLevel);
});

test('出湖河兩岸和西谷溪東岸，讀檔後沿路走可繞回大道',()=>{
  const world=realm(), stride=STROLL/SCALE/30;
  const starts:Pt[]=[[165.906,925.556]];
  for(const i of [15,70,110]){
    const [x,y]=outletPath[i]!;
    starts.push([x,y-1.5],[x,y+1.5],world.settle(x,y));
  }
  for(const start of starts){
    expect(paceOf(world.ground(...start))).toBeGreaterThan(0);
    const steps=world.route(start,[600,800]).filter((_,i)=>i%2===0);
    const join=steps.findIndex(p=>world.ground(...p)==='=');
    expect(join,String(start)).toBeGreaterThanOrEqual(0);
    let [x,y]=start;
    for(const [a,b] of steps.slice(0,join+1)){
      for(let n=0;Math.hypot(x-a,y-b)>.55;n++){
        const t=stride/Math.hypot(x-a,y-b),next=world.step(x,y,(a-x)*t,(b-y)*t);
        if(n>6000 || (x===next.x && y===next.y)) throw Error(`從 ${start} 出發卡在 ${x},${y}`);
        x=next.x; y=next.y;
      }
    }
    expect(world.verge(x,y)).toBeLessThan(.75);
  }
});
