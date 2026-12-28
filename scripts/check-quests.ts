#!/usr/bin/env bun
/**
 * 任務總檢查：bun run quests。不開畫面，幾秒內把所有任務「一起」跑過。
 * 每個地點都模擬主線走到每一幕，加上支線全部出現、全部完成、只差一條的組合，檢查：
 *   觸發：前置任務存在、不繞圈、旗標有人設、每一段都走得到結尾
 *   課綱：每份任務都標了條目，而且和大綱一致
 *   擺放：門口沒被擋、任務目標走得到、東西沒疊在一起、同一個人沒有同時出現兩次
 *   通道：地區出口、房門和可互動物件的停步點，以及橫直都要大幅繞行的單格障礙
 * 擺放有問題時會建議最近的空位；加 --fix 直接改進任務檔。
 */
import { inspect } from '../assets/map/aisles/check.ts';
import { mendObjects } from '../src/engine/mends.ts';
import { plotObject } from '../src/engine/plots.ts';
import { stoneObject } from '../src/engine/stones.ts';
import mends from '../src/content/mends.json';
import plots from '../src/content/plots.json';
import stones from '../src/content/stones.json';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mendFileSchema, plotFileSchema, stoneFileSchema, questSchema, storyChapterSchema, traceFileSchema, zoneSchema, type Trace, type TraceFile, type Quest, type StoryNode, type Zone, type ZoneObject } from '../src/content/schema.ts';
import { gatesOf, nearest, objectsOf, present, reachable, roomZone, standTiles, tileAt, TILE } from '../src/engine/map.ts';
import { printsAlong } from '../src/engine/trail.ts';
import { codeOf, entries, idOf, outlines, scripts as written } from './quest-progress.ts';
import { dress, stateOf } from '../src/engine/quest.ts';
import { activeTraces, leaveTraces, shareOf, stageOf } from '../src/engine/trace.ts';
import { defaultSave } from '../src/save/types.ts';

export interface Problem { where: string; what: string; quest?: string; object?: string }
interface World { zones: Zone[]; stories: { id: string; nodes: Record<string, StoryNode>; start: string }[]; quests: Quest[]; traces?: TraceFile[] }

const root = new URL('../src/content/', import.meta.url).pathname;
const files = (dir: string) => readdirSync(root + dir).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort().map((f) => `${root}${dir}/${f}`);
const read = (f: string): unknown => JSON.parse(readFileSync(f, 'utf-8'));
export const loadWorld = (): World => ({
  zones: files('maps').map((f) => zoneSchema.parse(read(f))),
  stories: files('story').map((f) => storyChapterSchema.parse(read(f))).map((s) => ({ id: s.chapterId, nodes: s.nodes, start: s.startNode })),
  quests: files('quests').map((f) => questSchema.parse(read(f))),
  traces: files('traces').map((f) => traceFileSchema.parse(read(f))),
});

const nextOf = (n: StoryNode): string[] => [...('next' in n ? [n.next] : []), ...(n.type === 'choice' ? n.options.map((o) => o.next) : []), ...(n.type === 'branch' ? [n.then, n.else] : [])];
const endingsOf = (nodes: Record<string, StoryNode>) => Object.values(nodes).flatMap((n) => (n.type === 'ending' ? [n.endingId] : []));

