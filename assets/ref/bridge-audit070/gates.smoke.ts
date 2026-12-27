/** 在套用 gates.patch 後執行。 */
import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { content, zones } from '../../../src/ui/content.ts';
import { defaultSave, type SaveData } from '../../../src/save/types.ts';
import { apply } from '../../../src/save/actions.ts';
import { realm } from '../../../src/ui/realm.ts';
import { against, billOf, nextOf, prizeOf, rival, type Fight } from '../../../src/ui/flow.ts';
import { bridgeFlags, flagOf, towns } from '../../../src/content/crossings.ts';
import { spans, townBridge, walking } from '../../../src/engine/bridges.ts';
import { surface } from '../../map/atlas/surface.ts';
import { SCALE } from '../../../src/engine/realm.ts';

const r=realm().retreat(3);
test('八座跨河橋，兩端擋第一次進入，喚名後雙向通行，橋上不揚塵',()=>{
  expect(spans(r)).toHaveLength(8);
  for(const b of spans(r)){
    const pt=(u:number,v=0)=>({x:b.x+b.c*u-b.s*v,y:b.y+b.s*u+b.c*v});
    for(const sign of [-1,1]){
      let p=pt(sign*(b.span/2+.5));
      expect(walking(r,p,pt(sign*(b.span/2-.5)),()=>false)).toBe(false);
      for(let i=0;i<=100;i++){
        const q=pt(sign*b.span*(.5-i/100));
        expect(walking(r,p,q,()=>true)).toBe(true);
        expect(surface(r,q.x,q.y,r.ground(q.x/SCALE,q.y/SCALE))).toBe('hard');
        p=q;
      }
      const outside=pt(0,56*sign);
      expect(walking(r,pt(0),outside,()=>true)).toBe(true);
      expect(Math.hypot(outside.x-b.x,outside.y-b.y)).toBeLessThan(30);
      expect(walking(r,pt(10*sign),pt(11*sign),()=>false)).toBe(true);
    }
  }
});
test('鎮內只在三座跨水橋喚名，碼頭、船和棧道除外',()=>{
  const found=new Set<string>();
  for (const z of zones) for (const [row,s] of z.rows.entries()) for(const [col,k] of [...s].entries()){
    const b=townBridge(z,col*48+24,row*48+24);
    if(b){expect(k).toBe('B');found.add(z.id)}
  }
  expect([...found].sort()).toEqual(['millstone','parchment-mill','star-tower']);
});
test('每座單獨存檔。戰敗、退出不開橋，成功後讀檔與重試不會開另一座或結算劇情',()=>{
  const all=[...spans(r).map(b=>b.gate),...Object.values(towns)];
  expect(bridgeFlags.size).toBe(11);
  const now=new Date();
  for(const bridge of all){
    const f:Fight={bridge:bridge!,foe:'bridge-colossus',script:null,object:null,next:null};
    const save=defaultSave(),id=flagOf(bridge!);
    expect(against(f)).toBe(id);
    expect(rival(f,save).inscription.startsWith(bridge!.name)).toBe(true);
    expect(nextOf(f,'left',false).to).toBe('map');
    expect(nextOf(f,'rest',false).to).toBe('map');
    expect(nextOf(f,'retry',false).to).toBe('fight');
    const loss=billOf(f,false,{ember:false,restored:[f.foe],back:.3})[0]!;
    const lost=apply(save,loss,now,content);
    expect(lost.refused).toBeFalsy();
    expect(lost.save.progress.losses[id]?.times).toBe(1);
    expect(lost.save.progress.flags.includes(id)).toBe(false);
    const win=apply(lost.save,prizeOf(f),now,content);
    const read:SaveData=JSON.parse(JSON.stringify(win.save));
    expect(read.progress.flags.filter(k=>bridgeFlags.has(k))).toEqual([id]);
    expect(read.progress.restored).toEqual(save.progress.restored);
    expect(read.progress.losses[id]).toBeUndefined();
    expect(apply(read,prizeOf(f),now,content).save.progress.flags.filter(k=>bridgeFlags.has(k))).toEqual([id]);
  }
});

import { xpAt } from '../../../src/engine/growth.ts';
test('橋頭沿用成長與重試緩和，短戰有上限，輸過的主線對手依舊會記住',()=>{
  const save=defaultSave(), bridge=towns.millstone!;
  const fight:Fight={bridge,foe:'bridge-colossus',script:null,object:null,next:null};
  const key=against(fight);
  save.dragon.xp=xpAt(3);
  expect(rival(fight,save).hp).toBe(45);
  save.dragon.xp=xpAt(24);
  const hp=rival(fight,save).hp;
  expect(hp).toBeGreaterThan(45);
  save.progress.losses[key]={times:1,kept:0};
  expect(rival(fight,save).hp).toBeLessThan(hp);
  save.dragon.xp=xpAt(80);
  expect(rival(fight,save).hp).toBeLessThanOrEqual(90);
  const story:Fight={foe:fight.foe,script:'m6-four-villages',object:null,next:null};
  expect(billOf(story,false,{restored:[story.foe],ember:false,back:.1})[0]).toMatchObject({type:'lose',foe:story.foe});
});
