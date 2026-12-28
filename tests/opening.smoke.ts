/** Smoke：開場動畫的分鏡（docs/opening.md） */
import { expect, test } from 'bun:test';
import { packsOf } from '../scripts/list-content.ts';
import type { Pack } from '../src/content/pack.ts';
import { coverOf } from '../src/ui/cover.ts';
import { COVER, SHOTS } from '../src/ui/Opening.tsx';
import { packsFrom } from '../src/ui/packs.ts';

test('封面五層，五幕各有遠近景，二十四秒內完成旁白與浮字', () => {
  const total = SHOTS.reduce((n, s) => n + s.secs, 0);
  expect(total).toBe(24);
  expect(SHOTS).toHaveLength(5);
  const layers = [...Object.values(COVER), ...SHOTS.flatMap(s => [s.image, s.front])];
  expect(new Set(layers).size).toBe(15);
  expect(layers.every(Boolean)).toBe(true);
  for (const s of SHOTS) {
    expect(s.say).not.toBe('');
    for (const w of s.words ?? []) expect(w.at).toBeLessThan(s.secs - (s.gone ? 2.1 : 1.1));
  }
});

test('直式圖先填滿畫面，寬、窄手機的運鏡全程不露黑邊', () => {
  for (const s of SHOTS) for (const [w, h] of [[320, 568], [390, 844], [480, 940], [9, 16], [9, 21]] as const) {
    const fill = Math.max(w / 1080, h / 2400);
    for (let i = 0; i <= 10; i++) {
      const mix = (k: 0 | 1 | 2) => s.from[k] + (s.to[k] - s.from[k]) * i / 10;
      const x = mix(0), y = mix(1), zoom = mix(2);
      expect(Math.min(x, 1 - x) * zoom * fill * 1080).toBeGreaterThanOrEqual(w / 2 - 1e-8);
      expect(Math.min(y, 1 - y) * zoom * fill * 2400).toBeGreaterThanOrEqual(h / 2 - 1e-8);
    }
  }
});

test('開場的封面、標語、旁白與書頁用楷體，街景浮字用宋體，縮好的字型沒有漏字', async () => {
  const { GAME } = await import('../src/ui/game.ts');
  const read = async (name: string) => new Set(await Bun.file(`${import.meta.dir}/../src/ui/fonts/${name}.txt`).text());
  const kai = await read('chars'), song = await read('titles');
  const missing = new Set<string>();
  function check(text: string, chars: Set<string>) {
    for (const c of text) if (/[\u3400-\u9fff]/.test(c) && !chars.has(c)) missing.add(c);
  }
  check(GAME.name + GAME.tagline, kai);
  for (const shot of SHOTS) {
    check(shot.say, kai);
    for (const word of shot.words ?? []) check(word.text, shot.gone ? song : kai);
  }
  expect([...missing]).toEqual([]);
});

test('看開場時先抓長明城，再一包一包抓題庫；網路慢、斷線都不搶', async () => {
  const all = packsOf() as unknown as Record<string, Pack>, was = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const on = (nav: object) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: nav });
  const cover = coverOf({ shelf: {}, walk: {} } as Parameters<typeof coverOf>[0]);
  let asked: string[] = [], busy = 0, most = 0;
  const from = (bad = '') => packsFrom(async (id) => { asked.push(id); most = Math.max(most, ++busy); await Bun.sleep(1); busy--; if (id === bad) throw new Error('斷線'); return all[id]!; });
  try {
    on({ onLine: true }); from(); await cover.ahead();
    expect([asked, most]).toEqual([['everlight', 'notes', 'grade-3', 'grade-4'], 1]);
    for (const nav of [{ connection: { effectiveType: '3g' } }, { connection: { saveData: true } }, { onLine: false }]) { asked = []; on(nav); from(); await cover.ahead(); expect(asked).toEqual([]); }
    asked = []; on({ onLine: true }); from('everlight'); await cover.ahead(); expect(asked).toEqual(['everlight']);
    // 劇本和題庫都到了，才輪到長明城的圖；切到背景、斷線就停
    let town: (() => boolean) | null = null;
    const ready = { walk: { world: { fetchTown: async (_: unknown, __: unknown, go: () => boolean) => { expect(asked).toHaveLength(4); town = go; } } }, trip: { spritesOf: () => [] } };
    asked = []; from(); await coverOf({ shelf: {}, ...ready } as unknown as Parameters<typeof coverOf>[0]).ahead();
    expect(town!()).toBe(true); on({ onLine: false }); expect(town!()).toBe(false);
  } finally { packsFrom(null); if (was) Object.defineProperty(globalThis, 'navigator', was); }
});
