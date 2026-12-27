import { expect, test } from 'bun:test';
import type { Zone } from '../../../src/content/schema.ts';
import millstone from '../../../src/content/maps/millstone.json';
import { FloorDraft } from './floor.ts';

const town = millstone as Zone;
const ready = Promise.resolve();
const canvas = () => ({ width: 96 } as HTMLCanvasElement);

test('進鎮前臨時改道，慢到的材質不能把前一張底圖帶回來', async () => {
  const floor = new FloorDraft();
  const stale = canvas(), fresh = canvas();
  const other = { ...town, id: 'everlight' };
  let release!: () => void;
  const slow = new Promise<void>(resolve => { release = resolve; });
  const old = floor.prepare(town, slow, function* () { yield; return stale; });
  await floor.prepare(other, ready, function* () { yield; return fresh; });
  release();
  await old;
  expect(floor.take(other)).toBe(fresh);
  expect(floor.take(other)).toBeNull();
  await floor.prepare(town, ready, function* () { yield; return stale; });
  await floor.prepare(undefined, ready, function* () { throw new Error('城外不畫地板'); });
  expect(stale.width).toBe(0);
  expect(floor.take(town)).toBeNull();
});

test('走進鎮時房屋或道路已改，沿用原場景的即時重畫路徑', async () => {
  const floor = new FloorDraft();
  const house = town.objects.find(o => o.kind === 'building')!;
  for (const changed of [
    { ...town, rows: town.rows.map(row => row.replace(/=/g, ':')) },
    { ...town, objects: town.objects.filter(o => o !== house) },
  ]) {
    const stale = canvas();
    await floor.prepare(town, ready, function* () { yield; return stale; });
    expect(floor.take(changed)).toBeNull();
    expect(stale.width).toBe(0);
  }
});
