import { lend, giveBack } from './kit/borrow.ts';
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../scripts/webp.ts';
import { sun } from '../assets/map/daylight/sun.ts';
import { riverNear } from '../src/engine/landform/channel.ts';
import { habitatAt, habitatElevation } from '../src/engine/landform/ecology.ts';
import { inCreek } from '../src/engine/landform/streams.ts';
import { SCALE } from '../src/engine/realm.ts';
import { realm } from '../src/ui/realm.ts';
import { roadFile } from '../src/ui/road/art.ts';
import { animalArt, watchAnimal, lookouts } from '../src/ui/world/fauna.ts';
import { hold, on } from '../src/ui/world/link.ts';
import { Ground, TILE, type Growth } from '../src/ui/world/land.ts';
import { LAND_ART } from '../src/ui/world/land-art.ts';

function woodland() {
  const r = realm();
  const art = Object.fromEntries(LAND_ART.map(key=>{
    const [width,height] = dimensions(readFileSync(roadFile(key)))!;
    return [key,{width,height,naturalWidth:width,naturalHeight:height}];
  }));
  const ground:Ground = Object.assign(Object.create(Ground.prototype),{realm:r,art,entries:[]});
  return {r,ground};
}

test('河段與森林各有訪客，跨磚折返仍在原處，落腳與小跳都留在路外乾岸',()=>{
  const {r,ground} = woodland();
  const sites = [
    ['source','dipper',803.2,669.81], ['middle','kingfisher',348.48,686.8],
    ['lower','egret',864.39,935.25], ['meadow','magpie',575.963,798.081],
    ['cloud','muntjac',593.719,469.327], ['fir','mikado',626.85,233.25],
    ['meadow','leopard-cat',576.30,798.446], ['meadow','night-heron',601.578,805.054],
  ] as const;
  for (const [habitat,key,x,y] of sites) {
    const visit = () => ground.scatter(Math.floor(x*SCALE/TILE),Math.floor(y*SCALE/TILE));
    const group = visit();
    expect(visit()).toEqual(group);
    const a = group.find(g=>g.key === key && Math.hypot(g.x-x*SCALE,g.y-y*SCALE)<1)!;
    expect(a).toBeDefined();
    // 最前方的樹可能從隔壁那一磚伸過來，連腳影和鳥的小跳都要看得見。
    const left=Math.floor(a.x/TILE), top=Math.floor(a.y/TILE);
    for (let i=left-1;i<=left+1;i++) for(let j=top;j<=top+1;j++) {
      const cover=ground.scatter(i,j).filter(t=>t.h>=42 && t.y>=a.y && t.y-a.y<t.h &&
        Math.abs(t.x-a.x)<(t.w+a.w)*.5+6);
      expect(cover).toEqual([]);
    }
    const u = a.x/SCALE, v = a.y/SCALE;
    expect(riverNear(r,u,v,3.8)?.stage ?? habitatAt(r,u,v).id).toBe(habitat);
    const reach = (a.w/2+6)/SCALE;
    expect(r.verge(u,v)).toBeGreaterThan(reach);
    expect(r.dryLand(u,v,reach)).toBeTrue();
    expect(inCreek(u,v,reach)).toBeFalse();
    const [width,height] = dimensions(readFileSync(animalArt[key]!))!;
    expect(Math.abs(width!/height! - a.w/a.h)).toBeLessThan(.1);
  }
});

