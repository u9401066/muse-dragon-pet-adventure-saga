/** 只查室內和相連的門，不產檔、不修改地圖。 */
import { readFileSync } from 'node:fs';
import { loadWorld } from '../../../scripts/check-quests.ts';
import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { doorstep, gatesOf, isBlocked, reachable, roomZone, safePosition, TILE } from '../../../src/engine/map.ts';
import { artOf } from '../../../src/engine/trace.ts';
import { inspect } from '../../map/aisles/check.ts';
import { scenes } from './scenes.ts';
import { center, clear, leave, walk, type Point } from './walk.ts';

export type Piece = { id: string; x: number; y: number; w: number; h: number; layer: string; solid: Point[] };
export type Plan = { furnish: (map: Zone, id: string, items: Piece[]) => Zone; furnishings: (town: Zone, id: string) => Piece[] };

export function audit(only?: string, plan?: Plan, legacy = false) {
  const world = loadWorld();
  const summary = { 地區: 0, 房間: 0, 進度: 0, 閉門: 0, 進門: 0, 室內配置: 0, 添置: 0, 痕跡: 0, 陳設: 0,
    互動: 0, 出門: 0, 移動步數: 0, 讀檔復位: 0, 前景交會: 0, 貼邊站位: 0 };
  const errors = new Map<string, string>();
  const report = (where: string, label: string, issue: string) => {
    const key = where + ' ' + issue;
    if (!errors.has(key)) errors.set(key, label);
  };
  for (const zone of world.zones) {
    if (only && only !== zone.id) continue;
    summary.地區++;
    const rooms = zone.rooms ?? [];
    summary.房間 += rooms.length;
    const expected = world.quests.filter(q => q.zone === zone.id).flatMap(q => (q.adds ?? [])
      .filter(o => o.room).map(o => ({ ...o, quest: q.questId })));
    const traces = world.traces?.find(f => f.zone === zone.id)?.traces.filter(t => t.room) ?? [];
    const entered = new Set<string>(), seen = new Set<string>(), found = new Set<string>(), added = new Set<typeof expected[number]>();
    const entry = new Set<string>(), pieces = new Set<string>();
    for (const s of scenes(world, zone)) {
      const town = s.zone, gates = gatesOf(town, null);
      summary.進度++;
      for (const r of town.rooms ?? []) {
        const where = zone.id + '/' + r.id;
        const issue = (text: string) => report(where, s.label, text);
        const door = gates.find(g => g.to === 'room' && g.id === r.id);
        if (!!door !== s.open.has(r.id)) issue('門和前置條件不符');
        if (!door) { summary.閉門++; continue; }
        entered.add(r.id);
        const sign = JSON.stringify([r.id, town.objects.map(o => [o.id, o.at, o.size, o.kind, o.door?.to])]);
        if (!entry.has(sign)) {
          entry.add(sign);
          const outside = center(doorstep(town, r.id));
          if (!clear(town, outside) || safePosition(town, outside).join() !== outside.join()) issue('門外無法落腳');
          try {
            walk(town, gates, center(town.spawn), door, new Set(), () => summary.移動步數++);
            summary.進門++;
          } catch (e) { issue('進門 ' + e); }
        }

        for (const a of expected) if (a.room === r.id && (!a.when || (a.when === 'after') === s.done.has(a.quest))
            && r.objects.some(o => o.id === a.id && o.at.join() === a.at.join())) added.add(a);
        for (const t of s.traces) if (t.room === r.id && r.objects.some((o: ZoneObject) =>
          t.on ? o.left?.some(a => a.id === t.id) : t.kind === 'swap' ? o.id === t.replaces && o.sprite === artOf(t) : o.id === t.id)) found.add(t.id);

        const raw = roomZone(town, r.id);
        const items = plan?.furnishings(raw, r.id) ?? [];
        const map = plan ? plan.furnish(raw, r.id, items) : raw;
        if (plan && items.length === 0) issue('未擺放陳設');
        const key = JSON.stringify([r.id, map.rows, map.objects.map((o: ZoneObject) => [o.id, o.at, o.size, o.kind, o.sprite, o.left?.map(t => t.id)]), items]);
        if (seen.has(key)) continue;
        seen.add(key);
        summary.室內配置++;
        const inside = gatesOf(town, r.id);
        const exit = inside[0]!;
        const start = center(map.spawn);
        const way = reachable(map);
        for (const i of inspect(map, inside, way)) issue(i.what);
        if (!clear(map, start)) issue('出生點腳框碰撞');
        const occupied = new Set<string>();
        const props = items.filter(o => o.layer === 'prop');
        for (const o of map.objects) {
          const [w, h] = o.size ?? [1, 1];
          const x = (o.at[0] + w / 2) * TILE, y = (o.at[1] + h) * TILE - (o.kind === 'npc' ? 4 : 3);
          // 前景陳設繪於 y - 3 的深度，檢查互動物件中央與鎮民腳下。
          for (const f of props) if (f.y - 3 > y && Math.abs(x - f.x) < f.w / 2 && f.y - f.h < y - 12) {
            issue(f.id + ' 遮住 ' + o.id + ' [' + o.at + ']');
          }
        }
        for (const item of items) {
          if (![item.x, item.y, item.w, item.h].every(Number.isFinite) || item.w <= 0 || item.h <= 0) issue(item.id + ' 尺寸或座標無效');
          if ((item.layer === 'prop') !== !!item.solid.length) issue(item.id + ' 深度與碰撞資料不符');
          pieces.add(r.id + '/' + item.id + '/' + item.x + ',' + item.y);
          for (const p of item.solid) {
            if (occupied.has(p.join()) || isBlocked(raw, ...p)) issue(item.id + ' 重疊 [' + p + ']');
            if (!isBlocked(map, ...p)) issue(item.id + ' 可穿過 [' + p + ']');
            const reset = safePosition(map, center(p));
            if (!clear(map, reset) || !way.has(reset.map(v => Math.floor(v / TILE)).join())) issue('換景後卡在 ' + item.id);
            else summary.讀檔復位++;
            occupied.add(p.join());
          }
        }
        for (const p of reachable(raw)) {
          if (!occupied.has(p) && !way.has(p)) issue('陳設造成孤島 [' + p + ']');
        }
        const look = (x: number, y: number) => {
          for (const f of props) {
            if (f.y - 3 <= y || Math.abs(f.x - x) >= f.w / 2 + 7 || y <= f.y - f.h) continue;
            summary.前景交會++;
            if (Math.abs(f.x - x) < f.w / 2 && y - 24 > f.y - f.h && f.h <= 44) issue('玩家腰部被不會淡化的 ' + f.id + ' 蓋住');
          }
        };
        // 主路不經過的家具，也從正後方與側邊試站，涵蓋靠牆和低矮陳設。
        for (const f of props) for (const [col, row] of f.solid) {
          for (const [dx, dy] of [[0, -30], [-36, 0], [36, 0]] as const) {
            const x = (col + .5) * TILE + dx, y = (row + .5) * TILE + dy;
            if (!way.has([Math.floor(x / TILE), Math.floor(y / TILE)].join()) || !clear(map, [x, y])) continue;
            summary.貼邊站位++;
            look(x, y);
          }
        }
        const visit = ([x, y]: Point) => { summary.移動步數++; look(x, y); };
        const out = (p: Point, from: string) => {
          try {
            const stop = walk(map, inside, p, exit, new Set(), visit);
            for (const dt of [16, 50]) if (!leave(map, exit, stop, dt, legacy)) issue('推搖桿無法離開 ' + dt + 'ms');
            summary.出門++;
          } catch (e) { issue('從 ' + from + ' 出門 ' + e); }
        };
        out(start, '出生點');
        for (const o of map.objects) {
          try {
            const p = walk(map, inside, start, o, new Set([o.id]), visit);
            summary.互動++;
            out(p, o.id);
          } catch (e) { issue(o.id + ' ' + e); }
        }
      }
    }
    for (const r of rooms) if (!entered.has(r.id)) report(zone.id, '全部進度', r.id + ' 無法進門');
    for (const a of expected) if (!added.has(a)) report(zone.id, a.quest, '未見添置 ' + a.id + ' ' + (a.when ?? ''));
    for (const t of traces) if (!found.has(t.id)) report(zone.id, t.from, '未見痕跡 ' + t.id);
    summary.陳設 += pieces.size;
    summary.添置 += added.size;
    summary.痕跡 += found.size;
  }
  if (!summary.房間) throw Error('找不到房間，請確認地區代號');
  if (plan && !summary.陳設) throw Error('未讀到陳設');
  return { summary, errors };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg.startsWith('--') && arg !== '--plan') || args.filter(a => !a.startsWith('--')).length > 1) {
    throw Error('用法：bun assets/ref/roomqa069/check.ts [--plan] [地區代號]');
  }
  const file = '../../map/rooms069/plan.ts';
  const plan: Plan | undefined = args.includes('--plan') ? await import(file) : undefined;
  const source = readFileSync(new URL('../../../src/ui/world/ZoneScene.ts', import.meta.url), 'utf8');
  const legacy = !source.includes('leaving(this.gates[0]!');
  if (legacy) console.warn('未接出門補丁，依舊版門檻逐步檢查。');
  const { summary, errors } = audit(args.find(a => !a.startsWith('--')), plan, legacy);
  console.log(plan ? '翻新室內' : '原版室內', summary);
  for (const [reason, label] of errors) console.log('✗ ' + reason + '（' + label + '）');
  console.log('問題共 ' + errors.size + ' 項');
  process.exitCode = errors.size ? 1 : 0;
}
