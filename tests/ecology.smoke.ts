import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../scripts/webp.ts';
import { habitats, habitatAt, habitatElevation, annualRain, weatherTerrain, type Habitat } from '../src/engine/landform/ecology.ts';
import { heights } from '../src/engine/landform/index.ts';
import { climate } from '../src/engine/landform/climate.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { schoolGate } from '../src/engine/landform/school.ts';
import { onSchoolBrook } from '../src/ui/world/school-brook.ts';
import { SCALE, type Pt } from '../src/engine/realm.ts';
import { kingdom } from '../src/ui/content.ts';
import { realm, roadPages, roadTraces } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { animalArt } from '../src/ui/world/fauna.ts';
import { farmAt, seasonalTile, hinterland, workYards, yardArt } from '../src/ui/world/hinterland.ts';
import { landPack, localArt } from '../src/ui/world/district.ts';
import { plotsAt } from '../assets/maps/route-land/fields.ts';
import { Ground, TILE, type Art } from '../src/ui/world/land.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';
import { groundCover, vegetation, snowCover } from '../src/ui/world/vegetation.ts';

const r = realm();
const sites:Record<Habitat['id'],Pt> = {
  sea:[610,1262], shore:[590,1116], meadow:[600,800], stream:[868,935], ravine:[587,337],
  grove:[440,775], dry:[450,520], pasture:[880,600], cloud:[512,542], fir:[560,300], frost:[465,375],
  marsh:[264.9,1180.04], mudflat:[1000,1052], silt:[868,950], badland:[950.51,1189.58],
  dune:[563,1134], scrub:[500,330], alpine:[505,350],
};