test('沿路走可以從大道中央看到五種動物，各有三個落腳點，不踩路、不下水、不擠進農田',()=>{
  const {r,ground}=woodland();
  for(const [key,points] of Object.entries(lookouts)) {
    expect(points.length).toBeGreaterThanOrEqual(3);
    for(const [x,y] of points) {
      const road=r.roads.near(x,y,3)!;
      expect(road?.d).toBeLessThan(2.65);
      expect(r.ground(...road.at)).toBe('=');
      expect(r.verge(x,y)).toBeGreaterThan(1);
      expect(r.dryLand(x,y,.6)).toBeTrue();
      expect(inCreek(x,y,.6)).toBeFalse();
      const z=habitatElevation(x,y);
      if(key==='dipper')expect(z).toBeGreaterThanOrEqual(500);
      if(key==='mikado')expect(z).toBeGreaterThanOrEqual(1800);
      if(['dipper','kingfisher','egret'].includes(key))expect(!!riverNear(r,x,y,3.8)||inCreek(x,y,2.2)).toBeTrue();
      const group=ground.scatter(Math.floor(x*SCALE/TILE),Math.floor(y*SCALE/TILE));
      expect(group.some(a=>a.key===key&&Math.hypot(a.x-x*SCALE,a.y-y*SCALE)<1),key+' '+x+','+y).toBeTrue();
    }
  }
});

test('跨磚的藍鵲先後跟跳、小白鷺沿乾岸錯開探食，晚載入與暫停不打亂動作',async()=>{
  const {r,ground} = woodland();
  const hour = sun.now, paused = hold.on;
  function actor(g:Growth,still:boolean) {
    const image = () => ({x:g.x,y:g.y,visible:false,alpha:0,rotation:0,flipX:g.flip});
    const img = image(), shade = image();
    return {g,img,shade,update:watchAnimal(img,shade,g,still,async()=>true)};
  }
  try {
    sun.now = 12;
    hold.on = false;
    for (const [key,u,v,count] of [['magpie',576,798,3],['egret',864.2,935.8,2]] as const) {
      const x = u*SCALE, y = v*SCALE;
      const view = {x:x-140,y:y-140,right:x+140,bottom:y+140};
      const party = {x:x+180,y};
      const birds:Growth[] = [];
      const row = Math.floor(y/TILE), col = Math.floor(x/TILE);
      for (let i=col-1;i<=col+1;i++) for (let j=row-1;j<=row+1;j++)
        birds.push(...ground.scatter(i,j).filter(a=>a.key===key && Math.hypot(a.x-x,a.y-y)<90));
      expect(birds).toHaveLength(count);
      if (key==='magpie') expect(new Set(birds.map(b=>Math.floor(b.x/TILE))).size).toBe(2);
      for (const a of birds) {
        const p = a.x/SCALE, q = a.y/SCALE, reach = (a.w/2+6)/SCALE;
        expect(r.verge(p,q)).toBeGreaterThan(reach);
        expect(r.dryLand(p,q,reach)).toBeTrue();
        expect(inCreek(p,q,reach)).toBeFalse();
        if (key==='egret') expect(riverNear(r,p,q,3.8)?.stage).toBe('lower');
        else { expect(['grove','meadow']).toContain(habitatAt(r,p,q).id); expect(habitatElevation(p,q)).toBeGreaterThanOrEqual(150); }
      }
      const actors = birds.map(b=>actor(b,false));
      const fixed = actor(birds[0]!,true);
      const moved = new Set<Growth>();
      for (let time=0;time<=12_000;time+=40) {
        fixed.update(time,40,1,view,party,time);
        const active:Growth[] = [];
        for (const [i,{g,img,shade,update}] of actors.entries()) {
          if (time < i*240) continue;
          update(time,40,1,view,party,time);
          expect(Math.abs(img.x-g.x)).toBeLessThanOrEqual(6);
          expect(shade.x).toBe(img.x);
          expect(shade.y).toBe(g.y);
          if (time<1200 || (key==='magpie' ? img.y===g.y : Math.abs(img.rotation)<.06)) continue;
          active.push(g);
          moved.add(g);
          hold.on = true;
          const pose = {...img}, shadow = {...shade};
          update(time+40,40,1,view,party,time+40);
          expect(img).toEqual(pose);
          expect(shade).toEqual(shadow);
          hold.on = false;
        }
        expect(active.length).toBeLessThanOrEqual(1);
        await Promise.resolve();
      }
      expect(moved.size).toBe(count);
      expect(fixed.img).toMatchObject({x:fixed.g.x,y:fixed.g.y,rotation:0,visible:true});
    }
  } finally {
    sun.now = hour; hold.on = paused;
  }
});

