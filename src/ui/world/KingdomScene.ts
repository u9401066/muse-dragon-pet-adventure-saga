import { HabitatSigns } from './habitat-signs.ts';
import { waterAtTerraces } from '../../../assets/maps/route-land/fields.ts';
import { clipScenery } from '../../../assets/maps/turns/frustum.ts';
import { alternative, formsFor } from '../../../assets/maps/grounding/community.ts';
import { UNDER } from '../../../assets/maps/grounding/forest.ts';
import { lowPlant } from '../../../assets/maps/turns/roadside.ts';
import { flush, inSlices } from '../../../assets/runtime/slices.ts';
import { groundKeys } from '../../../assets/map/kingdom048/draft.ts';
import { CAST } from '../../../assets/map/route-depth/thin.ts';
import { sheet as watchSheet } from '../../../assets/map/watch050/layout.ts';
import { terraceUrl } from '../../../assets/map/watch050/terrace.ts';
import { canopy, sweep } from '../../../assets/maps/turns/window.ts';
import { Framed, RiverLayer } from './rain.ts';
import { gustOf, LAYER, Skies, type Look, type Spot } from './skies.ts';
import { hillAt } from './town-sky.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import type { Term } from '../../../assets/map/daylight/calendar.ts';
import type { Weather } from '../../engine/weather.ts';
import { spray } from './gorge.ts';
import { TerrainAudio } from '../audio-terrain.ts';
import { ridgeline } from './ridgeline.ts';
import { glimpseId } from '../road/glimpses.ts';
import { nearestMark, nearestPlace, forkRange, indexMarks } from '../../engine/road-interactions.ts';
import { Ripples } from '../../../assets/map/kingdom048/ripples.ts';
import { FOG } from '../../../assets/map/atlas/Mist.ts';
import { Shadows } from '../../../assets/map/route-depth/shadows.ts';
import { reliefWeight } from '../../../assets/map/route-depth/relief.ts';
/** 王國：五個大區、海岸與王畿連成一片，每區從這頭走到那頭約五分鐘（docs/world-map.md） */
import { Ferry } from './ferry.ts';
import { Halo } from './halo.ts';
import { Clouds } from './fx/clouds.ts';
import { pace } from './fx/level.ts';
import { Motes } from './fx/motes.ts';
import { Leaflight } from './fx/leaflight.ts';
import Phaser from 'phaser';
import { Trail as GroundTrail } from '../../../assets/map/atlas/Trail.ts';
import { Outdoors } from '../../../assets/map/daylight/outdoors.ts';
import { groundDensity, lens } from '../../../assets/maps/expedition/scale.ts';
import { onBridge } from '../../engine/bridges.ts';
import { Boarding } from '../../engine/ferry.ts';
import { finalRadius, follow, leftRoute, leftStick, ontoDeck, walk } from '../../engine/kingdom-walk.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { latLon } from '../../engine/map.ts';
import { offRoad, wayfinding, wayHint, type Way } from '../../engine/foot.ts';
import { paceOf, sample, SCALE, STROLL, type Pt, type Realm } from '../../engine/realm.ts';
import { Country, landArt, type Mark, type Tale } from './country.ts';
import { Detour } from './detour.ts';
import { ABOVE_DECK, boots, deck, emit, hold, mayPass, stick, type PlaceMark, type SpotMark } from './link.ts';
import { district } from './district.ts';
import { animalArt } from './fauna.ts';
import { LAND_ART } from './land-art.ts';
import { TILE, type Art } from './land.ts';
import { loadSheet } from './sheet.ts';
import { winterCrown } from './vegetation.ts';
import { fixturePicture, nursery, Stock, survey, tallOf, wayside, type Fixture, type Survey } from './survey.ts';
import { Blank, CYCLE, Pace, Party } from './walker.ts';
import type { Wilds } from '../roaming.ts';
import type { Herd } from './herd.ts';
import { SheetQueue } from './roam-walk.ts';
import { trail } from './frame-trail.ts';

