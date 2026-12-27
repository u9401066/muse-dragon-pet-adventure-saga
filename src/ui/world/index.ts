import { releaseWalk } from '../../../assets/map/folk066/originals.ts';
import { towns } from '../../../assets/map/millstone/scenery.ts';
import { steady } from '../../../assets/runtime/steady.ts';
import { urlOf } from '../bundle.ts';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { cityGate } from './country.ts';
import { compact, ImageQueue, TownSheets } from '../../../assets/map/town048/stream.ts';
import { forgetBounds } from './gait.ts';
/** 遊戲世界的外殼：啟動 Phaser、處理解析度、切換三個場景 */
import Phaser from 'phaser';
import { BattleScene, type BattleInit } from './BattleScene.ts';
import { dataUri, FIGURES, FOE_ART, loadImage } from './figures.ts';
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

async function shadowSource(from: string): Promise<HTMLCanvasElement | HTMLImageElement> {
  if (typeof createImageBitmap !== 'function') return loadImage(from);
  const src = await urlOf(from);
  if (/^(data|blob):/.test(src)) return loadImage(src);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('bitmaprenderer');
  if (!ctx) return loadImage(src);
  const blob = await steady(src);
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      ctx.transferFromImageBitmap(bitmap);
      return canvas;
    } finally { bitmap.close(); }
  } catch {
    // 部分裝置只支援用 Image 讀 WebP，沿用同一份下載。
    const url = URL.createObjectURL(blob);
    try { return await loadImage(url); } finally { URL.revokeObjectURL(url); }
  }
}

export class World {
  /** 一個鎮約兩百張圖。一次只抓六張要排三十幾輪，進鎮會從三秒變成六秒 */
  private readonly images = new ImageQueue(loadImage, 24);
  private readonly shadows = new ImageQueue(shadowSource, 5);
  private readonly towns = new TownSheets();
  private readonly battleImages = new BattleImages();
  /** 戰鬥前所在的場景，結束後回到原地 */
  private place: 'kingdom' | 'zone' | null = 'kingdom';
  private basics: Promise<unknown> = Promise.resolve();
  private constructor(private game: Phaser.Game, private dpr: number, private still: boolean) {}

