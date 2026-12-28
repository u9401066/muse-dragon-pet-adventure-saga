import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../assets/ref/art-review070/dimensions.ts';
import { habitats, habitatAt, habitatElevation, annualRain, type Habitat } from '../src/engine/landform/ecology.ts';
import { heights } from '../src/engine/landform/index.ts';
import { climate } from '../src/engine/landform/climate.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { SCALE, type Pt } from '../src/engine/realm.ts';
import { realm, roadPages, roadTraces } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { animalArt } from '../src/ui/world/fauna.ts';
import { hinterland, workYards, yardArt } from '../src/ui/world/hinterland.ts';
import { landPack, localArt } from '../src/ui/world/district.ts';
import { plotsAt } from '../assets/maps/route-land/fields.ts';
import { Ground, TILE, type Art } from '../src/ui/world/land.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';
import { groundCover, vegetation } from '../src/ui/world/vegetation.ts';

const r = realm();
const sites:Record<Habitat['id'],Pt> = {
  sea:[610,1262], shore:[590,1116], meadow:[600,800], stream:[868,950], ravine:[587,337],
  grove:[440,775], dry:[450,520], pasture:[880,600], cloud:[490,450], fir:[560,300], frost:[768,378],
};

test('手札與散景共用王國棲地，低地、背風谷、高原、霧林及雪岩都能找到',()=>{
  for (const [id,p] of Object.entries(sites)) {
    expect(id).toBe(habitatAt(r,...p).id);
    const mix = groundCover(r,...p);
    expect(mix.reduce((a,b)=>a+b,0)).toBeCloseTo(1);
    if (id==='frost') expect(mix[0]).toBe(1);
    if (id==='shore') expect(mix[0]).toBe(0);
  }
  expect(Object.keys(vegetation).sort()).toEqual(Object.keys(habitats).sort());
  for (const v of Object.values(vegetation)) {
    for (const key of [...v.trees,...v.low]) expect(LAND_ART).toContain(key);
    for (const key of v.wildlife)
      if (animalArt[key]) expect(LAND_ART).not.toContain(key);
      else expect(LAND_ART).toContain(key);
  }
});

test('生態查表與地形、季風同源，格點取整誤差不超過半個刻度',()=>{
  const field = heights();
  for (const [x,y] of Object.values(sites)) {
    const a = Math.round(x/16)*16, b = Math.round(y/16)*16;
    expect(Math.abs(habitatElevation(a,b)-field.elevation(a,b))).toBeLessThanOrEqual(35);
    expect(Math.abs(annualRain(a,b)-climate(field,a,b).rain)).toBeLessThanOrEqual(17.5);
  }
});

// scatter 只讀圖幅，不需要實例化 Canvas。取遊戲真的 WebP 尺寸，連路肩淨空一起算。
function scatterer() {
  const art = Object.fromEntries(LAND_ART.map(key=>{
    const [width,height] = dimensions(readFileSync(roadFile(key)))!;
    return [key,{width,height,naturalWidth:width,naturalHeight:height}];
  }));
  const ground:Ground=Object.assign(Object.create(Ground.prototype),{realm:r,art,entries:[]});
  return {ground,art:art as Art};
}

test('逐線取樣大路與小徑，植株避開溪水和路面，換磚重建一致，校場內沒有大樹',()=>{
  const {ground:g} = scatterer();
  const tile = (p:Pt) => g.scatter(Math.floor(p[0]*SCALE/TILE),Math.floor(p[1]*SCALE/TILE));
  const keys = new Set<string>();
  for(const line of [...r.roads.lines,...r.trails.lines]) {
    for (const item of tile(line[Math.floor(line.length/2)]!)) {
      keys.add(item.key);
      expect(r.verge(item.x/SCALE,item.y/SCALE)).toBeGreaterThan(0);
      expect(inCreek(item.x/SCALE,item.y/SCALE)).toBeFalse();
      expect(item.key).not.toBe('otter');
    }
  }
  expect(keys.size).toBeGreaterThan(8);
  const arena:Pt = [770,1100];
  expect(tile(arena)).toEqual(tile(arena));
  for (const item of tile(arena))
    if (Math.hypot(item.x/SCALE-770,item.y/SCALE-1100)<5.6) expect(item.h).toBeLessThanOrEqual(50);
});

test('城外田界留在乾岸，讓開大道、小徑、舊田、見聞牌與任務痕跡',()=>{
  const yards=hinterland(r,0,0,Math.max(...r.k.size)*SCALE);
  const marks=[...roadPages.flatMap(p=>[p.art,p.at]),...roadTraces.map(t=>t.at),
    ...r.stations.map(s=>s.at),...r.spots.map(s=>s.at)];
  expect(new Set(yards.map(y=>y.town)).size).toBeGreaterThanOrEqual(20);
  for(const p of yards){
    const x=p.x/SCALE, y=p.y/SCALE;
    expect(inCreek(x,y,3.5)).toBeFalse();
    expect(r.dryLand(x,y,3.5)).toBeTrue();
    expect(marks.some(([a,b])=>Math.abs(a-x)<5.25 && Math.abs(b-y)<4.5)).toBeFalse();
    expect(plotsAt(r,p.x-p.rx,p.y-p.rx,p.rx*2).some(q=>
      Math.abs(q.x-p.x)<p.rx+q.rx+32 && Math.abs(q.y-p.y)<p.ry+q.ry+48)).toBeFalse();
    for(const a of [-1,-.5,0,.5,1]) for(const b of [-1,0,1]) {
      const u=x+a*p.rx/SCALE,v=y+b*p.ry/SCALE;
      expect(r.verge(u,v)).toBeGreaterThan(.45);
      expect(['.','t']).toContain(r.ground(u,v));
    }
    if(p.work==='fish') expect(r.coast.near(x,y,6)).toBeTruthy();
    if(p.work==='pasture') expect(habitatElevation(x,y)).toBeGreaterThan(1600);
    if(p.work==='rice') expect(annualRain(x,y)).toBeGreaterThanOrEqual(1100);
  }
});

test('跨磚造景保留農具、麥捆與晒魚架，長明城不先抓港口立牌',()=>{
  const {ground,art}=scatterer(), seen=new Set<string>();
  const yards=hinterland(r,0,0,Math.max(...r.k.size)*SCALE);
  for(const key of yardArt) {
    expect(art[key]).toBeDefined();
    expect(landPack(key)).not.toBe('land');
  }
  for (const p of yards) {
    const nearby=localArt(r,p.x/SCALE,p.y/SCALE);
    for(const item of workYards([p],art)){
      if(yardArt.includes(item.key)) expect(nearby).toContain(item.key);
      const i=Math.floor(item.x/TILE),j=Math.floor(item.y/TILE);
      const tile=ground.scatter(i,j);
      expect(tile).toContainEqual(item);
      expect(item.h).toBeLessThanOrEqual(54);
      seen.add(p.town+'/'+item.key);
    }
  }
  expect(seen.has('長明城/prop-cart')).toBeTrue();
  expect(seen.has('石磨鎮/grain')).toBeTrue();
  expect(seen.has('三燈港/prop-fishrack')).toBeTrue();
  expect(localArt(r,...r.k.center.at)).not.toContain('prop-fishrack');
});
