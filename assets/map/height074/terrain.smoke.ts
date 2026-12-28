import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import kingdom from '../../../src/content/maps/kingdom.json';
import { crater, southBasin, southRidge } from '../../../src/engine/landform/south.ts';
import shape from '../../../src/content/maps/kingdom-shape.json';
import { heights, contours } from '../../../src/engine/landform/index.ts';

test('王國全圖從高山經聚落走到海岸，四條河皆順流而下，湖面等高', () => {
  const field=heights();
  const [width,height]=kingdom.size as [number,number];
  for(const region of kingdom.regions){
    for(const stop of region.stops){
      const [x,y]=stop.at as [number,number];
      expect(Number.isFinite(field.slope(x,y)),stop.name).toBe(true);
      expect(field.elevation(x,y),stop.name).toBeGreaterThanOrEqual(0);
    }
  }
  const h=(p:number[])=>field.elevation(p[0]!,p[1]!);
  for(const river of shape.rivers){
    const levels=river.map(h);
    expect(levels[0]!).toBeGreaterThan(levels.at(-1)!);
    for(let i=1;i<levels.length;i++) expect(levels[i]!).toBeLessThanOrEqual(levels[i-1]!+.001);
  }
  expect(realm().rivers.lines[4]!.every(p=>Math.abs(field.elevation(...p)-28)<.001)).toBe(true);
  expect(h(shape.rivers[3]!.at(-1)!)).toBeCloseTo(28,2);
  const [ridge,,,,bay]=kingdom.regions;
  const mountain=h(ridge!.stops.at(-1)!.at), coastal=h(bay!.stops[0]!.at);
  expect(mountain).toBeGreaterThan(h(kingdom.center.at));
  expect(h(kingdom.center.at)).toBeGreaterThan(coastal);
  const chart=contours(field,width,height);
  expect(chart.length).toBeGreaterThan(1);
  for(const line of chart){
    expect(line.path).toStartWith('M');
    expect(line.path).not.toMatch(/NaN|Infinity|undefined/);
  }
});

test('外海、地圖邊界與縮放到極端時，等高線不產生無限迴圈', () => {
  const field=heights();
  expect(field.elevation(0,0)).toBe(0);
  expect(field.slope(0,0)).toBe(0);
  expect(()=>contours(field,1200,1680,0)).toThrow();
  expect(()=>contours(field,1200,1680,0.01)).toThrow();
  expect(contours(field,1200,1680,17,[7000])[0]?.path).toBe('');
});

test('銀脊最高峰與風切高原的高度，並保留高原邊緣的山脊', () => {
  const {elevation}=heights();
  const [width,height]=kingdom.size as [number,number];
  let peak=0;
  for(let y=0;y<=height;y++) for(let x=0;x<=width;x++) peak=Math.max(peak,elevation(x,y));
  expect(peak).toBeGreaterThanOrEqual(6000);
  expect(peak).toBeLessThanOrEqual(6200);
  expect(elevation(465,375)).toBe(peak);
  function onTable(x:number,y:number){
    const z=elevation(x,y);
    expect(z).toBeGreaterThanOrEqual(2000);
    expect(z).toBeLessThanOrEqual(2500);
  }
  for(const stop of kingdom.regions[2]!.stops.slice(1)) onTable(stop.at[0]!,stop.at[1]!);
  for(let y=520;y<=600;y+=10) for(let x=920;x<=1000;x+=10) onTable(x,y);
  expect(elevation(920,480)).toBeGreaterThan(3000);
  expect(elevation(960,660)).toBeGreaterThan(2500);
});

test('各條大路、支線和聯絡道逐段驗算，縱坡不超過 10%', () => {
  const {elevation}=heights();
  for(const [id,line] of realm().roads.lines.entries()){
    let steepest=0;
    for(let i=1;i<line.length;i++){
      const a=line[i-1]!,b=line[i]!;
      const length=250*Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(length>0) steepest=Math.max(steepest,Math.abs(elevation(...a)-elevation(...b))/length);
    }
    expect(steepest,`道路 ${id}`).toBeLessThanOrEqual(.10);
  }
});

test('南部山稜與三燈港之間留海岸平地，東南古坑有較低的南緣', () => {
  const {elevation}=heights();
  for(let i=1;i<southRidge.length;i++){
    const [x,y]=southRidge[i-1]!,[a,b]=southRidge[i]!;
    const n=Math.ceil(Math.hypot(a-x,b-y));
    for(let j=0;j<=n;j++){
      const h=elevation(x+(a-x)*j/n,y+(b-y)*j/n);
      expect(h).toBeGreaterThanOrEqual(800);
      expect(h).toBeLessThanOrEqual(1500);
    }
  }
  expect(elevation(...southBasin)).toBeLessThan(100);
  expect(elevation(590,1105)).toBeLessThan(100);
  const {center:[cx,cy],radius:r}=crater;
  expect(r*2*.25).toBeCloseTo(15);
  const field=elevation(cx,cy);
  expect(field).toBeCloseTo(101.07,2);
  for(const side of [-10,10]){
    const rise=field-elevation(cx+side,cy);
    expect(rise).toBeGreaterThan(1);
    expect(rise).toBeLessThan(3);
  }
  expect(elevation(cx,cy+r)).toBeLessThan(200);
  expect(elevation(cx,cy-r)).toBeGreaterThan(500);
  expect(elevation(cx+r,cy)).toBeGreaterThan(500);
  expect(elevation(cx-r,cy)).toBeGreaterThan(500);
});

