/**
 * 野外的失名者接到這本書上：住處照今天的日期排、名單照存檔、題庫和圖走近才抓、打完怎麼收。
 * 規則在 engine/roam，畫法在 world/herd.ts。走上大地圖以後才下載這一包（useWild.ts），進場不用等它。
 */
import { roadPages, realm } from './realm.ts';
import { sun, daylight } from '../../assets/map/daylight/sun.ts';
import { spans } from '../engine/bridges.ts';
import { BREATH, BREATHS } from '../engine/breath.ts';
import { encounterState } from '../engine/world-events.ts';
import { hauntAt } from '../engine/roam/habitat.ts';
import { diceOf, footing, fitted, practiceNear, rehome, Roam, type Arrival, type Body, type Country, type Gait, type Happening, type Now, type Outcome, type Rate, type Settled, type View } from '../engine/roam/index.ts';
import { paceOf, SCALE, type Pt } from '../engine/realm.ts';
import type { Weather } from '../engine/weather.ts';
import { settledIn, taipeiDate } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { dodgeTeller } from './dodge.ts';
import { FOES, foeSkin, SCENES } from './battle-art.ts';
import { urlOf } from './bundle.ts';
import { foeById, zoneById } from './content.ts';
import { gradesFor, stopOf } from './flow.ts';
import { bankOf, nearGrades, needPacks } from './packs.ts';
import { castFor, kinds, namedAtHome } from './wild.ts';
import { attire, trial } from './world/link.ts';
import { Herd, type Stage } from './world/herd.ts';

/** 圖或題庫沒抓到，隔幾毫秒再試 */
const RETRY = 10_000;
/** 風有多大，紙做的就先躲著 */
const GALE = 0.7;

/** 打贏的那一隻：道謝，再走回家，或走出畫面。由 world/herd.ts 畫 */
export interface Thanks { id: string; x: number; y: number; /** 住下來的走回這裡 */ home: Pt | null }
/** 每一格由大地圖給的 */
export interface Seen { x: number; y: number; vx: number; vy: number; view: View; clear: View; hidden?: Now['hidden']; held: boolean; guided: boolean; left: number; sky: Weather; slow: boolean }

export const rateOf = ({ settings }: Pick<SaveData, 'settings'>): Rate => (settings.encounters ? settings.encounterRate ?? 'rare' : 'off');

/** 小龍不在身邊：是蛋，或躺在別的地方休養。不能喚名，也不能練習 */
const alone = ({ dragon }: SaveData): boolean => dragon.stage === 'egg' || attire.resting;

/** 白霧退了、路改了就重做一份。路、城鎮、小站、故事路口、橋都照現在的地圖拿，不抄座標 */
export function countryOf(): Country {
  const r = realm();
  return {
    land: { at: footing((x, y) => r.ground(x, y), paceOf), habitat: (x, y) => hauntAt(r, x, y) },
    roads: r.roads.lines.map((pts, i) => ({ id: `road${i}`, pts })).filter((road) => road.pts.length),
    shuns: [
      ...r.stops.map(({ at }) => ({ at, kind: 'town' as const })),
      ...r.stations.flatMap(({ at, isle }) => [at, ...(isle ? [isle] : [])].map((p) => ({ at: p as Pt, kind: 'station' as const }))),
      ...r.spots.flatMap(({ at, mouth }) => [at, mouth].map((p) => ({ at: p, kind: 'story' as const }))),
      ...[...r.bridges.map((b) => b.at), ...spans(r).map((b): Pt => [b.x / SCALE, b.y / SCALE])].map((at) => ({ at, kind: 'bridge' as const })),
      ...roadPages.filter((p) => r.served(...p.at)).map((p) => ({ at: p.art as Pt, kind: 'sight' as const })),
    ],
  };
}

export class Wilds {
  readonly roam: Roam;
  readonly thanks: Thanks[] = [];
  /** 孩子現在的位置 */
  here: Pt = [0, 0];
  /** 住下來的，已經照現在的地形挪過 */
  homes: readonly Settled[] = [];
  private day: string; private step0: number; private roads0: string; private land: Country['land'];
  private seen: SaveData['progress'] | null = null; private known = '';
  private loaded = new Set<string>(); private busy = new Set<string>(); private failed = new Map<string, number>();
  private until = 0; private checked = 0; private loose = 0;
  /** 這一種的縮圖。場景開好以後由 Herd 裝上 */
  picture: ((id: string) => Promise<unknown>) | null = null;

