#!/usr/bin/env bun
/**
 * 自動排街景：背景房屋與路人（docs/world-scale.md、docs/small-map.md）。離線執行，每次結果相同。
 *   bun scripts/streets.ts millstone everlight   只排這幾張
 *   bun scripts/streets.ts all                   全部地區
 *   bun scripts/streets.ts all --view            只量現在的資料：一個手機畫面看得到幾間
 * 結果寫進 src/content/maps/streets/<地區>.json，之後可以手動微調。
 * 已經微調過的檔案不會被蓋掉；真的要重排，加 --again。
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/ui/packs-all.ts';
import { heaps } from '../assets/map/route-depth/banks.ts';
import { faceOf, hasArt } from '../assets/map/streets/catalog.ts';
import { streetOf } from '../assets/map/streets/index.ts';
import { stones } from '../src/content/stones.json';
import type { Street, Zone, ZoneObject } from '../src/content/schema.ts';
import { present, reachable, solid, standTiles } from '../src/engine/map.ts';
import { plotObject } from '../src/engine/plots.ts';
import { before, cellsOf, COMPANIES, doorsteps, faults, hides, homesIn, homesSeen, inView, KINDS, kindOf, mayBuild, mostFolk, peopleIn, PLANS, porchOf, settled, SIDE, SKYLINE, SOUTH, spareOf, touching, yardFaults, type Cell, type House } from '../src/engine/streets.ts';
import { mends, plotAt, quests, traceFiles, zones } from '../src/ui/content.ts';

const between = ([a, b]: Cell, [c, d]: Cell): Cell[] => { const n = Math.max(Math.abs(c - a), Math.abs(d - b), 1); return Array.from({ length: n + 1 }, (_, i) => [Math.round(a + (c - a) * i / n), Math.round(b + (d - b) * i / n)]); };
/** 所有任務、所有狀態在街上會出現的東西：原有的、支線加的、小田、名字石 */
const onStreet = (zone: Zone): ZoneObject[] => { const plot = plotAt(zone.id); return [...zone.objects, ...quests.filter((q) => q.zone === zone.id).flatMap((q) => q.adds ?? []).filter((o) => !o.room), ...(plot ? [plotObject(plot, undefined, 0)] : [])]; };

/** 一定要看得到、也不能被佔走的格子 */
export function keepOf(zone: Zone): Cell[] {
  const keep: Cell[] = [zone.spawn, zone.lamp, ...(zone.exits ?? []).map((e) => e.at)];
  for (const o of onStreet(zone)) {
    const [w, h] = o.size ?? [1, 1], [c, r] = o.at;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) keep.push([c + x, r + y]);
    if (o.door) keep.push(o.door.at, [o.door.at[0], o.door.at[1] + 1]);
    // 對手會在原地徘徊
    if (o.kind === 'foe') keep.push([c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]);
    const stops = o.path ? [o.at, ...o.path, o.at] : [];
    for (let i = 1; i < stops.length; i++) keep.push(...between(stops[i - 1]!, stops[i]!));
  }
  for (const t of traceFiles.filter((f) => f.zone === zone.id).flatMap((f) => f.traces)) if (!t.room && t.at) keep.push(t.at);
  for (const m of mends) if (m.zone === zone.id) keep.push(...[m, ...m.extras].map((o): Cell => [o.at[0], o.at[1]]));
  for (const h of heaps[zone.id] ?? []) keep.push(...h.cells);
  for (const s of stones) if (s.zone === zone.id) keep.push([s.at[0]!, s.at[1]!]);
  keep.push(...spareOf(zone.id));
  return keep;
}
/**
 * 蓋在草地上的房子還要多讓開的：對手徘徊的九格、每一條腳印、每一件東西和痕跡的四周、鎮民走的路旁邊。
 * 這些地方本來走得到，被房子圍住就會找不到。
 */
