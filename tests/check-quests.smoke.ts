import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { checkCurriculum, checkFlow, checkPlaces, loadWorld } from '../scripts/check-quests.ts';
import { progress } from '../scripts/quest-progress.ts';
import { touched } from '../scripts/scope.ts';
import type { StoryNode } from '../src/content/schema.ts';

describe('所有任務一起跑', () => {
  test('觸發、課綱、擺放都沒有問題', () => {
    // 提交時只走受影響的地區；小田、名字石和一起蓋的東西都已經擺上去，不必各走一遍
    const world = loadWorld(), { problems, scenes } = checkPlaces(world, touched);
    // 全部都查的時候至少一百種，才看得出漏走了大半
    expect(scenes).toBeGreaterThan(process.env.PRECOMMIT_ZONES === undefined ? 100 : world.zones.some((z) => touched(z.id)) ? 1 : -1);
    expect([...checkFlow(world), ...checkCurriculum(), ...problems]).toEqual([]);
  }, 120_000); // 六百多份劇本、七千種場面，單獨跑約 17 秒
  test('進度表是最新的', () => expect(readFileSync('docs/quest-progress.md', 'utf-8') === progress(), '進度表過期了，執行 bun run progress').toBe(true));
  test('edge：抓得到擋門、互相等待、走不出去的劇情', () => {
    const world = loadWorld(), q = world.quests.find((e) => e.questId === 'q5-three-ladles')!, table = q.adds!.find((a) => a.id === 'soup-table')!;
    table.at = [11, 13];
    expect(checkPlaces(world, 'silent-granary').problems.some((p) => p.what.includes('門口') && p.object === 'soup-table')).toBe(true);
    q.needs = ['done:q5-three-ladles'];
    expect(checkFlow(world).map((p) => p.what)).toContain('前置任務互相等待，永遠不會出現');
    const first = q.beats[0]!, node = q.nodes[first.at] as Extract<StoryNode, { type: 'narration' }>;
    node.next = first.at;
    expect(checkFlow(world).some((p) => p.what.includes('走不到結尾'))).toBe(true);
  });
});
