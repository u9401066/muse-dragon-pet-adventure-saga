/** 喚名戰所有實際對手，含主線與支線。五塔對證不走這一條。 */
import type Phaser from 'phaser';
import { expect, test } from 'bun:test';
import { foes } from '../../src/content/foes.json';
import { signatureStrike, signatures, strokes, warning } from './signature.ts';

test('預告和重招對得上對手，守護時攻勢停在盾前，慢幀後收乾淨', () => {
  const old = new Set(['net-crab', 'half-thunderbird', 'cairn-hound', 'chained-tome', 'lost-courier-horse', 'bookworm', 'tankard-imp']);
  for (const { id } of foes) {
    const keys: string[] = [], points: number[] = [];
    let land: (() => void) | undefined, run: (() => void) | undefined;
    let created = 0, destroyed = 0, clocks = 0;
    const scene = {
      textures: { exists: () => true },
      add: { image(_x: number, _y: number, key: string) {
        created++; keys.push(key);
        return {
          setDepth() { return this; }, setDisplaySize() { return this; }, setVisible() { return this; },
          setPosition(x: number) { points.push(x); return this; }, setRotation() { return this; },
          setAlpha() { return this; }, destroy() { destroyed++; },
        };
      } },
      tweens: { add(t: { targets: { ms: number }; duration: number; onUpdate(): void; onComplete(): void }) {
        clocks++;
        run = () => {
          t.targets.ms = 29; t.onUpdate();
          const count = points.length;
          land?.();
          expect(points.length).toBe(count * 2);
          t.targets.ms = 48; t.onUpdate();
          expect(points.slice(2 * count)).toEqual(points.slice(count, 2 * count));
          t.targets.ms = t.duration; t.onUpdate(); t.onComplete();
        };
      } },
    } as unknown as Phaser.Scene;
    expect(signatures[id]).toBeDefined();
    const [tint, shape, line] = signatures[id]!;
    expect(tint).toMatch(/^#[0-9a-f]{6}$/i);
    expect(shape).toMatch(/^M/);
    expect(line).toMatch(/^M/);
    warning(scene, id, 'charge', 240, 80, 60)?.destroy();
    warning(scene, id, 'heavy', 240, 80, 60)?.destroy();
    expect(keys).toEqual(['signature-charge-' + id, 'signature-heavy-' + id]);
    land = signatureStrike(scene, id, 60, { x: 240, y: 121 }, { x: 167, y: 161 }, 216, true);
    run?.();
    expect(clocks).toBe(old.has(id) ? 0 : 1);
    if (!old.has(id)) {
      expect(points.length).toBeGreaterThan(0);
      expect(Math.min(...points)).toBeGreaterThanOrEqual(167);
      expect(created - 2).toBe(strokes[id]!.copies);
      expect(created - 2).toBeLessThanOrEqual(6);
    }
    expect(destroyed).toBe(created);
  }
});