test('手札與散景共用王國棲地，低地、背風谷、高原、霧林及雪岩都能找到',()=>{
  for (const [id,p] of Object.entries(sites)) {
    expect(id).toBe(habitatAt(r,...p).id);
    const mix = groundCover(r,...p);
    expect(mix.reduce((a,b)=>a+b,0)).toBeCloseTo(1);
    if (id==='frost') expect(mix[0]).toBe(1);
    if (id==='shore') expect(mix[0]).toBe(0);
    if(id==='scrub' || id==='alpine') {
      expect(groundCover(r,...p,'summer')[0]).toBe(0);
      expect(groundCover(r,...p,'winter')[0]).toBeGreaterThan(.7);
    }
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
    const measured=climate(field,a,b), sampled=weatherTerrain(a,b);
    expect(Math.abs(annualRain(a,b)-measured.rain)).toBeLessThanOrEqual(17.5);
    for (const k of ['west','sea'] as const)
      expect(Math.abs(sampled[k]-measured[k])).toBeLessThanOrEqual(.015001);
    expect(sampled.basin).toBeWithin(0,1);
    expect(sampled.inlandKm).toBeGreaterThanOrEqual(0);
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

test('環形谷南口換磚時，路肩草叢與散生百合避開溪床',()=>{
  const {ground}=scatterer();
  const west=Math.floor(schoolGate[0]*SCALE/TILE),north=Math.floor(schoolGate[1]*SCALE/TILE);
  let banks=0;
  for(let i=west;i<=west+1;i++)for(let j=north;j<=north+1;j++){
    for(const plant of ground.scatter(i,j)){
      const x=plant.x/SCALE,y=plant.y/SCALE;
      if(!['lily','fern','reed','tea'].includes(plant.key) || !onSchoolBrook(x,y,2))continue;
      expect(onSchoolBrook(x,y,.4)).toBeFalse();
      banks++;
    }
  }
  expect(banks).toBeGreaterThan(0);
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
    if(p.work==='pasture'&&p.town!=='風鈴哨塔') expect(habitatElevation(x,y)).toBeGreaterThan(1600);
    if(p.town==='風鈴哨塔') expect(p.work).toBe('pasture');
    if(p.town==='無聲穀窖') expect(p.work).toBe('empty');
    if(x===578&&y===334) expect(p.work).toBe('mine');
  }
});

test('跨磚造景保留農具、空車與晒魚架，長明城不先抓港口立牌',()=>{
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
  expect(seen.has('石磨鎮/prop-cart')).toBeTrue();
  expect(seen.has('無聲穀窖/prop-dorn-cart')).toBeTrue();
  expect(seen.has('石磨鎮/grain')).toBeFalse();
  expect(seen.has('三燈港/prop-fishrack')).toBeTrue();
  expect(localArt(r,...r.k.center.at)).not.toContain('prop-fishrack');
});

test('千階田和百塘田的水田避開道路與舊站口，站名收進手札',()=>{
  for(const p of paddies){
    const x=p.x/SCALE,y=p.y/SCALE;
    const id='field-farm-'+Math.round(x*100)+'-'+Math.round(y*100)+'-second';
    expect(fieldNote(r,id)?.name).toContain(p.seed===817?'百塘田':'千階田');
    for(let a=-112;a<=112;a+=7)for(let b=-80;b<=80;b+=8){
      const u=x+a/SCALE,v=y+b/SCALE;
      expect(r.verge(u,v)).toBeGreaterThan(0);
      expect(r.dryLand(u,v)).toBeTrue();
      expect(inCreek(u,v)).toBeFalse();
      expect(nearestSpot(r.spots,u,v)).toBeLessThan(0);
    }
  }
});

test('城郊、梯田及百塘支渠換季時田界固定，只有走到農田旁才讀得到當季作物',()=>{
  const span=Math.max(...r.k.size)*SCALE;
  const yards=hinterland(r,0,0,span), fields=plotsAt(r,0,0,span);
  const farmland=[...yards.filter(y=>['wheat','radish','tea','roots','pasture'].includes(y.work)),
    ...fields.filter(f=>f.kind!=='coast'),...paddies];
  const seasons=['second','summer','first','winter'] as const;
  for (const p of farmland) {
    const x=p.x/SCALE,y=p.y/SCALE;
    const log=seasons.map(term=>farmAt(r,x,y,term)!);
    expect(new Set(log.map(f=>f.stage)).size).toBe(4);
    expect(log.every(f=>f.note && f.name===log[0]!.name && f.at[0]===x && f.at[1]===y)).toBeTrue();
    for(const a of [-p.rx,0,p.rx]) for(const b of [-p.ry,0,p.ry]) {
      const i=Math.floor((p.x+a)/TILE),j=Math.floor((p.y+b)/TILE);
      expect(seasonalTile(r,i*TILE,j*TILE,TILE)).toBeTrue();
    }
  }
  for (const p of [...yards.filter(y=>['wood','grain','fish'].includes(y.work)),...fields.filter(f=>f.kind==='coast')])
    expect(farmAt(r,p.x/SCALE,p.y/SCALE)).toBeUndefined();
  expect(farmAt(r,600,800)).toBeUndefined();
  expect(farmAt(r,604,809,'second')?.stage).toBe('麥苗冒出來了');
  expect(farmAt(r,604,809,'first')?.stage).toBe('收麥子');
  expect(farmAt(r,809,837)?.name).toBe('蘿蔔田');
  expect(farmAt(r,868,969)?.name).toBe('番薯田');
  expect(fieldNote(r,'field-farm-86700-96500-first')?.id).toBe('field-farm-old-ferry-roots-first');
  expect(farmAt(r,537,589,'first')?.stage).toBe('稻穗成熟');
  expect(fieldNote(r,'field-farm-60400-80900-first')?.name).toBe('長明城的麥田・秋天');
  expect(farmAt(r,604,809+82/SCALE+.74)?.name).toBe('麥田');
  expect(farmAt(r,604,809+82/SCALE+.76)).toBeUndefined();
  expect(farmAt(r,838.25,902.8,'winter')?.name).toBe('稻田');
  expect(seasonalTile(r,838*SCALE,902*SCALE,TILE)).toBeTrue();
  expect(seasonalTile(r,0,0,TILE)).toBeFalse();
  expect(farmAt(r,774,679,'second')?.name).toBe('牧草地');
  expect(farmAt(r,448,530,'winter')?.note).toContain('雨量較少');
  expect(farmAt(r,874,609,'summer')?.name).toBe('牧草地');
  expect(farmAt(r,589,795,'first')?.name).toBe('番薯田');
});

import { nearestMark, nearestPlace, nearestSpot } from '../src/engine/road-interactions.ts';
import { travelMarks } from '../src/ui/realm.ts';
import { fieldAt, giants, guideStones, forestClue } from '../src/ui/world/exploration.ts';
import { fieldId, fieldNote } from '../src/ui/nature/field-notes.ts';
import { paddies } from '../src/ui/world/field-corner.ts';
import { paceOf } from '../src/engine/realm.ts';
import { shoals } from '../src/ui/world/shoals.ts';
import { tidalStrips } from '../src/ui/world/tides.ts';
import { sun } from '../assets/map/daylight/sun.ts';

test('兩段巨木山徑全程可行，石堆避開大道，撞月樹留在溼潤霧林',()=>{
  const stones=guideStones(r),{ground}=scatterer();
  expect(stones).toHaveLength(10);
  const tiles=new Set<number>();
  function checkArea([x,y]:Pt) {
    const i=Math.floor(x*SCALE/TILE),j=Math.floor(y*SCALE/TILE);
    for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) {
      if(tiles.has(a*4096+b))continue;
      tiles.add(a*4096+b);
      for(const g of ground.scatter(a,b)){
        const u=g.x/SCALE,v=g.y/SCALE;
        if(g.key==='taiwania')expect(habitatElevation(u,v)).toBeGreaterThanOrEqual(1500);
        if(g.h>=52)expect(giants.some(({root:[i,j]})=>Math.abs(u-i)<3 && v>j-4 && v<j+3)).toBeFalse();
        if(/rock|basalt|crag/.test(g.key))expect(stones.some(({at:[i,j]})=>Math.hypot(u-i,v-j)<1.5)).toBeFalse();
      }
    }
  }
  for(const {at,id} of stones){
    expect(r.verge(...at)).toBeGreaterThan(.6);
    expect(fieldAt(r,...at,[])).toBe('field-trail-'+id);
    checkArea(at);
  }
  for(const tree of giants) {
    const {root,start}=tree;
    expect(habitatAt(r,...root).id).toBe('cloud');
    const field=heights(), weather=climate(field,...root);
    expect(Math.round(field.elevation(...root))).toBe(tree.metres);
    expect(Math.round(weather.rain)).toBe(tree.rain);
    if(tree.id==='mist'){
      expect(tree.key).toBe('taiwania');
      expect(habitatElevation(...root)).toBeGreaterThanOrEqual(1500);
      expect(field.elevation(...root)).toBeGreaterThanOrEqual(1500);
    } else {
      expect(tree.key).toBe('camphor');
      expect(habitatElevation(...root)).toBeLessThan(1500);
    }
    expect(habitatElevation(...root)).toBeLessThan(2500);
    expect(annualRain(...root)).toBeGreaterThan(1400);
    expect(forestClue(...start)).toBeUndefined();
    expect(fieldAt(r,...root,[])).toBe('field-tree-'+tree.id);
    checkArea(root);
    let last:string|undefined, clues=0;
    for(let i=0;i<=360;i++) {
      const x=start[0]+(root[0]-start[0])*i/360, y=start[1]+(root[1]-start[1])*i/360;
      expect(paceOf(r.ground(x,y))).toBeGreaterThan(0);
      const clue=forestClue(x,y);
      if(clue!==last && clue==='field-trail-'+tree.id)clues++;
      last=clue;
    }
    expect(clues).toBe(5);
  }
});

test('藍鵲結伴時，落腳點與見聞圖及任務痕跡相距至少一點二格',()=>{
  const {ground}=scatterer();
  const avoided=[roadPages.find(p=>p.id==='roadside-15')!.art,roadTraces.find(t=>t.id==='tr-r-horse-knock')!.at];
  for(const [x,y] of avoided){
    const i=Math.floor(x*SCALE/TILE),j=Math.floor(y*SCALE/TILE);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      for(const g of ground.scatter(a,b)) if(animalArt[g.key])
        expect(Math.hypot(x-g.x/SCALE,y-g.y/SCALE)).toBeGreaterThanOrEqual(1.2);
    }
  }
});

