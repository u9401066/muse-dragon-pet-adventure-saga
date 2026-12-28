import { expect, test } from 'bun:test';
import { count, prepare, size } from '../assets/map/party/frames/play.ts';
import { FRAMES, buildOf, canStride, frameAt, pose, readyStride } from '../src/ui/world/gait.ts';

test('步伐依走過的距離推進，走完一輪回到第一格', () => {
  expect(frameAt(0, 62)).toBe(0);
  expect(frameAt(62, 62)).toBe(0);
  expect(new Set(Array.from({ length: 62 }, (_, d) => frameAt(d, 62))).size).toBe(FRAMES);
});

test('兩條腿反向擺動，同一時間最多抬起一隻腳', () => {
  for (let i = 0; i < FRAMES; i++) {
    const p = pose(i);
    expect(p.lead + p.trail).toBeCloseTo(0);
    expect(Math.min(p.leadUp, p.trailUp)).toBeCloseTo(0);
  }
});

test('只有量過衣襬的人才用步伐圖，髖部一定在衣襬上面', () => {
  expect(canStride('player')).toBe(true);
  expect(canStride('sheep')).toBe(false);
  for (const who of ['player', 'dragon', 'juvenile', 'npc-hank', 'npc-martha', 'npc-tilly', 'npc-anno', 'npc-shipwright']) expect(buildOf(who).hip).toBeLessThan(buildOf(who).hem);
});

test('趁閒先畫步伐：畫過的不重畫；旅伴的原畫還沒到，不先畫一張備援', () => {
  const made: string[] = [], has = new Set(['player', 'player~walk', 'party-zone-sylvie-side', 'party-zone-dragon', 'party-zone-dragon~drawn~walk']);
  const textures = { exists: (k: string) => has.has(k), get: () => ({ getSourceImage: () => ({ width: 512, height: 768 }) }), create: (k: string) => { made.push(k); return null; } } as unknown as Parameters<typeof readyStride>[0];
  for (const key of ['player', 'player-back', 'party-zone-sylvie-side', 'party-zone-dragon']) expect([key, readyStride(textures, key)]).toEqual([key, false]);
  expect(made).toEqual([]);
});

test('趁閒抓旅伴的步伐圖：一次只抓一張，省流量時一張也不抓', async () => {
  const views = ['-side', '', '-back'] as const, keys = views.map((v) => 'party-zone-sylvie' + v), asked: ((img: HTMLImageElement) => void)[] = [];
  const stands = new Map(keys.map((k) => [k, {} as HTMLCanvasElement]));
  views.forEach((v, i) => prepare(stands.get(keys[i]!)!, 'sylvie', v, () => new Promise((ok) => { asked.push(ok); }), () => {}));
  const made = new Set<string>(), textures = {
    exists: (k: string) => stands.has(k) || made.has(k), get: (k: string) => ({ getSourceImage: () => stands.get(k) }),
    create: (k: string) => { made.add(k); return { add: () => ({ setTrim() {} }) }; },
  } as unknown as Parameters<typeof readyStride>[0];
  // 和地圖上一樣：每一輪照順序問，有事在做就停
  const round = () => keys.find((k) => readyStride(textures, k));
  const nav = navigator as { connection?: unknown }, doc = globalThis.document, brush = new Proxy({}, { get: () => () => {}, set: () => true });
  Object.defineProperty(nav, 'connection', { value: { saveData: true }, configurable: true });
  globalThis.document = { createElement: () => ({ getContext: () => brush }) } as unknown as Document;
  try {
    for (let i = 0; i < 9; i++) round();
    expect(asked.length).toBe(0);
    Object.defineProperty(nav, 'connection', { value: undefined, configurable: true });
    for (let n = 1; n <= 3; n++) {
      for (let i = 0; i < 9; i++) round();
      expect([asked.length, made.size]).toEqual([n, n - 1]);
      asked[n - 1]!({ width: size * 4, height: size * count / 4 } as HTMLImageElement);
      await new Promise((ok) => setTimeout(ok));
    }
    round();
    expect(made.size).toBe(3);
    expect(round()).toBeUndefined();
  } finally { delete nav.connection; globalThis.document = doc; }
});
