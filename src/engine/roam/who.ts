/** 這個住處今天住誰。先看地方、年級和進度，再抽氣息，再抽種類；白天和夜裡各一個住客 */
import { pick, type Dice } from './dice.ts';
import type { Pt } from './land.ts';
import type { Nest } from './nests.ts';
import { TUNE } from './tune.ts';

export type Gait = 'walk' | 'hop' | 'float' | 'swim' | 'heave';
export interface Kind {
  id: string; /** 氣息 */ breath: string;
  /** 從幾年級起 */ from: number;
  /** 住哪些棲地、各占多少份量 */ haunts: Readonly<Record<string, number>>;
  time: 'day' | 'night' | 'any'; gait: Gait;
  /** 這些棲地只住背風那一側 */ lee?: readonly string[];
  /** 這種天氣先躲著，不過來（紙做的怕風怕雨） */ shy?: readonly ('rain' | 'wind')[];
  /** 指方向、給數字的一組，不排在前後兩個住處 */ sign?: boolean;
}
export interface Pair { lead: string; mate: string }
/** 第一次在野外喚回名字的那一隻，住在哪裡 */
export interface Settled { id: string; at: Pt; /** 家在水面上。陸上的不寫 */ wet?: boolean | undefined }
export interface Cast {
  /** 現在能出來的種類，先用 eligible 挑過 */ kinds: readonly Kind[];
  /** 今天要多遇到的氣息 */ lean?: readonly string[];
  pairs?: readonly Pair[];
  /** 這個家一定要排成一對嗎（第一座城出來每條路的第一個） */ sure?: (home: Pt) => boolean;
  settled?: readonly Settled[];
}
export interface Guest { kind: Kind; asleep: boolean; mate: Kind | null }

/** 年級到了，而且是新設計的、開局種，或故事裡見過的。第一次見面要留給故事 */
export const eligible = (kinds: readonly Kind[], grade: number, open: (id: string) => boolean): Kind[] => kinds.filter((k) => k.from <= grade && open(k.id));

const up = (k: Kind, night: boolean) => k.time === 'any' || (k.time === 'night') === night;
const near = (a: Pt, b: Pt, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

export class Lodgers {
  /** 每個住處在白天、夜裡，第一輪住誰 */
  private first = [new Map<string, Guest | null>(), new Map<string, Guest | null>()];
  /** 換過人的：抽好就記住，走遠再回來還是同一隻 */
  private later = new Map<string, Guest | null>();
  constructor(private dice: Dice, readonly cast: Cast) {}

  /** turn 是今天這個住處第幾次換人；換了就不和剛走的那一隻同一種，也盡量不和前後兩個住處現在的同一種 */
  guest(nest: Nest, night: boolean, turn: number, turnOf: (key: string) => number = () => 0): Guest | null {
    if (turn > 0) {
      const tag = (key: string, n: number) => `${+night}|${n}|${key}`, key = tag(nest.key, turn), had = this.later.get(key);
      if (had !== undefined) return had;
      // 隔壁換了人還沒走近過的，先照第一輪算；輪到它抽的時候會避開這一隻
      const beside = [nest.before, nest.after].flatMap((n) => { if (!n) return []; const now = this.later.get(tag(n.key, turnOf(n.key))); return (now === undefined ? this.guest(n, night, 0) : now)?.kind ?? []; });
      const old = this.guest(nest, night, turn - 1, turnOf), out = this.draw(nest, night, turn, old?.kind, beside, beside.some((k) => k.sign));
      this.later.set(key, out);
      return out;
    }
    const memo = this.first[+night]!, chain: Nest[] = [];
    for (let n: Nest | null = nest; n && !memo.has(n.key); n = n.before) chain.push(n);
    for (const n of chain.reverse()) {
      const last = n.before, older = last?.before;
      const near = last ? memo.get(last.key)?.kind : undefined, far = older ? memo.get(older.key)?.kind : undefined;
      memo.set(n.key, this.draw(n, night, 0, near, far ? [far] : [], !!near?.sign));
    }
    return memo.get(nest.key) ?? null;
  }

  /** not 絕對不能同一種，rather 排得開就避開（前一個、再前一個住處的住客；中間空一格就不算連續）；sign：隔壁是指方向的那一組 */
  private draw(nest: Nest, night: boolean, turn: number, not: Kind | undefined, rather: readonly Kind[], sign: boolean): Guest | null {
    const { dice, cast } = this, { settled = [], lean = [] } = cast, tag = night ? 'n' : 'd', roll = (what: string) => dice(nest.key, tag, turn, what);
    if (settled.some((s) => near(s.at, nest.home, TUNE.settled.room))) return null;
    const lives = (k: Kind) => (k.haunts[nest.habitat] ?? 0) > 0 && (!nest.wet || k.gait === 'swim' || k.gait === 'float') && (nest.lee || !k.lee?.includes(nest.habitat)) && !settled.some((s) => s.id === k.id && near(s.at, nest.home, TUNE.settled.alone));
    // 走路的下不了水，家在水面上只住會游泳或會飄的。不連續看到同一種；指方向的那一組不排在隔壁。都不合適就空著
    const some = cast.kinds.filter((k) => lives(k) && k.id !== not?.id && !(k.sign && sign)), fresh = some.filter((k) => !rather.some((r) => r.id === k.id)), pool = fresh.length ? fresh : some;
    if (!pool.length) return null;
    const share = (k: Kind) => (up(k, night) ? 1 : TUNE.asleep);
    const airs = [...new Set(pool.map((k) => k.breath))].map((b) => [b, (lean.includes(b) ? TUNE.lean : 1) * Math.max(...pool.filter((k) => k.breath === b).map(share))] as const);
    const breath = pick(airs, roll('air')), two = this.couple(nest, night, pool, lives, dice(nest.key, tag, turn, 'pair'), roll('which'));
    if (two) return { ...two, asleep: !up(two.kind, night) };
    const kind = pick(pool.filter((k) => k.breath === breath).map((k) => [k, k.haunts[nest.habitat]! * share(k)] as const), roll('kind'))!;
    return { kind, asleep: !up(kind, night), mate: null };
  }
  /** 跟班也要是這個時段醒著的 */
  private couple(nest: Nest, night: boolean, pool: readonly Kind[], lives: (k: Kind) => boolean, roll: number, which: number): { kind: Kind; mate: Kind } | null {
    const { pairs = [], kinds, sure } = this.cast;
    if (!pairs.length || (roll >= TUNE.pair.chance && !sure?.(nest.home))) return null;
    const fit = pairs.flatMap((p) => { const kind = pool.find((k) => k.id === p.lead), mate = kinds.find((k) => k.id === p.mate && lives(k) && up(k, night)); return kind && mate ? [{ kind, mate }] : []; });
    return fit[Math.floor(which * fit.length)] ?? null;
  }
}
