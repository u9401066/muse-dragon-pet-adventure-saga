import { Framed, RiverLayer, shower } from './rain.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import type { Weather } from '../../engine/weather.ts';
import { spray } from './gorge.ts';
import { TerrainAudio } from '../audio-terrain.ts';
import { ridgeline } from './ridgeline.ts';
import { nearestMark, nearestPlace, nearestSpot } from '../../engine/road-interactions.ts';
import { Ripples } from '../../../assets/map/kingdom048/ripples.ts';
import { FOG } from '../../../assets/map/atlas/Mist.ts';
import { Shadows } from '../../../assets/map/route-depth/shadows.ts';
import { reliefWeight } from '../../../assets/map/route-depth/relief.ts';
/** 王國：五個大區、海岸與王畿連成一片，每區從這頭走到那頭約五分鐘（docs/world-map.md） */
import { Ferry } from './ferry.ts';
import { Halo } from './halo.ts';
import { Clouds } from './fx/clouds.ts';
import { pace } from './fx/level.ts';
import Phaser from 'phaser';
import { Trail as GroundTrail } from '../../../assets/map/atlas/Trail.ts';
import { Outdoors } from '../../../assets/map/daylight/outdoors.ts';
import { lens } from '../../../assets/maps/expedition/scale.ts';
import { onBridge } from '../../engine/bridges.ts';
import { Boarding } from '../../engine/ferry.ts';
import { follow, ontoDeck, walk } from '../../engine/kingdom-walk.ts';
import { latLon } from '../../engine/map.ts';
import { paceOf, sample, SCALE, STROLL, type Pt, type Realm } from '../../engine/realm.ts';
import { Country, type Mark, type Tale } from './country.ts';
import { Detour } from './detour.ts';
import { ABOVE_DECK, boots, deck, emit, hold, mayPass, stick, type PlaceMark, type SpotMark } from './link.ts';
import type { Art, Ground } from './land.ts';
import { Blank, CYCLE, Pace, Party } from './walker.ts';
import type { Wilds } from '../roaming.ts';
import type { Herd } from './herd.ts';

const S = SCALE;
const NAMES: Record<string, string> = { '=': '王國大道', b: '航線', '.': '原野', t: '森林' };
/** 五區與王畿的風：雪、林間的光點、草屑、落葉、海風、花瓣。[顏色, 橫風, 落速, 大小] */
const AIR: readonly (readonly [number, number, number, number])[] = [[0xffffff, 14, 30, 1.7], [0xf3f28e, 8, -3, 1.4], [0xffebbf, 90, 9, 1.6], [0xdfa346, 40, 13, 1.8], [0xf8f4df, 26, 10, 1.3], [0xfbe3b4, 22, 11, 1.5]];

export interface KingdomInit { realm: Realm; art: Art; first?: Ground | undefined; at: [number, number]; walked: [number, number][]; places: PlaceMark[]; tales: () => readonly Tale[]; /** 大道旁的痕跡 */ marks: readonly Mark[]; /** 野外的失名者。那一包還在下載時是 null，到了才畫，地圖不等它 */ wild?: () => Wilds | null; big: number; dpr: number; still: boolean }

export class KingdomScene extends Phaser.Scene {
  private d!: KingdomInit;
  private party!: Party;
  private groundTrail: GroundTrail | null = null;
  private shadows!: Shadows;
  private country!: Country;
  private daylight!: Outdoors;
  private pace = new Pace();
  private ferry!: Ferry;
  private blank!: Blank;
  private lastRipple = -Infinity;
  /** 雨絲和飛絮上次畫到哪一刻、哪一塊 */
  private aired = 0;
  private framed = new Framed();
  private river!: RiverLayer;
  private ripples = new Ripples();
  private terrainAudio = new TerrainAudio();
  /** 腳下的天氣：雨絲、水聲、飛絮、雲影看同一份 */
  private sky!: Weather;
  /** 在時間停住的地方待了多久。飛絮從停住的地方接著飄 */
  private halted = 0;
  private clock = 0;
  private shimmer!: Phaser.GameObjects.Graphics;
  private air!: Phaser.GameObjects.Graphics;
  private ridges!: ReturnType<typeof ridgeline>;
  private clouds: Clouds | null = null;
  private biome = 5;
  private near: PlaceMark | null = null;
  private spot = -1;
  private mark: string | null = null;
  /** 能進去、能停下來看的地方 */
  private roadside!: Halo;
  private halos: { at: readonly [number, number]; halo: Halo; state: number }[] = [];
  private tick = 0;
  private stuck = 0;
  private stalled = 0;
  private corners = 0;
  private stepped = 0;
  /** 沿路走：還沒走完的路點 */
  private path: Pt[] = [];
  /** 沿路走的終點，和還有幾秒會到 */
  private goal: Pt | null = null;
  private left = Infinity;
  /** 帶路時閃躲失名者 */
  private detour = new Detour();
  private herd: Herd | null = null;
  private boarding!: Boarding;
  private greeted = new Set<number>();
  constructor() { super('kingdom'); }