const S = SCALE;
const HEIGHT = { at: habitatElevation, unit: S };
const NAMES: Record<string, string> = { '=': '王國大道', b: '航線', '.': '原野', t: '森林' };
/** 五區與王畿的風：雪、林間的光點、草屑、落葉、海風、花瓣。[顏色, 橫風, 落速, 大小] */
const AIR: readonly (readonly [number, number, number, number])[] = [[0xffffff, 14, 30, 1.7], [0xf3f28e, 8, -3, 1.4], [0xffebbf, 90, 9, 1.6], [0xdfa346, 40, 13, 1.8], [0xf8f4df, 26, 10, 1.3], [0xfbe3b4, 22, 11, 1.5]];

export interface KingdomInit { realm: Realm; art: Art; /** 故事走到哪一季。開存檔時畫面還沒換上，備料要先照它畫作物 */ term?: Term | undefined; at: [number, number]; walked: [number, number][]; places: PlaceMark[]; tales: () => readonly Tale[]; /** 大道旁的痕跡 */ marks: readonly Mark[]; /** 野外的失名者。那一包還在下載時是 null，到了才畫，地圖不等它 */ wild?: () => Wilds | null; big: number; dpr: number; still: boolean }

/** 鏡頭離人多遠、放多大。最底下是旅伴與按鈕的一條列，上面還有行動按鈕：主角的腳不可以低於它們 */
function aim(plan: Survey, x: number, y: number, w: number, h: number) {
  const { zoom, dx, dy } = plan.camera(x, y, w, h);
  return { zoom, dx, dy: Math.min(dy, (h / 2 - deck.height - ABOVE_DECK) / zoom) };
}

/** 立牌有沒有碰到這個範圍 */
const seen = (f: Fixture, box: ReturnType<typeof sweep>): boolean => { const half = (f.gate?.width ?? f.width ?? 144) / 2; return f.x + half > box.left && f.x - half < box.right && f.y > box.top && f.y - tallOf(f) < box.bottom; };
/** 這一趟的勘地。備料和進場都從這裡拿，算出來才會是同一份 */
function planOf({ realm, art, at, dpr }: KingdomInit): Survey {
  const memory = typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory;
  return survey(realm, art, district(...realm.settle(...at)), groundDensity(dpr, memory));
}

