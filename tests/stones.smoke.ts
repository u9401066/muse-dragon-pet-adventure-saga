/** 名字石（docs/word-stones.md） */
import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { checkPlaces, loadWorld } from '../scripts/check-quests.ts';
import { touched } from '../scripts/scope.ts';
import { objectsOf } from '../src/engine/map.ts';
import { choicesOf, pieced, scattered, settled, STONE } from '../src/engine/stones.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { content, plots, quests, stones, traceFiles, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const root = `${import.meta.dir}/..`;
describe('名字石', () => {
  test('掉在地上的一定不是排好的；從最早數起，對到哪裡算哪裡', () => {
    for (const s of stones) { const at = scattered(s.id); expect([...at].sort()).toEqual([0, 1, 2, 3]); expect(at).not.toEqual([0, 1, 2, 3]); expect(at).not.toEqual([3, 2, 1, 0]); expect(scattered(s.id)).toEqual(at); }
    expect([settled([0, 1, 2, 3]), settled([0, 1, 3, 2]), settled([1, 0, 2, 3])]).toEqual([4, 2, 0]);
  });
  test('五年級起才要多想一件事；代號、地方不重複，東方和海語一樣多', () => {
    for (const s of stones) expect([s.id, !!s.ask]).toEqual([s.id, zones.find((z) => z.id === s.zone)!.grade >= 5]);
    expect([new Set(stones.map((s) => s.id)).size, new Set(stones.map((s) => s.zone)).size, stones.filter((s) => s.line === 'east').length * 2]).toEqual([stones.length, stones.length, stones.length]);
  });
  test('正確答案不會每次都在同一個位置', () => {
    const at = stones.filter((s) => s.ask).map((s) => choicesOf(s).indexOf(s.ask!.answer));
    expect(new Set(at).size).toBe(3);
    for (const n of [0, 1, 2]) expect(at.filter((i) => i === n).length).toBeLessThanOrEqual(3);
  });
  test('盧恩不放被極端組織用過的字母；小篆只用字型裡有的字', () => {
    const seal = readFileSync(`${root}/src/ui/fonts/seal.txt`, 'utf8');
    for (const s of stones) {
      for (const bad of 'ᛟᛋᛏᛉᛇᛣ') expect(JSON.stringify(s)).not.toContain(bad);
      if (s.line === 'east') { expect(seal).toContain(s.word); expect(new Set(s.forms)).toEqual(new Set([s.word])); }
      else { expect(s.forms[0]).toMatch(/^[\u16A0-\u16F8]+$/); expect(s.forms[3]).toBe(s.en!); }
    }
  });
  test('教育部隸書禁止改作，字型檔要和原檔一模一樣', () => {
    expect(createHash('sha256').update(readFileSync(`${root}/src/ui/fonts/moe-li.ttf`)).digest('hex')).toBe('f0ba5eda31727ad89cc0b1f6b9a7dfda02f061fa101c18548b6f8ea0145c108b');
    expect(existsSync(`${root}/src/ui/fonts/licenses/moe-li.txt`)).toBe(true);
  });
  test('排好以後記一次就好，再排不會多記', () => {
    const once = apply(defaultSave(), { type: 'flag', flag: pieced('water') }, new Date('2026-12-27T04:00:00Z'), content).save;
    expect(apply(once, { type: 'flag', flag: pieced('water') }, new Date('2026-12-27T05:00:00Z'), content).save.progress.flags.filter((f) => f === pieced('water'))).toHaveLength(1);
  });
  test('擺在每個地方都不擋路、不擋門，也不和任務、痕跡、菜圃搶位子', () => {
    const world = loadWorld();
    for (const s of stones) {
      const z = world.zones.find((e) => e.id === s.zone)!, near = [...z.objects, ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? []), ...(traceFiles.find((t) => t.zone === z.id)?.traces ?? []).filter((t) => t.at), ...plots.filter((p) => p.zone === z.id).map((p) => ({ id: 'my-plot', at: p.at }))].filter((o) => !('room' in o && o.room)) as { id: string; at: [number, number]; size?: [number, number] }[];
      expect([s.zone, near.filter((o) => { const [w, h] = o.size ?? [1, 1], [c, r] = o.at; return s.at[0] >= c && s.at[0] < c + w && s.at[1] >= r && s.at[1] < r + h; }).map((o) => o.id)]).toEqual([s.zone, []]);
      const shown = objectsOf(viewOf(zones.find((e) => e.id === s.zone)!, defaultSave().progress)).find((o) => o.id === STONE);
      expect([s.zone, shown?.at]).toEqual([s.zone, s.at]);
      z.objects.push(shown!);
    }
    expect(checkPlaces(world, touched).problems.map((p) => `${p.where}：${p.what}`)).toEqual([]);
  }, 120_000);
});
