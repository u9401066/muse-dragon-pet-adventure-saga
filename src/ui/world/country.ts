import { lettered, mapFont } from './lettering.ts';
import { prepareTerrace, takeTerrace, terrace } from '../../../assets/map/watch050/terrace.ts';
import { sheet as watchSheet } from '../../../assets/map/watch050/layout.ts';
import { TileDraft, groundKeys, groundPlan, nextFrame } from '../../../assets/map/kingdom048/draft.ts';
import { EdgeWork } from '../../../assets/map/kingdom048/edge.ts';
import { MapTextures } from '../../../assets/map/kingdom048/residency.ts';
import { lowPlant } from '../../../assets/maps/turns/roadside.ts';
import { canopy, caption, nearby, smooth, sweep } from '../../../assets/maps/turns/window.ts';
import type { Relief } from '../../../assets/map/route-depth/relief.ts';
import { CAST } from '../../../assets/map/route-depth/thin.ts';
import type { Shadows } from '../../../assets/map/route-depth/shadows.ts';
import { routeWeight } from '../../../assets/maps/route-land/route.ts';
/** 鏡頭附近的王國：地面一塊塊畫好再掛上，樹石、房屋與故事地標依前後排序，走遠就收掉 */
import { Sight, sill } from '../../../assets/maps/station-fit/sight.ts';
import type Phaser from 'phaser';
import { objectScale } from '../../../assets/maps/expedition/scale.ts';
import { textures as RELIEF } from '../../../assets/maps/depth/textures.ts';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { TownPaths } from '../../engine/walls.ts';
import { figureScale, PER_METER, PERSON_FOOT, SHEET_SCALE } from '../../../assets/map/scale.ts';
import type { Party } from './walker.ts';
import { BOARD } from '../../../assets/maps/wayside/board.ts';
import { roadFile } from '../road/art.ts';
import { loadImage } from './figures.ts';
import { type Ground, TILE, type Art } from './land.ts';
import { loadSheet, mount } from './sheet.ts';
import { GROUND, hangPicture, idOf, nursery, survey, wayside, type Fixture, type Mark, type Stock, type Survey, type Tale } from './survey.ts';
import { LAND_ART, LOOK } from './land-art.ts';
import { footShade } from './walker.ts';

type Image = Phaser.GameObjects.Image;
const S = SCALE;
export type { Mark, Tale } from './survey.ts';
interface Landmark { court?: ReturnType<typeof terrace>; parts: Phaser.GameObjects.GameObject[]; img: Image; shade?: Image; name?: Phaser.GameObjects.Text; rise: number }

// 在長明城先解碼城門。首次使用或換鎮即放手，沿用地標原有的貼圖回收。
let outside: { image?: HTMLImageElement; pending: Promise<HTMLImageElement | null> } | undefined;
export function cityGate(home: boolean) {
  prepareTerrace(home, loadImage);
  if (!home) { outside = undefined; return; }
  if (outside) return;
  const pending = loadImage(RELIEF.castle!).catch(() => null);
  outside = {pending};
  void pending.then(image => { if (image && outside?.pending === pending) outside.image = image; });
}

/** 畫地面要用到的：三種地表材質，和直接畫進地面的草石 */
const FLOOR = new Set(['ground-grass', 'ground-snow', 'ground-dirt', ...LOOK.flatMap((l) => l.low)]);
/** 正在下載的也會加進 art。floor：畫得了地面；all：樹石與橋也到齊 */
interface Load { art: Art; floor: Promise<unknown>; all: Promise<unknown> }
let load: Load | null = null;
/** 地面、樹石與橋：第一次走進王國時載入，之後一直留著。沒有下載完整，下一次再叫會重抓 */
export function landArt(): Load {
  if (load) return load;
  const art: Art = {};
  const one = async (k: string) => { const img = await (GROUND.test(k) ? loadImage(roadFile(k)) : loadSheet(roadFile(k), CAST)).catch(() => null); if (img) art[k] = img; };
  const floor = Promise.all(LAND_ART.filter((k) => FLOOR.has(k)).map(one)).then(() => {
    if (art['ground-grass'] && art['ground-dirt']) return;
    if (load?.art === art) load = null;
    throw new Error('王國的地面沒有下載完整');
  });
  const all = Promise.all([floor, ...LAND_ART.filter((k) => !FLOOR.has(k)).map(one)]);
  // 先抓著備用時沒有人在等，斷線不必回報
  all.catch(() => {});
  return (load = { art, floor, all });
}