export function yardKeep(zone: Zone): Set<string> {
  const out = new Set(keepOf(zone).map((c) => c.join())), wide = ([c, r]: Cell) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) out.add(`${c + x},${r + y}`); };
  for (const o of onStreet(zone)) {
    if (o.kind === 'foe' || o.kind === 'npc') wide(o.at);
    if (o.kind !== 'building') for (const c of standTiles(o)) out.add(c.join());
    for (const t of o.left ?? []) if (t.at) out.add(t.at.join());
  }
  for (const f of traceFiles) if (f.zone === zone.id) for (const { room, at, size } of f.traces) if (!room && at) { for (const c of standTiles({ at, size } as ZoneObject)) out.add(c.join()); for (let y = 0; y < (size?.[1] ?? 1); y++) for (let x = 0; x < (size?.[0] ?? 1); x++) out.add(`${at[0] + x},${at[1] + y}`); }
  for (const { trail } of [...zone.beats, ...quests.filter((q) => q.zone === zone.id).flatMap((q) => q.beats)]) for (const way of trail ? [trail.way, ...(trail.others ?? []).map((o) => o.way)] : []) way.forEach((p, i) => { if (i) for (const c of between(way[i - 1]!, p)) out.add(c.join()); });
  return out;
}
/**
 * 這張地圖在各種進度會擺出來的東西：主線解開前後，加上每一條支線做完前後，再加上任兩條支線同時擺著。
 * single 是只算一條支線的，前後兩個目標之間的路只量這些。
 */
function stages(zone: Zone): { objects: ZoneObject[]; single: boolean }[] {
  const adds = quests.filter((q) => q.zone === zone.id).flatMap((q) => [(['before', 'after'] as const).map((k) => (q.adds ?? []).filter((o) => !o.room && (!o.when || o.when === k)))]);
  return [false, true].flatMap((solved) => {
    const base = present(zone, solved).objects, out = [{ objects: base, single: true }, ...[0, 1].map((k) => ({ objects: [...base, ...adds.flatMap((a) => a[k]!)], single: false }))];
    adds.forEach((mine, i) => { for (const a of mine) if (a.length) out.push({ objects: [...base, ...a], single: true }, ...adds.slice(0, i).flat().filter((b) => b.length).map((b) => ({ objects: [...base, ...a, ...b], single: false }))); });
    return out;
  });
}
/** 還沒蓋以前的路程。排草地上的房子時，同一張地圖要比好幾十次 */
const walks = new WeakMap<Zone, Map<string, Int32Array>>();
/**
 * 蓋了房子以後多走太遠的地方：從起點和每個出口到每一件東西，還有同一個任務前後兩個目標之間，都不可以多走超過一成。
 * 本來走得到的草地也不可以被圍起來。每一種進度各量一次，支線擺出來的東西也會擋路。
 */
