/** 喚名戰所有實際對手，含主線與支線。五塔對證不走這一條。 */
import type Phaser from 'phaser';
import { expect, test } from 'bun:test';
import { foes } from '../../src/content/foes.json';
import { signatureStrike, signatures, strokes, warning } from './signature.ts';

test('預告和重招對得上對手，守護時攻勢停在盾前，慢幀後收乾淨', () => {
  const old = new Set(['net-crab', 'half-thunderbird', 'cairn-hound', 'chained-tome', 'lost-courier-horse', 'bookworm', 'tankard-imp']);
  // 四、六年級與國一的新對手，紋章等 Codex 畫；沒有紋章時用共用的前衝，不會壞
  const later = new Set(['beam-giant', 'lamp-moth', 'scraped-sheep', 'river-serpent', 'waiting-boots', 'scale-sentinel', 'star-hound', 'quill-harpy', 'tide-choir', 'last-footprint', 'pass-latch', 'absent-slip', 'door-keeper', 'nodding-gavel', 'leaning-wall']);
  for (const { id } of foes.filter((f) => !later.has(f.id) || signatures[f.id])) {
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
