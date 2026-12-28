import { expect,test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { objectsOf } from '../../../src/engine/map.ts';
import { appearance } from '../continuity/set.ts';
import { SHEETS,bodyOf,zoneSheets } from '../../../src/ui/world/props.ts';
import { sceneryKeys,towns } from '../millstone/scenery.ts';
import { houses,streetDetail,towerLit } from '../quarters090/sheet.ts';
const all=files.map(f=>zoneSchema.parse(f));
const lit=['m6-first-hello'];
test('新街景的原畫全部能從指定區域取得，建物與線索分開看',()=>{
  const images=new Set<string>();
  for(const z of all) {
    const objects=objectsOf(z);
    const keys=new Set(zoneSheets([...sceneryKeys(z.id),...objects.map(bodyOf)]));
    const use=(key:string)=>{
      expect(keys.has(key),z.id+' 少載 '+key).toBe(true);
      const sheet=SHEETS[key]!;
      expect(sheet?.url).toBeTruthy();
      if(sheet.url.includes('/quarters090/'))images.add(sheet.url);
    };
    for(const [id,alias] of Object.entries(houses[z.id]??{})){
      expect(z.objects.find(o=>o.id===id)?.kind).toBe('building');
      expect(towns[z.id]!.houses[id]).toBe(alias);
      use('town-'+alias);
    }
    for(const o of objects)for(const done of [[],lit]) {
      const detail=streetDetail(o,done);
      if(detail)use(detail);
    }
    if(z.id==='late-pear')use('town-qf-pears-open');
    if(z.id==='chime-watch')use('town-qa-wind-wing');
    if(z.id==='tide-tower'){use('town-tideTower');use('town-tide-awake')}
    if(z.id==='millstone')expect([...keys].filter(k=>SHEETS[k]?.url.includes('/quarters090/'))).toEqual(['town-qf-mill-side']);
    if(z.id==='cloud-pasture')expect(keys.has('detail-street-sheep-trough')).toBe(true);
    if(z.id==='crossroads-inn')expect(keys.has('detail-street-sheep-trough')).toBe(false);
  }
  const root=import.meta.dir.replace(/millstone$/, 'quarters090');
  const originals=['a','b','c','d','e','f','g'].flatMap(path=>readdirSync(root+'/'+path).filter(f=>f.endsWith('.webp')).map(f=>root+'/'+path+'/'+f));
  expect([...images].sort()).toEqual(originals.sort());
});
test('潮塔點燈依七月四日的任務，同地刷新會替換內外燈具',()=>{
  const obs=objectsOf(all.find(z=>z.id==='tide-tower')!);
  for(const id of ['great-lamp','lamp-stairs']){
    const o=obs.find(p=>p.id===id)!;
    expect(appearance(o,[],[])).not.toBe(appearance(o,lit,[]));
    expect(appearance(o,[],[])).toEqual(appearance(o,['m6-one-ninety-one'],[]));
  }
  expect(towerLit(['ch-g6-eight-ships'])).toBe(false);
  expect(towerLit(lit)).toBe(true);
  for(const k of ['town-qc-great-dark','town-tideTower','town-coldRoom'])expect(SHEETS[k]?.fire).toBeUndefined();
  for(const k of ['town-qc-great-lit','town-tide-awake'])expect(SHEETS[k]?.fire).toBeDefined();
});

import { bearings, bootRows } from '../ratio048/evidence.ts';
test('觀星窗留北方較遠的一石，路塔鞋尖向門，前十雙後四雙',()=>{
  expect(bearings.length).toBe(8);
  expect(bearings[0]![1]).toBeLessThan(Math.min(...bearings.slice(1).map(v=>v[1])));
  const [back,front]=bootRows;
  expect([back!.length,front!.length]).toEqual([4,10]);
  expect(back![3]!.width).toBeLessThan(back![2]!.width);
  expect(back![3]!.y).toBeLessThan(front![0]!.y);
  for(const group of bootRows)for(const [i,pair] of group.entries()){
    expect(pair.x+pair.width).toBeLessThanOrEqual(group[i+1]?.x??360);
  }
});
