import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { spans } from '../assets/map/crossings070/bridges.ts';
import { bridgeFlags, flagOf, sites } from '../src/content/crossings.ts';
import { SCALE } from '../src/engine/realm.ts';
import { school } from '../src/engine/landform/school.ts';
import summits from '../src/engine/landform/summits.json';
import { defaultSave } from '../src/save/types.ts';
import { entries } from '../src/ui/nature/entries.ts';
import { more } from '../src/ui/nature/more.ts';
import { placeIndex } from '../src/ui/place-index.ts';
import { PlaceFinder } from '../src/ui/PlaceFinder.tsx';
import { lookedAt, realm, roadPages, stampOf, taleAt } from '../src/ui/realm.ts';

test('地理誌同一份索引顯示已解鎖的城鎮、木章、見聞、生態及全部山峰，逐橋對回行走座標',()=>{
  const r=realm(), before=r.mistStep, {progress}=defaultSave('旅人',7);
  try {
    r.retreat(4);
    progress.flags.push(...bridgeFlags,...r.stations.map(s=>stampOf(s.id)),...roadPages.map(p=>lookedAt(p.id)));
    for(const spot of r.spots){
      const tale=taleAt(spot);
      if(tale) progress.story[tale.id]={beat:1,at:null,ending:'end',turns:[]};
    }
    const list=placeIndex(progress,r.stops.map(s=>s.name));
    const byId=new Map(list.map(p=>[p.id,p]));
    expect(byId.size).toBe(list.length);
    for(const p of list){expect(p.note).toBeTruthy();expect(r.fade(...p.at)).toBe(0);}
    for(const s of r.stops)expect(byId.get('town:'+s.name)?.at).toEqual(s.at);
    for(const s of r.stations)expect(byId.get('station:'+s.id)?.at).toEqual(s.isle??s.at);
    for(const p of roadPages)expect(byId.get('page:'+p.id)?.at).toEqual(p.at);
    for(const spot of r.spots){
      const tale=taleAt(spot);
      if(tale)expect(byId.get('tale:'+tale.id)?.at).toEqual(spot.at);
    }
    for(const e of [...entries,...more])expect(byId.get('nature:'+e.id)?.image).toBeTruthy();
    for(const p of summits)expect(byId.get('peak:'+p.at.join())?.at).toEqual([p.at[0]!,p.at[1]!]);
    for(const flag of bridgeFlags)expect(byId.has(flag)).toBe(true);
    for(const b of spans(r)){
      const p=byId.get(flagOf(b.gate))!;
      expect(p.at).toEqual([b.x/SCALE,b.y/SCALE]);
      expect(p.name).toContain(b.gate.name);
      expect(p.note).toContain(b.gate.verse);
      expect(p.name).not.toContain('大道');
    }
  }finally{r.retreat(before);}
});

test('新存檔不顯示未讀見聞與橋名，退霧後的索引不能帶回舊進度',()=>{
  const r=realm(), before=r.mistStep, {progress}=defaultSave('旅人',7);
  try{
    r.retreat(4);
    const far=placeIndex(progress,['灰渡']).find(p=>p.id==='town:灰渡')!;
    expect(far).toBeTruthy();
    r.retreat(0);
    const list=placeIndex(progress,[]);
    for(const p of list)expect(r.fade(...p.at)).toBe(0);
    expect(list.some(p=>['小站','沿途見聞','自然觀察'].includes(p.kind))).toBe(false);
    const bridges=list.filter(p=>p.kind==='橋渡');
    expect(new Set(bridges.map(p=>p.name)).size).toBe(bridges.length);
    for(const [,,gate] of sites)expect(bridges.some(p=>p.name.includes(gate.name)||p.note.includes(gate.verse))).toBe(false);
    const render=(initial:typeof far)=>renderToStaticMarkup(createElement(PlaceFinder,
      {at:initial.at,initial,name:initial.name,progress,shown:[],jump:()=>{}}));
    expect(render(far)).not.toContain('灰渡');
    const ring=list.find(p=>p.name==='騎士校場')!;
    expect(ring.at).toEqual(school);
    const html=render(ring);
    expect(html).toContain('掉過一顆星');
    expect(html).toContain('北偏西');
    expect(html).not.toContain('火山');
    expect(html.match(/<img /g)).toHaveLength(1);
  }finally{r.retreat(before);}
});
