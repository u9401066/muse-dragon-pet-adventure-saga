/** 主線旁白：每一幕都有前情與摘要，而且不會先說出後面的祕密 */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { chapters } from '../src/content/catalog.ts';
import { quests } from '../src/ui/content.ts';
import { actTitle, acts, told } from '../src/ui/saga.ts';
import { defaultSave } from '../src/save/types.ts';

const main = [...chapters.map((c) => c.id), ...quests.filter((q) => q.thread === 'main').map((q) => q.questId)];

test('主線每一幕都有旁白，沒有多出來的', () => {
  expect(acts.map((a) => a.id).sort()).toEqual([...main].sort());
  for (const a of acts) {
    if (a.id !== 'ch-g0-last-line') expect({ id: a.id, before: !!a.before }).toEqual({ id: a.id, before: true });
    expect(actTitle(a.id).length).toBeGreaterThan(1);
    expect(a.still.endsWith('？'), a.id).toBe(true);
  }
});
test('旁白不會先說出後面的祕密', () => {
  // 國一就是揭開的那一卷
  for (const a of acts.filter((x) => !/^(m7|ch-g7)-/.test(x.id))) expect(`${a.before ?? ''}${a.after}${a.still}`, a.id).not.toMatch(/灰渡|緘默|誓約|蕾雅|小蘆|收養/);
});
test('手札只列走完的幕', () => {
  const p = defaultSave().progress;
  expect(told(p)).toEqual([]);
  const now = { ...p, story: { 'm3-line-46': { beat: 0, at: null, ending: null, turns: [] }, 'ch-g3-millstone-wall': { beat: 9, at: null, ending: 'x', turns: [] } } };
  expect(told(now).map((a) => a.id)).toEqual(['ch-g3-millstone-wall']);
});
