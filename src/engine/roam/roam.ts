/**
 * 野外的失名者：誰醒著、誰過來、碰到了沒有。畫面每格叫一次 step，照 bodies 畫，照回傳的事情轉場。
 * 不碰畫面、不讀時鐘、不用 Math.random。種子、時間差、孩子的位置和天色都由呼叫端給，同樣的輸入一定得到同樣的結果。
 */
import { due, comeSpeed, move, pathOf, toward, turn, type Body, type Walker } from './body.ts';
import type { Dice } from './dice.ts';
import { Shuns, type Land, type Shun } from './land.ts';
import { Nests, type Nest, type Road } from './nests.ts';
import { TUNE, type Rate } from './tune.ts';
import { Lodgers, type Cast } from './who.ts';

export interface Country { land: Land; roads: readonly Road[]; shuns: readonly Shun[] }
/** 一塊方方的範圍，王國座標 */
export interface View { left: number; top: number; right: number; bottom: number }
export interface Now {
  kid: Walker; /** 整個畫面。冒出來、收掉都要在這外面 */ view: View; rate: Rate; night: boolean;
  /** 沒被任務列和按鈕列蓋住的那一塊：進了這裡，孩子才算看得到牠。沒給就是整個畫面 */ clear?: View;
  /** 腳站在這裡的，是不是躲在浮著的小東西（小天空、提示字）後面 */ hidden?: ((x: number, y: number) => boolean) | undefined;
  /** 劇情、對話、選單、戰鬥、載入、切走分頁：全部停住 */ held: boolean;
  /** 小龍是蛋、在休養、還沒打過故事裡的第一場：看得到，不過來，也不開打 */ peace?: boolean;
  /** 孩子選了「先別讓牠們過來」：不過來，自己走過去還是能打 */ truce?: boolean;
  /** 剛關掉觀察卡，手指可能還在按：牠停在一步外，走過去也先不開打 */ wait?: boolean;
  /** 整本書第一次有一隻走過來，旅伴正在說怎麼躲：牠多等一下，讓孩子讀完 */ lesson?: boolean;
  /** 正在帶路。left 是再幾秒會到 */ guided?: boolean; left?: number;
  rain?: boolean; wind?: boolean;
  /** 手機變慢 */ slow?: boolean;
  /** 這一種的題庫和戰鬥圖抓好了嗎 */ ready: (id: string) => boolean;
}
/**
 * 抬頭了、放棄了、面對面等題目、碰到了。sought 是孩子自己走過去的。
 * notice 等牠進了畫面才給，畫面照它響短音、亮光圈；從頭到尾沒進過畫面的，notice 和 quit 都不給。
 */
export interface Happening { type: 'notice' | 'quit' | 'face' | 'touch'; body: Body; sought: boolean }
export type Outcome = 'won' | 'left' | 'lost';
/** 換地方或回到遊戲：讀檔、今天輸過再讀檔、出城、下驛馬、回到分頁 */
export type Arrival = 'load' | 'sore' | 'gate' | 'coach' | 'tab';

const NONE: readonly Happening[] = [];
const { hypot, max, min } = Math;

export class Roam {
  readonly bodies = new Map<string, Body>();
  private shuns!: Shuns;
  private nests!: Nests;
  private lodgers!: Lodgers;
  /** 走路秒的鐘 */
  private walked = 0;
  private still = 0;
  private grace = 0;
  /** 住處空到幾走路秒、換過幾次人、那一隻幾走路秒以前不能打 */
  private empty = new Map<string, number>();
  private turns = new Map<string, number>();
  private wary = new Map<string, number>();
  private chaser: Body | null = null;
  private bout: { body: Body; sought: boolean } | null = null;
  /** 住處重排以前就在的：牠的家已經不算數，走出畫面就收掉 */
  private old = new WeakSet<Body>();
  /** 上一格的頻率 */
  private rate: Rate = 'rare';
  /** 現在誰都不開打：是蛋、在休養、還沒打過第一場 */
  private mild = false;
  /** 頻率正關著；關掉的時候有沒有一隻正在追 */
  private shut: 'calm' | 'chased' | null = null;

  constructor(private country: Country, private dice: Dice, cast: Cast) { this.dawn(dice, cast); }

