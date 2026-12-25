import { expect, test } from 'bun:test';
import { HALF, SCALE } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { aroundGate } from './avenue.ts';

test('城外東、西、北三路讓出兩側塔樓，遠端路點不變', () => {
  const r = realm(), [x, y] = r.k.center.at;
  for (const id of ['silver-ridge', 'whisperwood', 'windcut']) {
    const source = Array.from({ length: 45 }, (_, i) => [x + (id === 'whisperwood' ? -i : i), y - i * .6] as const);
    const next = aroundGate(source, [x, y], id);
    expect(next.at(-1)).toEqual(source.at(-1));
    expect(next[0]).toEqual([x, y]);
    for (const [a, b] of next) {
      const gap = Math.hypot(Math.max(0, Math.abs(a - x) * SCALE - 310), Math.max(0, (b - y) * SCALE + 96 - 14));
      expect(gap).toBeGreaterThan(HALF.road * SCALE + 12);
    }
  }
});
