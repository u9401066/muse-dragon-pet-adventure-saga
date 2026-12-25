import type { Foe } from '../../../src/content/schema.ts';
import { KIND_SUBJECT } from '../../../src/engine/foe.ts';
import type { SaveData, Subject } from '../../../src/save/types.ts';

type Point = readonly [number, number];
/** 以王國地圖座標計算，每走十單位的機率。未列的地形不遇敵。 */
const routes = {
  '=': { chance: .04, scene: 'open-road', lead: '石板路上，忽然多了一道影子。' },
  '.': { chance: .06, scene: 'open-road', lead: '草叢窸窣作響，幼龍停下了腳步。' },
  t: { chance: .08, scene: 'whisperwood', lead: '樹梢沒有風，葉子卻在低聲說話。' },
  b: { chance: .05, scene: 'turnback-reef', lead: '浪花拍上船舷，水面浮起一道影子。' },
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

/** 只保留本次旅程的步程，不改存檔。每次讀檔新建，進出城池只重新定位。 */
export class RoadWatch {
  private readonly visits = new Map<Subject, number>();
  private last?: Point;
  private rest = 60;
  private until = 0;

  arrive(at: Point): void { this.last = at; }

  advance(at: Point, ground: string, stops: readonly { at: Point }[], save: SaveData, foes: readonly Foe[], now: number, random = Math.random): Encounter | undefined {
    const old = this.last;
    this.last = at;
    if (!old || save.player.grade < 3 || save.dragon.stage === 'egg' || !Object.hasOwn(routes, ground)) return;
    const step = Math.hypot(at[0] - old[0], at[1] - old[1]);
    // travel 約每 140 毫秒一次。略過浮點抖動、重新定位或傳送。
    if (step < .05 || step > 20) return;
    const distance = step - this.rest;
    this.rest = Math.max(0, -distance);
    if (distance <= 0 || now < this.until || stops.some(s => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) <= 46)) return;
    const terrain = ground as Ground;
    // 依真正走過的距離換算，避免低幀率或走得慢時反而遇敵更多。
    const chance = 1 - (1 - routes[terrain].chance) ** (distance / 10);
    if (random() >= chance) return;
    const found = opponent(terrain, save, foes, random, this.visits);
    if (found) { this.rest = 150; this.until = now + 20_000; }
    return found;
  }
}