/** 觸發：不看地圖，只看前置條件與節點 */
export function checkFlow({ zones, stories, quests }: World): Problem[] {
  const out: Problem[] = [], scripts = new Map([...stories.map((s) => [s.id, s.nodes] as const), ...quests.map((q) => [q.questId, q.nodes] as const)]);
  const flags = new Set([...scripts.values()].flatMap((nodes) => Object.values(nodes)).flatMap((n) => (n.type === 'choice' ? n.options.flatMap((o) => o.effects ?? []) : [])).flatMap((e) => (e.kind === 'flag' ? [e.flag] : [])));
  const known = (flag: string): boolean => {
    if (!flag.startsWith('done:')) return flags.has(flag) || /^volume-[3-7]$/.test(flag);
    const [, id, ending] = flag.split(':'), nodes = scripts.get(id!);
    return !!nodes && (!ending || endingsOf(nodes).includes(ending));
  };
  for (const [id, nodes] of scripts) for (const [k, n] of Object.entries(nodes)) if (n.type === 'branch' && !known(n.if.flag)) out.push({ where: id, what: `節點 ${k} 查的條件 ${n.if.flag} 永遠不會成立` });
  for (const q of quests) for (const o of q.adds ?? []) if (o.flag && !known(o.flag)) out.push({ where: q.questId, quest: q.questId, object: o.id, what: `「${o.name}」要等的條件 ${o.flag} 永遠不會成立` });
  for (const q of quests) for (const f of q.needs ?? []) if (!known(f)) out.push({ where: q.questId, quest: q.questId, what: `前置條件 ${f} 永遠不會成立` });
  // 一輪一輪往後推，推不到的就是繞圈
  const done = new Set(stories.map((s) => s.id));
  for (let grew = true; grew;) { grew = false; for (const q of quests) if (!done.has(q.questId) && (q.needs ?? []).every((f) => !f.startsWith('done:') || done.has(f.split(':')[1]!))) { done.add(q.questId); grew = true; } }
  for (const q of quests) if (!done.has(q.questId)) out.push({ where: q.questId, quest: q.questId, what: '前置任務互相等待，永遠不會出現' });
  // 每一段：不論怎麼選，都還走得到這一段的結尾
  const legs = [...quests.map((q) => ({ id: q.questId, nodes: q.nodes, beats: q.beats })), ...zones.map((z) => ({ id: z.story, nodes: scripts.get(z.story) ?? {}, beats: z.beats }))];
  for (const { id, nodes, beats } of legs) for (const [i, b] of beats.entries()) {
    const seen = new Set<string>(), todo = [b.at], back = new Map<string, string[]>(), stops: string[] = [];
    while (todo.length) {
      const k = todo.pop()!;
      if (seen.has(k)) continue;
      seen.add(k);
      const n = nodes[k];
      if (!n) { out.push({ where: id, what: `第 ${i + 1} 段找不到節點 ${k}` }); continue; }
      if (k === b.until || n.type === 'ending') { stops.push(k); continue; }
      for (const to of nextOf(n)) { back.set(to, [...(back.get(to) ?? []), k]); todo.push(to); }
    }
    const safe = new Set<string>();
    while (stops.length) { const k = stops.pop()!; if (safe.has(k)) continue; safe.add(k); stops.push(...(back.get(k) ?? [])); }
    const stuck = [...seen].filter((k) => !safe.has(k));
    if (stuck.length) out.push({ where: id, what: `第 ${i + 1} 段從節點 ${stuck.slice(0, 3).join('、')} 走不到結尾` });
  }
  return out;
}

/** 課綱：每份任務都要有條目，條目要存在，而且和大綱寫的一樣 */
export function checkCurriculum(): Problem[] {
  const known = new Set(entries.map((e) => e.code)), plan = new Map<string, ReturnType<typeof outlines>[number]>([3, 4, 5, 6, 7].flatMap((g) => outlines(g).map((o) => [`${g}${o.title}`, o] as const)));
  // 路邊故事的大綱在 docs/long-roads.md，小站的在 docs/stations.md
  const roads = readFileSync(new URL('../docs/long-roads.md', import.meta.url), 'utf-8');
  const stops = readFileSync(new URL('../docs/stations.md', import.meta.url), 'utf-8');
  return written.filter((s) => idOf(s) !== 'ch-g0-last-line').flatMap((s): Problem[] => {
    const where = idOf(s), mine = s.curriculum ?? [], o = plan.get(`${/\d/.exec(where)![0]}${s.title}`), miss = o?.codes.filter((c) => !mine.includes(c)) ?? [];
    return [
      ...(mine.length ? [] : [{ where, what: '沒有寫課綱條目' }]),
      ...mine.filter((c) => !known.has(codeOf(c))).map((c) => ({ where, what: `課綱條目 ${c} 不在 data/curriculum-map.json` })),
      ...('taleId' in s ? (('station' in s && s.station ? stops.includes(`〈${s.title}〉（${where[1]} 年級） | \`${where}\` |`) : roads.includes(`| \`${where}\` | ${s.title} |`)) ? [] : [{ where, what: `${'station' in s && s.station ? 'docs/stations.md' : 'docs/long-roads.md'} 沒有〈${s.title}〉的大綱` }]) : o ? miss.map((c) => ({ where, what: `大綱排了 ${c}，任務沒有寫` })) : [{ where, what: `docs/quests-g*.md 沒有〈${s.title}〉的大綱` }]),
    ];
  });
}

