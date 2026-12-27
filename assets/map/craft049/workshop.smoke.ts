import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { roomZone, TILE } from '../../../src/engine/map.ts';
import { zoneSheets } from '../../../src/ui/world/props.ts';
import { sceneryKeys } from '../millstone/scenery.ts';
import { positions, plan } from '../after049/plan.ts';
import { layout } from '../town-life/layout.ts';
import { roomSpot, workshops } from './workshop.ts';

const all = files.map(file => zoneSchema.parse(file));
test('每一座鎮使用專屬圖框，沿用已避開所有主支線的路肩位置，只多載當地的一張圖集', () => {
  const frames = new Set<string>();
  // 城區（ward）跟著主城的工坊，自己沒有圖框
  const zones = all.filter(z => !z.ward);
  expect(Object.keys(workshops).sort()).toEqual(zones.map(z => z.id).sort());
  for (const z of zones) {
    const local = workshops[z.id]!;
    expect(zoneSheets(sceneryKeys(z.id)).filter(k => k.startsWith('town-workshop-'))).toEqual([local.key]);
    expect(layout[z.id]?.some(([kind]) => kind === local.trade)).toBe(true);
    expect(local.index).toBeWithin(0,9);
    frames.add(local.key + local.index);
  }
  expect(frames.size).toBe(zones.length);
});

test('室內的工坊靠北牆腳，避開走道、現有家具及回訪陳設', () => {
  let rooms = 0;
  for (const z of all.filter(z => !z.ward)) {
    const room = workshops[z.id]!.room?.[0];
    if (!room) continue;
    rooms++;
    const map = roomZone(z,room);
    const spot = roomSpot(map,z.id,room)!;
    expect(spot).toBeDefined();
    expect(map.rows[Math.floor((spot.y-1)/TILE)]![Math.floor(spot.x/TILE)]).toBe('W');
    const done = plan[z.id]!.map(a => a.after ?? z.story);
    for (const p of positions(map,room,done)) {
      expect(Math.abs(spot.x-p.x) > (spot.width+p.width)/2 || p.y-spot.y > p.width).toBe(true);
    }
    expect(roomSpot({...map, objects: [{ id:'clue', name:'掛件', kind:'clue', sprite:'tally', at:[Math.floor(spot.x/TILE),2] }]},z.id,room)).toBeUndefined();
  }
  expect(rooms).toBe(19);
});

test('戶外器物不遮住牆腳的互動圈，也不和任務後補上的物件疊在一起', () => {
  const collisions:string[] = [];
  for (const z of all) {
    const accents = positions(z,null,(plan[z.id] ?? []).map(a=>a.after??z.story));
    for (const [kind,x,y,w] of layout[z.id]!) {
      const hits = (cx:number, cy:number, width:number, height:number) =>
        Math.abs(cx-x) < (width+w)/2 && cy-y < height && y-cy < w;
      for (const o of z.objects) {
        const [ow,oh] = o.size??[1,1];
        if (o.kind==='building' && hits((o.at[0]+ow/2)*TILE,(o.at[1]+oh)*TILE-5,60,17))
          collisions.push(z.id+' '+kind+' '+o.id);
      }
      for (const p of accents) if (hits(p.x,p.y,p.width,p.width)) collisions.push(z.id+' '+kind+' '+p.host);
    }
  }
  expect(collisions).toEqual([]);
});
