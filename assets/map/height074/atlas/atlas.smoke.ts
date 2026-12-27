import { expect,test } from 'bun:test';
import { realm } from '../../../../src/ui/realm.ts';
import { cells,markers,routes,haul,risk,spillway,survey,observation } from './survey.ts';
import { waterDay,bins,fuel } from './budget.ts';
import { plates } from './plates.ts';

test('七井各勘查點位於陸地，沖刷方向避開井區和鎮心，爐場及林地各有接道位置',()=>{
  const world=realm();
  for(const name of [...risk,'上坡井區勘查','炭林勘查中心']){
    const {p,water}=observation(name);
    expect(world.isLand(...p)&&!world.isLake(...p)).toBeTrue();
    expect(water).toBeGreaterThan(300);
  }
  for(const name of risk)for(const step of [.25,.5,1]){
    const pts=spillway(markers[name]!,step);
    expect(pts.length).toBeGreaterThan(10);
    for(const [x,y] of pts)for(const station of ['七井礦場','上坡井區勘查']){
      const [a,b]=markers[station]!;
      expect(Math.hypot(x-a,y-b)*250).toBeGreaterThan(1000);
    }
  }
  expect(haul.map(a=>a.km.toFixed(2))).toEqual(['5.62','6.96']);
  expect(routes.every(r=>r.grade<=10)).toBeTrue();
  expect(routes.reduce((d,r)=>d+r.km,0)).toBeCloseTo(191.32,2);
});
test('情境邊界涵蓋限水、輪伐面積不足及不同年份的糧額',()=>{
  expect(waterDay(10,1)).toMatchObject({people:580,extra:170,washCap:295});
  expect(waterDay(10,.8).washCap).toBe(120);
  expect(waterDay(10,.7)).toMatchObject({short:58,washCap:0});
  expect(waterDay(8,1).people).toBe(725);
  expect(cells.length).toBe(199);
  expect(fuel[0]!.area).toBeLessThan(fuel[0]!.workable);
  expect(fuel[1]!.capacity).toBeLessThan(1);
  expect(bins.map(a=>a.bags)).toEqual([1000,580,4000,2700,1800]);
});
test('圖框都在王國內，氣候與鎮址清冊齊備',()=>{
  expect(plates.length).toBe(13);
  for(const {view:[x,y,w]} of plates){
    expect(x>=0&&y>=0&&x+w<=1200&&y+1.4*w<=1680).toBeTrue();
  }
  expect(survey.sites.length).toBe(39);
  for(const site of survey.sites)expect(site.seasons.reduce((s,n)=>s+n,0)).toBeCloseTo(site.rain,6);
});
