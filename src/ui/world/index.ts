import { releaseWalk } from '../../../assets/map/folk066/originals.ts';
import { towns } from '../../../assets/map/millstone/scenery.ts';
import { streetPicture } from '../../../assets/map/streets/facades.ts';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { cityGate } from './country.ts';
import { compact, ImageQueue, TownSheets } from '../../../assets/map/town048/stream.ts';
import { forgetBounds } from './gait.ts';
/** 遊戲世界的外殼：啟動 Phaser、處理解析度、切換三個場景 */
import Phaser from 'phaser';
import { fieldNodes } from './fx/perspective.ts';
import { BattleScene, type BattleInit } from './BattleScene.ts';
import { dataUri, FIGURES, loadImage } from './figures.ts';
import { Nap } from './nap.ts';
import { Veil } from './veil.ts';
import { loadDrawn, loadSheet, mount, ready, TownFiles, townOrder } from './sheet.ts';
import { foeSkin } from '../battle-art.ts';
import { guardLoop, type Loop } from '../loop-guard.ts';
import type { Live } from '../crossing.ts';
import { still } from '../motion.ts';
import { foeOnMap, foeReady, inkOf, inkOnMap, keepInk } from './foe-map.ts';
import { gentle } from '../../../assets/gentle/mode.ts';
import { gentleBody } from '../../../assets/gentle/display.ts';
import { ICON, LIFE } from '../art-list.ts';
import { BattleImages } from '../../../assets/runtime/capacity/battle.ts';
import { KingdomScene, type KingdomInit } from './KingdomScene.ts';
import { attire, emit, hold } from './link.ts';
import { traceFrames } from './frame-trail.ts';
import { REHEARSAL, Rehearsal, strikeRehearsal } from './rehearsal.ts';
import { skyPack } from './skies.ts';
import { partySheets, SHEETS, suitSheets, townSheets } from './props.ts';
import { ZoneScene, type ZoneInit } from './ZoneScene.ts';

type Rest<T> = Omit<T, 'dpr' | 'still'>;

// 只預解碼第一幀會投影的屋舍和樹木，避免地面合成時一次補解整鎮原圖。
const casters = new Set(Object.values(towns).flatMap(t =>
  [...Object.values(t.houses), ...t.trees].map(id => 'town-' + id)));

/** 進鎮時會拿來畫地面、遠景與影子的圖 */
const DRAWN = /^(ground-|town-|street-|trace-|vista-|ridge-)/;

export class World {
  private files?: TownFiles;
  /** 一個鎮約兩百張圖。一次只抓六張要排三十幾輪，進鎮會從三秒變成六秒 */
  private readonly images = new ImageQueue<HTMLCanvasElement | HTMLImageElement>((url) => (this.drawn.has(url) ? loadDrawn(url, this.drawn.get(url), this.files) : loadSheet(url, 0, this.files)), 24);
  private readonly shadows = new ImageQueue((url: string) => loadDrawn(url, false, this.files), 5);
  /** 進鎮要拿來畫別張圖的（false）、要裁邊的鎮民（true） */
  private readonly drawn = new Map<string, boolean>();
  private readonly towns = new TownSheets();
  /** 每個地區要留著哪些圖。換場前照它再登記一次：中間可能有別趟改過名單 */
  private readonly lists = new Map<string, readonly string[]>();
  private readonly battleImages = new BattleImages();
  /** 戰鬥前所在的場景，結束後回到原地 */
  private place: 'kingdom' | 'zone' | null = 'kingdom';
  private basics: Promise<unknown> | null = null;
  private readonly nap: Nap;
  /** 地圖畫好的時候是哪一種；和現在的設定不同就要重畫 */
  private drew = still();
  private constructor(private game: Phaser.Game, private dpr: number, parent: HTMLElement) {
    this.veil = Veil.over(parent, () => this.stir());
    keepInk(game.textures, (key) => this.towns.added(key));
    this.nap = new Nap(game.loop, () => game.scene.isActive('battle') ||
      (game.scene.isActive(REHEARSAL) && !(game.scene.getScene(REHEARSAL) as Rehearsal).waiting));
  }
  private readonly veil: Veil;
  /** 舊地圖停在這一格，時間全拿去備料，不會因為分段而多等；掀開或換場時自己會醒。減少動態時沒有遮幕，舊畫面照常動到換場為止 */
  private freeze(): void { this.curtain(); if (!still()) this.nap.freeze(); }
  /** 備料出錯就馬上掀開、接著動，不讓孩子對著停住的畫面。已經作廢的那一趟不能去動別趟的遮幕 */
  private async lit(live: Live, work: () => Promise<unknown>): Promise<void> {
    try { await work(); } catch (e) { if (live()) { this.veil.lift(); this.stir(); } throw e; }
  }