test('逐一找農地與河洲觀察位置，舊任務或居民優先時依然有可站的觀察點',()=>{
  const before=r.mistStep, old=sun.term;
  try {
    r.retreat(4);
    const marks=travelMarks(r,roadTraces,()=>'-'), places=[...r.stops,...r.stations];
    const free=(x:number,y:number)=>!nearestMark(marks,x,y)&&nearestSpot(r.spots,x,y)<0&&!nearestPlace(places,x,y);
    const span=Math.max(...r.k.size)*SCALE;
    let count=0;
    const ids=new Set<string>();
    for (const p of [...plotsAt(r,0,0,span),...hinterland(r,0,0,span),...paddies]) {
      const x=p.x/SCALE,y=p.y/SCALE;
      if(!farmAt(r,x,y))continue;
      let point:Pt|undefined;
      for(let u=x-2;u<=x+2&&!point;u+=.5)for(let v=y-1.7;v<y+2;v+=.5) {
        if(free(u,v)&&fieldAt(r,u,v,[])?.startsWith('field-farm-')&&farmAt(r,u,v)?.at[0]===x){point=[u,v];break;}
      }
      expect(point).toBeDefined();
      const notes=['first','winter','second','summer'].map(term=>{
        sun.term=term as NonNullable<typeof sun.term>;
        return fieldAt(r,...point!,[])!;
      });
      expect(new Set(notes).size).toBe(4);
      const old='field-farm-'+Math.round(x*100)+'-'+Math.round(y*100)+'-first';
      expect(notes[0]).toMatch(/^field-farm-[a-z-]+-first$/);
      expect(fieldNote(r,old)?.id).toBe(notes[0]!);
      ids.add(notes[0]!);
      expect(fieldNote(r,notes[0]!)!.name).toContain('秋天');
      expect(new Set(notes.map(id=>fieldNote(r,id)?.group)).size).toBe(1);
      count++;
    }
    // 三燈港北邊的菜圃挪過位置，挪以前寫下的還讀得到
    expect(fieldNote(r,'field-farm-59300-109700-first')?.id).toBe('field-farm-three-lamps-harbor-roots-first');
    expect(count).toBe(79);
    expect(ids.size).toBe(28);
    for(const b of shoals(r).sites){
      let found=false;
      for(const k of [-1,1])for(let d=1;d<4.5;d+=.25) {
        const x=b.x-Math.sin(b.angle)*d*k, y=b.y+Math.cos(b.angle)*d*k;
        if(free(x,y)&&fieldAt(r,x,y,[])===(b.sand?'field-silt':'field-gravel'))found=true;
      }
      expect(found).toBeTrue();
    }
  } finally { r.retreat(before); sun.term=old; }
});