const cells = (o: ZoneObject): string[] => Array.from({ length: (o.size?.[0] ?? 1) * (o.size?.[1] ?? 1) }, (_, i) => `${o.at[0] + (i % (o.size?.[0] ?? 1))},${o.at[1] + Math.floor(i / (o.size?.[0] ?? 1))}`);
const solid = (o: ZoneObject) => (o.kind === 'clue' || o.kind === 'npc' || o.kind === 'chest') && !o.buried;

const beds = plotFileSchema.parse(plots).places;
const tablets = stoneFileSchema.parse(stones).stones;
const builds = mendFileSchema.parse(mends).mends;
/** 依照遊戲畫面順序，田地、名字石、一起蓋的東西先讓給已在場的任務物件，再擺任務痕跡。一起蓋的等鎮上的事解決了才有，照全部做好的樣子算 */
function extras(zone: Zone, solved: boolean) {
  const bed = beds.find(b => b.zone === zone.id), stone = tablets.find(s => s.zone === zone.id), build = solved || zone.home ? builds.find(m => m.zone === zone.id) : undefined;
  const objects = [...zone.objects];
  for (const add of [bed && plotObject(bed, undefined, 0), stone && stoneObject(stone), ...(build ? mendObjects(build, build.steps.length) : [])]) {
    if (add && !objects.some(o => o.at[0] === add.at[0] && o.at[1] === add.at[1])) objects.push(add);
  }
  return { ...zone, objects };
}

/** 指定結局或旗標的前置條件。幾百件任務、上千種場面都要問，先挑出來 */
interface Picky { flags: string[]; ends: [string, string][] }
const pickyOf = (quests: readonly Quest[]): Picky => {
  const all = quests.flatMap((q) => q.needs ?? []), done = all.filter((f) => f.startsWith('done:')).map((f) => f.split(':'));
  return { flags: [...new Set(all.filter((f) => !f.startsWith('done:')))], ends: done.flatMap(([, id, end]): [string, string][] => (end ? [[id!, end]] : [])) };
};
/** 這個地點在一種進度下的樣子；done 是已完成的任務 */
function sceneOf(zone: Zone, quests: readonly Quest[], done: ReadonlySet<string>, picky: Picky, file?: TraceFile, ends?: ReadonlyMap<string, string[]>, turn = 0): { zone: Zone; active: Quest[]; missing: string[] } {
  const p = defaultSave().progress;
  // 有不同結局的，輪流走每一種，兩邊留下的東西都要擺得好
  for (const id of done) { const list = ends?.get(id); p.story[id] = { beat: 9, at: null, ending: list?.[turn % list.length] ?? 'x', turns: [] }; }
  // 指定結局與旗標的前置條件，一律當成有走過那一邊，才不會漏看
  p.flags.push(...picky.flags);
  for (const [id, ending] of picky.ends) if (done.has(id)) p.story[id]!.ending = ending;
  const here = quests.filter((q) => q.zone === zone.id);
  // 做過某件事才擺上去的東西，也一律擺上去檢查
  p.flags.push(...here.flatMap((q) => q.adds ?? []).flatMap((o) => o.flag ?? []));
  const active = here.filter((q) => ['open', 'taken'].includes(stateOf(q, p))), town = extras(dress(present(zone, done.has(zone.story)), here, p), done.has(zone.story));
  if (!file) return { zone: town, active, missing: [] };
  const wanted = activeTraces(file, p, stageOf(file, shareOf(zone, quests, p))), after = leaveTraces(town, wanted, new Set(active.flatMap((q) => q.beats.map((b) => b.object))));
  const there = new Set(objectsOf(after).flatMap((o) => [o.id, ...(o.left ?? []).map((t) => t.id)]));
  // 疊著的那一件被換掉，換上去的有自己的代號：要看到新的那一件，舊的就算有擺過
  const eave = new Set(wanted.flatMap((t) => (t.on ? t.id : []))), next = new Map(wanted.flatMap((t) => (t.kind === 'swap' && eave.has(t.replaces!) ? [[t.replaces!, t.id] as const] : [])));
  const seen = (t: Trace): boolean => there.has((t.kind === 'swap' || t.kind === 'move') && !eave.has(t.replaces!) ? t.replaces! : next.get(t.id) ?? t.id);
  return { zone: after, active, missing: wanted.filter((t) => !seen(t)).map((t) => t.id) };
}

