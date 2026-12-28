/**
 * 步調量測裡的野外：真的叫 src/engine/roam 走，不另外寫一套機率。
 * 量的是一直沿著路走、不躲的孩子；要不要打由玩法決定，不打的算「先離開」，後面的安靜時間和躲掉一樣長。
 */
import type { Foe } from '../src/content/schema.ts';
import type { Difficulty } from '../src/engine/battle.ts';
import { fought } from '../src/engine/first.ts';
import { diceOf, fitted, Roam, TUNE, type Body, type Country, type Happening, type Outcome, type Rate } from '../src/engine/roam/index.ts';
import type { Pt } from '../src/engine/realm.ts';
import type { SaveData } from '../src/save/types.ts';
import { foeById } from '../src/ui/content.ts';
import { rival, type Wild } from '../src/ui/flow.ts';
import { countryOf } from '../src/ui/roaming.ts';
import { castFor, namedAtHome } from '../src/ui/wild.ts';

/** 設定頁的預設 */
export const RATE: Rate = 'rare';
/** 直拿手機的畫面，左右、上下各看得到幾單位 */
const SEEN = [3.55, 7.1] as const;
const LEVELS: Record<1 | 2 | 3, readonly Difficulty[]> = { 1: [1], 2: [1, 2], 3: [1, 2, 3] };
let country: Country | undefined;

export interface Met { body: Body; foe: (s: SaveData) => Foe; wild: Wild; levels: readonly Difficulty[] }

export class WildWalk {
  private roam: Roam; private day = ''; private known = ''; private at: Pt = [0, 0];
  constructor(private save: () => SaveData, private seed: number) { this.roam = new Roam(country ??= countryOf(), diceOf(`${seed}`), castFor(save())); }
  /** 出城、下驛馬。從路上剛才停的地方接著走，就不算 */
  arrive(at: Pt): void { if (at[0] === this.at[0] && at[1] === this.at[1]) return; this.at = at; this.roam.arrive('gate', RATE); }
  storied(): void { this.roam.storied(RATE); }
  practised(): void { this.roam.practised(RATE); }
  /** 走一小步。碰到了就停下來交給 met 打完，再接著走 */
  walk(to: Pt, seconds: number, day: string, apart: boolean, met: (m: Met) => Outcome, noticed: () => void): void {
    const [x0, y0] = this.at, n = Math.max(1, Math.ceil(seconds / TUNE.frame)), dt = seconds / n, vx = (to[0] - x0) / (seconds || 1), vy = (to[1] - y0) / (seconds || 1);
    this.renew(day);
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((to[0] - x0) * i) / n, y = y0 + ((to[1] - y0) * i) / n, save = this.save();
      const out: readonly Happening[] = this.roam.step(dt, {
        kid: { x, y, vx, vy }, view: { left: x - SEEN[0], right: x + SEEN[0], top: y - SEEN[1], bottom: y + SEEN[1] }, rate: RATE,
        night: false, held: false, peace: apart || !fought(save), truce: save.daily.wild.calm, ready: () => true,
      });
      for (const e of out) if (e.type === 'notice') noticed(); else if (e.type === 'touch') {
        const { kind, nest } = e.body, might = (s: SaveData) => fitted(foeById(kind.id), s.player.grade, namedAtHome(s.progress.restored), s.daily.wild.easy), wild: Wild = { at: [nest.home[0], nest.home[1]], ...(nest.wet && { wet: true }), might: might(save) };
        const how = met({ body: e.body, foe: (s) => rival({ foe: kind.id, wild: { ...wild, might: might(s) }, object: null, next: null, script: null }, s), wild, levels: LEVELS[wild.might.maxDifficulty] });
        this.roam.resolve(how, RATE, this.save().daily.wild.lost);
      }
    }
    this.at = to;
  }
  /** 換日住處重排；升年級、多認得一種、有一隻住下來就換名單 */
  private renew(day: string): void {
    const s = this.save(), key = [s.player.grade, s.progress.restored.length, Object.keys(s.progress.losses).length, Object.keys(s.progress.settled).length].join('/');
    if (day !== this.day) { this.roam.dawn(diceOf(`${this.seed}/${day}`), castFor(s)); this.roam.prepare(); } else if (key !== this.known) this.roam.recast(castFor(s));
    this.day = day; this.known = key;
  }
}
