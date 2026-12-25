import { expect, test } from 'bun:test';
import { stops } from '../maps/expedition/scale.ts';
import { roadFile, roadKeys } from '../../src/ui/road/art.ts';
import { RoadImages } from './road.ts';

const image = (n = 32) => ({ naturalWidth: n, naturalHeight: n }) as HTMLImageElement;
const blank = () => image(0);
test('五境的地標、建物和地面仍可載入，失效與過慢的裝飾留白，下一趟可恢復', async () => {
  const cache = new RoadImages();
  for (const [r, stations] of stops.entries()) {
    const entries = roadKeys(r).map(key => [key, roadFile(key)] as const);
    const required = new Set(['ground-cobble', 'ground-dirt', 'prop-signpost', ...stations.map(s => s[0]), ...roadKeys(r).filter(k => /^r\d-/.test(k))]);
    const broken = roadFile('rock-b'), slow = roadFile('rock-a');
    const art = await cache.enter(r, entries, required, async src => {
      if (src === broken) throw new Error('斷線');
      if (src === slow) return new Promise<HTMLImageElement>(() => {});
      return image();
    }, blank, 3);
    expect(cache.snapshot().optionalMissing.sort()).toEqual(['rock-a', 'rock-b']);
    for (const k of required) expect(art[k]!.naturalWidth).toBeGreaterThan(0);
    const full = await cache.enter(r, entries, required, async () => image(), blank);
    expect(full['rock-b']!.naturalWidth).toBe(32);
    expect(cache.snapshot().rgbaBytes).toBe(entries.length * 32 * 32 * 4);
    cache.leave(full);
    await expect(cache.enter(r, entries, required, async src => {
      if (src === roadFile('prop-signpost')) throw new Error('路標尚未下載');
      return image();
    }, blank)).rejects.toThrow('路標尚未下載');
  }
});

test('較晚送到的前一區不會覆蓋正在走的路', async () => {
  const cache = new RoadImages(), entries = [['party', 'person.webp']] as const;
  const required = new Set(['party']);
  const first = cache.enter(0, entries, required, async () => { await Bun.sleep(4); return image(8); });
  const second = await cache.enter(1, entries, required, async () => image(16));
  cache.leave(await first);
  expect(await cache.enter(1, entries, required, async () => image(24))).toBe(second);
  expect(cache.snapshot().region).toBe(1);
});