export class KingdomScene extends Phaser.Scene {
  private readonly stock = new Stock();
  /** 第幾次備料。又換了目的地，前一次就停手 */
  private turn = 0;
  /** 放掉先備好、結果沒走上去的那一份 */
  forget(): void { this.turn++; this.stock.clear(this.textures); }
  /** 看得到的地標，正在背景下載、解開 */
  private pictures: Promise<unknown> = Promise.resolve();
  /** 第一眼看到的範圍。人站在哪裡、鏡頭怎麼擺，和進場時算的一樣 */
  private frame({ realm, at, dpr }: KingdomInit, plan: Survey) {
    const [x, y] = realm.settle(...at).map((n) => n * S) as [number, number], w = this.scale.width / dpr, h = this.scale.height / dpr;
    const { zoom, dx, dy } = aim(plan, x, y, w, h);
    return [x - dx, y - dy, w / zoom, h / zoom] as const;
  }
  /** 遮幕還沒蓋上，舊畫面也停著，一次可以做長一點。讓出時排到隊伍後面：下載的圖也要在主執行緒收件，不能一直插在它前面 */
  private steadily(work: Iterator<unknown>): Promise<boolean> {
    const { turn } = this;
    return inSlices(work, () => turn === this.turn, { budget: 16, pause: () => new Promise<void>((ok) => setTimeout(ok, 0)) });
  }
  /** 大地圖還開著：眼前的貼圖等一下會跟著舊場景收掉，要另外備一份 */
  private get open(): boolean { return this.scene.isActive() || this.scene.isSleeping(); }
  /** 走上大地圖以前，先畫好第一眼看得到的地磚，地標的圖同時在背景解好。畫地面的圖到了就能動筆，不等樹石 */
  async floor(data: KingdomInit): Promise<void> {
    this.forget();
    const { stock, textures, turn } = this, plan = stock.plan = planOf(data), term = stock.term = 'term' in data ? data.term : sun.term, [x, y, w, h] = this.frame(data, plan);
    stock.startGround();
    const fixtures = [...plan.fixtures, ...wayside(data.marks)], box = sweep(x, y, w, h);
    const { open } = this;
    const fetch = async (id: string, url: string, cast: number) => { if (!open && textures.exists(id)) return; const img = await loadSheet(url, cast).catch(() => null); if (img && turn === this.turn) stock.art.set(id, img); };
    const near = fixtures.filter((f) => seen(f, box));
    // 和樹石共用原圖的（樟樹、木料、巨木）已經在抓了，到齊以後由 ahead 一起放進來
    const files = new Map<string, string>();
    for (const f of near) {
      const { id, url, source } = fixturePicture(f, term);
      if (!source || !LAND_ART.includes(source)) files.set(id, url);
    }
    this.pictures = Promise.all([...Array.from(files, ([id, url]) => fetch(id, url, CAST)), ...(near.some((f) => f.key === 'relief-castle') ? [fetch(watchSheet, terraceUrl, 500)] : [])]);
    await this.steadily((function* () {
      for (const key of groundKeys(x, y, w, h, 80, TILE)) {
        const [i, j] = key.split('/').map(Number) as [number, number], soil = yield* plan.ground.layers(i, j, true, term);
        if (!stock.sameGround()) return;
        flush(soil); yield;
        const sheet = plan.relief.project(soil, i, j);
        flush(sheet); stock.soil.set(key, { soil, sheet }); yield;
      }
    })());
  }
  /** 再把樹排好，第一眼看得到的那幾種樹石先放進來，換場時一張張搬。地標的圖還在路上最多再等 200 毫秒，到了再淡出來；不讓孩子乾等 */
  async ahead(data: KingdomInit): Promise<void> {
    const { textures, stock, open } = this, { plan } = stock;
    if (!plan) return;
    if (!stock.sameGround()) return;
    const fixtures = [...plan.fixtures, ...wayside(data.marks)], box = sweep(...this.frame(data, plan));
    const lend = (key: string, low: boolean) => { const id = (low ? UNDER : 'land-') + key, img = data.art[key]; if (img?.naturalWidth && (open || !textures.exists(id))) stock.art.set(id, img); };
    const tree = (g: { key: string; x: number; y: number }, low = false) => {
      const winter = winterCrown(g.key, g.x, g.y, stock.term);
      if (winter) void landArt.tree(winter);
      lend(winter ?? g.key, low);
    };
    await this.steadily((function* () {
      yield* nursery(textures, data.art, plan.ground);
      for (const key of canopy(box, plan.span, TILE)) {
        const plants=plan.sow(key,fixtures), picks=formsFor(plants,stock.term,TILE);
        for (const g of plants) {
          if (animalArt[g.key]) continue;
          const pick=picks.get(g);
          // 榕樹先借整株備圖，再由近景佇列合成，不預載不會掛上去的另一款整樹。
          const form=g.key!=='banyan' && pick && alternative(g.key,stock.term,winterCrown(g.key,g.x,g.y,stock.term),pick.slot);
          if (!form) tree(g,lowPlant(g.key));
          else {
            void landArt.tree(form);
            lend(form,false);
          }
        }
        yield;
      }
      for (const f of fixtures) if (LAND_ART.includes(f.key) && seen(f, box) && fixturePicture(f, stock.term).source) tree(f);
    })());
    await Promise.race([this.pictures, new Promise((ok) => setTimeout(ok, 200))]);
  }
  /** 把備好的搬進顯示卡，一次一張 */
  async hang(data: KingdomInit): Promise<void> {
    const { stock, textures, turn } = this;
    if (stock.plan) await inSlices(stock.hang(textures, [...stock.plan.fixtures, ...wayside(data.marks)]), () => turn === this.turn);
  }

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
  private skies!: Skies;
  /** 走近城門時鏡頭會拉遠；這是沒有拉遠時的縮放 */
  private wide = 1;
  /** 飛絮上次畫到哪一刻、哪一塊 */
  private aired = 0;
  private framed = new Framed();
  private motes = new Motes();
  private sunflecks = new Leaflight();
  private signs = new HabitatSigns();
  private litter!: Phaser.GameObjects.Graphics;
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
  private nearby!: ReturnType<typeof indexMarks<Mark>>;
  private spot = -1;
  private mark: string | null = null;
  /** 能進去、能停下來看的地方 */
  private roadside!: Halo;
  private halos: { at: readonly [number, number]; halo: Halo; state: number }[] = [];
  private tick = 0;
  private stuck = 0;
  private stalled = 0;
  private arrival = .55;
  private progress: {target:Pt; closest:number; waited:number}|undefined;
  private corners = 0;
  /** 沿路走：還沒走完的路點 */
  private path: Pt[] = [];
  /** 正在找的路：一格畫面算一點，算好才出發 */
  private plan: { to: Pt; work: Generator<void, Way> } | null = null;
  /** 沿路走的終點，和還有幾秒會到 */
  private goal: Pt | null = null;
  private left = Infinity;
  /** 帶路時閃躲失名者 */
  private detour = new Detour();
  private herd: Herd | null = null;
  private readonly sheets = new SheetQueue();
  private boarding!: Boarding;
  private greeted = new Set<number>();
  constructor() { super('kingdom'); }

