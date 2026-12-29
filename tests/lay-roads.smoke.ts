/** 照規劃的座標鋪路（scripts/lay-roads.ts）：拿現在的路當假的規劃，鋪出來要走得通、舊橋代號不變，寫進去的檔要能一字不差放回去 */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { future, former, lay, undo, write, type Survey } from '../scripts/lay-roads.ts';
import { stroll } from '../scripts/lay-roads-check.ts';
import { sites } from '../src/content/crossings.ts';
import { siteList, spans, walking } from '../src/engine/bridges.ts';
import { laidIn } from '../src/engine/laid.ts';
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

test('拿掉的路整截送走，留著的照比例換，每條舊路都有交代', () => {
  const gone = l.moves.stretches.filter((s) => s.to);
  expect(gone).toHaveLength(1); expect(far(gone[0]!.to!, line('wax')[0]!)).toBeLessThan(0.1);
  for (const s of l.moves.stretches) { expect(!s.to).toBe(!!s.now); expect(s.was.length).toBeGreaterThan(1); }
  // 規劃沒提到的舊路要列出來給人看，不能默默漏掉
  expect(l.see.filter((t) => t.startsWith('舊存檔')).join()).toContain('lane-0');
  expect(lay(plan(), was).moves.net).toBe(l.moves.net);
});

test('鋪上去再還原，每個檔一字不差；上一次還沒還原不能再鋪', () => {
  const root = mkdtempSync(join(tmpdir(), 'lay-')), keep = join(root, 'keep'), files = ['laid', 'openings', 'moves', 'crags'].map((n) => `src/content/maps/kingdom-${n}.json`);
  try {
    const before = files.map((f, i) => { const text = i === 2 ? '[]\n' : `{ "n":${i}}\n`; mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), text); return text; }), read = () => files.map((f) => readFileSync(join(root, f), 'utf8'));
    write(l, root, keep); expect(laidIn(JSON.parse(read()[0]!) as object)?.roads.length).toBe(l.laid.roads.length);
    expect((JSON.parse(read()[2]!) as { net: string }[]).map((m) => m.net)).toEqual([l.moves.net]);
    expect(() => write(l, root, keep)).toThrow('--undo');
    expect(undo(root, keep)).toEqual(files); expect(read()).toEqual(before); expect(undo(root, keep)).toEqual([]);
  } finally { rmSync(root, { recursive: true }); }
});
