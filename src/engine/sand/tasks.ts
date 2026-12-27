/** 幾盤起始的沙，和自己選的小挑戰。過關只看盤子裡真的發生了什麼（docs/sand.md） */
import { drain, lakes } from './drain.ts';
import { at, DT, H, N, step, TOP, total, tray, W, wash, type Shape, type Spring, type Tray } from './tray.ts';

export type Prop = { kind: 'wheel' | 'hut'; x: number; y: number };
export type Id = 'free' | 'wheel' | 'lake' | 'huts' | 'ridge' | 'slow';
export interface Task {
  id: Id; name: string; /** 要做到什麼 */ goal: string; /** 做到以後才說的一兩句 */ after: string;
  shape: Shape; springs: readonly Spring[]; props: readonly Prop[];
  /** 按一次下雨：下幾秒、整盤每秒幾公分、泉水另外多出幾倍 */ shower: { name: string; secs: number; rain: number; surge: number };
}

const bump = (x: number, y: number, a: number, b: number, r: number, h: number): number => h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r));
/** 小小的起伏，每次都一樣 */
const rough = (x: number, y: number): number => .16 * Math.sin(x * .9 + y * .35) + .13 * Math.sin(x * .37 - y * .8 + 2) + .1 * Math.sin(x * 1.4 + y * 1.1);
const spring = (x: number, y: number, rate: number): Spring[] => [-1, 0, 1].map((d) => [at(x + d, y), rate / 3] as const);
const RAIN = { name: '下雨', secs: 8, rain: .05, surge: 0 };

/** 山谷的中線 */
const winding = (y: number): number => 24 + 7 * Math.sin(y / 11);
const valley: Shape = (x, y) => 9.2 - y * .085 + Math.min(4.2, Math.abs(x - winding(y)) * .23) + rough(x, y);

export const TASKS: readonly Task[] = [
  {
    id: 'free', name: '自己玩', goal: '用手指推高、挖低，看水改走哪裡。', after: '', props: [], springs: spring(20, 3, 45), shower: RAIN,
    // 上面兩座山，中間一個會積水的凹地，滿了才翻過去
    shape: (x, y) => 9.6 - y * .09 + Math.min(3.4, Math.abs(x - winding(y)) * .2) + bump(x, y, 8, 20, 8, 2.4) + bump(x, y, 40, 34, 9, 3) - bump(x, y, 26, 36, 10, 3.6) + bump(x, y, 12, 56, 7, 2.2) + rough(x, y),
  },
  {
    id: 'wheel', name: '讓水車轉起來', goal: '把溪水引到水車那裡，每秒 20 毫升以上。', after: '水只往低處走。你挖的溝比旁邊低，它就變成了新的溪。',
    props: [{ kind: 'wheel', x: 36, y: 50 }], springs: spring(12, 3, 50), shower: RAIN,
    shape: (x, y) => 9 - y * .085 + Math.min(1.6, Math.abs(x - 12 - 2 * Math.sin(y / 9)) * .3) - Math.max(0, x - 26) * .05 + rough(x, y) * .6,
  },
  {
    id: 'lake', name: '做一座湖', goal: '圍出一座湖，讓裡面裝到 500 毫升。', after: '水要先裝滿最低的缺口，才會流出去。湖有多大，看的是缺口有多高。',
    props: [], springs: spring(24, 3, 60), shower: RAIN, shape: valley,
  },
  {
    id: 'huts', name: '三間小屋不進水', goal: '按「漲大水」，讓三間小屋從頭到尾都不進水。', after: '只擋一段，水會從旁邊繞過去。兩頭都接到高的地方才擋得住；把河挖深，水也比較不會漫出來。',
    props: [{ kind: 'hut', x: 35, y: 34 }, { kind: 'hut', x: 39, y: 42 }, { kind: 'hut', x: 35, y: 50 }], springs: spring(20, 3, 30), shower: { name: '漲大水', secs: 14, rain: 0, surge: 7 },
    shape: (x, y) => 5 - y * .035 + Math.min(1.1, Math.abs(x - 20 - 4 * Math.sin(y / 11)) * .22) + rough(x, y) * .35,
  },
  {
    id: 'ridge', name: '雨往哪一邊', goal: '下一場雨，讓左邊流出來的水是右邊的兩倍。', after: '雨落在山稜的哪一邊，就往哪一邊流。你把山稜挪了位置，分到的雨就跟著變。',
    props: [], springs: [], shower: RAIN,
    shape: (x, y) => 6 - y * .06 + Math.min(1.5, Math.min(Math.abs(x - 12), Math.abs(x - 35)) * .16) + rough(x, y) * .3,
  },
  {
    id: 'slow', name: '把大水變小', goal: '下一場雨，讓盤尾最大的一股水不超過每秒 120 毫升，但是雨水至少要流出去一半。', after: '水沒有變少，只是慢慢流出去。先讓它停在凹地裡，下游就不會一下子漲起來。',
    props: [], springs: [], shower: RAIN, shape: valley,
  },
];
export const taskOf = (id: Id): Task => TASKS.find((t) => t.id === id)!;

