import { riparian } from '../../../../src/ui/world/riparian.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { sun } from '../../../map/daylight/sun.ts';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fixturePicture, roomyWithoutRoad, Stock } from '../../../../src/ui/world/survey.ts';
import { localArt } from '../../../../src/ui/world/district.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { joinery } from '../../../map/crossings070/craft.ts';
import { expect, test } from 'bun:test';
import { deckLayout, deckScale } from '../../../map/crossings070/deck.ts';
import { fitForm, formKey, formRoot, formsFor, sourceHeight, species } from '../../../maps/grounding/community.ts';
import { shapes } from '../../../maps/grounding/variants.ts';
import { nativeSpan, obscures } from '../../../maps/turns/roadside.ts';
import { fieldBanyan, fieldForm } from '../../../../src/ui/world/country.ts';
import { banyanAt } from '../../../../src/ui/world/banyan.ts';
import { sizes } from '../../../maps/station-fit/sizes.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { clearTown } from '../../../map/millstone/sheet.ts';
import { inspect, size } from './survey.ts';

test('退霧後的東橋、晚鐘號和回頭礁沿用舊落點、腳底與遠近取景，桌機和手機的原圖像素都夠用', () => {
  const { plan } = inspect();
  for (const [key,x,y,width,oldW,oldH,phone] of [
    ['relief-east-bridge',42480,51664,372,356,312,.74],
    ['relief-evening-bell',29056,60496,348,332,386,.7779341097017222],
    ['relief-turnback-reef',23792,66480,390,376,386,.6839186691312384],
  ] as const) {
    const f=plan.fixtures.find(f=>f.key===key)!;
    const {at,height}=f.gate!;
    const [w,h]=size(f.url);
    expect([w,h]).toEqual([...sizes[key]!]);
    expect([f.x,f.y,f.width,height]).toEqual([x,y,width,width*oldH/oldW]);
    expect(h*oldW).toBe(w*oldH);
    expect(w).toBeGreaterThanOrEqual(width*2);
    expect(plan.camera(at.x,at.y,1366,1024).zoom).toBeCloseTo(oldW/width,8);
    expect(plan.camera(at.x,at.y,390,844).zoom).toBeCloseTo(phone,8);
    expect(plan.camera(at.x+440,at.y,1366,1024).zoom).toBe(1);
  }
  const memory = new Map<boolean,number>();
  for (const { span,gate } of plan.ground.crossings) {
    const stone=gate.material==='stone';
    const { density,pixels,width,rail,edge }=deckLayout(stone);
    const scale=deckScale(stone,span);
    expect(pixels*scale).toBeCloseTo(472*(span+12)/(stone?430:410),8);
    expect(rail+edge).toBeLessThanOrEqual(width/2);
    if (!stone) expect(density*228).toBeGreaterThanOrEqual(592);
    memory.set(stone,pixels*2*(width+rail)*4);
  }
  expect(memory.size).toBe(2);
  expect(memory.get(true)!+memory.get(false)!).toBeLessThan(472*2*(400+264)*4);
});

test('林地原畫重製後勘地仍沿用舊樹高與佔地，欒樹冬季不會疊上秋果', () => {
  for (const [key,oldW,oldH] of [
    ['fir',208,228], ['red-cypress',260,294], ['rain-tree',324,320], ['rain-tree-winter',324,320],
    ['cypress',305,324], ['fern-tree',323,324], ['banyan',312,271], ['fir-snow',260,324],
  ] as const) {
    const [w,h]=size(roadFile(key));
    expect(w*oldH).toBe(h*oldW);
    expect(sourceHeight(key,h)).toBe(oldH);
    expect(h).toBeGreaterThanOrEqual(2*nativeSpan(Infinity,oldH));
  }
  expect(formKey('rain-tree','first')).toBe('form-autumn');
  expect(formKey('rain-tree','winter')).toBe('form-winter');
  expect(formKey('rain-tree','second')).toBe('form-rain-tree');
  expect(formKey('rain-tree','summer')).toBe('form-rain-tree');
  expect(formKey('fir-snow','winter')).toBe('form-snow');
  expect(size(clearTown['town-fir-snow']!)).toEqual(size(roadFile('fir-snow')));
});

