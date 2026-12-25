import { test,expect } from 'bun:test';
import { branches,roadY } from './route.ts';
import { exploredDepths,reveal } from './mist.ts';

test('經過岔路不開霧，轉進去才記深度，折返與讀檔保留，舊存檔按到訪紀錄補回',()=>{
  for(let r=0;r<5;r++)for(const [i,p] of branches(r).entries()){
    const off=p.y-roadY(r,p.x),d=exploredDepths(r,0);
    reveal(r,p.x,36,d);reveal(r,p.x,-off,d);reveal(r,p.x+80,off,d);
    expect(d[i]).toBe(0);
    reveal(r,p.x,off/2,d);reveal(r,p.x,off/4,d);
    expect(exploredDepths(r,0,JSON.parse(JSON.stringify(d)))[i]).toBe(Math.abs(off)/2);
    expect(d.filter(Boolean)).toHaveLength(1);
    expect(exploredDepths(r,1<<i)[i]).toBe(Math.abs(off));
  }
});
