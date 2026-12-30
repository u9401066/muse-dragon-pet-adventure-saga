import { readRoad } from '../src/ui/road/read.ts';
import { roadNotes } from '../src/content/road-notes.ts';
import { finds } from '../src/ui/road/Explore.tsx';
import { expect, test } from 'bun:test';
import { nearestMark, nearestPlace, nearestSpot } from '../src/engine/road-interactions.ts';
import { paceOf, Realm, type Pt, type Shape } from '../src/engine/realm.ts';
import { roadPages, roadTraces, stations, travelMarks } from '../src/ui/realm.ts';
import { kingdom, terrain } from '../src/ui/content.ts';
import shape from '../src/content/maps/kingdom-shape.json';
import { waterAt } from '../src/engine/creeks.ts';

const r=new Realm(kingdom,shape as unknown as Shape,terrain,stations,waterAt);
const marks=()=>travelMarks(r,roadTraces,t=>t.sprite??'');
const islandOnly=['tr-r-both-wave','tr-r-either-end','tr-r-window-answers'];

test('每一層白霧都核對圖、路面、路口、任務痕跡與聚落的按鈕',()=>{
  const seen=new Set<string>();
  for(let level=0;level<=4;level++){
    r.retreat(level);
    const all=marks(), places:{name:string;at:Pt;isle?:Pt|null|undefined}[]=[...r.stops,...r.stations];
    for(const m of all) {
      const trace=roadTraces.find(t=>t.id===m.id);
      // 同一任務的不同結局共用位置，分別驗，不能把別的任務擋掉。
      const rivals=trace?.ending ? all.filter(q=>!roadTraces.some(t=>t.id===q.id&&t.from===trace.from&&t.ending&&t.ending!==trace.ending)) : all;
      if(trace&&!islandOnly.includes(m.id))expect(m.roadside,m.id).toBeDefined();
      for(const p of [m.at,m.view?.at,m.roadside]){
        if(!p) continue;
        const key=m.id+' '+level+' '+p;
        expect(paceOf(r.ground(...p)),key).toBeGreaterThan(0);
        expect(nearestPlace(places,...p)?.name,key).toBeUndefined();
        const fork=r.spots[nearestSpot(r.spots,...p)]?.at;
        expect(nearestMark(rivals,...p,fork)?.id,key).toBe(m.id);
        expect(nearestMark(rivals,...p)?.id,key).toBe(m.id);
      }
      seen.add(m.id);
    }
    for(const [i,s] of r.spots.entries()){
      if(r.fade(...s.at)>=.55)continue;
      expect(paceOf(r.ground(...s.at))).toBeGreaterThan(0);
      expect(nearestPlace(places,...s.at)).toBeNull();
      expect(nearestSpot(r.spots,...s.at)).toBe(i);
      expect(nearestMark(all,...s.at,s.at)).toBeUndefined();
    }
    for(const place of places){
      for(const p of [place.at,place.isle]){
        if(!p||r.fade(...p)>=.55)continue;
        expect(paceOf(r.ground(...p)),place.name).toBeGreaterThan(0);
        expect(nearestPlace(places,...p)?.name).toBe(place.name);
      }
    }
  }
  expect(seen.size).toBe(roadPages.length+roadTraces.length);
});

test('從同岸大道走到圖前，往返皆可通行，三個港灣與島上落點不外推到對岸',()=>{
  r.retreat(4);
  for(const m of marks().filter(m=>m.sprite)){
    if(islandOnly.includes(m.id)){expect(m.roadside).toBeUndefined();continue;}
    function walk(a:Pt,b:Pt){
      let [x,y]=a;
      for(let k=0;k<120;k++){
        const d=Math.hypot(b[0]-x,b[1]-y);
        if(d<.05)return;
        const v=Math.min(.08,d)/d;
        ({x,y}=r.step(x,y,v*(b[0]-x),v*(b[1]-y)));
      }
      throw Error(m.id+' 走不到 '+b);
    }
    walk(m.roadside!,m.at); walk(m.at,m.roadside!);
  }
});

import { indexMarks } from '../src/engine/road-interactions.ts';
import { vergePages } from '../src/ui/realm.ts';
import { boundsFor, imageFor } from '../assets/maps/ways085/sheet.ts';

test('見聞、圖腳與手札一一對上，航線的見聞只在船上出現',()=>{
  r.retreat(4);
  const all=marks(), near=indexMarks(all);
  expect(vergePages).toHaveLength(247);
  expect([...finds].sort()).toEqual(vergePages.filter(p=>p.kind==='探索').map(p=>p.id).sort());
  expect(vergePages.filter(p=>p.sea)).toHaveLength(16);
  expect(imageFor.size).toBe(vergePages.length);
  expect(new Set(imageFor.values()).size).toBe(vergePages.length);
  expect(new Set(vergePages.map(p=>p.name)).size).toBe(vergePages.length);
  expect(roadNotes.size).toBe(vergePages.length);
  for(const entry of vergePages){
    const p=readRoad(entry,true),solo=readRoad(entry,false);
    expect(solo.look+(solo.again??''),p.id).not.toContain('小龍');
    expect(p.url,p.id).toBeTruthy();
    expect(imageFor.get(p.id),p.id).toBe(p.url);
    const [x,y,w,h,sw,sh,foot]=boundsFor.get(p.url)!;
    expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=sw && y+h<=sh && foot>0 && foot<=1,p.id).toBeTrue();
    expect(p.note && p.look && p.topic && p.again && p.again!==p.look,p.id).toBeTrue();
    if(p.look.includes('小龍'))expect(p.solo && !p.solo.includes('小龍'),p.id).toBeTrue();
    for(const [u,v] of [p.art,p.at]){
      const sea=r.ground(u,v)==='b';
      expect(p.sea,p.id).toBe(sea);
      expect(nearestMark(near(u,v,sea),u,v)?.id,p.id).toBe(p.id);
      expect(near(u,v,!sea).some(m=>m.id===p.id),p.id).toBeFalse();
    }
  }
});