  /**
   * 換日，或地形變了（白霧退了、路改了）：住處重排。剩下的安靜時間留著。
   * 正在追的算躲掉了，照樣有一段安靜；已經在畫面裡的回家去，走出畫面才收掉。打到一半的打完再叫 resolve，和平常一樣。
   */
  dawn(dice: Dice, cast: Cast = this.lodgers.cast, country: Country = this.country): void {
    if (this.chaser) this.giveUp(this.chaser, this.rate);
    for (const b of this.bodies.values()) this.old.add(b);
    this.dice = dice; this.country = country;
    this.shuns = new Shuns(country.shuns);
    this.nests = new Nests(country.land, this.shuns, dice, country.roads);
    this.lodgers = new Lodgers(dice, cast);
    this.empty.clear(); this.turns.clear(); this.wary.clear();
  }
  /** 升年級、故事裡多見過一種、有一隻住下來：換名單，已經站在外面的不變 */
  recast(cast: Cast): void { this.lodgers = new Lodgers(this.dice, cast); }
  /** 載入畫面有空就一次排完；不叫也可以，每格會自己排一點 */
  prepare(): void { this.nests.advance(Infinity); }

  /** 還要幾走路秒才會有下一隻 */
  get quiet(): number { return this.still; }
  /** 正在過來的那一隻。旅伴這時候先不說話 */
  get coming(): Body | null { return this.chaser; }
  /** 正在打的那一隻 */
  get fighting(): Body | null { return this.bout?.body ?? null; }
  /** 走過去會不會開打。不會的不要畫紅圈，免得孩子以為按了沒反應 */
  willing(b: Body): boolean { return !this.mild && (b.wary <= this.walked || b.parted); }
  /** 走近了、該先抓題庫和圖的種類。跟班不開打，但是也要有圖 */
  wanted(ready: Now['ready']): string[] { return [...new Set([...this.bodies.values()].flatMap((b) => (b.mate ? [b.kind.id, b.mate.kind.id] : [b.kind.id])))].filter((id) => !ready(id)); }

  /**
   * 人到了別的地方，或回到這個分頁。到了別的地方：正在過來的那一隻算躲掉了，打到一半的算先離開。
   * 切走分頁只是停住，牠還在原來的地方、照樣過來，不能拿來躲。
   */
  arrive(why: Arrival, rate: Rate): void {
    this.rate = rate;
    if (why === 'tab') { if (!this.chaser && !this.bout) this.hush(TUNE.quiet.arrive); return; }
    if (this.bout) this.resolve('left', rate);
    if (this.chaser) this.giveUp(this.chaser, rate);
    this.bodies.clear();
    this.hush(why === 'sore' ? TUNE.quiet.sore : TUNE.quiet.arrive);
  }
  /** 剛讀完一段故事 */
  storied(rate: Rate): void { if (rate !== 'off') this.hush(TUNE.quiet.story[rate]); }
  /** 和住下來的夥伴練習完：先緩一下，再安靜一段，不會一場接一場 */
  practised(rate: Rate): void { this.grace = TUNE.quiet.grace; this.storied(rate); }

  /**
   * 打完了。streak 是今天在野外連輸幾場（含這一場）。選「再試一次」先不要叫，那是同一隻。
   * 打贏的那一隻從 bodies 拿掉，讓住處空下來。牠道謝、走出畫面由畫面自己畫：叫 resolve 以前先記下 fighting 的位置和種類，不可以讓牠當場不見。
   */
  resolve(how: Outcome, rate: Rate, streak = 0): void {
    const bout = this.bout;
    if (!bout) return;
    this.bout = null;
    const { body, sought } = bout, { quiet: Q, refill } = TUNE, { key } = body.nest;
    if (how === 'won') {
      if (this.bodies.get(key) === body) this.bodies.delete(key);
      // 打到一半住處重排過，這個代號已經是別人的家
      if (!this.old.has(body)) {
        this.wary.delete(key);
        this.empty.set(key, this.walked + (sought ? refill.sought : refill.usual));
        this.turns.set(key, (this.turns.get(key) ?? 0) + 1);
      }
    } else this.sendHome(body);
    this.grace = Q.grace;
    if (rate === 'off') return;
    this.hush(Q.after[rate]);
    if (how === 'lost') this.hush(max(Q.lost[rate], streak >= 3 ? Q.worn : 0));
  }

