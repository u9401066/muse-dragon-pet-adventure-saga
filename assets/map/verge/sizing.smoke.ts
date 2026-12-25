import { expect, test } from 'bun:test';
import { gatesOf, objectsOf, TILE } from '../../../src/engine/map.ts';
import { zones } from '../../../src/ui/content.ts';
import { borrowedScale, stepPin } from './sizing.ts';
import { PER_METER } from '../scale.ts';

test('室內向外的任務標記留在門外，浮到最高仍不蓋住門內的隊伍', () => {
  for (const zone of zones) for (const room of zone.rooms ?? []) {
    const gate = gatesOf(zone,room.id)[0]!, [x,y] = stepPin(gate);
    expect(x).toBe((room.door[0]+.5)*TILE);
    expect(y - 38 - 8).toBeGreaterThan(room.rows.length*TILE);
    expect(y).toBeLessThanOrEqual((room.rows.length+1)*TILE);
  }
});

test('暫借人像的孩童保留身高，正式圖和失名者不再縮放一次', () => {
  const people = zones.flatMap(objectsOf).filter(o=>o.kind==='npc');
  for (const [name,m] of [['朵兒',1.24],['尤安',1.32],['佛列',1.88],['里歐',1.8]] as const) {
    const o=people.find(o=>o.name===name)!;
    expect(borrowedScale(name,'npc-'+o.id,768)).toBeUndefined();
    expect(borrowedScale(name,o.sprite,368)! * 76 * 4).toBeCloseTo(m*PER_METER);
  }
  expect(borrowedScale('老狗','sheepdog',62)!*33).toBe(16);
  expect(borrowedScale('信使馬','lost-courier-horse-restored',512)).toBeUndefined();
});