/** 同一次總檢裡看過的場面：東西擺得一模一樣、要找的也一樣，結果就一樣，不必再走一遍。只差說的話不算不同 */
interface Area { found: Problem[]; way: Set<string>; taken: Map<string, ZoneObject> }
interface Looked { shapes: WeakMap<ZoneObject, string>; areas: Map<string, Area> }
function checkScene(zone: Zone, active: readonly Quest[], owner: (id: string) => string | undefined, { shapes, areas }: Looked): Problem[] {
  const out: Problem[] = [], shapeOf = (o: ZoneObject) => { let s = shapes.get(o); if (!s) shapes.set(o, (s = JSON.stringify({ ...o, talk: undefined }))); return s; };
  const tag = (o: ZoneObject) => { const quest = owner(o.id); return { object: o.id, ...(quest ? { quest } : {}) }; };
  const targets = new Set([...active.flatMap((q) => q.beats.map((b) => b.object)), ...zone.beats.map((b) => b.object)]);
  const area = (map: Zone, name: string, room: string | null): Area => {
    const key = [zone.id, room, map.spawn, ...map.objects.map(shapeOf), '｜', ...map.objects.flatMap((o) => (targets.has(o.id) ? [o.id] : [])), '｜', ...(room ? [] : active.flatMap((q) => (q.beats.some((b) => b.trail) ? [q.questId] : [])))].join('\n');
    let seen = areas.get(key);
    if (!seen) areas.set(key, (seen = look(map, name, room)));
    out.push(...seen.found);
    return seen;
  };
  const look = (map: Zone, name: string, room: string | null): Area => {
    const out: Problem[] = [], way = reachable(map), taken = new Map<string, ZoneObject>();
    for (const o of map.objects) {
      if (solid(o)) for (const c of cells(o)) { const other = taken.get(c); if (other) out.push({ where: name, what: `「${o.name}」和「${other.name}」疊在 [${c}]`, ...tag(owner(o.id) ? o : other) }); taken.set(c, o); }
      if (o.buried ? !way.has(o.at.join(',')) : !standTiles(o).some((c) => way.has(c.join(',')))) out.push({ where: name, what: `走不到「${o.name}」旁邊${targets.has(o.id) ? '（任務目標）' : ''}`, ...tag(o) });
    }
    // 任務目標旁邊至少有一格，站上去按鈕給的就是它
    const gates = gatesOf(zone, room);
    for (const issue of inspect(map, gates, way)) {
      const quest = owner(issue.object);
      out.push({ where: name, what: issue.what, object: issue.object, ...(quest ? { quest } : {}) });
    }
    // 建築和對手沿用原本的格心檢查，其他靜態互動物件已逐件檢查。
    for (const o of map.objects) if (targets.has(o.id) && !o.buried && (o.kind === 'building' || o.kind === 'foe')) {
      const spots = standTiles(o).filter((c) => way.has(c.join(',')));
      if (spots.length && !spots.some(([c, r]) => nearest(map.objects, gates, (c + 0.5) * TILE, (r + 0.5) * TILE, new Set([o.id])) === o)) out.push({ where: name, what: `站在「${o.name}」旁邊，按鈕卻不是它（任務目標）`, ...tag(o) });
    }
    // 轉折點與中間的每一個腳印都要踩得到
    if (!room) for (const q of active) for (const b of q.beats) if (b.trail) {
      const steps = [b.trail, ...(b.trail.others ?? [])].flatMap(({ way }) => [
        ...way, ...printsAlong(way).map((p) => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)] as const),
      ]).map((c) => c.join(','));
      for (const c of new Set(steps)) if (!way.has(c)) out.push({ where: name, what: `〈${q.title}〉的線索經過 [${c}]，那裡被擋住了`, quest: q.questId });
    }
    const people = map.objects.filter((o) => o.kind === 'npc');
    for (const [i, o] of people.entries()) if (people.findIndex((e) => e.name === o.name) !== i) out.push({ where: name, what: `「${o.name}」同時出現兩次`, ...tag(o) });
    return { found: out, way, taken };
  };
  const { way, taken } = area(zone, zone.name, null);
  for (const o of zone.objects) if (o.door) {
    const step = `${o.door.at[0]},${o.door.at[1] + 1}`, block = taken.get(step);
    if (block) out.push({ where: zone.name, what: `「${block.name}」擋住「${o.door.label ?? o.name}」的門口`, ...tag(block) });
    else if (!way.has(step)) out.push({ where: zone.name, what: `走不到「${o.door.label ?? o.name}」的門口`, object: o.id });
  }
  for (const r of zone.rooms ?? []) {
    const { way: inside } = area(roomZone(zone, r.id), `${zone.name}・${r.name}`, r.id);
    if (!inside.has(r.door.join(','))) out.push({ where: `${zone.name}・${r.name}`, what: '走不出房門' });
  }
  return out;
}

