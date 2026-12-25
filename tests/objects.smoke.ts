import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import '../src/ui/packs-all.ts';
import { report, rowsOf } from '../scripts/scene-objects.ts';
import { objectsOf } from '../src/engine/map.ts';
import { foes, quests, zones } from '../src/ui/content.ts';
import { DRAWN_NAMES } from '../src/ui/world/props.ts';

test('場景物件總表是最新的，而且每個看得到的人和物件都有文本或事件', () => {
  expect(readFileSync('docs/scene-objects.md', 'utf-8')).toBe(report());
  expect(zones.flatMap((z) => rowsOf(z).filter((r) => r.needText).map((r) => `${z.name} ${r.name}`))).toEqual([]);
});

test('地圖與任務用到的圖都存在，不會出現破圖', () => {
  const known = new Set([...DRAWN_NAMES, ...foes.flatMap((f) => [f.id, `${f.id}-blank`, `${f.id}-restored`])]);
  const used = [...zones.flatMap((z) => objectsOf(z)), ...quests.flatMap((q) => q.adds ?? [])].filter((o) => o.kind !== 'npc' && o.kind !== 'foe' && !o.buried);
  expect(used.filter((o) => !known.has(o.sprite) && !known.has(`${o.sprite}-1`) && !known.has(`${o.sprite}-lit`)).map((o) => `${o.id} ${o.sprite}`)).toEqual([]);
});
