import { clipScenery, frameFloor } from '../../../assets/maps/turns/frustum.ts';
import { stopOf } from '../flow.ts';
import { townCompanions } from '../../../assets/maps/grounding/companions.ts';
import { paintClimbers, trunkFor } from '../../../assets/maps/grounding/climbers.ts';
import { townRoot, townSeed, townSpecies } from '../../../assets/map/horizon/grove.ts';
import { Nursery } from '../../../assets/maps/grounding/nursery.ts';
import { rooms } from '../../../assets/map/rooms069/rooms.ts';
import { borrowFire, indoorOffsets } from '../../../assets/map/interior/sheet.ts';
import { stairDX } from '../../../assets/map/quarters090/a/sheet.ts';
import { pearDoorOpen, towerLit } from '../../../assets/map/quarters090/sheet.ts';
import { townBridge } from '../../engine/bridges.ts';
import { stance, visibleApproach } from '../../../assets/map/aisles/stance.ts';
import { lettered, mapFont } from './lettering.ts';
import { asleep, halted, type Move } from '../../engine/react.ts';
import { nudge } from './react.ts';
import { StreetLight } from '../../../assets/map/living049/light.ts';
import { furnishings } from '../../../assets/map/rooms069/plan.ts';
import { fixedFoot, roomFeet, scaledTree } from '../../../assets/map/millstone/contact.ts';
import { finishRoom } from '../../../assets/map/rooms069/floor.ts';
import { dressRoom } from '../../../assets/map/rooms069/mount.ts';
import { dressWorkshop } from '../../../assets/map/craft049/workshop.ts';
import { mountHarbor, raiseRoof, splitArch } from '../../../assets/map/harbor070/index.ts';
import { dressAfter } from '../../../assets/map/after049/scene.ts';
import { crowns } from '../../../assets/map/town048/crowns.ts';
import { neighbourScale } from '../../../assets/map/town048/people.ts';
import { contact } from '../../../assets/map/town048/contact.ts';
import { besideChest, cornerStep } from '../../../assets/maps/turns/step.ts';
import { heaps } from '../../../assets/map/route-depth/banks.ts';
import { dressBanks, pieces } from '../../../assets/map/route-depth/dress.ts';
import { Shadows } from '../../../assets/map/route-depth/shadows.ts';
/** 地區地圖與室內：小鎮、礦場、森林、推門走進的房間。內容全由 src/content/maps/<地區>.json 決定 */
import Phaser from 'phaser';
import { Trail as GroundTrail } from '../../../assets/map/atlas/Trail.ts';
import { StreetSet, collect, emptyLights } from '../../../assets/map/continuity/set.ts';
import { mountTraces } from '../../../assets/map/memory/props.ts';
import { stands } from '../../../assets/map/errands/stands.ts';
import { townKey, towns } from '../../../assets/map/millstone/scenery.ts';
import { finishFloor } from '../../../assets/map/millstone/streets.ts';
import { StreetMotion } from '../../../assets/map/millstone/motion.ts';
import { BED, NORTH, SIDE, SOUTH, outskirts, outcrop } from '../../../assets/map/horizon/terrain.ts';
import { mountVista, northOffset, paintVista } from '../../../assets/map/horizon/vista.ts';
import { Outdoors } from '../../../assets/map/daylight/outdoors.ts';
import { frosted, frosty, powder } from '../../../assets/map/verge/frost.ts';
import { mountRoom } from '../../../assets/map/verge/room.ts';
import { stepPin } from '../../../assets/map/verge/sizing.ts';
import { SIGHT } from '../../engine/chart.ts';
import type { Foe, Trail, Zone, ZoneObject } from '../../content/schema.ts';
import { foes } from '../content.ts';
import { mapBody, mapFigure, mapFacing, mapFirst } from '../../../assets/gentle/world.ts';
import { gentleName } from '../../../assets/gentle/display.ts';
import { gentle } from '../../../assets/gentle/mode.ts';
import { isTooHard } from '../../engine/foe.ts';
import { Halo } from './halo.ts';
import { leaving } from '../../../assets/map/roomqa069/exit.ts';
import { approach, nearest, doorstep, gatesOf, groundAt, isBlocked, roomZone, routeTo, safePosition, standTiles, step, TILE, type Gate } from '../../engine/map.ts';
import { Air, drawAir, frameAir, type Lights } from './air.ts';
import { Clues } from './clues.ts';
import { FloorDraft, finishedFor } from '../../../assets/map/town048/floor.ts';
import { flush, inSlices } from '../../../assets/runtime/slices.ts';
import { bakeAhead, giveBack, raise } from './backdrop.ts';
import { type Board, partKey, Slabs, spread } from './board.ts';
import { Passers } from './passers.ts';
import { cleared } from '../../../assets/map/streets/index.ts';
import { StreetBases } from '../../../assets/map/streets/facades.ts';
import { PER_METER } from '../../../assets/map/scale.ts';
import { drawRoom, groundLayers, type Tiles } from './ground.ts';
import { INK } from './ink.ts';
import { PLOT } from '../../engine/plots.ts';
import { ResidentLabels } from './resident-labels.ts';
import { perch, tagCenter } from './aloft.ts';
import { ABOVE_DECK, attire, boots, buttons, deck, emit, hold, mayPass, stick, type Near, type Ground, type Patch } from './link.ts';
import { overlaps, sheltered } from '../../../assets/map/sightline/view.ts';
import { detailOf, openedKey } from '../../../assets/map/details.ts';
import { bodyOf, isDrawn, Props, settle, SHEETS, spriteOf } from './props.ts';
import { artOf } from '../../engine/trace.ts';
import { foeOf } from './foe-map.ts';
import { gestureFrame } from '../../../assets/map/gestures/index.ts';
import { CYCLE as VISIT_CYCLE, errand, turnTo, type Turn } from '../../../assets/map/gestures/revisits.ts';
import { Resident, type Traffic } from '../../../assets/map/folk066/travel.ts';
import { restPose } from '../../../assets/map/folk066/routine.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { requestWalk, standingView } from '../../../assets/map/folk066/originals.ts';
import { loadImage } from './figures.ts';
import { pace } from './fx/level.ts';
import { TownWater } from './fx/water.ts';
import type { Spot } from './skies.ts';
import { TownSky } from './town-sky.ts';
import { Blank, CYCLE, face as turnFigure, footShade, Pace, Party, stature } from './walker.ts';

/** 鎮上現在的樣子；劇情走完一段、對手復名以後換上 */
export interface Town { zone: Zone; completed: string[]; /** 還沒走近看過的痕跡 */ fresh: string[]; /** 已經復名的對手 */ calmed: readonly string[] }
export interface ZoneInit {
  explored?: readonly [number, number][];
  zone: Zone; completed?: string[]; foes: Foe[]; childGrade: number; restored: boolean; calmed: string[]; /** 已打開的箱子 */ opened: string[]; /** 身後沒有小龍跟著：還沒遇見，或是一百年後的尾聲 */ alone: boolean; /** 還沒遇見希爾薇和小龍（src/ui/met.ts） */ unmet: boolean; at: [number, number] | null; /** 站在大地圖的哪裡走進來的；城裡的天氣照那一點 */ gate: readonly [number, number]; big: number; dpr: number; still: boolean;
  /** 目前在哪個房間；從門進出時由場景自己填 */
  room?: string | null;
  /** 剛從門走出來：不再顯示地名 */
  back?: boolean;
  /** 還沒看過的痕跡：這些物件上會閃一下光 */
  fresh?: string[];
  /** 原地換上新的物件（支線開始或結束），不暗場 */
  quiet?: boolean;
}
/** 目標標記：主線是紅色驚嘆號；支線是藍色，還沒接的用問號 */
export interface Pin { id: string; kind: 'main' | 'taken' | 'open'; /** 要自己循線索找：走近才標出來 */ shy?: boolean }
/** 主線是火漆印，支線是藍灰信紙；還沒接下的支線多一個問號 */
const PIN = { main: ['！', '#8f2d1b', 'icon-pin-main'], taken: ['！', '#2f5d7c', 'icon-pin-quest'], open: ['？', '#2f5d7c', 'icon-pin-quest'] } as const;
/** 會動的角色：對手在原地徘徊，有 path 的鎮民在幾個點之間走動 */
interface Actor { setPose?: ReturnType<typeof mapFigure>; visit?: Turn; shade?: Phaser.GameObjects.Image; o: ZoneObject; img: Phaser.GameObjects.Image; home: { x: number; y: number }; goal: { x: number; y: number }; resident?: Resident; tag?: Phaser.GameObjects.Text; /** 名牌離腳底的高度 */ rise?: number; /** 名牌為了讓開「？」、菜圃和按鈕移了多少 */ lift?: number }
// 借用失名者立牌的角色轉身時沿用當前貼圖，不能由走路畫格換回舊模樣。
const face: typeof turnFigure = (img, who, dx, dy, frame, still) => turnFigure(img, mapFacing(img, who), dx, dy, frame, still);
/** 人走到後面會變半透明的立牌 */
interface Cover { img: Phaser.GameObjects.Image; l: number; r: number; t: number; b: number; hide: boolean; faded: number; wall?: boolean }

const TREES = ['oak', 'oak', 'pine', 'oak', 'birch', 'oak', 'pine'] as const;
/** 上方提示列佔去的高度，與下方底部列加行動按鈕佔去的高度 */
const HUD_TOP = 74, below = () => deck.height + ABOVE_DECK;
const COOL = Phaser.Display.Color.ValueToColor(0xc3cddd), WARM = Phaser.Display.Color.ValueToColor(0xffefd2);
/** 積了雪的城，暖色染在雪上會像沙地。雪和樹石染淡藍，房子和人只留一點暖 */
const CLEAR = Phaser.Display.Color.ValueToColor(0xe4edff), MILD = Phaser.Display.Color.ValueToColor(0xfff7ea);