/** 名字的上緣：地標寫在屋頂上方，路口故事寫在圖的下緣 */
const nameTop = (f: Fixture, img: Phaser.GameObjects.Image): number => f.y + (f.gate ? -img.displayHeight - 32 : 4);
/** 立牌的圖框大多透明，照看得見的身形算：[半寬, 身高]。margin 讓名字不會在邊緣來回跳 */
const BODY = { hero: [12, 46], guide: [15, 53], dragon: [26, 49], juvenile: [58, 104] } as const;
function covers({ hero, guide, dragon }: Party, name: Phaser.GameObjects.Text, top: number, margin: number): boolean {
  const hit = (who: Phaser.GameObjects.Image, [half, tall]: readonly [number, number]) => who.visible && who.alpha > 0.1 && Math.abs(name.x - who.x) < name.displayWidth / 2 + half + margin
    && who.y + 3 + margin > top && who.y - tall - margin < top + name.displayHeight;
  return hit(hero, BODY.hero) || hit(guide, BODY.guide) || hit(dragon, dragon.texture.key.startsWith('juvenile') ? BODY.juvenile : BODY.dragon);
}

export class Country {
  readonly plan: Survey;
  readonly relief: Relief;
  private sight: Sight;
  private ground: Ground;
  private tiles = new Map<string, Image>();
  private readonly edge = new EdgeWork();
  private readonly draft = new TileDraft((key, background) => this.lay(key, background));
  private lastView?: { x: number; y: number };
  private resumeTile = () => this.draft.resume();
  private groves = new Map<string, Image[]>();
  private readonly span: number;
  private wanted = new Set<Fixture>();
  readonly paths: TownPaths;
  private fixtures: Fixture[] = [];
  private built = new Map<Fixture, Landmark>();
  private pending = new Set<Fixture>();
  private gone = false;
  private readonly local = new MapTextures();

  private own(id: string, fixture = false) {
    const textures = this.scene.textures;
    if (!textures.exists(id)) return;
    const texture = textures.get(id), src = texture.getSourceImage();
    this.local.add(id, () => {
      if (textures.exists(id) && textures.get(id) === texture) textures.remove(id);
    }, fixture ? src.width * src.height * 4 : 0);
  }

  constructor(private scene: Phaser.Scene, private realm: Realm, art: Art, tales: () => readonly Tale[], marks: readonly Mark[], private still: boolean, private density: number, party: ConstructorParameters<typeof Sight>[1], private shadows: Shadows, private stock: Stock) {
    const plan = this.plan = survey(realm, art);
    // 白霧又退了一步，先畫好的就不算數
    if (stock.plan !== plan) stock.clear(scene.textures);
    this.relief = plan.relief; this.ground = plan.ground; this.span = plan.span;
    this.sight = new Sight(scene, party);
    this.paths = new TownPaths(realm);
    for (const [gate, dx] of plan.walls) this.paths.add(gate, dx);
    // 沒有先備好的現在補上
    for (const _ of nursery(scene.textures, art, plan.ground)) { /* 一次做完 */ }
    for (const id of stock.hung) if (!id.startsWith('soil-')) this.own(id, true);
    if (stock.has('relief-castle')) cityGate(false);
    // 遠側與橋板壓在腳下，近側欄杆在隊伍前。長短沿河岸量，寬度保持固定。
    for (const {x,y,angle,span} of this.ground.crossings) {
      const turn = Math.atan2(Math.sin(angle),Math.cos(angle));
      const a = Math.abs(turn)>Math.PI/2 ? turn-Math.sign(turn)*Math.PI : turn;
      const stone = Math.abs(a)<.25, key = stone?'arch-span':'wood-span';
      const scale = (span+12)/(stone?430:410);
      scene.add.image(x,y,key).setRotation(a).setScale(scale,.5).setDepth(-7);
      if (Math.abs(a)<1.12) scene.add.image(x,y,key+'-rail').setRotation(a).setScale(scale,.5).setDepth(y+span/2+50);
    }
    this.fixtures = [...plan.fixtures, ...wayside(marks)].map((f) => {
      const { spot } = f; if (!spot) return f;
      return { ...f, label: () => { const t = tales().find((t) => t.region === spot.region && t.fork === spot.fork); return t ? `${t.done ? '✓ ' : ''}${t.title}` : ''; } };
    });
    scene.events.once('shutdown', () => this.destroy());
  }

