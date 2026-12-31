import { radius, turnWrist, type Wrist } from '../../../assets/battle/worn/grip.ts';
/** 等身戰鬥演出（docs/battle.md）：左右對戰、同一條地面線、依公尺縮放。勝負由 src/engine/duel.ts 決定 */
import { lettered, mapFont } from './lettering.ts';
import { actions, dragonFrame, grown, muzzle, paintScales, scaleColors } from '../../../assets/dragon/battle.ts';
import { crestTextures } from '../../../assets/dragon/crest/index.ts';
import type { Crest } from '../../engine/crest.ts';
import { dragonProfile } from '../../../assets/dragon/growth.ts';
import { lowerWard, raiseWard, wardFrame, type Ward } from '../../../assets/battle/ward.ts';
import { hardEdge, scatter } from '../../../assets/battle/impact.ts';
import { signatureStrike, warning } from '../../../assets/battle/signature.ts';
import Phaser from 'phaser';
import { battleView } from '../battle/viewport.ts';
import { gentle } from '../../../assets/gentle/mode.ts';
import { familiar } from '../../../assets/gentle/display.ts';
import type { Foe } from '../../content/schema.ts';
import { BREATH, breathOf, LOOKS, type Breath } from '../../engine/breath.ts';
import { foeLight, localHit, type HitLight } from '../../../assets/battle/hit-light.ts';
import { recoil, response, SWORD, swordTiming, type Blow, type HitPause } from '../../../assets/battle/recoil.ts';
import type { Intent } from '../../engine/duel.ts';
import { DRAGON_SLOTS, type DragonStage } from '../../save/types.ts';
import { loadImage } from './figures.ts';
import { WORN } from '../art-list.ts';
import { bladeClip, battleBackdrop, battleScale, foeMeasure, foeSkin, bodyPiece, suitOf, suitPoses, ACTOR_ART, HEIGHT, dragonActor, dragonArt, mountOf, type Worn } from '../battle-art.ts';
import { canvas, INK, WASH } from './ink.ts';
import { spell, warmSpells } from '../../../assets/battle/spells/paint.ts';
import { chainLight } from '../../../assets/battle/trials/light.ts';
import { breathe, rise } from './fx/ember.ts';
import { stream } from '../../../assets/battle/stream.ts';
import { armorFor, type Armor } from '../../../assets/battle/worn/armor/atlas.ts';
import { bodyOutline } from '../../../assets/battle/worn/blade.ts';
import { helmClip } from '../../../assets/battle/worn/headwear.ts';
import { fitBattle, thread } from '../../../assets/battle/worn/thread.ts';
import { finish, reflects } from '../../../assets/battle/worn/surface.ts';

/** 開發試揮可逐段比較。零為 0.8.7，一次增加一項，正式走原本的場景入口。 */
export type ContactStep = 0|1|2|3|4|5|6|7|8;
export interface BattleInit { contactStep?:ContactStep; hitPause?: HitPause; hitLight?: HitLight; foe: Foe; dpr: number; still: boolean; height: number; scene: string; stage: DragonStage; crest?: Crest; look?: string; /** 龍息旺度 0–5 */ vigor: number; /** 希爾薇不在，她的動作都由龍做 */ solo?: boolean }

type Hero = keyof typeof HEIGHT;
interface Actor { img: Phaser.GameObjects.Image; x: number; y: number; scale: number; tall: number; art: string }

export class BattleScene extends Phaser.Scene {
  private d!: BattleInit;
  // 進場時讀一次。安心顯示只改演出，命中時間仍依原本的減少動態設定。
  private calm = false;
  private get contactStep(){return this.d.contactStep??8;}
  private get pauseMode():HitPause{return this.d.hitPause??(this.contactStep>=1?'accent':'original');}
  private get quiet(): boolean { return this.calm || this.d.still; }
  private w = 0;
  private h = 0;
  /** 1 公尺等於幾個畫面單位 */
  private m = 0;
  private sylvie!: Actor;
  private dragon!: Actor;
  private dragonDash = 0;
  private mouth: readonly [number, number] = muzzle.dragon;
  private foe!: Actor;
  private light: ReturnType<typeof foeLight>;
  private measure!: ReturnType<typeof foeMeasure>;
  private ward: Ward | null = null;
  private crest: Phaser.GameObjects.Image | undefined;
  private aura: Phaser.Tweens.Tween | null = null;
  private hand?: Phaser.GameObjects.Image;
  private cutFilter?: Phaser.Filters.Mask;
  private cut?: { path: Phaser.GameObjects.Graphics; mask: Phaser.Display.Masks.GeometryMask; pose: string };
  private helmPose = '';
  private layers = new Map<string, Phaser.GameObjects.Image>();
  private wearing = new Map<string, Worn>();
  private poseTimers = new Map<Actor, Phaser.Time.TimerEvent>();
  private shadows = new Map<Actor, Phaser.GameObjects.Ellipse>();
  private movement = new Map<Actor, Phaser.Tweens.Tween>();
  private generation = 0;
  private cloth?: { layer: Phaser.GameObjects.Image; texture: Phaser.Textures.CanvasTexture; pose: string };
  private armor: Armor | undefined;
  private hasFabric = false;
  private fabric: Partial<Record<Worn['slot'], string>> = {};
  private nameLines: Phaser.GameObjects.Image | undefined;
  private lineKeys = new Map<string, string>();
  constructor() { super('battle'); }

