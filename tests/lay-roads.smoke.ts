/** 照規劃的座標鋪路（scripts/lay-roads.ts）：拿現在的路當假的規劃，鋪出來要走得通、舊橋代號不變，寫進去的檔要能一字不差放回去 */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { future, former, lay, undo, write, type Survey } from '../scripts/lay-roads.ts';
import { check, measureRide, stroll } from '../scripts/lay-roads-check.ts';
import { sites } from '../src/content/crossings.ts';
import { siteList, spans, walking } from '../src/engine/bridges.ts';
import { wayfoot } from '../src/engine/foot.ts';
import { laidIn } from '../src/engine/laid.ts';
import { shutAfter } from '../src/engine/openings.ts';
import { resettle } from '../src/engine/resettle.ts';
import { length, paceOf, SCALE, type Pt } from '../src/engine/realm.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { realm } from '../src/ui/realm.ts';

type P = [number, number];
const was = former(), copy = (l: readonly Pt[]): P[] => l.map((p) => [p[0], p[1]]), line = (id: string) => copy(was.roads.lines[was.roadIds.indexOf(id)]!);
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 五條大道、海岸路、往灰渡的路照舊；茶棚橫路要等故事；百塘田間路封起來；燭市舊道拿掉 */
function plan(): Survey {
  const nodes: Survey['nodes'] = { 長明城: copy([was.roads.lines[0]![0]!])[0]! }, roads: Survey['roads'] = [];
  const add = (id: string, pts: P[], from: string, to: string, more: Partial<Survey['roads'][number]> = {}) => {
    nodes[from] ??= pts[0]!; nodes[to] ??= pts.at(-1)!;
    roads.push({ id, road: id, name: id, level: '大道', kind: '路', look: '實線', from, to, pts, km: length(pts) / 4, openKey: 'START', openStory: null, ...more });
  };
  was.ways.forEach((_, i) => add(`way-${i}`, copy(was.roads.lines[i]!), '長明城', `塔${i}`));
  add('coast', line('shore'), '岸頭', '岸尾'); add('mist', line('mist-road'), '霧頭', '霧尾');
  add('late', line('tea'), '茶頭', '茶尾', { level: '小徑', openKey: 'g3', openStory: { id: 'm3-five-roads', when: 'during' } });
  add('shut', line('pond'), '塘頭', '塘尾', { openKey: 'NEVER', look: '封住' });
  const wax = line('wax'), places = (list: readonly { at: Pt }[]) => list.map((s) => copy([s.at])[0]!);
  return {
    version: '測試', roads, nodes, avenues: was.ways.map((_, i) => ({ name: `第 ${i} 條`, segments: [`way-${i}`] })),
    barriers: [{ name: '封路牌', at: line('pond')[40]!, road: 'shut' }, { name: '等故事的繩子', at: line('tea')[40]!, road: 'late' }], signs: [],
    existingRoads: [...was.ways.map((_, i) => ({ line: i, name: '', plan: '', newRoads: [`way-${i}`] })), { line: was.shore, name: '', plan: '', newRoads: ['coast'] }, { line: was.roadIds.indexOf('mist-road'), name: '', plan: '', newRoads: ['mist'] }],
    oldSaves: { stretches: [{ line: was.roadIds.indexOf('wax'), fromAt: wax[0]!, toAt: wax.at(-1)!, sendAt: wax[0]!, sendTo: '燭匠街' }] },
    moveSights: [], moveTraces: [], journeys: [], culverts: [],
    bridges: sites.map(([x, y, g]) => ({ id: g.id, at: [x, y] as P, road: roads.filter((q) => q.openKey !== 'NEVER').map((q) => ({ id: q.id, d: Math.min(...q.pts.map((p) => far(p, [x, y]))) })).reduce((a, b) => (b.d < a.d ? b : a)).id, type: '木橋', rank: '橋', river: '', status: '沿用舊代號', name: g.name })),
    forks: was.spots.map((s, i) => ({ id: `s${i}`, title: `${i}`, region: was.k.regions[s.region]!.name, fork: s.fork, mouth: copy([s.mouth])[0]!, at: copy([s.at])[0]!, doubt: '', sure: true })),
    stations: places(was.stations as unknown as { at: Pt }[]).map((at, i) => ({ id: was.stations[i]!.id, name: '', at, doubt: '', sure: true })),
  };
}
const l = lay(plan(), was), r = future(l.laid).retreat(4);