  step(dt: number, now: Now): readonly Happening[] {
    if (now.held || this.bout) return NONE;
    this.rate = now.rate; this.mild = !!now.peace;
    if (!this.nests.done) this.nests.advance(TUNE.nest.budget);
    if (now.rate === 'off') { this.shut ??= this.chaser ? 'chased' : 'calm'; this.bodies.clear(); this.chaser = null; return NONE; }
    // 被追怕了才去關的，再打開不會馬上又有一隻
    if (this.shut) { this.hush(this.shut === 'chased' ? TUNE.quiet.after[now.rate] : TUNE.quiet.arrive); this.shut = null; }
    dt = min(dt, TUNE.frame);
    if (!(dt > 0)) return NONE;
    const { kid, clear = now.view } = now, { land } = this.country, moving = hypot(kid.vx, kid.vy) > 0.1;
    if (moving) { this.walked += dt; this.still = max(0, this.still - dt); this.grace = max(0, this.grace - dt); }
    const strayed = this.wake(now);

    const foot = land.at(kid.x, kid.y), refuge = (x: number, y: number) => this.shuns.refuge(x, y), safe = refuge(kid.x, kid.y);
    const calm = safe || !!now.peace, shown = (b: Body) => this.sees(clear, b.x, b.y) && !now.hidden?.(b.x, b.y);
    let out: Happening[] | null = null, best: Body | null = null, bestAt = Infinity;
    const tell = (type: Happening['type'], body: Body, sought = false) => { (out ??= []).push({ type, body, sought }); };
    if (strayed?.told) tell('quit', strayed);
    for (const b of this.bodies.values()) {
      const path = (x: number, y: number) => pathOf(b, land, refuge, x, y), chasing = this.chaser === b, was = b.push, seen = shown(b);
      const gone = !this.sees(now.view, b.x, b.y, TUNE.unseen) && !this.sees(now.view, b.nest.home[0], b.nest.home[1], TUNE.unseen);
      const step = move(b, kid, dt, seen, foot, calm || !!now.truce, path, { wait: now.wait, shy: this.mild, gone, lesson: now.lesson });
      if (step === 'quit') { this.giveUp(b, now.rate); if (b.told) tell('quit', b); continue; }
      if (chasing && !b.told && shown(b)) { b.told = true; tell('notice', b); }
      if (step === 'touch') { this.begin(b, false); tell('touch', b); return out!; }
      if (b.mood === 'face') {
        // 等太久，或孩子走開了：不打，也不算一場
        if (calm || b.age > TUNE.sought.wait || hypot(b.x - kid.x, b.y - kid.y) > TUNE.hold) { this.sendHome(b); tell('quit', b); }
        else if (!now.wait && now.ready(b.kind.id)) { this.begin(b, true); tell('touch', b, true); return out!; }
        continue;
      }
      if (chasing) continue;
      const free = b.wary <= this.walked || b.parted, idle = b.mood === 'wander' || b.mood === 'asleep';
      // 孩子自己走過去。帶路時擦到的不算
      b.push = idle && free && !calm && !this.grace && !now.wait && !now.guided && toward(b, kid) ? was + dt : 0;
      if (b.push >= TUNE.sought.secs - 1e-9) {
        b.push = 0;
        if (now.ready(b.kind.id)) { this.begin(b, true); tell('touch', b, true); return out!; }
        turn(b, 'face'); tell('face', b, true);
        continue;
      }
      // 輪到誰過來：一次一隻，挑最近的
      if (this.chaser || !moving || calm || now.truce || this.still > 0 || this.grace > 0 || (now.left ?? Infinity) < TUNE.ahead) continue;
      if (b.mood !== 'wander' || b.wary > this.walked || !now.ready(b.kind.id)) continue;
      if ((now.rain && b.kind.shy?.includes('rain')) || (now.wind && b.kind.shy?.includes('wind'))) continue;
      if (foot.wet !== b.nest.wet && b.kind.gait !== 'swim') continue;
      if (b.y < kid.y - 1 && land.backdrop?.(kid.x, kid.y)) continue;
      const d = hypot(b.x - kid.x, b.y - kid.y);
      if (d < bestAt && due(b, kid, comeSpeed(path(b.x, b.y), foot.pace), now.lesson)) { best = b; bestAt = d; }
    }
    // 有一隻正在面對面等題目，就不再叫別隻
    if (best && !this.chaser && ![...this.bodies.values()].some((b) => b.mood === 'face')) {
      turn(best, 'notice'); best.seen = 0; this.chaser = best;
      if ((best.told = shown(best))) tell('notice', best);
    }
    return out ?? NONE;
  }

