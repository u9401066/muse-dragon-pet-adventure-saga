import { expect, test } from 'bun:test';
import type Phaser from 'phaser';
import type { ZoneObject } from '../../../src/content/schema.ts';
import { appearance, emptyLights, StreetSet } from './set.ts';

const granary = { id: 'granary', kind: 'building', name: '糧倉', sprite: 'granary', at: [7, 2] } as ZoneObject;
const written = { ...granary, wall: { text: '七十六', strike: true } };

test('石磨鎮兩種結局、同一面牆的不同筆跡都會更新，只換台詞時保留原圖', () => {
  const key = (o: ZoneObject) => appearance(o, [], []);
  expect(new Set([granary, written, { ...granary, wall: { text: '湯瑪重算，七十六日。' } }].map(key)).size).toBe(3);
  expect(key({ ...granary, talk: ['後來的事'] })).toBe(key(granary));
  expect(key({ ...written, wall: { ...written.wall, strike: false } })).not.toBe(key(written));
});

test('連續交任務只移除過期的立牌與動畫，保留其他角色和仍點亮的窗格', () => {
  const listeners = new Set<(o: object) => void>(), retired: string[] = [], killed: object[] = [];
  const scene = {
    events: {
      on(_e: string, fn: (o: object) => void) { listeners.add(fn); },
      off(_e: string, fn: (o: object) => void) { listeners.delete(fn); },
    },
    tweens: { killTweensOf(part: object) { killed.push(part); } },
  } as unknown as Phaser.Scene;
  const set = new StreetSet(), mounts: string[] = [];
  const npc = { id: 'thomas', kind: 'npc', name: '湯瑪', sprite: 'thomas', at: [9,5] } as ZoneObject;
  const sync = (objects: ZoneObject[]) => {
    const lights = emptyLights();
    set.sync(scene, objects, [], [], lights, (o, own) => {
      mounts.push(o.id);
      if (o.kind === 'building') own.windows.push([10, 20, 30]);
      for (const f of listeners) f({ scene, destroy() { retired.push(o.id); } });
    }, () => {});
    expect(lights.windows).toEqual([[10, 20, 30]]);
    expect(listeners.size).toBe(0);
  };
  sync([granary, npc]);
  sync([written, npc]);
  sync([written, { ...npc, talk: ['我重算過了。'] }]);
  expect(mounts).toEqual(['granary', 'thomas', 'granary']);
  expect(retired).toEqual(['granary']);
  sync([written]);
  expect(retired).toEqual(['granary', 'thomas']);
  expect(killed.length).toBe(2);
});