  create(data: KingdomInit): void {
    clipScenery(this);
    this.terrainAudio.bind(this.events);
    this.boarding = new Boarding(text=>emit('hint',text));
    this.nearby = indexMarks(data.marks);
    this.d = data; this.near = null; this.spot = -1; this.mark = null; this.path = []; this.plan = null; this.goal = null; this.detour.drop(); this.herd = null; this.greeted.clear(); this.stuck = 0; this.tick = 999;
    const { realm, still } = data, [W, H] = realm.k.size, cam = this.cameras.main;
    let [x, y] = realm.settle(...data.at);
    cam.setBackgroundColor('#22748a').setBounds(0, 0, W * S, H * S);
    const fit = () => cam.setZoom(this.wide = data.dpr * lens(cam.width / data.dpr, cam.height / data.dpr)); fit();
    this.scale.on('resize', fit); this.events.once('shutdown', () => { this.scale.off('resize', fit); this.path = []; this.plan = null; this.detour.drop(); emit('guiding', false); });
    this.party = new Party(this, x * S, y * S, 64, still, data.big);
    this.daylight = new Outdoors(this, still, this.party);
    this.shadows = new Shadows(this, () => this.daylight.light);
    for (const body of [this.party.hero, this.party.dragon, this.party.guide]) this.shadows.track(body, 'team');
    this.country = new Country(this, realm, planOf(data), data.tales, data.marks, still, data.dpr, this.party, this.shadows, this.stock);
    this.daylight.scenery = this.country.scenery;
    this.turn++;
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
    this.sunflecks = new Leaflight();
    this.litter = this.add.graphics().setDepth(-4);
    this.air = this.add.graphics().setDepth(89980).setScrollFactor(1);
    this.skies = new Skies(this, still, LAYER.kingdom);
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
    this.country.settled();
    this.ferry.moveTo(this.party.x, this.party.y, 16, hold.on, realm.ground(x, y) === 'b', this.time.now);
  }

  private compose(first: boolean) {
    const cam = this.cameras.main, { dpr } = this.d;
    const { x, y } = this.party;
    const w = cam.width / dpr, h = cam.height / dpr, { zoom, dx, dy } = aim(this.country.plan, x, y, w, h);
    if (dpr * zoom < cam.zoom - .015) this.tick = 999;
    cam.setZoom(dpr * zoom).setFollowOffset(dx, dy);
    if (first) cam.centerOn(x - dx, y - dy);
  }