  private hush(secs: number): void { this.still = max(this.still, secs); }
  private sees({ left, right, top, bottom }: View, x: number, y: number, more = 0): boolean { return x > left - more && x < right + more && y > top - more && y < bottom + more; }
  private begin(b: Body, sought: boolean): void {
    // 自己找上另一隻的時候，正在追的那一隻回家去，不會打完一場又來一場
    if (this.chaser && this.chaser !== b) this.sendHome(this.chaser);
    this.chaser = null; this.bout = { body: b, sought };
  }
  private sendHome(b: Body): void {
    turn(b, 'home'); b.parted = false; b.push = 0;
    b.wary = this.walked + TUNE.again.secs;
    if (!this.old.has(b)) this.wary.set(b.nest.key, b.wary);
    if (this.chaser === b) this.chaser = null;
  }
  /** 孩子從頭到尾沒看到牠的，不算躲掉一隻：不用掉一段安靜，等一下自己走過去也打得到 */
  private giveUp(b: Body, rate: Rate): void {
    this.sendHome(b); b.parted = !b.told;
    if (rate !== 'off' && b.told) this.hush(TUNE.quiet.after[rate]);
  }

  /** 走近的在畫面外叫醒，走遠的在畫面外收掉。畫面裡絕不憑空出現或不見。回傳追到一半走散的那一隻 */
  private wake(now: Now): Body | null {
    const { kid, view, rate } = now, W = TUNE.wake, reach = max(W.least, hypot(view.right - view.left, view.bottom - view.top) / 2 + W.beyond), most = now.slow ? TUNE.few : TUNE.most;
    let count = 0, strayed: Body | null = null;
    for (const [key, b] of this.bodies) {
      const d = hypot(b.x - kid.x, b.y - kid.y), hidden = !this.sees(view, b.x, b.y, TUNE.unseen) && (!b.mate || !this.sees(view, b.mate.x, b.mate.y, TUNE.unseen));
      const idle = b.mood === 'wander' || b.mood === 'asleep';
      if (hidden && (d > reach + W.fade || (idle && b.night !== now.night) || (this.old.has(b) && b !== this.chaser))) { if (this.chaser === b) { this.giveUp(b, rate); strayed = b; } this.bodies.delete(key); continue; }
      count += b.mate ? 2 : 1;
    }
    const drop = (beyond: number): boolean => {
      let far: Body | null = null, at = beyond;
      for (const b of this.bodies.values()) { const d = hypot(b.x - kid.x, b.y - kid.y); if (d > at && b !== this.chaser && b.mood !== 'face' && !this.sees(view, b.x, b.y, TUNE.unseen) && !(b.mate && this.sees(view, b.mate.x, b.mate.y, TUNE.unseen))) { far = b; at = d; } }
      if (!far) return false;
      this.bodies.delete(far.nest.key); count -= far.mate ? 2 : 1;
      return true;
    };
    while (count > most && drop(0));
    this.nests.around(kid.x, kid.y, reach, (nest) => {
      const [x, y] = nest.home, d = hypot(x - kid.x, y - kid.y);
      if (d > reach || this.bodies.has(nest.key) || this.sees(view, x, y, TUNE.unseen)) return;
      const until = this.empty.get(nest.key);
      if (until !== undefined) { if (until > this.walked) return; this.empty.delete(nest.key); }
      if (count >= most && !drop(d)) return;
      const body = this.rise(nest, now.night, count + 2 <= most, view);
      if (body) { this.bodies.set(nest.key, body); count += body.mate ? 2 : 1; }
    });
    return strayed;
  }
  private rise(nest: Nest, night: boolean, pair: boolean, view: View): Body | null {
    const guest = this.lodgers.guest(nest, night, this.turns.get(nest.key) ?? 0, (key) => this.turns.get(key) ?? 0);
    if (!guest) return null;
    const [x, y] = nest.home;
    const body: Body = { nest, kind: guest.kind, night, x, y, dx: 0, dy: 0, mood: guest.asleep ? 'asleep' : 'wander', age: 0, seen: 0, told: false, wary: this.wary.get(nest.key) ?? 0, parted: true, push: 0, mate: null };
    if (guest.mate && pair) {
      const { apart: [lo, hi] } = TUNE.pair, refuge = (a: number, b: number) => this.shuns.refuge(a, b);
      for (let k = 0; k < 8 && !body.mate; k++) {
        const a = this.dice(nest.key, 'mate', k) * Math.PI * 2, d = lo + (hi - lo) * this.dice(nest.key, 'apart', k), mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d;
        // 跟班也不能在畫面裡冒出來，換一個角度；都不行，這次就一隻
        if (this.sees(view, mx, my, TUNE.unseen)) continue;
        if (pathOf(body, this.country.land, refuge, mx, my) && !this.country.land.at(mx, my).road) body.mate = { kind: guest.mate, x: mx, y: my, dx: 0, dy: 0 };
      }
    }
    return body;
  }
}
