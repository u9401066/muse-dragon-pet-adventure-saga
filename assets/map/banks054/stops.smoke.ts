import { punts } from './stops.ts';
import { noticeAt } from './wharf.ts';
import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { paceOf, SCALE as S } from '../../../src/engine/realm.ts';
import { bridgeSites } from '../../maps/turns/roadside.ts';
import { seaStops } from '../../../src/engine/ferry.ts';

test('各退霧階段，陸站仍接大道，航站仍在海面', () => {
  const r = realm();
  for (const step of [0,1,2,3,4]) {
    r.retreat(step);
    expect(r.stops.length).toBeGreaterThanOrEqual(26 + Math.min(3,step));
    for (const s of r.stops) {
      const sea = ['晚鐘號','回頭礁'].includes(s.name);
      expect(r.ground(...s.at)).toBe(sea?'b':'=');
      expect(r.roads.near(...s.at,1.1)).not.toBeNull();
    }
  }
});

test('八處跨河橋頭與橋心皆能通行', () => {
  const r = realm().retreat(4), bridges = bridgeSites(r);
  expect(bridges.length).toBeGreaterThanOrEqual(8);
  for (const b of bridges) for (let n=-10; n<=10; n++) {
    const u = (b.x + n*b.span/20*Math.cos(b.angle))/S;
    const v = (b.y + n*b.span/20*Math.sin(b.angle))/S;
    expect(paceOf(r.ground(u,v))).toBeGreaterThan(0);
  }
});

test('三燈港與潮塔從岸上銜接航線，玻璃匠村兩船之間仍是湖水', () => {
  const r = realm().retreat(4);
  const docks = seaStops(r);
  expect(docks.map(d => d.destination)).toEqual(['晚鐘號', '回頭礁']);
  for (const dock of docks) {
    const at = (k:number) => r.ground((dock.x+k*Math.cos(dock.angle))/S,(dock.y+k*Math.sin(dock.angle))/S);
    expect(at(-144)).toBe('=');
    expect(at(48)).toBe('b');
    const sign = noticeAt(dock);
    expect(r.isLand(sign.x/S,sign.y/S)).toBe(true);
    expect(Math.abs(sign.x-dock.x)+54).toBeLessThan(170);
  }
  expect(r.ground(330,1075)).toBe('=');
  expect(r.dryLand(330,1079,.24)).toBe(true);
  for(const [x,y,a] of punts) {
    expect(r.isLake(x,y)).toBe(true);
    for(const t of [-1,0,1]) expect(r.ground(x+t*Math.cos(a),y+t*Math.sin(a))).toBe('~');
    expect(r.verge(x,y)).toBeLessThan(1);
  }
  expect(r.ground((punts[0][0]+punts[1][0])/2,(punts[0][1]+punts[1][1])/2)).toBe('~');
  expect(r.dryLand(330+60/S,1075+448/S,.24)).toBe(true);
});
