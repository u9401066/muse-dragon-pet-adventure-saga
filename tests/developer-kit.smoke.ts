import { expect, test } from 'bun:test';
import { graph } from '../scripts/modules.ts';
import { catalog, impact, inspect } from '../scripts/kit/catalog.ts';
import { habitats } from '../scripts/kit/habitats.ts';
import { roadVisits } from '../src/content/road-visits.ts';
import { artDelta } from '../scripts/kit/art-delta.ts';

const g = graph();
test('群組入口真的能被遊戲引用，工具與驗收能在工作樹找到', () => {
  const result = inspect(g);
  expect(result.problems).toEqual([]);
  expect(result.rows.every(row => row.targets.length > 0)).toBeTrue();
  expect(new Set(catalog.map(row => row.group)).size).toBeGreaterThanOrEqual(5);
  const testOnly = 'tests/architecture.smoke.ts';
  const lost = inspect(g,[{...catalog[0]!,entries:[testOnly],checks:['tests/nothing.smoke.ts']}]);
  expect(lost.problems.join(' ')).toContain('遊戲入口走不到');
  expect(lost.problems.join(' ')).toContain('檔案不存在');
});

test('從繪製檔回找最近的管理模組，循環時只走一次，不將純工具視為遊戲入口', () => {
  const rows = impact(g,'src/ui/world/land-images.ts');
  expect(rows.map(row => row.id)).toContain('loading');
  const loop = new Map(g);
  loop.set('src/ui/world/land-images.ts', ['src/ui/example.ts']);
  loop.set('src/ui/example.ts', ['src/ui/world/land-images.ts']);
  expect(impact(loop,'src/ui/example.ts')).toContainEqual({
    id:'loading',path:['src/ui/world/land-images.ts','src/ui/example.ts'],
  });
  expect(impact(g,'scripts/kit/art-delta.ts').map(row => row.id)).toContain('art-review');
  expect(impact(g,'assets/no-such-picture.webp')).toEqual([]);
  expect(() => artDelta('--help')).toThrow();
});

test('每筆道路生態見聞都要有對應的現地需求，未確定項目留給實景複驗', () => {
  const rows = habitats();
  expect(rows.map(r => r.id).sort()).toEqual(roadVisits.filter(v => v.kind === '生態').map(v => v.id).sort());
  expect(rows.find(r => r.id === 'verge-silver-ridge-creek-bob')?.need).toContain('急流');
  expect(rows.every(r => r.actual && r.need && typeof r.review === 'boolean')).toBeTrue();
});
