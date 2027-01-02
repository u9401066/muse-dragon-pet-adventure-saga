import { Scatter } from '../../../assets/maps/grounding/scatter.ts';
import { dressTree } from '../../../assets/maps/grounding/climbers.ts';
import { Nursery, treeSeed, landmarkSeed } from '../../../assets/maps/grounding/nursery.ts';
import { SceneryPassage } from '../../../assets/maps/turns/passage.ts';
import { banyanAt, Banyans } from './banyan.ts';
import { FIELD_TREE_HEIGHT, treeScale } from './tree-scale.ts';
import { bedding, crowns, species, alternative, formRoot, fitForm, formsFor } from '../../../assets/maps/grounding/community.ts';
import { forestFoot, lowSize, mountForest, mountLow, rootOf, ROOTS, UNDER } from '../../../assets/maps/grounding/forest.ts';
import { BridgeViews } from '../../../assets/map/crossings070/craft.ts';
import { fieldAt } from './exploration.ts';
import { lowestSnow, winterCrown } from './vegetation.ts';
import { seasonalCrown } from './rain-tree.ts';
import { sedimentTile } from './substrate.ts';
import { habitatAt, habitatElevation } from '../../engine/landform/ecology.ts';
import { sun, TURN } from '../../../assets/map/daylight/sun.ts';
import type { Scenery } from './fx/landscape.ts';
import { bindCrown, crownDepth } from './fx/crown.ts';
import { laidOn, snowOn } from '../../../assets/map/daylight/weather.ts';
import { seasonalTile } from './hinterland.ts';
import { aloft, fading } from './aloft.ts';
import { brow, buttons, covers as panels, hold, jots, visibleWildlife } from './link.ts';
import { Tides } from './tides.ts';
import { trackKingdom } from '../../../assets/runtime/monitor.ts';
import { trail } from './frame-trail.ts';
import { sheetUsage } from './roam-walk.ts';
import { outlook } from './ridgeline.ts';
import { lettered, mapFont } from './lettering.ts';
import { prepareTerrace, takeTerrace, terrace } from '../../../assets/map/watch050/terrace.ts';
import { sheet as watchSheet } from '../../../assets/map/watch050/layout.ts';
import { SeasonGround, SeasonFoliage, type Foliage } from '../../../assets/map/daylight/thaw.ts';
import { TileDraft, groundKeys, groundPlan, nextFrame } from '../../../assets/map/kingdom048/draft.ts';
import { fixedCanvas, EdgeWork } from '../../../assets/map/kingdom048/edge.ts';
import { MapTextures } from '../../../assets/map/kingdom048/residency.ts';
import { lowPlant, nativeSpan, obscures } from '../../../assets/maps/turns/roadside.ts';
import { canopy, caption, nearby, smooth, sweep } from '../../../assets/maps/turns/window.ts';
import { type Relief, reliefWeight } from '../../../assets/map/route-depth/relief.ts';
import { CAST } from '../../../assets/map/route-depth/thin.ts';
import type { Shadows } from '../../../assets/map/route-depth/shadows.ts';
/** 鏡頭附近的王國：地面一塊塊畫好再掛上，樹石、房屋與故事地標依前後排序，走遠就收掉 */
import { Sight, sill } from '../../../assets/maps/station-fit/sight.ts';
import { boroughs } from '../../../assets/maps/boroughs/index.ts';
import type Phaser from 'phaser';
import { objectScale } from '../../../assets/maps/expedition/scale.ts';
import { textures as RELIEF } from '../../../assets/maps/depth/textures.ts';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { TownPaths } from '../../engine/walls.ts';
import { figureScale, PER_METER, PERSON_FOOT, SHEET_SCALE } from '../../../assets/map/scale.ts';
import type { Party } from './walker.ts';
import { BOARD } from '../../../assets/maps/wayside/board.ts';
import { landArt } from './land-images.ts';
import { loadImage } from './figures.ts';
import { type Ground, TILE, type Art, type Growth } from './land.ts';
import { loadSheet, mount } from './sheet.ts';
import { fixturePicture, hangPicture, idOf, nursery, roomyWithoutRoad, wayside, type Fixture, type Mark, type Stock, type Survey, type Tale } from './survey.ts';
import { sound } from '../audio.ts';
import { Neighbours } from './neighbours.ts';
import { animalArt, watchAnimal } from './fauna.ts';
import { district } from './district.ts';
import { footShade } from './walker.ts';
import { Glade } from './glade.ts';

type Image = Phaser.GameObjects.Image;
const S = SCALE;
export type { Mark, Tale } from './survey.ts';
interface Landmark { id: string; change?: boolean; previous?: Image; court?: ReturnType<typeof terrace>; parts: Phaser.GameObjects.GameObject[]; img: Image; shade?: Image; name?: Phaser.GameObjects.Text; rise: number; /** 地名為了讓開孩子移了多少、讓開了沒有 */ shift?: number; aside?: boolean; /** 地名最高可以寫到畫面的哪裡 */ floor?: number | undefined; /** 為了讓開下面的按鈕移了多少 */ lift?: number }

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

export { landArt };

/** 名字的上緣：地標寫在屋頂上方，路口故事寫在圖的下緣 */
const nameTop = (f: Fixture, img: Phaser.GameObjects.Image): number => f.y + (f.gate || f.key==='relief-knights' ? -img.displayHeight - 32 : 4);
/** 立牌的圖框大多透明，照看得見的身形算：[半寬, 身高]。margin 讓名字不會在邊緣來回跳 */
const BODY = { hero: [12, 46], guide: [15, 53], dragon: [26, 49], juvenile: [58, 104] } as const;
function covers({ hero, guide, dragon }: Party, name: Phaser.GameObjects.Text, top: number, margin: number): boolean {
  const hit = (who: Phaser.GameObjects.Image, [half, tall]: readonly [number, number]) => who.visible && who.alpha > 0.1 && Math.abs(name.x - who.x) < name.displayWidth / 2 + half + margin
    && who.y + 3 + margin > top && who.y - tall - margin < top + name.displayHeight;
  return hit(hero, BODY.hero) || hit(guide, BODY.guide) || hit(dragon, dragon.texture.key.startsWith('juvenile') ? BODY.juvenile : BODY.dragon);
}