test('原地入夜，鳥影淡去、石虎現身；畫外、霧中、暫停時不記，減少動態仍可觀察',async()=>{
  const hour = sun.now, paused = hold.on;
  const party = {x:575*SCALE,y:798.4*SCALE};
  const view = {x:party.x-120,y:party.y-120,right:party.x+120,bottom:party.y+120};
  const loads:string[] = [], sightings:string[] = [];
  const off = on('sighting',(key,x,y)=>sightings.push(`${key} ${Math.floor(x)} ${Math.floor(y)}`));
  function actor(key:string, u:number, v:number, still:boolean) {
    const g = {key,x:u*SCALE,y:v*SCALE,w:25,h:20,flip:false};
    const image = () => ({x:g.x,y:g.y,visible:false,alpha:0,rotation:0,flipX:false});
    const img = image(), shade = image();
    const update = watchAnimal(img,shade,g,still,async()=>{ loads.push(key); return true; });
    return {img,shade,update};
  }
  const bird = actor('magpie',575.963,798.081,false), cat = actor('leopard-cat',576.300,798.446,true);
  let time = 0;
  async function walk(frames:number, fog=1) {
    for (let i=0;i<frames;i++) {
      time+=50;
      for (const a of [bird,cat]) a.update(time,50,fog,view,party);
      await Promise.resolve();
    }
  }
  try {
    sun.now = 12;
    hold.on = false;
    view.x -= 250; view.right -= 250;
    await walk(4);
    expect(loads).toEqual([]);
    view.x += 250; view.right += 250;
    await walk(20,.3);
    expect(loads).toEqual(['magpie']);
    expect(sightings).toEqual([]);
    try{
      await walk(5);
      lend('document',{hidden:true});
      await walk(1);
      expect(sightings).toEqual([]);
    }finally{
      giveBack();
    }
    await walk(10);
    expect(sightings).toEqual(['magpie 575 798']);
    sun.now = 23;
    hold.on = true;
    await walk(5);
    expect(bird.img.alpha).toBeGreaterThan(0);
    expect(bird.img.alpha).toBeLessThan(1);
    await walk(10);
    expect(bird.img.visible || bird.shade.visible).toBeFalse();
    expect(cat.img.visible && cat.shade.visible).toBeTrue();
    expect(cat.img.rotation).toBe(0);
    expect(sightings).toHaveLength(1);
    hold.on = false;
    await walk(20);
    expect(sightings).toEqual(['magpie 575 798','leopard-cat 576 798']);
    expect(loads).toEqual(['magpie','leopard-cat']);
  } finally {
    off(); sun.now = hour; hold.on = paused;
  }
});

test('林裡的山羌和帝雉會抬頭聽腳步，人走遠才繼續低頭，腳影留在原地',async()=>{
  const hour=sun.now, paused=hold.on;
  try{
    hold.on=false;sun.now=7.5;
    for(const key of ['muntjac','mikado']){
      const g={key,x:400,y:500,w:24,h:20,flip:true};
      const pose=()=>({x:g.x,y:g.y,flipX:g.flip,visible:false,rotation:0,alpha:0});
      const body=pose(),shade=pose(),watch=watchAnimal(body,shade,g,false,async()=>true);
      const view={x:190,y:300,right:610,bottom:700};
      const run=(x:number)=>{for(let i=0;i<100;i++)watch(40*i,40,1,view,{x,y:500},40*i);};
      run(400);await Promise.resolve();
      run(400);
      expect(body.visible).toBeTrue();
      expect(body.rotation).toBeLessThan(-.04);
      expect([body.x,body.y,shade.x,shade.y]).toEqual([400,500,400,500]);
      run(590);
      expect(body.rotation).toBeGreaterThan(-.02);
    }
  }finally{sun.now=hour;hold.on=paused;}
});