/** 主線每一幕 × 支線的各種組合 */
function* timelines(zone: Zone, quests: readonly Quest[]): Generator<Set<string>> {
  const here = quests.filter((q) => q.zone === zone.id), acts = [zone.story, ...here.filter((q) => q.thread === 'main').sort((a, b) => a.act! - b.act!).map((q) => q.questId)];
  const sides = here.filter((q) => q.thread !== 'main').map((q) => q.questId), others = [...new Set(quests.flatMap((q) => (q.needs ?? []).filter((f) => f.startsWith('done:')).map((f) => f.split(':')[1]!)))].filter((id) => !acts.includes(id) && !sides.includes(id));
  for (let k = 0; k <= acts.length; k++) {
    const base = [...acts.slice(0, k), ...others];
    if (k === 0) { yield new Set(others); continue; }
    yield new Set(base);
    yield new Set([...base, ...sides]);
    for (const s of sides) { yield new Set([...base, s]); yield new Set([...base, ...sides.filter((x) => x !== s)]); }
  }
}

/** only 是一個地區，或「這個地區要不要查」；後者的場面照全書編號，查到的和全部查一遍時一模一樣 */
export function checkPlaces({ zones, quests, stories, traces }: World, only?: string | ((zone: string) => boolean)): { problems: Problem[]; scenes: number } {
  const found = new Map<string, Problem>(), owners = new Map(quests.flatMap((q) => (q.adds ?? []).map((a) => [a.id, q.questId] as const)));
  const ends = new Map([...stories.map((s) => [s.id, endingsOf(s.nodes)] as const), ...quests.map((q) => [q.questId, endingsOf(q.nodes)] as const)]);
  const picky = pickyOf(quests), looked: Looked = { shapes: new WeakMap(), areas: new Map() };
  const mine = (id: string): boolean => (typeof only === 'function' ? only(id) : !only || id === only);
  let scenes = 0, turn = 0;
  for (const zone of zones) if (!mine(zone.id)) { if (typeof only === 'function') turn += [...timelines(zone, quests)].length; } else for (const done of timelines(zone, quests)) {
    const file = traces?.find((t) => t.zone === zone.id), s = sceneOf(zone, quests, done, picky, file, ends, turn); scenes++; turn++;
    for (const p of checkScene(s.zone, s.active, (id) => owners.get(id), looked)) found.set(`${p.where} ${p.what}`, p);
  }
  // 全部做完的時候，每一件痕跡都要真的擺得出來
  for (const file of traces ?? []) if (mine(file.zone)) {
    const zone = zones.find((z) => z.id === file.zone), all = new Set([...stories.map((s) => s.id), ...quests.map((q) => q.questId)]);
    if (!zone) { found.set(file.zone, { where: file.zone, what: '痕跡檔寫了不存在的地方' }); continue; }
    for (const t of file.traces) if (t.from.startsWith('done:')) { const list = ends.get(t.from.slice(5)); if (!list || (t.ending && !list.includes(t.ending))) found.set(t.id, { where: zone.name, what: `痕跡 ${t.id} 的來源 ${t.from}${t.ending ? `（${t.ending}）` : ''} 不存在` }); }
    for (const q of [zone.story, ...quests.filter((e) => e.zone === zone.id).map((e) => e.questId)]) if (!file.traces.some((t) => t.from === `done:${q}`)) found.set(q, { where: zone.name, what: `${q} 做完以後，沒有留下任何看得見的東西` });
    for (const turn of [0, 1, 2]) { const s = sceneOf(zone, quests, all, picky, file, ends, turn); for (const id of s.missing) found.set(id, { where: zone.name, what: `痕跡 ${id} 擺不出來：位置被佔、在門口，或 on／replaces 的物件不在` }); }
  }
  return { problems: [...found.values()], scenes };
}

