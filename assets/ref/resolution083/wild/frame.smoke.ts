import { sun } from '../../../map/daylight/sun.ts';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fixturePicture, Stock } from '../../../../src/ui/world/survey.ts';
import { localArt } from '../../../../src/ui/world/district.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { joinery } from '../../../map/crossings070/craft.ts';
import { expect, test } from 'bun:test';
import { deckLayout, deckScale } from '../../../map/crossings070/deck.ts';
import { formKey, sourceHeight } from '../../../maps/grounding/community.ts';
import { nativeSpan } from '../../../maps/turns/roadside.ts';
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

test('林地原畫重製後仍沿用舊樹高與佔地，欒樹冬季不會疊上秋果', () => {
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
