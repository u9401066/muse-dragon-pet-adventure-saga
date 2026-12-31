import { afterEach, expect, test } from 'bun:test';
import { pace, rich, setRich } from '../../../src/ui/world/fx/level.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { Sun, daylight, type Sky } from './sun.ts';
import { FieldGrade } from './grade.ts';

const original = rich();
afterEach(() => { setRich(original); giveBack(); });

test('戶外轉動手機與切換天色只用一層調色，低幀率和省電時只移除這一層', () => {
  lend('localStorage', {setItem() {}});
  const clock = new Sun();
  const other = {}, filters = new Set([other]);
  let made = 0;
  let current = { alpha: 0 };
  const camera = {
    width: 780, height: 1688,
    filters: {internal: {
      addColorMatrix() {
        made++;
        const lens = { colorMatrix: { alpha: 0, set(m: number[]) {
          expect(m).toHaveLength(20);
          expect(m.slice(15)).toEqual([0,0,0,1,0]);
        }}};
        current = lens.colorMatrix;
        filters.add(lens);
        return lens;
      },
      remove(lens: object) { expect(filters.delete(lens)).toBeTrue(); },
    }},
  };
  const grade = new FieldGrade(camera as unknown as ConstructorParameters<typeof FieldGrade>[0]);
  function show(sky: Sky) {
    clock.mode = sky;
    grade.update(daylight(clock.step(50,false,false)), 1);
    expect(filters.has(other)).toBeTrue();
    return filters.size - 1;
  }
  setRich('auto');
  expect(show('dawn')).toBe(1);
  expect(current.alpha).toBeGreaterThan(0);
  expect(current.alpha).toBeLessThan(1);
  for (let i=0; i<50; i++) { pace(55); expect(show('day')).toBe(1); }
  expect(current.alpha).toBe(1);
  expect(show('dusk')).toBe(1);
  expect(current.alpha).toBeLessThan(1);
  expect(made).toBe(1);
  expect(show('night')).toBe(0);
  expect(show('day')).toBe(1);
  for (let i=0; i<60; i++) pace(23);
  expect(show('day')).toBe(0);
  setRich('auto');
  camera.width = 1920; camera.height = 1080;
  expect(show('day')).toBe(0);
  setRich('full');
  expect(show('day')).toBe(1);
  camera.width = 2560; camera.height = 1600;
  expect(show('day')).toBe(0);
  camera.width = 1688; camera.height = 780;
  expect(show('day')).toBe(1);
  setRich('plain');
  expect(show('day')).toBe(0);
});