  create(data: BattleInit): void {
    this.generation++;
    this.light = undefined;
    this.fabric = {};
    this.armor = undefined;
    delete this.cloth;
    this.calm = gentle();
    this.nameLines = undefined;
    this.lineKeys.clear();
    this.layers.clear();
    this.movement.clear();
    this.shadows.clear();
    this.wearing.clear();
    this.poseTimers.clear();
    this.d = data; this.ward = null; this.aura = null; this.crest = undefined;
    const cam = this.cameras.main, H = (this.h = data.height), W = (this.w = cam.width / data.dpr);
    cam.setOrigin(0, 0).setZoom(data.dpr).setScroll(0, 0).setBackgroundColor('#ecdcb4');
    const small = dragonActor(data.stage) === 'dragon';
    const { id, height } = data.foe, skin = foeSkin(id, data.scene), art = 'art-' + skin;
    // 即使曾在一般模式快取同一對手，缺圖時也只能用紙葉。
    const drawn = (!this.calm || skin.startsWith('gentle-')) && this.textures.exists(art + '-blank');
    // 紙葉、船燈與河鯉等工藝品放在地上，不沿用飛行高度。
    const lift = this.calm && (!drawn || !familiar.has(id)) ? 0 : data.foe.lift;
    const img = this.add.image(0, 0, drawn ? art + '-blank' : this.calm ? this.paperLeaf() : id + '-blank');
    const size = foeMeasure(drawn ? skin : '', height, img.width, img.height);
    this.measure = size;
    this.m = battleScale(W, H, small, size, lift);
    // 大龍後移，前景只稍微拉遠，古龍參戰時孩子仍看得清希爾薇與對手。
    if (grown(data.stage)) this.m = Math.min(this.m, H * .239, W * .196);
    const background = this.backdrop(W, H);
    if (!this.quiet) {
      const turn = this.generation;
      warmSpells(this, () => turn === this.generation && this.sys.isActive());
    }
    const floor = H * 0.93;
    const x = Math.min(W * (small ? .74 : .765), W * .96 - size.widest * this.m);
    const y = floor - lift * this.m, scale = size.unit * this.m;
    img.setOrigin(.5, size.origin).setScale(scale).setPosition(x, y);
    this.foe = { img, x, y, scale, tall: height * this.m, art };
    const frame = dragonFrame(data.stage, W, H, this.m, x - size.widest * this.m);
    this.dragonDash = frame.dash;
    this.dragon = this.hero(dragonActor(data.stage), frame.x, frame.y, frame.tall);
    // 三姿齊全才疊。退回手繪備圖時不在錯的部位發光。
    const lines = crestTextures(data.stage, data.crest);
    if (lines.length && lines.every(([key]) => this.textures.exists(key))) {
      for (const [key] of lines) this.lineKeys.set(this.dragon.art + key.slice(key.lastIndexOf('-')), key);
      this.nameLines = this.add.image(0, 0, lines[0]![0]).setVisible(false);
    }
    this.sylvie = data.solo ? this.dragon : this.hero('sylvie', Math.max(W * .18, this.m * .90), floor);
    // 翅膀展開不會加寬腳印，懸浮的對手投影較淡。
    const footprint = Math.min(height * .44, size.radius * .8);
    const top = Math.min(this.sylvie.y - this.sylvie.tall * 1.018, frame.y - frame.tall * 1.018,
      y - size.height * this.m * 1.018 - (lift && !this.quiet ? 9 : 0));
    this.watchArena(background, top);
    for (const [a, r] of [...(data.solo ? [] : [[this.sylvie, HEIGHT.sylvie * .24] as const]), [this.dragon, this.dragon.tall * (data.stage === 'egg' ? .29 : .40) / this.m], [this.foe, footprint]] as const)
      this.shadows.set(a, this.add.ellipse(a.x, a === this.foe ? floor : a.y, r * 2 * this.m, r * 0.36 * this.m, 0x2a1a0c, a === this.foe && lift ? .16 : .3).setDepth(1));
    this.foe.img.setDepth(2); this.sylvie.img.setDepth(3); this.dragon.img.setDepth(small ? 4 : 1.8);
    for (const [a, ms] of [...(data.solo ? [] : [[this.sylvie, 1500] as const]), [this.dragon, dragonProfile(data.stage).inhale], [this.foe, 1700]] as const) this.breathe(a, ms);
    if (lift && !this.quiet) this.tweens.add({ targets: this.foe.img, y: this.foe.y - 9, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  /** 共用一枚摺紙嫩芽，離線也能看清對手所在的位置。 */
  private paperLeaf(): string {
    const key = 'gentle-paper-leaf';
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas(96, 112, 2, ink => {
      ink.poly([[47, 94], [13, 67], [5, 29], [40, 51]], '#bbbf79');
      ink.poly([[47, 94], [5, 29], [40, 51]], '#e7d99b', 0);
      ink.poly([[47, 94], [41, 43], [88, 5], [78, 62]], '#75916a');
      ink.poly([[47, 94], [41, 43], [88, 5]], '#b2c483', 0);
      ink.line([[5, 29], [47, 94], [88, 5]], 2, '#fff0ae');
      ink.line([[45, 77], [47, 94], [45, 110]], 3, '#695235');
    }));
    return key;
  }

  /** 選到裝備才讀圖。離場時丟棄未完成的載入，跨場沿用 Phaser 的材質快取。 */
  equip(items: readonly Worn[]): void {
    const gen = this.generation;
    this.helmPose = '';
    this.wearing = new Map(items.map((item) => [item.id, item]));
    void this.changeSuit(suitOf(items), this.wearing);
    this.fabric = Object.fromEntries(items.filter(i => thread[i.id]).map(i => [i.slot,i.id]));
    if (this.cloth) {
      this.cloth.pose = '';
      this.cloth.layer.setVisible(false);
    }
    this.hasFabric = !this.d.solo && Object.keys(this.fabric).length > 0;
    // 圖晚到時只重畫當前姿勢，不讓上一件甲覆蓋新選擇。
    if (this.armor?.id !== this.fabric.armor) this.armor = undefined;
    if (this.hasFabric && this.fabric.armor && !this.armor) {
      const request = this.wearing;
      void armorFor(this.fabric.armor, loadImage).then(armor => {
        if (!armor || gen !== this.generation || request !== this.wearing || !this.sys.isActive()) return;
        this.armor = armor;
        if (this.cloth) this.cloth.pose = '';
      });
    }
    if (!this.cloth && this.hasFabric) {
      const key = 'battle-tailor';
      const texture = this.textures.createCanvas(key,480,410);
      if (texture) {
        this.cloth = { layer:this.add.image(0,0,key).setVisible(false), texture, pose:'' };
        this.events.once('shutdown', () => this.textures.remove(key));
      }
    }
    for (const [slot, img] of this.layers) img.setVisible(this.wearing.has(slot));
    for (const item of items) {
      if (bodyPiece(item)) continue;
      const slot = item.id, key = 'gear-' + item.id;
      const attach = (image?: HTMLImageElement) => {
        if (gen !== this.generation || !this.sys.isActive() || !this.wearing.has(slot) || this.layers.has(slot)) return;
        if (image && !this.textures.exists(key)) {
          const clip = bladeClip(item);
          // 只做一次小張合成，兩種光線沿用同一個握點與裁切。下一場直接沿用。
          const size = item.slot === 'weapon' ? 288 : item.slot === 'shield' ? 192 : 128;
          const make = (lit: boolean) => canvas(size, size, 1, ({ g }) => {
            if (clip) {
              g.beginPath();
              for (const [x, y] of clip) g.lineTo(x * size, y * size);
              g.closePath(); g.clip();
            }
            g.drawImage(image, 0, 0, size, size);
            finish(g, item.id, lit);
          });
          this.textures.addCanvas(key, make(false));
          if (reflects(item.id) && (item.slot === 'weapon' || item.slot === 'shield')) {
            this.textures.addCanvas(key + '-lit', make(true));
          }
        }
        if (this.textures.exists(key)) this.layers.set(slot, this.add.image(0, 0, key).setVisible(false));
      };
      if (this.layers.has(slot)) continue;
      if (this.textures.exists(key)) attach();
      else void loadImage(item.url).then(attach).catch(() => console.warn('無法載入裝備', item.id));
    }
  }

  /** 五張都到齊才一起換。每次 equip 會新建穿戴表，過期的載入不得換回舊裝。 */
  private async changeSuit(suit: string, request: Map<string, Worn>): Promise<void> {
    if (this.d.solo) return;
    const a = this.sylvie;
    let art = 'actor-' + suit;
    if (art === a.art) return;
    if (suit !== 'sylvie') {
      try {
        const pending = suitPoses.filter(p => !this.textures.exists(art + '-' + p));
        const images = await Promise.all(pending.map(async p => [art + '-' + p, await loadImage(WORN[suit + '-' + p]!)] as const));
        if (a !== this.sylvie || request !== this.wearing || !this.sys.isActive()) return;
        for (const [key, image] of images) if (!this.textures.exists(key)) this.textures.addImage(key, image);
      } catch {
        art = 'actor-sylvie';
      }
    }
    if (a !== this.sylvie || request !== this.wearing || !this.sys.isActive()) return;
    const pose = a.img.texture.key.slice(a.art.length + 1);
    if (!this.textures.exists(art + '-' + pose)) return;
    a.art = art;
    a.img.setTexture(art + '-' + pose);
  }

  /** 只在替換武器已到圖後遮住原劍。每場只建一個遮罩，換姿勢才更新輪廓。 */
  private trimBlade(img: Phaser.GameObjects.Image, wrist?: Wrist): void {
    const key = img.texture.key.replace(/^actor-/, '');
    const pose = key + '/' + (wrist?.turn ?? 0);
    if (this.cut?.pose !== pose) {
      const line = bodyOutline(key,false,wrist);
      if (!line) { this.unmask(); return; }
      if (!this.cut) {
        const path = this.make.graphics({ add: false });
        const mask = path.createGeometryMask();
        this.cut = { path, mask, pose };
        // Phaser 4 的 setMask 只支援 Canvas。WebGL 要在相機座標系套用同一條輪廓。
        if (this.game.renderer.type === Phaser.WEBGL) {
          this.cutFilter = img.enableFilters().filters!.external.addMask(path,false,this.cameras.main);
          this.events.once('shutdown', () => { delete this.cutFilter; });
        }
        this.events.once('shutdown', () => { mask.destroy(); path.destroy(); delete this.cut; });
      }
      if (wrist) {
        // 每姿一格手腕，只在第一次用到時合成，離場釋放。
        const texture = 'wrist-' + pose;
        if (!this.textures.exists(texture)) {
          const source = img.texture.getSourceImage() as CanvasImageSource;
          this.textures.addCanvas(texture, canvas(radius*2,radius*2,1,({g}) =>
            turnWrist(g,source,bodyOutline(key)!,wrist)));
          this.events.once('shutdown', () => this.textures.remove(texture));
        }
        if (!this.hand) {
          this.hand = this.add.image(0,0,texture);
          this.events.once('shutdown', () => { delete this.hand; });
        } else this.hand.setTexture(texture);
      }
      const { path } = this.cut;
      this.cut.pose = pose;
      path.clear().fillStyle(0xffffff).beginPath();
      for (const [x,y] of line) path.lineTo(x - img.displayOriginX, y - img.displayOriginY);
      path.closePath().fillPath();
    }
    if (this.hand && wrist) {
      const x=(wrist.x-img.displayOriginX)*img.scaleX, y=(wrist.y-img.displayOriginY)*img.scaleY;
      const c=Math.cos(img.rotation),s=Math.sin(img.rotation);
      this.hand.setPosition(img.x+x*c-y*s,img.y+x*s+y*c).setScale(img.scaleX,img.scaleY)
        .setRotation(img.rotation).setDepth(img.depth+.005).setAlpha(img.alpha).setVisible(img.visible);
    } else this.hand?.setVisible(false);
    const { path, mask } = this.cut;
    path.setPosition(img.x, img.y).setRotation(img.rotation).setScale(img.scaleX, img.scaleY);
    if (this.cutFilter) this.cutFilter.active = true;
    else if (img.mask !== mask) img.setMask(mask);
  }

  private unmask(): void {
    this.hand?.setVisible(false);
    if (this.cutFilter) this.cutFilter.active = false;
    else if (this.cut && this.sylvie.img.mask === this.cut.mask) this.sylvie.img.clearMask();
  }

  /** 裝備和身體共用腳底原點。每次換姿勢、移動或呼吸，都從當下的角色座標換算。 */
  update(): void {
    if (this.nameLines) {
      const img = this.dragon.img, layer = this.nameLines, key = this.lineKeys.get(img.texture.key);
      layer.setVisible(img.visible && !!key);
      if (key) {
        if (layer.texture.key !== key) layer.setTexture(key);
        // 古龍等換色版只有一半解析度，沿用畫面尺寸。位置在鈴鐺及其他裝備下方。
        layer.setPosition(img.x, img.y).setOrigin(img.originX, img.originY).setDepth(img.depth + .01)
          .setDisplaySize(img.displayWidth, img.displayHeight).setRotation(img.rotation).setAlpha(img.alpha);
      }
    }
    for (const [actor, shadow] of this.shadows) shadow.x = actor.img.x;
    let armed = false, wrist: Wrist | undefined;
    for (const [id, layer] of this.layers) {
      const item = this.wearing.get(id);
      if (!item) continue;
      const slot = item.slot;
      if (this.d.solo && !DRAGON_SLOTS.includes(slot)) { layer.setVisible(false); continue; }
      const actor = DRAGON_SLOTS.includes(slot) ? this.dragon : this.sylvie;
      const img = actor.img, mount = mountOf(img.texture.key, item);
      if (!mount) { layer.setVisible(false); continue; }
      if (slot === 'weapon') { wrist = mount.wrist; this.trimBlade(img, wrist); armed = true; }
      if (slot === 'helm' && this.helmPose !== img.texture.key) {
        this.helmPose = img.texture.key;
        // 只在首次舉劍時裁一張 128 像素的小圖，換姿勢後直接切換快取。
        const key = 'gear-' + id, pose = img.texture.key;
        const target = pose.endsWith('-windup') ? key + '-' + pose : key;
        if (!this.textures.exists(target)) {
          const clip = helmClip(pose, mount);
          const source = this.textures.get(key).getSourceImage() as CanvasImageSource;
          this.textures.addCanvas(target, canvas(128, 128, 1, ({ g }) => {
            if (clip) {
              g.beginPath();
              for (const [x, y] of clip) g.lineTo(x * 128, y * 128);
              g.closePath(); g.clip();
            }
            g.drawImage(source, 0, 0);
          }));
        }
        if (target !== layer.texture.key) layer.setTexture(target);
      }
      if (!this.quiet && (slot === 'weapon' || slot === 'shield') && reflects(id)) {
        const lit = img.texture.key.endsWith(slot === 'weapon' ? '-attack' : '-guard');
        const target = 'gear-' + id + (lit ? '-lit' : '');
        if (target !== layer.texture.key) layer.setTexture(target);
      }
      const z = slot === 'bell' ? .3 : slot === 'weapon' ? .2 : .1;
      layer.setVisible(true).setDepth(img.depth + z).setOrigin(mount.originX, mount.originY);
      const dx = (mount.x - img.displayOriginX) * img.scaleX, dy = (mount.y - img.displayOriginY) * img.scaleY;
      const cos = Math.cos(img.rotation), sin = Math.sin(img.rotation);
      layer.setPosition(img.x + dx * cos - dy * sin, img.y + dx * sin + dy * cos);
      layer.setRotation(img.rotation + Math.atan2(Math.sin(mount.angle) * img.scaleY, Math.cos(mount.angle) * img.scaleX));
      layer.setScale(mount.width * img.scaleX / layer.width, mount.width * img.scaleY / layer.width);
    }
    if (!armed && this.cut) this.unmask();
    if (this.cloth && this.hasFabric) {
      const { layer, texture } = this.cloth, img = this.sylvie.img;
      const pose = img.texture.key + (wrist?.turn ?? 0);
      if (this.cloth.pose !== pose) {
        this.cloth.pose = pose;
        fitBattle(texture.context, img.texture.getSourceImage() as CanvasImageSource, img.texture.key, this.fabric, this.armor, wrist);
        texture.refresh();
      }
      layer.setVisible(img.visible).setPosition(img.x,img.y).setOrigin(img.originX,img.originY).setDepth(img.depth+.02)
        .setDisplaySize(img.displayWidth,img.displayHeight).setRotation(img.rotation).setAlpha(img.alpha);
    }
  }

  /** 問題長短、喊名、鍵盤與轉向都可能改變可用高度，不重建物件或重啟回合。 */
  private watchArena(bg: Phaser.GameObjects.Image, top: number): void {
    const phone = this.game.canvas.closest('.phone');
    if (!phone || typeof ResizeObserver === 'undefined') return;
    const cam = this.cameras.main;
    let bars: HTMLElement | null = null, lastWidth = 0, lastHud = 0;
    const resize = () => {
      if (!bars?.isConnected) return;
      const { clientHeight: height, clientWidth: width } = bars;
      if (!height || !width) return;
      const edge = bars.getBoundingClientRect().top;
      let hud = 0;
      for (const el of bars.querySelectorAll('.party-head, .foe-head')) {
        hud = Math.max(hud, el.getBoundingClientRect().bottom - edge + bars.scrollTop);
      }
      // 出招期間暫時收起預告，沿用上一格的留白，避免劍揮到一半忽然拉近。
      if (width === lastWidth && !bars.querySelector('.warn')) hud = Math.max(hud, lastHud);
      lastWidth = width; lastHud = hud;
      const frame = battleView(this.w, this.h, top, width, height, hud);
      cam.setZoom(this.d.dpr * frame.zoom).setScroll(frame.x, frame.y);
      const art = battleBackdrop(this.d.scene, frame.wide, frame.tall, bg.width, bg.height);
      bg.setPosition(frame.x + art.x, frame.y + art.y).setScale(art.scale);
    };
    const observer = new ResizeObserver(resize);
    const listen = () => {
      const current = phone.querySelector<HTMLElement>('.battle .bars');
      if (current === bars) return;
      observer.disconnect();
      bars = current;
      lastWidth = lastHud = 0;
      if (!bars) return;
      observer.observe(bars);
      for (const el of bars.querySelectorAll('.party-head, .foe-head')) observer.observe(el);
      resize();
    };
    // 重來時 Phaser 可能比 React 先啟動，持續監看外層直到新面板換掉舊面板。
    const mounted = new MutationObserver(listen);
    mounted.observe(phone, { childList: true });
    listen();
    this.events.once('shutdown', () => { mounted.disconnect(); observer.disconnect(); });
  }

  private backdrop(W: number, H: number): Phaser.GameObjects.Image {
    const scene = `scene-${this.d.scene}`;
    if (this.textures.exists(scene)) {
      const bg = this.add.image(0, 0, scene).setOrigin(0.5, 1);
      const { x, y, scale } = battleBackdrop(this.d.scene, W, H, bg.width, bg.height);
      return bg.setPosition(x, y).setScale(scale);
    }
    const key = `battle-${Math.round(W)}x${Math.round(H)}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas(W, H, 2, (ink) => {
      ink.g.fillStyle = '#ecdcb4'; ink.g.fillRect(0, 0, W, H);
      const base = H * 0.6;
      for (let i = 0; i < 7; i++) { const x = (i * W) / 6, h = ink.rnd(50, 110); ink.line([[x - 60, base], [x - 8, base - h], [x + 14, base - h * 0.82], [x + 66, base]], 1.5, INK, 0.5, 2); }
      ink.g.fillStyle = '#dfc991'; ink.g.fillRect(0, base, W, H - base);
      for (let i = 0; i < 10; i++) ink.blot(ink.rnd(0, W), ink.rnd(base + 20, H), 70, WASH.grass, 0.22);
      ink.line([[0, base], [W, base]], 1.6, INK, 0.6, 2);
    }, 23));
    return this.add.image(W / 2, H, key).setOrigin(.5, 1).setScale(.5);
  }

  /** 同一場只產生三張半尺寸的鱗光，與原圖共用錨點。離場即釋放，換回銀白不著色。 */
  private glaze(art: string): string {
    const colors = scaleColors(this.d.look);
    if (!colors.length) return art;
    const prefix = art + '-glaze';
    for (const pose of actions) {
      const key = prefix + '-' + pose;
      const image = this.textures.get(art + '-' + pose).getSourceImage() as HTMLImageElement;
      this.textures.addCanvas(key, canvas(600, 512, 1, ({ g }) => paintScales(g, image, colors)));
      this.events.once('shutdown', () => this.textures.remove(key));
    }
    return prefix;
  }

  /** 每套姿勢共用腳底原點。缺任一大龍姿勢，三張一起改用少年龍基底。 */
  private hero(who: Hero, x: number, y: number, tall = HEIGHT[who] * this.m): Actor {
    const spec = ACTOR_ART[who]!, stage = this.d.stage;
    const base = who === 'sylvie' ? 'actor-sylvie' : dragonArt(stage, this.d.look, key => this.textures.exists(key));
    const mature = grown(stage) && base === 'actor-' + stage;
    const art = mature ? this.glaze(base) : base;
    const drawn = this.textures.exists(art + '-idle');
    const img = this.add.image(x, y, drawn ? art + '-idle' : who === 'sylvie' ? who : 'dragon');
    if (who !== 'sylvie') this.mouth = mature ? muzzle[stage] : muzzle[who];
    let scale: number;
    if (!drawn) {
      img.setOrigin(.5, .94).setFlipX(who !== 'sylvie');
      scale = tall / img.height;
    } else if (base === 'actor-egg') {
      img.setOrigin(.5, 508 / 512);
      scale = tall / 504;
    } else if (mature) {
      img.setOrigin(.5, 992 / 1024);
      scale = tall / (840 * img.width / 1200);
    } else {
      img.setOrigin(spec.foot[0] / img.width, spec.foot[1] / img.height);
      scale = tall / (spec.perMeter * HEIGHT[who]);
    }
    return { img: img.setScale(scale), x, y, scale, tall, art };
  }
  private breathe(a: Actor, ms: number): void {
    if (this.d.still || (this.calm && a === this.foe)) return;
    if (a.art === 'actor-egg') {
      this.tweens.add({ targets: a.img, angle: 3, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return;
    }
    this.tweens.add({ targets: a.img, scaleY: a.scale * 1.018, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  /** 有對應動作圖就換上，時間到換回；沒有就只靠位移演出 */
  private pose(a: Actor, name: string, ms: number, rest: string): void {
    if (this.calm && name !== 'guard') return;
    const key = `${a.art}-${name}`, back = `${a.art}-${rest}`;
    if (!this.textures.exists(key) || !this.textures.exists(back)) return;
    this.poseTimers.get(a)?.remove();
    a.img.setTexture(key);
    this.poseTimers.set(a, this.time.delayedCall(ms, () => {
      a.img.setTexture(a.art + '-' + rest);
      this.poseTimers.delete(a);
    }));
  }
  private mid(a: Actor): number { return a.img.y - a.tall * 0.52; }

  private dash(a: Actor, dx: number, hold = 90): void {
    if (this.d.still || (this.calm && a === this.foe)) return;
    // 夥伴只向前小踏一步，對手留在原地。
    if (this.calm) dx = Math.min(dx, this.m * .06);
    this.movement.get(a)?.stop();
    a.img.setRotation(0);
    this.movement.set(a, this.tweens.add({ targets: a.img, x: a.x + dx, duration: 150, hold, yoyo: true, ease: 'Cubic.out', onComplete: () => a.img.setX(a.x) }));
  }
  /** 地面退讓以腳底為支點，懸浮角色保留自己的升降節奏。 */
  private hurt(a: Actor, hit: Blow, damage: number): void {
    if (this.quiet || !(damage > 0)) return;
    this.movement.get(a)?.stop();
    const foe = a === this.foe, dragon = a === this.dragon;
    const tall = foe ? this.measure.height : a.tall / this.m;
    const body = foe ? this.d.foe : {
      id: dragon ? 'dragon' : 'sylvie', height: tall, lift: dragon ? Math.max(0, this.h * .93 - a.y) / this.m : 0,
    };
    const room = foe ? (this.w * .99 - a.x) / this.m - this.measure.widest
      : (a.x - this.w * .01) / this.m - tall * (dragon ? .69 : .34);
    const motion = response(hit, body, room, tall, this.pauseMode);
    // 重物受力時先穩住腳底，回彈較小。位移和傾斜只會縮小，不超出已算好的邊界。
    if(foe && this.contactStep>=3 && !motion.air && hardEdge(this.d.foe)){
      motion.lean*=.68;
      motion.rebound*=.52;
      motion.peak+=.04;
    }
    const mode = this.d.hitLight ?? (this.contactStep<2 || this.d.hitPause === 'original' ? 'warm' : 'local');
    const light = foe && localHit(hit, mode) ? (this.light ??= foeLight(this, a.img))?.() : undefined;
    this.movement.set(a, recoil(this, a, this.m, foe ? 1 : -1, motion, light));
  }
  /** 接觸點的金色飛屑。只畫一個物件，守護時向對手彈回。 */
  private sparks(x: number, y: number, direction: number, color: number, weight = 1): void {
    if (this.quiet) return;
    const g = this.add.graphics({ x, y }).setDepth(7);
    const size = this.m * weight;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, dx = Math.cos(a), dy = Math.sin(a);
      const r = size * (.24 + .09 * (i % 4)), w = size * .025;
      g.fillStyle(i % 2 ? color : 0xfff8d5, .96)
        .fillTriangle(-dy * w, dx * w, dy * w, -dx * w, dx * r, dy * r);
    }
    g.setScale(.42);
    this.tweens.add({ targets: g, x: x + direction * size * .26, scale: 1.25,
      alpha: 0, duration: 240, ease: 'Quad.out', onComplete: () => g.destroy() });
  }
  private burst(x: number, y: number, color: number, n: number, far = 95): void {
    if (this.quiet) return;
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(x, y, Phaser.Math.Between(3, 8), Phaser.Math.Between(3, 8), color).setRotation(Math.random() * 3).setDepth(8);
      const a = Math.random() * Math.PI * 2, d = Phaser.Math.Between(30, far);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, angle: 200, duration: Phaser.Math.Between(380, 760), ease: 'Quad.out', onComplete: () => p.destroy() });
    }
  }
  private label(x: number, y: number, text: string, color: string, size = 32): void {
    if (this.calm) size = Math.min(size, 26, (this.w - 20) / text.length);
    const t = lettered(this.add.text(x, y, text, { fontFamily: mapFont('kai'), fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#fbf4dc', strokeThickness: 7, resolution: this.d.dpr }).setOrigin(0.5).setDepth(9));
    if(this.contactStep>=8 && /^\d+$/.test(text)){
      const edge=t.width*.54+5;
      t.x=Phaser.Math.Clamp(x,Math.min(this.w/2,edge),Math.max(this.w/2,this.w-edge));
      t.y=Math.max(y,t.height*.55+6);
      if(!this.quiet){
        t.setScale(1.08);
        this.tweens.add({targets:t,scale:1,duration:145,ease:'Quad.out'});
      }
    }
    if (this.quiet) { this.time.delayedCall(800, () => t.destroy()); return; }
    this.tweens.add({ targets: t, y: this.contactStep>=8?Math.max(t.height*.55+6,t.y-38):y-38, duration: 950, ease: 'Quad.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 350, onComplete: () => t.destroy() });
  }
  /** 弧光穿過接觸點，正反手交錯。劍尖與劍尾收細，亮芯只停留幾幀。 */
  private blade(angle: number, hit: 'cut' | 'slash' | 'finish'): void {
    if (this.quiet) return;
    const weight = hit === 'finish' ? 1.38 : hit === 'cut' ? .86 : 1;
    const key = 'battle-blade';
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas(180, 72, 2, ({ g }) => {
      g.shadowBlur = 8; g.shadowColor = '#ff9322';
      g.fillStyle = '#c34f19';
      g.fill(new Path2D('M4 53 Q93 4 176 46 Q97 27 4 53'));
      g.fillStyle = '#ffd272';
      g.fill(new Path2D('M7 51 Q100 7 174 46 Q88 21 7 51 M36 56 Q90 32 136 44 Q93 37 36 56'));
      g.fillStyle = '#fff9db';
      g.fill(new Path2D('M5 52 Q94 12 176 46 Q96 19 5 52'));
    }));
    const y=this.mid(this.foe);
    const edge=this.foe.img.x-Math.min(.36,this.measure.radius*.42)*this.m;
    const x=this.contactStep>=7 ? edge : this.foe.img.x;
    const g = this.add.image(x, y, key).setDepth(7).setAngle(angle);
    const scale = this.m * 2 * weight / g.width;
    g.setScale(scale * .72, scale);
    this.tweens.add({ targets: g, scaleX: scale, x:this.contactStep>=7?x+.18*this.m:x, duration: 58, ease: 'Cubic.out' });
    this.tweens.add({ targets: g, alpha: 0, scaleY: 0, delay: 58, duration: 130, onComplete: () => g.destroy() });
    scatter(this, this.d.foe, x, y, this.m, this.h * .93, hit, this.contactStep>=5?Math.cos(angle*Math.PI/180):0);
    if(hit!=='cut' && this.contactStep>=6 && hardEdge(this.d.foe))
      this.sparks(edge,y,1,0xf8b35b,hit==='finish'?.94:.62);
  }

  /** 劍尖在前方約一公尺。小型對手站得遠，希爾薇要多踏半步。 */
  private swordStep(): number {
    const reach = this.m + Math.min(this.measure.radius * this.m * .56, .52 * this.m);
    return Phaser.Math.Clamp(this.foe.x - this.sylvie.x - reach, .16 * this.w, .42 * this.w);
  }

  slash(damage: number, onHit: () => void): void {
    const a = this.sylvie, turn = this.generation, before = this.movement.get(a);
    const step = swordTiming(this.d.foe, damage, this.quiet, this.pauseMode);
    let land: (() => void) | undefined, landed = false;
    if (!this.d.still) this.pose(a, 'windup', 120, 'idle');
    this.time.delayedCall(this.d.still ? 0 : SWORD.step, () => {
      if (turn !== this.generation || landed || (step && before !== this.movement.get(a))) return;
      this.pose(a, 'attack', 305, 'idle');
      if (!step) { this.dash(a, this.swordStep(), 52); return; }
      // 場景計時器和 tween 的慢幀修正不同，去程到位後等實際命中才收劍。
      before?.stop();
      const tip = a.x + this.swordStep();
      a.img.setRotation(0);
      const forward = this.tweens.add({ targets: a.img, x: tip, duration: step.duration, ease: 'Cubic.out' });
      this.movement.set(a, forward);
      land = () => {
        if (this.movement.get(a) !== forward) return;
        forward.stop();
        a.img.setX(tip);
        this.movement.set(a, this.tweens.add({ targets: a.img, x: a.x, delay: step.hold,
          duration: step.duration, ease: 'Cubic.in' }));
      };
    });
    this.time.delayedCall(this.d.still ? 0 : SWORD.hit, () => {
      if (turn !== this.generation || landed) return;
      landed = true;
      land?.();
      onHit();
      if(damage>0){
        this.blade(34,'slash');
        this.hurt(this.foe,'slash',damage);
        if(this.contactStep>=4 && !this.quiet && hardEdge(this.d.foe))
          this.cameras.main.shake(76,new Phaser.Math.Vector2(.0032,.0014));
      }
      this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), '#8f2d1b');
    });
  }
  /** 每種氣息只畫一枚可重用的筆觸。內芯與邊緣取自養成頁的同一組色票。 */
  private mote(b: Breath): string {
    const key = 'breath-' + b;
    if (this.textures.exists(key)) return key;
    const [light, bright, body, edge] = BREATH[b].glow;
    this.textures.addCanvas(key, canvas(84, 48, 2, ({ g }) => {
      const wash = g.createLinearGradient(38, 5, 46, 42);
      [edge, body, bright, light, body, edge].forEach((c, i) => wash.addColorStop(i / 5, c));
      g.shadowColor = bright; g.shadowBlur = 7;
      const paint = (d: string, fill: string | CanvasGradient = wash) => {
        g.fillStyle = fill;
        g.fill(new Path2D(d));
      };
      switch (b) {
        case 'ice':
          paint('M3 24 L38 11 L80 23 L43 38 Z');
          paint('M3 24 L38 11 L80 23 L42 21 Z', light);
          paint('M42 21 L80 23 L43 38 Z', body);
          paint('M42 21 L43 38 L37 24 Z', bright);
          break;
        case 'wood':
          paint('M6 39 Q19 2 76 9 Q59 49 6 39');
          paint('M6 39 Q36 16 76 9 Q37 28 6 39', light);
          paint('M34 26 L56 27 L38 29 M24 31 L36 16 L29 31', bright);
          break;
        case 'earth':
          paint('M15 26 L25 8 L55 4 L69 21 L59 39 L31 43 Z');
          paint('M15 26 L25 8 L55 4 L42 19 Z', bright);
          paint('M42 19 L55 4 L69 21 L59 39 Z', body);
          paint('M15 26 L42 19 L59 39 L31 43 Z', edge);
          paint('M22 19 L25 8 L55 4 L30 12 Z', light);
          break;
        case 'wind':
          paint('M2 32 C26 32 38 2 66 7 C85 12 75 39 60 26 C78 32 72 7 54 17 Q23 37 2 32');
          paint('M9 41 Q30 38 54 21 Q37 40 9 41', light);
          break;
        case 'fire':
          paint('M2 25 Q21 28 9 8 Q28 22 39 12 Q55 2 77 22 Q64 21 65 28 Q54 44 26 33 Z');
          paint('M12 28 Q31 30 23 19 Q43 25 47 19 Q57 15 68 24 Q47 36 12 28', light);
          break;
      }
    }));
    return key;
  }

  /** 先自龍口射出，再在對手身前散開。旺度增加密度，不延後命中或下一題。 */
  private exhale(airs: readonly Breath[], combo = false, gifts = true): void {
    if (this.quiet) return;
    const particles = airs.map(air => ({ air, key: this.mote(air) }));
    const img = this.dragon.img, unit = this.dragon.art.endsWith('-glaze') ? .5 : 1;
    // 只有本命合擊才附帶法術。主氣息畫在對手身邊，副氣息若有回春，另在我方冒芽。
    const layers = (gifts ? airs : []).filter((air, i) => i === 0 || air === 'wood')
      .map(air => spell(this, air, this.m, this.w, this.h * .93, this.sylvie.img, { x: this.foe.x, y: this.mid(this.foe) }));
    const mouthAt = () => {
      const mouth = img.texture.key.endsWith('-breath');
      const dx0 = mouth ? (this.mouth[0] * unit - img.displayOriginX) * img.scaleX : 0;
      const dy0 = mouth ? (this.mouth[1] * unit - img.displayOriginY) * img.scaleY : -this.dragon.tall * .76;
      const c = Math.cos(img.rotation), s = Math.sin(img.rotation);
      return { x: img.x + dx0 * c - dy0 * s, y: img.y + dy0 * c + dx0 * s };
    };
    if (airs[0]) breathe(this, airs[0], mouthAt, { x: this.foe.x, y: this.mid(this.foe) }, this.m, combo, this.h);
    stream(this, particles, this.m, this.d.vigor, combo, this.foe.x, this.mid(this.foe), mouthAt, {
      step: t => { for (const layer of layers) layer?.step(t); },
      destroy: () => { for (const layer of layers) layer?.destroy(); },
    });
  }
  breath(damage: number, onHit: () => void, breath: Breath = breathOf(this.d.foe.kind), enhanced = false): void {
    this.pose(this.dragon, 'breath', 760, 'idle');
    this.dash(this.dragon, this.dragonDash, 420);
    this.exhale([breath]);
    this.time.delayedCall(this.d.still ? 0 : 380, () => {
      onHit();
      if (enhanced && !this.quiet) chainLight(this, 'breath', this.foe.x, this.mid(this.foe), this.m);
      const air = BREATH[breath];
      if (!this.quiet) scatter(this, this.d.foe, this.foe.img.x, this.mid(this.foe), this.m, this.h * .93, 'breath');
      this.hurt(this.foe, 'breath', damage);
      this.label(this.foe.x, this.mid(this.foe) - 24, String(damage), air.color, 38);
    });
  }
  /** 只標出這次真的補回的體力，與攻擊數字分列兩側。 */
  recover(points: number): void {
    if (points > 0) this.label(Math.max(48, this.sylvie.img.x), this.mid(this.sylvie), '+' + points, '#316622', 28);
  }
  /** 餘火：對手身上再燒一下 */
  singe(damage: number): void {
    this.hurt(this.foe, 'singe', damage);
    this.label(this.foe.x + 26, this.mid(this.foe) + 14, String(damage), BREATH.fire.color, 24);
  }
  /** 合擊：變暗、本命氣息一起吐出、三連斬。銀白龍叫緋紅龍息斬，長大以後用自己樣子的名字 */
  combo(damage: number, onHit: () => void, airs: readonly Breath[] = [], enhanced = false): void {
    const own = LOOKS.find((l) => l.id === this.d.look && l.needs !== 0), title = own ? `${own.name}龍息斬` : '緋紅龍息斬';
    if (this.d.still) {
      onHit();
      this.pose(this.dragon, 'breath', 600, 'idle');
      this.pose(this.sylvie, 'attack', 600, 'idle');
      this.label(this.w / 2, this.h * .56, title + ' ' + damage, '#8f2d1b', 28);
      return;
    }
    const cuts = [36, -42, 17], beat = (i: number) => 560 + i * 150;
    if (this.calm) {
      this.label(this.w / 2, this.h * .42, title, '#8f2d1b');
      this.time.delayedCall(beat(cuts.length - 1), () => {
        onHit();
        this.label(this.foe.x, this.mid(this.foe) - 30, String(damage), '#8f2d1b');
      });
      return;
    }
    const dim = this.add.rectangle(-20, -20, this.w + 40, this.h + 40, 0x1c0d08, 0.62).setOrigin(0).setDepth(1.5);
    this.label(this.w / 2, this.h * 0.42, title, '#8f2d1b', 34);
    this.pose(this.dragon, 'breath', 1000, 'idle'); this.pose(this.sylvie, 'windup', 520, 'idle');
    this.exhale(airs.length ? airs : [breathOf(this.d.foe.kind)], true, airs.length > 0);
    this.time.delayedCall(420, () => this.dash(this.sylvie, this.swordStep(), 420));
    cuts.forEach((angle, i) => this.time.delayedCall(beat(i), () => {
      const finish = i === cuts.length - 1;
      this.pose(this.sylvie, i === 1 ? 'guard' : 'attack', 320, 'idle');
      this.blade(angle, finish ? 'finish' : 'cut');
      this.hurt(this.foe, finish ? 'finish' : 'cut', damage);
      if (finish) {
        if (enhanced) chainLight(this, 'combo', this.foe.x, this.mid(this.foe), this.m);
        onHit();
        this.cameras.main.shake(155, .007);
        this.label(this.foe.x, this.mid(this.foe) - 30, String(damage), '#8f2d1b', 46);
      }
    }));
    this.tweens.add({ targets: dim, alpha: 0, delay: 1000, duration: 350, onComplete: () => dim.destroy() });
  }
  /** 護盾掛在隊伍前方，直到擋下一次行動 */
  guard(enhanced = false): void {
    this.pose(this.sylvie, 'guard', 700, 'idle');
    this.syncWard(true);
    if (enhanced && !this.quiet) {
      const { x, y, scale } = wardFrame(this.w, this.h, this.m, this.dragon);
      chainLight(this, 'guard', x - 80 * scale, y, this.m);
    }
  }
  /** 夥伴開場保護與土息也會授盾，但不應搶走龍息或揮劍的姿勢。 */
  syncWard(active: boolean): void {
    if (active && !this.ward) this.ward = raiseWard(this, wardFrame(this.w, this.h, this.m, this.dragon), this.quiet);
    if (!active && this.ward) { lowerWard(this, this.ward, false); this.ward = null; }
  }
  private shieldEdge(): number { return wardFrame(this.w, this.h, this.m, this.dragon).x; }
  /** 大招和原本的 140ms 命中點同步，擋下時停在護盾上。 */
  private heavyEffect(blocked: boolean): (() => void) | undefined {
    if (this.quiet) return;
    const id = this.d.foe.id, x = blocked ? this.shieldEdge() : this.sylvie.x, y = this.mid(this.sylvie);
    const m = this.m, start = this.foe.x - .2 * m;
    const land = signatureStrike(this, id, m, { x: start, y: this.mid(this.foe) }, { x, y }, this.h * .93, blocked);
    if (land) return land;
    if (id === 'net-crab') {
      const net = this.add.graphics({ x: start, y: this.mid(this.foe) }).setDepth(6);
      const r = (blocked ? .43 : .74) * m;
      for (const [width, color] of [[3, 0x522a14], [1.35, 0xffda92]] as const) {
        net.lineStyle(width, color, .95).strokeCircle(0, 0, r);
        for (let i = -4; i <= 4; i++) {
          const a = i * r / 5, d = Math.sqrt(r * r - a * a);
          net.lineBetween(-d, a, d, a).lineBetween(a, -d, a, d);
        }
      }
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        net.fillStyle(i ? 0xe6b267 : 0xb53b23).fillCircle(r * Math.cos(a), r * Math.sin(a), m * .058);
      }
      net.setScale(.12);
      this.tweens.add({ targets: net, x: blocked ? x + r : x, y, angle: 135, scale: 1, duration: 140, ease: 'Sine.out' });
      this.tweens.add({ targets: net, alpha: 0, delay: 170, duration: 160, onComplete: () => net.destroy() });
    } else if (id === 'half-thunderbird') {
      // 從鳥翼引出折線，不讓木樁跟著飛或讓整個畫面閃白。
      const arc = this.add.graphics().setDepth(6);
      const source = this.mid(this.foe) - .25 * m, d = start - x;
      for (const [width, color, alpha] of [[10, 0x86bbfb, .32], [4, 0xb7edff, .95], [1.8, 0xffffff, 1]] as const) {
        arc.lineStyle(width, color, alpha).beginPath().moveTo(start, source)
          .lineTo(x + d * .50, y + m * .03).lineTo(x + d * .56, y - .18 * m)
          .lineTo(x + d * .22, y + .1 * m).lineTo(x + d * .26, y - .1 * m).lineTo(x, y).strokePath();
      }
      arc.setAlpha(0);
      this.tweens.add({ targets: arc, alpha: 1, delay: 60, duration: 80, hold: 70, yoyo: true, onComplete: () => arc.destroy() });
    } else if (id === 'cairn-hound') {
      const texture = this.mote('earth');
      for (let i = 0; i < 7; i++) {
        const stone = this.add.image(start, this.mid(this.foe), texture).setDepth(6).setScale(m * (i % 2 ? .002 : .0013));
        const travel = { t: 0 };
        this.tweens.add({ targets: travel, t: 1, duration: 290, delay: i * 6, onUpdate: () => {
          const t = travel.t * 2, fall = Math.max(0, t - 1);
          const end = x + m * (blocked ? .07 : .10 * (i - 3));
          stone.setPosition(start + (end - start) * Math.min(t, 1) + fall * m * .3,
            y + m * (fall * fall * .9 - Math.sin(Math.min(1, t) * Math.PI) * (.25 + i * .065) + (i - 3) * .09));
          stone.setRotation(i + t * 3).setAlpha(1 - fall);
        }, onComplete: () => stone.destroy() });
      }
    } else if (id === 'chained-tome') {
      // 兩片燙金書角沿同一條書脊闔起，鎖鏈停在護盾外側。
      for (const side of [-1, 1]) {
        const jaw = this.add.graphics({ x: start, y: this.mid(this.foe) }).setDepth(6);
        const reach = m * .69;
        jaw.lineStyle(7, 0x562718).lineBetween(0, 0, -reach, 0);
        jaw.lineStyle(2, 0xffcb68).lineBetween(0, 0, -reach, 0);
        for (let j = 0; j < 3; j++) {
          const dx = -reach + m * (.04 + .15 * j);
          jaw.fillStyle(0xfce0a1).fillTriangle(dx, 0, dx + .1 * m, 0, dx + .04 * m, -side * .11 * m);
        }
        jaw.lineStyle(2, 0xe3c291);
        for (let j = 0; j < 5; j++) jaw.strokeEllipse(.13 * m * j, 0, .17 * m, .08 * m);
        jaw.angle = -side * 48;
        this.tweens.add({ targets: jaw, x: x + reach + 4, y: y + side * m * .07, angle: 0,
          duration: 140, ease: 'Quad.in', yoyo: true, hold: 42, onComplete: () => jaw.destroy() });
      }
    } else if (id === 'lost-courier-horse') {
      // 三道旋牌的飄帶，前端跟著衝撞，依序收短。
      for (let i = -1; i <= 1; i++) {
        const ribbon = this.add.graphics({ x: start, y: this.mid(this.foe) }).setDepth(6);
        const len = m * (i ? .62 : .86);
        ribbon.fillStyle(i ? 0xffd684 : 0xa13321, .95).fillTriangle(0, 0, len, -m * .08, len * .8, m * .06);
        ribbon.lineStyle(1.5, 0xfce8b5).lineBetween(0, 0, len, -m * .08);
        this.tweens.add({ targets: ribbon, x: x + Math.abs(i) * .18 * m, y: y + i * m * .18, duration: 140 });
        this.tweens.add({ targets: ribbon, scaleX: 0, alpha: 0, delay: 140, duration: 128, onComplete: () => ribbon.destroy() });
      }
    } else if (id === 'bookworm' || id === 'tankard-imp') {
      const rain = id === 'bookworm';
      // 書蠹吐出發光的筆畫，錫杯則潑出三道蘋果汁。命中後碎片向外散落。
      for (let i = 0; i < 12; i++) {
        const lane = i % 3 - 1;
        const mote = this.add.graphics({ x: start, y: this.mid(this.foe) }).setDepth(6);
        const r = m * (rain ? .067 : .04);
        if (rain) {
          mote.lineStyle(4, 0x79431c).lineBetween(-r, r, 0, -r).lineBetween(0, -r, r, 0);
          mote.lineStyle(2, 0xffed9d).lineBetween(-r, r, 0, -r).lineBetween(0, -r, r, 0);
        } else {
          mote.fillStyle(0xcd6720).fillEllipse(0, 0, r * 3, r * 2);
          mote.fillStyle(0xffdd89).fillCircle(-r * .4, -r * .25, r * .68);
        }
        const flight = { t: 0 }, end = x + m * (blocked ? .09 : (i % 4 - 1.5) * .12);
        const height = m * (rain ? .65 + .12 * lane : .35 + .19 * lane);
        this.tweens.add({ targets: flight, t: 2, duration: 280, delay: i * 4, onUpdate: () => {
          const t = Math.min(flight.t, 1), fall = flight.t - t;
          mote.setPosition(start + (end - start) * t + m * fall * (blocked ? .36 : .23 * lane),
            y + (this.mid(this.foe) - y) * (1 - t) - height * 4 * t * (1 - t) + m * (.5 * fall * fall + lane * .15 * t));
          mote.setRotation((rain ? i : -.6) + flight.t * (rain ? 3 : 1)).setAlpha(1 - fall);
        }, onComplete: () => mote.destroy() });
      }
    }
  }
  /** 對手行動。與出劍同回合時稍後才動，讓孩子看清先後 */
  strike(damage: number, blocked: boolean, heavy: boolean, onHit: () => void, delay = 0): void {
    this.time.delayedCall(delay, () => {
      this.stance('attack');
      const land = heavy ? this.heavyEffect(blocked) : undefined;
      if (this.d.foe.id !== 'half-thunderbird') this.dash(this.foe, -this.w * (blocked ? .15 : heavy ? .285 : .21));
      this.time.delayedCall(this.d.still ? 0 : 140, () => {
        land?.();
        onHit();
        if (blocked) {
          this.pose(this.sylvie, 'guard', 500, 'idle');
          this.sparks(this.shieldEdge(), this.mid(this.sylvie), 1, 0xffc348, 1.25);
          this.label(this.sylvie.x, this.sylvie.y - this.sylvie.tall - 16, '擋下了', '#8a6310', 25);
          const shield = this.ward;
          this.ward = null;
          if (shield) lowerWard(this, shield, !this.quiet);
          return;
        }
        this.pose(this.sylvie, 'hurt', 480, 'idle'); this.pose(this.dragon, 'hurt', 480, 'idle');
        if (!this.quiet && heavy) this.cameras.main.shake(145, .006);
        this.sparks(this.sylvie.x, this.mid(this.sylvie), -1, 0xd68338, heavy ? 1.25 : .85);
        this.hurt(this.sylvie, heavy ? 'heavy' : 'strike', damage);
        if (this.dragon !== this.sylvie) this.hurt(this.dragon, heavy ? 'heavy' : 'strike', damage);
        this.label(this.sylvie.x, this.mid(this.sylvie) - 30, String(damage), '#3a2817', heavy ? 42 : 32);
      });
    });
  }
  /** 依預告擺出姿勢：蓄力與大招前身體壓低、泛紅 */
  stance(intent: Intent): void {
    this.aura?.stop(); this.aura = null;
    this.crest?.destroy(); this.crest = undefined;
    // 安心模式由 BattlePanel 的文字預告保留招式、時機與傷害。
    if (this.calm) return;
    const { img, art } = this.foe, ready = intent !== 'attack' && this.textures.exists(`${art}-charge`);
    if (this.textures.exists(`${art}-blank`)) img.setTexture(ready ? `${art}-charge` : `${art}-blank`);
    img.clearTint();
    if (intent === 'attack') return;
    this.crest = warning(this, this.d.foe.id, intent, this.foe.x, this.foe.y - this.foe.tall, this.m);
    if (this.d.still) { img.setTint(0xffc9b0); return; }
    const glow = { v: 0 };
    this.aura = this.tweens.add({ targets: glow, v: 1, duration: intent === 'heavy' ? 280 : 620, yoyo: true, repeat: -1, onUpdate: () => { const c = Math.round(255 - glow.v * 55); img.setTint(Phaser.Display.Color.GetColor(255, c, c - 14)); } });
  }
  /** 復名完成：恢復完整的樣子 */
  restore(): void {
    this.stance('attack');
    const { img, art } = this.foe, id = this.d.foe.id;
    this.movement.get(this.foe)?.stop();
    img.setX(this.foe.x).setRotation(0);
    this.tweens.killTweensOf(img);
    if (this.calm) return; // 留下進場的安全圖，復名文字由結算面板呈現。
    const key = [`${art}-restored`, `${art}-blank`, `${id}-restored`].find((k) => this.textures.exists(k))!;
    const whole = this.add.image(this.foe.x, this.d.foe.lift ? img.y : this.foe.y, key).setOrigin(.5, img.originY).setAlpha(0).setDepth(2);
    whole.setScale(img.displayWidth / whole.width);
    if (this.d.still) { whole.setAlpha(1); img.setAlpha(0); return; }
    this.tweens.add({ targets: whole, alpha: 1, duration: 1100 });
    this.tweens.add({ targets: img, alpha: 0, delay: 200, duration: 900 });
    this.burst(this.foe.x, this.mid(this.foe), 0xe2a33a, 30, 140);
    rise(this, { x: this.foe.x, y: this.foe.y }, Math.min(this.h * .4, (this.foe.y - this.mid(this.foe)) * 2), this.h);
  }
}