  create(data: KingdomInit): void {
    this.terrainAudio.bind(this.events);
    this.boarding = new Boarding(text=>emit('hint',text));
    this.d = data; this.near = null; this.spot = -1; this.mark = null; this.path = []; this.goal = null; this.detour.drop(); this.herd = null; this.greeted.clear(); this.stuck = 0; this.tick = 999;
    const { realm, still } = data, [W, H] = realm.k.size, cam = this.cameras.main;
    let [x, y] = realm.settle(...data.at);
    cam.setBackgroundColor('#22748a').setBounds(0, 0, W * S, H * S);
    const fit = () => cam.setZoom(data.dpr * lens(cam.width / data.dpr, cam.height / data.dpr)); fit();
    this.scale.on('resize', fit); this.events.once('shutdown', () => { this.scale.off('resize', fit); this.path = []; this.detour.drop(); emit('guiding', false); });
    this.party = new Party(this, x * S, y * S, 64, still, data.big);
    this.daylight = new Outdoors(this, still, this.party);
    this.shadows = new Shadows(this, () => this.daylight.light);
    for (const body of [this.party.hero, this.party.dragon, this.party.guide]) this.shadows.track(body, 'team');
    this.country = new Country(this, realm, data.art, data.tales, data.marks, still, data.dpr, this.party, this.shadows, data.first);
    const paths = this.country.paths;
    [x, y] = paths.restore([x, y]);
    this.party.constrain = follow(realm, paths, this.party);
    const restored = { x: x * S, y: y * S };
    ontoDeck(realm, restored);
    const dx = restored.x - this.party.x, dy = restored.y - this.party.y;
    for (const p of [this.party, this.party.hero, this.party.guide, this.party.dragon]) { p.x += dx; p.y += dy; }
    this.groundTrail = still ? null : new GroundTrail(this, this.party.x, this.party.y, CYCLE.hero / 2, realm);
    this.party.lift = this.country.relief.lift;
    if (this.groundTrail) this.groundTrail.lift = this.party.lift;
    this.party.interest = () => this.country.interest(this.party.dragon);
    this.lastRipple = -Infinity;
    this.shimmer = this.add.graphics().setDepth(-8);
    this.river = new RiverLayer(this.shimmer,sun,this.party,still);
    this.air = this.add.graphics().setDepth(89980).setScrollFactor(1);
    this.ridges = ridgeline(this,realm,data.art,still);
    this.clouds = still ? null : Clouds.make(this, 89985);
    this.ferry = new Ferry(this, this.party, still, realm);
    // 所有見聞共用一圈提示，走到附近才在圖的腳點亮起。
    this.roadside = new Halo(this, 'folk', 48, still);
    this.roadside.update(0, 0, 0, false, false, 0);
    this.halos = [...data.places.flatMap((q) => [q.at, ...(q.isle ? [q.isle] : [])].map((at) => ({ at, wide: 92, kind: 'door' as const }))), ...realm.spots.map((s) => ({ at: s.at, wide: 64, kind: 'folk' as const })), ...data.marks.filter(m => !m.view).map((m) => ({ at: m.at, wide: 56, kind: 'folk' as const }))].map(({ at, wide, kind }) => ({ at, state: -1, halo: new Halo(this, kind, wide, still) }));
    this.blank = new Blank(this, 'kingdom-blank', W * S, H * S, FOG, 0.62);
    this.blank.image.setDepth(89990);
    // 舊存檔的足跡隔得比較開，讀檔時擦大一點，走過的路才連得起來
    for (const [a, b] of data.walked) this.blank.wipe(a * S, b * S, 14 * S * (1 + boots.sight), true, false);
    this.blank.wipe(x * S, y * S, 11 * S * (1 + boots.sight), true);
    emit('guiding', false);
    cam.startFollow(this.party, false, 0.14, 0.14, 0, 24); this.compose(true);
    this.country.stream(this.party.x - cam.followOffset.x, this.party.y - cam.followOffset.y, cam.width / cam.zoom, cam.height / cam.zoom);
    data.first?.finishEntry();
    this.ferry.moveTo(this.party.x, this.party.y, 16, hold.on, realm.ground(x, y) === 'b', this.time.now);
  }

