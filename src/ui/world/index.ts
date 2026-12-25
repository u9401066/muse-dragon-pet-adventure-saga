/** 遊戲世界的外殼：啟動 Phaser、處理解析度、切換三個場景 */
import Phaser from 'phaser';
import { BattleScene, type BattleInit } from './BattleScene.ts';
import { dataUri, FIGURES, FOE_ART, loadImage } from './figures.ts';
import { ICON, LIFE } from '../art-list.ts';
import { ACTOR_ART, FOES, SCENES, lookTextures } from '../battle-art.ts';
import { KingdomScene, type KingdomInit } from './KingdomScene.ts';
import { attire, emit } from './link.ts';
import { partySheets, SHEETS, suitSheets, zoneSheets } from './props.ts';
import { ZoneScene, type ZoneInit } from './ZoneScene.ts';

type Rest<T> = Omit<T, 'dpr' | 'still'>;

export class World {
  /** 戰鬥前所在的場景，結束後回到原地 */
  private place: 'kingdom' | 'zone' | null = 'kingdom';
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
    images.push(...await Promise.all(drawn.map(async ([key, url]) => [key, url ? await loadImage(url).catch(() => null) : null] as const)));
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
    await world.sheets(partySheets());
    return world;
  }
  /** 載入立牌；讀不到的改用墨線圖，不中斷遊戲 */
  private async sheets(keys: readonly string[]): Promise<void> {
    const { textures } = this.game;
    await Promise.all(keys.filter((k) => !textures.exists(k)).map(async (key) => {
      const ink = FIGURES[key], img = await loadImage(SHEETS[key]!.url).catch(() => (ink ? loadImage(dataUri(ink)).catch(() => null) : null));
      if (img && !textures.exists(key)) textures.addImage(key, img);
    }));
  }
  /** 希爾薇換裝：圖到了，地圖上的她才換 */
  async dress(suit: string): Promise<void> { attire.suit = suit; if (suit !== 'sylvie') await this.sheets(suitSheets(suit)); }
  /** 走進地區之前先備好那裡要用的圖 */
  prepare(sprites: readonly string[]): Promise<void> { return this.sheets(zoneSheets(sprites)); }

  get zoneScene(): ZoneScene { return this.game.scene.getScene('zone') as ZoneScene; }
  get kingdomScene(): KingdomScene { return this.game.scene.getScene('kingdom') as KingdomScene; }
  get battleScene(): BattleScene { return this.game.scene.getScene('battle') as BattleScene; }

  private only(key: 'kingdom' | 'zone', data: object): void {
    this.place = key;
    for (const k of ['kingdom', 'zone', 'battle']) if (k !== key) this.game.scene.stop(k);
    this.game.scene.start(key, { ...data, dpr: this.dpr, still: this.still });
  }
  kingdom(data: Rest<KingdomInit>): void { this.only('kingdom', data); }
  zone(data: Rest<ZoneInit>): void { this.only('zone', data); }
  /** 走長路時地圖收起來；長路有自己的畫布（src/ui/road/） */
  rest(): void { this.place = null; for (const k of ['kingdom', 'zone', 'battle']) this.game.scene.stop(k); }
  /** 戰鬥時地圖只是睡著，結束後回到原地 */
  async battle(data: Rest<BattleInit>): Promise<void> {
    // 大圖到開戰時才載入，不拖慢開場
    const id = data.foe.id, want: [string, string | undefined][] = [
      [`scene-${data.scene}`, SCENES[data.scene]],
      ...lookTextures(data.stage, data.look),
      ...Object.entries(ACTOR_ART).flatMap(([who, a]) => Object.entries(a.poses).map(([pose, url]): [string, string] => [`actor-${who}-${pose}`, url])),
      ...Object.entries(FOES[id] ?? {}).map(([pose, url]): [string, string] => [`art-${id}-${pose}`, url]),
    ];
    await Promise.all(want.map(async ([key, url]) => {
      if (!url || this.game.textures.exists(key)) return;
      // 讀不到就沿用墨線小人，不中斷遊戲
      const img = await loadImage(url).catch(() => null);
      if (img && !this.game.textures.exists(key)) this.game.textures.addImage(key, img);
    }));
    if (this.place) this.game.scene.sleep(this.place);
    this.game.scene.start('battle', { ...data, dpr: this.dpr, still: this.still });
  }
  endBattle(): void { this.game.scene.stop('battle'); if (this.place) this.game.scene.wake(this.place); }
}