/** 把真的地形搬上沙盤：給一個查海拔的函式和一塊範圍，取樣成同樣大小的一盤，高低等比縮到 1 公分到 span 公分。王國的地形定稿以後接這裡 */
export function fromLand(meters: (x: number, y: number) => number, [left, top, width, height]: readonly [number, number, number, number], span = 11): { shape: Shape; /** 盤子裡高 1 公分是真的幾公尺 */ metersPerCm: number } {
  const all = Array.from({ length: N }, (_, p) => meters(left + ((p % W) + .5) / W * width, top + (((p / W) | 0) + .5) / H * height));
  const low = Math.min(...all), metersPerCm = Math.max(1e-6, (Math.max(...all) - low) / (Math.min(span, TOP) - 1));
  return { shape: (x, y) => 1 + (all[at(x, y)]! - low) / metersPerCm, metersPerCm };
}

export interface Run {
  task: Task; t: Tray; /** 走了幾步 */ steps: number; /** 這一場還要下幾步 */ left: number; /** 下過幾場 */ showers: number;
  /** 沙會被水帶走 */ wash: boolean;
  /** 盤尾每秒流出幾毫升（取約四分之一秒的平均） */ flow: number; /** 這一場最大的一股 */ peak: number;
  /** 水車那裡每秒幾毫升 */ wheel: number; /** 湖裡有幾毫升 */ lake: number; /** 每間小屋門口的水深 */ wet: number[]; /** 這一場裡進過水的小屋 */ hit: boolean[];
  /** 這一場從左半邊、右半邊流出幾毫升 */ sides: [number, number]; /** 下雨那一刻的底數 */ from: [number, number]; held: number;
  done: boolean;
}
const half = (t: Tray): [number, number] => { let a = 0, b = 0; for (let x = 0; x < W; x++) if (x < W / 2) a += t.out[x]!; else b += t.out[x]!; return [a, b]; };

export function begin(task: Task, z?: ArrayLike<number>): Run {
  const huts = task.props.filter((p) => p.kind === 'hut');
  return { task, t: tray(z?.length === N ? (x, y) => z[at(x, y)]! : task.shape), steps: 0, left: 0, showers: 0, wash: false, flow: 0, peak: 0, wheel: 0, lake: 0, wet: huts.map(() => 0), hit: huts.map(() => false), sides: [0, 0], from: [0, 0], held: 0, done: false };
}
/** 下一場雨；正在下就停 */
export function shower(r: Run): void {
  if (r.left > 0) { r.left = 0; return; }
  r.left = Math.round(r.task.shower.secs / DT); r.showers++; r.peak = 0; r.from = half(r.t); r.sides = [0, 0]; r.hit = r.hit.map(() => false); r.held = 0;
}

/** 門口的水超過這麼深，就算進水了 */
export const WET = .25;
/** 往前走一步，順便看挑戰做到了沒有 */
export function advance(r: Run): void {
  const { t, task } = r, raining = r.left > 0, { rain, surge } = task.shower;
  step(t, raining ? rain : 0, raining && surge ? task.springs.map(([p, q]) => [p, q * (1 + surge)] as const) : task.springs);
  if (r.wash) wash(t);
  const [a, b] = half(t), past = r.from[0] + r.sides[0] + r.from[1] + r.sides[1], now = (a + b - past) / DT;
  if (raining) r.left--;
  r.steps++; r.sides = [a - r.from[0], b - r.from[1]];
  r.flow += (now - r.flow) * DT * 4; r.peak = Math.max(r.peak, r.flow);
  let hut = 0;
  for (const p of task.props) {
    if (p.kind === 'hut') { const d = t.h[at(p.x, p.y)]!; r.wet[hut] = d; if (raining && d > WET) r.hit[hut] = true; hut++; continue; }
    let across = 0, along = 0;
    for (let d = -3; d <= 3; d++) { across += Math.abs(t.qy[at(p.x + d, p.y)]!); along += Math.abs(t.qx[at(p.x, p.y + d)]!); }
    r.wheel += (Math.max(across, along) - r.wheel) * DT * 3;
  }
  if (task.id === 'lake' && r.steps % 30 === 0) r.lake = Math.max(0, ...lakes(t.z, t.h, drain(t.z)).map((l) => l.holds));
  if (!r.done && met(r)) r.done = true;
}
/** 雨停了多久（秒） */
const since = (r: Run): number => { r.held = r.showers > 0 && r.left === 0 ? r.held + DT : 0; return r.held; };
function met(r: Run): boolean {
  const hold = (ok: boolean, secs: number): boolean => { r.held = ok ? r.held + DT : 0; return r.held >= secs; };
  switch (r.task.id) {
    case 'free': return false;
    case 'wheel': return hold(r.wheel >= 20, 2);
    case 'lake': return hold(r.lake >= 500, 1);
    case 'huts': return since(r) >= 1 && !r.hit.some(Boolean);
    case 'ridge': return since(r) >= 6 && r.sides[0] >= 2 * r.sides[1] && r.sides[0] > 200;
    case 'slow': return since(r) >= 12 && r.peak <= 120 && r.sides[0] + r.sides[1] >= .5 * rainOf(r.task);
  }
}
/** 一場雨一共下幾毫升 */
export const rainOf = ({ shower: s }: Task): number => N * s.rain * s.secs;
export const inTray = (r: Run): number => total(r.t.h);
