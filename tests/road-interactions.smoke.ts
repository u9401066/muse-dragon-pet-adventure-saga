import { expect, test } from 'bun:test';
import { nearestMark, nearestPlace, nearestSpot } from '../src/engine/road-interactions.ts';
import { paceOf, Realm, type Pt, type Shape } from '../src/engine/realm.ts';
import { roadPages, roadTraces, stations, travelMarks } from '../src/ui/realm.ts';
import { kingdom, terrain } from '../src/ui/content.ts';
import shape from '../src/content/maps/kingdom-shape.json';
import { waterAt } from '../assets/map/banks054/channel.ts';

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