test('王國新增的觀察點在實際地磚能入鏡，走近才載圖，手札有對照圖與線索',async()=>{
  const { haunts, guests, visiting } = await import('../src/ui/world/guests.ts');
  const { notes } = await import('../src/ui/nature/wild-notes.ts');
  const { riddleById } = await import('../src/ui/nature/clues.ts');
  const {r,ground}=woodland();
  const old=sun.term,hour=sun.now,paused=hold.on,mist=r.faded,seen:string[]=[];
  const off=on('sighting',key=>seen.push(key));
  try{
    r.retreat(4);hold.on=false;
    const keys=Object.keys(guests) as (keyof typeof guests)[];
    expect(keys).toHaveLength(22);
    for(const key of keys){
      const {w,h}=guests[key];
      const [width,height]=dimensions(readFileSync(animalArt[key]!))!;
      expect(width!).toBeGreaterThanOrEqual(w*3);
      expect(height!).toBeGreaterThanOrEqual(h*3);
      expect(notes[key].image).toBeTruthy();
      expect(riddleById.get(key)?.trace).toBeTruthy();
      // 每次從適合出沒的季節勘地。花季的草木會擋住個別位置，逐一找到能看清楚的一處。
      sun.term=key==='salamander'?'summer':key==='spoonbill'?'winter':'second';
      let g: Growth|undefined;
      for(const [a,b] of haunts[key]){
        const candidates=ground.scatter(Math.floor(a*SCALE/TILE),Math.floor(b*SCALE/TILE));
        g=candidates.find(t=>t.key===key&&Math.hypot(t.x-a*SCALE,t.y-b*SCALE)<1);
        if(g)break;
      }
      expect(g?.key).toBe(key);
      const {x,y}=g!,u=x/SCALE,v=y/SCALE;
      expect(r.verge(u,v)).toBeGreaterThan(.9);
      if(['anemones','hermit-crabs','oyster'].includes(key)){
        expect(r.isLand(u,v)).toBeFalse();
        expect(r.coast.near(u,v,.65)).toBeTruthy();
      }else if(['green-turtle','humpback-dolphin','milkfish'].includes(key)){
        expect(r.isLand(u,v)).toBeFalse();
        expect(r.ground(u,v)).toBe('b');
      }else expect(r.dryLand(u,v,.5)).toBeTrue();
      const pose=()=>({x,y,visible:false,alpha:0,rotation:0,flipX:false});
      let loads=0,time=0;
      const body=pose(),update=watchAnimal(body,pose(),g!,false,async()=>{loads++;return true;});
      const party={x,y},view={x:x-120,y:y-120,right:x+120,bottom:y+120};
      for(const t of [12,20,7.25,16.75,10,14,8.5,15.5]){
        if(!visiting(key,t,sun.term,false,.5))continue;
        sun.now=t;
        update(time,50,1,{...view,right:x-150},party);
        expect(loads).toBe(0);
        for(let frame=0;frame<30;frame++){
          update(time+=50,50,1,view,party);
          await Promise.resolve();
        }
        if(loads)break;
      }
      expect(loads).toBe(1);
      expect(seen.at(-1)).toBe(key);
      expect(body.visible).toBeTrue();
    }
    expect(seen).toHaveLength(keys.length);
  }finally{off();r.retreat(mist);sun.term=old;sun.now=hour;hold.on=paused;}
});