/** 地名最高可以寫到畫面的哪裡：任務牌、座標和小天空的下面。left、right 是這個地名在畫面上占的左右，都從左上角算幾像素。
 * 還差二十幾像素就開始往下讓，碰到時已經讓開；左右走的時候才不會忽然跳下去 */
export function ceiling(left: number, right: number, top: number, boxes: Iterable<{ left: number; right: number; top: number; bottom: number }>): number {
  let y = top;
  for (const b of boxes) {
    const over = (Math.min(right - b.left, b.right - left) + 24) / 28;
    // 只看掛在最上面那一帶的。畫面下面的提示和按鈕不算
    if (over > 0 && b.top < top + 48 && b.bottom > top) y = Math.max(y, top + (b.bottom - top) * smooth(Math.min(1, over)));
  }
  return y;
}

/** 只讓新增的樹冠避開門口、路牌和住民。榕樹八款幹根和備圖最遠一側都在樹高的 62% 內。 */
export function fieldRoom(g: Growth, fixtures: readonly Fixture[], side = .62) {
  let h = FIELD_TREE_HEIGHT;
  for (const f of fixtures) {
    if (g.y < f.y - 12 || g.y > f.y + h + 62) continue;
    // 跟勘地用同一條淨空線，只有碰到地標的樹冠才逐步收回。
    const covers = (height: number) => obscures({...g, w: 2 * side * height, h: height}, f);
    if (!covers(h)) continue;
    let lo = 0, hi = h;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;
      if (covers(mid)) hi = mid; else lo = mid;
    }
    h = lo;
  }
  return h;
}

// 留在原勘地範圍內的樹已經驗過路肩。只有伸出去的樹冠才用最寬一側重查，
// 遇到彎道就退回勘地範圍，不逐個高度重查整條路。
function besideRoad(realm: Realm, g: Growth, h: number, side: number) {
  const safe = Math.min(g.h, g.w / (2*side));
  return h <= safe || roomyWithoutRoad(realm, g.x, g.y, 2*side*h, h) ? h : safe;
}

export function fieldBanyan(g: Growth, fixtures: readonly Fixture[], realm: Realm) {
  const tree = banyanAt(g, fieldRoom(g, fixtures));
  const height = besideRoad(realm, g, tree.h, .62);
  return height === tree.h ? tree : banyanAt(g, height);
}

/** 從實際樹根等比放大，勘地與碰撞仍使用原本的 g。整株榕樹備圖沿用合成圖的高度。 */
export function fieldForm(g: Growth, art: Art, shown: string, fixtures: readonly Fixture[], banyanHeight?: number, realm?: Realm) {
  const kind = species(g.key), img = art[shown] ?? art[g.key]!;
  const base = fitForm(g, img, shown);
  // 這兩款季節圖的長寬比與常態不同，換葉時維持原株高度。
  const bare = (shown === 'form-leaf' || shown === 'fir-snow') && art[kind];
  const original = bare ? fitForm(g, bare, kind) : base;
  // 原款欒樹的夏葉最寬，冷杉則是無雪時最寬。路牌旁四季預留同一側寬。
  const side = shown === 'form-leaf' || shown === 'rain-tree' || shown === 'rain-tree-winter'
    ? .56 : (original.w / 2 + Math.abs(original.x - g.x)) / original.h;
  const target = banyanHeight ?? Math.max(Math.min(original.h, g.w / (2 * side)), Math.min(fieldRoom(g, fixtures, side),
    nativeSpan(original.h * treeScale(kind, original.h, 'field'), img.height)));
  const h = realm && banyanHeight === undefined && target > original.h ? besideRoad(realm, g, target, side) : target;
  const k = h / base.h;
  return {x:g.x + (base.x - g.x) * k, w:base.w * k, h, foot:base.foot};
}

export class Country {
  readonly plan: Survey;
  private readonly art: Art;
  readonly relief: Relief;
  private sight: Sight;
  private glade: Glade;
  private ground: Ground;
  private term=sun.term;
  private laid=laidOn(sun);
  private seasonalTrees = new Set<string>();
  private stale = new Set<string>();
  private readonly thaw = new SeasonGround();
  private readonly leaves = new SeasonFoliage();
  private bare = new Map<string,Set<string>>();
  private sparse = new Map<string,Set<string>>();
  private tiles = new Map<string, Image>();
  private readonly edge = new EdgeWork();
  soilFrame = -1;
  private readonly draft = new TileDraft((key, background) => this.lay(key, background));
  private area?: number;
  private lastView?: { x: number; y: number };
  private resumeTile = () => this.draft.resume();
  private groves = new Map<string, { rainTree:boolean; foliage:Foliage; images:Image[]; release:(()=>void)[] }>();
  private span = 0;
  private wanted = new Set<Fixture>();
  readonly paths: TownPaths;
  private readonly passage: SceneryPassage;
  private fixtures: Fixture[] = [];
  private built = new Map<Fixture, Landmark>();
  private pending = new Set<Fixture>();
  private gone = false;
  private readonly local = new MapTextures();
  private readonly nursery: Nursery;
  private readonly bridges: BridgeViews;
  private readonly banyans = new Banyans(loadImage);
  private readonly changing = new Map<Image,{before:Image; progress:number}>();

  private own(id: string, fixture = false) {
    const textures = this.scene.textures;
    if (!textures.exists(id)) return;
    const texture = textures.get(id), src = texture.getSourceImage();
    this.local.add(id, () => {
      if (textures.exists(id) && textures.get(id) === texture) textures.remove(id);
    }, fixture ? src.width * src.height * 4 : 0);
  }