  static async boot(parent: HTMLElement): Promise<World> {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const art: [string, string][] = [
      // 登記了正式圖的人物，連同墨線的側面、背面一起讓位
      ...Object.entries(FIGURES).filter(([key]) => !SHEETS[key.replace(/-(side|back)$/, '')]),
      ...Object.entries(FOE_ART).flatMap(([id, a]): [string, string][] => [[`${id}-blank`, a.blank], [`${id}-restored`, a.restored]]),
    ];
    const drawn = [...['pin-main', 'pin-quest'].map((k) => [`icon-${k}`, ICON[k]] as const), ...Object.entries(LIFE).map(([k, url]) => [`life-${k}`, url] as const)];
    const images = await Promise.all(art.map(async ([key, svg]) => [key, await loadImage(dataUri(svg)).catch(() => null)] as const));
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent, backgroundColor: '#ecdcb4', banner: false,
      width: parent.clientWidth * dpr, height: parent.clientHeight * dpr,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
      audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false },
    });
    await new Promise<void>((ok) => { if (game.isBooted && game.textures.exists('__WHITE')) ok(); else game.events.once('ready', () => ok()); });
    for (const [key, img] of images) if (img) game.textures.addImage(key, img);
    game.scene.add('kingdom', KingdomScene); game.scene.add('zone', ZoneScene); game.scene.add('battle', BattleScene);
    new ResizeObserver(() => { if (parent.clientWidth && parent.clientHeight) game.scale.resize(parent.clientWidth * dpr, parent.clientHeight * dpr); }).observe(parent);
    // 切到背景太久，手機會收走繪圖資源；通常回來就會還，等不到才請孩子重新打開
    let gone: ReturnType<typeof setTimeout> | undefined;
    game.canvas.addEventListener('webglcontextlost', () => {
      const wait = () => { gone = setTimeout(() => (document.hidden ? wait() : emit('lost')), 4000); };
      clearTimeout(gone); wait();
    });
    game.canvas.addEventListener('webglcontextrestored', () => clearTimeout(gone));
    const world = new World(game, dpr, still);
    // 圖還在路上也先讓孩子翻開書；走進地區以前（prepare）再等它們到齊
    world.basics = Promise.all([world.sheets(partySheets()),
      ...drawn.map(async ([key, url]) => { const img = url ? await loadImage(url).catch(() => null) : null; if (img && !game.textures.exists(key)) game.textures.addImage(key, img); })]);
    return world;
  }
  /** 載入立牌；讀不到的改用墨線圖，不中斷遊戲 */
  private async sheets(keys: readonly string[], local = false): Promise<void> {
    const { textures } = this.game;
    await Promise.all(keys.filter((k) => !textures.exists(k)).map(async (key) => {
      const queue = local && casters.has(key) ? this.shadows : this.images;
      const ink = FIGURES[key], img = await queue.get(SHEETS[key]!.url).catch(() => (ink ? loadImage(dataUri(ink)).catch(() => null) : null));
      if (!img || textures.exists(key)) return;
      const body = img instanceof HTMLCanvasElement ? img : compact(key, img);
      if (body instanceof HTMLCanvasElement) fixedCanvas(textures, key, body);
      else textures.addImage(key,body);
      if (local) this.towns.added(key);
    }));
  }
  /** 希爾薇換裝：圖到了，地圖上的她才換 */
  async dress(suit: string): Promise<void> { attire.suit = suit; if (suit !== 'sylvie') await this.sheets(suitSheets(suit)); }
  /** 走進地區之前先備好那裡要用的圖 */
  async prepare(sprites: readonly string[], zone?: ZoneInit['zone']): Promise<void> {
    const keys = sprites.length ? zoneSheets(sprites) : [];
    this.towns.plan(keys);
    // 先排五種地面材質，立牌仍並行，不等待整鎮載完才開始繪製。
    const tiles = this.sheets(keys.filter(k => k.startsWith('ground-')), true);
    const base = this.zoneScene.prepareFloor(zone, tiles);
    await Promise.all([this.basics, tiles, base, this.sheets(keys.filter(k => !k.startsWith('ground-')), true)]);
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
    this.battleImages.cancel();
    this.place = key;
    if (key === 'kingdom') this.towns.plan([]);
    this.releasePrevious();
    for (const k of ['kingdom', 'zone', 'battle']) if (k !== key) this.game.scene.stop(k);
    this.game.scene.start(key, { ...data, dpr: this.dpr, still: this.still });
  }
  kingdom(data: Rest<KingdomInit>): void { this.only('kingdom', data); }
  zone(data: Rest<ZoneInit>): void { cityGate(!!data.zone.home && !data.alone); this.only('zone', data); }
  /** 走長路時地圖收起來；長路有自己的畫布（src/ui/road/） */
  rest(): void { this.battleImages.cancel(); this.place = null; this.towns.plan([]); this.releasePrevious(); for (const k of ['kingdom', 'zone', 'battle']) this.game.scene.stop(k); }
  /** 戰鬥時地圖只是睡著，結束後回到原地 */
  async battle(data: Rest<BattleInit>): Promise<boolean> {
    const ready = await this.battleImages.prepare(data, this.game.textures, loadImage, !this.game.scene.isActive('battle'));
    if (!ready) return false;
    // 從頭再打時地圖已經睡著了
    if (this.place && this.game.scene.isActive(this.place)) this.game.scene.sleep(this.place);
    this.game.scene.start('battle', { ...data, dpr: this.dpr, still: this.still });
    return true;
  }
  endBattle(): void { this.battleImages.cancel(); this.game.scene.stop('battle'); if (this.place) this.game.scene.wake(this.place); }
}
