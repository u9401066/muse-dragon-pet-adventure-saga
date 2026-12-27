import type { Foe } from '../../../src/content/schema.ts';
import { KIND_SUBJECT } from '../../../src/engine/foe.ts';
import type { SaveData, Subject } from '../../../src/save/types.ts';
import { realm } from '../../../src/ui/realm.ts';

import { paceOf, SCALE, STROLL } from '../../../src/engine/realm.ts';

type Point = readonly [number, number];
/** 地形影響足跡累積速度。未列的地形不遇敵。 */
const routes = {
  '=': { weight: 1, scene: 'open-road', lead: '石板路上，忽然多了一道影子。' },
  '.': { weight: 1.1, scene: 'open-road', lead: '草叢窸窣作響，幼龍停下了腳步。' },
  t: { weight: 1.2, scene: 'whisperwood', lead: '樹梢沒有風，葉子卻在低聲說話。' },
  b: { weight: 1.05, scene: 'turnback-reef', lead: '浪花拍上船舷，水面浮起一道影子。' },
} as const;
type Ground = keyof typeof routes;
export interface Encounter { foe: Foe; scene: string; lead: string; maxDifficulty: 2 | 3 }

/** 初期沿用第一站的對手。之後只有已經喚回真名的種類可以加入，不搶先揭露後面的章節。 */
function opponent(ground: Ground, save: SaveData, foes: readonly Foe[], random: () => number, visits: Map<Subject, number>): Encounter | undefined {
  const { restored } = save.progress, older = save.player.grade >= 5;
  const first = older ? ['grain-measure', 'loose-page'] : ['parchment-wyvern', 'old-treant'];
  const allowed = foes.filter(f => f.level <= save.player.grade && (first.includes(f.id) || restored.includes(f.id)));
  const preferred = allowed.filter(f => ground === 'b' ? f.kind === 'sea' :
    ground === 't' ? f.kind === 'wild' || f.kind === 'paper' : f.kind !== 'sea');
  // 航線若尚未見過海上的失名者，只有能飛的紙影跟上船。
  const pool = preferred.length ? preferred : allowed.filter(f => f.kind === 'paper');
  if (!pool.length) return;
  // 先選氣息再選怪，避免某一科只是因為怪比較多，就佔掉其他科的練習機會。
  // 地形與劇透限制優先。相遇次數一樣時，讓平常答得少的那科先來。
  const subjects = [...new Set(pool.map(f => KIND_SUBJECT[f.kind]))];
  const count = (s: Subject) => visits.get(s) ?? 0;
  const least = Math.min(...subjects.map(count));
  const waiting = subjects.filter(s => count(s) === least);
  const answered = (s: Subject) => save.progress.subjects[s].answered;
  const fewest = Math.min(...waiting.map(answered));
  const tied = waiting.filter(s => answered(s) === fewest);
  const subject = tied[Math.floor(random() * tied.length)]!;
  const rivals = pool.filter(f => KIND_SUBJECT[f.kind] === subject);
  const base = rivals[Math.floor(random() * rivals.length)]!;
  visits.set(subject, count(subject) + 1);
  const trained = restored.length >= 3;
  const { scene, lead } = routes[ground];
  return {
    scene, lead, maxDifficulty: trained ? 3 : 2,
    foe: { ...base, hp: Math.min(base.hp, trained ? 80 : 54), power: Math.min(base.power, trained ? 15 : 11) },
  };
}

type Stop = { at: Point; isle?: Point | null };

/** 跟王國的 PlaceMark 同步。小站的 isle 欄位在陸上為 null，城鎮則沒有這一欄。 */
export function sheltered(at: Point, stops: readonly Stop[]) {
  const near = (p: Point, radius: number) => (p[0] - at[0]) ** 2 + (p[1] - at[1]) ** 2 <= radius * radius;
  return stops.some(s => near(s.at, 'isle' in s ? 7 : 10) || (s.isle && near(s.isle, 7))) ||
    realm().spots.some(s => near(s.mouth, 4) || near(s.at, 4));
}

/** 以未穿加速裝的腳程折算。前一段不抽，之後愈走愈容易碰到。 */
const rates = {
  rare: { rest: 39, spread: 17 },
  normal: { rest: 21, spread: 9 },
  often: { rest: 14, spread: 6 },
};
type Frequency = keyof typeof rates;

/** 只保留本次旅程的步程，不改存檔。每次讀檔新建，進出城池只重新定位。 */
export class RoadWatch {
  private readonly visits = new Map<Subject, number>();
  private last?: Point;
  private walked = 0;
  private exposed = 0;
  private until = 0;

  arrive(at: Point): void { this.last = at; }

  advance(at: Point, ground: string, stops: readonly Stop[], save: SaveData, foes: readonly Foe[], now: number, random = Math.random): Encounter | undefined {
    const old = this.last;
    this.last = at;
    if (!old || !save.settings.encounters || save.player.grade < 3 || save.dragon.stage === 'egg' || !Object.hasOwn(routes, ground)) return;
    const step = Math.hypot(at[0] - old[0], at[1] - old[1]);
    // travel 約每 140 毫秒一次。略過浮點抖動、重新定位或傳送。
    if (step < .001 || step > 3) return;
    // 舊存檔仍尊重原本的開關。設定接線前沒有頻率欄位，沿用適中。
    const { encounterRate } = save.settings as { encounterRate?: Frequency };
    const rate = rates[encounterRate ?? 'normal'];
    const terrain = ground as Ground;
    const travel = step * SCALE / (STROLL * paceOf(terrain));
    this.walked += travel;
    const eligible = Math.min(travel, this.walked - rate.rest);
    if (eligible <= 0 || now < this.until || sheltered(at, stops)) return;
    // 只有安全區外的有效腳程參與機率。計算這一步新增的風險，同段拆成幾幀都一樣。
    const extra = eligible * routes[terrain].weight;
    const chance = -Math.expm1(-extra * (2 * this.exposed + extra) / (2 * rate.spread ** 2));
    this.exposed += extra;
    if (random() >= chance) return;
    const found = opponent(terrain, save, foes, random, this.visits);
    if (found) { this.walked = this.exposed = 0; this.until = now + 12_000; }
    return found;
  }
}