  constructor(private scene: Phaser.Scene, private realm: Realm, plan: Survey, tales: () => readonly Tale[], marks: readonly Mark[], private still: boolean, private density: number, party: ConstructorParameters<typeof Sight>[1], private shadows: Shadows, private stock: Stock) {
    this.neighbours=new Neighbours(realm);
    this.nursery = new Nursery(scene);
    this.plan = plan;
    const art = this.art = plan.art;
    // 白霧又退了一步、換了大區或換了季節，先畫好的就不算數
    if (stock.plan !== plan || stock.term !== sun.term || !stock.sameGround()) stock.clear(scene.textures);
    this.relief = plan.relief; this.ground = plan.ground; this.span = plan.span;
    this.sight = new Sight(scene, party); this.glade = new Glade(still);
    this.passage = new SceneryPassage(TILE, realm, marks);
    this.paths = new TownPaths(realm, this.passage);
    for (const [gate, dx] of plan.walls) this.paths.add(gate, dx);
    this.tides=new Tides(scene,realm,still);
    // 地面烘焙只用原圖，樹石也等真正出現在視野附近才上傳。
    const untrack = trackKingdom(()=>({
      ...this.local.snapshot(), soilTiles:this.tiles.size, groves:this.groves.size,
      steps:sheetUsage(scene.textures),
      pending:this.pending.size, banyans:this.banyans.snapshot(), growth:this.nursery.snapshot(),
      rawRGBA:Object.values(art).reduce((sum,img)=>sum+img.naturalWidth*img.naturalHeight*4,0)+this.banyans.snapshot().rawRGBA,
    }));
    if (untrack) scene.events.once('shutdown', untrack);
    // 橋面沒有先備好的現在補上
    for (const _ of nursery(scene.textures, art, plan.ground)) { /* 一次做完 */ }
    // 兩張橋圖都沒抓到，用路面代替的橋不留著，下次出城再試
    if (!art.footbridge && !art['stone-bridge']) for (const id of ['arch-span','wood-span']) { this.own(id); this.own(id+'-rail'); }
    for (const id of stock.hung) if (!id.startsWith('soil-')) this.own(id, id !== ROOTS);
    if (stock.has('relief-castle')) cityGate(false);
    this.bridges = new BridgeViews(scene,this.ground.crossings,art);
    this.fixtures = [...plan.fixtures, ...wayside(marks)].map((f) => {
      const { spot } = f; if (!spot) return f;
      return { ...f, label: () => { const t = tales().find((t) => t.region === spot.region && t.fork === spot.fork); return t ? `${t.done ? '✓ ' : ''}${t.title}` : ''; } };
    });
    scene.events.once('shutdown', () => this.destroy());
  }

  private *lay(key: string, background: boolean): Generator<void | typeof nextFrame, void> {
    const [i, j] = key.split('/').map(Number) as [number, number], id = `soil-${key}`, { scene } = this;
    if (this.stale.has(key) || !scene.textures.exists(id)) {
      // 換了季節要重畫的，不能拿先備好的那一塊
      let kept = this.stale.has(key) ? undefined : this.stock.soil.get(key);
      const missing = new Set<string>();
      if (!kept) {
        const soil = yield* landArt.layers(missing, this.ground.layers(i, j, background));
        yield;
        kept = { soil, sheet: this.relief.project(soil, i, j) };
        yield nextFrame;
      }
      if(this.stale.has(key)) this.drop(key);
      if(missing.size)this.bare.set(key,missing);
      const start = trail ? performance.now() : 0;
      this.plan.hang(scene.textures, key, kept);
      this.soilFrame = scene.game.loop.frame;
      trail?.note('soil', start);
    }
    const img = scene.add.image(i * TILE + TILE / 2, j * TILE + TILE / 2, id).setScale(1 / this.ground.density).setDepth(-10);
    this.tiles.set(key, img);
  }
  private animalTime=0;
  private nextRustle=0;
  private readonly neighbours:Neighbours;
  private tides:Tides;
  fieldEvent(x:number,y:number) {
    return fieldAt(this.realm,x,y,this.tides.visible);
  }
  private wildlife = new Map<string,Promise<HTMLImageElement>>();
  private animals = new WeakMap<Image,ReturnType<typeof watchAnimal>>();
  private async inhabit(img:Image,g:Growth,url:string) {
    const {scene,wildlife} = this, id = 'land-' + g.key;
    if (!scene.textures.exists(id)) {
      const job = wildlife.get(id) ?? loadSheet(url);
      wildlife.set(id,job);
      const art = await job.catch(()=>null);
      wildlife.delete(id);
      if (!art || this.gone || !img.active) return false;
      if (!scene.textures.exists(id)) {
        mount(scene.textures,id,art);
        this.own(id,true);
      }
    }
    const release = this.local.use(id);
    img.setTexture(id).setOrigin(.5,g.key==='magpie' ? .67 : .97)
      .setFlipX(g.flip).setDisplaySize(g.w,g.h);
    if (release) img.once('destroy',release);
    const coat=new Scatter();coat.add(img,g,true);coat.finish();
    return true;
  }
  /** 林地排好才確定哪些樹石真的站得住。每次種下來只查一次，樹腳跟著立牌越過磚邊。 */
  private root(key: string, x: number, y: number, groundY: number, w: number, h: number, flip: boolean, foot = .97, base?: number, form?: string, column?: number, measuredRoot?:readonly [number,number,number]) {
    if (!this.scene.textures.exists(ROOTS)) {
      for (const _ of mountForest(this.scene.textures, this.art['ground-litter'])) { /* 直接讀檔時沒有預備畫面 */ }
      this.own(ROOTS);
    }
    const [kind,...original] = rootOf(key);
    const [width, center, bottom] = measuredRoot ?? (form ? formRoot(form) ?? original : original);
    const u = x/S, v = groundY/S;
    const snow = snowOn(sun, u, v, habitatElevation(u,v)) >= .5;
    const at = snow ? 'snow' : habitatAt(this.realm, u, v).id;
    const surface = at === 'snow' ? 'snow' : at === 'shore' || at === 'dune' ? 'sand' :
      at === 'stream' || at === 'ravine' || at === 'marsh' || at === 'mudflat' || at === 'sea' ? 'wet' :
      at === 'alpine' || at === 'frost' || at === 'scrub' ? 'stone' :
      at === 'badland' || at === 'dry' || at === 'silt' ? 'soil' : 'grass';
    const px = x + (center-.5)*w*(flip ? -1 : 1);
    // 有設定的路肩物件已量過落點，保留原有的腳點與底寬。
    const measured = kind === 'prop' && base !== undefined;
    const bed = kind === 'tree' && base===undefined ? bedding(this.realm,key,at,px,groundY,w,h,column) : undefined;
    return forestFoot(this.scene, px, y + (measured ? 0 : (bottom-foot)*h), w*(measured ? base : width), kind, surface, flip,bed);
  }