export class ZoneScene extends Phaser.Scene {
  private d!: ZoneInit;
  private nursery: Nursery | null = null;
  /** 目前踩著的這張圖：整座鎮，或一間房 */
  private map!: Zone;
  party!: Party;
  private groundTrail: GroundTrail | null = null;
  private props!: Props;
  private air!: Air;
  private street = new StreetSet();
  private clearTraces: (() => void) | undefined;
  private clearAfter: (() => void) | undefined;
  private clearAir: (() => void) | undefined;
  private lighting = '';
  /** 背景房屋的煙囪口 */
  private flues: Lights['chimneys'] = [];
  private daylight: Outdoors | null = null;
  private northView = false;
  private localLight?: StreetLight;
  private motion: StreetMotion | null = null;
  private water: TownWater | null = null;
  /** 屋裡沒有天氣 */
  private sky: TownSky | null = null;
  private sunShadows: Shadows | null = null;
  private blank: Blank | null = null;
  private actors: Actor[] = [];
  private residents: Resident[] = [];
  private passers: Passers | null = null;
  private covers: Cover[] = [];
  private readonly streetBases = new StreetBases();
  private readonly canopies = new WeakSet<Phaser.GameObjects.Image>();
  private sight: Phaser.GameObjects.Image[] = [];
  private gates: Gate[] = [];
  private tinted: (Phaser.GameObjects.Image)[] = [];
  /** 地面、樹和岩石。積了雪時和房子、人染不同的顏色 */
  private wintry: Phaser.GameObjects.Image[] = [];
  private chests = new Map<string, Phaser.GameObjects.Image>();
  /** 每個物件的立牌，碰到時才找得到是哪一張 */
  private bodies = new Map<string, Phaser.GameObjects.Image>();
  private names!: ResidentLabels;
  private near: Near | null = null;
  private halos: { o: ZoneObject; a: Actor | undefined; halo: Halo }[] = [];
  /** 門口與出入口 */
  private sills: { g: Gate; halo: Halo }[] = [];
  private marks: { pin: Pin; text: Phaser.GameObjects.Container; at?: [number, number] }[] = [];
  private pins: Pin[] = [];
  /** 目標物件：不走動，也比較容易碰到 */
  private targets = new Set<string>();
  /** 場景已經擺好，可以放標記 */
  private ready = false;
  private clues!: Clues;
  private trail: Trail | null = null;
  /** 小龍聞到、還埋在地下的東西 */
  private scent: { o: ZoneObject; x: number; y: number } | null = null;
  private sniff: Phaser.GameObjects.Text | null = null;
  private lamp: Phaser.GameObjects.Image | null = null;
  private torch: Phaser.GameObjects.Image | null = null;
  private tick = 0;
  private pace = new Pace();
  /** 開門的暗場進行中 */
  private busy = false;
  /** 換場時收到、還沒換上的樣子 */
  private owed: Town | null = null;
  private passing = false;
  constructor() { super('zone'); }

  private readonly draft = new FloorDraft<Slabs>();
  /** 第幾次備料。又換了目的地，前一次就停手 */
  private turn = 0;
  /** 進場以前就登記好的地面、遠景與背景房屋是照哪個樣子畫的；空的表示沒有先登記 */
  private early = '';
  /** 放掉先備好、結果沒走進去的那一座鎮 */
  forget(): void {
    this.turn++;
    if (this.early) this.props.clear();
    this.early = '';
  }
  /** 同一座鎮馬上要重新進場：地面和拼好的房子留著，和進出房間一樣。交回來的是要用的樣子 */
  again(zone: Zone): Zone {
    if (!this.ready || this.d.zone.id !== zone.id) return zone;
    this.passing = true;
    return this.settled(zone);
  }
  /** 積不積雪，走進城的那一刻就定了。人在鎮上時雪開始積或融了，地面不換；只換樹石會變成半雪半草 */
  settled(zone: Zone): Zone {
    if (!this.ready || this.d.zone.id !== zone.id) return zone;
    const { ground: _, ...rest } = zone, { ground } = this.d.zone;
    return ground ? { ...rest, ground } : rest;
  }
  prepareFloor(zone: Zone | undefined, materials: Promise<void>) {
    this.forget();
    return this.draft.prepare(zone, materials, z => this.pave(z, new Props(this.textures).draftTile));
  }
  /**
   * 鎮上的圖到了，把地面收尾、搬進顯示卡，一塊一塊來。以前四塊擠在進場那一格做完，手機會停住一下。
   * free：場景空著，可以先登記；還有人站在鎮上時只畫好，不登記，名字會和眼前這座鎮撞在一起，兩座鎮的地面也不該同時佔著顯示卡。
   */
  async finishAhead(zone: Zone, free: boolean): Promise<void> {
    const slabs = this.draft.peek(zone), { turn } = this;
    // 已經收好尾，或是停在半路。停在半路的疊著一半的草，不能接著用，進場時整份重畫
    if (!slabs || slabs.done) return;
    this.props ??= new Props(this.textures);
    if (free) this.early = finishedFor(zone);
    if (await inSlices(this.finish(slabs, zone, free), () => turn === this.turn) && free) this.draft.take(zone);
  }
  private *finish(slabs: Slabs, zone: Zone, free = false): Generator<void> {
    const { scale } = outskirts(zone);
    // 半路停下來的不能接著用，會疊上兩層
    slabs.done = '畫到一半';
    yield* powder(zone, this.textures, ['town-qa-wind-wing', ...zone.objects.flatMap((o) => (o.kind === 'building' ? this.shell(zone, o).replace(/-lit$/, '') : []))]);
    for (const [i, board] of slabs.boards.entries()) {
      finishFloor(board, zone, null, BED, this.textures, SIDE, scale); yield;
      flush(board.sheets[0]!); yield;
      if (free) { this.props.make(partKey(zone.id, i), () => board.sheets[0]!); yield; }
    }
    slabs.done = finishedFor(zone);
  }
  /** 立牌全部到齊以後，拼背景房屋。只有場景空著時才先做 */
  adorn(zone: Zone): Promise<unknown> { return this.sooner(zone, bakeAhead(this, zone, this.props)); }
  /** 霧化遠景、山腳和北口坡道 */
  horizon(zone: Zone, dpr: number): Promise<unknown> { return this.sooner(zone, paintVista(this.textures, zone, dpr, this.props)); }
  private async sooner(zone: Zone, work: Generator<void>): Promise<void> {
    const { turn } = this;
    if (this.early && this.early === finishedFor(zone)) await inSlices(work, () => turn === this.turn);
  }
  private *pave(zone: Zone, tiles: Tiles): Generator<void, Slabs> {
    // 街屋和門前已清掉的樹不能再投下圓影。只改繪地面的副本，碰撞用原圖。
    const { floor, scale, high, parts } = outskirts(cleared(zone)), boards: Board[] = [];
    for (const i of parts.keys()) {
      const board = yield* groundLayers(floor, high, scale, tiles, spread(parts, i));
      yield;
      flush(board.sheets[0]!); boards.push(board);
      yield;
    }
    return new Slabs(boards);
  }
  /** 街上的地面切成幾塊，合起來是一整片 */
  private lawn(map: Zone): void {
    const { scale, parts } = outskirts(map), keys = parts.map((_, i) => partKey(map.id, i));
    if (!keys.every(k => this.textures.exists(k))) {
      let slabs = this.draft.take(map);
      if (!slabs || (slabs.done && slabs.done !== finishedFor(map))) { const work = this.pave(map, this.props.tile); let next = work.next(); while (!next.done) next = work.next(); slabs = next.value; }
      if (!slabs.done) for (const _ of this.finish(slabs, map)) { /* 沒有先備好，只好現在一次做完 */ }
      keys.forEach((k, i) => this.props.make(k, () => slabs.boards[i]!.sheets[0]!));
    }
    parts.forEach((p, i) => this.wintry.push(frameFloor(this.add.image(p.x / scale - SIDE * TILE, p.y / scale - BED * TILE, keys[i]!).setOrigin(0).setScale(1 / scale).setDepth(-10))));
  }

