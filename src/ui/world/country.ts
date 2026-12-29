import { lowestSnow } from './vegetation.ts';
import { seasonalCrown } from './rain-tree.ts';
import { sedimentTile } from './substrate.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { traces } from './old-shores.ts';
import { giants, guideStones, fieldAt } from './exploration.ts';
import cairn from '../../../assets/map/prop-cairn.webp';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { seasonalTile } from './hinterland.ts';
import { hold, visibleWildlife } from './link.ts';
import { Tides } from './tides.ts';
import { trackKingdom } from '../../../assets/runtime/monitor.ts';
import { outlook } from './ridgeline.ts';
import { decks } from '../../../assets/map/crossings070/deck.ts';
import { inkedCanvas, lettered, mapFont } from './lettering.ts';
import { TownPaths } from '../../../assets/map/footpaths/paths.ts';
import { prepareTerrace, takeTerrace, terrace } from '../../../assets/map/watch050/terrace.ts';
import { sheet as watchSheet } from '../../../assets/map/watch050/layout.ts';
import { atGate } from '../../../assets/map/living049/gate.ts';
import { TileDraft, groundKeys, groundPlan, nextFrame } from '../../../assets/map/kingdom048/draft.ts';
import { EdgeWork, fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { MapTextures } from '../../../assets/map/kingdom048/residency.ts';
import { PlantLayout } from '../../../assets/maps/turns/planting.ts';
import { lowPlant, obscures, storySite } from '../../../assets/maps/turns/roadside.ts';
import { canopy, caption, nearby, smooth, sweep } from '../../../assets/maps/turns/window.ts';
import { LOOK } from './land-art.ts';
import { Relief, reliefWeight } from '../../../assets/map/route-depth/relief.ts';
import type { Shadows } from '../../../assets/map/route-depth/shadows.ts';
/** 鏡頭附近的王國：地面一塊塊畫好再掛上，樹石、房屋與故事地標依前後排序，走遠就收掉 */
import { Sight, sill } from '../../../assets/maps/station-fit/sight.ts';
import { boroughs } from '../../../assets/maps/boroughs/index.ts';
import type Phaser from 'phaser';
import { objectScale, stops as TOWNS } from '../../../assets/maps/expedition/scale.ts';
import { textures as RELIEF } from '../../../assets/maps/depth/textures.ts';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import { figureScale, PER_METER, PERSON_FOOT, SHEET_SCALE } from '../../../assets/map/scale.ts';
import { arrange, framing, widthOf, type Gate } from '../../../assets/maps/station-fit/frame.ts';
import { sizes } from '../../../assets/maps/station-fit/sizes.ts';
import { setback } from '../../../assets/maps/station-fit/verge.ts';
import type { Party } from './walker.ts';
import { BOARD, boardOf } from '../../../assets/maps/wayside/board.ts';
import { waysideGround } from '../../../assets/maps/wayside/ground.ts';
import scaleTable from '../../../assets/maps/stations/prop-widths.ts';
import { NPC, STATION } from '../art-list.ts';
import { landmarkOf, roadFile } from '../road/art.ts';
import { loadImage } from './figures.ts';
import { Ground, TILE, type Art, type Growth } from './land.ts';
import { animalArt, watchAnimal } from './fauna.ts';
import { district, LandImages } from './district.ts';
import { type Sheet, SHEETS } from './props.ts';
import { footShade } from './walker.ts';

type Image = Phaser.GameObjects.Image;
// 無雪苔石上疊一截指路枝。兩種枝形各烘一張小圖，五處石堆共用。
function branchStone(pic:HTMLImageElement, needles:boolean) {
  const canvas=document.createElement('canvas');
  canvas.width=80; canvas.height=96;
  const g=canvas.getContext('2d')!;
  g.drawImage(pic,10,13,60,82);
  g.translate(24,25); g.rotate(-.35);
  g.strokeStyle='#563c25'; g.lineWidth=3;
  g.beginPath(); g.moveTo(0,0); g.lineTo(42,0); g.stroke();
  for(let i=0;i<(needles ? 11 : 5);i++) {
    const side=i%2?1:-1;
    g.save(); g.translate(5+i*(needles?3.1:7),0); g.rotate(side*(i<4?.92:.61));
    g.beginPath(); g.ellipse(8,0,needles?10:9,needles?2.3:5,0,0,2*Math.PI);
    g.fillStyle=side>0?'#538238':'#8ab849'; g.fill();
    g.strokeStyle='#28411e'; g.lineWidth=1.5; g.stroke();
    if(!needles) {g.beginPath();g.moveTo(0,0);g.lineTo(14,0);g.strokeStyle='#c7d566';g.stroke();}
    g.restore();
  }
  return canvas;
}
const S = SCALE, widths: Readonly<Record<string, number>> = scaleTable;
/** 路邊故事的牌子 */
export interface Tale { region: number; fork: number; title: string; done: boolean }
/** 大道旁走近就能讀的東西。痕跡用 sprite（立牌）；觀察牌用 view，圖擺在路外，at 仍是路上讀得到的位置 */
export interface Mark { id: string; roadside?: readonly [number, number] | undefined; reach?: number | undefined; at: readonly [number, number]; sprite?: string; view?: { url: string; at: readonly [number, number]; tall: number | null } }
interface Fixture { /** 地圖物件的立牌（world/props.ts） */ sheet?: Sheet; key: string; url: string; x: number; y: number; /** 指定寬度；沒有時照門的高度換算 */ width?: number; label?: () => string; main?: boolean; resident?: boolean; gate?: Gate; /** 觀察牌與路旁見聞的落腳點，tall 為 null 時裱在木牌上 */ way?: ReturnType<typeof waysideGround> }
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

export const landArt = new LandImages(k=>loadImage(roadFile(k)));

/** 沒有街景可用的地方，直接用全圖上的那座建築 */
const LANDMARKS: Readonly<Record<string, readonly [key: string, width: number]>> = { 石磨鎮: ['millstone', 362], 長明城: ['castle', 620], 學徒庭: ['practice', 380], 玻璃匠村: ['glass-lake', 372], 騎士校場: ['knights', 380], 燭匠街: ['lantern-street', 352], 晚鐘號: ['evening-bell', 348], 回頭礁: ['turnback-reef', 390], 東橋遺址: ['east-bridge', 372], 雷痕崖: ['thunder-cliff', 430] };

/** 白霧裡的三座：主景還沒畫好，先借現成的 */
const FAR_TOWNS: Readonly<Record<string, readonly [string, string, string, string]>> = { 北倉鎮: ['stores', 'grain', 'prop-cart', 'prop-crate'], 梨坡關: ['bld-stable', 'prop-stone-wall', 'prop-crate', 'prop-dead-tree'], 晚梨村: ['stores', 'grain', 'prop-cart', 'camphor'], 灰渡: ['quayinn', 'rope', 'prop-anchor', 'rain-tree'] };

/** 小站的主景還沒畫好時，先借現成的建築 */
const STAND_IN: Readonly<Record<string, string>> = {
  'thousand-steps': 'mill', switchback: 'logs', 'smoking-vale': 'stores', 'swaying-bridge': 'bld-old-beacon', 'seashell-pass': 'binder', 'cloud-sea-hut': 'ivyinn',
  'flower-carts': 'prop-dorn-cart', 'jelly-well': 'prop-well', 'green-bamboo': 'binder', 'oldest-tree': 'camphor', 'covered-walk': 'quayinn',
  'persimmon-racks': 'grain', 'walled-garden': 'bld-stable', 'gold-lily-slope': 'stores', 'marble-gorge': 'crag', 'lights-out-hill': 'dome',
  'banyan-market': 'camphor', 'hundred-ponds': 'bld-stable', 'melon-sandbar': 'prop-haystack', 'ox-sugar-mill': 'grain', 'moon-gullies': 'bld-old-beacon',
  'long-net-beach': 'fisher', 'oyster-racks': 'fisher', 'hanging-pencils': 'stores', 'dark-beach': 'fisher', 'spoonbill-marsh': 'bld-old-beacon', 'turtle-back-isle': 'crag', 'seven-storey-light': 'beacon',
  'free-tea': 'ivyinn', 'lantern-market': 'quayinn',
};

/** 樹冠、路邊物件及路肩之間保留空隙。 */
function roomyWithoutRoad(realm: Realm, x: number, y: number, w: number, h: number) {
  for (const dx of [0, -.5, .5]) for (const dy of [0, -.5, -1]) {
    if (realm.verge((x + dx * w) / S, (y + dy * h) / S, 2) < .21) return false;
  }
  return true;
}

/** 名字的上緣：地標寫在屋頂上方，路口故事寫在圖的下緣 */
const nameTop = (f: Fixture, img: Phaser.GameObjects.Image): number => f.y + (f.gate || f.key==='relief-knights' ? -img.displayHeight - 32 : 4);
/** 立牌的圖框大多透明，照看得見的身形算：[半寬, 身高]。margin 讓名字不會在邊緣來回跳 */
const BODY = { hero: [12, 46], guide: [15, 53], dragon: [26, 49], juvenile: [58, 104] } as const;
function covers({ hero, guide, dragon }: Party, name: Phaser.GameObjects.Text, top: number, margin: number): boolean {
  const hit = (who: Phaser.GameObjects.Image, [half, tall]: readonly [number, number]) => who.visible && who.alpha > 0.1 && Math.abs(name.x - who.x) < name.displayWidth / 2 + half + margin
    && who.y + 3 + margin > top && who.y - tall - margin < top + name.displayHeight;
  return hit(hero, BODY.hero) || hit(guide, BODY.guide) || hit(dragon, dragon.texture.key.startsWith('juvenile') ? BODY.juvenile : BODY.dragon);
}

export class Country {
  readonly relief: Relief;
  private sight: Sight;
  private ground: Ground;
  private term=sun.term;
  private seasonalTrees = new Set<string>();
  private stale = new Set<string>();
  private bare = new Map<string,Set<string>>();
  private sparse = new Map<string,Set<string>>();
  private tiles = new Map<string, Image>();
  private readonly edge = new EdgeWork();
  private readonly draft = new TileDraft((key, background) => this.lay(key, background));
  private readonly layout = new PlantLayout();
  private area?: number;
  private lastView?: { x: number; y: number };
  private resumeTile = () => this.draft.resume();
  private groves = new Map<string, { rainTree:boolean; images:Image[]; release:(()=>void)[] }>();
  private span = 0;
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

  constructor(private scene: Phaser.Scene, private realm: Realm, private art: Art, tales: () => readonly Tale[], marks: readonly Mark[], private still: boolean, private density: number, party: ConstructorParameters<typeof Sight>[1], private shadows: Shadows, first?: Ground) {
    this.relief = new Relief(realm, TILE, reliefWeight);
    this.sight = new Sight(scene, party);
    this.paths = new TownPaths(realm);
    this.tides=new Tides(scene,realm,still);
    this.ground = first ?? new Ground(realm, art);
    // 地面烘焙只用原圖，樹石也等真正出現在視野附近才上傳。
    const untrack = trackKingdom(()=>({
      ...this.local.snapshot(), soilTiles:this.tiles.size, groves:this.groves.size,
      pending:this.pending.size, rawRGBA:Object.values(art).reduce((sum,img)=>sum+img.naturalWidth*img.naturalHeight*4,0),
    }));
    if (untrack) scene.events.once('shutdown', untrack);
    for (const key of new Set([...LOOK.flatMap(l => l.trees), 'fir-snow','crag','snow-rock','cypress','basalt'])) {
      const tree = art[key];
      if (tree?.height) this.span = Math.max(this.span, 122 * tree.width / tree.height + 8);
    }
    // 遠側與橋板壓在腳下，近側欄杆在隊伍前。長短沿河岸量，寬度保持固定。
    for (const {x,y,angle,span,gate} of this.ground.crossings) {
      const turn = Math.atan2(Math.sin(angle),Math.cos(angle));
      const a = Math.abs(turn)>Math.PI/2 ? turn-Math.sign(turn)*Math.PI : turn;
      const stone = gate.material==='stone', key = stone?'arch-span':'wood-span';
      const picture = art[stone?'stone-bridge':'footbridge'] ?? art[stone?'footbridge':'stone-bridge'] ?? art['ground-cobble'] ?? art['ground-dirt']!;
      if (!scene.textures.exists(key)) {
        const deck = decks(picture,stone);
        fixedCanvas(scene.textures,key,deck.base);
        fixedCanvas(scene.textures,key+'-rail',deck.rail);
        this.own(key); this.own(key+'-rail');
      }
      const scale = (span+12)/(stone?430:410);
      scene.add.image(x,y,key).setRotation(a).setScale(scale,.5).setDepth(-7);
      if (Math.abs(a)<1.12) scene.add.image(x,y,key+'-rail').setRotation(a).setScale(scale,.5).setDepth(y+span/2+50);
    }
    this.settle();
    for (const s of realm.spots) {
      const key = landmarkOf(s.region, s.fork), tale = () => tales().find((t) => t.region === s.region && t.fork === s.fork);
      const site = storySite(realm,s);
      if (site.dock) this.ground.docks.push(site);
      this.fixtures.push({ key, url: roadFile(key), x: site.x, y: site.y, ...(/^r\d-/.test(key) ? { width: site.width } : {}), label: () => { const t = tale(); return t ? `${t.done ? '✓ ' : ''}${t.title}` : ''; } });
    }
    this.pitch();
    // 與附近樹木共用一張原圖。王國圖上以樹冠高度表達相對量級，樹根跟地面起伏。
    for(const {root:[x,y],size,key,aspect} of giants) if(!realm.fade(x,y)) {
      this.fixtures.push({key, url:roadFile(key), x:x*S, y:y*S, width:size*aspect,
        way:{tall:size/PER_METER,foot:.97,inset:3,shade:.65,flatten:true}});
      for(const [dx,dy,h] of [[-81,7,34],[-61,11,19],[56,7,20],[86,2,38],[40,16,13]] as const)
        this.fixtures.push({key:'fern',url:roadFile('fern'),x:x*S+dx,y:y*S+dy,width:h,
          way:{tall:h/PER_METER,foot:.97,inset:1,shade:.73,flatten:true}});
    }
    for(const {id,at:[x,y],width,aspect,url} of traces)if(!realm.fade(x,y))
      this.fixtures.push({key:id,url,x:x*S,y:y*S,width,
        way:{tall:width/aspect/PER_METER,foot:.96,inset:1,shade:.78,flatten:true}});
    for (const {at:[x,y],key} of guideStones(realm)) this.fixtures.push({key:'forest-cairn-'+key,url:cairn,x:x*S,y:y*S,
      width:35, way:{tall:.95,foot:.96,inset:2,shade:.85,flatten:true}});
    for (const m of marks) if (m.view) this.fixtures.push({ key: `way-${m.id}`, url: m.view.url, x: m.view.at[0] * S, y: m.view.at[1] * S, way: waysideGround(m.id, m.view.tall) });
    for (const m of marks) { const sheet = m.sprite && SHEETS[m.sprite]; if (sheet) this.fixtures.push({ key: `mark-${m.sprite}`, url: sheet.url, x: m.at[0] * S, y: m.at[1] * S, sheet }); }
    scene.events.once('shutdown', () => this.destroy());
  }

  /** 替每座城鎮找地方蓋房子：避開路面，留出門前的廣場 */
  private settle(): void {
    const { realm } = this, street = new Map([...realm.k.regions.flatMap((r, i) => r.stops.map((s, j) => [s.name, TOWNS[i]![j]!] as const)), ...Object.entries(FAR_TOWNS)]);
    for (const s of realm.stops) {
      const [x, y] = [s.at[0] * S, s.at[1] * S], taken: [number, number, number][] = [], block = boroughs[s.name], big = LANDMARKS[s.name], town = street.get(s.name), sea = !realm.isLand(s.at[0], s.at[1]);
      const roomy = (px: number, py: number, half: number) => Math.min(...[-half, 0, half].map((d) => realm.verge((px + d) / S, py / S, 5))) - (taken.some(([a, b, h]) => Math.abs(a - px) < h + half && Math.abs(b - py) < 52) ? 9 : 0);
      const spot = (list: readonly (readonly [number, number])[], half: number): [number, number] => { const best = list.map(([dx, dy], i) => ({ dx, dy, v: Math.min(1.1, roomy(x + dx, y + dy, half)) - i * 0.05 })).sort((a, b) => b.v - a.v)[0]!; taken.push([x + best.dx, y + best.dy, half]); return [x + best.dx, y + best.dy]; };
      const key = block?.key ?? (big ? `relief-${big[0]}` : town![0]);
      // 校場整圈是可行走的地景。以草場中心對準道路終點，不套用民房退縮、引道、投影或遮擋。
      if (block?.id === 'knights') {
        this.fixtures.push({key, url: RELIEF[block.id]!, x: x-block.dx,
          y: y-block.dy, width:block.width, label:()=>s.name, main:true});
        continue;
      }
      const [w, h] = sizes[key] ?? [250, 250], width = block?.width ?? big?.[1] ?? w * objectScale(key, h);
      const height = h * width / w;
      const [mx, my] = big?.[0] === 'castle' ? [x, y - 96] : setback(realm, x, y, width, height, sea);
      const gate = { at: { x, y }, x: mx, y: my, width, height };
      if (!sea) {
        const dx = block?.dx ?? (key === 'relief-millstone' ? -6 : 0);
        this.paths.add(gate, dx);
        this.ground.entries.push({ x, y, base: { x: mx, y: my, width }, doorX: mx + dx, doorY: my + (block?.dy ?? -4) });
      }
      taken.push([mx, my, width / 2]);
      this.fixtures.push({ key, url: block ? RELIEF[block.id]! : big ? RELIEF[big[0]]! : roadFile(key), x: mx, y: my, width, label: () => s.name, main: true, gate });
      // 新聚落圖已包含工坊、木料與樹叢，避免把同一棵樹或攤車再畫到入口。
      if (block || sea || !town) continue;
      // 屋後已按地貌配置防風林，不再疊上舊的第三件樹石。
      for (const [i, key] of town.slice(1,3).entries()) {
        const side = i ? 1 : -1;
        const choices = [[178,-34],[190,66],[-150,78],[250,-70],[0,110],[232,88],[-232,88],[-244,-62]];
        const seats = choices.map(([a,b]) => [a!*side,b!] as const).filter(([a,b]) =>
          (Math.abs(x+a-mx) > width/2 + 48 || y+b > my+80) &&
          roomy(x+a,y+b,42) > 0 && realm.dryLand((x+a)/S,(y+b)/S,.3) && roomyWithoutRoad(realm,x+a,y+b,84,78));
        if (!seats.length) continue;
        const [px,py] = spot(seats,42);
        this.fixtures.push({ key, url: roadFile(key), x: px, y: py });
      }
    }
  }

  /** 小站：主景蓋在路旁比較空的一側；海上的蓋在自己的小島上 */
  private pitch(): void {
    for (const s of this.realm.stations) {
      const key = STATION[s.id] ? `st-${s.id}` : STAND_IN[s.id] ?? 'stores', url = STATION[s.id] ?? roadFile(key), [x, y] = [s.at[0] * S, s.at[1] * S];
      const [w, h] = sizes[key] ?? [256, 190], width = widthOf(s.id), height = h * width / w;
      const [px, py] = s.isle ? [s.isle[0] * S, s.isle[1] * S + 60] : setback(this.realm, x, y, width, height, false);
      const gate = { at: { x, y }, x: px, y: py, width, height };
      // 市集、屋舍有實牆。觀景點、農田與離島仍照原本的地形走。
      if (!s.isle && ['cloud-sea-hut','covered-walk','walled-garden','banyan-market','ox-sugar-mill','free-tea','lantern-market'].includes(s.id)) this.paths.add(gate);
      this.fixtures.push({ key, url, x: px, y: py, ...(STATION[s.id] ? { width } : {}), label: () => s.name, main: true, gate });
      const items = [s.id + '-a', s.id + '-b'], spans = items.map(id => (widths[id] ?? 1) * PER_METER);
      const seats = arrange(gate.at, gate, width, [26, ...spans], (a, b) =>
        this.realm.dryLand(a / S, b / S, .14) && this.realm.verge(a / S, b / S, 2) > .13);
      const person = NPC['st-' + s.id];
      if (person && s.id !== 'free-tea') this.fixtures.push({ key: 'npc-st-' + s.id, url: person, ...seats[0]!, resident: true });
      items.forEach((id, i) => {
        const art = STATION[id];
        if (art) this.fixtures.push({ key: 'obj-' + id, url: art, ...seats[i + 1]!, width: spans[i]! });
      });
    }
  }

  camera(x: number, y: number, w: number, h: number) {
    let gate: Gate | undefined, dist = 440, source = Infinity;
    for (const f of this.fixtures) if (f.gate) {
      const d = Math.hypot(f.gate.at.x - x, f.gate.at.y - y);
      if (d < dist) { gate = f.gate; dist = d; source = sizes[f.key]?.[0] ?? Infinity; }
    }
    if (gate && gate.at.x === this.realm.k.center.at[0]*S && gate.at.y === this.realm.k.center.at[1]*S)
      return atGate(x - gate.at.x, y - gate.at.y, w, h);
    // 借用地標取景，只改鏡頭，不設門或阻擋隊伍。到樹下時上移到看得見樹冠。
    if (!gate) for (const {root:[a,b],size,aspect} of giants) {
      const u=a*S, v=b*S;
      if (Math.abs(x-u)<440 && Math.hypot(x-u,y-v)<440) {
        const foot=v-this.relief.lift(u,v);
        return framing(x,y,w,h,{at:{x:u,y:v},x:u,y:foot,width:size*aspect,height:size});
      }
    }
    const frame = framing(x, y, w, h, gate);
    // 近看時避免低解析度入口放大過頭。離開外圈平順恢復，不改建物尺寸。
    if (gate && frame.zoom * gate.width > source) {
      const mix = smooth(Math.min(1, (440-dist)/115));
      frame.zoom += (source/gate.width - frame.zoom) * mix;
    }
    return frame;
  }
  private *lay(key: string, background: boolean): Generator<void | typeof nextFrame, void> {
    const [i, j] = key.split('/').map(Number) as [number, number], id = `soil-${key}`, { scene } = this;
    if (this.stale.has(key) || !scene.textures.exists(id)) {
      const missing = new Set<string>();
      const soil = yield* landArt.layers(missing,this.ground.layers(i, j, background));
      yield;
      const projected = this.relief.project(soil, i, j);
      yield nextFrame;
      if(this.stale.has(key)) this.drop(key);
      if(missing.size) this.bare.set(key,missing);
      inkedCanvas(scene.textures, id, projected, () => this.relief.project(this.ground.tile(i, j), i, j), soil);
    }
    const img = scene.add.image(i * TILE + TILE / 2, j * TILE + TILE / 2, id).setDepth(-10);
    this.tiles.set(key, img);
  }
  private animalTime=0;
  private tides:Tides;
  fieldEvent(x:number,y:number) {
    return fieldAt(this.realm,x,y,this.tides.visible);
  }
  private wildlife = new Map<string,Promise<HTMLImageElement>>();
  private animals = new WeakMap<Image,ReturnType<typeof watchAnimal>>();
  private async inhabit(img:Image,g:Growth,url:string) {
    const {scene,wildlife} = this, id = 'land-' + g.key;
    if (!scene.textures.exists(id)) {
      const job = wildlife.get(id) ?? loadImage(url);
      wildlife.set(id,job);
      const art = await job.catch(()=>null);
      wildlife.delete(id);
      if (!art || this.gone || !img.active) return false;
      if (!scene.textures.exists(id)) {
        scene.textures.addImage(id,art);
        this.own(id,true);
      }
    }
    const release = this.local.use(id);
    img.setTexture(id).setOrigin(.5,g.key==='magpie' ? .67 : .97)
      .setFlipX(g.flip).setDisplaySize(g.w,g.h);
    if (release) img.once('destroy',release);
    return true;
  }
  private plant = (key: string): void => {
    const [i, j] = key.split('/').map(Number) as [number, number], { scene } = this;
    const shades:Image[] = [];
    const used = new Set<string>(), release:(()=>void)[]=[];
    const missing = new Set<string>();
    const texture = (sprite:string) => {
      const season=sprite==="rain-tree" && sun.term && sun.term!=="first" ? sun.term : undefined;
      if(season==='winter' && !this.art['rain-tree-winter']) {
        missing.add('rain-tree-winter');
        landArt.winterTree();
      }
      const winter=season==='winter' && this.art['rain-tree-winter'];
      const id = `land-${sprite}`+(season && (season!=="winter" || winter)?"-"+season:"");
      // 以一片林地為單位借圖。同種樹只記一次，跨磚共用直到最後一塊退場。
      if (!used.has(id)) {
        if (!scene.textures.exists(id)) {
          const img = winter || this.art[sprite];
          if (!img?.naturalWidth) { missing.add(sprite); return; }
          if(season && season!=="winter")fixedCanvas(scene.textures,id,seasonalCrown(img,season));
          else scene.textures.addImage(id,img);
          this.own(id,true);
        }
        const leave = this.local.use(id);
        if (leave) release.push(leave);
        used.add(id);
      }
      return id;
    };
    const growth = this.layout.get(key, () => landArt.capture(missing, () => {
      const nearby = this.fixtures.filter(f => Math.abs(f.x-(i+.5)*TILE) < TILE/2 + 540 && Math.abs(f.y-(j+.5)*TILE) < TILE/2 + 330);
      return this.ground.scatter(i, j).filter(g => {
        if (nearby.some(f => obscures(g,f))) return false;
        // 避免遠方的樹根貼在塔尖。城牆左右已經有原畫的樟樹。
        if (Math.abs(g.x - this.realm.k.center.at[0]*S) < 226 && Math.abs(g.y - this.realm.k.center.at[1]*S + 458) < 165) return false;
        // 路肩小草在配置時即已檢查整株淨空。
        return lowPlant(g.key) || roomyWithoutRoad(this.realm, g.x, g.y, g.w * .86, g.h * .92);
      });
    }),missing).map((g) => {
      const url = animalArt[g.key], y = g.y - this.relief.lift(g.x,g.y);
      if (url) {
        // 鳥落在站石上。共用既有岸石圖與分區回收，缺圖時鳥仍能站在乾岸。
        const perch=(g.key==='dipper'||g.key==='kingfisher') && texture('rock-a');
        if (perch) shades.push(scene.add.image(g.x,y,perch).setOrigin(.5,.97).setDisplaySize(29,12).setDepth(g.y-.2));
        const feet=perch?y-8:y;
        const animal = scene.add.image(g.x,feet,'__WHITE').setDepth(g.y).setVisible(false);
        const shade = footShade(scene,g.w*.75).setPosition(g.x,feet).setDepth(perch?g.y-.1:-5).setAlpha(.8).setVisible(false);
        animal.once('destroy',()=>{ shade.destroy(); visibleWildlife.delete(animal); });
        const highlight = () => {
          const size = Math.max(g.w,g.h)+13;
          const ring = scene.add.ellipse(animal.x,animal.y-g.h*.43,size,size).setDepth(g.y+.1).setStrokeStyle(2,0xffea8e,.95);
          const clear=()=>ring.destroy();
          animal.once('destroy',clear);
          const done = () => { animal.off('destroy',clear); clear(); };
          if (this.still) scene.time.delayedCall(1500,done);
          else scene.tweens.add({targets:ring,alpha:0,scale:1.24,duration:1500,ease:'Quad.easeIn',onComplete:done});
        };
        this.animals.set(animal,watchAnimal(animal,shade,g,this.still,()=>this.inhabit(animal,g,url),highlight));
        return animal;
      }
      const id = texture(g.key);
      if (!id) return;
      const tree = scene.add.image(g.x, y, id).setOrigin(0.5, 0.97).setDepth(g.y).setFlipX(g.flip).setDisplaySize(g.w, g.h);
      if (lowPlant(g.key)) return tree.setDepth(-6);
      shades.push(footShade(scene,g.w*.8).setPosition(g.x,y-2).setDepth(-5).setAlpha(.8));
      tree.setData('sway', /banyan|camphor|cypress|fern|rain|taiwania|fir/.test(g.key) ? sample(Math.round(g.x), Math.round(g.y), 3) * 6 : null);
      if (g.h > 52 && reliefWeight(this.realm, g.x, g.y) > .1) this.shadows.track(tree, 'tree');
      return tree;
    });
    this.uproot(key);
    if(missing.size) this.sparse.set(key,missing);
    this.groves.set(key, {rainTree:[...used].some(id=>id.startsWith("land-rain-tree")),images:growth.filter((g):g is Image=>!!g).concat(shades),release});
  };
  private uproot(key:string) {
    const trees=this.groves.get(key);
    if (!trees) return;
    trees.images.forEach(g => g.destroy());
    for (const leave of trees.release) leave();
    this.seasonalTrees.delete(key);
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
    // 換季只重畫農地、高山和低地沉積帶。先留舊畫面，等分幀完成後再換上新的一張。
    if(this.term!==sun.term) {
      this.term=sun.term;
      this.draft.keep([]);
      this.ground.finishEntry();
      this.layout.clear();
      // 舊樹保留到新圖就緒，沿用每幀的林地預算。
      const mountain=(key:string)=>{
        const [i,j]=key.split('/').map(Number) as [number,number];
        for(let y=-2;y<=TILE/S+4;y+=4)for(let x=-2;x<=TILE/S+4;x+=4)
          if(habitatElevation(i*TILE/S+x,j*TILE/S+y)>=lowestSnow)return true;
        return false;
      };
      for(const [key,grove] of this.groves) if(grove.rainTree || mountain(key)) this.seasonalTrees.add(key);
      for (const key of this.tiles.keys()) {
        const [i,j]=key.split('/').map(Number) as [number,number];
        if (mountain(key) || seasonalTile(this.realm,i*TILE,j*TILE,TILE) ||
          sedimentTile(i*TILE,j*TILE,TILE)) this.stale.add(key);
      }
    }
    const next = district(x/S,y/S);
    if (next !== this.area) {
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
    // 小視窗只保留一磚的折返餘裕，仍涵蓋 330 預繪帶和另外 96 像素的轉彎緩衝。
    const keep = Math.min(w,h) <= 620 ? TILE : 800;
    const plan = groundPlan(x, y, w, h, TILE, this.tiles, this.lastView, keep);
    this.lastView = { x, y };
    for(const k of this.stale) if(plan.keep(k)) plan.queue.push(k);
    this.edge.plan(
      canopy(box, this.span, TILE, 96).filter(k => !this.groves.has(k) || this.seasonalTrees.has(k) || landArt.recovered(this.sparse.get(k))),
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
      const art = takeTerrace(loadImage);
      late = art instanceof Promise;
      const img = art instanceof Promise ? await art : art;
      if (!img || !active()) return;
      if (!scene.textures.exists(watchSheet)) {
        scene.textures.addImage(watchSheet,img);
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
    const { scene } = this, id = f.key.startsWith('relief-') ? f.key : `land-${f.key}`;
    this.pending.add(f);
    const loading = !scene.textures.exists(id);
    let warm = false;
    try {
      if (loading) {
        const gate = id === 'relief-castle' ? outside : undefined;
        if (gate) outside = undefined;
        warm = !!gate?.image;
        const img = gate?.image ?? this.art[f.key] ?? ((gate && await gate.pending) || await loadImage(f.url));
        if (this.gone || !this.wanted.has(f)) return;
        if (!scene.textures.exists(id)) {
          if (f.way?.tall === null) fixedCanvas(scene.textures, id, boardOf(img));
          else if (f.key.startsWith('forest-cairn-')) fixedCanvas(scene.textures,id,branchStone(img,f.key.endsWith('taiwania')));
          else scene.textures.addImage(id, img);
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
      const field = f.key==='relief-knights';
      if (field) img.setDisplaySize(boroughs.騎士校場!.width,boroughs.騎士校場!.height).setDepth(-4);
      const grounded = field || f.gate && this.ground.entries.some((e) => e.base?.x === f.x && e.base.y === f.y);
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
      if (f.key==='taiwania' || f.key==='camphor' && way?.tall) this.shadows.track(img,'tree');
      else if (!field && reliefWeight(this.realm, f.x, f.y) > .1 && !way?.tall)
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
    this.tides.update(time,view);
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
    // 與遠景共用同一條霧帶。樹根進入天際時，樹石、鳥獸、腳影和投影一同退到山後。
    const veil=outlook(view.centerX/S,view.centerY/S).weight;
    const sky=Math.min(.365*view.height,310);
    const dt = Math.min(100,this.scene.game.loop.delta);
    if(!hold.on && !this.still) this.animalTime+=dt;
    for (const trees of this.groves.values()) for (const g of trees.images) {
      if(g.depth===-6)continue;
      const distance=sky>0?(g.y-view.y)/sky:1;
      const alpha=veil && distance<1 ? 1-veil*smooth((1-distance)/.31) : 1;
      if(g.depth===-5){g.alpha=.8*alpha;continue;}
      if (g.depth < 0) continue;
      const animal = this.animals.get(g);
      if (animal) {
        animal(time,dt,alpha,view,party,this.animalTime);
        this.sight.check(g);
        continue;
      }
      if(g.alpha!==alpha)g.setAlpha(alpha);
      this.sight.check(g);
      if (this.still || !g.visible) continue;
      const sway = g.getData('sway');
      if (typeof sway === 'number') g.setRotation(Math.sin(time / 1300 + sway) * 0.011);
    }
    for (const { img } of this.built.values()) if (img.depth>=0) this.sight.check(img);
    this.sight.paint();
  }
  destroy(): void { this.gone = true; this.edge.plan([], []); this.draft.keep([]); this.layout.clear(); this.groves.clear(); this.wanted.clear(); for (const k of [...this.tiles.keys()]) this.drop(k); this.built.clear(); this.local.clear(); }
}