test('還沒鋪的時候，遊戲照原本的底圖算路', () => {
  expect(laidIn({})).toBeUndefined();
  if (!realm().whole.laid) expect(realm().whole.roads.lines).toEqual(was.roads.lines);
});

test('五境大道的序號、海岸路、往灰渡的路、五十個路口和舊橋代號都接得上', () => {
  expect(r.roadIds.slice(0, 5)).toEqual(was.roadIds.slice(0, 5));
  expect(r.roadIds[r.shore]).toBe('coast'); expect(r.roadIds).toContain('mist-road');
  r.ways.forEach((w, i) => { expect(r.roads.lines[i]!.includes(w.pts[0]!)).toBe(true); expect(far(w.pts[0]!, was.ways[i]!.pts[0]!)).toBeLessThan(0.1); expect(far(w.pts.at(-1)!, was.ways[i]!.pts.at(-1)!)).toBeLessThan(0.1); });
  expect(r.spots).toHaveLength(was.spots.length); r.spots.forEach((s, i) => { expect([s.region, s.fork]).toEqual([was.spots[i]!.region, was.spots[i]!.fork]); expect(paceOf(r.ground(...s.mouth))).toBeGreaterThan(0); });
  // 假規劃裡沒有兩條支道和運糧道，那四座橋沒地方架，要列出來；其他的代號和橋名詩照舊
  const lost = sites.filter((s) => !spans(r).some((b) => b.gate === s[2])).map((s) => s[2].id);
  expect(lost).toEqual(['study', 'rice-husk', 'south-inn', 'ridge-ford']);
  for (const id of lost) expect(l.see.join()).toContain(`（${id}）`);
});

test('等故事的路、封住的路和繩子：沒開看不見也走不過去，開了繩子就收掉', () => {
  expect(l.openings).toEqual({ late: { story: 'm3-five-roads', when: 'during', volume: 3 } });
  expect(r.old.map((o) => o.id)).toEqual(['shut']); expect(r.roadIds).not.toContain('shut');
  const shut = r.without(new Set(['late'])), waiting = shut.barriers.find((b) => b.until === 'late')!;
  expect(shut.roadIds.length).toBe(r.roadIds.length); expect(shut.barriers).toHaveLength(2); expect(r.barriers).toHaveLength(1);
  expect(shut.ground(...waiting.at)).toBe('^'); expect(r.ground(...waiting.at)).toBe('=');
  expect(r.without(new Set(['shut'])).old).toEqual([]);
});

test('用大地圖真正的走法，從長明城走得到第一座塔；沒有名字的新橋直接走過去', () => {
  const [a, b] = [r.ways[0]!.pts[0]!, r.ways[0]!.pts.at(-1)!], way = r.route(a, b);
  expect(way.length).toBeGreaterThan(0); expect(stroll(r, new TownPaths(r), a, way)).toBeNull();
  const bridge = siteList(r).find(([, , g]) => g.id === 'paper')!, bare = future({ ...l.laid, bridges: l.laid.bridges.map((q) => (q.id === 'paper' ? { ...q, id: 'new-one' } : q)) }).retreat(4);
  const cross = (w: typeof r, id: string) => { const s = spans(w).find((q) => q.gate.id === id)!; return walking(w, { x: s.x - s.c * (s.span / 2 + 30), y: s.y - s.s * (s.span / 2 + 30) }, { x: s.x - s.c * s.span * 0.4, y: s.y - s.s * s.span * 0.4 }, () => false); };
  expect(bridge[2].verse).not.toBe(''); expect(cross(r, 'paper')).toBe(false); expect(cross(bare, 'new-one')).toBe(true);
});

