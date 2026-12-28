/** 線索頁：碎片接得到劇本，照順序出現，沒走到的不會先說出來 */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { chapters } from '../src/content/catalog.ts';
import { quests, threads } from '../src/ui/content.ts';
import { cluesFrom, cluesOf } from '../src/ui/clues.ts';

const ids = new Set([...chapters.map((c) => c.id), ...quests.map((q) => q.questId)]);
const done = (...list: string[]) => ({ story: Object.fromEntries(list.map((id) => [id, { beat: 9, at: null, ending: 'x', turns: [] }])) });

test('每一塊碎片都接在已出版的劇本上，同一條線索不重複', () => {
  expect(new Set(threads.map((t) => t.id)).size).toBe(threads.length);
  for (const t of threads) {
    const from = t.pieces.map((x) => x.from);
    for (const id of [...from, ...(t.answer ? [t.answer.from] : [])]) expect(ids.has(id), `${t.id} ${id}`).toBe(true);
    expect(new Set(from).size, t.id).toBe(from.length);
    expect(t.ask.endsWith('？'), t.id).toBe(true);
  }
});
test('三、四年級的主線，每一幕走完都多一條線索', () => {
  const raised = new Set(quests.filter((q) => q.thread === 'main' && q.questId.startsWith('q4-')).map((q) => q.questId)); // 四年級的支線升成主線，編號照舊是 q
  expect(raised.size).toBeGreaterThanOrEqual(5);
  for (const id of ids) if (/^(m[34]|ch-g[34])-/.test(id) || raised.has(id)) expect(cluesFrom(id).length, id).toBeGreaterThan(0);
});
test('四年級寒假的主線，每一幕走完都多一條線索', () => {
  for (const id of ['ch-g4-flour-bin', 'm4-white-line', 'm4-behind-door', 'm4-moth-lamp', 'm4-half-sentence', 'm4-one-seat', 'm4-salt-grass-end', 'm4-wax-seal']) expect(cluesFrom(id).length, id).toBeGreaterThan(0);
});
test('線索不會先說出後面的祕密', () => {
  // 三年級的線索到國一才解開的，解答要走完那一幕才看得到，不算先說出來
  expect(JSON.stringify(threads.filter((t) => t.pieces.every((x) => /3-/.test(x.from))).map(({ answer, ...t }) => (answer && /3-/.test(answer.from) ? { ...t, answer } : t)))).not.toMatch(/灰渡|緘默|誓約|蕾雅|小蘆|收養|刮頁|艾薇|國王/);
  // 四年級：老先生是誰、刮過的那句話，整年都沒有說破
  expect(JSON.stringify(threads.filter((t) => t.id.startsWith('cl-g4-')))).not.toMatch(/灰渡|刮頁|艾薇|賽勒斯|沿河/);
});
test('走過才看得到，還沒解開的不寫答案', () => {
  expect(cluesOf(done())).toEqual([]);
  const first = cluesOf(done('ch-g3-millstone-wall')).find((c) => c.id === 'cl-winter-grain')!;
  expect(first.got.length).toBe(1);
  expect(first.more && first.answer === undefined).toBe(true);
  const all = cluesOf(done('m3-line-46', 'ch-g3-millstone-wall', 'm3-black-white', 'm3-town-book', 'm3-growing-granary')).find((c) => c.id === 'cl-winter-grain')!;
  expect(all.got).toEqual(threads.find((t) => t.id === 'cl-winter-grain')!.pieces.map((x) => x.text));
  expect(all.more).toBe(false);
  expect(all.answer).toBeTruthy();
});