  create(data: ZoneInit): void {
    const room = data.room ?? null;
    this.nursery=room ? null : new Nursery(this);
    if(!room)clipScenery(this);
    this.inspection.clear(); this.seen.clear();
    this.names = new ResidentLabels(this, data.dpr);
    this.d = data; this.map = room ? roomZone(data.zone, room) : data.zone;
    this.residents = []; this.actors = []; this.covers = []; this.tinted = []; this.wintry = []; this.chests.clear(); this.bodies.clear(); this.near = null; this.marks = []; this.halos = []; this.sills = []; this.blank = null; this.lamp = null; this.torch = null; this.busy = false; this.passing = false; this.tick = 0; this.scent = null; this.sniff = null;
    this.sight.length = 0;
    this.props ??= new Props(this.textures);
    // 先備好的那一份只給這一次用。備好以後鎮上又變了（剛交了任務），就整份重做
    if (this.early && (room || this.early !== finishedFor(this.map))) this.props.clear();
    this.early = ''; this.turn++;
    this.props.make('air', drawAir); frameAir(this.textures);
    const { map, props } = this, { dpr } = data, W = map.rows[0]!.length * TILE, H = map.rows.length * TILE, blankKey = `${data.zone.id}-blank`;
    this.gates = gatesOf(data.zone, room);
    this.cameras.main.setZoom(dpr).setBackgroundColor(room ? '#17110c' : '#6f7a45');

    const lights: Lights = { windows: [], fires: [], chimneys: [] };
    // 戶外延伸四面地景，地面與迷霧共用原點。
    const north = room ? 0 : NORTH, side = room ? 0 : SIDE;
    const design = room ? rooms[map.id+'/'+room] : undefined;
    const shut = !!design?.shuttered && !data.completed?.includes(borrowFire);
    const items = room ? furnishings(map, room) : [];
    const roomArt = shut ? room+'-shut' : room;
    if (room) this.add.image(0, 0, props.make(`${data.zone.id}-${roomArt}`, () => {
      const el = finishFloor(drawRoom(map, 2, props.tile, design?.heel, shut), map, room, 0, this.textures, 0, 2);
      finishRoom(el, map, room, 2);
      roomFeet(el, map, items, 2);
      return el;
    })).setOrigin(0).setScale(.5).setDepth(-10);
    else this.lawn(map);
    this.motion = room || data.still ? null : new StreetMotion(this, map);
    this.water = room || data.still ? null : TownWater.make(this, map);
    this.sky = room ? null : new TownSky(this, data.gate, data.still, map.id !== 'evening-bell', map.ground === 'snow');
    this.sunShadows = !room && pieces[map.id] ? new Shadows(this, () => this.daylight!.light) : null;
    if (this.sunShadows) for (const item of dressBanks(this, map)) {
      this.tinted.push(item);
      this.sunShadows.track(item, 'verge');
    }
    if (!room) {
      this.tinted.push(...mountHarbor(this, map, data.still, data.restored, lights.windows));
      this.wilds();
      this.flues = raise(this, map, props, (key, x, y, scale, foot, flat) => { if (!flat) return this.stand(key, x, y, scale, foot, 8); const img = this.add.image(x, y, key).setOrigin(0.5, foot).setScale(scale); this.wintry.push(img); return img; });
      // 城區不立燈柱：三盞燈都在老碼頭
      if (!map.ward) this.light(data.zone.lamp, lights);
    }
    this.glints.clear();
    this.street = new StreetSet();
    if (room) for (const o of map.objects) {
      this.place(o, lights);
      if (design?.heel && o.kind === 'clue') this.bodies.get(o.id)?.setRotation(design.heel);
      this.lay(o);
    }
    else this.streetObjects(lights);
    if (room) dressWorkshop(this, map, data.zone.id, room);
    if (room) this.clearAfter = dressAfter(this, map, room, data.completed, this.tinted);

    // 只在移動副本上加家具碰撞。原圖留給開窗、光影和地板。
    if (room) this.map = dressRoom(this, props, map, room, lights, img => {
      const { x, y, displayWidth: w, displayHeight: h } = img;
      this.covers.push({ img, l: x-w/2+5, r: x+w/2-5, t: y-h*img.originY+5, b: img.depth, hide: false, faded: .38 });
    }, items);
    const at = safePosition(this.map, data.at);
    this.party = new Party(this, at[0], at[1], 64, data.still, data.big);
    this.groundTrail = room || data.still ? null : new GroundTrail(this, at[0], at[1], CYCLE.hero / 2, map);
    this.party.interest = () => {
      const o = this.near;
      if (!o || o.kind === 'gate' || o.kind === 'building' || o.kind === 'foe' || this.underground(o)) return null;
      const img = this.actors.find(a => a.o === o)?.img;
      if (img) return img.visible && img.alpha ? { x: img.x, y: img.y - 20 } : null;
      return { x: (o.at[0] + (o.size?.[0] ?? 1) / 2) * TILE, y: (o.at[1] + .5) * TILE };
    };
    if (this.sunShadows) {
      this.party.ringStrength = .38;
      for (const body of [this.party.hero, this.party.dragon, this.party.guide]) this.sunShadows.track(body, 'team');
    }
    if (room) this.party.ringStrength = .40;
    const panes = shut ? 'shut' : design?.heel !== undefined ? 'round' : undefined;
    this.localLight = new StreetLight(this, map, !!room, data.still, [this.party.hero, this.party.guide, this.party.dragon], lights, panes);
    this.passers = room ? null : new Passers(this, map, data.still);
    for (const img of this.passers?.images ?? []) this.sunShadows?.track(img, 'folk');
    this.party.look(room ? -1 : 1);
    this.party.dragon.setVisible(!data.alone && !attire.resting); this.party.together = !data.alone; this.party.apart = map.objects.some((o) => o.name === '希爾薇'); this.party.guide.setVisible(!data.alone && !attire.away && !this.party.apart);
    if (roomArt) this.dusk(roomArt, W, H, lights);
    else {
      const resume = this.textures.exists(blankKey);
      this.blank = new Blank(this, blankKey, W + side * TILE * 2, H + (SOUTH+north) * TILE, 8, data.restored ? 0 : 0.48, true);
      this.blank.image.setPosition(-side * TILE, -north * TILE);
      if (!resume && !data.restored) for (const [c,r] of data.explored ?? []) {
        this.blank.wipe((c+.5)*TILE, (r+.5)*TILE, SIGHT*TILE*(1 + boots.sight), true, false);
      }
      this.blank.wipe(at[0], at[1], 230 * (1 + boots.sight), true);
      this.tinted.push(this.party.hero, this.party.dragon, this.party.guide);
      this.tone(data.restored ? 1 : 0);
    }
    this.clearAir = undefined;
    this.streetAir(lights, W, H);
    this.daylight = room ? null : new Outdoors(this, data.still, this.party, lights, map.id, map);
    if (this.daylight) {
      this.daylight.bodies = [this.party.hero, this.party.guide, this.party.dragon];
      this.daylight.scenery = visit => {
        for (const {img} of this.covers) {
          const tree = this.canopies.has(img);
          if (tree || img.texture.key.startsWith('town-')) visit(img, tree);
        }
      };
    }
    this.frame(W, H, !!room);
    this.northView = false;
    if (room) mountRoom(this, map, room, dpr, HUD_TOP, below());
    else if (this.daylight) {
      const vista = mountVista(this, map, dpr, props);
      this.daylight.setHorizon(vista);
      this.northView = !!vista && !data.still;
    }
    if (!room) giveBack(this, map);
    // 街上把人放低一點，留出上方的視野
    const cam = this.cameras.main;
    const offset = this.northView ? northOffset(at[1], cam.height / cam.zoom, below()) : room ? 0 : 35;
    cam.startFollow(this.party, false, 0.14, 0.14, 0, offset);
    cam.centerOn(at[0], at[1] - (this.northView && offset > 35 ? offset : 0));
    if (!data.still && (room || data.back) && !data.quiet) this.cameras.main.fadeIn(260, 18, 11, 6);
    const resize = () => this.frame(W, H, !!room);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => {
      const { wanted } = this;
      this.streetBases.finish();
      this.nursery?.clear(); this.nursery=null;
      this.stopWalk();
      this.wanted = wanted;
      this.ready = false;
      this.clearAfter = this.clearTraces = this.clearAir = undefined;
      this.street = new StreetSet();
      this.scale.off('resize', resize);
      // 進出房間時留著已經畫好的圖；真的離開這個地區才全部清掉
      if (this.passing) return;
      props.clear();
      if (this.textures.exists(blankKey)) this.textures.remove(blankKey);
    });
    this.clues = new Clues(this, props, data.still);
    this.ready = true;
    this.point(this.pins);
    this.follow(this.trail);
    emit('near', null);
    // 重新走進來時帶的就是最新的樣子；只有進出房間才可能還欠著
    if (!data.back) this.owed = null;
    const { wanted } = this;
    this.wanted = null;
    if (wanted) this.time.delayedCall(80, () => this.guideTo(wanted, this.any));
    if (data.quiet) return;
    if (!data.back) emit('arrive', { name: data.zone.name, line: data.zone.epigraph ?? '' });
    else if (room) emit('arrive', { name: map.name, line: '' });
  }

  /** 鏡頭範圍：讓房間落在提示列與操作鈕之間 */
  private frame(W: number, H: number, indoors: boolean): void {
    const cam = this.cameras.main, w = this.scale.width / this.d.dpr, h = this.scale.height / this.d.dpr;
    if (!indoors) {
      const north = NORTH * TILE, side = Math.min(SIDE * TILE, w * .5);
      cam.setBounds(-side, -north, W + side * 2, H + SOUTH * TILE + north);
      return;
    }
    const foot = below(), gap = Math.max(0, h - HUD_TOP - foot - H) / 2, side = Math.max(0, w - W) / 2;
    cam.setBounds(-side, -HUD_TOP - gap, W + side * 2, H + HUD_TOP + foot + gap * 2);
  }

  /** 場外林帶已畫進地面，只為場內會遮擋角色的山壁與樹建立立牌 */
  private wilds(): void {
    const map = cleared(this.map), { rows } = map, cols = rows[0]!.length;
    const site = stopOf(this.d.zone)?.at ?? this.d.gate;
    // 靠著山壁的東西（封起來的坑口、廢石堆）要站在同一格的岩石前面
    const front = new Set([...map.objects.flatMap((o) => { const [w, d] = o.size ?? [1, 1]; return Array.from({ length: w * d }, (_, i) => `${o.at[0] + i % w},${o.at[1] + Math.floor(i / w)}`); }), ...(heaps[map.id] ?? []).flatMap((h) => h.cells.map((at) => at.join()))]);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < cols; c++) {
      const t = rows[r]![c], h = c * 7 + r * 13 + 210, n = (h % 3) + 1;
      if (t !== '#' && t !== 'T') continue;
      const shape = outcrop(map, c, r);
      const plain = shape && townKey('town-' + shape.id, map.ground === 'snow');
      if (shape && plain && this.textures.exists(plain)) {
        const source = this.textures.get(plain).getSourceImage() as HTMLImageElement;
        // 積了雪的城，樹石也積著雪
        const key = map.ground === 'snow' && frosty(map.id, shape.id) ? this.props.make(plain + '~frost', () => frosted(source)) : plain;
        const tree = scaledTree(map, shape, source, 'street');
        // 重心跟著偏冠修正，遮擋順序仍用原本的落腳深度。
        const under = front.has(`${c},${r}`) ? Math.max(6, shape.y - (r + 1) * TILE + 14) : 6;
        const img=this.stand(key, tree.x, tree.y, tree.width/source.width, .96, under + tree.y - shape.y, true).setFlipX(shape.flip);
        const kind=townSpecies(shape.id);
        if (kind || t === 'T') this.canopies.add(img);
        if(kind){
          const seed=townSeed(map.id,'street',c,r), axis=trunkFor(shape.id);
          this.nursery?.register(img,kind,seed,.5,.96,axis ? canvas=>{
            const group=townCompanions(map,site,kind,c,r,seed);
            if(!group)return;
            const brush=canvas.getContext('2d');
            if(brush)paintClimbers(brush,axis,group);
          } : undefined);
        }
        continue;
      }
      const look = this.props.look(t === '#' ? `rock-${n}` : `tree-${TREES[(c * 5 + r * 3) % 7]}-${n}`);
      const img=this.stand(look.key, (c + 0.5) * TILE + (t === 'T' ? (h % 5) * 3 - 6 : 0), (r + 1) * TILE - 2, look.scale, look.foot, 6);
      // 載入失敗改用舊樹圖時沿用原樹位，不能每棵都長一樣。
      const kind=townSpecies(look.key);
      if (kind || t === 'T') this.canopies.add(img);
      if(kind && towns[map.id])this.nursery?.register(img,kind,townSeed(map.id,'street',c,r),.5,look.foot);
    }
  }
  /** 立起一張圖，並登記色調與遮擋 */
  private stand(key: string, x: number, y: number, scale: number, foot: number, under: number, wild = false): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, key).setOrigin(0.5, foot).setScale(scale).setDepth(y - under), w = img.displayWidth, h = img.displayHeight;
    if (!wild && h >= 38) this.sunShadows?.track(img, under === 8 ? 'house' : h > 80 ? 'tree' : 'verge');
    if (h > 90 || wild || (!this.d.room && under > 0 && h > 48)) this.covers.push({
      img, l: x - w / 2 + 14, r: x + w / 2 - 14, t: y - h * foot + 16, b: y - under,
      hide: false, faded: wild ? .18 : .38, wall: !wild && !this.d.room && under === 8 && h > 90,
    });
    (wild ? this.wintry : this.tinted).push(img);
    return img;
  }
  /** 任務留下的小東西疊在這個物件上；還沒看過的閃著光 */
  private lay(o: ZoneObject): void {
    const [w, h] = o.size ?? [1, 1], bottom = (o.at[1] + h) * TILE, big = o.kind === 'building';
    for (const t of o.left ?? []) {
      if (!t.sprite) continue;
      const x = ((t.at?.[0] ?? o.at[0]) + 0.5) * TILE, y = big ? bottom + 2 : bottom - 18, was = foeOf(t.sprite);
      // 失名者沒有登記成立牌的圖，和自己站一格時一樣，照牠真正的身高縮小
      if (was) {
        const img = this.add.image(x, y, mapBody(this.textures, was.foe.id, was.pose)).setOrigin(.5, .95).setScale(.13).setDepth(bottom + (big ? 1 : .2));
        mapFigure(img, was.foe.id, this.d.zone.id, was.foe.height, was.pose);
        this.tinted.push(img);
        continue;
      }
      const look = this.props.look(settle(artOf(t)));
      // 圖還沒畫好就先不擺，不然會是一塊綠框黑底；走過去一樣讀得到字
      if (!this.textures.exists(look.key)) continue;
      // 靠牆擺在建築前面；疊在桌上、櫃上的縮小一點，才看得見底下的東西
      const img = this.add.image(x, y, look.key).setOrigin(0.5, look.foot).setScale(look.scale).setDepth(bottom + (big ? 1 : 0.2)), room = TILE * (big ? 1 : 0.72);
      if (img.displayWidth > room) img.setScale(look.scale * room / img.displayWidth);
      this.tinted.push(img);
    }
    if (!this.d.fresh?.includes(o.id)) return;
    const x = (o.at[0] + w / 2) * TILE, star = this.add.star(x, bottom - Math.min(h, 2) * TILE - 6, 4, 2.4, 9, 0xfff3c4).setStrokeStyle(1.4, 0x6b4a14).setDepth(94000);
    if (!this.d.still) this.tweens.add({ targets: star, scale: { from: 0.55, to: 1.15 }, angle: 45, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.glints.set(o.id, star);
  }
  private glints = new Map<string, Phaser.GameObjects.Star>();
  /** 看過了，不再閃 */
  dim(id: string): void { this.glints.get(id)?.destroy(); this.glints.delete(id); }
  private light([c, r]: readonly [number, number], lights: Lights): void {
    this.props.look('lamp'); const lit = this.props.look('lamp-lit'), look = this.d.restored ? lit : this.props.look('lamp'), x = (c + 0.5) * TILE, y = (r + 1) * TILE - 4;
    this.lamp = this.stand(look.key, x, y, look.scale, look.foot, 0);
    if (this.d.restored && lit.spots.fire) { const [dx, up, rad] = lit.spots.fire; lights.fires.push([x + dx, y - up, rad]); }
  }

  /** 街上這棟房子用哪張圖 */
  private shell(zone: Zone, o: ZoneObject): string {
    const face = towns[zone.id]?.houses[o.id], done = this.d?.completed ?? [];
    const facade = face === 'tideTower' && towerLit(done) ? 'tide-awake'
      : face === 'qf-pears' && pearDoorOpen(done) ? 'qf-pears-open' : face;
    const key = facade && townKey('town-' + facade, zone.ground === 'snow');
    if(key && this.textures.exists(key))return key;
    // 市集榕樹佔用建築的地格。缺圖時沿用樹形備援，避免回退成房子。
    return face==='banyan-square' ? 'tree-oak-1' : detailOf(o, this.d?.completed) ?? spriteOf(o);
  }
  private place(o: ZoneObject, lights: Lights): void {
    const [w, h] = o.size ?? [1, 1], x = (o.at[0] + w / 2) * TILE, y = (o.at[1] + h) * TILE;
    const stand = stands[o.id], behind = 'detail-' + o.id;
    if (stand && this.textures.exists(behind)) {
      const look = this.props.look(behind);
      this.stand(behind, x + stand.x, y + stand.y, look.scale, look.foot, 6);
    }
    if (o.kind === 'foe' || o.kind === 'npc') { this.cast(o, x, y); return; }
    // 站在路邊當線索的失名者（守彎道的石像鬼）：用戰鬥原圖，照牠真正的身高縮小
    const was = foeOf(o.sprite), foe = was?.foe;
    if (foe && !this.textures.exists(detailOf(o, this.d.completed) ?? '')) {
      const { pose } = was;
      const img = this.stand(mapBody(this.textures, foe.id, pose), x, y - 3, 0.13, 0.95, 0);
      mapFigure(img, foe.id, this.d.zone.id, o.height ?? foe.height, pose);
      return;
    }
    const big = o.kind === 'building', cold = big && !this.d.room && this.map.ground === 'snow', key = o.kind === 'chest' && this.d.opened.includes(o.id) ? openedKey(o.id) : big && !this.d.room ? this.shell(this.map, o) : detailOf(o, this.d.completed) ?? spriteOf(o);
    // 任務換過的圖可能有主圖和備圖。只把已解析的單一圖鍵交給引擎。
    const changed = o.changed && o.sprite.includes('|') && this.textures.exists(settle(o.sprite));
    const look = this.props.look(changed || (key.startsWith('detail-') && !this.textures.exists(key)) ? settle(o.sprite) : key, o.wall, cold);
    // 磨坊的側門格是人站的位置，門框貼在左側牆上。保留門前落腳和選取圈。
    const [dx, dy] = (this.d.room && indoorOffsets[o.id]) || [0,0];
    const name=key.replace(/^town-/,'').split('~')[0]!, root=townRoot(name);
    const wallX = key === 'town-qf-mill-side' ? x - 34 : x + dx + (root===.5 ? 0 : (.5-root)*this.textures.get(look.key).getSourceImage().width*look.scale);
    const img = this.stand(look.key, wallX, y + dy + (big ? 2 : -3), look.scale, look.foot, big ? 8 : 0), { windows, chimney, fire } = look.spots;
    const kind=townSpecies(name);
    if (kind) this.canopies.add(img);
    if(kind)this.nursery?.register(img,kind,townSeed(this.map.id,'clue',o.at[0],o.at[1]),root,look.foot);
    if (key === 'town-qa-wind-stair' && this.textures.exists('town-qa-wind-wing')) {
      const wing = this.props.look('town-qa-wind-wing', undefined, cold);
      this.stand(wing.key, x + stairDX, y + 2, wing.scale, wing.foot, 8);
    }
    if (key === 'town-great-gate') {
      const arch = splitArch(this, img), cover = this.covers.find((c) => c.img === img);
      this.tinted.push(...arch.sides);
      if (cover) { cover.l = x - arch.half; cover.r = x + arch.half; }
    }
    const shed = big && !this.d.room ? raiseRoof(this, img) : undefined;
    if (shed) {
      this.tinted.push(shed.roof);
      const cover = this.covers.find((c) => c.img === img);
      if (cover) { cover.img = shed.roof; cover.b = shed.edge + TILE * 0.8; }
    }
    if (foe) mapFigure(img, foe.id, this.d.zone.id, o.height ?? foe.height, was!.pose, true);
    if (!big && !this.d.room) this.sight.push(img);
    if (!o.buried && !foe && !fixedFoot(this.map,o,!!this.d.room)) contact(img,big,!!this.d.room);
    if (key === 'town-mill') this.motion?.mill(this, this.props, img);
    if (o.kind === 'chest') this.chests.set(o.id, img.setVisible(!this.underground(o)));
    this.bodies.set(o.id, img);
    for (const [dx, up] of windows ?? []) lights.windows.push([x + dx, y - up, y - 7]);
    if (chimney) lights.chimneys.push([x + chimney[0], y - chimney[1], y - 7]);
    if (fire) lights.fires.push([x + fire[0], y - fire[1], fire[2]]);
  }
  private underground(o: ZoneObject): boolean { return !!o.buried && !this.d.opened.includes(o.id); }
  /** 循著腳印或聲音去找；線索都在戶外 */
  follow(trail: Trail | null): void { this.trail = trail; if (this.ready) this.clues.follow(this.d.room ? null : trail); }
  /** 小龍聞到附近埋著東西：跑過去嗅，挖開或走遠才回來 */
  private smell(x: number, y: number): void {
    const at = (o: ZoneObject) => ({ o, x: (o.at[0] + 0.5) * TILE, y: (o.at[1] + 0.5) * TILE }), reach = TILE * 3.4 * (1 + boots.sight);
    const found = this.d.alone ? [] : this.map.objects.filter((o) => this.underground(o)).map(at).filter((s) => Math.hypot(s.x - x, s.y - y) < reach);
    const next = found.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null;
    if (next?.o === this.scent?.o) return;
    this.scent = next; this.party.lure = next && { x: next.x - 14, y: next.y + 6 };
    this.sniff?.destroy(); this.sniff = null;
    if (next) this.sniff = lettered(this.add.text(0, 0, '嗅、嗅……', { fontFamily: mapFont('kai'), fontSize: '16px', color: INK, backgroundColor: '#f7eed6', padding: { x: 7, y: 2 }, resolution: this.d.dpr }).setOrigin(0.5, 1).setDepth(95000));
  }
  /** 人物與對手 */
  private cast(o: ZoneObject, x: number, y: number): void {
    const foot = { x, y: y - TILE / 2 };
    if (o.kind === 'npc') {
      // 還沒有正式圖、只用程式畫的動物（牧羊犬）要先畫出來
      const resting = o.id === 'king-dog' && this.d.completed?.includes('q5-king-retires') && this.textures.exists('npc-king-dog-rest');
      const pose = !o.path && gestureFrame(o.id, false, this.time.now, this.d.still, this.d.completed);
      const was = /^(.+)-(blank|restored)$/.exec(o.sprite), foe = was && foes.find(f => f.id === was[1]);
      const body = resting ? 'npc-king-dog-rest' : pose && this.textures.exists(pose) ? pose : bodyOf(o), drawn = !this.textures.exists(body) && isDrawn(body) ? this.props.look(body) : null;
      // 墨線圖只有正式縮圖沒到才會搬進來。沒有的名字不能先拿來用，檢查面板會記成缺圖
      const first = foe && !this.textures.exists(body) ? mapFirst(this.textures, foe.id, this.d.zone.id, was[2] as 'blank' | 'restored') : body;
      const img = this.add.image(x, y - 4, first).setOrigin(0.5, SHEETS[body]?.foot ?? 0.95).setDepth(y - 4);
      img.setScale(neighbourScale(o, body) ?? drawn?.scale ?? stature(img, body, 64)); this.tinted.push(img);
      if (!(foe && gentle()) && !o.path && !this.d.still) this.tweens.add({ targets: img, scaleY: img.scaleY * 1.02, duration: 900 + x, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const actor: Actor = { o, img, home: foot, goal: foot };
      // 每張立牌上方的透明留白不同，按腳點到頭頂的高度固定名牌，呼吸和轉身時不用重算。
      const pixels = crowns[bodyOf(o)];
      if (pixels) actor.rise = pixels * img.scaleY;
      if (o.path) {
        actor.resident = new Resident(o.id, body, foot, this.map, o.path);
        this.residents.push(actor.resident);
      }
      // 以失名者模樣站在地圖上的角色（信使馬、酒杯小妖）用戰鬥的正式圖
      if (foe) actor.setPose = mapFigure(img, foe.id, this.d.zone.id, o.height ?? foe.height,
        o.sprite.endsWith('blank') ? 'blank' : 'restored', body.startsWith('detail-') && this.textures.exists(body));
      if (SHEETS[body]) actor.shade = footShade(this, 22).setPosition(x, img.y).setDepth(img.depth - 1);
      this.sunShadows?.track(img, 'folk');
      this.actors.push(actor);
      return;
    }
    const foe = this.d.foes.find((f) => f.id === o.foe)!, calm = this.d.calmed.includes(o.id);
    const pose = calm ? 'restored' : 'blank', hard = isTooHard(foe.level, this.d.childGrade);
    const img = this.add.image(x, y, mapBody(this.textures, foe.id, pose)).setOrigin(0.5, 0.95).setScale(0.13).setDepth(y), actor: Actor = { o, img, home: foot, goal: foot };
    this.tinted.push(img);
    if (!calm) {
      actor.tag = lettered(this.add.text(x, y - 62, hard ? '困難' : gentleName(foe.id, foe.name), { fontFamily: mapFont('sans'), fontSize: '13px', fontStyle: 'bold', color: hard ? '#fff6e0' : INK, backgroundColor: hard ? '#8f2d1b' : '#f7eed6', padding: { x: 6, y: 2 }, resolution: this.d.dpr }).setOrigin(0.5, 1).setDepth(95000));
    }
    actor.setPose = mapFigure(img, foe.id, this.d.zone.id, o.height ?? foe.height, pose, false, rise => {
      actor.rise = rise;
      actor.tag?.setText(hard ? '困難' : gentleName(foe.id, foe.name)).setY(img.y - rise);
    });
    this.actors.push(actor);
  }

  /** 室內的昏暗：一張低解析的暗幕，在火光與門口挖出亮處 */
  private dusk(room: string, W: number, H: number, lights: Lights): void {
    const cell = 6, key = this.props.make(`${this.d.zone.id}-${room}-dusk`, () => {
      const el = document.createElement('canvas'); el.width = Math.ceil(W / cell); el.height = Math.ceil(H / cell);
      const g = el.getContext('2d')!; g.fillStyle = '#17110c'; g.fillRect(0, 0, el.width, el.height); g.globalCompositeOperation = 'destination-out';
      const hole = (x: number, y: number, r: number, a: number, c = '0,0,0') => { const s = g.createRadialGradient(x / cell, y / cell, 0, x / cell, y / cell, r / cell); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(0, 0, el.width, el.height); };
      hole(W / 2, H / 2, Math.max(W, H) * 0.66, 0.64);
      for (const [x, y, r] of lights.fires) hole(x, y, r * 1.5, 0.95);
      const gate = this.gates[0]!; hole(gate.x, gate.y, 120, 0.8);
      // 火光的暖色直接畫進暗幕，不必再疊一張大光暈
      g.globalCompositeOperation = 'source-over';
      for (const [x, y, r] of lights.fires) hole(x, y, r * 1.35, 0.4, '255,158,62');
      return el;
    });
    this.add.image(0, 0, key).setOrigin(0).setDisplaySize(W, H).setDepth(90000).setAlpha(0.62);
    // 手邊的一小圈燭光，跟著人走
    this.torch = this.add.image(0, 0, 'air', 'glow').setScale(1.5).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD).setDepth(90500);
  }

  /** 晨昏色調：0 清冷，1 溫暖。直接染在圖上，不多蓋一層 */
  private tone(k: number): void {
    const snow = this.map.ground === 'snow', mix = (to: Phaser.Display.Color) => { const c = Phaser.Display.Color.Interpolate.ColorWithColor(COOL, to, 100, k * 100); return Phaser.Display.Color.GetColor(c.r, c.g, c.b); }, tint = mix(snow ? MILD : WARM), cold = snow ? mix(CLEAR) : tint;
    for (const i of this.tinted) i.setTint(tint);
    for (const i of this.wintry) i.setTint(cold);
    this.localLight?.tone(tint);
    this.passers?.tone(tint);
  }

  /** 在房間裡 */
  get indoors(): boolean { return !!this.d?.room; }
  /** 玩家目前的位置（存檔用）；在室內時記成建築門外 */
  get where(): [number, number] {
    if (this.d.room) { const [c, r] = doorstep(this.d.zone, this.d.room); return [(c + 0.5) * TILE, (r + 0.5) * TILE]; }
    return [Math.round(this.party.x), Math.round(this.party.y)];
  }

  /** 走進門或走出門：暗場之後換圖 */
  pass(g: Gate): void {
    if (this.busy || g.to === 'kingdom' || g.to === 'zone') return;
    this.busy = true;
    emit('near', (this.near = null));
    const room = g.to === 'room' ? g.id : null, [c, r] = room ? roomZone(this.d.zone, room).spawn : doorstep(this.d.zone, this.d.room!);
    const go = () => { this.passing = true; this.scene.restart({ ...this.d, room, back: true, quiet: false, at: [(c + 0.5) * TILE, (r + 0.5) * TILE] } satisfies ZoneInit); };
    if (this.d.still) return go();
    this.cameras.main.once('camerafadeoutcomplete', go);
    this.cameras.main.fadeOut(240, 18, 11, 6);
  }

  /** 標出主線與支線的目標。目標在屋裡時標在門口，人在屋裡而目標在外面時標在出口 */
  point(pins: Pin[]): void {
    this.pins = pins;
    this.targets = new Set(pins.map((p) => p.id));
    if (!this.ready) return;
    for (const m of this.marks) m.text.destroy();
    this.ring();
    const seen = new Set<string>();
    this.marks = pins.flatMap((pin) => {
      const at = this.spotOf(pin.id), key = at?.join();
      if (!key || seen.has(key)) return [];
      seen.add(key);
      const [sign, color, art] = PIN[pin.kind], drawn = this.textures.exists(art), parts: Phaser.GameObjects.GameObject[] = [];
      if (drawn) parts.push(this.add.image(0, 0, art).setOrigin(0.5, 1).setDisplaySize(38, 38));
      if (!drawn || pin.kind !== 'main') parts.push(lettered(this.add.text(0, drawn ? -6 : 0, sign, { fontFamily: mapFont('kai'), fontSize: drawn ? '20px' : '26px', fontStyle: 'bold', color, stroke: '#fbf4dc', strokeThickness: drawn ? 3 : 5, resolution: this.d.dpr }).setOrigin(0.5, 1)));
      return [{ pin, text: this.add.container(0, 0, parts).setDepth(95000) }];
    });
  }
  /** 每個能互動的點都有光環，門口另外畫。要靠自己找的線索和別的東西一樣淡，免得洩漏位置；埋著的不畫 */
  private ring(): void {
    for (const h of [...this.halos, ...this.sills]) h.halo.destroy();
    this.sills = this.gates.map((g) => ({ g, halo: new Halo(this, 'door', 56, this.d.still) }));
    this.halos = this.map.objects.flatMap((o) => {
      const pin = this.pins.find((p) => p.id === o.id);
      if (this.underground(o) || asleep(o, this.d.unmet) || (o.kind === 'foe' && this.d.calmed.includes(o.id) && !pin)) return [];
      // 進得去的房屋只亮門口；其他房屋亮在牆腳
      if (o.kind === 'building' && this.gates.some((g) => g.id === o.door?.to || g.id === o.id)) return [];
      const kind = pin && !pin.shy ? pin.kind : o.kind === 'foe' ? 'foe' : 'folk';
      return [{ o, a: this.actors.find((e) => e.o === o), halo: new Halo(this, kind, o.kind === 'building' ? 60 : Math.max(pin ? 60 : 46, Math.min(120, (o.size?.[0] ?? 1) * TILE * 0.95)), this.d.still) }];
    });
  }
  private glow(time: number): void {
    for (const { o, a, halo } of this.halos) {
      const [w, h] = o.size ?? [1, 1], x = a ? a.img.x : (o.at[0] + w / 2) * TILE, y = a ? a.img.y - 1 : (o.at[1] + h) * TILE - 5;
      halo.update(x, y, (a ? a.img.depth : y) - 2, this.near?.id === o.id, a ? a.img.visible : true, time);
    }
    for (const { g, halo } of this.sills) halo.update(g.x, g.y, g.y - 30, this.near?.id === g.id, true, time);
  }
  private spotOf(id: string): [number, number] | null {
    const top = (o: ZoneObject): [number, number] => [(o.at[0] + (o.size?.[0] ?? 1) / 2) * TILE, o.at[1] * TILE - 2];
    const o = this.map.objects.find((e) => e.id === id), a = this.actors.find((e) => e.o === o);
    // 湯瑪在糧倉字牆前，火漆印放到門邊，讓兩種結局的末字都能讀完。
    if (a && !this.d.room && this.map.id === 'millstone' && id === 'thomas' && this.map.objects.some(e => e.id === 'granary' && 'wall' in e && e.wall)) {
      return [a.img.x + 33, a.img.y - 58];
    }
    if (o) return a ? [a.img.x, a.img.y - (a.rise ?? (a.shade ? 62 : 66))] : top(o);
    if (this.d.room) return stepPin(this.gates[0]!);
    const room = this.d.zone.rooms?.find((r) => r.objects.some((e) => e.id === id)), door = room && this.map.objects.find((e) => e.door?.to === room.id)?.door;
    return door ? [(door.at[0] + 0.5) * TILE, door.at[1] * TILE - 4] : null;
  }
  private pin(time: number): void {
    for (const m of this.marks) { const { pin, text } = m, at = this.spotOf(pin.id); if (!at) continue; m.at = at; text.setPosition(at[0], at[1] - (this.d.still ? 0 : 4 + Math.sin(time / 200) * 4)); if (pin.shy) text.setVisible(!!this.d.room || Math.hypot(at[0] - this.party.x, at[1] - this.party.y) < TILE * 2.6); }
  }

  /** 失名者的名牌寫在頭上。碰到「？」、菜圃或畫面下面的按鈕，就再往上一點；要移太遠的改成淡掉（aloft.ts 的 perch） */
  private label(time: number, delta: number): void {
    const { x: l, y: t } = this.cameras.main.worldView, ease = this.d.still ? 1 : Math.min(1, delta / 160), others: Patch[] = [];
    // 記號上下晃八點，照晃到最高的時候算
    for (const { at, text } of this.marks) if (at && text.visible) others.push({ left: at[0] - 19, right: at[0] + 19, top: at[1] - 46, bottom: at[1] });
    const bed = this.bodies.get(PLOT);
    if (bed?.active) { const { x, y, displayWidth: w, displayHeight: h } = bed; others.push({ left: x - w / 2, right: x + w / 2, top: y - h, bottom: y }); }
    // 鎮上的鏡頭放大倍率就是螢幕密度，地圖上一點等於畫面一點
    const under = [...buttons.values()].map((b) => ({ left: b.left + l, right: b.right + l, top: b.top + t, bottom: Infinity }));
    for (const a of this.actors) {
      const { tag, img } = a;
      if (!tag) continue;
      const x = tagCenter(img.x, tag.displayWidth, l, this.cameras.main.worldView.width);
      if (x === null) { tag.setAlpha(0); continue; }
      const y = img.y - (a.rise ?? 62), box = { left: x - tag.displayWidth / 2, right: x + tag.displayWidth / 2, top: y - tag.displayHeight, bottom: y };
      const { lift, alpha } = perch(box, others, under), first = a.lift === undefined;
      a.lift = first ? lift : a.lift! + (lift - a.lift!) * ease;
      tag.setPosition(x, y - a.lift + (this.d.still ? 0 : Math.sin(time / 400) * 2)).setAlpha(first ? alpha : tag.alpha + (alpha - tag.alpha) * ease);
      if (tag.alpha > .1) others.push({ ...box, top:tag.y-tag.displayHeight, bottom:tag.y });
    }
    others.push(...under);
    this.names.update(this.actors, this.near, this.marks, others, this.party);
  }

  private streetObjects(lights: Lights) {
    this.clearAfter?.();
    this.street.sync(this, this.map.objects, this.d.completed ?? [], this.d.fresh ?? [], lights,
      (o, own) => { this.place(o, own); this.lay(o); },
      id => { this.glints.delete(id); this.chests.delete(id); });
    this.actors = this.actors.filter(a => a.img.active);
    const current = new Map(this.map.objects.map(o => [o.id, o]));
    this.residents.length = 0;
    for (const a of this.actors) {
      const next = current.get(a.o.id)!;
      if (next.path && next.kind === 'npc') {
        a.resident ??= new Resident(next.id, bodyOf(next), a.home, this.map, next.path);
        if (this.ready) a.resident.refresh(this.map, next.path);
        this.residents.push(a.resident);
      } else delete a.resident;
      a.o = next;
    }
    this.covers = this.covers.filter(c => c.img.active);
    this.sight = this.sight.filter(img => img.active);
    this.tinted = this.tinted.filter(img => img.active);
    this.clearAfter = dressAfter(this, this.map, null, this.d.completed, this.tinted);
    this.clearTraces?.();
    this.clearTraces = mountTraces(this, this.map);
  }

  private streetAir(lights: Lights, w: number, h: number) {
    const stop = !this.d.room && halted(this.d.zone.id, this.d.completed), key = JSON.stringify([lights, stop, this.gates.filter(g => g.edge)]);
    if (this.clearAir && key === this.lighting) return;
    this.clearAir?.();
    this.lighting = key;
    this.clearAir = collect(this, () => {
      this.air = new Air(this, this.d.still, this.d.restored, !!this.d.room, stop ? { ...lights, chimneys: [...lights.chimneys, ...this.flues] } : lights, this.gates, w, h, stop, this.map.ground === 'snow');
    });
  }

  /** 「減少動態」改過了：照新的設定重畫，人留在原地，在屋裡的還在屋裡 */
  redraw(still: boolean): void {
    if (!this.ready || this.passing || this.d.still === still) return;
    this.d = { ...this.d, still };
    // 正在開門：門開了自然照新的設定畫
    if (this.busy) return;
    this.passing = true;
    this.scene.restart({ ...this.d, back: true, quiet: true, at: [this.party.x, this.party.y] } satisfies ZoneInit);
  }

  /** 街上交任務只替換有變化的物件，保留鏡頭、隊伍、行走中的鎮民與探索霧。 */
  refresh(now: Town): void {
    if (now.zone.id !== this.d.zone.id) return;
    // 正在開門或換場：先記著，畫面好了再換，不能丟掉
    if (!this.ready || this.busy || this.passing) { this.owed = now; return; }
    const { completed, fresh, calmed } = now, zone = this.settled(now.zone);
    if (this.d.room) {
      this.passing = true;
      this.scene.restart({ ...this.d, zone, completed, fresh, calmed: [...calmed], back: true, quiet: true, at: [this.party.x, this.party.y] } satisfies ZoneInit);
      return;
    }
    this.stopWalk();
    this.inspection.clear();
    this.d = { ...this.d, zone, completed, fresh };
    this.map = zone;
    this.gates = gatesOf(zone, null);
    const lights = emptyLights();
    if (this.d.restored && this.lamp) {
      const fire = this.props.look('lamp-lit').spots.fire;
      if (fire) lights.fires.push([this.lamp.x + fire[0], this.lamp.y - fire[1], fire[2]]);
    }
    this.streetObjects(lights);
    this.passers?.refresh(zone);
    for (const id of calmed) this.calm(id);
    this.streetAir(lights, zone.rows[0]!.length * TILE, zone.rows.length * TILE);
    this.daylight?.relight(lights);
    this.localLight?.relight(lights);
    this.tone(this.d.restored ? 1 : 0);
    this.point(this.pins);
    this.smell(this.party.x, this.party.y);
    this.near = null;
    emit('near', null);
    this.tick = 100;
  }

  /** 小龍從這一刻起跟著走 */
  befriend(): void {
    if (!this.d.alone) return;
    this.d.alone = false; this.d.unmet = false;
    this.party.dragon.setVisible(!attire.resting);
    this.party.together = true;
    this.ring();
  }

  /** 事件解開：墨線從這裡長回整座鎮 */
  restore(redress?: () => void): void {
    // 回程聽寫會立刻打開。先交付牆字和任務結果，再讓光線與霧慢慢轉場。
    if (!this.d.room) redress?.();
    this.d.restored = true;
    const { x, y } = this.party, run = { r: 180, k: 0 };
    this.air.thaw();
    this.tweens.add({
      targets: run, r: 1900, k: 1, duration: this.d.still ? 1 : 2600, ease: 'Quad.in',
      onUpdate: () => { this.blank?.wipe(x, y, run.r, true); this.tone(run.k); },
      onComplete: () => { this.blank?.image.setAlpha(0); this.tone(1); this.ignite(); if (this.d.room) redress?.(); },
    });
  }

  private ignite(): void {
    if (!this.lamp) return;
    const lit = this.props.look('lamp-lit');
    this.lamp.setTexture(lit.key);
    if (!lit.spots.fire) return;
    const [dx, up, radius] = lit.spots.fire;
    this.localLight?.ignite(this.lamp.x + dx, this.lamp.y - up, radius);
    this.daylight?.lamp(this.lamp.x + dx, this.lamp.y - up, radius * .54);
  }

  openChest(id: string): void {
    this.d.opened.push(id);
    this.chests.get(id)?.setTexture(this.props.look(this.textures.exists(openedKey(id)) ? openedKey(id) : 'chest-open').key).setVisible(true);
    this.smell(this.party.x, this.party.y);
  }

  /** 剛看過、人還在旁邊的東西。走開幾步就忘記，回頭可以再看 */
  private seen = new Set<string>();
  /** 看過了：旁邊擠著還沒看過的，按鈕就輪到它。大桌子、站著的人才不會一直佔著 */
  looked(id: string): void { this.seen.add(id); }

  /** 碰一下：牠跳起來、鐘晃了晃。關掉動畫時不動，聲音與說明文字照常 */
  touch(id: string, move: Move): void {
    const img = this.bodies.get(id) ?? this.actors.find((a) => a.o.id === id)?.img;
    if (img && !this.d.still) nudge(this, img, move);
  }

  calm(id: string): void {
    const a = this.actors.find((e) => e.o.id === id);
    if (!a || this.d.calmed.includes(id)) return;
    this.d.calmed.push(id);
    a.tag?.destroy();
    delete a.tag;
    a.setPose?.('restored');
  }

  /** 鎮民：玩家靠近就停下來轉身，走遠了再繼續走 */
  private stroll(a: Actor, dt: number, time: number, flow: Traffic): void {
    const { img } = a, dx = this.party.x - img.x, dy = this.party.y - (img.y - 20);
    if (img.texture.key === 'npc-king-dog-rest') { img.setFlipX(dx < 0); return; }
    const near = Math.hypot(dx, dy) < (this.inspection.has(a.o.id) ? 82 : 70);
    const pose = !a.o.path && gestureFrame(a.o.id, near, time, this.d.still, this.d.completed);
    if (pose && !a.setPose && this.textures.exists(pose)) {
      if (img.texture.key !== pose) img.setTexture(pose);
      return;
    }
    const patrol = a.resident;
    if (!near && !this.d.room && !this.d.still && !this.targets.has(a.o.id) && (!patrol || patrol.rest > 0)) {
      const col = img.x / TILE - .5, row = (img.y - 20) / TILE - .5;
      const local = time + a.home.x * 7;
      const cue = errand(this.map, a.o.id, col, row, local + (patrol ? patrol.rest : 0));
      if (cue) {
        const turn = a.visit ??= { dx: 0, dy: 1, rotation: 0 };
        const elapsed = patrol ? 3300 * (1 - patrol.rest / patrol.duration) : local % VISIT_CYCLE;
        turnTo(turn, cue, col, row, elapsed);
        face(img, bodyOf(a.o), turn.dx, turn.dy);
        img.setRotation(turn.rotation);
        if (patrol) patrol.rest -= dt;
        return;
      }
    }
    if (a.visit) { delete a.visit; img.setRotation(0); face(img, bodyOf(a.o), 0, 1); }
    if (!patrol) { if (near) face(img, bodyOf(a.o), dx, dy); return; }
    const locked = this.targets.has(a.o.id) || this.walk?.target === a.o.id;
    if (!this.d.still && !locked && !patrol.requested) {
      requestWalk(this.textures, patrol.body, loadImage);
      patrol.requested = true;
    }
    patrol.tick(this.map, dt, sun.now, img.scaleX, flow, near, locked);
    if (patrol.dx || patrol.dy) {
      face(img, patrol.body, patrol.dx, patrol.dy, patrol.frame, this.d.still);
      img.setPosition(patrol.x, patrol.y + 20).setDepth(patrol.y + 20).setRotation(0);
      return;
    }
    if (near) face(img, patrol.body, dx, dy);
    else if (img.texture.key.endsWith('~walk')) {
      const view = standingView(img.texture.key, img.frame.name);
      if (this.textures.exists(view)) img.setTexture(view);
    }
    img.setRotation(near || locked || this.d.still || patrol.rest <= 0 ? 0
      : restPose(patrol.role.job, 1 - patrol.rest / patrol.duration, sun.now));
  }
  /** 失名者：在原地附近徘徊 */
  private roam(a: Actor, dt: number): void {
    const cx = a.img.x, cy = a.img.y - TILE / 2, dx = a.goal.x - cx, dy = a.goal.y - cy, d = Math.hypot(dx, dy);
    if (d < 4) {
      const g = { x: a.home.x + Phaser.Math.Between(-52, 52), y: a.home.y + Phaser.Math.Between(-34, 34) };
      if (!isBlocked(this.map, Math.floor(g.x / TILE), Math.floor(g.y / TILE))) a.goal = g;
      return;
    }
    const q = step(this.map, cx, cy, (dx / d) * dt * 0.022, (dy / d) * dt * 0.022);
    if (Math.hypot(q.x - cx, q.y - cy) < 0.01) a.goal = a.home;
    a.img.setPosition(q.x, q.y + TILE / 2).setDepth(q.y + TILE / 2).setFlipX(dx > 0);
  }
  /** 只走到公開主線的互動範圍，對話、開門和開戰仍由玩家決定。 */
  /** 只在決定站位和按鈕剛出現時，查眼前的屋簷及矮牆。 */
  private obstructed(x: number, y: number) {
    const point = { x, y, visible: true, depth: y };
    return this.covers.some(c => y < c.b && y > c.t - 12 && x + 12 > c.l && x - 12 < c.r && overlaps(c.img, point)) ||
      this.sight.some(img => img.visible && img.depth > y && img.y - img.displayHeight < y &&
        Math.abs(img.x - x) < img.displayWidth / 2 + 8 && overlaps(img, point));
  }

  private walk: { target: string; gate: boolean; steps: [number, number][] } | null = null;

  /** 目標還沒擺上地圖（墨線正在長回來）時先記住，畫面換好再出發 */
  private wanted: string | null = null;
  /** wanted 是從地圖點的 */
  // 從手札或城鎮地圖明確點的物件，停在旁邊時別讓整棟建築搶走按鈕。
  private inspection = new Set<string>();
  private any = false;
  stopWalk(): void {
    this.wanted = null;
    if (!this.walk) return;
    this.walk = null;
    this.nudge = 0;
    emit('guiding', false);
  }

  /** 帶路。any：從城鎮地圖點的地方，不必是任務目標，也可以是出口 */
  guideTo(id: string, any = false): void {
    if (!this.ready || this.busy || hold.on || !(any || this.pins.some(p => p.id === id && p.kind !== 'open' && !p.shy))) return;
    this.inspection.clear();
    this.any = any;
    // 正要重畫：畫好了再出發
    if (this.passing) { this.wanted = id; return; }
    const object = this.map.objects.find(o => o.id === id);
    const room = this.d.zone.rooms?.find(r => r.objects.some(o => o.id === id));
    // 跨房間一次只到門口，進出後依眼前的地圖重新計算。
    // 從地圖點一棟進得去的房子，就走到門前
    const door = any ? object?.door?.to ?? room?.id ?? id : room?.id;
    const gate = (!object || (any && object.door)) && this.gates.find(g => this.d.room ? g.to === 'town' : g.id === door);
    // 人在屋裡、要去的地方在外面：先出門再走
    if (any && gate && this.d.room) { this.wanted = id; return this.pass(gate); }
    if (!object && !gate) { this.wanted = id; return emit('hint', '墨線還在慢慢長回來，等一下就能出發。'); }
    if (any && object && !gate && (object.kind === 'clue' || object.kind === 'npc' ||
        (object.kind === 'chest' && !this.underground(object) && !this.d.opened.includes(id)))) this.inspection.add(id);
    const route = (goals: [number, number][]) => routeTo(this.map, this.party.x, this.party.y, goals);
    const way = gate && approach(this.map, gate);
    let steps = way ? route([way.tile]) : [];
    if (object && !gate) {
      const actor = this.actors.find(a => a.o === object);
      const at: [number, number] = actor ? [Math.floor(actor.img.x / TILE), Math.floor((actor.img.y - 20) / TILE)] : object.at;
      const spots = standTiles({ ...object, at }).filter(([c, r]) => !isBlocked(this.map, c, r));
      const selected = (x: number, y: number) => this.closest(x, y) === object;
      // 先試可抵達的格心。若門口搶走了按鈕，沿著同一格再挪半步，不改門的感應距離。
      const choices = spots.filter(([c, r]) => selected((c + .5) * TILE, (r + .5) * TILE));
      steps = visibleApproach(choices, route, (x, y) => this.obstructed(x, y));
      if (!steps.length) {
        steps = route(spots.filter(tile => stance(tile, selected)));
        const end = steps.at(-1);
        if (end) {
          const point = stance([Math.floor(end[0] / TILE), Math.floor(end[1] / TILE)], selected);
          if (point) steps.push(point);
        } else steps = route(spots);
      }
    }
    if (!steps.length) { this.inspection.clear(); return emit('hint', '這裡走不過去，換個地方再試試。'); }
    if (gate && gate.edge && way) steps.push(way.end);
    this.walk = { target: gate ? gate.id : id, gate: !!gate, steps };
    emit('guiding', true);
  }

  private movement(distance: number, held: boolean, dt: number): [number, number] {
    // 開門的暗場裡不能忘了要去哪裡
    if (stick.x || stick.y) this.inspection.clear();
    if ((held && !this.busy) || stick.x || stick.y) this.stopWalk();
    if (held) this.pace.stop();
    if (!this.walk) { const { x, y } = this.d.still ? stick : this.pace.toward(stick.x, stick.y, dt); return [x * distance, y * distance]; }
    const { steps } = this.walk;
    while (steps.length) {
      const [x, y] = steps[0]!, dx = x - this.party.x, dy = y - this.party.y;
      const remaining = Math.hypot(dx, dy);
      if (remaining > .01) {
        const k = Math.min(1, distance / remaining);
        return [dx * k, dy * k];
      }
      steps.shift();
    }
    this.stopWalk();
    this.tick = 100;
    return [0, 0];
  }

  /** 被鎮民擋住、還一直往前推的時間（毫秒） */
  private nudge = 0;
  /** 會走動的鎮民不佔格子，改用距離擋住玩家；往外走永遠可以 */
  private crowded(x: number, y: number): boolean {
    for (const a of this.actors) {
      if (!a.o.path) continue;
      const ax = a.img.x, ay = a.img.y - 20, d = Math.hypot(x - ax, y - ay);
      if (d < 24 && d < Math.hypot(this.party.x - ax, this.party.y - ay)) return true;
    }
    return false;
  }

  override update(time: number, delta: number): void {
    const dt = Math.min(delta, 50), { map, party } = this, held = hold.on || this.busy, v = held ? 0 : (136 * (1 + boots.pace) * dt) / 1000;
    const [dx, dy] = this.movement(v, held, dt);
    const attemptedY = party.y + dy;
    const move = this.walk || held ? step : cornerStep;
    const p = move(map, party.x, party.y, dx, dy);
    // 鎮民見人就停下來，剛好站在窄路上會永遠擋著：先試著貼身繞過，持續往前就讓路
    if ((dx || dy) && this.crowded(p.x, p.y)) {
      this.nudge += dt;
      if (this.nudge < (this.walk ? 120 : 240)) {
        if (!this.crowded(p.x, party.y)) p.y = party.y;
        else if (!this.crowded(party.x, p.y)) p.x = party.x;
        else { p.x = party.x; p.y = party.y; }
      }
    } else if (this.nudge && !this.crowded(p.x, p.y)) this.nudge = 0;
    if (!this.d.room && (p.x!==party.x || p.y!==party.y)) {
      const b = townBridge(map,p.x,p.y);
      if (b && !townBridge(map,party.x,party.y)) {
        if (mayPass(b)) emit('hint',b.name);
        else { p.x=party.x; p.y=party.y; this.stopWalk(); }
      }
    }
    party.moveTo(p.x, p.y, dt, held);
    if (this.northView && (p.y < 10 * TILE || this.cameras.main.followOffset.y !== 35)) {
      const cam = this.cameras.main, offset = northOffset(p.y, cam.height / cam.zoom, below());
      if (cam.followOffset.y !== offset) cam.setFollowOffset(cam.followOffset.x, offset);
    }
    if (party.steps.landed) emit('step', this.sole(p.x, p.y));
    this.groundTrail?.update(p.x, p.y, '', dt, party.steps);
    this.torch?.setPosition(p.x, p.y - 26);
    if (this.blank?.image.alpha) this.blank.wipe(p.x, p.y, 230 * (1 + boots.sight));
    const flow: Traffic = { player: party, peers: this.residents, dx, dy };
    if (party.guide.visible) flow.guide = party.guide;
    if (party.dragon.visible) flow.pet = party.dragon;
    for (const a of this.actors) {
      if (!held && !this.d.calmed.includes(a.o.id)) { if (a.o.kind === 'npc') this.stroll(a, dt, time, flow); else this.roam(a, dt); }
      a.shade?.setPosition(a.img.x, a.img.y).setDepth(a.img.depth - 1).setVisible(a.img.visible).setAlpha(a.img.alpha);
    }
    this.nursery?.step(this.cameras.main.worldView);
    this.passers?.update(dt, sun.now, held, flow, this.cameras.main.worldView);
    this.pin(time); this.glow(time);
    this.clues.hear(p.x, p.y, dt, held);
    this.sniff?.setPosition(party.dragon.x, party.dragon.y - (this.d.big > 1 ? 55 : 30));
    for (const c of this.covers) {
      const goal = c.hide ? c.faded : 1, now = c.img.alpha;
      if (now !== goal) c.img.setAlpha(this.d.still || Math.abs(goal - now) < 0.02 ? goal : now + (goal - now) * Math.min(1, dt * 0.009));
      if (c.img.alpha < 1 && !this.d.room) {
        const tree = this.canopies.has(c.img);
        if (tree || c.wall) this.streetBases.show(c.img, tree);
      }
    }
    this.streetBases.finish();
    const sky = this.sky?.update(time, held || document.hidden, party, this.clearings, this.blank?.image), halt = !!sky?.now.still;
    if (this.daylight) this.daylight.halted = halt;
    this.air.update(sky?.time ?? time, dt, this.daylight?.update(delta, party, held, sky?.now), sky?.now);
    this.localLight?.update(dt, held);
    this.motion?.update(time, dt, p.x, p.y, this.d.restored, halt);
    if (this.water && this.daylight) this.water.update(dt, held || halt, this.daylight.light, this.daylight.gleams());
    if (this.busy) return;
    if (this.owed) { const now = this.owed; this.owed = null; return this.refresh(now); }
    // 走到房間門口的最外緣，直接走出去
    if (this.d.room && !held && stick.y > 0.3 && leaving(this.gates[0]!, p.x, p.y, attemptedY)) return this.pass(this.gates[0]!);
    if ((this.tick += dt) < 100) return;
    this.tick = 0;
    const view = this.cameras.main.worldView;
    for (const c of this.covers) {
      // 舊的輪廓只試腳上 8～30 像素。枝梢或簷口只碰到頭時，再試一次肩膀到頭頂。
      const covers = (who: Phaser.GameObjects.Image, height: number) => who.visible && who.depth < c.b &&
        who.y > c.t - (this.d.room ? 0 : 12) && who.x + 12 > c.l && who.x - 12 < c.r &&
        (!!this.d.room || overlaps(c.img, who) || (height > 30 && (c.wall || this.canopies.has(c.img)) &&
          overlaps(c.img, { x: who.x, y: who.y - height + 30, visible: true, depth: who.depth })));
      c.hide = covers(party.hero, 1.35 * PER_METER) || covers(party.dragon, (this.d.big > 1 ? 1.5 : .7) * PER_METER) ||
        covers(party.guide, 1.6 * PER_METER);
      // 畫面外的房屋與樹不必送去繪製；留一點邊，走路時不會突然冒出來
      const pad = Math.max(80, c.img.displayHeight * .35);
      c.img.visible = c.r > view.x - pad && c.l < view.right + pad && c.b > view.y - pad && c.t < view.bottom + pad;
      if (!this.d.room && !c.hide && c.img.visible) c.hide = sheltered(c, party, this.actors, this.sight);
    }
    this.clues.look(p.x, p.y); this.smell(p.x, p.y);
    emit('tread', ...this.where);
    const best = this.closest(p.x, p.y);
    // 繞向視線較好的位置時，按鈕可能在屋後提早亮起。走完這一小段再停，門口照舊。
    if (this.walk && best?.id === this.walk.target &&
        (this.walk.gate || !this.obstructed(p.x, p.y))) this.stopWalk();
    if (best !== this.near) emit('near', (this.near = best));
    this.label(time, delta);
    emit('fps', this.game.loop.actualFps); pace(this.game.loop.actualFps);
  }

  /** 霧要讓開的地方：失名者、任務要找的、門口和出口 */
  private clearings = (): Spot[] => {
    const out: Spot[] = [];
    for (const a of this.actors) if (a.o.kind === 'foe' && a.img.visible) out.push([a.img.x, a.img.y - 30, 84, .84]);
    for (const { text } of this.marks) if (text.visible) out.push([text.x, text.y + 34, 78, .72]);
    for (const g of this.gates) out.push([g.x, g.y - 12, 74, .7]);
    return out;
  };

  /** 腳下的聲音：木地板與橋是木頭，石板與卵石是石頭，其餘是草與泥 */
  private sole(x: number, y: number): Ground {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE), tile = this.map.rows[r]?.[c];
    if (tile === 'B') return townBridge(this.map,x,y)?.material ?? 'wood';
    if (tile === '_') return 'wood';
    if (this.d.room) return 'stone';
    const g = groundAt(this.map, c, r);
    return g === 'flag' || g === 'cobble' ? 'stone' : 'grass';
  }

  /** 手邊最近、可以互動的東西；站在門口時門優先。安撫過的失名者平常不必理，但任務要找牠時仍要能互動 */
  private closest(x: number, y: number): Near | null {
    const priority = this.inspection.size ? this.inspection : this.targets;
    const at = (o: ZoneObject) => { const a = this.actors.find((e) => e.o === o); return a && { x: a.img.x, y: a.img.y - 20 }; };
    for (const o of this.seen.size ? this.map.objects : []) {
      const p = at(o) ?? { x: (o.at[0] + (o.size?.[0] ?? 1) / 2) * TILE, y: (o.at[1] + (o.size?.[1] ?? 1) / 2) * TILE };
      if (Math.hypot(p.x - x, p.y - y) > TILE * (2.5 + Math.max(...(o.size ?? [1, 1])) / 2)) this.seen.delete(o.id);
    }
    const best = nearest(this.map.objects, this.gates, x, y, priority,
      (o) => (o.kind === 'foe' && this.d.calmed.includes(o.id) && !this.targets.has(o.id)) || (this.underground(o) && o !== this.scent?.o) || asleep(o, this.d.unmet),
      // 還在讀的時候先不換，讀完再輪
      at, (o) => !hold.on && this.seen.has(o.id));
    return besideChest(best, this.map, x, y, priority, this.d.opened);
  }
}
