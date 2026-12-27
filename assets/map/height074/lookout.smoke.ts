import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { climate } from '../../../src/engine/landform/climate.ts';
import { tarnCenter,tarnLevel,tarnBank,spill } from '../../../src/engine/landform/alpine.ts';
import { towerHills } from '../../../src/engine/landform/towers.ts';
import { realm } from '../../../src/ui/realm.ts';
import { paceOf, type Pt } from '../../../src/engine/realm.ts';

const world=realm(), field=heights(), h=field.elevation;
test('雷痕崖能看到星塔的火光，風鈴哨塔能望見東南外海',()=>{
  // 以地球半徑估曲率，不加折射。每 12.5 公尺檢查地面是否穿過視線。
  function sight(a:Pt,b:Pt,eye:number,light:number,refraction=0){
    const length=Math.hypot(a[0]-b[0],a[1]-b[1])*250;
    const start=h(...a)+eye, end=h(...b)+light;
    let min=Infinity;
    for(let i=12.5;i<length;i+=12.5){
      const u=i/length, z=h(a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]));
      min=Math.min(min,start+(end-start)*u-(1-refraction)*i*(length-i)/12742000-z);
    }
    expect(min).toBeGreaterThan(0);
  }
  for(const eye of [1,1.6])sight([1015,590],[1005,425],eye,5);
  expect(h(584,1102)).toBeCloseTo(90);
  for(const top of [30,45])sight([584,1102],[645,1510],20,top,.13);
  expect(world.isLand(1061,949)).toBeFalse();
  sight([765,690],[1061,949],15,0);
});

test('塔基留平台，上風處兩個舊測點之間的山脊也會擋雨',()=>{
  for(const {at:[x,y],peak} of towerHills){
    for(let i=0;i<16;i++)expect(h(x+.4*Math.cos(i*Math.PI/8),y+.4*Math.sin(i*Math.PI/8))).toBeCloseTo(peak,2);
  }
  const ridge={...field,elevation:(x:number)=>Math.abs(x-560)<2?2000:0};
  expect(climate(ridge,600,800).west).toBeLessThan(.6);
});

test('高山湖和鏡湖分開，西側岩檻順流，原路不碰水面',()=>{
  expect(world.isLake(...tarnCenter)).toBeTrue();
  expect(world.isMirrorLake(...tarnCenter)).toBeFalse();
  expect(world.ground(...tarnCenter)).toBe('~');
  for(const p of tarnBank){
    expect(h(...p)).toBeCloseTo(tarnLevel,5);
    expect(world.roads.near(...p,6)).toBeNull();
    const x=tarnCenter[0]+(p[0]-tarnCenter[0])*1.1;
    const y=tarnCenter[1]+(p[1]-tarnCenter[1])*1.1;
    expect(x<764 || h(x,y)>tarnLevel).toBeTrue();
  }
  let z=tarnLevel;
  for(let x=spill[0]![0];x>=spill.at(-1)![0];x-=.125){
    expect(h(x,378)).toBeLessThanOrEqual(z);
    z=h(x,378);
  }
  expect(z).toBeLessThan(tarnLevel-100);
});

test('舊存檔誤落河心會先找旁邊的岸，已能走的落點不搬動',()=>{
  for(const river of world.rivers.lines.slice(0,3)){
    const at=river.find(([x,y])=>world.ground(x,y)==='~' && world.verge(x,y,10)>5 &&
      [1,-1].some(sign=>paceOf(world.ground(x+sign*4,y))))!;
    const p=world.settle(...at);
    expect(Math.hypot(p[0]-at[0],p[1]-at[1])).toBeLessThanOrEqual(4.001);
    expect(world.settle(...p)).toEqual(p);
  }
});

test('寬湖中央讀檔也會先查鄰近的陸地',()=>{
  for(const [x,y] of [[281,1039],[295,1032],[768,378]] as const){
    expect(world.isLake(x,y)).toBeTrue();
    const p=world.settle(x,y);
    expect(world.isLand(...p)).toBeTrue();
    expect(paceOf(world.ground(...p))).toBeGreaterThan(0);
    const distance=Math.hypot(p[0]-x,p[1]-y);
    expect(distance).toBeLessThan(45);
    expect(world.settle(...p)).toEqual(p);
  }
});

test('四一二年石磨鎮上方東南雪坡有起滑段，坡腳留緩臺',()=>{
  const z=(d:number,s=0)=>h(576+.6*d+.8*s,535+.8*d-.6*s);
  for(const s of [-1,0,1]){
    for(let i=0;i<8;i++){
      const angle=Math.atan((z(i/4,s)-z((i+1)/4,s))/62.5)*180/Math.PI;
      expect(angle).toBeGreaterThan(32);
      expect(angle).toBeLessThan(38);
    }
    for(let d=4;d<=6;d+=.25)expect((z(d,s)-z(d+.25,s))/62.5).toBeLessThan(.03);
  }
});

test('望海谷轉角兩側的地面連續',()=>{
  for(let i=0;i<=2000;i++){
    const x=845+i*.05,y=760+i*.05;
    expect(Math.abs(h(x,790.0001)-h(x,789.9999))).toBeLessThan(.1);
    expect(Math.abs(h(870.0001,y)-h(869.9999,y))).toBeLessThan(.1);
  }
});