  private *lay(key: string, background: boolean): Generator<void | typeof nextFrame, void> {
    const [i, j] = key.split('/').map(Number) as [number, number], id = `soil-${key}`, { scene } = this;
    if (!scene.textures.exists(id)) {
      let kept = this.stock.soil.get(key);
      if (!kept) {
        const soil = yield* this.ground.layers(i, j, background);
        yield;
        kept = { soil, sheet: this.relief.project(soil, i, j) };
        yield nextFrame;
      }
      this.plan.hang(scene.textures, key, kept);
    }
    const img = scene.add.image(i * TILE + TILE / 2, j * TILE + TILE / 2, id).setDepth(-10);
    this.tiles.set(key, img);
  }
  private plant = (key: string): void => {
    const { scene } = this;
    const growth = this.plan.sow(key, this.fixtures).map((g) => {
      const tree = scene.add.image(g.x, g.y - this.relief.lift(g.x, g.y), `land-${g.key}`).setOrigin(0.5, 0.97).setDepth(g.y).setFlipX(g.flip).setDisplaySize(g.w, g.h);
      if (lowPlant(g.key)) return tree.setDepth(-6);
      tree.setData('sway', /camphor|cypress|fern|rain|taiwania|fir/.test(g.key) ? sample(Math.round(g.x), Math.round(g.y), 3) * 6 : null);
      if (g.h > 52 && routeWeight(this.realm, g.x, g.y) > .1) this.shadows.track(tree, 'tree');
      return tree;
    });
    // 樹根的影子貼在地上
    for (const t of [...growth]) if (t.depth >= 0) growth.push(footShade(scene, t.displayWidth * 0.8).setPosition(t.x, t.y - 2).setDepth(-5).setAlpha(0.8));
    this.groves.set(key, growth);
  };
  private drop(key: string): void {
    const t = this.tiles.get(key); if (!t) return;
    t.destroy(); this.tiles.delete(key);
    if (this.scene.textures.exists(`soil-${key}`)) this.scene.textures.remove(`soil-${key}`);
  }
  /** 鏡頭看得到的先畫；外圈一次只補一塊，走路才不會頓 */
  stream(x: number, y: number, w: number, h: number): void {
    const box = sweep(x, y, w, h, this.scene.cameras.main.worldView);
    x = (box.left + box.right) / 2; y = (box.top + box.bottom) / 2;
    w = box.right - box.left; h = box.bottom - box.top;
    for (const k of canopy(box, this.span, TILE)) if (!this.groves.has(k)) this.plant(k);
    const roots = new Set(canopy(box, this.span, TILE, 256));
    for (const [key, trees] of this.groves) if (!roots.has(key)) {
      trees.forEach(g => g.destroy()); this.groves.delete(key);
    }
    for (const k of groundKeys(x, y, w, h, 80, TILE)) if (!this.tiles.has(k)) this.draft.finish(k);
    // 每次查視野時，地磚和一整排樹可能同時要補。保留必畫範圍，外圍改分幀準備。
    const plan = groundPlan(x, y, w, h, TILE, this.tiles, this.lastView);
    this.lastView = { x, y };
    this.edge.plan(
      canopy(box, this.span, TILE, 96).filter(k => !this.groves.has(k)),
      this.draft.keep(plan.queue, plan.buffer),
    );
    for (const k of this.tiles.keys()) if (!plan.keep(k)) this.drop(k);
    for (const f of this.fixtures) {
      const close = nearby(box, f, this.wanted.has(f));
      if (close) this.wanted.add(f); else this.wanted.delete(f);
      if (close && !this.built.has(f) && !this.pending.has(f)) void this.raise(f);
      else if (!close && this.built.has(f)) { this.built.get(f)!.parts.forEach((p) => p.destroy()); this.built.delete(f); }
    }
  }
  /** 第一次鋪完以後：先備好卻沒用到的地磚收掉，立牌的圖交給 local 看管 */
  settled(): void {
    const { textures } = this.scene;
    for (const id of this.stock.hung) if (id.startsWith('soil-') && !this.tiles.has(id.slice(5)) && textures.exists(id)) textures.remove(id);
    this.stock.forget();
  }
  /** 只看已經畫出來的住民、痕跡或路邊物件。停步後查一次。 */
  interest(pet: Image) {
    let best = null, reach = 165;
    for (const [f, { img }] of this.built) {
      if (f.main || !img.visible || img.alpha < .5) continue;
      const x = img.x, y = img.y - Math.min(28, img.displayHeight * .45);
      const d = Math.hypot(x - pet.x, y - pet.y);
      if (d < reach) { reach = d; best = { x, y }; }
    }
    return best;
  }
  relabel(): void {
    for (const [f, item] of this.built) if (f.label && !f.main) this.write(f, item);
  }
  private write(f: Fixture, item: Landmark) {
    const text = f.label?.() ?? '';
    if (item.name) {
      item.name.setText(text).setVisible(!!text);
    } else if (text) {
      item.name = lettered(this.scene.add.text(f.x, nameTop(f, item.img), text, { fontFamily: mapFont('kai'), fontSize: f.main ? '21px' : '15px', color: f.main ? '#3a2817' : '#5b3a1c', stroke: '#f6ebcd', strokeThickness: f.main ? 6 : 4, resolution: Math.max(this.density, this.scene.cameras.main.zoom) }).setOrigin(0.5, 0).setDepth(90000).setAlpha(0));
      item.parts.push(item.name);
    }
  }
  private async terraceFor(f: Fixture, item: Landmark) {
    const { scene } = this;
    const active = () => !this.gone && this.built.get(f) === item && item.img.active;
    let late = false;
    if (!scene.textures.exists(watchSheet)) {
      const art = this.stock.art.get(watchSheet) ?? takeTerrace(loadImage);
      late = art instanceof Promise;
      const img = art instanceof Promise ? await art : art;
      if (!img || !active()) return;
      if (!scene.textures.exists(watchSheet)) {
        mount(scene.textures,watchSheet,img);
        this.own(watchSheet,true);
      }
    }
    if (!active()) return;
    const court = terrace(scene,item.img,this.shadows,footShade,this.still,late);
    item.court = court;
    item.parts.push(...court.parts);
    const release = this.local.use(watchSheet);
    if (release) court.parts.at(-1)!.once('destroy',release);
  }
  private async raise(f: Fixture): Promise<void> {
    const { scene } = this, id = idOf(f);
    this.pending.add(f);
    const loading = !scene.textures.exists(id);
    let warm = false;
    try {
      if (loading) {
        const gate = id === 'relief-castle' ? outside : undefined;
        if (gate) outside = undefined;
        const kept = this.stock.art.get(id) ?? gate?.image;
        warm = !!kept;
        // 在背景解好再搬。以前搬的那一刻才在主執行緒解，城門一張就要停好幾格
        const img = kept ?? ((gate && await gate.pending) || await loadSheet(f.url, CAST));
        if (this.gone || !this.wanted.has(f)) return;
        if (!scene.textures.exists(id)) {
          hangPicture(scene.textures, f, img);
          this.own(id, true);
        }
      }
      if (this.gone || !this.wanted.has(f)) return;
      // 路旁見聞與腳影一起隨路肩起伏，前後排序仍和人物一樣使用原地面座標。
      const { way } = f;
      const y = way ? f.y - this.relief.lift(f.x, f.y) : f.y;
      const foot = way?.foot ?? f.sheet?.foot ?? (f.resident ? PERSON_FOOT : .97);
      const img = scene.add.image(f.x, y, id).setOrigin(.5, foot);
      const scale = f.sheet ? f.sheet.scale ?? SHEET_SCALE : f.resident ? figureScale(f.key) : way ? (way.tall ?? BOARD) * PER_METER / img.height : f.width ? f.width / img.width : objectScale(f.key, img.height);
      const parts: Phaser.GameObjects.GameObject[] = [img];
      const release = this.local.use(id);
      if (release) img.once('destroy', release);
      img.setScale(scale).setDepth(f.y - sill(f.key, img.displayHeight));
      // 有地基的建築已把接地陰影畫進地面，避免再疊一層放大的腳影。
      const grounded = f.gate && this.ground.entries.some((e) => e.base?.x === f.x && e.base.y === f.y);
      const view = scene.cameras.main.worldView;
      const late = loading && !warm && !this.still &&
        f.x + img.displayWidth / 2 + 40 >= view.x && f.x - img.displayWidth / 2 - 40 <= view.right &&
        f.y + 64 >= view.y && f.y - img.displayHeight - 64 <= view.bottom;
      const item: Landmark = { img, parts, rise: late ? 0 : 1 };
      img.setAlpha(item.rise);
      if (!grounded) {
        const width = f.resident ? 24 : img.displayWidth * (way?.shade ?? .94);
        item.shade = footShade(scene, width).setPosition(f.x, y - (way?.inset ?? 4)).setDepth(-5).setAlpha(item.rise);
        if (way?.flatten) item.shade.displayHeight = width * .22;
        parts.push(item.shade);
      }
      if (routeWeight(this.realm, f.x, f.y) > .1 && !way?.tall)
        this.shadows.track(img, f.resident ? 'folk' : img.displayHeight > 112 ? 'house' : 'verge');
      this.write(f, item);
      this.built.set(f, item);
      if (f.key === 'relief-castle') void this.terraceFor(f,item).catch(e=>console.warn('外城沿用原景',e));
    } catch (e) { console.warn('地標稍後再畫', f.key, e); } finally { if (this.built.has(f) || !this.wanted.has(f)) this.pending.delete(f); else setTimeout(() => this.pending.delete(f), 5000); }
  }
  /** 樹梢隨風輕擺；遮擋只淡化在人物輪廓內 */
  update(time: number, party: Party): void {
    this.edge.step(this.plant, this.draft.start, this.resumeTile);
    const cam = this.scene.cameras.main, view = cam.worldView;
    for (const [f, item] of this.built) {
      const { img, name } = item;
      if (item.rise < 1) {
        item.rise = Math.min(1, item.rise + Math.min(50, this.scene.game.loop.delta) / 280);
        img.setAlpha(smooth(item.rise)); item.shade?.setAlpha(img.alpha);
      }
      item.court?.update(this.sight);
      if (!name?.visible) continue;
      if (f.main || /^r\d-/.test(f.key)) {
        if (f.main) name.setScale(Math.max(1, 0.75 / (cam.zoom / this.density)));
        const pos = caption(view, f.x, name.displayWidth / 2 + 10, img.displayWidth);
        name.x = pos.x; name.setAlpha(pos.alpha * img.alpha);
      } else name.setAlpha(img.alpha);
      // 城牆延伸到畫外時仍可讀出地名，標在門楣上方，不貼著螢幕滑動。
      const home = f.key === 'relief-castle' ? f.y - 164 : nameTop(f, img);
      name.y = !covers(party, name, home, name.y === home ? 0 : 6) ? home : f.gate ? home - 96 : f.y - img.displayHeight - name.displayHeight;
    }
    for (const trees of this.groves.values()) for (const g of trees) {
      if (g.depth < 0) continue;
      this.sight.check(g); const sway = g.getData('sway') as number | null;
      if (!this.still && sway !== null) g.setRotation(Math.sin(time / 1300 + sway) * 0.011);
    }
    for (const { img } of this.built.values()) this.sight.check(img);
    this.sight.paint();
  }
  destroy(): void { this.gone = true; this.edge.plan([], []); this.draft.keep([]); this.groves.clear(); this.wanted.clear(); for (const k of [...this.tiles.keys()]) this.drop(k); this.built.clear(); this.local.clear(); }
}