test('海圖量距與王國比例一致，海岸以內不把外海算進國土',()=>{
  const unit=kingdom.geo.kmPerUnit;
  expect(kingdom.size.map(d=>d*unit)).toEqual([300,420]);
  const area=realm().coast.lines.reduce((sum,path)=>sum+Math.abs(path.reduce((twice,[x,y],i)=>{
    const [a,b]=path[(i+1)%path.length]!;
    return twice+x*b-y*a;
  },0))*unit**2/2,0);
  expect(Math.round(area)).toBe(56246);
});

test('三條支稜各有中海拔峰頂，南嶺埡口低於兩肩',()=>{
  const {elevation}=heights();
  for(const [x,y] of [[245,595],[385,875],[965,765]] as const){
    const z=elevation(x,y);
    expect(z).toBeGreaterThan(950);
    expect(z).toBeLessThan(1350);
    expect(z).toBeGreaterThan(elevation(x+35,y));
    expect(z).toBeGreaterThan(elevation(x-35,y));
  }
  expect(elevation(405,1150)).toBeLessThan(Math.min(elevation(385,1165),elevation(425,1135)));
});

import { beacon, towerHills } from '../../../src/engine/landform/towers.ts';
test('各塔都在周邊高點，七層石塔量島頂而航線仍在水面',()=>{
  const {elevation}=heights();
  const names=kingdom.regions.flatMap(r=>r.stops.filter(s=>s.name.endsWith('塔')).map(s=>s.name));
  expect(towerHills.map(t=>t.name).sort()).toEqual([...names,'長明塔'].sort());
  const range=5/kingdom.geo.kmPerUnit;
  for(const {name,at:[x,y],peak} of towerHills){
    expect(elevation(x,y),name).toBeCloseTo(peak);
    let high=0,edge=0;
    for(let i=-range;i<=range;i++)for(let j=-range;j<=range;j++){
      const radius=Math.hypot(i,j);
      if(!radius || radius>range)continue;
      const z=elevation(x+i,y+j);
      high=Math.max(high,z);
      if(radius>range-1)edge=Math.max(edge,z);
    }
    expect(high,name).toBeLessThan(peak);
    expect(peak-edge,name).toBeGreaterThan(60);
  }
  const tower=realm().stations.find(s=>s.id==='seven-storey-light')!;
  expect(tower.isle).not.toBeNull();
  const [x,y]=tower.isle!;
  expect(Math.hypot(x-beacon[0],y-beacon[1])).toBeLessThan(.001);
  expect(elevation(x,y)).toBeCloseTo(84);
  expect(elevation(...tower.at)).toBe(0);
  for(let i=0;i<32;i++)expect(elevation(x+Math.cos(i*Math.PI/16)*3,y+Math.sin(i*Math.PI/16)*3)).toBeLessThan(45);
});

test('塔台能望見要守的地點，近十二公里的道路或航線也有視野',()=>{
  // 取塔台離地 15 公尺、路面視點離地 2 公尺。每 125 公尺檢查地形及地球曲率，未計樹木、房舍與天候。
  const {elevation}=heights(), unit=kingdom.geo.kmPerUnit*1000;
  for(const {name,at:[x,y],watch} of [...towerHills,{name:'七層石塔',at:beacon,watch:[490,1385] as const}]){
    const top=elevation(x,y)+15;
    const clear=([a,b]:readonly [number,number])=>{
      const end=elevation(a,b)+2, meters=Math.hypot(a-x,b-y)*unit,n=Math.ceil(meters/125);
      for(let i=1;i<n;i++){
        const t=i/n,bulge=meters**2*t*(1-t)/(2*6371000);
        if(elevation(x+(a-x)*t,y+(b-y)*t)+bulge>=top+(end-top)*t)return false;
      }
      return true;
    };
    expect(clear(watch),name).toBe(true);
    const nearby=realm().roads.lines.flatMap(line=>line.filter(([a,b])=>Math.hypot(x-a,y-b)*unit<12000));
    expect(nearby.length,name).toBeGreaterThan(20);
    expect(nearby.filter(clear).length/nearby.length,name).toBeGreaterThan(.95);
  }
});

test('細查全境車道，溪彎兩側換河段時也沒有短距離陡坎',()=>{
  // 長路段兩端的高差會抵銷路中的短坎。逐公尺檢查，失敗時報出路線和座標。
  const {elevation}=heights();
  const unit=kingdom.geo.kmPerUnit*1000;
  for(const [id,line] of realm().roads.lines.entries()){
    let steep=0,at='';
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1]!,[a,b]=line[i]!;
      const meters=Math.hypot(a-x,b-y)*unit,n=Math.ceil(meters);
      let z=elevation(x,y);
      for(let j=1;j<=n;j++){
        const u=x+(a-x)*j/n,v=y+(b-y)*j/n,next=elevation(u,v);
        const grade=Math.abs(next-z)*n/meters;
        if(grade>steep){steep=grade;at=u.toFixed(3)+','+v.toFixed(3);}
        z=next;
      }
    }
    expect(steep,'道路 '+id+' 在 '+at).toBeLessThanOrEqual(.10);
  }
},30000);