  /** 沿著路走到一個地方；搖桿一推就取消 */
  walkTo(to: Pt): boolean {
    const { realm } = this.d, here: Pt = [this.party.x / S, this.party.y / S];
    this.country.paths.release(); this.stalled = 0;
    // 要去的地方或現在站的地方不在路上，或兩邊的路接不起來，就要穿過原野（engine/foot.ts）。一口氣算完，手機會停住一兩秒
    this.path = []; this.plan = offRoad(realm, to) || offRoad(realm, here) || !realm.route(here, to).length ? { to, work: wayfinding(realm, here, to) } : null;
    if (!this.plan) return this.setOff(here, to);
    this.goal = to; this.detour.drop(); emit('guiding', true);
    return true;
  }
  /** 找路一格畫面算幾毫秒，找到就出發。畫面慢的手機多算一點，才不會站著等太久 */
  private think(): void {
    if (!this.plan) return;
    const { to, work } = this.plan, until = performance.now() + Math.max(12, Math.min(60, this.game.loop.rawDelta * .5));
    do {
      const step = work.next();
      if (!step.done) continue;
      this.plan = null;
      const say = wayHint(this.d.realm.k.geo, [this.party.x / S, this.party.y / S], step.value);
      if (say) emit('hint', say);
      this.setOff([this.party.x / S, this.party.y / S], to, step.value);
      return;
    } while (performance.now() < until);
  }
  private setOff(here: Pt, to: Pt, foot?: Way): boolean {
    const { realm } = this.d;
    this.path = foot?.path ?? realm.route(here, to).filter((_, i) => i % 2 === 0);
    if (this.path.length) {
      if (!foot) this.path.push(to);
      if (foot?.whole === false) emit('hint', '那裡隔著水或山壁，先帶你到最近的路邊。');
      this.path = this.country.paths.join(here, this.path);
      this.corners = this.country.paths.turns;
      this.path = leftRoute(realm, this.country.paths, this.path, this.corners);
      if (!this.path.length) emit('hint', '前面有房子，繞到路旁再按「沿路走」。');
    }
    // 腳邊的故事已經看見了，不必一出發就停
    realm.spots.forEach((s, i) => { if (Math.hypot(s.mouth[0] - here[0], s.mouth[1] - here[1]) < 3) this.greeted.add(i); });
    this.goal = this.path.length ? to : null; this.detour.drop(); this.left = this.path.length ? this.remaining(...here) : Infinity;
    this.arrival = this.path.length ? finalRadius(to, this.path.at(-1)!, this.d.marks) : .55;
    this.progress = undefined;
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
    const to = this.goal, turn = this.detour.step(dt, { pushed, guiding: this.path.length > 0 || !!this.plan, chased: !!this.herd?.chased, to, held: hold.on }, (at) => this.walkTo(at));
    if (turn === 'swap') { this.path = []; this.plan = null; }
    // 規則已經收掉了，這裡把路點清掉、跟畫面說
    if (turn === 'halt') this.halt();
    if (turn === 'again') { this.goal = to; emit('guiding', true); }
    if (turn === 'lost') emit('hint', '前面走不過去，換一條路。');
  }
  /** 讀完一則故事，換上打勾的牌子 */
  relabel(): void { this.country.relabel(); }
  halt(): void { if (this.path.length || this.plan || this.detour.on) { this.path = []; this.plan = null; this.detour.drop(); emit('guiding', false); } }