test('百塘輪灌、雨後與枯水的蛙聲，走近先靜下來，停步後恢復。重畫地磚仍是原來的田埂',async()=>{
  const {Neighbours,fieldWater}=await import('../src/ui/world/neighbours.ts');
  const {r,ground}=woodland(),before=sun.term,hour=sun.now,weather=sun.weather,mist=r.faded;
  try{
    sun.term='summer';sun.now=20;sun.weather='still';r.retreat(4);
    const at=()=>ground.scatter(Math.floor(838.75*SCALE/TILE),Math.floor(901.5*SCALE/TILE)).filter(g=>g.key==='farmland-frog');
    const frogs=at();
    expect(frogs.length).toBeGreaterThanOrEqual(2);
    expect(at()).toEqual(frogs);
    const home=frogs[0]!,{x,y}=home;
    expect(r.dryLand(x/SCALE,y/SCALE,.5)).toBeTrue();
    const view={x:x-170,y:y-260,right:x+170,bottom:y+260};
    const local=new Neighbours(),frog=local.add(home,.25)!;
    const far=local.add({...home,x:x+2*SCALE},.45)!;
    local.step(300,view,{x,y},false);
    expect(frog.water).toBe(1);expect(frog.quietUntil).toBeGreaterThan(1900);
    expect(far.quietUntil).toBe(0);
    expect(frog.calls(300)).toBeFalse();
    local.step(3800,view,{x,y},false);
    expect(frog.calls(3800)).toBeTrue();
    local.step(4050,view,{x,y},true);
    expect(frog.calls(4050)).toBeFalse();
    const dry={rain:0,ground:'dry'} as const;
    expect(fieldWater(2,'summer',dry)).toBe(0);
    expect(fieldWater(2,'summer',{...dry,ground:'wet'})).toBe(1);
    expect(fieldWater(20,'winter',dry)).toBe(0);
    expect(fieldWater(20,'second',dry)).toBeGreaterThan(fieldWater(22,'second',dry));
  }finally{sun.term=before;sun.now=hour;if(weather)sun.weather=weather;else delete sun.weather;r.retreat(mist);}
});

test('三燈灣的魚群不靠手札辨識鄰居。沿航線游過白背豚，散開、留下水紋再聚攏',async()=>{
  const {Neighbours}=await import('../src/ui/world/neighbours.ts');
  const {r,ground}=woodland(),before=sun.term,hour=sun.now,mist=r.faded,paused=hold.on;
  try{
    sun.now=12;sun.term='summer';r.retreat(4);hold.on=false;
    const all=ground.scatter(Math.floor(573.75*SCALE/TILE),Math.floor(1314.56*SCALE/TILE));
    const fish=all.find(g=>g.key==='milkfish'&&g.x===573.75*SCALE)!;
    const dolphin=all.find(g=>g.key==='humpback-dolphin'&&g.x===fish.x)!;
    const scene=new Neighbours(),local=scene.add(fish,.3)!,hunter=scene.add(dolphin,.2)!;
    const {x,y}=fish,view={x:x-160,y:y-220,right:x+160,bottom:y+220},party={x:x+35,y:y-105};
    const pose=()=>({x,y,visible:false,alpha:0,rotation:0,flipX:false});
    const body=pose();let traces=0,spread=0,closed=false;
    const tick=watchAnimal(body,pose(),fish,false,async()=>true,undefined,local,()=>traces++);
    for(let t=0;t<=14000;t+=50){
      scene.step(t,view,party,false);
      tick(t,50,1,view,party,t);
      await Promise.resolve();
      expect(r.isLand(body.x/SCALE,body.y/SCALE)).toBeFalse();
      expect(local.dy).toBeGreaterThanOrEqual(0);
      spread=Math.max(spread,body.y-y);
      if(spread>8 && body.y-y<1)closed=true;
    }
    expect(spread).toBeGreaterThan(8);expect(closed).toBeTrue();expect(traces).toBeGreaterThan(0);
    hold.on=true;
    const last=body.y;
    tick(15000,50,1,view,party,14000);
    expect(body.y).toBe(last);
    scene.remove(hunter);scene.step(16000,view,party,false);
    expect(local.startled).toBeFalse();
    scene.add(dolphin,.2);sun.now=23;
    scene.step(16200,view,party,false);expect(local.startled).toBeFalse();
  }finally{sun.term=before;sun.now=hour;hold.on=paused;r.retreat(mist);}
});

