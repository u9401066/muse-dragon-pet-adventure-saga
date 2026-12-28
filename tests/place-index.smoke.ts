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
import { AtlasProfile, profileOf } from '../src/ui/AtlasProfile.tsx';
import { landmarkOf, roadFile } from '../src/ui/road/art.ts';
import { heights } from '../src/engine/landform/index.ts';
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
    // 沒有物件圖的地點要有可讀的實測剖面。只驗選取時才會產生的資料。
    const rivers=new Set<string>();
    for(const place of list){
      if(place.image)continue;
      expect(['山群','溪谷湖泊']).toContain(place.kind);
      const data=profileOf(place)!;
      expect(data.marked.at).toEqual(place.at);
      expect(data.marked.z).toBeCloseTo(heights().elevation(...place.at),4);
      expect(data.points.length).toBeLessThanOrEqual(65);
      expect(data.km).toBeGreaterThan(0);
      expect(data.points.every(p=>isFinite(p.u+p.v)&&!r.fade(...p.at))).toBe(true);
      if(data.river){
        expect(rivers.has(place.note)).toBe(false);
        rivers.add(place.note);
        expect(data.points[0]!.z).toBeGreaterThanOrEqual(data.points.at(-1)!.z);
      }
    }
    const rock=byId.get('pass:風切東岸岩鼻')!;
    const picture=renderToStaticMarkup(createElement(AtlasProfile,{place:rock}));
    expect(picture).toContain('61 公尺');
    expect(picture).toContain('西北');
    expect(picture).toContain('東南');
    for(const s of r.stops)expect(byId.get('town:'+s.name)?.at).toEqual(s.at);
    for(const s of r.stations)expect(byId.get('station:'+s.id)?.at).toEqual(s.isle??s.at);
    for(const p of roadPages)expect(byId.get('page:'+p.id)?.at).toEqual(p.at);
    for(const spot of r.spots){
      const tale=taleAt(spot);
      if(tale){
        const p=byId.get('tale:'+tale.id)!;
        expect(p.at).toEqual(spot.at);
        expect(p.image).toBe(roadFile(landmarkOf(spot.region,spot.fork)));
      }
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
    expect(profileOf(far)).toBeUndefined();
    const near={...far,at:[far.at[0]-160,far.at[1]] as const};
    const profile=profileOf({...near,profile:[[near.at[0]-2,near.at[1]],near.at,far.at]})!;
    expect(profile.masked).toBe(true);
    expect(profile.points.every(p=>!r.fade(...p.at))).toBe(true);
    expect(render(far)).not.toContain('灰渡');
    const ring=list.find(p=>p.name==='騎士校場')!;
    expect(ring.at).toEqual(school);
    const html=render(ring);
    expect(html).toContain('掉過一顆星');
    expect(html).toContain('從南口流出去');
    expect(html).toContain('里斯隕石坑');
    expect(html).toContain('巴林傑隕石坑');
    expect(ring.keyword).toContain('隕石坑');
    const section=profileOf(ring)!;
    expect(section.km).toBe(22);
    expect(section.marked.z).toBeCloseTo(101.07,2);
    for(const side of [-1,1]) expect(section.points.some(p=>p.z>500 && (p.at[0]-school[0])*side>0)).toBeTrue();
    expect(html).not.toContain('火山');
    expect(html.match(/<img /g)).toHaveLength(1);
  }finally{r.retreat(before);}
});

test('尋找撞月樹，地理誌先記林口，抵達後才開放樹根位置和剖線',()=>{
  const {progress}=defaultSave('旅人',5);
  const pine=()=>placeIndex(progress,[]).find(p=>p.id==='field:mist');
  expect(pine()).toBeUndefined();
  progress.flags.push(lookedAt('field-trail-mist'));
  expect(pine()?.at).toEqual([503.2,557.4]);
  expect(pine()?.profile).toBeUndefined();
  progress.flags.push(lookedAt('field-tree-mist'));
  expect(pine()?.at).toEqual([512,542]);
  expect(pine()?.profile?.slice(0,2)).toEqual([[503.2,557.4],[512,542]]);
  expect(profileOf(pine()!)?.points).toHaveLength(65);
});

test('先在灰河路旁調查，地圖才標出斷土坡',()=>{
  const r=realm(), before=r.mistStep, {progress}=defaultSave('旅人',5);
  try{
    r.retreat(4);
    const find=()=>placeIndex(progress,[]).find(p=>p.id==='field-past-ferry');
    expect(find()).toBeUndefined();
    progress.flags.push(lookedAt('field-past-ferry'));
    expect(find()?.at).toEqual([876,970]);
    expect(find()?.image).toBeTruthy();
  }finally{r.retreat(before);}
});