test('潮池與沙灘只讀畫面上會漲退的潮段，離岸不會誤觸',()=>{
  for(const [x,y,type] of [[870.83,1231.77,'beach'],[1065.08,390.63,'rock']] as const){
    const coast=tidalStrips(r,{x:x*SCALE-200,y:y*SCALE-400,right:x*SCALE+200,bottom:y*SCALE+400});
    const id=fieldAt(r,x,y,coast)!;
    expect(id).toStartWith('field-'+type+'-');
    expect(fieldNote(r,id)?.remark?.text).toContain('月亮');
    expect(fieldAt(r,x,y,[])).toBeUndefined();
  }
});

test('從城外到林線，榕樹、紅檜、冷杉和圓柏落在能走的坡面，折返不換樹',()=>{
  const {ground}=scatterer();
  const stands:[string,number,number,number,number][]=[
    ['banyan',609.73,795.72,0,800],['red-cypress',592.1,469.22,1200,2400],
    ['fir',563.11,306.87,1800,2800],['juniper',769.21,421.28,2660,3480],
  ];
  for(const [key,x,y,low,high] of stands) {
    const tile=()=>ground.scatter(Math.floor(x*SCALE/TILE),Math.floor(y*SCALE/TILE));
    const trees=tile().filter(g=>g.key===key);
    expect(trees.length).toBeGreaterThan(0);
    expect(tile().filter(g=>g.key===key)).toEqual(trees);
    for(const t of trees){
      const u=t.x/SCALE,v=t.y/SCALE,z=habitatElevation(u,v);
      expect(r.ground(u,v)).not.toBe('^');
      expect(z).toBeGreaterThanOrEqual(low);
      expect(z).toBeLessThanOrEqual(high);
      if(key==='juniper')expect(t.h).toBeLessThan(80);
    }
  }
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { lines as walkLines } from '../src/ui/nature/walk-lines.ts';
import { FieldText, WaysideBook, Lookout } from '../src/ui/Wayside.tsx';
import { lookedAt } from '../src/ui/realm.ts';
import { fieldWords } from '../src/ui/nature/field-notes.ts';

test('同地同季只收一筆，舊田號能合併，新田號不含座標，手札依地景分段',()=>{
  const notes=['field-farm-60400-80900-first','field-farm-59600-81800-first',
    'field-farm-everlight-wheat-first','field-farm-everlight-wheat-winter',
    'field-farm-castle-south-wheat-first','field-tree-pass','field-tree-mist','field-rock-high','field-gravel'];
  const html=renderToStaticMarkup(createElement(WaysideBook,{flags:notes.map(lookedAt)}));
  expect(html.match(/長明城的麥田・秋天/g)).toHaveLength(1);
  expect(html).toContain('長明城的麥田・冬天');
  expect(html).toContain('長明城南邊大路旁的麥田');
  for(const heading of ['田裡','大樹','海邊','河邊'])expect(html).toContain('<h3>'+heading+'</h3>');
  expect(html).toContain('七井東坡的撞月樹');
  expect(html).toContain('南嶺霧林的老樟樹');
  expect(html).toContain('河中間的石頭灘');
  expect(fieldNote(r,'field-farm-everlight-wheat-first')?.url).toBeTruthy();
  expect(fieldNote(r,'field-farm-hundred-ponds-rice-second')?.url).toBeUndefined();
  for(const id of ['field-farm-everlight-wheat-winter','field-farm-everlight-wheat-second']) {
    const card=renderToStaticMarkup(createElement(Lookout,{id,onClose(){}}));
    expect(card).not.toContain('class="looking');
  }
  for(const n of fieldWords()){
    expect(n).toBeDefined();
    expect(n!.look+n!.note).not.toMatch(/臺灣|魯凱族|大安溪|年雨量|海拔約/);
  }
  expect(fieldNote(r,'field-tree-mist')?.remark?.text).toContain('魯凱族');
  expect(fieldNote(r,'field-farm-nowhere-wheat-first')).toBeUndefined();
  expect(fieldNote(r,'field-farm-00000-99999-first')).toBeUndefined();
});

test('潮池只在退潮與低潮露出，固定天色不請孩子等浪，每一則都有安全提醒',()=>{
  const prev=sun.mode;
  try {
    sun.mode='day';
    for(const stage of ['high','low','rising','falling']) {
      const rock=fieldNote(r,'field-rock-'+stage)!, sand=fieldNote(r,'field-beach-'+stage)!;
      const exposed=stage==='low'||stage==='falling';
      expect(rock.action).toBe(exposed?'在岸上看潮池':'看看礁石邊的海水');
      expect(!!rock.url).toBe(exposed);
      expect(sand.url).toContain('tide-sand');
      for(const n of [rock,sand]){
        expect(n.remark?.text).toContain('跟大人一起去');
        expect(n.note).not.toMatch(/等一下|等水退|下一道浪/);
      }
    }
    expect(fieldNote(r,'field-beach-rising')?.note).toContain('溼溼的沙');
    sun.mode='real';
    expect(fieldNote(r,'field-beach-rising')?.note).toContain('石頭');
  } finally {sun.mode=prev;}
});

import { traces } from '../src/ui/world/old-shores.ts';
test('四處古地景都可由路肩走近，沒有搶走原本的任務，調查後能在手札重讀',()=>{
  const before=r.mistStep;
  try{
    r.retreat(4);
    const marks=travelMarks(r,roadTraces,()=>'-'),places=[...r.stops,...r.stations];
    const html=renderToStaticMarkup(createElement(WaysideBook,{flags:traces.map(t=>lookedAt(t.id))}));
    expect(html).toContain('古地景');
    for(const {at:[x,y],name,id,url,width} of traces){
      const road=r.roads.near(x,y,id==='field-past-rim'?24:4)!;
      expect(road.d*SCALE).toBeGreaterThan(width/2);
      for(let i=0;i<=32;i++){
        const a=x+(road.at[0]-x)*i/32,b=y+(road.at[1]-y)*i/32;
        expect(r.ground(a,b),id).toMatch(/^[.t=]$/);
      }
      expect(nearestMark(marks,x,y)).toBeFalsy();
      expect(nearestSpot(r.spots,x,y)).toBeLessThan(0);
      expect(nearestPlace(places,x,y)).toBeFalsy();
      expect(fieldAt(r,x,y,[])).toBe(id);
      expect(fieldNote(r,id)?.url).toBe(url);
      // 小龍不在身邊時，哪一處都不寫牠
      const seen=fieldNote(r,fieldId(id,false))!;
      expect(seen.look+seen.note).not.toContain('小龍');
      expect(seen.group).toBe(id);
      expect(html).toContain(name);
    }
  }finally{r.retreat(before);}
});

test('冬季山路有積雪，夏天低地只在故事指定範圍內覆雪',()=>{
  for(const z of [1680,2030]){
    expect(snowCover(575,425,z,'winter')).toBe(1);
    expect(snowCover(575,425,z,'summer')).toBe(0);
  }
  // 長明城、石磨鎮這些低地冬天不積雪，北倉和更高的站都是雪地（故事天氣表）
  const white=(name:string)=>{const [x,y]=[...r.stops,kingdom.finale].find(p=>p.name===name)!.at;return snowCover(x,y,habitatElevation(x,y),'winter');};
  expect(['長明城','石磨鎮','三燈港','灰渡'].map(white)).toEqual([0,0,0,0]);
  for(const name of ['北倉鎮','無聲穀窖','衡塔','雷痕崖','星塔'])expect([name,white(name)>=.5]).toEqual([name,true]);
  for(const w of [0,.3,1]){
    const mix=groundCover(r,600,800,'summer',w);
    expect(mix[0]).toBeCloseTo(w);
    expect(mix.reduce((a,b)=>a+b,0)).toBeCloseTo(1);
  }
});

test('路上故事從手札翻開，找得到開頭、結尾和剖面，順序也正確', () => {
  expect(Object.keys(walkLines).length).toBeGreaterThan(0);
  for (const [id, story] of Object.entries(walkLines)) {
    const entry = fieldNote(r,id)!;
    const page = renderToStaticMarkup(createElement(FieldText,{entry,open:true,reading:true}));
    expect(page, id).toContain(story.look);
    expect(page.indexOf(story.note), id).toBeGreaterThan(page.indexOf(story.look));
    expect(page, id).toContain('<polyline');
    const first = renderToStaticMarkup(createElement(FieldText,{entry,open:false}));
    expect(first, id).not.toContain(story.note);
  }
});
