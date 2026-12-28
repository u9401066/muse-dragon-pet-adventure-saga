import { releaseWalk } from '../../../assets/map/folk066/originals.ts';
import { towns } from '../../../assets/map/millstone/scenery.ts';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { cityGate } from './country.ts';
import { compact, ImageQueue, TownSheets } from '../../../assets/map/town048/stream.ts';
import { forgetBounds } from './gait.ts';
/** 遊戲世界的外殼：啟動 Phaser、處理解析度、切換三個場景 */
import Phaser from 'phaser';
import { BattleScene, type BattleInit } from './BattleScene.ts';
import { dataUri, FIGURES, FOE_ART, loadImage } from './figures.ts';
import { Nap } from './nap.ts';
import { loadDrawn, loadSheet, mount, ready } from './sheet.ts';
import { foeSkin } from '../battle-art.ts';
import { guardLoop, type Loop } from '../loop-guard.ts';
import { still } from '../motion.ts';
import { foeOnMap } from './foe-map.ts';
import { gentle } from '../../../assets/gentle/mode.ts';
import { gentleBody } from '../../../assets/gentle/display.ts';
import { ICON, LIFE } from '../art-list.ts';
import { BattleImages } from '../../../assets/runtime/capacity/battle.ts';
import { KingdomScene, type KingdomInit } from './KingdomScene.ts';
import { attire, emit } from './link.ts';
import { partySheets, SHEETS, suitSheets, zoneSheets } from './props.ts';
import { ZoneScene, type ZoneInit } from './ZoneScene.ts';

type Rest<T> = Omit<T, 'dpr' | 'still'>;

// 只預解碼第一幀會投影的屋舍和樹木，避免地面合成時一次補解整鎮原圖。
const casters = new Set(Object.values(towns).flatMap(t =>
  [...Object.values(t.houses), ...t.trees].map(id => 'town-' + id)));

/** 進鎮時會拿來畫地面、遠景與影子的圖 */
const DRAWN = /^(ground-|town-|street-|trace-|vista-|ridge-)/;
/** 讀不到正式圖時畫失名者用的墨線圖。每張一兩 MB，要用到才放進顯示卡 */
const ink = (key: string): string | undefined => { const m = /^(.+)-(blank|restored)$/.exec(key); return m ? FOE_ART[m[1]!]?.[m[2] as 'blank' | 'restored'] : undefined; };

export class World {
  /** 一個鎮約兩百張圖。一次只抓六張要排三十幾輪，進鎮會從三秒變成六秒 */
  private readonly images = new ImageQueue<HTMLCanvasElement | HTMLImageElement>((url) => (this.drawn.has(url) ? loadDrawn(url, this.drawn.get(url)) : loadSheet(url)), 24);
  private readonly shadows = new ImageQueue((url: string) => loadDrawn(url), 5);
  /** 進鎮要拿來畫別張圖的（false）、要裁邊的鎮民（true） */
  private readonly drawn = new Map<string, boolean>();
  private readonly towns = new TownSheets();
  private readonly battleImages = new BattleImages();
  /** 戰鬥前所在的場景，結束後回到原地 */
  private place: 'kingdom' | 'zone' | null = 'kingdom';
  private basics?: Promise<unknown>;
  private readonly nap: Nap;
  /** 地圖畫好的時候是哪一種；和現在的設定不同就要重畫 */
  private drew = still();
  private constructor(private game: Phaser.Game, private dpr: number) { this.nap = new Nap(game.loop, () => game.scene.isActive('battle')); }