test('路被白霧蓋住一截：帶路不走進霧裡，改從旁邊的原野繞到另一頭；霧退了就照路走', () => {
  // 往灰渡的路再往東南接一段，穿過霧到另一邊的岸上
  const s = plan(), mist = s.roads.find((q) => q.id === 'mist')!, tower = was.ways[3]!.pts.at(-1)!;
  mist.pts.push([tower[0], tower[1] - 40]); s.nodes['霧尾'] = mist.pts.at(-1)!;
  s.avenues[3]!.segments = ['way-3a']; const road = s.roads.find((q) => q.id === 'way-3')!, cut = road.pts.findIndex((p) => far(p, mist.pts[0]!) < 3) + 4;
  Object.assign(road, { id: 'way-3a', road: 'way-3a', to: '斷頭', pts: road.pts.slice(0, cut) }); s.nodes['斷頭'] = road.pts.at(-1)!;
  s.existingRoads.find((q) => q.line === 3)!.newRoads = ['way-3a'];
  const w = future(lay(s, was).laid).retreat(0), a = w.k.center.at as unknown as Pt, b = mist.pts.at(-1)!;
  expect(w.ground(...b)).not.toBe('?'); expect(w.route(a, b)).toEqual([]);
  const way = wayfoot(w, a, b); expect(way.whole).toBe(true); expect(way.path.some((p) => w.ground(...p) === '?')).toBe(false); expect(stroll(w, new TownPaths(w), a, way.path)).toBeNull();
  w.retreat(4); expect(w.route(a, b).length).toBeGreaterThan(0);
});

test('拿掉的路整截送走，留著的照比例換，每條舊路都有交代', () => {
  const gone = l.moves[0]!.stretches.filter((s) => s.to);
  expect(gone).toHaveLength(1); expect(far(gone[0]!.to!, line('wax')[0]!)).toBeLessThan(0.1);
  for (const s of l.moves[0]!.stretches) { expect(!s.to).toBe(!!s.now); expect(s.was.length).toBeGreaterThan(1); }
  // 規劃沒提到的舊路要列出來給人看，不能默默漏掉
  expect(l.see.filter((t) => t.startsWith('舊存檔')).join()).toContain('lane-0');
  expect(lay(plan(), was).moves).toEqual(l.moves);
});

test('鋪上去再還原，每個檔一字不差；上一次還沒還原不能再鋪', () => {
  const root = mkdtempSync(join(tmpdir(), 'lay-')), keep = join(root, 'keep'), files = ['laid', 'openings', 'moves', 'crags'].map((n) => `src/content/maps/kingdom-${n}.json`);
  try {
    const before = files.map((f, i) => { const text = i === 2 ? '[]\n' : `{ "n":${i}}\n`; mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), text); return text; }), read = () => files.map((f) => readFileSync(join(root, f), 'utf8'));
    write(l, root, keep); expect(laidIn(JSON.parse(read()[0]!) as object)?.roads.length).toBe(l.laid.roads.length);
    expect((JSON.parse(read()[2]!) as { net: string }[]).map((m) => m.net)).toEqual([l.moves[0]!.net]);
    expect(() => write(l, root, keep)).toThrow('--undo');
    expect(undo(root, keep)).toEqual(files); expect(read()).toEqual(before); expect(undo(root, keep)).toEqual([]);
    // 備份被清掉時，不可以說「沒有鋪過」
    write(l, root, keep); rmSync(keep, { recursive: true }); expect(() => undo(root, keep)).toThrow('git checkout');
    // 規劃沒寫完整，一個檔都不碰
    const laid = read(), half = plan(); half.roads.find((q) => q.id === 'late')!.openStory = null;
    expect(() => write(lay(half, was), root, keep)).toThrow('沒寫哪一段故事'); expect(read()).toEqual(laid);
  } finally { rmSync(root, { recursive: true }); }
});