  private plant = (key: string): void => {
    const { scene } = this;
    const shades:Image[] = [];
    const used = new Set<string>(), release:(()=>void)[]=[];
    const missing = new Set<string>();
    const borrow=(id:string)=>{
      if(!used.has(id)){
        const leave=this.local.use(id);
        if(leave)release.push(leave);
        used.add(id);
      }
      return id;
    };
    const texture = (sprite: string, x: number, y: number, low = false) => {
      const season = sprite === 'rain-tree' && sun.term && sun.term !== 'first' ? sun.term : undefined;
      const crown = winterCrown(sprite, x, y);
      if (crown && !this.art[crown]) {
        missing.add(crown);
        void landArt.tree(crown);
      }
      const winter = crown && this.art[crown];
      const id = (low ? UNDER : 'land-') + (winter ? crown : season && season !== 'winter' ? sprite + '-' + season : sprite);
      // 以一片林地為單位借圖。同種樹只記一次，跨磚共用直到最後一塊退場。
      if (!used.has(id)) {
        if (!scene.textures.exists(id)) {
          const img = winter || this.art[sprite];
          if (!img?.naturalWidth) { missing.add(sprite); return; }
          if (low) mountLow(scene.textures, id, img);
          else if(season && season!=="winter")fixedCanvas(scene.textures,id,seasonalCrown(img,season));
          else mount(scene.textures,id,img);
          this.own(id,true);
        }
        borrow(id);
      }
      return id;
    };
    const layout = this.plan.sow(key, this.fixtures);
    const top = Number(key.split('/')[1]) * TILE;
    const nearby = this.fixtures.filter(f => f.y >= top - FIELD_TREE_HEIGHT - 62 && f.y <= top + TILE + 12);
    const forms = formsFor(layout,sun.term,TILE);
    const foliage:Foliage=new Map();
    const scatter=new Scatter();
    const growth = layout.map((g) => {
      const url = animalArt[g.key], y = g.y - this.relief.lift(g.x,g.y);
      if (url) {
        // 鳥落在站石上。共用既有岸石圖與分區回收，缺圖時鳥仍能站在乾岸。
        const perch=(g.key==='dipper'||g.key==='kingfisher') && texture('rock-a', g.x, g.y);
        if (perch) {
          const rock=scene.add.image(g.x,y,perch).setOrigin(.5,.97).setDisplaySize(29,12).setDepth(g.y-.2);
          shades.push(rock);scatter.add(rock,{key:'rock-a',x:g.x,y:g.y});
        }
        const feet=perch?y-8:y;
        const animal = scene.add.image(g.x,feet,'__WHITE').setDepth(g.y).setVisible(false);
        const shade = footShade(scene,g.w*.75).setPosition(g.x,feet).setDepth(perch?g.y-.1:-5).setAlpha(.8).setVisible(false);
        const local=this.neighbours.add(g,sample(Math.round(g.x),Math.round(g.y),41));
        let ring:Phaser.GameObjects.Ellipse|undefined, started=-Infinity;
        const trace=(x:number,y:number,force:number)=>{
          const frog=g.key==='farmland-frog';
          ring??=scene.add.ellipse(x,y,18,frog?14:7).setDepth(g.y-.1);
          ring.setPosition(x,y-(frog?5:0)).setStrokeStyle(1,frog?0xeff7ab:0xd6fffe,.42+.36*force);
          started=this.animalTime;
          // 同群同時濺水只出一聲。場景時鐘不補播暫停期間的聲音。
          if(started>=this.nextRustle && !document.hidden && sound.outdoors){
            this.nextRustle=started+(frog?1700:4300);
            sound.play(frog?'paddy-call':'shoal-splash',0,.4+.38*force);
          }
        };
        animal.once('destroy',()=>{ this.neighbours.remove(local); ring?.destroy(); shade.destroy(); visibleWildlife.delete(animal); });
        const highlight = () => {
          const size = Math.max(g.w,g.h)+13;
          const ring = scene.add.ellipse(animal.x,animal.y-g.h*.43,size,size).setDepth(g.y+.1).setStrokeStyle(2,0xffea8e,.95);
          const clear=()=>ring.destroy();
          animal.once('destroy',clear);
          const done = () => { animal.off('destroy',clear); clear(); };
          if (this.still) scene.time.delayedCall(1500,done);
          else scene.tweens.add({targets:ring,alpha:0,scale:1.24,duration:1500,ease:'Quad.easeIn',onComplete:done});
        };
        const tick=watchAnimal(animal,shade,g,this.still,()=>this.inhabit(animal,g,url),highlight,local,trace);
        this.animals.set(animal,local?(...args)=>{
          tick(...args);
          if(!ring)return;
          const progress=Math.min(1,(this.animalTime-started)/740);
          ring.setScale(.68+progress*.96).setAlpha((1-progress)*animal.alpha);
        }:tick);
        return animal;
      }
      const choice = forms.get(g);
      const plan=g.key==='banyan' ? fieldBanyan(g,nearby,this.realm) : undefined;
      const free=plan && this.banyans.reserve(plan);
      if(free)release.push(free);
      const banyan=free ? plan : undefined;
      const cached=banyan && scene.textures.exists(banyan.id) ? banyan : undefined;
      // 先用現成的完整榕樹。避免依序換上另一款整株圖、合成圖，折返時直接借回成圖。
      const form = choice && !plan ? alternative(g.key,sun.term,winterCrown(g.key,g.x,g.y),choice.slot) : undefined;
      const variant = form && this.art[form]?.naturalWidth ? this.art[form] : undefined;
      if(form && !variant){
        missing.add(form);
        void landArt.tree(form);
      }
      const low = lowPlant(g.key), id = cached ? borrow(cached.id) : texture(variant && form ? form : g.key, g.x, g.y, low);
      if (!id) return;
      const isTree = !low && !!crowns[species(g.key)];
      const source = id.slice('land-'.length);
      const shown = isTree && !cached ? (this.art[source] ? source : g.key) : undefined;
      const {x,w,h,foot:origin} = cached ?? (shown ? fieldForm(g,this.art,shown,nearby,plan?.h,this.realm) : {x:g.x,w:g.w,h:g.h,foot:.97});
      const tree = scene.add.image(x, y, id).setOrigin(0.5, origin).setDepth(isTree ? crownDepth(g.y) : g.y).setFlipX(g.flip).setDisplaySize(w,h);
      if (!this.still && !plan && (choice || low || /^(fir|camphor|rain-tree|fern-tree|cypress)/.test(g.key))) {
        foliage.set(g.x+'/'+g.y,{image:tree,source:id});
      }
      if (low) {
        lowSize(tree,g.h,this.art[g.key]!);
        scatter.add(tree,g);
        return tree;
      }
      if(!choice && !plan)scatter.add(tree,g);
      const individual=()=>{
        if(!choice||!tree.active)return;
        const root=shown && formRoot(shown);
        const kind=species(g.key);
        this.nursery.register(tree,kind,treeSeed(g.x,g.y),root?root[1]:.5,origin,
          canvas=>dressTree(canvas,this.realm,kind,g.x,g.y,shown||g.key));
      };
      if(banyan){
        shades.push(this.root(g.key,banyan.x,y,g.y,banyan.w,banyan.h,g.flip,banyan.foot,undefined,undefined,choice?.col,banyan.root).setAlpha(.8));
        if(!cached)release.push(this.banyans.approach(banyan,y,draw=>{
          if(!tree.active || this.gone)return;
          if(!scene.textures.exists(banyan.id)){
            const canvas=draw();
            if(!canvas)return individual();
            dressTree(canvas,this.realm,'banyan',g.x,g.y,banyan.parts[0]!.file);
            fixedCanvas(scene.textures,banyan.id,canvas);
            if(!scene.textures.exists(banyan.id))return individual();
            this.own(banyan.id,true);
          }
          if(!this.still && tree.visible){
            const before=scene.add.image(x,y,id).setOrigin(.5,origin).setDisplaySize(w,h).setFlipX(g.flip).setDepth(tree.depth);
            // 榕樹合成期間的淡出舊圖不在地景清單，兩張圖都要跟著同一個鏡頭。
            bindCrown(before, 'field');
            bindCrown(tree, 'field');
            this.changing.set(tree,{before,progress:0});
          }
          tree.setTexture(borrow(banyan.id)).setX(banyan.x).setOrigin(.5,banyan.foot).setDisplaySize(banyan.w,banyan.h);
        },individual));
      } else {
        individual();
        shades.push(this.root(g.key, x, y, g.y, w, h, g.flip,origin,undefined,shown,choice?.col).setAlpha(.8));
      }
      tree.setData('sway', /banyan|camphor|cypress|fern|rain|taiwania|fir/.test(g.key) ? sample(Math.round(g.x), Math.round(g.y), 3) * 6 : null);
      if (isTree) tree.setData('canopy', true);
      if (g.h > 52 && (choice || plan || reliefWeight(this.realm, g.x, g.y) > .1)) this.shadows.track(tree, isTree ? 'tree' : 'verge');
      return tree;
    });
    scatter.finish();
    const prior=this.groves.get(key);
    const retained=prior && this.seasonalTrees.has(key) && !this.still ?
      this.leaves.replace(key,prior.foliage,foliage,scene.cameras.main.worldView,id=>this.local.use(id)) : undefined;
    this.uproot(key,retained);
    this.passage.register(key, layout, growth, this.fixtures);
    if(missing.size) this.sparse.set(key,missing);
    this.groves.set(key, {foliage,rainTree:layout.some(g=>g.key==='rain-tree'||g.key==='rain-tree-winter'),images:growth.filter((g):g is Image=>!!g).concat(shades),release});
  };
  private uproot(key:string,retained?:ReadonlySet<Image>) {
    if(!retained)this.leaves.drop(key);
    const trees=this.groves.get(key);
    if (!trees) return;
    trees.images.forEach(g => {
      this.changing.get(g)?.before.destroy();
      this.changing.delete(g);
      if(!retained?.has(g))g.destroy();
    });
    for (const leave of trees.release) leave();
    this.seasonalTrees.delete(key);
    this.passage.drop(key);
    this.groves.delete(key);
    this.sparse.delete(key);
  }
  private drop(key: string): void {
    const t = this.tiles.get(key); if (!t) return;
    this.stale.delete(key);
    this.bare.delete(key);
    t.destroy(); this.tiles.delete(key);
    if (this.scene.textures.exists(`soil-${key}`)) this.scene.textures.remove(`soil-${key}`);
  }
  /** 鏡頭看得到的先畫；外圈一次只補一塊，走路才不會頓 */
  stream(x: number, y: number, w: number, h: number): void {
    this.bridges.stream(x,y,w,h);
    // 換季只重畫農地、高山和低地沉積帶。先留舊畫面，等分幀完成後再換上新的一張。
    // 每次存檔故事天氣都是一份新的，要比地面真的有沒有變。
    const laid=laidOn(sun), terrainChanged=laid!==this.laid;
    this.laid=laid;
    if(terrainChanged || this.term!==sun.term) {
      this.term=sun.term;
      this.draft.keep([]);
      this.plan.resetPlants();
      // 先保留地標，直到新季的圖真的到齊。用原圖的代號辨識，樹冠合成後的紋理名稱會改變。
      for (const [f,item] of this.built) item.change = item.id !== idOf(f);
      // 舊樹保留到新圖就緒，沿用每幀的林地預算。
      const mountain=(key:string)=>{
        const [i,j]=key.split('/').map(Number) as [number,number];
        for(let y=-2;y<=TILE/S+4;y+=4)for(let x=-2;x<=TILE/S+4;x+=4)
          if(habitatElevation(i*TILE/S+x,j*TILE/S+y)>=lowestSnow)return true;
        return false;
      };
      for(const [key,grove] of this.groves) if(terrainChanged || grove.rainTree || mountain(key)) this.seasonalTrees.add(key);
      for (const key of this.tiles.keys()) {
        const [i,j]=key.split('/').map(Number) as [number,number];
        if (terrainChanged || mountain(key) || seasonalTile(this.realm,i*TILE,j*TILE,TILE) ||
          sedimentTile(i*TILE,j*TILE,TILE)) this.stale.add(key);
      }
      if (!this.still && this.stale.size) {
        const wait = groundKeys(x,y,w,h,0,TILE).filter(k=>this.stale.has(k));
        if (wait.length) this.thaw.begin(this.scene,this.tiles,wait,x,y,w,h,this.ground.density);
      }
    }
    const next = district(x/S,y/S);
    if (next !== this.area || terrainChanged) {
      this.area = next;
      landArt.warm(this.realm,x/S,y/S);
    }
    const box = sweep(x, y, w, h, this.scene.cameras.main.worldView);
    x = (box.left + box.right) / 2; y = (box.top + box.bottom) / 2;
    w = box.right - box.left; h = box.bottom - box.top;
    for (const k of canopy(box, this.span, TILE)) if (!this.groves.has(k)) this.plant(k);
    const roots = new Set(canopy(box, this.span, TILE, 256));
    for (const key of this.groves.keys()) if (!roots.has(key)) this.uproot(key);
    // 原圖遲到時只補實際缺圖的那幾塊。站著不動也會查，跨幀途中抵達也不會漏掉。
    for (const [key,missing] of this.bare) if (landArt.recovered(missing)) this.stale.add(key);
    for (const k of groundKeys(x, y, w, h, 80, TILE)) if (!this.tiles.has(k)) this.draft.finish(k);
    // 每次查視野時，地磚和一整排樹可能同時要補。保留必畫範圍，外圍改分幀準備。
    // 小視窗及高密度地面只保留一磚的折返餘裕，仍涵蓋 330 預繪帶和另外 96 像素的轉彎緩衝。
    const keep = this.ground.density > 1 || Math.min(w,h) <= 620 ? TILE : 800;
    const plan = groundPlan(x, y, w, h, TILE, this.tiles, this.lastView, keep);
    this.lastView = { x, y };
    if (this.stale.size) {
      // 先畫眼前正要換季的，再補外圈。
      const visible = groundKeys(x,y,w,h,0,TILE).filter(k=>this.stale.has(k));
      plan.queue.unshift(...visible);
      for (const k of this.stale) if (plan.keep(k) && !visible.includes(k)) plan.queue.push(k);
    }
    this.edge.plan(
      canopy(box, this.span, TILE, 96).filter(k => !this.groves.has(k) || this.seasonalTrees.has(k) || landArt.recovered(this.sparse.get(k))),
      this.draft.keep(plan.queue, plan.buffer),
    );
    for (const k of this.tiles.keys()) if (!plan.keep(k)) this.drop(k);
    for (const f of this.fixtures) {
      const close = nearby(box, f, this.wanted.has(f));
      if (close) this.wanted.add(f); else this.wanted.delete(f);
      const current=this.built.get(f);
      if (close && (!current || current.change) && !this.pending.has(f)) void this.raise(f);
      else if (!close && this.built.has(f)) { this.built.get(f)!.parts.forEach((p) => p.destroy()); this.built.delete(f); }
    }
  }
  /** 第一次鋪完以後：先備好卻沒用到的地磚收掉。立牌的圖交給 local 看管，沒用到的也算進閒置，超過上限就收 */
  settled(): void {
    const { textures } = this.scene;
    for (const id of this.stock.hung) {
      if (!id.startsWith('soil-')) this.local.use(id)?.();
      else if (!this.tiles.has(id.slice(5)) && textures.exists(id)) textures.remove(id);
    }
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
    const { scene } = this, { id, url, source } = fixturePicture(f);
    this.pending.add(f);
    const loading = !scene.textures.exists(id);
    let warm = false;
    try {
      if (loading) {
        const gate = id === 'relief-castle' ? outside : undefined;
        if (gate) outside = undefined;
        // 先備好的，或是和樹石共用同一張原圖的，馬上就能擺
        if (source && source !== f.key) await landArt.tree(source);
        const kept = this.stock.art.get(id) ?? gate?.image ?? (source ? this.art[source] : undefined);
        warm = !!kept;
        // 在背景解好再搬。以前搬的那一刻才在主執行緒解，城門一張就要停好幾格
        const img = kept ?? ((gate && await gate.pending) || await loadSheet(url, CAST));
        if (this.gone || !this.wanted.has(f) || id !== idOf(f)) return;
        if (!scene.textures.exists(id)) {
          hangPicture(scene.textures, f, img);
          this.own(id, true);
        }
      }
      if (this.gone || !this.wanted.has(f)) return;
      // 路旁見聞與腳影一起隨路肩起伏，前後排序仍和人物一樣使用原地面座標。
      const { way } = f;
      const y = way ? f.y - this.relief.lift(f.x, f.y) : f.y;
      const foot = f.portrait?.foot ?? way?.foot ?? f.sheet?.foot ?? (f.resident ? PERSON_FOOT : .97);
      // 人物立牌的透明區有時佔了三分之二。沿用同一張紋理，比例尺只量實體。
      const img = scene.add.image(f.x, y, id);
      if (f.bounds) {
        const [x,y,w,h,sw,sh]=f.bounds;
        const texture=img.texture, source=texture.source[0]!;
        const sx=source.width/sw, sy=source.height/sh;
        if (!texture.has('visible')) texture.add('visible',0,Math.floor(x*sx),Math.floor(y*sy),Math.floor(w*sx),Math.floor(h*sy));
        img.setFrame('visible');
      }
      img.setOrigin(.5, foot);
      const scale = f.portrait?.tall ? f.portrait.tall/img.height : f.sheet ? f.sheet.scale ?? SHEET_SCALE : f.resident ? figureScale(f.key) : way ? (way.tall ?? BOARD) * PER_METER / img.height : f.width ? f.width / img.width : objectScale(f.key, img.height);
      const parts: Phaser.GameObjects.GameObject[] = [img];
      const release = this.local.use(id);
      if (release) img.once('destroy', release);
      if (f.gate && (f.portrait || f.key.startsWith('st-'))) img.setDisplaySize(f.gate.width, f.gate.height);
      else img.setScale(scale);
      // 路口樟樹和巨木是地標，和地塊內的樹沿用同一個同排順序。
      img.setDepth(this.woody(f) ? crownDepth(f.y) : f.y - sill(f.key, img.displayHeight));
      // 有地基的建築已把接地陰影畫進地面，避免再疊一層放大的腳影。
      const field = f.key==='relief-knights';
      if (field) img.setDisplaySize(boroughs.騎士校場!.width,boroughs.騎士校場!.height).setDepth(-4);
      const grounded = field || f.gate && this.ground.entries.some((e) => e.base?.x === f.x && e.base.y === f.y);
      const view = scene.cameras.main.worldView;
      const late = loading && !warm && !this.still &&
        f.x + img.displayWidth / 2 + 40 >= view.x && f.x - img.displayWidth / 2 - 40 <= view.right &&
        f.y + 64 >= view.y && f.y - img.displayHeight - 64 <= view.bottom;
      const old=this.built.get(f);
      const item: Landmark = { id, img, parts, rise: late ? 0 : 1 };
      if(old){
        // 換季也讓地標逐漸覆雪。保留既有圖片的借用，淡出或走遠後才歸還。
        if (!this.still && old.img.visible && old.img.alpha>0 && f.trunk===undefined) {
          item.previous=old.img;
          parts.push(old.img);
          item.rise=0;
        }
        for(const part of old.parts)if(part!==item.previous)part.destroy();
      }
      img.setAlpha(item.rise);
      const kind=species(f.key);
      if(crowns[kind]){
        const root=formRoot(f.key);
        this.nursery.register(img,kind,landmarkSeed(f.x,f.y),root?.[1]??.5,foot);
      }
      const giant = !!way && (f.key === 'taiwania' || f.key === 'camphor') && img.displayHeight >= 300;
      if (!grounded && way && !f.resident && !giant) {
        item.shade = this.root(f.key, f.x, y, f.y, img.displayWidth, img.displayHeight, false, foot, way.shade).setAlpha(item.rise);
        parts.push(item.shade);
      } else if (!grounded && !giant) {
        const width = f.resident ? 24 : img.displayWidth * (way?.shade ?? .94);
        item.shade = footShade(scene, width).setPosition(f.x, y - (way?.inset ?? 4)).setDepth(-5).setAlpha(item.rise);
        if (way?.flatten) item.shade.displayHeight = width * .22;
        parts.push(item.shade);
      }
      if (f.trunk!==undefined) {
        img.setOrigin(f.trunk,foot);
        const trunk={key:'camphor',x:f.x,y:f.y,w:img.displayWidth,h:img.displayHeight,flip:false};
        const releaseTree=this.passage.standing(trunk,this.fixtures.filter(a=>a!==f));
        if(releaseTree)img.once('destroy',releaseTree);
        this.shadows.track(img,'tree');
      } else if (f.key==='taiwania' || f.key==='camphor' && way?.tall) this.shadows.track(img,'tree');
      else if (!field && reliefWeight(this.realm, f.x, f.y) > .1 && !way?.tall)
        this.shadows.track(img, f.resident ? 'folk' : img.displayHeight > 112 ? 'house' : 'verge');
      this.write(f, item);
      this.built.set(f, item);
      if (f.key === 'relief-castle') void this.terraceFor(f,item).catch(e=>console.warn('外城沿用原景',e));
    } catch (e) { console.warn('地標稍後再畫', f.key, e); } finally { if (this.built.get(f)?.id === id || !this.wanted.has(f) || id !== idOf(f)) this.pending.delete(f); else setTimeout(() => this.pending.delete(f), 5000); }
  }
  /** 站到樹或屋子後面，輪廓也要看得見的，除了隊伍還有誰 */
  watch = (body: Phaser.GameObjects.Image, reach: number): (() => void) => this.sight.watch(body, reach);
  /** 只借用地塊上的立牌。樹冠換過繪圖材質，仍沿用原樹的身分。 */
  scenery: Scenery = visit => {
    for (const grove of this.groves.values()) for (const img of grove.images) {
      if (img.depth > 0 && !this.animals.has(img) && img.data)
        visit(img, img.data.get('canopy') === true);
    }
    for (const [f, {img}] of this.built) if (!f.resident) visit(img, f.trunk !== undefined || !!crowns[species(f.key)]);
  };
  /** 眼前立著的樹和岩石 */
  feet = (): Image[] => { const v = this.scene.cameras.main.worldView; return [...this.groves.values()].flatMap((g) => g.images.filter((i) => i.depth > 0 && i.visible && i.displayWidth > 34 && Math.abs(i.x - v.centerX) < v.width / 2 + 60 && i.y > v.y && i.y < v.bottom + 40)); };
  /** 可能蓋住這個人的樹和岩石：根在他腳邊到前面一棵樹高的那幾塊地裡，再加上另外立的大樹 */
  private *standing({ x, depth }: { x: number; depth: number }): Generator<Image> {
    const reach = Math.max(this.span, FIELD_TREE_HEIGHT);
    for (let j = Math.floor(depth / TILE); j <= Math.floor((depth + FIELD_TREE_HEIGHT) / TILE); j++) for (let i = Math.floor((x - reach) / TILE); i <= Math.floor((x + reach) / TILE); i++)
      for (const g of this.groves.get(`${i}/${j}`)?.images ?? []) if (g.depth > 0 && !this.animals.has(g)) yield g;
    for (const [f, { img }] of this.built) if (this.woody(f)) yield img;
  }
  private woody = (f: Fixture): boolean => !!f.way?.tall && (f.trunk!==undefined||!!this.art[f.key]);
  /** 樹梢隨風輕擺；被擋住的人還會在樹前面描出輪廓 */
  /** halted：在時間停住的地方待了多久。樹從停住的那一刻接著晃。gust：強風，0 到 1，樹晃得大。rough：下雪或大風，鳥躲起來 */
  update(time: number, party: Party, halted = 0, gust = 0, rough = false): void {
    this.edge.step(this.plant, this.draft.start, this.resumeTile);
    this.thaw.step(this.scene.game.loop.delta,this.stale);
    this.leaves.step(this.scene.game.loop.delta,this.thaw.waiting);
    const cam = this.scene.cameras.main, view = cam.worldView;
    if(!this.banyans.step(view))this.nursery.step(view);
    this.tides.update(time,view);
    const px = cam.zoom / this.density, boxes = [...jots.values(), ...panels.values()], ease = Math.min(1, this.scene.game.loop.delta / 160);
    for (const [f, item] of this.built) {
      const { img, name } = item;
      if (item.rise < 1) {
        item.rise = Math.min(1, item.rise + Math.min(75, this.scene.game.loop.delta) / (item.previous ? TURN : 280));
        img.setAlpha(smooth(item.rise));
        if (item.previous) {
          const before=item.previous;
          before.setAlpha(1-img.alpha);
          if(item.rise===1){
            item.parts.splice(item.parts.indexOf(before),1);
            before.destroy();
            delete item.previous;
          }
        }
        item.shade?.setAlpha(item.previous ? 1 : img.alpha);
      }
      item.court?.update(this.sight);
      if (!name?.visible) continue;
      if (f.main || /^r\d-/.test(f.key)) {
        if (f.main) name.setScale(Math.max(1, 0.75 / (cam.zoom / this.density)));
        const pos = caption(view, f.x, name.displayWidth / 2 + 10, img.displayWidth);
        name.x = pos.x; name.setAlpha(pos.alpha * img.alpha);
      } else name.setAlpha(img.alpha);
      // 城牆延伸到畫外時仍可讀出地名，標在門楣上方，不貼著螢幕滑動。
      const home = f.key === 'relief-castle' ? f.y - 164 : nameTop(f, img), tall = name.displayHeight;
      item.aside = covers(party, name, home, item.aside ? 6 : 0);
      const to = !item.aside ? 0 : f.gate ? -96 : f.y - img.displayHeight - tall - home;
      item.shift = item.shift === undefined || this.still ? to : item.shift + (to - item.shift) * ease;
      // 屋頂走到任務牌、座標、小天空後面時，地名停在它們下面，等屋子也走過去了再淡掉
      const at = (name.x - view.x) * px, half = name.displayWidth * px / 2, floor = ceiling(at - half, at + half, brow.height, boxes);
      // 剛進地圖的頭幾格，鏡頭還沒移到孩子身上，鎮還在畫面外，量到的不算；進了畫面直接到位，之後才慢慢移
      item.floor = Math.abs(f.x - view.centerX) > (view.width + img.displayWidth) / 2 ? undefined : item.floor === undefined ? floor : item.floor + (floor - item.floor) * ease;
      const y = home + item.shift, push = view.y + ((item.floor ?? floor) + 3) / px - y;
      name.y = y + Math.max(0, push);
      if (push > 0) name.setAlpha(name.alpha * (1 - smooth(Math.max(0, Math.min(1, (push - Math.max(16, f.y - 58 - tall - home)) / 44)))));
      const low = (name.y - view.y) * px, up = aloft({ left: at - half, right: at + half, top: low, bottom: low + tall * px }, buttons.values());
      item.lift = item.lift === undefined || this.still ? up : item.lift + (up - item.lift) * ease;
      if (item.lift > .5) name.setAlpha(name.alpha * fading(item.lift)).y -= item.lift / px;
    }
    // 與遠景共用同一條霧帶。樹根進入天際時，樹石、鳥獸、腳影和投影一同退到山後。
    const veil=outlook(view.centerX/S,view.centerY/S).weight;
    const sky=Math.min(.365*view.height,310);
    const dt = Math.min(100,this.scene.game.loop.delta);
    if(!hold.on && !this.still && !document.hidden){
      this.animalTime+=dt;
      this.neighbours.step(this.animalTime,view,party,rough);
    }
    this.glade.step(Math.min(50, dt), this.sight.bodies, (body) => this.standing(body));
    for (const trees of this.groves.values()) for (const g of trees.images) {
      if(g.depth===-6)continue;
      const distance=sky>0?(g.y-view.y)/sky:1;
      const alpha=veil && distance<1 ? 1-veil*smooth((1-distance)/.31) : 1;
      if(g.depth===-5){g.alpha=.8*alpha;continue;}
      if (g.depth < 0) continue;
      const animal = this.animals.get(g);
      if (animal) {
        animal(time,dt,alpha,view,party,this.animalTime,rough);
        this.sight.check(g);
        continue;
      }
      let clear=alpha*this.glade.of(g)*this.leaves.of(g);
      const change=this.changing.size && this.changing.get(g);
      if(change){
        change.progress=Math.min(1,change.progress+dt/240);
        change.before.setAlpha(clear*(1-change.progress)).setRotation(g.rotation).setVisible(g.visible);
        clear*=change.progress;
        if(change.progress===1){change.before.destroy();this.changing.delete(g);}
      }
      if(g.alpha!==clear)g.setAlpha(clear);
      this.sight.check(g);
      if (this.still || !g.visible) continue;
      const sway = g.getData('sway');
      if (typeof sway === 'number') g.setRotation(Math.sin((time - halted) / 1300 + sway) * 0.011 * (1 + 1.6 * gust));
    }
    for (const [f, { img, rise }] of this.built) {
      if (img.depth < 0) continue;
      if (rise === 1 && this.woody(f)) img.setAlpha(this.glade.of(img));
      this.sight.check(img);
    }
    this.sight.paint();
  }
  destroy(): void { this.gone = true; this.edge.plan([], []); this.draft.keep([]); this.thaw.clear(); this.leaves.drop(); this.bridges.clear(); this.nursery.clear(); this.banyans.clear(); this.changing.clear(); this.groves.clear(); this.passage.clear(); this.wanted.clear(); for (const k of [...this.tiles.keys()]) this.drop(k); this.built.clear(); this.local.clear(); }
}