test('野外換季與鏡像共用樹根和路牌淨空，近看不超過原圖解析度', () => {
  const {plan:{art}}=inspect();
  for (const [key,list] of Object.entries(shapes)) {
    if (key==='banyan') continue; // 另驗合成樹與整株備圖。
    const seed=art[key]!, h=key==='juniper'?70:key==='fir'?170:230;
    for (const flip of [false,true]) for (const shape of list) {
      const g={key,x:1000,y:800,w:h*seed.width/seed.height,h,flip};
      const sign={key:'way-post',url:'',width:48,x:g.x+g.w/2+48,y:g.y-80};
      const first=fieldForm(g,art,shape.art,[sign]);
      const base=fitForm(g,art[shape.art]!,shape.art);
      const open=fieldForm(g,art,shape.art,[]);
      if(key==='juniper')expect(open.h).toBeCloseTo(base.h,8);
      else if(key!=='fern-tree')expect(open.h).toBeGreaterThan(base.h);
      for (const shown of [shape.art,shape.green,shape.winter]) if(shown) {
        const view=fieldForm(g,art,shown,[sign]),img=art[shown]!;
        const [,center,foot]=formRoot(shown)!;
        expect(view.h).toBeCloseTo(first.h,8);
        expect(view.foot).toBe(foot);
        expect(view.x+(center-.5)*(flip?-1:1)*view.w).toBeCloseTo(g.x,8);
        expect(view.w/view.h).toBeCloseTo(img.width/img.height,8);
        expect(view.h*1.28).toBeLessThanOrEqual(img.height);
        expect(obscures({...g,...view},sign)).toBeFalse();
      }
    }
  }
});

test('山路內彎的樟樹、扁柏和合成榕讓出路肩，備圖也不越線', () => {
  const saved = sun.term;
  try {
    sun.term = 'first';
    const {world,plan,fixtures} = inspect();
    for (const [tile,key,x,y] of [
      ['36/96','camphor',391.1984,1029.1162],
      ['60/42','cypress',645.3323,457.8878],
      ['72/78','banyan',768.1852,833.8905],
    ] as const) {
      const layout = plan.sow(tile, fixtures);
      const g = layout.find(t => t.key === key && Math.hypot(t.x-x*SCALE,t.y-y*SCALE) < 1)!;
      const old = {...g};
      const form = formKey(key, sun.term, formsFor(layout, sun.term, TILE).get(g)!.slot)!;
      const open = key === 'banyan' ? banyanAt(g) : fieldForm(g,plan.art,form,fixtures);
      const tree = key === 'banyan' ? fieldBanyan(g,fixtures,world) : fieldForm(g,plan.art,form,fixtures,undefined,world);
      expect(tree.h).toBeLessThan(open.h);
      expect(roomyWithoutRoad(world,tree.x,g.y,tree.w*.86,tree.h*.92)).toBeTrue();
      if (key === 'banyan') {
        const fallback = fieldForm(g,plan.art,key,fixtures,tree.h,world);
        expect(fallback.h).toBe(tree.h);
        expect(roomyWithoutRoad(world,fallback.x,g.y,fallback.w*.86,fallback.h*.92)).toBeTrue();
      }
      expect(g).toEqual(old);
    }
  } finally { sun.term = saved; }
});

test('四季逐件核對實際原檔，只有同址的老信差與天氣牌能共用同一幅畫', () => {
  const files=new Map<string,string>();
  for(const mist of [0,1,2,3,4]) {
    const {fixtures}=inspect(mist);
    for(const term of ['first','winter','second','summer'] as const) {
      const seen=new Map<string,string>(), textures=new Map<string,string>();
      for(const f of fixtures) {
        const {id,url}=fixturePicture(f,term);
        const hash=files.get(url)??createHash('sha256').update(readFileSync(url)).digest('hex');
        files.set(url,hash);
        const where=[f.key,f.x,f.y].join('/');
        if(seen.has(hash)){
          expect(seen.get(hash),where).toBe(where);
          expect(['mark-npc-old-courier','mark-detail-forecast-board']).toContain(f.key);
        }
        if(textures.has(id))expect(textures.get(id),id).toBe(where);
        seen.set(hash,where);
        textures.set(id,where);
      }
      expect(seen.size).toBe(fixtures.length-2);
      expect(textures.size).toBe(seen.size);
    }
  }
});

