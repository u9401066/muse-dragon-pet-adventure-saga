import { expect,test } from 'bun:test';
import { snowRoad } from '../../../../src/engine/landform/haul.ts';
import { heights } from "../../../../src/engine/landform/index.ts";
import { realm } from '../../../../src/ui/realm.ts';
import { cells,townBench,markers,routes,haul,risk,spillway,survey,observation } from './survey.ts';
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
  expect(haul.map(a=>a.km.toFixed(2))).toEqual(['5.32','6.96']);
  expect(routes.every(r=>r.grade<=10)).toBeTrue();
  // 改經東門及十二彎後，按遊戲的實際接道點逐段查，避免里程互相抵銷。
  expect(routes.map(r=>r.km.toFixed(3))).toEqual(['49.197','43.479','56.319','48.351','11.540']);
  expect(routes.reduce((d,r)=>d+r.km,0)).toBeCloseTo(208.884,3);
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
  expect(survey.sites.length).toBe(41);
  for(const site of survey.sites)expect(site.seasons.reduce((s,n)=>s+n,0)).toBeCloseTo(site.rain,6);
});

test('糧道的相鄰坡段平順銜接，包含七井格網接縫和衡塔前的緩坡',()=>{
  const {elevation}=heights();
  // 十二彎轉向時坡度會換號，分開查原地折返與同向斷階。
  const limits=[2.6,.85,1.15,1.05,4.75];
  expect(routes.length).toBe(limits.length);
  routes.forEach(({path},index)=>{
    let previous:number|undefined,change=0;
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!,[u,v]=path[i]!;
      const metres=250*Math.hypot(u-x,v-y);
      const n=Math.ceil(metres/62.5);
      let last=elevation(x,y);
      for(let j=1;j<=n;j++){
        const z=elevation(x+(u-x)*j/n,y+(v-y)*j/n);
        const grade=(z-last)*100*n/metres;
        if(previous!==undefined){
          const delta=Math.abs(grade-previous);
          if(j===1&&index===3&&snowRoad.some(([a,b])=>Math.hypot(x-a,y-b)<.001)){
            expect(delta).toBeLessThan(12);
          }else if(j===1&&index===2){
            expect(delta).toBeLessThan(1.27);
          }else change=Math.max(change,delta);
        }
        previous=grade;
        last=z;
      }
    }
    expect(change).toBeLessThan(limits[index]!);
  });
});

test('北倉坑口與爐場是路旁的候選地，鎮心和衡塔不移動',()=>{
  expect(markers['北倉鎮']).toEqual([587,337]);
  expect(markers['衡塔']).toEqual([560,300]);
  const mine=observation('北倉坑口勘查'),forge=observation('北倉爐場勘查');
  for(const {p:[x,y],road} of [mine,forge]){
    expect(road>50&&road<200).toBeTrue();
    const [left,top,width]=plates[9]!.view;
    expect(x>left&&x<left+width&&y>top&&y<top+1.4*width).toBeTrue();
  }
  expect(forge.slope).toBeLessThan(5);
  expect(Math.hypot(forge.p[0]-587,forge.p[1]-337)*250).toBeGreaterThan(2000);
  expect(townBench([587,337]).flat).toBe(49);
  expect(townBench([558,296.5]).flat).toBe(3);
  expect(townBench([564.5,305]).flat).toBe(0);
  expect(townBench([552.5,302.5]).flat).toBe(0);
});