  constructor(readonly save: () => SaveData | undefined) {
    const save0 = save()!, country = countryOf();
    this.land = country.land; this.day = taipeiDate(new Date()); this.step0 = realm().mistStep; this.roads0 = realm().closed;
    this.roam = new Roam(country, this.dice(save0), this.cast(save0));
    this.keep(save0);
    // 上一場是輸的，重開遊戲也多安靜一下
    if (!trial.soon) this.roam.arrive(save0.daily.date === this.day && save0.daily.wild.lost ? 'sore' : 'load', rateOf(save0));
    if (trial.soon) this.roam.prepare();
    trial.watch?.(this);
  }
  private dice(save: SaveData) { return diceOf(`${save.sync.book}/${this.day}`); }
  /** 答得比較少的兩種氣息，今天多遇到一點 */
  private lean({ progress }: SaveData): string[] { return [...BREATHS].sort((a, b) => progress.subjects[BREATH[a].subject].answered - progress.subjects[BREATH[b].subject].answered).slice(0, 2); }
  private cast(save: SaveData) {
    const [x, y] = stopOf(zoneById('millstone')).at;
    return { ...castFor(save, this.lean(save)), sure: (home: Pt) => Math.hypot(home[0] - x!, home[1] - y!) < 24 };
  }
  /** 存檔變了才看：升年級、多見過一種、有一隻住下來，就換名單 */
  private keep(save: SaveData): void {
    const { player, progress } = save;
    if (this.seen === progress) return;
    this.seen = progress;
    const key = [player.grade, progress.restored.length, Object.keys(progress.losses).length, Object.keys(progress.settled).length].join('/');
    if (key === this.known) return;
    if (this.known) this.roam.recast(this.cast(save));
    this.known = key;
    // 這一版不認得的（從比較新的版本退回來）先不畫，存檔裡的不動，升回來就又看得到
    this.homes = settledIn(progress.settled).filter(({ id }) => kinds.some((k) => k.id === id)).map((s) => ({ ...s, at: rehome(s, this.land) }));
  }
  /** 過了午夜、白霧又退了一步，或打開了一條路：住處重排 */
  private renew(save: SaveData): void {
    const day = taipeiDate(new Date()), { mistStep: mist, closed } = realm();
    if (day === this.day && mist === this.step0 && closed === this.roads0) return;
    this.day = day; this.step0 = mist; this.roads0 = closed;
    const country = countryOf(); this.land = country.land;
    this.roam.dawn(this.dice(save), this.cast(save), country);
    // 住下來的也照新的地形再站一次
    this.seen = null; this.known = '';
  }

  readonly ready: Now['ready'] = (id) => this.loaded.has(id);
  private fetch(id: string, save: SaveData, now: number): void {
    if (this.busy.has(id) || (this.failed.get(id) ?? 0) > now || !this.picture) return;
    this.busy.add(id);
    const foe = { level: Math.min(foeById(id).level, save.player.grade) };
    void Promise.all([this.picture(id), needPacks(gradesFor(foe, nearGrades(save.progress), save).map(bankOf))])
      .then(([picture]) => { if (picture) this.loaded.add(id); else throw Error(`沒有 ${id} 的圖`); })
      .catch(() => { this.failed.set(id, now + RETRY); }).finally(() => this.busy.delete(id));
  }
  /** 在哪裡打：船上、樹林裡，或大道旁 */
  get scene(): string { const g = realm().ground(...this.here); return g === 'b' || g === '~' ? 'turnback-reef' : g === 't' ? 'whisperwood' : 'open-road'; }
  /** 牠看到孩子了：先把戰鬥要用的圖抓下來，碰到的時候才不用等 */
  private warm(id: string): void {
    for (const url of [SCENES[this.scene], ...Object.values(FOES[foeSkin(id, 'kingdom')] ?? {})]) if (url) void urlOf(url).then((src) => { if (!/^(data|blob):/.test(src)) return fetch(src).then((r) => r.blob()); return undefined; }).catch(() => undefined);
  }

