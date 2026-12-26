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
