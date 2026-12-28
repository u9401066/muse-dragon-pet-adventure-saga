import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../assets/ref/art-review070/dimensions.ts';
import { habitats, habitatAt, habitatElevation, annualRain, type Habitat } from '../src/engine/landform/ecology.ts';
import { heights } from '../src/engine/landform/index.ts';
import { climate } from '../src/engine/landform/climate.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { SCALE, type Pt } from '../src/engine/realm.ts';
import { realm } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { animalArt } from '../src/ui/world/fauna.ts';
import { Ground, TILE } from '../src/ui/world/land.ts';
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
function scatterer():Ground {
  const art = Object.fromEntries(LAND_ART.map(key=>{
    const [width,height] = dimensions(readFileSync(roadFile(key)))!;
    return [key,{width,height,naturalWidth:width,naturalHeight:height}];
  }));
  return Object.assign(Object.create(Ground.prototype),{realm:r,art,entries:[]});
}

test('逐線取樣大路與小徑，植株避開溪水和路面，換磚重建一致，校場內沒有大樹',()=>{
  const g = scatterer();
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
