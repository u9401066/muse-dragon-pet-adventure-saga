import { expect, test } from 'bun:test';
import { ABSENCES, absent } from '../src/engine/company.ts';

const done = (...ids: string[]) => ({ story: Object.fromEntries(ids.map((id) => [id, { beat: 9, at: null, ending: 'z', turns: [] }])) });
test('希爾薇離開以後就不在隊伍裡，走回來那一幕讀完才又同行', () => {
  const list = [{ who: 'sylvie', after: 'a', until: 'b' }, { who: 'dragon', after: 'c' }] as const;
  expect(absent('sylvie', done(), list)).toBe(false);
  expect(absent('sylvie', done('a'), list)).toBe(true);
  expect(absent('sylvie', done('a', 'b'), list)).toBe(false);
  expect(absent('dragon', done('a', 'c'), list)).toBe(true);
  expect(absent('sylvie', { story: { a: { beat: 2, at: 'x', ending: null, turns: [] } } }, list)).toBe(false);
});
test('離隊寫的是主線的幕', () => {
  for (const a of ABSENCES) for (const id of [a.after, a.until]) if (id) expect(id).toMatch(/^(m[3-7]|ch-g[3-7])-/);
});