  static async boot(parent: HTMLElement): Promise<World> {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const art: [string, string][] = [
      // 登記了正式圖的人物，連同墨線的側面、背面一起讓位
      ...Object.entries(FIGURES).filter(([key]) => !SHEETS[key.replace(/-(side|back)$/, '')]),
      // 安心顯示的替身隨時可能換上，先備著；其他失名者走進那一區才載
      [gentleBody(''), ink(gentleBody(''))!],
    ];
    const images = await Promise.all(art.map(async ([key, svg]) => [key, await loadImage(dataUri(svg)).catch(() => null)] as const));
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent, backgroundColor: '#ecdcb4', banner: false,
      width: parent.clientWidth * dpr, height: parent.clientHeight * dpr,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
      audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false },
    });
    // 一格出錯就跳過去；一直出錯才請孩子重新打開
    guardLoop(game.loop as unknown as Loop, () => emit('lost'));
    await new Promise<void>((ok) => { if (game.isBooted && game.textures.exists('__WHITE')) ok(); else game.events.once('ready', () => ok()); });
    for (const [key, img] of images) if (img) game.textures.addImage(key, img);
    game.scene.add('kingdom', KingdomScene); game.scene.add('zone', ZoneScene); game.scene.add('battle', BattleScene);
    const world = new World(game, dpr);
    ready(game);
    // 改了大小、從別的分頁回來時，停著的畫布可能是空的，補畫一下
    new ResizeObserver(() => { if (parent.clientWidth && parent.clientHeight) { game.scale.resize(parent.clientWidth * dpr, parent.clientHeight * dpr); world.stir(); } }).observe(parent);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) world.stir(); });
    // 切到背景太久，手機會收走繪圖資源；通常回來就會還，等不到才請孩子重新打開
    let gone: ReturnType<typeof setTimeout> | undefined;
    game.canvas.addEventListener('webglcontextlost', () => {
      const wait = () => { gone = setTimeout(() => (document.hidden ? wait() : emit('lost')), 4000); };
      clearTimeout(gone); wait();
    });
    game.canvas.addEventListener('webglcontextrestored', () => { clearTimeout(gone); world.stir(); });
    return world;
  }
  /** 翻開存檔才需要隊伍、動物與任務圖示。讀小說和看封面不佔用這批貼圖。 */
  private prepareParty() {
    if (this.basics) return this.basics;
    const game = this.game;
    const drawn = [...['pin-main', 'pin-quest'].map((k) => [`icon-${k}`, ICON[k]] as const), ...Object.entries(LIFE).map(([k, url]) => [`life-${k}`, url] as const)];
    return (this.basics = Promise.all([this.sheets(partySheets()),
      ...drawn.map(async ([key, url]) => { const img = url ? await loadImage(url).catch(() => null) : null; if (img && !game.textures.exists(key)) game.textures.addImage(key, img); })])
      .catch((e: unknown) => { delete this.basics; throw e; }));
  }
  /** 有沒有東西蓋著地圖。戰鬥和路旁的影子不算 */
  cover(on: boolean): void { this.nap.cover(on); }
  /** 地圖蓋著也要換樣子時叫一下 */
  stir(): void { this.nap.stir(); }
  /** 「減少動態」改過了，地圖還是舊的樣子 */
  get stale(): boolean { return this.drew !== still(); }
  /** 失名者的墨線圖：先備好才進場，不會閃一下空白或替身 */
  private async inks(ids: Iterable<string>): Promise<void> {
    const { textures } = this.game;
    await Promise.all([...new Set(ids)].flatMap((id) => [`${id}-blank`, `${id}-restored`]).map(async (key) => {
      const svg = ink(key);
      if (!svg || textures.exists(key)) return;
      const img = await loadImage(dataUri(svg)).catch(() => null);
      if (img && !textures.exists(key)) { textures.addImage(key, img); this.towns.added(key); }
    }));
  }
  /** 失名者的正式縮圖和鎮上的圖一起下載，通常進場第一格就是正式的樣子。只載這一區本來就在的 */
  private async thumbs(sprites: readonly string[], zone?: ZoneInit['zone']): Promise<void> {
    await Promise.all((zone?.objects ?? []).map((o) => {
      const skin = o.foe && FOE_ART[o.foe] ? foeSkin(o.foe, zone!.id) : '';
      return skin && gentle() === skin.startsWith('gentle-') ? foeOnMap(this.game.textures, skin, sprites.includes(`${o.foe}-restored`) ? 'restored' : 'blank') : null;
    }));
  }
  /** 載入立牌；讀不到的改用墨線圖，不中斷遊戲 */
  private async sheets(keys: readonly string[], local = false): Promise<void> {
    const { textures } = this.game;
    await Promise.all(keys.filter((k) => !textures.exists(k)).map(async (key) => {
      const { url } = SHEETS[key]!, queue = local && casters.has(key) ? this.shadows : this.images;
      if (key.startsWith('npc-')) this.drawn.set(url, true); else if (DRAWN.test(key)) this.drawn.set(url, false);
      const line = FIGURES[key], img = await queue.get(url).catch(() => (line ? loadImage(dataUri(line)).catch(() => null) : null));
      if (!img || textures.exists(key)) return;
      const body = img instanceof HTMLCanvasElement ? img : compact(key, img);
      if (body instanceof HTMLCanvasElement) fixedCanvas(textures, key, body);
      else mount(textures, key, body);
      if (local) this.towns.added(key);
    }));
  }
  /** 希爾薇換裝：圖到了，地圖上的她才換 */
  async dress(suit: string): Promise<void> { attire.suit = suit; if (suit !== 'sylvie') await this.sheets(suitSheets(suit)); }
  /** 走進地區之前先備好那裡要用的圖 */
  async prepare(sprites: readonly string[], zone?: ZoneInit['zone']): Promise<void> {
    this.stir();
    const keys = sprites.length ? zoneSheets(sprites) : [];
    const lost = [...(zone?.objects ?? []).flatMap((o) => o.foe ?? []), ...sprites.flatMap((s) => /^(.+)-(?:blank|restored)$/.exec(s)?.[1] ?? [])];
    this.towns.plan([...keys, ...lost.flatMap((id) => [`${id}-blank`, `${id}-restored`])]);
    // 先排五種地面材質，立牌仍並行，不等待整鎮載完才開始繪製。
    const tiles = this.sheets(keys.filter(k => k.startsWith('ground-')), true);
    const base = this.zoneScene.prepareFloor(zone, tiles);
    const thumbs = this.thumbs(sprites, zone);
    await Promise.all([this.prepareParty(), this.inks(lost), tiles, base, this.sheets(keys.filter(k => !k.startsWith('ground-')), true)]);
    // 差一點點就再等一下；網路慢就先進場，用墨線圖墊著
    await Promise.race([thumbs, new Promise((ok) => setTimeout(ok, 400))]);
  }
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

  private only(key: 'kingdom' | 'zone', data: object): void {
    this.stir(); this.drew = still();
    this.battleImages.cancel();
    this.place = key;
    if (key === 'kingdom') this.towns.plan([]);
    this.releasePrevious();
    for (const k of ['kingdom', 'zone', 'battle']) if (k !== key) this.game.scene.stop(k);
    this.game.scene.start(key, { ...data, dpr: this.dpr, still: this.drew });
  }
  kingdom(data: Rest<KingdomInit>): void { this.only('kingdom', data); }
  zone(data: Rest<ZoneInit>): void { cityGate(!!data.zone.home && !data.alone); this.only('zone', data); }
  /** 走長路時地圖收起來；長路有自己的畫布（src/ui/road/） */
  rest(): void { this.stir(); this.battleImages.cancel(); this.place = null; this.towns.plan([]); this.releasePrevious(); for (const k of ['kingdom', 'zone', 'battle']) this.game.scene.stop(k); }
  /** 戰鬥時地圖只是睡著，結束後回到原地 */
  async battle(data: Rest<BattleInit>): Promise<boolean> {
    const ready = await this.battleImages.prepare(data, {
      exists: (key) => this.game.textures.exists(key), remove: (key) => this.game.textures.remove(key), addImage: (key, img) => mount(this.game.textures, key, img),
    }, loadSheet, !this.game.scene.isActive('battle'));
    if (!ready) return false;
    // 正式圖一張都沒到，才需要墨線圖；安心顯示另有替身
    if (!gentle() && !this.game.textures.exists(`art-${foeSkin(data.foe.id, data.scene)}-blank`)) {
      const { turn } = this.battleImages;
      await this.inks([data.foe.id]);
      if (turn !== this.battleImages.turn) return false;
    }
    this.stir();
    // 從頭再打時地圖已經睡著了
    if (this.place && this.game.scene.isActive(this.place)) this.game.scene.sleep(this.place);
    this.game.scene.start('battle', { ...data, dpr: this.dpr, still: still() });
    return true;
  }
  endBattle(): void { this.stir(); this.battleImages.cancel(); this.game.scene.stop('battle'); if (this.place) this.game.scene.wake(this.place); }
}
