/** 給家長的說明（docs/parents.md） */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { planText } from '../scripts/plan.ts';
import type { Plan } from '../src/content/plan.ts';
import { Parents } from '../src/ui/Parents.tsx';

const read = (f: string) => readFileSync(`${import.meta.dir}/../${f}`, 'utf-8');
const text = read('src/content/plan.json'), plan = JSON.parse(text) as Plan, page = read('src/ui/Parents.tsx');

test('數字和劇本對得上（改了劇本要重跑 bun run content）；劇本標的課綱代號都查得到', async () => { expect(await planText()).toBe(text); });
test('五個年級各有四段，都有字數和本領', () => {
  expect(plan.volumes.map((v) => v.grade)).toEqual([3, 4, 5, 6, 7]);
  for (const v of plan.volumes) {
    expect(v.terms.map((t) => t.term)).toEqual(['上學期', '寒假', '下學期', '暑假']);
    for (const t of v.terms) { expect(t.chars).toBeGreaterThan(10000); expect(t.skills.length).toBeGreaterThan(1); }
  }
});
test('四種閱讀題各佔一行，名字後面就是自己的題數；加起來等於總數', () => {
  const html = renderToStaticMarkup(createElement(Parents, { onTruth: () => {} })), rows = [...html.matchAll(/<li class="part"><span>(.+?)<\/span><b>(\d+) 題<\/b><\/li>/g)].map(([, name, n]) => [name, Number(n)]);
  expect(rows).toEqual(plan.volumes.flatMap(({ levels: l }) => [['找出訊息', l.retrieve], ['推論', l.infer], ['說明理由', l.interpret], ['判斷好壞', l.evaluate]]));
  for (const v of plan.volumes) { expect(v.levels.retrieve + v.levels.infer + v.levels.interpret + v.levels.evaluate).toBe(v.main.questions); expect(html).toContain(`${v.hours[0]} 到 ${v.hours[1]} 小時`); }
});
test('不破梗：不出現地名、人名、篇名', () => {
  const maps = readdirSync(`${import.meta.dir}/../src/content/maps`).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read(`src/content/maps/${f}`)) as { name?: string; rows?: unknown; objects?: { kind: string; name: string }[] }).filter((z) => z.rows);
  const novel = JSON.parse(read('src/content/novel.json')) as { main: { leaves: { title: string }[] }[]; side: { leaves: { title: string }[] }[] }[];
  const names = new Set([...maps.flatMap((z) => [z.name ?? '', ...(z.objects ?? []).filter((o) => o.kind === 'npc').map((o) => o.name)]), ...novel.flatMap((v) => [...v.main, ...v.side].flatMap((s) => s.leaves.map((l) => l.title)))].filter((n) => n.length > 1));
  expect(names.size).toBeGreaterThan(300);
  expect([...names].filter((n) => text.includes(n) || page.includes(n))).toEqual([]);
});