test('已經鋪過又再鋪：上一版的存檔從上一版的路換；路沒動的不搬，同一份再鋪一次也不搬', () => {
  const prior = { realm: r, net: l.moves[0]!.net }, less = plan(); less.roads = less.roads.filter((q) => q.id !== 'late'); less.barriers = less.barriers.filter((b) => b.road !== 'late');
  expect(lay(plan(), was, prior).moves).toEqual(l.moves);
  const next = lay(less, was, prior), now = future(next.laid).retreat(4), list = next.moves.slice().reverse(), tea = line('tea');
  expect(next.moves.map((m) => m.from)).toEqual(['', prior.net]);
  // 茶棚橫路拿掉了：各送到最近的那一頭。大道上的人不動
  for (const f of [0.3, 0.7]) expect(far(resettle(list, now, { at: tea[Math.round((tea.length - 1) * f)]!, net: prior.net })!.at, f < 0.5 ? tea[0]! : tea.at(-1)!)).toBeLessThan(4);
  for (const id of ['silver-ridge', 'coast']) { const road = r.roads.lines[r.roadIds.indexOf(id)]!; for (let i = 60; i < road.length; i += 120) expect(far(resettle(list, now, { at: road[i]!, net: prior.net })!.at, road[i]!)).toBeLessThan(3); }
});

test('年級對不上的都說得出來：晚開的路旁不放低年級的故事，--check 有不對就不過', () => {
  const s = plan(), tea = line('tea'), mid = tea[tea.length >> 1]!, own = was.stations.findIndex((q) => !q.isle && q.grade === 3), late = s.roads.find((q) => q.id === 'late')!;
  Object.assign(late, { openKey: 'g6', openStory: { id: 'm6-four-villages', when: 'during' } }); s.stations[own]!.at = mid; Object.assign(s.forks[0]!, { mouth: mid, grade: 3 });
  const v = lay(s, was), third = future(v.laid).without(shutAfter(v.openings, 3)).retreat(0);
  expect(v.openings['late']!.volume).toBe(6); expect(v.stop).toEqual([]);
  expect(third.stations.some((q) => q.id === was.stations[own]!.id)).toBe(true); expect(third.spots.some((q) => q.region === 0 && q.fork === 0)).toBe(true);
  // 等的故事和年級對不起來、找不到故事，都不能鋪
  for (const [openKey, id] of [['g4', 'm6-four-villages'], ['g6', 'm6-no-such-story'], ['g8', 'm6-four-villages']] as const) { const bad = plan(); Object.assign(bad.roads.find((q) => q.id === 'late')!, { openKey, openStory: { id, when: 'during' } }); expect(lay(bad, was).stop).toHaveLength(1); }
  // 遊戲現在的路和這份假規劃不同：茶棚橫路早開了；規劃只有一公里的旅程要繞遠路，主人同意過才放行
  const trip = { from: '長明城', to: '塔0', grade: '國一' }, q = plan(); q.journeys = [{ ...trip, km: 1, needKm: null, segments: [] }];
  const bad = check(q).bad.join(); expect(bad).toContain('late'); expect(bad).toContain('長明城到塔0');
  expect(check({ ...q, journeyOk: [{ ...trip, why: '測試' }] }).bad.join()).not.toContain('長明城到塔0');
});

test('跟車的里程從雪路岔口接續，不能拿一般道路繞遠的公里數替代', () => {
  const s=plan(), road=s.roads[0]!;
  const end=road.pts.at(-1)!, finish:[number,number]=[end[0]+4,end[1]];
  s.nodes['雪地終點']=finish;
  const km=length(road.pts)/4+1;
  const j={from:road.from,to:'雪地終點',grade:'國一',km,needKm:null,segments:[road.id,'雪地（不畫線）']};
  s.rides=[{name:'測試柴車',from:j.from,to:j.to,days:2,km,leavesRoadAt:end,offRoadKm:1,ptsOffRoad:[end,finish]}];
  expect(measureRide(s,j,7)?.km).toBeCloseTo(km);
  expect(measureRide(s,{...j,to:road.to},7)).toBeUndefined();
  s.rides[0]!.ptsOffRoad[0]=finish;
  expect(()=>measureRide(s,j,7)).toThrow('雪道頭尾');
});
