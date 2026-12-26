import { expect, test } from 'bun:test';
import { roomZone, TILE } from '../../../src/engine/map.ts';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { beam, falloff, windowWall } from './light.ts';

test('全境房間沿用原有牆頂和地板，天光避開高櫃與地窖', () => {
  let rooms=0, lit=0, windows=0;
  for (const file of files) {
    const zone=zoneSchema.parse(file);
    for (const room of zone.rooms??[]) {
      const map=roomZone(zone,room.id), wall=windowWall(map);
      rooms++;
      expect(wall.top).toBeGreaterThanOrEqual(2);
      if (wall.dug) expect(wall.windows).toHaveLength(0);
      if (wall.windows.length) lit++;
      for(const x of wall.windows){
        expect(x).toBeGreaterThan(wall.l*TILE);
        expect(x).toBeLessThan(wall.right*TILE);
        for(const o of map.objects.filter(o=>o.at[1]===wall.top)){
          expect(x<=o.at[0]*TILE-26 || x>=(o.at[0]+(o.size?.[0]??1))*TILE+26).toBeTrue();
        }
        windows++;
      }
    }
  }
  expect(rooms).toBeGreaterThanOrEqual(74);
  expect(lit).toBeGreaterThan(0);
  console.log(rooms,'間房，',lit,'間透光，共',windows,'扇窗');
});

test('晨昏投影反向，深夜月光減弱，離開樹冠或爐邊後色澤回到原狀',()=>{
  expect(beam(6.5).lean).toBeLessThan(0);
  expect(beam(12).lean).toBe(0);
  expect(beam(17.75).lean).toBeGreaterThan(0);
  expect(beam(23).strength).toBeLessThan(.2);
  expect(beam(23).cool).toBeTrue();
  expect(falloff(0,0,78)).toBe(1);
  expect(falloff(0,35,78)).toBeGreaterThan(falloff(0,50,78));
  expect(falloff(-78,0,78)).toBe(0);
});