test('十八種棲地各有風水變化，沿路只算近景，靜止畫面不重畫',async()=>{
  const {skyAt}=await import('../assets/map/daylight/weather.ts');
  const {habitats}=await import('../src/engine/landform/ecology.ts');
  const {cycleAt}=await import('../src/ui/world/habitat-cycle.ts');
  const {HabitatSigns}=await import('../src/ui/world/habitat-signs.ts');
  const r=realm(),mist=r.faded;
  const sky={...skyAt(sun,837,900),ground:'dry' as const,still:false,wind:{dx:1,dy:0,force:.64},rain:0,fog:0,snow:0};
  delete sky.water;
  const points={
    sea:[575.647,1309.125],shore:[590.9,1118.447],stream:[798.808,669.395],ravine:[444.86,460.17],
    marsh:[278.33,1085.96],mudflat:[1073.88,1039.27],silt:[870.994,962.141],badland:[951.652,1191.392],
    dune:[534,1171.4],scrub:[762.33,380.03],alpine:[505,350],frost:[500,350],fir:[563.03,308.5],
    cloud:[487.852,549.597],pasture:[869.81,606.475],dry:[645.667,413.086],grove:[198.543,844.469],meadow:[837.568,900.074],
  } satisfies Record<keyof typeof habitats,[number,number]>;
  const layer=new HabitatSigns();
  let marks=0;
  const ink=new Proxy({} as Parameters<typeof layer.draw>[0],{get:(_,name)=>(...args:number[])=>{
    if(/^fill(Ellipse|Circle|Triangle)|^stroke|^lineBetween/.test(String(name)))marks++;
    if(args.some(x=>!Number.isFinite(x)))throw Error('地表座標溢出');
    return ink;
  }});
  try{
    r.retreat(4);let t=0;
    for(const {id} of Object.values(habitats)){
      const [u,v]=points[id];
      expect(habitatAt(r,u,v).id).toBe(id);
      const day=cycleAt(id,'summer',12,sky,.18);
      const night=cycleAt(id,'winter',18,{...sky,ground:'snow'},.86);
      expect(day.forage).toBeGreaterThan(night.forage);
      const view={x:u*SCALE-195,y:v*SCALE-422,right:u*SCALE+195,bottom:v*SCALE+422};
      for(let j=0;j<20;j++){
        marks=0;layer.draw(ink,r,view,t+=.05,sky,()=>0);
        expect(marks).toBeLessThanOrEqual(72);
      }
      expect(marks).toBeGreaterThan(0);
      marks=0;layer.draw(ink,r,view,t,{...sky,still:true},()=>0);
      expect(marks).toBe(0);
    }
    expect(cycleAt('stream','second',9,{...sky,water:'rise'},0).access).toBeLessThan(.2);
    expect(cycleAt('mudflat','second',9,sky,.92).access).toBeLessThan(.3);
  }finally{r.retreat(mist);}
});

test('三十種動物都接進環境作息，附近警戒只傳一回，鄰居離開就解除',async()=>{
  const {animals}=await import('../src/ui/nature/sightings.ts');
  const {Neighbours}=await import('../src/ui/world/neighbours.ts');
  const local=new Neighbours(realm()),hour=sun.now,term=sun.term;
  const x=837*SCALE,y=900*SCALE;
  try{
    sun.now=18;sun.term='second';
    for(const key of Object.keys(animals)){
      const a=local.add({key,x,y},.15);
      expect(a).toBeDefined();
      local.remove(a);
    }
    expect(local.add({key:'stone',x,y},.6)).toBeUndefined();
    const herd=[0,1.8,3.6].map(step=>local.add({key:'muntjac',x:x+step*SCALE,y},.2)!);
    for(const g of herd)g.awake=true;
    const view={x:x-196,y:y-320,right:x+196,bottom:y+320};
    local.step(200,view,{x,y},false);
    expect(herd.map(g=>g.alarm)).toEqual([1,.87,0]);
    local.remove(herd[0]);
    local.step(400,view,{x,y},false);
    expect(herd[1]!.alarm).toBe(0);
    sun.now=6.1;
    const leaf=local.add({key:'tea-leafhopper',x,y},.86)!;
    const swallow=local.add({key:'swallow',x:x+SCALE,y,flock:{seed:.49}},.1)!;
    local.step(600,view,{x,y},false);
    expect(leaf.alarm).toBe(.87);
    local.remove(swallow);
    local.step(800,view,{x,y},false);
    expect(leaf.alarm).toBe(0);
  }finally{sun.now=hour;sun.term=term;}
});
