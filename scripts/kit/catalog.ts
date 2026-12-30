/** 一項職責可以穿過多層。這份目錄只記入口和驗收位置，實際依賴每次從程式重算。 */
import { existsSync, statSync } from 'node:fs';
import { ENTRIES, graph, loops, reach, roadBoundaries, upwardLink, type Graph } from '../modules.ts';
import { world } from './world.ts';
import { art } from './art.ts';
import { play } from './play.ts';
import { learning } from './learning.ts';
import { engineering } from './engineering.ts';

export interface Area {
  group: string;
  id: string;
  name: string;
  role: string;
  entries: readonly string[];
  checks: readonly string[];
  tools: readonly string[];
  next: string;
}
const groups = { 地景與生態: world, 角色與美術: art, 遊戲流程: play, 教材與劇情: learning, 開發與發行: engineering };
export const catalog: Area[] = Object.entries(groups).flatMap(([group, rows]) => rows.map(row => ({ ...row, group })));

export function inspect(g: Graph = graph(), areas: Area[] = catalog) {
  const problems: string[] = [], ids = new Set<string>();
  const starts = ENTRIES.map(e => reach(g, [e]));
  const game = new Set(starts.flatMap(files => [...files]));
  const road = roadBoundaries(g);
  for (const file of [...ENTRIES, ...road.missing]) if (!g.has(file)) problems.push('找不到入口 ' + file);
  for (const path of road.reverse) problems.push('地表反向載入 ' + path.join(' → '));
  for (const ring of loops(g, game)) problems.push('遊戲循環引用 ' + ring);
  let links = 0;
  for (const f of game) {
    if (/^(scripts|tests|assets\/ref)\/|\.(smoke|edge)\.ts$/.test(f)) problems.push('遊戲帶入開發檔 ' + f);
    for (const target of g.get(f)!) {
      links++;
      if (!g.has(target)) problems.push('中斷的引用 ' + f + ' → ' + target);
      if (upwardLink(f, target) && target !== 'src/save/types.ts') problems.push('跨層引用 ' + f + ' → ' + target);
    }
  }
  const rows = areas.map(area => {
    const fail = (message: string) => problems.push(area.id + '　' + message);
    if (!/^[a-z][a-z0-9-]*$/.test(area.id) || ids.has(area.id)) fail('代號重複或無效');
    ids.add(area.id);
    if (!area.name.trim() || !area.role.trim() || !area.next.trim()) fail('缺名稱、分工或待驗項目');
    if (!area.entries.length || !area.checks.length) fail('缺遊戲入口或驗收');
    const paths = [...area.entries, ...area.checks, ...area.tools];
    if (new Set(paths).size !== paths.length) fail('重複登記路徑');
    for (const file of paths) {
      if (!/^(src|assets|scripts|tests)\//.test(file) || file.includes('..') || !existsSync(file) || !statSync(file).isFile()) fail('檔案不存在或路徑不合 ' + file);
    }
    for (const file of area.entries) if (!game.has(file)) fail('遊戲入口走不到 ' + file);
    for (const file of area.checks) if (!g.has(file) || !/\.(smoke|edge)\.ts$/.test(file)) fail('非可執行的驗收 ' + file);
    const targets = ENTRIES.filter((_, i) => area.entries.some(file => starts[i]!.has(file)));
    return { ...area, targets };
  });
  const unique = (key: 'entries' | 'tools' | 'checks') => new Set(rows.flatMap(row => row[key])).size;
  const stats = { modules: rows.length, files: g.size, game: game.size, links, entries: unique('entries'), checks: unique('checks'), tools: unique('tools') };
  return { stats, problems, rows };
}

/** 從變更檔往回找，找出距離最近的同一層入口。保留最短路徑，避免共用檔牽出整座王國。 */
export function impact(g: Graph, file: string, areas: Area[] = catalog) {
  const parents = new Map<string, string[]>();
  for (const [from, to] of g) for (const child of to) {
    if (!parents.has(child)) parents.set(child, []);
    parents.get(child)!.push(from);
  }
  const paths = new Map<string, string[]>(), used = new Set([file]), todo = [[file]];
  let nearest = Infinity;
  for (const path of todo) {
    if (path.length > nearest) break;
    const here = path[0]!;
    const found = areas.filter(a => a.entries.includes(here) || (here === file && (a.checks.includes(here) || a.tools.includes(here))));
    if (found.length) {
      nearest = path.length;
      for (const row of found) if (!paths.has(row.id)) paths.set(row.id, path);
      continue;
    }
    for (const next of parents.get(here) ?? []) {
      if (used.has(next) || !/^(src|assets)\//.test(next) || next.startsWith('assets/ref/') || /\.(edge|smoke)\.ts$/.test(next)) continue;
      used.add(next);
      todo.push([next, ...path]);
    }
  }
  return [...paths].map(([id, path]) => ({ id, path }));
}
