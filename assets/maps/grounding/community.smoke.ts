import { habitatMix } from '../../map/road051/mix.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { sun } from '../../map/daylight/sun.ts';
import { expect,test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { habitats } from '../../../src/engine/landform/ecology.ts';
import { realm } from '../../../src/ui/realm.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { LAND_ART } from '../../../src/ui/world/land-art.ts';
import { vegetation } from '../../../src/ui/world/vegetation.ts';
import { sharpen } from '../../ref/resolution083/material.ts';
import { woodlandArt } from '../../map/woodland/sheet.ts';
import { alternative, bedding, crowns, fitForm, formKey, forms, formsFor, habitatBed, hillside, humus, species } from './community.ts';

test('生態清單、手札棲地、樹種與四季圖檔都找得到對應的畫',()=>{
  expect(Object.keys(habitatBed).sort()).toEqual(Object.keys(habitats).sort());
  for(const v of Object.values(vegetation))for(const key of v.trees){
    if(!/rock|basalt|crag/.test(key))expect(crowns[species(key)],key).toBeDefined();
  }
  for(const [key,file] of Object.entries(woodlandArt)){
    expect(LAND_ART).toContain(key);
    expect(roadFile(key)).toBe(file);
    expect(dimensions(readFileSync(file))![0]).toBeGreaterThan(200);
    expect(readFileSync(file).length).toBeGreaterThan(8000);
  }
  expect(Object.keys(woodlandArt).sort()).toEqual([...forms,'ground-litter','ground-humus'].sort());
  expect(dimensions(readFileSync(woodlandArt['ground-litter']))).toEqual([768,512]);
  expect(formKey('rain-tree','winter')).toBe('form-winter');
  expect(formKey('rain-tree','first')).toBe('form-autumn');
  expect(alternative('camphor','winter','camphor-winter')).toBeUndefined();
  expect(formKey('fir-snow','winter')).toBe('form-snow');
});

test('相鄰同種樹交錯長，從另一側回來，樹形與尺寸仍相同',()=>{
  for(const key of Object.keys(crowns)){
    const trees=[0,1,2].map(i=>({x:83+i*126,y:212,key,w:164,h:233,flip:false}));
    const picked=formsFor(trees,'summer',TILE);
    expect(picked).toEqual(formsFor([...trees].reverse(),'summer',TILE));
    expect(picked.get(trees[0]!)!.second).not.toBe(picked.get(trees[1]!)!.second);
    expect(picked.get(trees[0]!)!.second).toBe(picked.get(trees[2]!)!.second);
    expect(picked.get(trees[0]!)!.col).not.toBe(picked.get(trees[1]!)!.col);
    const trio=formsFor(trees.map((g,i)=>({...g,x:60*i})),'summer',TILE);
    expect(new Set([...trio.values()].map(t=>t.col)).size).toBe(3);
    const [width,height]=dimensions(readFileSync(roadFile(formKey(key,'summer')!)))!;
    const draw=fitForm(trees[0]!,{width,height});
    expect(draw.w).toBeLessThanOrEqual(164.001);expect(draw.h).toBeLessThanOrEqual(233.001);
    expect(draw.h*2).toBeLessThanOrEqual(height);expect(draw.w/draw.h).toBeCloseTo(width/height);
  }
});
test('落葉層由林緣往裡漸深，雪地、泥灘和路中央都不長整叢蕨',()=>{
  const r=realm();
  const trend=[0,.2,.4,.6,.8].map(n=>humus([0,n,0,0,0,1-n],.55));
  for(let i=1;i<trend.length;i++)expect(trend[i]!).toBeGreaterThan(trend[i-1]!);
  for(const at of ['sea','snow','mudflat','frost','dune'] as const)
    expect(bedding(r,'camphor',at,366*SCALE,709*SCALE,210,215)).toBeUndefined();
  for(const l of [...r.roads.lines,...r.trails.lines]){
    const [x,y]=l[Math.floor(l.length/2)]!;
    expect(bedding(r,'banyan','grove',x*SCALE,y*SCALE,200,210)).toBeUndefined();
  }
  expect(bedding(r,'camphor','grove',366*SCALE,709*SCALE,200,211)?.row).toBe(0);
});
test('製圖銳化保留透明邊、明暗極值與透明度',()=>{
  const p=new Uint8Array(5*5*4).fill(100);
  for(let i=3;i<p.length;i+=4)p[i]=255;
  p.fill(80,44,47);p.fill(170,52,55);
  const q=sharpen(p,5,5);
  expect(q[48]).toBeLessThan(100);
  expect(q[52]).toBe(170);
  expect(q[44]).toBe(80);
  p[47]=0;
  expect(sharpen(p,5,5)[48]).toBe(100);
  expect(sharpen(p,5,5)[47]).toBe(0);
});

test('霧林雪線上的撞月樹過冬仍是同一棵，落雪不把它換成扁柏',()=>{
  const original=sun.term;
  try{
    const {plan,fixtures}=inspect();
    // 大道一旁，海拔約 1557 公尺。用實際樹位比對四季，包含從鄰磚伸進畫面的樹。
    const trees=()=>plan.sow('49/47',fixtures).filter(t=>t.key==='taiwania').map(t=>[t.x,t.y]);
    sun.term='first';
    const autumn=trees();
    expect(autumn.length).toBeGreaterThan(0);
    for(const term of ['winter','second','summer'] as const){
      sun.term=term;
      expect(trees()).toEqual(autumn);
    }
    // 道路東側兩種樹同時跨第 48、49 塊地磚。逐塊獨立配置，從山上走下來也要錯開。
    for(const term of ['first','winter'] as const){
      sun.term=term;
      const across=(tile:string,x:number,y:number)=>{
        const plants=plan.sow(tile,fixtures);
        const tree=plants.find(g=>Math.round(g.x)===x&&Math.round(g.y)===y)!;
        return formsFor(plants,term,TILE).get(tree)!.second;
      };
      expect(across('48/47',25042,24196)).not.toBe(across('49/47',25108,24091));
      expect(across('49/47',25139,24194)).not.toBe(across('48/47',25078,24386));
    }
  }finally{sun.term=original;}
});

test('林下混生和大地圖讀同一套坡度，平地、向陽和背陽都找得到',()=>{
  const world=realm(), faces=new Set<string>();
  for(let u=390;u<=640;u+=25)for(let v=300;v<=750;v+=50){
    const {steep,exposure,wet}=hillside(world,u,v);
    const mix=habitatMix(world,u,v,'first');
    expect(steep).toBeCloseTo(Math.min(1,mix.slope/.22));
    expect(wet>=0&&wet<=1&&Math.abs(exposure)<=steep).toBe(true);
    if(steep<.2)faces.add('緩坡');
    else if(Math.abs(exposure)>.15)faces.add(exposure<0?'背陽':'向陽');
  }
  expect(faces.size).toBe(3);
});