  private compose(first: boolean) {
    const cam = this.cameras.main, { dpr } = this.d;
    const { x, y } = this.party;
    const w = cam.width / dpr, h = cam.height / dpr, { zoom, dx, dy: down } = this.country.camera(x, y, w, h);
    // 最底下是旅伴與按鈕的一條列，上面還有行動按鈕：主角的腳不可以低於它們
    const dy = Math.min(down, (h / 2 - deck.height - ABOVE_DECK) / zoom);
    if (dpr * zoom < cam.zoom - .015) this.tick = 999;
    cam.setZoom(dpr * zoom).setFollowOffset(dx, dy);
    if (first) cam.centerOn(x - dx, y - dy);
  }

  /** 沿著路走到一個地方；搖桿一推就取消 */
  walkTo(to: Pt): boolean {
    const { realm } = this.d, here: Pt = [this.party.x / S, this.party.y / S];
    this.country.paths.release(); this.stalled = 0;
    this.path = realm.route(here, to).filter((_, i) => i % 2 === 0);
    if (this.path.length) {
      this.path.push(to);
      this.path = this.country.paths.join(here, this.path);
      this.corners = this.country.paths.turns;
      if (!this.path.length) emit('hint', '前面有房子，繞到路旁再按「沿路走」。');
    }
    // 腳邊的故事已經看見了，不必一出發就停
    realm.spots.forEach((s, i) => { if (Math.hypot(s.mouth[0] - here[0], s.mouth[1] - here[1]) < 3) this.greeted.add(i); });
    this.goal = this.path.length ? to : null; this.detour.drop(); this.left = this.path.length ? this.remaining(...here) : Infinity;
    emit('guiding', this.path.length > 0);
    return this.path.length > 0;
  }
  /** 沿著路點還要走幾秒 */
  private remaining(x: number, y: number): number {
    let sum = 0;
    for (const [a, b] of this.path) { sum += Math.hypot(a - x, b - y); x = a; y = b; }
    return (sum * S) / (STROLL * (1 + boots.pace));
  }
  /** 沿路走的時候推了搖桿：平常就不帶了；有一隻正在過來，先換手，放手一下再接回去（detour.ts） */
  private guide(dt: number, pushed: boolean): void {
    const to = this.goal, turn = this.detour.step(dt, { pushed, guiding: this.path.length > 0, chased: !!this.herd?.chased, to, held: hold.on }, (at) => this.walkTo(at));
    if (turn === 'swap') this.path = [];
    // 規則已經收掉了，這裡把路點清掉、跟畫面說
    if (turn === 'halt') this.halt();
    if (turn === 'again') { this.goal = to; emit('guiding', true); }
    if (turn === 'lost') emit('hint', '前面走不過去，換一條路。');
  }
  /** 讀完一則故事，換上打勾的牌子 */
  relabel(): void { this.country.relabel(); }
  halt(): void { if (this.path.length || this.detour.on) { this.path = []; this.detour.drop(); emit('guiding', false); } }