/** 從原來的位置往外找，第一個讓這件東西再也沒有問題、也不惹出新問題的位置 */
/** 走不到的時候，是誰擋在路上：拿走它問題就消失的那件任務物件 */
function blocker(world: World, zone: string, p: Problem): { quest: string; object: string } | null {
  const key = (e: Problem) => `${e.where} ${e.what}`;
  for (const q of world.quests.filter((e) => e.zone === zone)) for (const a of q.adds ?? []) {
    if (a.room || !solid(a) || a.id === p.object) continue;
    const all = q.adds!;
    q.adds = all.filter((e) => e !== a);
    const gone = !checkPlaces(world, zone).problems.some((e) => key(e) === key(p));
    q.adds = all;
    if (gone) return { quest: q.questId, object: a.id };
  }
  return null;
}

export function suggest(world: World, quest: string, object: string): [number, number] | null {
  const q = world.quests.find((e) => e.questId === quest)!, add = q.adds!.find((a) => a.id === object)!, home = add.at, zone = world.zones.find((z) => z.id === q.zone)!;
  const rows = add.room ? zone.rooms!.find((r) => r.id === add.room)!.rows : zone.rows, was = new Set(checkPlaces(world, zone.id).problems.map((p) => `${p.where} ${p.what}`));
  const spots = rows.flatMap((row, r) => [...row].map((_, c): [number, number] => [c, r])).filter(([c, r]) => tileAt({ ...zone, rows }, c, r) === tileAt({ ...zone, rows }, ...home)).sort((a, b) => Math.hypot(a[0] - home[0], a[1] - home[1]) - Math.hypot(b[0] - home[0], b[1] - home[1]));
  for (const at of spots.slice(1, 40)) {
    add.at = at;
    const now = checkPlaces(world, zone.id).problems;
    if (now.length < was.size && now.every((p) => was.has(`${p.where} ${p.what}`)) && !now.some((p) => p.object === object)) { add.at = home; return at; }
  }
  add.at = home;
  return null;
}

if (import.meta.main) {
  const world = loadWorld(), t0 = performance.now(), flow = [...checkFlow(world), ...checkCurriculum()], { problems, scenes } = checkPlaces(world);
  console.log(`${world.stories.length + world.quests.length} 份劇本、${scenes} 種場面，${Math.round(performance.now() - t0)} 毫秒`);
  for (const p of flow) console.log(`✗ ${p.where}：${p.what}`);
  const shown = new Set<string>();
  // 每解決一件就重算：搬走一個擋路的，常常一次解決好幾件
  for (let left = problems, i = 0; left.length && i < 40; i++) {
    const p = left.find((e) => !shown.has(`${e.where} ${e.what}`));
    if (!p) break;
    shown.add(`${p.where} ${p.what}`);
    console.log(`✗ ${p.where}：${p.what}${p.quest ? `（${p.quest}）` : ''}`);
    const zone = world.zones.find((z) => p.where === z.name || p.where.startsWith(`${z.name}・`))!.id;
    const move = p.what.includes('兩次') ? null : (p.what.startsWith('走不') ? blocker(world, zone, p) : null) ?? (p.quest && p.object ? { quest: p.quest, object: p.object } : null);
    // 試位置很花時間（每件最多 40 格），前三件有建議就夠用，不讓檢查跑不完
    const at = move && i < 3 ? suggest(world, move.quest, move.object) : null;
    if (!move || !at) { console.log('    → 請人工調整'); continue; }
    console.log(`    → 把 ${move.quest} 的 ${move.object} 移到 [${at}]`);
    world.quests.find((q) => q.questId === move.quest)!.adds!.find((a) => a.id === move.object)!.at = at;
    left = checkPlaces(world, zone).problems.concat(left.filter((e) => !e.where.startsWith(p.where.split('・')[0]!)));
    if (!process.argv.includes('--fix')) continue;
    const file = files('quests').find((f) => f.endsWith(`/${move.quest}.json`))!, text = readFileSync(file, 'utf-8');
    const from = text.indexOf('"at"', text.indexOf(`"id": "${move.object}"`)), end = text.indexOf(']', from) + 1;
    writeFileSync(file, `${text.slice(0, from)}"at": [${at.join(', ')}]${text.slice(end)}`);
  }
  if (flow.length + problems.length === 0) console.log('全部通過');
  else if (!process.argv.includes('--fix')) process.exitCode = 1;
}
