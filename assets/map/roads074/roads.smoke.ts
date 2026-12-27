import {expect,test} from 'bun:test';
import {kingdom,terrain} from '../../../src/ui/content.ts';
import shape from '../../../src/content/maps/kingdom-shape.json';
import {realm,stations,roadPages,roadTraces} from '../../../src/ui/realm.ts';
import {Realm,length,SCALE,STROLL,type Shape} from '../../../src/engine/realm.ts';
import {nearestMark} from '../../maps/ways070/near.ts';
import {waterAt} from '../banks054/channel.ts';
import {heights} from '../../../src/engine/landform/index.ts';
import {observations} from '../../../src/ui/nature/marks.ts';
import {journeys} from './journeys.ts';

const before=new Realm(kingdom,shape as unknown as Shape,terrain,stations,waterAt,[]);
const current=realm();

test('聯絡道不改動既有橋、站牌、路口故事及五區進度，既有路線仍在原位',()=>{
  expect(current.bridges).toEqual(before.bridges);
  expect(current.stations).toEqual(before.stations);
  expect(current.spots).toEqual(before.spots);
  expect(current.ways).toEqual(before.ways);
  expect(current.roads.lines.slice(0,before.roads.lines.length)).toEqual([...before.roads.lines]);
});

test('兩側聚落都能沿路走，聯絡道沒有抄進水裡、山崖或濃霧，也不必繞回長明城',()=>{
  const field=heights();
  const sites=[...current.stops,...current.stations];
  expect(current.crossroads.map(c=>c.id)).toEqual(Object.keys(journeys));
  for(const {id,name,pts} of current.crossroads) {
    for(const [i,p] of pts.entries()){
      expect(current.ground(...p),name).toBe('=');
      expect(before.dryLand(...p,2.5)&&!before.cliffs.near(...p,3)&&before.massif(...p)<.38,name).toBe(true);
      if(!i) continue;
      const q=pts[i-1]!, step=Math.hypot(p[0]-q[0],p[1]-q[1]);
      const grade=Math.abs(field.elevation(...p)-field.elevation(...q))/(step*kingdom.geo.kmPerUnit*1000);
      expect(grade,name).toBeLessThan(.05);
    }
    const [a,b]=journeys[id]!;
    for(const [from,to] of [[a,b],[b,a]]) {
      const src=sites.find(s=>s.name===from)!.at, dest=sites.find(s=>s.name===to)!.at;
      const route=current.route(src,dest);
      expect(route,name).toContain(pts[Math.floor(pts.length/2)]!);
      expect(length(route),name).toBeLessThan(length(before.route(src,dest))*.75);
      expect(route.every(p=>current.ground(...p)==='='),name).toBe(true);
    }
  }
});

test('沿線觀察點有足夠路肩，從聚落到聚落的互動間隔不超過三十秒',()=>{
  const sites=[...current.stops,...current.stations];
  const markers=[...roadPages.map(w=>({...w,view:{at:w.art}})),...roadTraces];
  const nature=roadPages.filter(w=>w.id.startsWith('nature-'));
  expect(nature).toHaveLength(observations.length);
  for(const w of nature) {
    expect(nearestMark(markers,...w.at)?.id,w.name).toBe(w.id);
    expect(nearestMark(markers,...w.art)?.id,w.name).toBe(w.id);
    for(const s of sites) expect(Math.hypot(w.at[0]-s.at[0],w.at[1]-s.at[1]),w.name).toBeGreaterThan(9);
  }
  for(const {id,name} of current.crossroads) {
    const [a,b]=journeys[id]!, marks=observations.filter(p=>p.route===id);
    expect(marks.length,name).toBeGreaterThan(1);
    for(const {at,art} of marks){
      expect(current.ground(...at),name).toBe('=');
      for(const dx of [-.85,0,.85]) for(const dy of [0,-.7,-1.4])
        expect(current.verge(art[0]+dx,art[1]+dy),name).toBeGreaterThan(.05);
    }
    const points=[sites.find(s=>s.name===a)!.at,...marks.map(m=>m.at),sites.find(s=>s.name===b)!.at];
    const gaps=points.slice(1).map((p,i)=>length(current.route(points[i]!,p))*SCALE/STROLL/1.25);
    expect(Math.min(...gaps),name).toBeGreaterThan(15);
    expect(Math.max(...gaps),name).toBeLessThanOrEqual(30);
    expect(Math.max(...gaps)-Math.min(...gaps),name).toBeGreaterThan(1);
  }
});
