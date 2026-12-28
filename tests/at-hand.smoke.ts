/** 站在一堆東西旁邊，按鈕該給誰（engine/map.ts 的 nearest）。鎮上的事全做完以後，每一件能看的東西都還按得到 */
import { expect, test } from 'bun:test';
import { besideChest } from '../assets/maps/turns/step.ts';
import type { ZoneObject } from '../src/content/schema.ts';
import { gatesOf, isBlocked, nearest, reachable, roomZone, standTiles, TILE } from '../src/engine/map.ts';
import { defaultSave } from '../src/save/types.ts';
import { viewOf } from '../src/ui/aims.ts';
import { quests, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const { progress } = defaultSave('小測', 3, new Date('2026-12-28T04:00:00Z')), told = (ending: string) => ({ beat: 9, at: null, ending, turns: [] });
for (const z of zones) progress.story[z.story] = told('done');
for (const q of quests) { const end = Object.values(q.nodes).find((n) => n.type === 'ending'); progress.story[q.questId] = told(end!.type === 'ending' ? end!.endingId : ''); }
const none = new Set<string>(), body = 11;

test('每座城、每間屋子能看的東西都輪得到：旁邊的看過了就讓給它', () => {
  const lost: string[] = []; let all = 0, first = 0;
  for (const z of zones) {
    const view = viewOf(z, progress);
    for (const room of [null, ...(view.rooms ?? []).map((r) => r.id)]) {
      const map = room ? roomZone(view, room) : view, gates = gatesOf(view, room), way = reachable(map), opened = map.objects.filter((o) => o.kind === 'chest').map((o) => o.id);
      const stuck = (x: number, y: number) => [-body, body].some((dx) => [-body / 2, body / 2].some((dy) => isBlocked(map, Math.floor((x + dx) / TILE), Math.floor((y + dy) / TILE))));
      const pick = (x: number, y: number, seen: (o: ZoneObject) => boolean) => besideChest(nearest(map.objects, gates, x, y, none, undefined, undefined, seen), map, x, y, none, opened);
      const feet = [...way].flatMap((k) => { const [a, b] = k.split(',').map(Number) as [number, number]; return [4, 14, 24, 34, 44].flatMap((dx) => [4, 14, 24, 34, 44].map((dy) => [a * TILE + dx, b * TILE + dy] as const)); }).filter(([x, y]) => !stuck(x, y));
      const open = new Set(feet.map(([x, y]) => pick(x, y, () => false)));
      for (const o of map.objects) {
        // 帶路的石板、埋著的、失名者各有自己的規則；進得去的門，按鈕本來就是「進去」
        if (o.path || o.buried || o.kind === 'foe' || !(o.talk || 'left' in o) || o.door) continue;
        all++; if (open.has(o)) { first++; continue; }
        const mine = (x: number, y: number) => pick(x, y, (e) => e !== o) === o;
        // 先看旁邊的格子正中央；出糧的石槽斜斜貼著牆，要站到格子的邊上
        if (!standTiles(o).some(([a, b]) => way.has(`${a},${b}`) && mine((a + 0.5) * TILE, (b + 0.5) * TILE)) && !feet.some(([x, y]) => mine(x, y))) lost.push(`${z.id}/${room ?? ''}/${o.id}`);
      }
    }
  }
  expect(lost).toEqual([]);
  // 真的有被擠到的，這一條規則才有事做
  expect(all).toBeGreaterThan(1500); expect(first).toBeLessThan(all);
});

test('只換先後：任務目標、門口照舊排在前面，只有一件東西時看過了還是能再看', () => {
  const thing = (id: string, at: [number, number], more: Partial<ZoneObject> = {}) => ({ id, kind: 'clue', name: id, at, talk: ['看看'], ...more }) as ZoneObject;
  const near = thing('桌子', [5, 5]), far = thing('椅子', [6, 5]), x = 5.8 * TILE, y = 6.3 * TILE;
  const ask = (objects: ZoneObject[], seen: string[], targets: string[] = [], gates: Parameters<typeof nearest>[1] = []) => nearest(objects, gates, x, y, new Set(targets), undefined, undefined, (o) => seen.includes(o.id))?.id;
  expect([ask([near, far], []), ask([near, far], ['桌子']), ask([near, far], ['桌子', '椅子']), ask([near], ['桌子'])]).toEqual(['桌子', '椅子', '桌子', '桌子']);
  expect(ask([near, far], ['桌子'], ['桌子'])).toBe('桌子');
  const gate = gatesOf(zones[0]!, null).find((g) => g.edge)!, at = (seen: boolean) => nearest([thing('路牌', [Math.floor(gate.x / TILE), Math.floor(gate.y / TILE)])], [gate], gate.x, gate.y, none, undefined, undefined, () => seen)?.id;
  expect([at(false), at(true)]).toEqual([gate.id, gate.id]);
});
