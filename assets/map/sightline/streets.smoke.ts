import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE, isBlocked } from '../../../src/engine/map.ts';
import { joins } from './paving.ts';
import { sheltered } from './view.ts';

test('十一區路面只在泥路與石板的交界加碎石，不改通行、橋和門的位置', () => {
  const maps = files.map(file => zoneSchema.parse(file));
  let count = 0;
  for (const map of maps) {
    const before = JSON.stringify(map);
    const seen = new Set<string>();
    for (const {x,y,turn} of joins(map)) {
      const key = x + ',' + y;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      for (const offset of [-1,1]) {
        const c = Math.floor((x+offset*Math.cos(turn))/TILE);
        const r = Math.floor((y+offset*Math.sin(turn))/TILE);
        expect(['=',':']).toContain(map.rows[r]?.[c]);
      }
      count++;
    }
    expect(JSON.stringify(map)).toEqual(before);
  }
  expect(maps.length).toBeGreaterThanOrEqual(11);
  expect(count).toBeGreaterThan(0);
});

test('三燈港從船棚西方看寶箱，靠近才淡出，埋藏時保持原貌', () => {
  const port = zoneSchema.parse(files.find(file => file.id === 'three-lamps-harbor'));
  const shed = port.objects.find(o => o.id === 'boat-shed')!;
  const chest = port.objects.find(o => o.id === 'chest-shed')!;
  const l = shed.at[0]*TILE, b = (shed.at[1]+shed.size![1])*TILE-6;
  const img = { x: l+72, y: b+8, depth: b, visible: true };
  const screen = { l:l+12, r:l+132, b, t:b-120, img };
  const x = (chest.at[0]+.5)*TILE, y = (chest.at[1]+1)*TILE-3;
  const box = { x,y,depth:y,visible:true };
  const player = { x:744, y:456 };
  expect(isBlocked(port,15,9)).toBe(false);
  expect(sheltered(screen, player, [], [box])).toBe(true);
  expect(sheltered(screen, player, [], [{...box,visible:false}])).toBe(false);
  expect(sheltered(screen, {x:456,y:120}, [], [box])).toBe(false);
  expect(sheltered(screen, player, [{img:box}], [])).toBe(true);
  expect(sheltered(screen, player, [{img:{...box,depth:b+2}}], [])).toBe(false);
});