  private steer(dt:number): { x: number; y: number } {
    const here = [this.party.x / S, this.party.y / S] as const;
    while (this.path.length && Math.hypot(this.path[0]![0] - here[0], this.path[0]![1] - here[1]) < (this.corners > 0 ? .18 : this.path.length === 1 ? this.arrival : .55)) { this.path.shift(); if (this.corners > 0) this.corners--; }
    const to = this.path[0];
    if (!to) { emit('guiding', false); emit('came'); return { x: 0, y: 0 }; }
    const { realm, tales } = this.d, i = realm.spots.findIndex((s, n) => !this.greeted.has(n) && Math.hypot(s.mouth[0] - here[0], s.mouth[1] - here[1]) < 1.1);
    if (i >= 0) {
      this.greeted.add(i); const s = realm.spots[i]!, tale = tales().find((t) => t.region === s.region && t.fork === s.fork);
      if (tale && !tale.done) { this.halt(); emit('hint', '小路那頭好像有人。要過去看看，還是繼續趕路？'); return { x: 0, y: 0 }; }
    }
    // 遇到死巷，左右滑動仍有步幅。持續繞行卻沒有靠近原路點時也要停下。
    const distance = Math.hypot(to[0]-here[0],to[1]-here[1]);
    if (this.progress?.target !== to) {
      this.progress = {target:to, closest:distance, waited:0};
    } else if (distance < this.progress.closest-.03) {
      this.progress.closest = distance; this.progress.waited = 0;
    } else if ((this.progress.waited += dt) > 4500) {
      this.halt(); this.country.paths.release();
      emit('hint', '前面繞不過去，往旁邊走幾步，再按「沿路走」。');
      return {x:0,y:0};
    }
    const [x, y] = this.country.paths.ahead(here, to);
    const d = Math.hypot(x - here[0], y - here[1]) || 1;
    return { x: (x - here[0]) / d, y: (y - here[1]) / d };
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
    const waitingSince = this.sheets.pending ? performance.now() : 0;
    const { realm, still } = this.d, dt = Math.min(delta, 50), x = this.party.x / S, y = this.party.y / S, pushed = Math.hypot(stick.x, stick.y) > 0.12;
    if (hold.on) this.pace.stop();
    this.guide(dt, pushed);
    this.think();
    const paths = this.country.paths;
    if (hold.on) paths.release();
    const assist = hold.on || this.path.length ? null : paths.assist(x, y, stick);
    if (assist) this.pace.stop();
    const want = hold.on ? { x: 0, y: 0 } : this.path.length ? this.steer(dt) : stick;
    const direction = !hold.on && !this.path.length && !assist && pushed ? leftStick(realm, paths, x, y, want) : want;
    const go = assist ?? (still || this.path.length ? direction : this.pace.toward(direction.x, direction.y, dt));
    const v = hold.on ? 0 : (STROLL * (1 + boots.pace) * dt) / 1000 / S;
    const p = walk(realm, paths, this.party, go.x * v, go.y * v, mayPass, hold.on ? undefined : { boarding: this.boarding, pushing: pushed, goal: this.path.at(-1), path: this.path }), { offer } = p;
    if (p.barred) { this.halt(); this.pace.stop(); paths.release(); }
    if (p.entered?.gate.name) emit('hint', p.entered.gate.name);
    const sky = this.sky = skyAt(sun, p.x, p.y);
    const gust = gustOf(sky), past = this.clock ? time - this.clock : 0;
    // 停住時不走；強風時樹和飛絮走得快一點
    this.halted += sky.still ? past : -1.3 * gust * past;
    this.clock = time;
    // 時間停住的地方，風聲水聲都沒有
    this.terrainAudio.update(time,realm,p.x,p.y,hold.on || document.hidden || sky.still,this.river.water,sky.rain,gust);
    const went = Math.hypot(p.x - x, p.y - y);
    if (!assist && !this.path.length) this.feel(dt, went, v * Math.hypot(go.x, go.y), x, y);
    else this.stuck = 0;
    if (offer) {
      const remaining = this.path;
      this.halt(); this.pace.stop(); paths.release();
      emit('ferry', { ...offer, choose: board => {
        if (!offer.choose(board)) return false;
        if (board && remaining.length) { this.path = remaining; emit('guiding', true); }
        return true;
      } });
    }
    // 沿路走時若被卡住，就停下來讓孩子自己走
    if (!hold.on && (this.path.length || assist) && (go.x || go.y) && went < v * 0.05) {
      if ((this.stalled += dt) > 900) { this.stalled = 0; this.halt(); paths.release(); }
    } else this.stalled = 0;
    this.shadows.strength = Math.max(.76,reliefWeight(realm, p.x * S, p.y * S)) * (1-.53*sky.cloud-.23*sky.fog);
    this.party.ringStrength = 1 - .62 * this.shadows.strength;
    this.herd ??= this.d.wild?.()?.draw({ scene: this, still, lift: this.country.relief.lift, watch: this.country.watch, dpr: this.d.dpr, sheets: this.sheets }) ?? null;
    this.herd?.update({ x: p.x, y: p.y, dt: delta, held: hold.on || document.hidden, guided: this.path.length > 0, left: this.left, sky });
    const ground = realm.ground(p.x, p.y), sea = ground === 'b';
    this.ferry.moveTo(p.x * S, p.y * S, dt, hold.on, sea, time);
    this.compose(false);
    const shore = this.shoreAt(p.x, p.y), { sea: clouds } = this.skies;
    // 雲海真的畫出來了才調淡
    const {night,dawn,dusk}=this.daylight.light;
    // 清晨保住朝陽色，逆光仍要看得清樹幹與草層。入夜不減照明對比。
    this.daylight.veil = (1-.32*dawn-.14*dusk)*(1 - .9 * clouds * (1 - Math.max(0, Math.min(1, (night - .45) / .5))));
    this.daylight.update(delta, this.party, hold.on, sky);
    this.ridges(dt,hold.on,sky,this.daylight.light);
    this.clouds?.update(dt, hold.on || sky.still, this.daylight.light, Math.min(1, sky.fog * 1.25), clouds);
    this.groundTrail?.update(this.party.x, this.party.y, ground, dt, this.party.steps);
    if (!sea && this.party.steps.landed) { emit('step', onBridge(realm,p.x*S,p.y*S)?.gate.material ?? (ground === '=' ? 'stone' : 'grass')); }
    // 王國光圈只有門口與居民兩種，沒有任務光圈的脈動。只在跨過距離門檻時更新。
    for (const marker of this.halos) {
      const [a, b] = marker.at, dx = a - p.x, dy = b - p.y;
      const far = Math.abs(dx) >= 90 || Math.abs(dy) >= 90 ? Infinity : Math.hypot(dx, dy);
      const state = far < 2 ? 2 : far < 90 ? 1 : 0;
      if (state === marker.state) continue;
      marker.state = state;
      marker.halo.update(a * S, b * S, b * S - 40, state === 2, state > 0, time);
    }
    this.country.update(time, this.party, this.halted, gust, sky.snow > .05 || gust > 0);
    this.skies.update(sky, time, past, hold.on || document.hidden, { eye: { x: this.party.x, y: this.party.y - this.country.relief.lift(this.party.x, this.party.y) }, spots: this.clearings, hill: hillAt(p.x, p.y), height: HEIGHT, shore, leafy: !sea, paper: this.blank.image, zoom: this.wide });
    this.blank.wipe(this.party.x, this.party.y, 11 * S * (1 + boots.sight));
    // 讀故事時停在原來那一刻；手機轉向了，照新的範圍補畫
    const moved = this.framed.moved(this.cameras.main.worldView);
    if (!hold.on && !document.hidden) this.breathe(this.aired = time);
    else if (moved) { this.lastRipple = -Infinity; this.breathe(this.aired); }
    if ((this.tick += dt) < 140) {
      // 這格不補視野，而且地表沒上傳新圖才掛步態。更新已花半格時稍候。
      if (waitingSince && !hold.on && !document.hidden && this.country.soilFrame !== this.game.loop.frame) {
        this.sheets.step(time, performance.now() - waitingSince > 8 || delta > 34);
      }
      return;
    }
    this.tick = 0;
    this.left = this.path.length ? this.remaining(p.x, p.y) : Infinity;
    const cam = this.cameras.main;
    const began = trail ? performance.now() : 0;
    this.country.stream(this.party.x - cam.followOffset.x, this.party.y - cam.followOffset.y, cam.width / cam.zoom, cam.height / cam.zoom);
    trail?.note('stream', began);
    this.biome = realm.biomeAt(p.x, p.y, 0.5);
    const found = nearestPlace(this.d.places, p.x, p.y, this.country.paths);
    if (found !== this.near) emit('place', (this.near = found));
    const {spot,near} = forkRange(realm.spots, p.x, p.y);
    if (spot !== this.spot) { this.spot = spot; const s = realm.spots[spot]; emit('spot', s ? ({ region: s.region, fork: s.fork } satisfies SpotMark) : null); }
    // 靠近支線本身就讓出按鈕，避免鐘架的見聞擋住奧拉的故事。
    const fork = realm.spots[spot];
    const hit = found ? undefined : nearestMark(this.nearby(p.x,p.y,sea), p.x, p.y, this.path.length ? undefined : fork?.at);
    const site = realm.spots[near];
    const glance = !found && !sea && site && realm.fade(...site.at)<.55 ? glimpseId(site) : null;
    const mark = hit?.id ?? glance ?? (found || fork || sea ? null : this.country.fieldEvent(p.x,p.y) ?? null), art = hit?.view?.at;
    this.roadside.update((art?.[0] ?? 0) * S, (art?.[1] ?? 0) * S, (art?.[1] ?? 0) * S - 40, true, !!art, time);
    if (mark !== this.mark) emit('mark', (this.mark = mark));
    emit('travel', { ...latLon(realm.k, [p.x, p.y]), terrain: NAMES[ground] ?? '岸邊', at: [p.x, p.y] });
    emit('fps', this.game.loop.actualFps); pace(this.game.loop.actualFps);
  }

