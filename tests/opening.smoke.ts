/** Smoke：開場動畫的分鏡（docs/opening.md） */
import { expect, test } from 'bun:test';
import { COVER, SHOTS } from '../src/ui/Opening.tsx';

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