  static async boot(parent: HTMLElement): Promise<World> {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const art: [string, string][] = [
      // 登記了正式圖的人物，連同墨線的側面、背面一起讓位
      ...Object.entries(FIGURES).filter(([key]) => !SHEETS[key.replace(/-(side|back)$/, '')]),
      // 安心顯示的替身隨時可能換上，先備著；其他失名者走進那一區才載
      [gentleBody(''), inkOf(gentleBody(''))!],
    ];
    const images = await Promise.all(art.map(async ([key, svg]) => [key, await loadImage(dataUri(svg)).catch(() => null)] as const));
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent, backgroundColor: '#ecdcb4', banner: false,
      renderNodes: Phaser.Renderer?.WebGL?.RenderNodes?.BaseFilterShader ? fieldNodes(Phaser) : {},
      width: parent.clientWidth * dpr, height: parent.clientHeight * dpr,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
      audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false },
    });
    // 一格出錯就跳過去；一直出錯才請孩子重新打開
    guardLoop(game.loop as unknown as Loop, () => emit('lost'));
    traceFrames(game, () => hold.on);
    await new Promise<void>((ok) => { if (game.isBooted && game.textures.exists('__WHITE')) ok(); else game.events.once('ready', () => ok()); });
    for (const [key, img] of images) if (img) game.textures.addImage(key, img);
    // 一批只用一張貼圖，和引擎在手機上的做法一樣。電腦上原本一批最多 16 張，用幾張就是不同的著色器，走到哪裡都可能現編一種
    if ('renderNodes' in game.renderer) (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).renderNodes.setMaxParallelTextureUnits(1);
    game.scene.add('kingdom', KingdomScene); game.scene.add('zone', ZoneScene); game.scene.add('battle', BattleScene);
    const world = new World(game, dpr, parent);
    ready(game);
    // 改了大小、從別的分頁回來時，停著的畫布可能是空的，補畫一下
    new ResizeObserver(() => { if (parent.clientWidth && parent.clientHeight) { game.scale.resize(parent.clientWidth * dpr, parent.clientHeight * dpr); world.stir(); } }).observe(parent);
    // 切到背景太久，手機會收走繪圖資源；通常回來就會還，等不到才請孩子重新打開
    let gone: ReturnType<typeof setTimeout> | undefined;
    let lost = false;
    const check = () => {
      clearTimeout(gone);
      if (lost && !document.hidden) gone = setTimeout(() => { if (!document.hidden) emit('lost'); }, 4000);
    };
    const visibility = () => { world.nap.visibility(document.hidden); check(); };
    document.addEventListener('visibilitychange', visibility);
    visibility();
    game.canvas.addEventListener('webglcontextlost', () => { lost = true; check(); });
    game.canvas.addEventListener('webglcontextrestored', () => { lost = false; check(); world.stir(); });
    return world;
  }
  /** 封面閒著時叫一次。fetching：現在可不可以下載天氣那一小包。沒有先編好也沒關係，第一次畫大地圖時會現場編 */
  rehearse(fetching: boolean): void {
    const { scene } = this.game;
    if (this.rehearsed || ['kingdom', 'zone', 'battle'].some((k) => scene.isActive(k))) return;
    this.rehearsed = true;
    const pack = fetching ? skyPack() : undefined;
    scene.add(REHEARSAL, new Rehearsal(() => { this.curtain(); this.stir(); }, pack), true);
    // 字型和天氣檔都可能比封面晚到。先接好場景再喚醒，預編完讓下一格收掉場景。
    this.stir();
    const resume = () => { if (scene.isActive(REHEARSAL)) this.stir(); };
    void pack?.then(resume, resume);
  }
  /** 先編著色器的場景收掉：編完了，或世界馬上要用 */
  private curtain(): void { strikeRehearsal(this.game.scene); }
  private rehearsed = false;
  /** 隊伍、動物和地圖圖示。封面用不到，封面好了才在背後先抓；走進地區以前（prepare）再等它們到齊 */
  party(): Promise<unknown> {
    const { textures } = this.game;
    const drawn = [...['pin-main', 'pin-quest'].map((k) => [`icon-${k}`, ICON[k]] as const), ...Object.entries(LIFE).map(([k, url]) => [`life-${k}`, url] as const)];
    return this.basics ??= Promise.all([this.sheets(partySheets()),
      ...drawn.map(async ([key, url]) => { const img = url ? await loadImage(url).catch(() => null) : null; if (img && !textures.exists(key)) textures.addImage(key, img); })])
      // 斷線就忘掉這一次，下次再抓；留著失敗的結果，之後每次換地圖都會跟著失敗
      .catch((e: unknown) => { this.basics = null; throw e; });
  }
  /** 有沒有東西蓋著地圖。戰鬥不算 */
  cover(on: boolean): void { this.nap.cover(on); }
  /** 地圖蓋著也要換樣子時叫一下 */
  stir(ms?: number): void { this.nap.stir(ms); }
  /** 「減少動態」改過了，地圖還是舊的樣子 */
  get stale(): boolean { return this.drew !== still(); }
  /** 讀不到正式圖的失名者改用墨線圖，不會閃一下空白或替身 */
  private async inks(ids: Iterable<string>): Promise<void> {
    await Promise.all([...new Set(ids)].flatMap((id) => (['blank', 'restored'] as const).map((pose) => inkOnMap(this.game.textures, id, pose))));
  }
  /**
   * 失名者的正式縮圖和鎮上的圖一起下載，通常進場第一格就是正式的樣子。差一點點就再等一下。
   * 等不到的才搬墨線圖：每張一兩 MB，還要在主執行緒現畫，以前每次進城都先搬一整套，大半用不到。
   */
  private async faces(sprites: readonly string[], zone: ZoneInit['zone'], calmed: readonly string[], rest: Promise<unknown>): Promise<void> {
    const { textures } = this.game, wanted = new Map<string, readonly [id: string, pose: 'blank' | 'restored']>();
    const add = (id: string, pose: 'blank' | 'restored') => { wanted.set(`${id}-${pose}`, [id, pose]); };
    for (const s of sprites) { const m = /^(.+)-(blank|restored)$/.exec(s); if (m) add(m[1]!, m[2] as 'blank' | 'restored'); }
    for (const o of zone.objects) if (o.foe) add(o.foe, calmed.includes(o.id) ? 'restored' : 'blank');
    const list = [...wanted.values()].map(([id, pose]) => ({ id, pose, skin: foeSkin(id, zone.id) })).filter(({ skin }) => gentle() === skin.startsWith('gentle-'));
    const got = Promise.all(list.map(({ skin, pose }) => foeOnMap(textures, skin, pose)));
    await rest;
    await Promise.race([got, new Promise((ok) => setTimeout(ok, 400))]);
    if (!gentle()) await this.inks(list.filter(({ skin, pose }) => !foeReady(textures, skin, pose)).map(({ id }) => id));
  }
  /** 載入立牌；讀不到的改用墨線圖，不中斷遊戲 */
  private async sheets(keys: readonly string[], local = false): Promise<void> {
    const { textures } = this.game;
    const pending = townOrder(keys.filter((k) => !textures.exists(k)), k => SHEETS[k]!.url);
    await Promise.all(pending.map(async (key) => {
      const { url } = SHEETS[key]!, queue = local && casters.has(key.split('~')[0]!) ? this.shadows : this.images;
      if (key.startsWith('npc-')) this.drawn.set(url, true); else if (DRAWN.test(key)) this.drawn.set(url, false);
      const line = FIGURES[key], img = await queue.get(url).catch(() => (line ? loadImage(dataUri(line)).catch(() => null) : null));
      if (!img || textures.exists(key)) return;
      const body = key.startsWith('street-') ? streetPicture(key, img) : img instanceof HTMLCanvasElement ? img : compact(key, img);
      if (body instanceof HTMLCanvasElement) fixedCanvas(textures, key, body);
      else mount(textures, key, body);
      if (local) this.towns.added(key);
    }));
  }
  /** 開場還在播：先把一個地區的圖檔抓到瀏覽器裡，不解圖也不畫，免得開場一頓一頓。走進去時（prepare）再畫。go 說不行就停 */
  async fetchTown(sprites: readonly string[], ground: string | undefined, go: () => boolean): Promise<void> {
    const files = this.files ??= new TownFiles();
    const keys = [...(this.basics ? [] : partySheets()), ...townSheets(sprites, ground)].filter((k) => !this.game.textures.exists(k));
    const urls = townOrder([...new Set(keys.map((k) => SHEETS[k]!.url))], url => url);
    const lane = async () => { for (let url = urls.shift(); url && go(); url = urls.shift()) await files.keep(url).catch(() => undefined); };
    await Promise.all([lane(), lane(), lane(), lane()]);
  }
  /** 希爾薇換裝：圖到了，地圖上的她才換 */
  async dress(suit: string): Promise<void> { attire.suit = suit; if (suit !== 'sylvie') await this.sheets(suitSheets(suit)); }
  /**
   * 走進地區之前先備好那裡要用的圖，連地面、遠景和背景房屋都先畫好，換場那一格就只要擺上去。
   * now：照目前的進度，那裡看起來是什麼樣子。地面要照它畫，人和物件的落腳處才對得上。
   * live：這一趟還算不算數（crossing.ts）。
   */
  async prepare(sprites: readonly string[], zone?: ZoneInit['zone'], now: { map?: ZoneInit['zone']; calmed?: readonly string[] } = {}, live: Live = () => true): Promise<void> {
    const next = now.map ?? zone;
    // 原地重進仍沿用腳下的地面，不能預載另一季的屋頂又收掉現用圖。
    const map = next && this.place === 'zone' ? this.zoneScene.settled(next) : next;
    this.stir();
    // 故事說積了雪，雪地的圖也要備
    const keys = sprites.length ? townSheets(sprites, map?.ground) : [];
    const lost = [...(zone?.objects ?? []).flatMap((o) => o.foe ?? []), ...sprites.flatMap((s) => /^(.+)-(?:blank|restored)$/.exec(s)?.[1] ?? [])];
    const list = [...keys, ...lost.flatMap((id) => [`${id}-blank`, `${id}-restored`])];
    if (zone) this.lists.set(zone.id, list);
    this.towns.plan(list);
    // 先排五種地面材質，立牌仍並行，不等待整鎮載完才開始繪製。
    const tiles = this.sheets(keys.filter(k => k.startsWith('ground-')), true);
    const base = this.zoneScene.prepareFloor(map, tiles);
    const sheets = Promise.all([this.party(), tiles, base, this.sheets(keys.filter(k => !k.startsWith('ground-')), true)]);
    const faces = map && this.faces(sprites, map, now.calmed ?? [], sheets);
    // 圖沒有到齊時由 sheets 回報
    faces?.catch(() => {});
    try { await sheets; } finally { this.files?.clear(); }
    if (!map || !live()) return;
    // 剩下的都在主執行緒畫：地面收尾、背景房屋、遠景。舊地圖先停在原來的樣子，快做完才蓋上遮幕，全黑只留給換場那一下。
    // 從一座鎮直接到另一座時，眼前這座留到真的換場才收：備料出錯或改變主意，孩子還站在原地
    const { zoneScene } = this;
    await this.lit(live, async () => {
      this.freeze();
      await Promise.all([faces, zoneScene.finishAhead(map, this.place !== 'zone')]);
      if (live()) await zoneScene.adorn(map);
      if (live()) await Promise.all([this.veil.shut(), zoneScene.horizon(map, this.dpr)]);
    });
  }
  /**
   * 走上大地圖之前先備好第一眼看得到的地方，快做完才蓋上遮幕。
   * rest：第一次去時樹石和房子還在下載，地面先畫；等它們的時候舊地圖照常動。
   */
  async approach(data: Rest<KingdomInit>, live: Live = () => true, rest?: Promise<unknown>): Promise<void> {
    this.stir();
    const scene = this.kingdomScene, init = { ...data, dpr: this.dpr, still: still() };
    await this.lit(live, async () => {
      this.freeze();
      await scene.floor(init);
      if (rest && live()) { this.stir(); await rest; if (live()) this.freeze(); }
      if (live()) await scene.ahead(init);
      if (!live()) return;
      // 大地圖還開著就不搬：名字會和眼前的地磚撞在一起
      const open = this.game.scene.isActive('kingdom') || this.game.scene.isSleeping('kingdom');
      await Promise.all([this.veil.shut(), !open && scene.hang(init)]);
    });
  }
  /** 改變主意，不走了：遮幕掀開，舊地圖接著動，先備好的收掉 */
  stay(): void { this.files?.clear(); this.veil.lift(); this.stir(); this.kingdomScene.forget(); this.zoneScene.forget(); }
  private releasePrevious(): void {
    const {textures} = this.game;
    this.game.events.once('postrender', this.towns.afterSwitch(key => {
      forgetBounds(key);
      releaseWalk(textures, key);
      for (const id of [key + '~quiet~walk',key + '~walk',key]) if (textures.exists(id)) textures.remove(id);
    }));
  }

  get zoneScene(): ZoneScene { return this.game.scene.getScene('zone') as ZoneScene; }
  get kingdomScene(): KingdomScene { return this.game.scene.getScene('kingdom') as KingdomScene; }
  get battleScene(): BattleScene { return this.game.scene.getScene('battle') as BattleScene; }

  /**
   * 先收掉舊場景，才叫醒停住的迴圈。Phaser 一醒來就當場多跑一格：舊的大地圖要是還開著，會把人的位置報回原地，
   * 搭驛馬、落敗回城剛改好的位置就被蓋掉了。這一格沒有場景，在同一段工作裡就會換上新的，看不到空白。
   */
  private strike(): void { this.curtain(); for (const k of ['kingdom', 'zone', 'battle']) this.game.scene.stop(k); this.stir(); }
  private only(key: 'kingdom' | 'zone', data: object): void {
    this.strike(); this.drew = still();
    this.battleImages.cancel();
    if (key === 'kingdom') this.zoneScene.forget(); else this.kingdomScene.forget();
    this.place = key;
    if (key === 'kingdom') this.towns.plan([]);
    this.releasePrevious();
    this.game.scene.start(key, { ...data, dpr: this.dpr, still: this.drew });
    // 第一格畫好才掀開。介面在換場的同一刻就換好了（useTravel.ts 的 cross）
    this.game.events.once('postrender', () => this.veil.lift());
  }
  kingdom(data: Rest<KingdomInit>): void { this.only('kingdom', data); }
  zone(data: Rest<ZoneInit>): void {
    cityGate(!!data.zone.home && !data.alone);
    const list = this.lists.get(data.zone.id);
    if (list) this.towns.plan(list);
    // 人本來就在這座鎮上（落敗回來、看完小龍長大）：地面留著，不必整片重畫
    const zone = this.place === 'zone' ? this.zoneScene.again(data.zone) : data.zone;
    this.only('zone', { ...data, zone });
  }
  /** 走長路時地圖收起來；長路有自己的畫布（src/ui/road/） */
  rest(): void { this.strike(); this.veil.lift(); this.battleImages.cancel(); this.zoneScene.forget(); this.kingdomScene.forget(); this.place = null; this.towns.plan([]); this.releasePrevious(); }
  /** 戰鬥時地圖只是睡著，結束後回到原地 */
  async battle(data: Rest<BattleInit>, live = () => true): Promise<boolean> {
    const ready = await this.battleImages.prepare(data, {
      exists: (key) => this.game.textures.exists(key), remove: (key) => this.game.textures.remove(key), addImage: (key, img) => mount(this.game.textures, key, img),
    }, loadSheet, !this.game.scene.isActive('battle'));
    if (!ready || !live()) return false;
    this.veil.lift();
    // 正式圖一張都沒到，才需要墨線圖；安心顯示另有替身
    if (!gentle() && !this.game.textures.exists(`art-${foeSkin(data.foe.id, data.scene)}-blank`)) {
      const { turn } = this.battleImages;
      await this.inks([data.foe.id]);
      if (turn !== this.battleImages.turn || !live()) return false;
    }
    this.stir();
    // 從頭再打時地圖已經睡著了
    if (this.place && this.game.scene.isActive(this.place)) this.game.scene.sleep(this.place);
    this.game.scene.start('battle', { ...data, dpr: this.dpr, still: still() });
    return true;
  }
  endBattle(): void { this.stir(); this.battleImages.cancel(); this.game.scene.stop('battle'); if (this.place) this.game.scene.wake(this.place); }
}
