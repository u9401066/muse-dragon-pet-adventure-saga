/** Smoke：分包下載的內容要和全部一起載入時一樣 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { catalogIndex, packsOf } from '../scripts/list-content.ts';
import { defaultSave } from '../src/save/types.ts';
import { foes, lookup, quests, scripts, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { needPacks, packsFrom, savePacks, zonePacks } from '../src/ui/packs.ts';
import { questZones } from '../src/content/catalog.ts';

const packs = packsOf();
describe('分包下載', () => {
  test('目錄是最新的（過期時執行 bun run content）', () => {
    expect(readFileSync(`${import.meta.dir}/../src/content/catalog.ts`, 'utf-8')).toBe(catalogIndex());
    expect(quests.map((q) => q.questId).sort()).toEqual(questZones.map((q) => q.id).sort());
  });
  test('每個地區都有自己的包，合起來就是全部劇本', () => {
    for (const z of zones) for (const id of zonePacks(z.id)) expect(packs[id]).toBeDefined();
    expect(Object.values(packs).reduce((n, p) => n + p.stories.length + p.quests.length, 0)).toBe(scripts.length);
    for (const f of foes) expect(packs[`grade-${f.level}`]?.banks.length).toBeGreaterThan(0);
  });
  test('翻開存檔會帶上自己年級、走過的地區與錯題本的題庫', () => {
    const save = defaultSave('小騎士', 3);
    expect(savePacks(save)).toEqual(['grade-3']);
    save.progress.story['q5-miras-lamp'] = { beat: 1, at: null, ending: null };
    save.progress.wrongBook = ['math-g4-teb-001'];
    expect(savePacks(save).sort()).toEqual(['grade-3', 'grade-4', 'grade-5', 'silent-granary']);
  });
  test('同一包只下載一次；失敗後可以再試，重複加入不會變兩份', async () => {
    let calls = 0; const before = scripts.length;
    packsFrom(async (id) => { if (++calls === 1) throw new Error('斷線'); return packs[id]!; });
    expect(needPacks(['millstone'])).rejects.toThrow('斷線');
    await Bun.sleep(1);
    await Promise.all([needPacks(['millstone']), needPacks(['millstone', 'grade-3'])]);
    expect(calls).toBe(3); expect(scripts.length).toBe(before); expect(lookup('math-g3-cc1-01') ?? lookup('math-g3-hub-001')).toBeDefined();
    packsFrom(null);
  });
});
