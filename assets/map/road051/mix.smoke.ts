import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { roads } from '../../../docs/roads080/routes.json';
import { SCALE, sample } from '../../../src/engine/realm.ts';
import { habitatAt, habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../../src/engine/road-interactions.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { fieldId, fieldNote } from '../../../src/ui/nature/field-notes.ts';
import { placeIndex } from '../../../src/ui/place-index.ts';
import { lookedAt, realm, roadTraces, travelMarks } from '../../../src/ui/realm.ts';
import { Lookout, WaysideBook } from '../../../src/ui/Wayside.tsx';
import { fieldAt } from '../../../src/ui/world/exploration.ts';
import { animalAt, watchAnimal } from '../../../src/ui/world/fauna.ts';
import { buried, canopy, groundCover, vegetation, vegetationAt, winterCrown } from '../../../src/ui/world/vegetation.ts';
import { onPage } from '../../../tests/page.ts';
import { sun } from '../daylight/sun.ts';
import { habitatMix, pickPlant } from './mix.ts';
import { antiquities, relicsOf, selectSites, sitesOf, siteId } from './observations.ts';
import { edgeAffinity } from './visitors.ts';

const world = realm();

test('從低地、惡地、溪岸到銀脊雪岩，每隔二十五公尺檢查林帶交界的樹冠、低草與退雪後的地色',()=>{
  const zones = new Set<string>();
  let jump=0, tones=0;
  for(const [a,b,y] of [[460,530,548],[476,530,570],[960,970,1206.66],[336,354,702],
    [490,520,330],[742,800,421.28],[498,516,350]] as const) {
    let prev: {dense:number;lush:number;ground:number[]} | undefined;
    for(let i=a*10; i<=b*10; i++){
      const x=i/10, stand=vegetationAt(world,x,y,sample(i,y,22));
      if (stand===vegetation.sea) { prev=undefined; continue; }
      zones.add(habitatAt(world,x,y).id);
      const {dense,lush} = stand, ground=groundCover(world,x,y,'summer');
      if(prev){
        jump=Math.max(jump,Math.abs(dense-prev.dense),Math.abs(lush-prev.lush));
        for(let k=0;k<ground.length;k++) tones=Math.max(tones,Math.abs(ground[k]!-prev.ground[k]!));
      }
      prev={dense,lush,ground};
      if(!stand.trees.length) continue;
      const z=habitatElevation(x,y), key=canopy(stand,z,sample(i,y,8),sample(i,y,7));
      if(z<1500 && key==='taiwania') throw Error('撞月樹長到山腳了');
      if(z>=3500 && !/rock|crag/.test(key)) throw Error('碎石坡上還有樹 '+key);
    }
  }
  expect([...zones]).toEqual(expect.arrayContaining(['grove','dry','cloud','fir','scrub','alpine','frost','stream','badland']));
  expect(jump).toBeLessThan(.08);
  expect(tones).toBeLessThan(.04);
});

test('樹冠掛雪和低草覆雪在同一坡面錯開，轉身回看仍是同一株，退雪後地表露出原來的色調',()=>{
  const term=sun.term;
  try {
    const patch=()=>Array.from({length:48},(_,i)=>[
      !!winterCrown('camphor',513*SCALE+i,573*SCALE),
      buried('fern',529*SCALE+i,567*SCALE),
    ]);
    sun.term='winter';
    const plants=patch();
    for (const k of [0,1]) expect(new Set(plants.map(p=>p[k])).size).toBe(2);
    sun.term='summer';
    expect(patch().flat().some(Boolean)).toBeFalse();
    const base=groundCover(world,529,567,'summer'), dust=groundCover(world,529,567,'winter');
    for(let k=1;k<base.length;k++)expect(dust[k]!).toBeCloseTo(base[k]!*(1-dust[0]!),8);
    sun.term='winter';
    expect(patch()).toEqual(plants);
  } finally { sun.term=term; }
});

test('低地溪岸有林蔭和蕨草，河口保留兩岸與海邊的地貌', () => {
  const bank = habitatMix(world, 340, 702, 'first');
  expect(Math.min(bank.weights.森林, bank.weights.河岸)).toBeGreaterThan(.7);
  expect(Math.min(bank.plants.fern, bank.plants.camphor)).toBeGreaterThan(.4);
  const low = pickPlant(bank, 'low', sample(340, 702, 11));
  expect(low).toBeDefined();
  const { weights } = habitatMix(world, 629, 1121);
  expect(Math.min(weights.海岸, weights.河岸, weights.河口)).toBeGreaterThan(.7);
  expect(pickPlant(habitatMix(world, 340, 702), 'low', sample(340, 702, 11))).toBe(low);
});

test('從湯匙鳥澤走出半公里，溼地和泥地逐步退去', () => {
  const wet = habitatMix(world, 288, 1178);
  expect(wet.weights.溼地).toBeGreaterThan(.9);
  expect(wet.plants.reed).toBeGreaterThan(.8);
  let before = wet;
  for (let i = 1; i <= 20; i++) {
    const next = habitatMix(world, 288 + i / 10, 1178);
    for (const change of [before.weights.溼地 - next.weights.溼地, before.ground.mud - next.ground.mud]) {
      expect(change).toBeGreaterThanOrEqual(0);
      expect(change).toBeLessThan(.12);
    }
    before = next;
  }
  expect(before.weights.溼地).toBeLessThan(.1);
  expect(before.ground.mud).toBeLessThan(.1);
});

test('海上、冰斗湖心與湖岸水面都不放草木，跨季節重訪同一地磚會換雪景', () => {
  for (const [x, y] of [[592.13, 1123.24], [768, 378], [768, 375.5]] as const) {
    expect(!world.isLand(x, y) || world.isLake(x, y)).toBe(true);
    const water = habitatMix(world, x, y);
    expect(water.density + water.lush).toBe(0);
    expect(pickPlant(water, 'tree', .3)).toBeUndefined();
    expect(pickPlant(water, 'low', .8)).toBeUndefined();
    expect(vegetationAt(world,x,y,.5)).toBe(vegetation.sea);
  }
  const summer = habitatMix(world, 735, 470, 'summer');
  const winter = habitatMix(world, 735, 470, 'winter');
  expect(summer.plants.fir).toBeGreaterThan(.3);
  expect(winter.plants['fir-snow']).toBeCloseTo(summer.plants.fir);
  expect(winter.plants.fir).toBe(0);
  const story = habitatMix(world, 392, 755, 'summer', 1);
  expect(story.ground.snow).toBe(1);
  expect(story.plants.fern).toBe(0);
  expect(habitatMix(world, 392, 755, 'summer').plants.fern).toBeGreaterThan(0);
});

test('各段路的起點、途中和終點地色合計為一，撞月樹不下到低海拔', () => {
  expect(habitatMix(world, 560, 300).plants.taiwania).toBeGreaterThan(.3);
  for (const { pts } of roads) for (const i of [0, Math.floor(pts.length / 2), pts.length - 1]) {
    const [x, y] = pts[i]!;
    const m = habitatMix(world, x!, y!);
    const values = [m.density, m.lush, ...Object.values(m.weights), ...Object.values(m.plants), ...Object.values(m.ground)];
    expect(values.every(v => v >= 0 && v <= 1)).toBe(true);
    expect(Object.values(m.ground).reduce((a, b) => a + b)).toBeCloseTo(1, 8);
    if (m.elevation < 1500) expect(m.plants.taiwania).toBe(0);
  }
});

test('山羌在林緣逐漸出現，小白鷺守低地緩岸，兩者都不進高山雪坡',()=>{
  const forest=habitatMix(world,532.96985,586.34515,'first');
  const shore=habitatMix(world,472.78125,1240.87996,'first');
  const weights=(z:number)=>edgeAffinity({...forest,elevation:z});
  expect(edgeAffinity(forest).muntjac).toBeGreaterThan(0);
  expect(edgeAffinity(shore).egret).toBeGreaterThan(0);
  expect(weights(325).muntjac).toBe(0);
  expect(weights(525).muntjac).toBeCloseTo(weights(700).muntjac/2);
  expect(weights(3100)).toEqual({egret:0,muntjac:0});
  expect(edgeAffinity({...shore,slope:.12}).egret).toBe(0);
});

test('尋古從路心或路肩都能按到，路牌、村口、任務優先，退霧不會讓未開的路露出來',()=>{
  const before=world.mistStep;
  try {
    world.retreat(4);
    const marks=travelMarks(world,roadTraces,()=>'');
    const places=[...world.stops,...world.stations];
    expect(relicsOf(world)).toHaveLength(antiquities.length);
    for(const page of relicsOf(world)){
      for(const [x,y] of [page.at,page.stop]){
        expect(fieldAt(world,x,y,[])).toBe(page.id);
        expect(nearestMark(marks,x,y)).toBeUndefined();
        expect(nearestPlace(places,x,y)).toBeNull();
        expect(nearestSpot(world.spots,x,y)).toBe(-1);
      }
      const note=fieldNote(world,page.id)!;
      expect(note.remark?.sources?.[0]).toMatch(/^https:\/\//);
      expect(note.study?.choices.some(c=>!c.retry)).toBe(true);
    }
    // 在獨立的路網試封路，不把試走的路段帶回原地圖。
    const r=Object.create(world) as typeof world;
    selectSites(r.retreat(0),new Set(['pass-west']));
    for(const {at,id} of antiquities)if(r.fade(...at))expect(fieldAt(r,...at,[])).not.toBe(id);
    r.retreat(4);
    expect(relicsOf(r).map(x=>x.road)).toEqual(['pass-west','pass-west']);
  }finally{world.retreat(before);}
});

const click=(doc:Document,text:string)=>[...doc.querySelectorAll('button')].find(b=>b.textContent?.includes(text))!.click();
test('古道先看水窪再試腳步，兩種救法都能重讀，地圖仍只記一個點',async()=>{
  const before=world.mistStep,{progress}=defaultSave('旅人',7);
  const id='field-relic-track',flags=progress.flags;
  try {
    world.retreat(4);
    expect(placeIndex(progress,[]).some(p=>p.id===id)).toBeFalse();
    const visit=()=>createElement(Lookout,{id,flags,onClose:(seen=id)=>{flags.push(lookedAt(seen));},onSkip:()=>{}});
    await onPage(visit(),async(doc,step)=>{
      expect(doc.body.textContent).toContain('見習騎士');
      expect(doc.querySelector('.looking')).toBeNull();
      await step(()=>click(doc,'小水窪'));
      expect(doc.querySelectorAll('svg')).toHaveLength(4);
      await step(()=>click(doc,'第二塊'));
      expect(doc.body.textContent).toContain('這一步朝右');
      await step(()=>click(doc,'第四塊'));
      await step(()=>click(doc,'左腳'));
      expect(doc.body.textContent).toContain('跳起來');
      await step(()=>click(doc,'先離開'));
      expect(flags).not.toContain(lookedAt(id));
    });
    for(const [choice,key] of [['吸乾','dry'],['右腳','step']] as const){
      await onPage(visit(),async(doc,step)=>{
        if(key==='step')expect(doc.body.textContent).toContain('換黃狗守在他旁邊');
        await step(()=>click(doc,key==='step'?'回想':'小水窪'));
        await step(()=>click(doc,'第四塊'));
        await step(()=>click(doc,choice));
        expect(doc.body.textContent).toContain('生痕化石');
        expect(doc.body.textContent).toContain('這是真的嗎');
        await step(()=>click(doc,'記進手札'));
      });
      expect(flags).toContain(lookedAt(id+'-'+key));
      expect(placeIndex(progress,[]).filter(p=>p.id===id)).toHaveLength(1);
    }
    await onPage(createElement(WaysideBook,{flags}),async(doc,step)=>{
      await step(()=>click(doc,'溼袖子'));
      expect(doc.body.textContent).toContain('第四塊沒動');
      await step(()=>click(doc,'第四聲'));
      expect(doc.body.textContent).toContain('馬槽邊才敢停');
      expect(doc.body.textContent).not.toContain('第四塊沒動');
    });
  }finally{world.retreat(before);}
});

test('季節、晝夜和雨況隨翻圖時刻入手札，舊頁和新頁能一起讀，也不冒充目擊',async()=>{
  const before=world.mistStep,was={now:sun.now,term:sun.term,weather:sun.weather};
  const id='field-verge-harbor-road-1-summer',flags=[lookedAt(id)];
  try {
    sun.term='summer'; sun.now=12; sun.weather='dry';
    const day=fieldId(id,true);
    sun.now=22;
    const night=fieldId(id,false);
    sun.weather='rain';
    const rain=fieldId(id,true);
    expect([day,night,rain]).toEqual([id+'-day',id+'-night',id+'-rain']);
    sun.weather='snow'; sun.term='winter';
    expect(fieldId('field-verge-tower-hill-winter',true)).toEndWith('-snow');
    expect(fieldNote(world,night)?.look).toContain('蜂農點了盞燈');
    expect(fieldNote(world,day)?.look).toContain('蜂鑽進花裡');
    await onPage(createElement(Lookout,{id:rain,flags,onClose:(page=rain)=>{flags.push(lookedAt(page));}}),async(doc,step)=>{
      expect(doc.body.textContent).toContain('雨把花朵壓低了');
      expect(doc.querySelector('.looking')).toBeNull();
      await step(()=>click(doc,'翻圖'));
      await step(()=>click(doc,'顏色'));
      expect(doc.body.textContent).toContain('三片田都是白花');
      await step(()=>click(doc,'幾步'));
      expect(doc.body.textContent).toContain('蜜蜂');
      await step(()=>click(doc,'記進手札'));
    });
    expect(flags).toEqual([lookedAt(id),lookedAt(rain)]);
    await onPage(createElement(WaysideBook,{flags}),async(doc,step)=>{
      expect(doc.querySelectorAll('.found')).toHaveLength(2);
      await step(()=>click(doc,'下雨'));
      expect(doc.body.textContent).toContain('雨把花朵壓低了');
    });
    world.retreat(4);
    const {progress}=defaultSave('旅人',7);
    for(const site of sitesOf(world)){
      const key=siteId(site,site.zone==='tide'?'low':'winter');
      progress.flags.push(lookedAt(fieldId(key,true)));
      expect(placeIndex(progress,[]).filter(p=>p.id==='field-verge-'+site.road)).toHaveLength(1);
    }
  }finally{
    world.retreat(before);
    sun.now=was.now; sun.term=was.term;
    if(was.weather)sun.weather=was.weather;else delete sun.weather;
  }
});

test('林緣的黑冠麻鷺只在鏡頭內有食物時取圖，雨勢轉大或入夜會收起來',async()=>{
  const was={now:sun.now,term:sun.term,weather:sun.weather,story:sun.story};
  try{
    sun.now=12; sun.term='summer'; sun.weather='dry';
    const u=601.2,v=805,x=u*SCALE,y=v*SCALE;
    const site=animalAt(world,u,v,.11)!;
    expect(site.key).toBe('night-heron');
    const img={x,y,visible:false,alpha:0,rotation:0,flipX:false};
    let loaded=0;
    const update=watchAnimal(img,{...img},{...site,x,y,flip:false},true,async()=>{loaded++;return true;});
    const view={x:x-80,y:y-80,right:x+80,bottom:y+80};
    update(0,50,1,view,{x,y});
    expect(loaded).toBe(0);
    delete sun.weather;
    sun.story=[{id:'rain-at-noon',where:[{name:'林緣',at:[u,v],r:8}],rain:'light'}];
    update(650,50,1,{...view,right:x-100},{x,y});
    expect(loaded).toBe(0);
    update(700,50,1,view,{x,y});
    await Promise.resolve();
    update(750,50,1,view,{x,y});
    expect(loaded).toBe(1);
    expect(img.visible).toBeTrue();
    sun.weather='rain';
    update(1350,50,1,view,{x,y});
    expect(img.visible).toBeFalse();
    delete sun.weather;
    update(2000,50,1,view,{x,y});
    expect(img.visible).toBeTrue();
    sun.now=22;
    update(2050,50,1,view,{x,y});
    expect(img.visible).toBeFalse();
    expect(loaded).toBe(1);
  }finally{
    sun.now=was.now; sun.term=was.term; sun.story=was.story;
    if(was.weather)sun.weather=was.weather;else delete sun.weather;
  }
});

test('低語林兩個尋古點可以回頭找線索，記下來才在地圖出現',async()=>{
  const before=world.mistStep;
  try {
    world.retreat(4);
    const {progress}=defaultSave('旅人',7);
    for(const id of ['field-relic-wood','field-relic-carving']){
      const entry=fieldNote(world,id)!, choices=entry.study!.choices;
      const miss=choices.find(c=>c.retry)!, right=choices.find(c=>!c.retry)!;
      const sheet=createElement(Lookout,{id,flags:progress.flags,onClose:(seen=id)=>progress.flags.push(lookedAt(seen)),onSkip:()=>{}});
      expect(placeIndex(progress,[]).some(p=>p.id===id)).toBeFalse();
      await onPage(sheet,async(doc,step)=>{
        await step(()=>click(doc,entry.inspect));
        expect(doc.querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBeTruthy();
        await step(()=>click(doc,miss.label));
        expect(doc.body.textContent).toContain(miss.retry!);
        expect(progress.flags).not.toContain(lookedAt(id));
        await step(()=>click(doc,right.label));
        expect(doc.body.textContent).toContain(entry.note);
        await step(()=>click(doc,'記進手札'));
      });
      expect(placeIndex(progress,[]).filter(p=>p.id===id)).toHaveLength(1);
      await onPage(createElement(WaysideBook,{flags:progress.flags}),async(doc)=>{
        expect(doc.body.textContent).toContain(entry.name);
      });
    }
  }finally{world.retreat(before);}
});