  /** 雲海小屋一帶起霧時，看到的是腳下的雲。路和屋前露出雲面 */
  private shoreAt(x: number, y: number): Look['shore'] {
    const { realm } = this.d, hut = realm.stations.find((s) => s.id === 'cloud-sea-hut'), k = hut ? Math.max(0, Math.min(1, (13 - Math.hypot(hut.at[0] - x, hut.at[1] - y)) / 3)) : 0;
    return k ? { k, unit: S, at: this.dry, feet: this.country.feet } : undefined;
  }
  private dry = (x: number, y: number): number => {
    let wet = Math.max(0, Math.min(1, (this.d.realm.verge(x, y, 3) - .2) / 1.7));
    for (const f of this.country.plan.fixtures) {
      const wide = f.gate?.width ?? f.width ?? 0;
      if (wide > 120) wet = Math.min(wet, Math.max(0, Math.hypot((x * S - f.x) / (wide * .5), (y * S - f.y - 8) / 58) - .75));
    }
    return 1 - wet;
  };
  /** 霧要讓開的地方：失名者、眼前的門口和見聞 */
  private clearings = (): Spot[] => {
    const out: Spot[] = this.herd?.spots() ?? [];
    for (const { at: [x, y], state } of this.halos) if (state) out.push([x * S, y * S - 14, 70, .7]);
    return out;
  };

