import { expect, test } from 'bun:test';
import { Sun, daylight, skies } from './sun.ts';

test('從清晨走完一境，進屋、看故事、切到背景都不補算，黃昏點燈、日出收燈', () => {
  const clock = new Sun();
  const steps = (seconds: number) => {
    let t = 0;
    for (let i = 0; i < seconds * 20; i++) t = clock.step(50, false, false);
    return t;
  };
  const start = clock.step(0, false, false);
  expect(daylight(start).dawn).toBe(1);
  const noon = steps(70);
  expect(daylight(noon).night).toBe(0);
  expect(clock.step(600_000, false, true)).toBe(noon);
  expect(daylight(steps(70)).dusk).toBeGreaterThan(.99);
  const night = steps(60);
  expect(daylight(night).lamps).toBe(1);
  expect(daylight(night).night).toBe(1);
  expect(steps(100)).toBeCloseTo(start);
  expect(clock.step(600_000, false, false) - start).toBeLessThan(.01);
});

test('減少動態時可手選四種天色，選回隨旅程時仍為白天', () => {
  const clock = new Sun();
  for (const reduced of [false,true]) {
    clock.open(reduced);
    for (const [mode] of skies.filter(([m]) => m !== 'real')) {
      clock.mode = mode;
      const t = clock.step(0, !reduced, false);
      expect(clock.step(100, !reduced, false)).toBe(t);
      expect(daylight(t)[mode === 'dawn' || mode === 'dusk' ? mode : 'night']).toBe(mode === 'day' || mode === 'auto' ? 0 : 1);
    }
    clock.mode = 'auto';
    expect(clock.step(100, !reduced, false)).toBe(12);
  }
});

test('開書沿用存檔日期，遊戲過午夜換日，暫停與重讀同一天不改日序',()=>{
  const clock=new Sun();
  clock.open(false,'2026-02-28');
  const start=clock.day;
  expect(start).toBeGreaterThan(0);
  for(let i=0;i<3000;i++) clock.step(100,false,true);
  expect(clock.day).toBe(start);
  for(let i=0;i<3000;i++) clock.step(100,false,false);
  expect(clock.day).toBe(start+1);
  clock.open(false,'2026-03-01');
  expect(clock.day).toBe(start+1);
  clock.open(false,'2026-02-28');
  expect(clock.day).toBe(start);
  clock.open(false,'');
  expect(clock.day).toBe(0);
});