test('正式橋址逐座預讀自己的材料，橋面與前欄即使斜放仍能在手機上分開繪製',()=>{
  const {plan,world}=inspect();
  const shapes=new Set<string>();
  for (const b of plan.ground.crossings) {
    const local=localArt(world,b.x/SCALE,b.y/SCALE);
    const {stone,timber,post,bank,wear,bays,radius,rise}=joinery(b);
    expect(local,b.gate.id).toContain('span-masonry');
    if(!stone)expect(local,b.gate.id).toContain('span-lumber');
    shapes.add([stone,timber,post,bank,wear,bays].join('/'));
    expect(Math.max(radius,rise)*4).toBeLessThanOrEqual(2048);
    expect(radius*rise*16*8).toBeLessThan(7*1024*1024);
  }
  expect(shapes.size).toBe(plan.ground.crossings.length);
});

test('進場時天氣先後抵達，乾地不能冒充雪地，同一份積雪換存檔物件仍可沿用',()=>{
  const before=sun.story, stock=new Stock();
  try {
    sun.story=[];
    stock.startGround();
    const here={name:'穀殼橋旁',at:[579,647] as [number,number],r:14};
    sun.story=[{id:'early',where:[here],lying:true}];
    expect(stock.sameGround()).toBeFalse();
    stock.startGround();
    sun.story=[{id:'after',where:[{...here}],lying:true}];
    expect(stock.sameGround()).toBeTrue();
    stock.forget();
    expect(stock.sameGround()).toBeFalse();
  } finally {sun.story=before;}
});

test('河心禁種不會抹掉兩岸植被，跨磚與回頭重畫仍留在原來的岸上',()=>{
  const {world,plan}=inspect();
  const plants=(i:number,j:number,halo=0)=>riparian(world,i*TILE,j*TILE,TILE,halo,plan.art,()=>true);
  let total=0, herbs=0, shared=0;
  for(const line of world.rivers.lines){
    const p=line[Math.floor(line.length/2)]!;
    const a=Math.floor(p[0]*SCALE/TILE),b=Math.floor(p[1]*SCALE/TILE);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const crop=plants(i,j);
      total+=crop.length;
      const west=plants(i-1,j,96);
      for(const g of crop){
        const u=g.x/SCALE,v=(g.y-g.h/2)/SCALE;
        expect(world.dryLand(u,v,0)).toBeTrue();
        if(['reed','lily','fern','tea'].includes(g.key))herbs++;
        if(g.x>=i*TILE+96)continue;
        shared++;
        expect(west).toContainEqual(g);
      }
    }
  }
  expect(total).toBeGreaterThan(30);
  expect(herbs).toBeGreaterThan(10);
  expect(shared).toBeGreaterThan(0);
});

test('穀殼橋、林緣、草原、高山和草澤降雪後不冒出新草石，雪退後原株復現',()=>{
  const {plan,fixtures}=inspect();
  const saved={term:sun.term,story:sun.story};
  try {
    sun.term='first';
    for(const [x,y] of [[579.28,647.65],[484.377,546.867],[827.872,654.791],[505.71,534.9],[323,1088]] as const){
      const take=()=>{
        plan.resetPlants();
        const result=new Map<string,string>();
        const a=Math.floor(x*SCALE/TILE),b=Math.floor(y*SCALE/TILE);
        for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
          for(const g of plan.sow(i+'/'+j,fixtures)){
            if(Math.abs(g.x/SCALE-x)>6 || Math.abs(g.y/SCALE-y)>11)continue;
            result.set(g.x+'/'+g.y,species(g.key));
          }
        }
        return result;
      };
      sun.story=[];
      const bare=take();
      sun.story=[{id:'snow',where:[{name:'山道',at:[x,y],r:24}],lying:true}];
      const covered=take();
      expect(covered.size).toBeLessThan(bare.size);
      for(const [root,kind] of covered)expect(bare.get(root)).toEqual(kind);
      sun.story=[];
      expect(take()).toEqual(bare);
    }
  } finally {sun.term=saved.term;sun.story=saved.story;}
});
