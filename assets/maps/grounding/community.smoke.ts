import { growthProfile } from './growth.ts';
import { treeSeed, landmarkSeed } from './nursery.ts';
import { roadCrowns } from './road-crowns.ts';
import { LandImages, landPack } from '../../../src/ui/world/district.ts';
import { footprints, shapes } from './variants.ts';
import { forestFoot, rootOf } from './forest.ts';
import { habitatMix } from '../../map/road051/mix.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { sun } from '../../map/daylight/sun.ts';
import { expect,test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { habitatAt, habitatElevation, habitats } from '../../../src/engine/landform/ecology.ts';
import { approaches } from '../../../src/engine/creeks.ts';
import { tarnCenter } from '../../../src/engine/landform/alpine.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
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
  expect(alternative('camphor','winter','camphor-winter')).toBe('form-camphor-winter');
  expect(formKey('fir-snow','winter')).toBe('form-snow');
});

test('相鄰同種樹交錯長，從另一側回來，樹形與尺寸仍相同',()=>{
  for(const key of Object.keys(crowns)){
    const trees=[0,1,2].map(i=>({x:83+i*126,y:212,key,w:164,h:233,flip:false}));
    const picked=formsFor(trees,'summer',TILE);
    expect(picked).toEqual(formsFor([...trees].reverse(),'summer',TILE));
    const family=trees.map(t=>shapes[key]![picked.get(t)!.slot]!.family);
    expect(family[0]).not.toBe(family[1]);
    expect(family[1]).not.toBe(family[2]);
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
    // 改過林隙後用還在原地的兩對鄰株。臺灣杉跨東西接縫，紅檜跨四塊地的交角。
    for(const term of ['first','winter'] as const){
      sun.term=term;
      const across=(tile:string,x:number,y:number)=>{
        const plants=plan.sow(tile,fixtures);
        const tree=plants.find(g=>Math.round(g.x)===x&&Math.round(g.y)===y)!;
        return shapes[tree.key]![formsFor(plants,term,TILE).get(tree)!.slot]!.family;
      };
      expect(across('48/47',25042,24196)).not.toBe(across('49/47',25108,24091));
      expect(across('49/48',25570,24631)).not.toBe(across('50/47',25644,24563));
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

test('低地、霧林、河畔與林線沿用實際樹位混生，整片林床都在路肩和水線外',()=>{
  const mist=realm().mistStep,term=sun.term;
  try{
    const {world,plan,fixtures}=inspect();
    sun.term='first';
    const pools=approaches(world).filter(p=>!p.ditch).flatMap(p=>p.bed);
    const slopes=new Set<number>();
    const scene={
      textures:{get:()=>({has:()=>true})},
      add:{image:(x:number,y:number)=>({
        x,y,originX:0,originY:0,rotation:0,flipX:false,
        setOrigin(u:number,v:number){this.originX=u;this.originY=v;return this;},
        setScale(){return this;},setDepth(){return this;},
        setFlipX(on:boolean){this.flipX=on;return this;},
        setRotation(r:number){this.rotation=r;return this;},
      })},
    } as unknown as Parameters<typeof forestFoot>[0];
    const visit=(i:number,j:number)=>{
      const rows=[0,0,0,0],widths=new Set<number>();
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        const stand=plan.sow(a+'/'+b,fixtures);
        for(const [tree,{slot,col}] of formsFor(stand,sun.term,TILE)){
          const id=formKey(tree.key,sun.term,slot)!;
          const {w,h}=fitForm(tree,plan.art[id]!,id);
          const u=tree.x/SCALE,v=tree.y/SCALE;
          const bed=bedding(world,tree.key,habitatAt(world,u,v).id,tree.x,tree.y,w,h,col);
          if(!bed)continue;
          const mat=forestFoot(scene,tree.x,tree.y,w,'tree','grass',tree.flip,bed);
          expect([mat.x,mat.y,mat.originX,mat.originY]).toEqual([tree.x,tree.y,.5,.75]);
          expect(Math.abs(mat.rotation)).toBeLessThanOrEqual(.14);
          const drop=habitatElevation(u-4,v)-habitatElevation(u+4,v);
          if(Math.abs(drop)>60){
            slopes.add(Math.sign(drop));
            expect(mat.flipX).toBe(drop<0);
            expect(mat.rotation*drop*(habitatElevation(u,v-4)-habitatElevation(u,v+4))).toBeGreaterThanOrEqual(0);
          }
          const radius=Math.hypot(bed.span/2,bed.span*.375)/SCALE;
          expect(world.verge(u,v)).toBeGreaterThanOrEqual(radius+10/SCALE);
          expect(world.dryLand(u,v,radius)&&!inCreek(u,v,radius)).toBeTrue();
          expect(pools.some(p=>(tree.x-p.x)**2+(tree.y-p.y)**2<(radius*SCALE+p.radius)**2)).toBeFalse();
          expect(bed.span).toBeLessThanOrEqual(104);
          widths.add(Math.round(bed.span));
          rows[bed.row]!++;
        }
      }
      expect(widths.size).toBeGreaterThan(8);
      return rows;
    };
    const plain=visit(34,66);
    expect(plain[0]!).toBeGreaterThan(plain[1]!);
    expect(plain[1]!).toBeGreaterThan(0);
    expect(plain[2]).toBe(0);
    expect(visit(47,50).every(n=>n>0)).toBeTrue();
    expect(visit(75,62)[3]!).toBeGreaterThan(0);
    visit(79,86); // 故事溪汊的水線在主河之外。
    const high=visit(55,21);
    expect(high[2]!).toBeGreaterThan(high[0]!+high[1]!+high[3]!);
    expect(slopes.size).toBe(2);
    // 西岸出湖口有溪流，另取東岸剛離開湖面的一點。
    const u=tarnCenter[0]+4.2,v=tarnCenter[1];
    expect(world.isLake(u,v)).toBeFalse();
    expect(bedding(world,'juniper','scrub',u*SCALE,v*SCALE,113,118)).toBeUndefined();
  }finally{
    realm().retreat(mist);
    sun.term=term;
  }
});

test('九種新樹的同株不同季共用幹型，根盤、分包和原圖逐一對得上',()=>{
  expect(Object.keys(shapes)).toEqual(Object.keys(crowns));
  const keys=new Set<string>();
  for(const [key,trees] of Object.entries(shapes)){
    expect(trees.length).toBeGreaterThanOrEqual(2);
    const plots=Array.from({length:96},(_,i)=>({key,x:i*133,y:231,w:180,h:200,flip:false}));
    const picked=formsFor(plots,'first',TILE);
    expect(new Set(Array.from(picked.values(),t=>t.slot)).size).toBe(trees.length);
    const snow=plots.map(t=>({...t,key:key==='fir'?'fir-snow':key==='rain-tree'?'rain-tree-winter':key}));
    expect(Array.from(formsFor(snow,'winter',TILE).values(),t=>t.slot)).toEqual(Array.from(picked.values(),t=>t.slot));
    for(const [index,t] of trees.entries()){
      for(const k of [t.art,t.green,t.winter]){
        if(!k)continue;
        expect(keys.has(k)).toBe(false); keys.add(k);
        expect(LAND_ART).toContain(k);
        const foot=footprints[k]!;
        expect(rootOf(k)).toEqual(['tree',...foot]);
        expect(foot[2]>.78&&foot[2]<=1).toBe(true);
        expect(dimensions(readFileSync(roadFile(k)))![0]).toBeGreaterThan(200);
      }
      expect(formKey(key,'first',index)).toBe(t.art);
      if(key==='rain-tree')expect(formKey(key,'second',index)).toBe(t.green!);
      if(t.winter)expect(formKey(key==='fir'?'fir-snow':key,'winter',index,key==='camphor'?'camphor-winter':undefined)).toBe(t.winter);
    }
  }
  expect([...keys].sort()).toEqual(Object.keys(footprints).sort());
});

test('歪幹翻面仍踩在同一點，樹冠兩側與每張季節圖都在勘地範圍內',()=>{
  for (const [key,[,center,foot]] of Object.entries(footprints)){
    const [width,height]=dimensions(readFileSync(roadFile(key)))!;
    for(const flip of [true,false]){
      const g={x:500,y:350,key,w:175,h:200,flip};
      const fitted=fitForm(g,{width,height},key);
      expect(fitted.x+(center-.5)*fitted.w*(flip?-1:1)).toBeCloseTo(g.x);
      expect(fitted.foot).toBe(foot);
      expect(2*Math.abs(fitted.x-g.x)+fitted.w).toBeLessThanOrEqual(g.w+1e-6);
      expect(fitted.h).toBeLessThanOrEqual(g.h+1e-6);
    }
  }
});

test('額外樹形依實際需求才下載，兩塊地共用一次，走遠會回收',async()=>{
  const r=realm(),sent:string[]=[];
  const cache=new LandImages(async key=>{sent.push(key);return {naturalWidth:2} as HTMLImageElement;});
  const id=shapes.banyan![3]!.art;
  expect(landPack(id)).toBe('woodland');
  await cache.enter(r,[366,709]).all;
  expect(sent.some(k=>landPack(k)==='woodland')).toBe(false);
  await Promise.all([cache.tree(id),cache.tree(id)]);
  expect(sent.filter(k=>k===id)).toHaveLength(1);
  await cache.enter(r,[390,709]).all;
  expect(cache.art[id]).toBeDefined();
  await cache.enter(r,[420,709]).all;
  expect(cache.art[id]).toBeUndefined();
});

test('穿過地磚與雪線，原有樹位不跳號，換葉或反向載入不影響主幹',()=>{
  const {plan,fixtures}=inspect(),was=sun.term;
  const roots=new Map<number,[string,number]>();
  try{
    for(const term of ['first','winter','second','summer'] as const){
      sun.term=term;
      plan.resetPlants();
      for(const cell of ['50/53','51/53','50/19','51/19','51/20','50/20','46/72','46/73']){
        const trees=plan.sow(cell,fixtures);
        for(const [tree,choice] of formsFor(trees,term,TILE)){
          const key=tree.key.replace(/-(snow|winter)$/,''),seed=treeSeed(tree.x,tree.y);
          const same=roots.get(seed);
          if(same)expect([key,choice.slot]).toEqual(same);
          else roots.set(seed,[key,choice.slot]);
        }
      }
    }
    expect(roots.size).toBeGreaterThan(10);
    expect(landmarkSeed(512*SCALE,542*SCALE)).toBeGreaterThan(0xcfffffff);
    const seen=new Set<string>();
    for(const [id,value] of roadCrowns){
      const key=Object.keys(crowns)[Math.floor(value/10)]!;
      expect(shapes[key]?.[value%10]).toBeDefined();
      const seed=treeSeed(id%100000,Math.floor(id/100000));
      const profile=key+'/'+growthProfile(key,seed).join('/');
      expect(seen.has(profile)).toBeFalse();
      seen.add(profile);
    }
    expect(seen.size).toBeGreaterThan(0);
  }finally{sun.term=was}
});
