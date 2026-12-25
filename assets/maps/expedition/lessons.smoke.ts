import { expect, test } from 'bun:test';
import { regions } from '../../../src/content/maps/kingdom.json';
import { lessons } from './lessons.ts';
import { branches } from './route.ts';

test('五區岔路一地一題，題名不重複、選項可區分並附解說', () => {
  expect(lessons).toHaveLength(regions.length);
  expect(new Set(lessons.flat().map(q=>q.title)).size).toBe(50);
  lessons.forEach((list,r) => {
    expect(list).toHaveLength(branches(r).length);
    expect(regions[r]!.stops).toHaveLength(4);
    for(const q of list){
      expect(new Set(q.choices).size).toBe(3);
      expect(q.choices[q.answer]).toBeTruthy();
      expect(q.why.length).toBeGreaterThan(5);
    }
  });
});
