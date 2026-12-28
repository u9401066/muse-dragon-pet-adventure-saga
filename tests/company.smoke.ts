import { expect, test } from 'bun:test';
import { ABSENCES, absent } from '../src/engine/company.ts';

const done = (...ids: string[]) => ({ story: Object.fromEntries(ids.map((id) => [id, { beat: 9, at: null, ending: 'z', turns: [] }])) });
test('照主線真的離隊那幾次走一遍：讀到一半還在，讀完才不在；走回來那一幕讀完又同行', () => {
  for (const who of ['sylvie', 'dragon'] as const) expect(ABSENCES.some((a) => a.who === who), who).toBe(true); // 名單空了，下面就一項也沒查
  for (const { who, after, until } of ABSENCES) {
    for (const id of [after, until]) if (id) expect(id).toMatch(/^(m[3-7]|ch-g[3-7])-/);
    expect(absent(who, done()), after).toBe(false);
    expect(absent(who, { story: { [after]: { beat: 2, at: 'x', ending: null, turns: [] } } }), after).toBe(false);
    expect(absent(who, done(after)), after).toBe(true);
    if (until) expect(absent(who, done(after, until)), after).toBe(false);
  }
});
