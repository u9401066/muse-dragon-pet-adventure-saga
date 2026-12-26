import { expect, test } from 'bun:test';
import { groupChapters } from './chapters.ts';

test('新卷的小圖包同卷合併，不拆地區，不跨年級，不動配音、支線或混合包', () => {
  const groups = {
    'scene-first': ['ch-g4-a--t01.webp', 'm4-a--t01.webp'],
    'scene-large': ['m4-b--t01.webp', 'm4-b--t02.webp'],
    'scene-last': ['m4-c--t01.webp'],
    'scene-other': ['ch-g6-a--t01.webp'],
    'scene-side': ['q4-a--t01.webp'],
    'scene-mixed': ['m4-n--t01.webp', 'm7-n--t01.webp'],
    'scene-old': ['ch-g3-a--t01.webp'],
    'voice-town': ['m4-a--v01.mp3'],
  };
  const before = structuredClone(groups);
  groupChapters(groups, () => 450 * 1024);
  expect(Object.values(groups).flat().sort()).toEqual(Object.values(before).flat().sort());
  expect(groups['scene-first']).toEqual([...before['scene-first'], ...before['scene-last']]);
  expect(groups).not.toHaveProperty('scene-last');
  for (const k of Object.keys(before) as (keyof typeof groups)[]) {
    if (k !== 'scene-first' && k !== 'scene-last') expect(groups[k]).toEqual(before[k]);
  }
});

test('小圖包只收同一路線，超重、同名、混入待機姿勢都保留分包', () => {
  const packs: Record<string,string[]> = {
    'map-book-tower': ['a/note.webp'], 'map-road-tower': ['b/stack.webp'],
    'map-scale-tower': ['b/note.webp'], 'map-seven-wells': ['c/cart.webp'],
    'map-evening-bell': ['d/ship.webp'], 'foe-chest-mimic': ['f/chest-charge.webp'],
    'foe-tankard-imp': ['f/imp-charge.webp'], 'foe-hollow-armor': ['f/armor-blank.webp'],
    'foe-parchment-wyvern': ['f/wyvern-charge.webp'], 'foe-old-treant': ['f/tree-charge.webp'],
    'voice-book-tower': ['a/voice.mp3'],
  };
  const source = structuredClone(packs);
  groupChapters(packs, f => f.endsWith('ship.webp') ? 390*1024 : 64*1024);
  expect(Object.values(packs).flat().sort()).toEqual(Object.values(source).flat().sort());
  expect(packs['foe-millstone-motion']).toEqual(['f/wyvern-charge.webp','f/tree-charge.webp']);
  for (const key of Object.keys(source)) {
    if (!['foe-parchment-wyvern','foe-old-treant'].includes(key)) expect(packs[key]).toEqual(source[key]);
  }
});