export function detours(bare: Zone, built: Zone): string[] {
  const out = new Set<string>(), w = bare.rows[0]!.length, size = w * bare.rows.length, walls = [bare, built].map((z) => Uint8Array.from([...z.rows.join('')], (t) => (/[#T~HW]/.test(t) ? 1 : 0)));
  const inBounds = ([c, r]: Cell) => c >= 0 && r >= 0 && c < w && r * w + c < size, flood = (block: Uint8Array, from: readonly Cell[]): Int32Array => {
    const steps = new Int32Array(size).fill(-1), queue: number[] = [], visit = (k: number, n: number) => { if (k >= 0 && k < size && !block[k] && steps[k]! < 0) { steps[k] = n; queue.push(k); } };
    for (const c of from) if (inBounds(c)) visit(c[1] * w + c[0], 0);
    for (let i = 0; i < queue.length; i++) { const k = queue[i]!, n = steps[k]! + 1; visit(k - w, n); if (k % w < w - 1) visit(k + 1, n); visit(k + w, n); if (k % w) visit(k - 1, n); }
    return steps;
  };
  const ends = [['起點', [bare.spawn]] as [string, Cell[]], ...(bare.exits ?? []).map((e): [string, Cell[]] => [`出口 ${e.at.join()}`, [e.at]])];
  const hops = [bare.beats, ...quests.filter((q) => q.zone === bare.id).map((q) => q.beats)].flatMap((beats) => beats.slice(1).map((b, i) => [beats[i]!.object, b.object] as const));
  const past = walks.get(bare) ?? new Map<string, Int32Array>();
  walks.set(bare, past);
  for (const [stage, { objects, single }] of stages(bare).entries()) {
    const heavy = objects.filter(solid), [old, now] = walls.map((wall) => { const b = wall.slice(); for (const o of heavy) for (let y = 0; y < (o.size?.[1] ?? 1); y++) for (let x = 0; x < (o.size?.[0] ?? 1); x++) b[(o.at[1] + y) * w + o.at[0] + x] = 1; return b; }) as [Uint8Array, Uint8Array];
    const sides = new Map(objects.map((o) => [o.id, [o.at, ...standTiles(o)].filter(inBounds)])), near = (steps: Int32Array, to: readonly Cell[]) => Math.min(...to.map(([c, r]) => steps[r * w + c]!).filter((n) => n >= 0));
    const compare = (name: string, from: readonly Cell[], goals: Iterable<[string, readonly Cell[]]>) => {
      const key = `${stage}|${name}`, was = past.get(key) ?? flood(old, from), is = flood(now, from);
      past.set(key, was);
      for (const [id, to] of goals) { const a = near(was, to), b = near(is, to); if (b > a * 1.1) out.add(`${name} → ${id}：${a} 格變成 ${b === Infinity ? '走不到' : b}`); }
      return [was, is] as const;
    };
    for (const [i, [name, from]] of ends.entries()) {
      const [was, is] = compare(name, from, sides);
      if (!i) was.forEach((n, k) => { if (n >= 0 && is[k]! < 0 && !walls[1]![k]) out.add(`${k % w},${Math.floor(k / w)} 被圍住了，走不到`); });
    }
    if (single) for (const [a, b] of hops) if (a !== b && sides.has(a) && sides.has(b)) compare(a, sides.get(a)!, [[b, sides.get(b)!]]);
  }
  return [...out];
}

/** 路面也不讓房子蓋住，走在街上才看得到自己 */
const lanes = (zone: Zone): Cell[] => zone.rows.flatMap((row, r) => [...row].flatMap((t, c): Cell[] => (/[=:B]/.test(t) ? [[c, r]] : [])));

const hash = (...n: number[]): number => { let h = 2166136261; for (const v of n) h = Math.imul(h ^ (v + 97), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const footOf = (h: House) => h.at[1] + kindOf(h.art).size[1];
const wide = (h: House) => kindOf(h.art).size[0];
const across = (a: House, b: House) => Math.min(a.at[0] + wide(a), b.at[0] + wide(b)) - Math.max(a.at[0], b.at[0]);

function houses(zone: Zone): House[] {
  const plan = PLANS[zone.id]!;
  if (plan.set) return [...plan.set];
  const keep = keepOf(zone), clear = [...keep, ...lanes(zone)], seen = reachable(zone);
  const cols = zone.rows[0]!.length, rows = zone.rows.length, here = [...seen].map((k) => k.split(',').map(Number) as [number, number]);
  const own = zone.objects.filter((o) => o.kind === 'building').map((o) => ({ x: o.at[0] + (o.size?.[0] ?? 1) / 2, y: o.at[1] + (o.size?.[1] ?? 1), n: 1 }));
  const goal = Math.max(0, (plan.goal ?? own.length + (plan.more ?? 0)) - homesSeen(zone, []) - (plan.yard?.length ?? 0));
  const variants = (kind: string): string[] => ['-a', '-b', '-c', '-d', ''].map((v) => `${plan.region}/${kind}${v}`).flatMap((c) => { const art = plan.snow ? `ridge/${c.split('/')[1]}-snow` : c; return hasArt(art) ? [art] : []; }); // 雪地只用積雪的圖，綠藤和稻田不可以出現
  const out: House[] = [], used = new Map<string, number>(), taken = new Set<string>(), spare = new Set(spareOf(zone.id).map((c) => c.join()));

  /** 一個畫面裡已經有幾間一模一樣的 */
  const alike = (h: House) => out.filter((o) => o !== h && faceOf(o.art) === faceOf(h.art) && Math.abs(o.at[0] - h.at[0]) < 8 && Math.abs(o.at[1] - h.at[1]) < 9).length;
  /** 同一種裡挑一張：不和鄰居一樣，而且用得最少的 */
  const pick = (kind: string, at: [number, number]): House | null => {
    const list = variants(kind).map((art) => ({ art, at })).filter((h) => !out.some((o) => faceOf(o.art) === faceOf(h.art) && touching(o, h)));
    // 小地方房子少，一眼看得完：附近有同一款的也排後面
    const twins = plan.line ? new Map(list.map((h) => [h.art, alike(h)])) : null;
    list.sort((a, b) => (twins ? twins.get(a.art)! - twins.get(b.art)! : 0) || (used.get(a.art) ?? 0) - (used.get(b.art) ?? 0) || hash(...at, a.art.length, a.art.charCodeAt(a.art.length - 1)) - hash(...at, b.art.length, b.art.charCodeAt(b.art.length - 1)));
    return list[0] ?? null;
  };
  const put = (h: House) => { out.push(hash(...h.at, 5) < 0.45 ? { ...h, flip: true } : h); used.set(h.art, (used.get(h.art) ?? 0) + 1); for (const c of cellsOf(h)) taken.add(c.join()); for (const b of views(h)) b.n += kindOf(h.art).homes; };

  /** 每一種可以放的位置先算好，離人走得到的地方有多遠也先量 */
  const sites = (['front', 'side', 'row', 'back', 'shed', 'wall', 'alley', 'field'] as const).flatMap((kind) => {
    const art = variants(kind)[0];
    if (!art) return [];
    const [w, d] = KINDS[kind]!.size, list: { h: House; cells: string[]; kind: typeof kind; at: [number, number]; far: number; faces: number }[] = [];
    for (let r = -SKYLINE; r + d <= rows + SOUTH; r++) for (let c = -SIDE; c + w <= cols + SIDE; c++) {
      const h: House = { art, at: [c, r] };
      if (![...cellsOf(h)].every(([x, y]) => mayBuild(zone, x, y) && !spare.has(`${x},${y}`)) || clear.some(([x, y]) => hides(h, x, y))) continue;
      const far = Math.min(...here.map(([x, y]) => Math.max(c - x, x - (c + w - 1), 0) + Math.max(r - y, y - (r + d - 1), 0) * 0.8));
      const faces = Array.from({ length: w }, (_, i) => seen.has(`${c + i},${r + d}`)).filter(Boolean).length / w;
      list.push({ h, cells: [...cellsOf(h)].map((x) => x.join()), kind, at: [c, r], far, faces });
    }
    return list;
  });
  /** 一個畫面（8 × 17 格）裡已經有幾間 */
  const crowd = (x: number, y: number) => [...own, ...out.map((h) => ({ x: h.at[0] + wide(h) / 2, y: footOf(h), n: kindOf(h.art).homes }))].reduce((n, o) => n + (Math.abs(o.x - x) < 4.5 && Math.abs(o.y - y) < 8 ? o.n : 0), 0);
  const want = plan.region === 'city' ? 6 : 5;
  /** 寫了 line 的地方房子要分散：站在哪裡都看得到幾間。回傳蓋在這裡以後，有多少原本空空的位置會看到它 */
  const bare = here.map(([x, y]) => ({ x: Math.max(0, Math.min(cols - 1, x)) + 0.5, y: y + 0.5, n: own.filter((o) => Math.abs(o.x - x - 0.5) < 4.5 && Math.abs(o.y - 1.5 - y) < 8).length }));
  const views = (h: House) => { const x = h.at[0] + wide(h) / 2, y = footOf(h) - 1; return bare.filter((b) => Math.abs(b.x - x) < 4.5 && Math.abs(b.y - y) < 8); };
  const fills = (h: House) => (plan.line ? Math.min(1, views(h).reduce((n, b) => n + Math.max(0, 1 - b.n / 2), 0) / 50) * 7 : 0);
  /** 往左右數，連在一起的有幾格寬。寫了 line 的地方，只隔一棵樹也算連在一起 */
  const slack = plan.line ? 1 : 0;
  const run = (h: House): number => { let width = 0; const queue = [h], met = new Set<House>(); while (queue.length) { const a = queue.pop()!; width += wide(a); for (const o of out) if (!met.has(o) && o !== a && footOf(o) === footOf(a) && ((o.at[0] >= a.at[0] + wide(a) && o.at[0] <= a.at[0] + wide(a) + slack) || (a.at[0] >= o.at[0] + wide(o) && a.at[0] <= o.at[0] + wide(o) + slack))) { met.add(o); queue.push(o); } } return width; };

  const place = (kinds: readonly string[], enough: () => boolean, rows = Infinity) => {
    while (!enough()) {
      let best: House | null = null, top = 0;
      for (const s of sites) {
        if (!kinds.includes(s.kind) || (s.kind === 'back' && s.far > 9) || s.far > 8) continue;
        const h = s.h;
        if (s.cells.some((c) => taken.has(c))) continue;
        const near = out.filter((o) => across(o, h) > 0), foot = footOf(h), n = kindOf(h.art).homes;
        if (n > goal - homesIn(out) || (s.kind === 'row' && out.filter((o) => /\/row/.test(o.art)).length >= rows)) continue;
        // 後排一定要有前排遮住下半截；其他的前後至少隔三格，門面才看得到
        if (s.kind === 'back') { if (near.filter((o) => footOf(o) - foot === 2 && kindOf(o.art).homes).reduce((sum, o) => sum + across(o, h), 0) < 6) continue; }
        // 田圃平貼在地上，前面三格內不能有房子蓋住它
        else if (s.kind === 'field') { if (near.some((o) => { const gap = footOf(o) - foot; return gap > -3 && gap < 5; })) continue; }
        else if (near.some((o) => kindOf(o.art).tall === 0 && footOf(o) < foot && foot - footOf(o) < 5)) continue;
        else if (near.some((o) => Math.abs(footOf(o) - foot) < (kindOf((footOf(o) > foot ? o : h).art).tall < 3 ? 2 : 3))) continue;
        // 窄巷的圖兩邊各有半棟房子，一定要夾在兩間中間；城牆和石牆也要接著房子
        const next = (x: number, side: 0 | 1) => out.some((o) => footOf(o) === foot && /front|side|row|empty/.test(o.art) && o.at[0] + (side ? 0 : wide(o)) === x);
        if (s.kind === 'alley' && !(next(h.at[0], 0) && next(h.at[0] + wide(h), 1))) continue;
        if (s.kind === 'wall' && !out.some((o) => footOf(o) === foot && across(o, h) === 0)) continue;
        const beside = out.some((o) => footOf(o) === foot && across(o, h) === 0), line = run(h), x = h.at[0] + wide(h) / 2;
        const score = 20 - s.far * 1.5 + s.faces * 4 + (beside ? 3 : 0) - Math.max(0, line - (plan.line ?? 9)) * (plan.line ? 2.4 : 0.9) - Math.max(0, crowd(x, foot) + n - want) * 1.4
          + (s.kind === 'row' ? 0.6 : s.kind === 'back' ? 3 : 0) + hash(...h.at, wide(h)) * 1.6 + fills(h) + (s.kind === 'front' && plan.empty >= 0.4 ? 3 : 0); // 只有正面那種寬度畫了空屋，空屋特別多的地方要多放幾間
        // 挑圖最花時間，分數夠高才挑
        if (score > top) { const picked = pick(s.kind, s.at); if (picked) { top = score; best = picked; } }
      }
      if (!best) return;
      put(best);
    }
  };
  // 先限制連排的長屋不超過四成，街上才有單間的房子；真的放不下再放寬
  for (const rows of [Math.round(goal * 0.4 / 3), Infinity]) place(['front', 'side', 'row', 'back'], () => homesIn(out) >= goal, rows);
  // 棚子和矮牆塞在縫裡，不算間數
  const extra = out.length;
  place(['alley'], () => false);
  place(['field'], () => out.filter((h) => !kindOf(h.art).tall).length >= Math.ceil(goal / 18));
  place(['shed', 'wall'], () => out.length >= extra + Math.floor(goal / 5));
  // 一部分是空屋：關著窗、門口長草，散在各處。空屋特別多的地方集中在原有空屋的那一側，走到那裡才看得出來整條街沒有人住
  const ghost = plan.empty >= 0.4 ? zone.objects.find((o) => o.kind === 'building' && o.id.startsWith('empty')) : undefined;
  const aside = (h: House) => Math.abs(h.at[0] - ghost!.at[0]) + Math.abs(h.at[1] - ghost!.at[1]) / 100;
  const singles = out.filter((h) => /\/front-/.test(h.art)).length, count = Math.min(Math.round(goal * plan.empty), Math.ceil(singles * Math.max(0.6, plan.empty * 2))), order = out.map((h, i) => ({ h, i })).filter(({ h }) => /\/front-/.test(h.art)).sort((a, b) => (ghost ? aside(a.h) - aside(b.h) : hash(...a.h.at, 71) - hash(...b.h.at, 71)));
  let done = 0;
  for (const { h, i } of order) {
    if (done >= count) break;
    const art = variants('empty').filter((v) => !out.some((o) => o !== h && faceOf(o.art) === faceOf(v) && touching(o, h)) && !(plan.line && !ghost && alike({ ...h, art: v }) - (faceOf(h.art) === faceOf(v) ? 1 : 0) > 1)).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))[0];
    if (!art) continue;
    out[i] = { ...h, art }; used.set(art, (used.get(art) ?? 0) + 1); done++;
  }
  yards(zone, out, pick);
  return out.sort((a, b) => footOf(a) - footOf(b) || a.at[0] - b.at[0]);
}

/** 蓋在空草地上：一間一間挑，先補一間都看不到的地方。門前最好就是路，同一排不連著放 */
function yards(zone: Zone, out: House[], pick: (kind: string, at: [number, number]) => House | null): void {
  const { yard = [] } = PLANS[zone.id]!, free = reachable(zone), keep = yardKeep(zone), clear = [...keepOf(zone), ...lanes(zone)], mine: House[] = [];
  const here = [...free].map((k) => k.split(',').map(Number) as [number, number]);
  const sees = (h: House, [c, r]: Cell) => { const [w, d] = kindOf(h.art).size; return Math.abs(h.at[0] + w / 2 - c - 0.5) <= 4 && Math.abs(h.at[1] + d / 2 - r - 0.5) <= 8.5; };
  const flat = [...zone.objects.filter((o) => o.kind === 'building').map((o): House => ({ art: 'x/front', at: [o.at[0], o.at[1] + (o.size?.[1] ?? 1) - 2] })), ...out];
  const crowd = here.map((c) => flat.reduce((n, h) => n + (sees(h, c) ? kindOf(h.art).homes : 0), 0));
  for (const kind of yard) {
    const [w, d] = KINDS[kind]!.size, list: { at: [number, number]; score: number }[] = [];
    for (let r = 1; r + d < zone.rows.length; r++) for (let c = 1; c + w < zone.rows[0]!.length; c++) {
      const h: House = { art: `x/${kind}`, at: [c, r] };
      if (yardFaults(zone, [h], [...out, h], free, keep).length || clear.some(([x, y]) => hides(h, x, y))) continue;
      const gain = here.reduce((n, p, i) => n + (sees(h, p) ? 1 / (1 + crowd[i]!) : 0), 0) / here.length;
      const lane = [1, 2, 3].find((n) => Array.from({ length: w }, (_, i) => zone.rows[r + d - 1 + n]?.[c + i] ?? '#').some((t) => /[=:]/.test(t))) ?? 5;
      const line = mine.filter((o) => footOf(o) === r + d && Math.abs(o.at[0] - c) < 9).length;
      list.push({ at: [c, r], score: gain * 40 - lane * 0.5 - line * 1.5 + hash(c, r, w) * 0.8 });
    }
    for (const { at } of list.sort((a, b) => b.score - a.score)) {
      const h = pick(kind, at);
      if (!h) continue;
      const lots = [...mine, h].flatMap((x) => [...cellsOf(x)]).filter(([x, y]) => zone.rows[y]![x] === '.'), now = settled(zone, lots);
      if (reachable(now).size !== free.size - lots.length || detours(zone, now).length) continue;
      const put = hash(...at, 5) < 0.45 ? { ...h, flip: true as const } : h;
      mine.push(put); out.push(put);
      here.forEach((p, i) => { if (sees(put, p)) crowd[i]!++; });
      break;
    }
  }
}

/** 站著的人大約佔一半。站在路邊、屋前或空地：不站在路上、不靠近任務與門口、不被房子擋住 */
function groups(zone: Zone, blocks: readonly House[]): Street['groups'] {
  const people = Math.round(mostFolk(zone) * 0.55), keep = [...keepOf(zone), ...blocks.flatMap(porchOf)], seen = reachable(zone), out: Street['groups'] = [];
  if (people < 2) return out;
  const at = (c: number, r: number) => zone.rows[r]?.[c] ?? '#', wells = onStreet(zone).filter((o) => /well/.test(o.sprite)).map((o) => o.at);
  const around = (c: number, r: number, d: number, is: RegExp) => { let n = 0; for (let y = -d; y <= d; y++) for (let x = -d; x <= d + 1; x++) if (is.test(at(c + x, r + y))) n++; return n; };
  const spots = [...seen].map((k) => k.split(',').map(Number) as [number, number]).filter(([c, r]) => [c, c + 1].every((x) => seen.has(`${x},${r}`) && (at(x, r) === '.' || (at(x, r) === ':' && around(c, r, 2, /:/) > 26)))
    && !keep.some(([x, y]) => x >= c && x <= c + 1 && y >= r - 1 && y <= r)
    && !(zone.exits ?? []).some(({ at: [x, y] }) => Math.abs(x - c - 0.5) < 3 && Math.abs(y - r) < 3)
    && !blocks.some((h) => hides(h, c, r) || hides(h, c + 1, r)));
  // 每張地圖從不同的一組開始挑，城鎮之間才不會都是同樣的人
  const name = [...zone.id].map((x) => x.charCodeAt(0)), turn = (code: string) => hash(...name, Number(code.slice(-2)));
  const codes = Object.keys(COMPANIES).sort((a, b) => turn(a) - turn(b));
  // 有井或水邊的先放挑水的，再放擺攤和修車的，其餘是聊天的人
  const order = new Map(codes.map((code, i) => [code, { water: 0, square: 1, road: 1, any: 2 }[COMPANIES[code]!.by] + i * 0.3]));
  for (const art of codes.sort((a, b) => order.get(a)! - order.get(b)!)) {
    const { by, people: size } = COMPANIES[art]!;
    if (peopleIn({ folk: [], groups: out }) + size > people) continue;
    const best = spots.flatMap(([c, r]) => {
      const road = around(c, r, 1, /[=:]/), open = around(c, r, 2, /[.:=]/), front = around(c, r - 1, 0, /H/), water = Math.min(around(c, r, 2, /~/), 3), well = Math.min(9, ...wells.map(([x, y]) => Math.hypot(x - c - 0.5, y - r)));
      const apart = Math.min(12, ...out.map((o) => Math.hypot(o.at[0] - c, o.at[1] - r)));
      if (apart < 6 || (by === 'water' && well > 4 && !water) || (by === 'road' && !road) || (by === 'square' && open < 20) || (by === 'any' && !road && !front)) return [];
      return [{ at: [c, r] as [number, number], score: apart * 0.6 + (by === 'water' ? water + (9 - well) : 0) + (by === 'square' ? open * 0.15 + road * 0.5 : 0) + Math.min(road, 3) * 0.6 + front + hash(c, r) * 1.5 }];
    }).sort((a, b) => b.score - a.score)[0];
    if (best) out.push({ art, at: best.at, ...(hash(...best.at, 3) < 0.5 ? { flip: true as const } : {}) });
  }
  return out;
}

/** 路人走在路上：起點彼此離得越遠越好，不經過任務、門口和出口的格子，也不停在房子正前方 */
function folk(zone: Zone, total: number, standing: Street['groups'], blocks: readonly House[]): Street['folk'] {
  const busy = new Set([...keepOf(zone), ...standing.flatMap(({ at: [c, r] }): Cell[] => [[c, r], [c + 1, r]])].map((c) => c.join())), seen = reachable(zone);
  for (const { at: [c, r] } of zone.exits ?? []) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) busy.add(`${c + x},${r + y}`);
  const free = ([c, r]: Cell) => /[=:]/.test(zone.rows[r]?.[c] ?? '') && seen.has(`${c},${r}`) && !busy.has(`${c},${r}`);
  const porch = new Set([...blocks.flatMap(porchOf), ...doorsteps(zone)].map((c) => c.join())), stay = (c: Cell) => free(c) && !porch.has(c.join()), spots = lanes(zone).filter(stay), out: Street['folk'] = [], used = new Set<string>();
  const LOOKS = ['flax', 'apron', 'indigo', 'apron', 'ochre', 'flax', 'indigo'] as const;
  const stroll = ([c, r]: Cell): [number, number][] => {
    const runs = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => { let n = 0; while (n < 7 && free([c + dx * (n + 1), r + dy * (n + 1)]) && !used.has(`${c + dx * (n + 1)},${r + dy * (n + 1)}`)) n++; while (n && !stay([c + dx * n, r + dy * n])) n--; return { // 門前走得過去，只是不在那裡停下來
      n, to: [c + dx * n, r + dy * n] as [number, number], dy }; }).filter((e) => e.n >= 2).sort((a, b) => b.n - a.n || hash(c, r, a.dy) - hash(c, r, b.dy));
    return runs.slice(0, 2).map((e) => e.to);
  };
  while (out.length < total) {
    const best = spots.filter((s) => !used.has(s.join())).map((at) => ({ at, path: stroll(at), gap: Math.min(9, ...out.map((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]))) + hash(...at) * 1.5 })).filter((s) => s.path.length && s.gap > 1.8).sort((a, b) => b.gap - a.gap)[0];
    if (!best) break;
    out.push({ look: LOOKS[out.length % LOOKS.length]!, at: [...best.at] as [number, number], path: best.path });
    used.add(best.at.join());
  }
  return out;
}

export function arrange(built: Zone): Street {
  if (!PLANS[built.id]) return { zone: built.id, houses: [], folk: [], groups: [] };
  // 先把上次蓋在草地上的拆掉，再重新排，才會每次結果相同
  const bare = before(built, streetOf(built.id).lots), twin = PLANS[bare.id]!.twin, blocks = houses(twin ? zones.find((z) => z.id === twin)! : bare);
  const lots = blocks.flatMap((h) => [...cellsOf(h)]).filter(([c, r]) => bare.rows[r]?.[c] === '.').map(([c, r]): [number, number] => [c, r]), zone = settled(bare, lots), standing = groups(zone, blocks);
  return { zone: zone.id, ...(lots.length ? { lots } : {}), houses: blocks, folk: folk(zone, mostFolk(zone) - peopleIn({ folk: [], groups: standing }), standing, blocks), groups: standing };
}
/** 一筆一行，手動微調時才看得清楚 */
const lines = (name: string, list: readonly object[]) => `  "${name}": [${list.length ? `\n${list.map((h) => `    ${JSON.stringify(h)}`).join(',\n')}\n  ` : ''}]`;
export const written = (s: Street): string => `{\n  "zone": ${JSON.stringify(s.zone)},\n${s.lots ? `  "lots": ${JSON.stringify(s.lots)},\n` : ''}${lines('houses', s.houses)},\n${lines('folk', s.folk)},\n${lines('groups', s.groups)}\n}\n`;

if (import.meta.main) {
  const args = process.argv.slice(2), again = args.includes('--again'), names = args.includes('all') ? Object.keys(PLANS) : args.filter((a) => !a.startsWith('--'));
  if (!names.length) { console.log('要排哪幾張？例如 bun scripts/streets.ts millstone everlight，或 all'); process.exit(1); }
  for (const id of names) {
    const zone = zones.find((z) => z.id === id);
    if (!zone) { console.log(`沒有 ${id} 這張地圖`); continue; }
    if (args.includes('--view')) {
      const stands = [...reachable(zone)].map((k) => k.split(',').map(Number) as [number, number]), now = streetOf(id).houses, bare = before(zone, streetOf(id).lots), [was, is] = [inView(bare, [], [...reachable(bare)].map((k) => k.split(',').map(Number) as [number, number])), inView(zone, now, stands)];
      console.log(`${zone.name}｜${homesSeen(zone, now)} 間｜一個畫面 ${was.mean.toFixed(1)} → ${is.mean.toFixed(1)} 間｜一間都看不到 ${Math.round(was.none * 100)}% → ${Math.round(is.none * 100)}%｜傍晚路人 ${peopleIn(streetOf(id))}`);
      continue;
    }
    const street = arrange(zone), built = settled(before(zone, streetOf(id).lots), street.lots), seen = inView(built, street.houses, [...reachable(built)].map((k) => k.split(',').map(Number) as [number, number])), text = written(street), file = resolve(import.meta.dir, `../src/content/maps/streets/${id}.json`), plan = PLANS[id];
    const bad = faults(built, street.houses, keepOf(zone));
    for (const b of bad) console.log(`  ✗ ${b}`);
    const line = `${zone.name}：看得到 ${homesSeen(zone, street.houses)} 間${plan?.goal ? `（目標 ${plan.goal}）` : ''}，一個畫面 ${seen.mean.toFixed(2)} 間${plan?.each ? `（至少 ${plan.each}）` : ''}，${Math.round(seen.none * 100)}% 的地方看不到，背景 ${street.houses.length} 筆，路人最多 ${peopleIn(street)} 人（走動 ${street.folk.length} 人、站著 ${street.groups.length} 組）`;
    if (args.includes('--dry')) { console.log(line); continue; }
    if (existsSync(file) && !again && readFileSync(file, 'utf-8') !== text) { console.log(`${line}\n  檔案和這次排的不一樣，可能手動微調過，沒有動它；要重排請加 --again`); continue; }
    writeFileSync(file, text);
    // 草地上的房子要擋路：把地圖那幾格改成 T，只換 rows，其他一個字都不動
    const map = resolve(import.meta.dir, `../src/content/maps/${id}.json`), old = readFileSync(map, 'utf-8');
    let r = 0;
    const next = old.replace(/"rows":\s*\[[^\]]*\]/, (all) => all.replace(/"([^"]+)"(?=\s*[,\]])/g, () => `"${built.rows[r++]}"`));
    if (next !== old) writeFileSync(map, next);
    console.log(line);
  }
  if (!args.includes('--view')) console.log('排好後執行 bun run content，再跑 bun run t ./tests/streets.smoke.ts');
}
