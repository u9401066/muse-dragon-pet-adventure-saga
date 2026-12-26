import { expect,test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { files as tasks } from '../../../src/content/quests/index.ts';
import { questSchema, zoneSchema } from '../../../src/content/schema.ts';
import { objectsOf } from '../../../src/engine/map.ts';
import { bodyOf, SHEETS, zoneSheets } from '../../../src/ui/world/props.ts';
import { sole } from '../route-depth/shadows.ts';
import { PERSON_FOOT } from '../scale.ts';
import { crop,ImageQueue,TownSheets } from './stream.ts';

test('住民圖保留腳點，隊伍立繪裁去透明留白後投影仍從腳底開始',()=>{
  expect(Math.abs(sole(768,crop.y,PERSON_FOOT)-crop.height*PERSON_FOOT)).toBeLessThan(.5);
  expect(crop.width + crop.x*2).toBe(512);
  expect(sole(256,124,226/256)).toBe(102);
  expect(sole(256,12,226/256)).toBe(214);
});
test('過門不卸圖，切換區域只清自己的舊圖，過期的清理不能清掉新場景',()=>{
  const cache = new TownSheets(), removed:string[]=[];
  const drop=(k:string)=>removed.push(k);
  cache.plan(['town-fir','inn']);
  cache.added('town-fir');cache.added('inn');
  cache.afterSwitch(drop)();
  cache.plan(['town-fir']);
  const old=cache.afterSwitch(drop);
  cache.plan(['inn','well']);cache.added('well');
  old();
  expect(removed).toEqual([]);
  cache.afterSwitch(drop)();
  expect(removed).toEqual(['town-fir']);
  cache.plan([]);
  cache.afterSwitch(drop)();
  expect(removed).toEqual(['town-fir','inn','well']);
});
test('載入佇列限制同時解碼數，共用同一網址，失敗可以再試',async()=>{
  let n=0, active=0,max=0;
  const queue=new ImageQueue(async(url)=>{
    n++;max=Math.max(max,++active);
    await Promise.resolve();active--;
    if(url==='missing')throw Error('缺圖');
    return url;
  },2);
  const all=await Promise.allSettled(['a','a','missing','b','c','d'].map(url=>queue.get(url)));
  expect(all[2]?.status).toBe('rejected');
  expect(n).toBe(5);
  expect(max).toBe(2);
  expect(await queue.get('a')).toBe('a');
  expect(n).toBe(6);
});
test('城鎮、室內、主支線人物含走動中的側背圖都能隨地區載入',()=>{
  const quests=tasks.map(q=>questSchema.parse(q));
  const gaps:string[]=[];
  for(const f of files){
    const z=zoneSchema.parse(f);
    for(const o of [...objectsOf(z), ...quests.filter(q=>q.zone===z.id).flatMap(q=>q.adds??[])]){
      if(o.kind!=='npc' || /-(blank|restored)$/.test(o.sprite))continue;
      const key=bodyOf(o);
      if(key==='sylvie'||key==='dragon')continue;
      const local=zoneSheets([key]);
      for(const side of o.path?.length?['','-side','-back']:['']){
        if(!SHEETS[key+side] || !local.includes(key+side))gaps.push(z.id+' '+o.name+' '+key+side);
      }
    }
  }
  expect(gaps).toEqual([]);
});