  /** 走一格。dt 是秒 */
  step(dt: number, see: Seen): readonly Happening[] {
    const save = this.save(), now = performance.now();
    if (!save) return [];
    if (now - this.checked > 2000) { this.checked = now; this.renew(save); }
    this.keep(save);
    const { x, y, vx, vy, view, clear, hidden, held, guided, left, sky, slow } = see, rate = rateOf(save);
    this.here = [x, y];
    // 戰鬥沒有開成、畫面又回到路上：當作先離開，免得野外一直停著
    if (this.roam.fighting && !held) { if ((this.loose += dt) > 2) this.finish('left'); } else this.loose = 0;
    const state = encounterState(save, attire.resting, save.daily.date === this.day);
    const out = this.roam.step(dt, {
      kid: { x, y, vx, vy }, view, clear, hidden, rate, held, guided, left, slow, night: daylight(sun.now).night > 0.5,
      peace: state === '小龍不在' || state === '等待教學戰', truce: state === '只接受主動接近',
      wait: now < this.until, rain: sky.rain > 0.15, wind: sky.wind.force > GALE, ready: this.ready, lesson: this.lesson,
    });
    if (!held && rate !== 'off') for (const id of this.roam.wanted(this.ready)) this.fetch(id, save, now);
    for (const e of out) if (e.type === 'notice' || e.type === 'face') this.warm(e.body.kind.id);
    return out;
  }
  /** 只在開發面板展開時取得，不改變亂數或移動時間。 */
  inspect(): string {
    const save = this.save();
    if (!save) return '未開書';
    const state = encounterState(save, attire.resting, save.daily.date === this.day);
    if (state !== '依地點和移動判斷') return state;
    if (this.roam.fighting) return '正在喚名';
    if (this.chaser) return '正在靠近';
    if (performance.now() < this.until) return '剛收起觀察或對話';
    return this.roam.quiet > 0 ? '暫不追趕，還要走約 ' + Math.ceil(this.roam.quiet) + ' 秒' : state;
  }
  /** 還沒有人教過這個孩子怎麼躲，而且有旅伴可以說 */
  get lesson(): boolean { const save = this.save(); return !!save && dodgeTeller(save) !== null; }
  /** 正在過來、孩子也看得到的那一隻；面對面等題目的也算 */
  get chaser(): Body | null {
    const b = this.roam.coming;
    if (b?.told) return b;
    for (const f of this.roam.bodies.values()) if (f.mood === 'face') return f;
    return null;
  }
  /** 可以找牠練習的那一隻。小龍不在就沒有，免得按了才說不行 */
  near(x: number, y: number): Settled | null { const save = this.save(); return save && !alone(save) ? practiceNear(this.homes, x, y) : null; }
  walks(x: number, y: number, wet: boolean): boolean { const f = this.land.at(x, y); return wet ? f.wet : f.pace > 0 && !f.wet; }

  arrive(why: Arrival): void { const save = this.save(); if (save && !(trial.soon && why === 'tab')) this.roam.arrive(why, rateOf(save)); }
  storied(): void { const save = this.save(); if (save) this.roam.storied(rateOf(save)); }
  /** 找夥伴練習完，輸贏、中途離開都算 */
  practised(): void { const save = this.save(); if (save) this.roam.practised(trial.soon ? 'off' : rateOf(save)); }
  /** 剛關掉觀察卡：幾秒內不開打 */
  pause(secs: number): void { this.until = performance.now() + secs * 1000; }
  /** 這一種在野外有多強。連輸以後孩子選了「小一點的」就小一點 */
  might(id: string) {
    const save = this.save()!;
    return fitted(foeById(id), save.player.grade, namedAtHome(save.progress.restored), save.daily.date === taipeiDate(new Date()) && save.daily.wild.easy);
  }
  /** 收尾。從營火邊「再試一次」的不要叫，那是同一隻 */
  finish(how: Outcome): void {
    const b = this.roam.fighting, save = this.save();
    if (!b || !save) return;
    this.loose = 0;
    if (how === 'won') {
      this.keep(save);
      const stays = this.homes.find((s) => s.id === b.kind.id && Math.hypot(s.at[0] - b.nest.home[0], s.at[1] - b.nest.home[1]) < 1);
      this.thanks.push({ id: b.kind.id, x: b.x, y: b.y, home: stays?.at ?? null });
    }
    this.roam.resolve(how, trial.soon ? 'off' : rateOf(save), save.daily.wild.lost);
  }
  /** 今天已經有人在這個家等著道謝，先不畫住下來的那一隻，免得同時有兩隻 */
  walkingHome(id: string): boolean { return this.thanks.some((t) => t.id === id && t.home); }

  draw(stage: Stage): Herd { return new Herd(this, stage); }
  kind(id: string) { const { height, kind, friend } = foeById(id); return { height, kind, name: friend }; }
  gait(id: string): Gait { return kinds.find((k) => k.id === id)?.gait ?? 'walk'; }
}