  private steer(): { x: number; y: number } {
    const here = [this.party.x / S, this.party.y / S] as const;
    while (this.path.length && Math.hypot(this.path[0]![0] - here[0], this.path[0]![1] - here[1]) < (this.corners > 0 ? .18 : .55)) { this.path.shift(); if (this.corners > 0) this.corners--; }
    const to = this.path[0];
    if (!to) { emit('guiding', false); return { x: 0, y: 0 }; }
    const { realm, tales } = this.d, i = realm.spots.findIndex((s, n) => !this.greeted.has(n) && Math.hypot(s.mouth[0] - here[0], s.mouth[1] - here[1]) < 1.1);
    if (i >= 0) {
      this.greeted.add(i); const s = realm.spots[i]!, tale = tales().find((t) => t.region === s.region && t.fork === s.fork);
      if (tale && !tale.done) { this.halt(); emit('hint', '小路那頭好像有人。要過去看看，還是繼續趕路？'); return { x: 0, y: 0 }; }
    }
    const d = Math.hypot(to[0] - here[0], to[1] - here[1]) || 1; return { x: (to[0] - here[0]) / d, y: (to[1] - here[1]) / d };
  }
  /** 一直往走不過去的地方推，就說明被什麼擋住 */
  private feel(dt: number, went: number, want: number, x: number, y: number): void {
    const push = Math.hypot(stick.x, stick.y);
    if (push < 0.5 || hold.on || went > want * 0.25) { this.stuck = 0; return; }
    const before = this.stuck; this.stuck += dt;
    if (before >= 350 || this.stuck < 350) return;
    if (this.country.paths.against(x, y, stick.x, stick.y)) return emit('hint', '前面是牆，沿著屋邊繞到門口吧。');
    for (let i = 1; i <= 8; i++) { const g = this.d.realm.ground(x + (stick.x / push) * i * 0.2, y + (stick.y / push) * i * 0.2); if (!paceOf(g)) return emit('blocked', g); }
  }
  override update(time: number, delta: number): void {
    const { realm, still } = this.d, dt = Math.min(delta, 50), x = this.party.x / S, y = this.party.y / S, pushed = Math.hypot(stick.x, stick.y) > 0.12;
    if (hold.on) this.pace.stop();
    this.guide(dt, pushed);
    const paths = this.country.paths;
    if (hold.on) paths.release();
    const assist = hold.on || this.path.length ? null : paths.assist(x, y, stick);
    if (assist) this.pace.stop();
    const want = hold.on ? { x: 0, y: 0 } : this.path.length ? this.steer() : stick;
    const go = assist ?? (still || this.path.length ? want : this.pace.toward(want.x, want.y, dt));
    const v = hold.on ? 0 : (STROLL * (1 + boots.pace) * dt) / 1000 / S;
    const p = walk(realm, paths, this.party, go.x * v, go.y * v, mayPass, hold.on ? undefined : { boarding: this.boarding, pushing: pushed, goal: this.path.at(-1) }), { offer } = p;
    if (p.barred) { this.halt(); this.pace.stop(); paths.release(); }
    if (p.entered) emit('hint', p.entered.gate.name);
    const sky = this.sky = skyAt(sun, p.x, p.y);
    if (sky.still) this.halted += time - this.clock;
    this.clock = time;
    // 時間停住的地方，風聲水聲都沒有
    this.terrainAudio.update(time,realm,p.x,p.y,hold.on || document.hidden || sky.still,this.river.water,sky.rain);
    const went = Math.hypot(p.x - x, p.y - y);
    if (!assist && !this.path.length) this.feel(dt, went, v * Math.hypot(go.x, go.y), x, y);
    else this.stuck = 0;
    if (offer) {
      const remaining = this.path;
      this.halt(); this.pace.stop(); paths.release();
      emit('ferry', { ...offer, choose: board => {
        offer.choose(board);
        if (board && remaining.length) { this.path = remaining; emit('guiding', true); }
      } });
    }
    // 沿路走時若被卡住，就停下來讓孩子自己走
    if (!hold.on && (this.path.length || assist) && (go.x || go.y) && went < v * 0.05) {
      if ((this.stalled += dt) > 900) { this.stalled = 0; this.halt(); paths.release(); }
    } else this.stalled = 0;
    this.shadows.strength = reliefWeight(realm, p.x * S, p.y * S);
    this.party.ringStrength = 1 - .62 * this.shadows.strength;
    this.herd ??= this.d.wild?.()?.draw({ scene: this, still, lift: this.country.relief.lift, watch: this.country.watch, dpr: this.d.dpr }) ?? null;
    this.herd?.update({ x: p.x, y: p.y, dt: delta, held: hold.on || document.hidden, guided: this.path.length > 0, left: this.left, sky });
    const ground = realm.ground(p.x, p.y), sea = ground === 'b';
    this.ferry.moveTo(p.x * S, p.y * S, dt, hold.on, sea, time);
    this.compose(false);
    this.daylight.update(delta, this.party, hold.on);
    this.ridges(dt,hold.on);
    this.clouds?.update(dt, hold.on || sky.still, this.daylight.light);
    this.groundTrail?.update(this.party.x, this.party.y, ground, dt);
    if (!sea && (this.stepped += went * S) > CYCLE.hero / 2) { this.stepped %= CYCLE.hero / 2; emit('step', onBridge(realm,p.x*S,p.y*S)?.gate.material ?? (ground === '=' ? 'stone' : 'grass')); }
    if (sea) this.stepped = 0;
    // 王國光圈只有門口與居民兩種，沒有任務光圈的脈動。只在跨過距離門檻時更新。
    for (const marker of this.halos) {
      const [a, b] = marker.at, dx = a - p.x, dy = b - p.y;
      const far = Math.abs(dx) >= 90 || Math.abs(dy) >= 90 ? Infinity : Math.hypot(dx, dy);
      const state = far < 2 ? 2 : far < 90 ? 1 : 0;
      if (state === marker.state) continue;
      marker.state = state;
      marker.halo.update(a * S, b * S, b * S - 40, state === 2, state > 0, time);
    }
    this.country.update(time, this.party, this.halted);
    this.blank.wipe(this.party.x, this.party.y, 11 * S * (1 + boots.sight));
    // 讀故事時停在原來那一刻；手機轉向了，照新的範圍補畫
    const moved = this.framed.moved(this.cameras.main.worldView);
    if (!hold.on && !document.hidden) this.breathe(this.aired = time);
    else if (moved) { this.lastRipple = -Infinity; this.breathe(this.aired); }
    if ((this.tick += dt) < 140) return;
    this.tick = 0;
    this.left = this.path.length ? this.remaining(p.x, p.y) : Infinity;
    const cam = this.cameras.main;
    this.country.stream(this.party.x - cam.followOffset.x, this.party.y - cam.followOffset.y, cam.width / cam.zoom, cam.height / cam.zoom);
    this.biome = realm.biomeAt(p.x, p.y, 0.5);
    const found = nearestPlace(this.d.places, p.x, p.y, this.country.paths);
    if (found !== this.near) emit('place', (this.near = found));
    const spot = nearestSpot(realm.spots, p.x, p.y);
    if (spot !== this.spot) { this.spot = spot; const s = realm.spots[spot]; emit('spot', s ? ({ region: s.region, fork: s.fork } satisfies SpotMark) : null); }
    // 靠近支線本身就讓出按鈕，避免鐘架的見聞擋住奧拉的故事。
    const fork = realm.spots[spot];
    const hit = found ? undefined : nearestMark(this.d.marks, p.x, p.y, this.path.length ? undefined : fork?.at);
    const mark = hit?.id ?? (found || fork || sea ? null : this.country.fieldEvent(p.x,p.y) ?? null), art = hit?.view?.at;
    this.roadside.update((art?.[0] ?? 0) * S, (art?.[1] ?? 0) * S, (art?.[1] ?? 0) * S - 40, true, !!art, time);
    if (mark !== this.mark) emit('mark', (this.mark = mark));
    emit('travel', { ...latLon(realm.k, [p.x, p.y]), terrain: NAMES[ground] ?? '岸邊', at: [p.x, p.y] });
    emit('fps', this.game.loop.actualFps); pace(this.game.loop.actualFps);
  }

