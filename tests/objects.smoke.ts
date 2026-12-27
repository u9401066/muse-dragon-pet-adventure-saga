import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import '../src/ui/packs-all.ts';
import { report, rowsOf } from '../scripts/scene-objects.ts';
import { objectsOf } from '../src/engine/map.ts';
import { foes, quests, zones } from '../src/ui/content.ts';
import { DRAWN_NAMES, settle } from '../src/ui/world/props.ts';

test('場景物件總表是最新的，而且每個看得到的人和物件都有文本或事件', () => {
  expect(readFileSync('docs/scene-objects.md', 'utf-8')).toBe(report());
  expect(zones.flatMap((z) => rowsOf(z).filter((r) => r.needText).map((r) => `${z.name} ${r.name}`))).toEqual([]);
});

test('地圖與任務用到的圖都存在，不會出現破圖', () => {
  const known = new Set([...DRAWN_NAMES, ...foes.flatMap((f) => [f.id, `${f.id}-blank`, `${f.id}-restored`])]);
  const used = [...zones.flatMap((z) => objectsOf(z)), ...quests.flatMap((q) => q.adds ?? [])].filter((o) => o.kind !== 'npc' && o.kind !== 'foe' && !o.buried);
  // 「新圖|代用圖」照遊戲的規則先選好，再查那一張在不在
  expect(used.filter((o) => { const s = settle(o.sprite); return !known.has(s) && !known.has(`${s}-1`) && !known.has(`${s}-lit`); }).map((o) => `${o.id} ${o.sprite}`)).toEqual([]);
});
