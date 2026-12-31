import { expect, test } from 'bun:test';
import { foes } from '../../src/content/foes.json';
import { recoil, response, SWORD, swordTiming, type Blow } from './recoil.ts';

test('命中停頓只重分配回穩時間，保留退色、幅度與每刀收招時間', () => {
  const hits: Blow[] = ['singe', 'cut', 'slash', 'breath', 'finish', 'strike', 'heavy'];
  for (const foe of [...foes, { id: 'dragon', height: .65, lift: .5 }, { id: 'sylvie', height: 1.6, lift: 0 }]) {
    const motions = hits.map(hit => {
      const before = response(hit, foe, .16, foe.height, 'original');
      const after = response(hit, foe, .16, foe.height);
      expect(after.duration).toBeGreaterThan(0);
      expect(after.hold + after.duration).toBe(before.hold + before.duration);
      expect(after.tint).toBe(before.hold);
      expect({ ...after, hold: before.hold, duration: before.duration }).toEqual(before);
      if (!['slash', 'breath', 'finish'].includes(hit)) expect(after).toEqual(before);
      return after.hold;
    });
    const [singe, cut, slash, breath, finish] = motions;
    expect(singe! < cut! && cut! < slash! && slash! < breath! && breath! < finish!).toBe(true);
    const step = swordTiming(foe, 1, false)!;
    expect(SWORD.step + step.duration).toBe(235);
    expect(step.hold).toBe(slash!);
    expect(SWORD.step + step.duration * 2 + step.hold).toBeLessThanOrEqual(480);
    expect(swordTiming(foe, 1, true)).toBeUndefined();
    expect(swordTiming(foe, 1, false, 'original')).toBeUndefined();
    expect(swordTiming(foe, 0, false)).toBeUndefined();
  }
});

test('同一條時間軸上先退色、再退讓，中斷時清理一次', () => {
  const body = { id: 'sylvie', height: 1.6, lift: 0 };
  const motion = response('slash', body, 1, 1.6);
  expect([motion.tint, motion.hold, motion.duration]).toEqual([43, 62, 183]);
  type Track = { targets: { ms: number }; onUpdate(): void; onStop(): void; onComplete(): void };
  let track!: Track, count = 0, clears = 0;
  const img = {
    x: 50, rotation: 0, setTint() {}, clearTint() { clears++; },
    setX(n: number) { this.x = n; return this; }, setRotation(n: number) { this.rotation = n; },
  };
  const scene = { tweens: { add(t: Track) { track = t; count++; } } };
  recoil(scene as unknown as Parameters<typeof recoil>[0], { x: 50, y: 0, img } as unknown as Parameters<typeof recoil>[1],
    100, 1, { ...motion, dust: 0 });
  const tick = (ms: number) => { track.targets.ms = ms; track.onUpdate(); };
  tick(42); expect(clears).toBe(0);
  tick(43); expect(clears).toBe(1);
  tick(61); expect(img.x).toBe(50);
  tick(110); expect(img.x).toBeGreaterThan(50);
  track.onStop(); expect(clears).toBe(1);
  expect(count).toBe(1);
});

test('局部閃白只跟隨一般劍擊、龍息與合擊尾刀，中斷時保留對手的預警色', async () => {
  const { localHit } = await import('./hit-light.ts');
  const hits: Blow[] = ['singe', 'cut', 'slash', 'breath', 'finish', 'strike', 'heavy'];
  expect(hits.filter(hit => localHit(hit))).toEqual(['slash', 'breath', 'finish']);
  expect(hits.some(hit => localHit(hit, 'warm'))).toBe(false);
  const motion = response('slash', { id: 'stone-ox', height: 1.8, lift: 0 }, 1, 1.8);
  const levels: number[] = [];
  type Track = { targets: { ms: number }; onUpdate(): void; onStop(): void };
  let track!: Track;
  const scene = { tweens: { add(t: Track) { track = t; } } };
  const actor = { x: 10, y: 10, img: { x: 10, rotation: 0 } };
  recoil(scene as unknown as Parameters<typeof recoil>[0], actor as unknown as Parameters<typeof recoil>[1],
    100, 1, { ...motion, dust: 0 }, value => levels.push(value));
  track.targets.ms = motion.tint / 2;
  track.onUpdate();
  track.onStop();
  expect(levels).toEqual([1, .5, 0]);
});