  /** 水面的短波與空中的飛絮。短波以世界座標取樣，飛絮扣掉鏡頭走的，都留在地上，不會跟著鏡頭跑 */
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
      if (!still && !this.sky.still) {
        spray(g,realm,view,t);
        if(this.d.art['wheat-terrace']?.naturalWidth && this.daylight.light.night<.8)
          waterAtTerraces(realm,view,sun.term??'first',t,this.country.relief.lift,(x,y,phase)=>{
            const alpha=.58*Math.sin(Math.PI*phase)*(1-this.daylight.light.night);
            g.lineStyle(1,0xfffcde,alpha).beginPath().arc(x,y,2+phase*5,.48,2.55).strokePath();
            g.fillStyle(0xf1fff8,alpha).fillEllipse(x+1,y-12+phase*12,1.8,3.4);
          });
      }
      if (!still) this.sunflecks.draw(this.litter.clear(), t-this.halted/1000, this.daylight.light, this.sky, (sun.term??'first')==='first', this.country.feet, this.daylight.shafts);
      if (!still) this.signs.draw(this.litter,realm,view,t-this.halted/1000,this.sky,this.country.relief.lift);
    }
    if (still) return;
    this.motes.draw(this.air.clear(), view, t - this.halted / 1000, AIR[this.biome]!, this.sky.rain <= .01 && this.sky.snow <= .01);
  }
}