  /** 水面的短波與空中的飛絮：以世界座標取樣，鏡頭移動時不會跟著跑 */
  private breathe(time: number): void {
    const view = this.cameras.main.worldView, { realm, still } = this.d, t = still ? 0 : time / 1000;
    // 減少動態時只在巡查圖塊時補上靜態水色，不讓浪、雨絲或飛絮移動。
    if (time-this.lastRipple >= (still ? 140 : 1000/24)) {
      this.lastRipple = time;
      const g = this.shimmer.clear();
      this.river.reset();
      this.ripples.draw(realm, view, t, (x, y, w, wave) => {
        g.lineStyle(1.6, 0xeafffb, 0.44 * wave).beginPath().arc(x, y, w, Math.PI * 1.27, Math.PI * 1.73).strokePath();
      }, this.river.crest, this.river);
      if (!still && !this.sky.still) spray(g,realm,view,t);
    }
    if (still) return;
    const a = this.air.clear();
    if (this.sky.rain > .01) return shower(a,view,t,this.sky.rain);
    const fly = t - this.halted / 1000;
    const [color, wind, fall, size] = AIR[this.biome]!, W = view.width + 20, H = view.height + 20, wrap = (v: number, from: number, len: number) => v - Math.floor((v - from) / len) * len;
    for (let i = 0; i < 26; i++) {
      const p = sample(i, 3, 9) * 100, deep = 0.6 + sample(i, 3, 11) * 0.7, x = wrap(sample(i, 3, 41) * 4423 + deep * fly * wind + Math.sin(fly + p) * 10, view.x - 10, W), y = wrap(sample(i, 3, 72) * 3523 + deep * fly * fall + Math.cos(p + fly * 0.7) * 6, view.y - 10, H);
      a.fillStyle(color, 0.5 + 0.3 * Math.sin(p + fly * 1.8)).fillCircle(x, y, size * deep);
    }
  }
}
