import { atSite, type Portrait } from '../../../assets/maps/individual/sheet.ts';
import camphor from '../../../assets/map/route-depth/old-camphor.webp';
import { mountForest, mountLow, ROOTS, UNDER } from '../../../assets/maps/grounding/forest.ts';
import { traces } from './old-shores.ts';
/** 大地圖的勘地：城鎮、小站、橋和路邊故事蓋在哪裡、樹種在哪裡、鏡頭怎麼擺。只跟地形和白霧退到哪裡有關，
 * 出城再進城都用同一份，不必每次重算。進場以前先備好的地磚和地標圖也放在這裡（Stock）。 */
import type Phaser from 'phaser';
import { giants, guideStones } from './exploration.ts';
import cairn from '../../../assets/map/prop-slip-cairn.webp';
import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { laidOn } from '../../../assets/map/daylight/weather.ts';
import { decks } from '../../../assets/map/crossings070/deck.ts';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { atGate } from '../../../assets/map/living049/gate.ts';
import { Relief, reliefWeight } from '../../../assets/map/route-depth/relief.ts';
import { PER_METER } from '../../../assets/map/scale.ts';
import { boroughs } from '../../../assets/maps/boroughs/index.ts';
import { landmarks, textures as RELIEF } from '../../../assets/maps/depth/textures.ts';
import { objectScale, stops as TOWNS } from '../../../assets/maps/expedition/scale.ts';
import { arrange, framing, stationFrames, widthOf } from '../../../assets/maps/station-fit/frame.ts';
import { sizes } from '../../../assets/maps/station-fit/sizes.ts';
import { setback } from '../../../assets/maps/station-fit/verge.ts';
import scaleTable from '../../../assets/maps/stations/prop-widths.ts';
import { PlantLayout } from '../../../assets/maps/turns/planting.ts';
import { lowPlant, obscures } from '../../../assets/maps/turns/roadside.ts';
import { smooth } from '../../../assets/maps/turns/window.ts';
import { boardOf } from '../../../assets/maps/wayside/board.ts';
import { boundsFor, type ArtBounds } from '../../../assets/maps/ways085/sheet.ts';
import { waysideGround } from '../../../assets/maps/wayside/ground.ts';
import { storySite } from '../../engine/creeks.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { SCALE, type Realm } from '../../engine/realm.ts';
import type { Gate } from '../../engine/walls.ts';
import { NPC, STATION } from '../art-list.ts';
import { landmarkOf, roadFile } from '../road/art.ts';
import { schoolPosts } from '../school-posts.ts';
import { Ground, TILE, type Art, type Growth } from './land.ts';
import { covered, winterCrown } from './vegetation.ts';
import { LOOK } from './land-art.ts';
import { inkedCanvas } from './lettering.ts';
import { type Sheet, SHEETS } from './props.ts';
import { mount } from './sheet.ts';

const S = SCALE, widths: Readonly<Record<string, number>> = scaleTable;
type Textures = Phaser.Textures.TextureManager;
/** 哨樓的圖長寬一樣，所以取景時寬就用高 */
const southPost = schoolPosts.find((p) => p.id === 'school-south')!;
/** 路邊故事的牌子 */
export interface Tale { region: number; fork: number; title: string; done: boolean }
/** 大道旁走近就能讀的東西。痕跡用 sprite（立牌）；觀察牌用 view，圖擺在路外，at 仍是路上讀得到的位置 */
export interface Mark { id: string; sea?: boolean | undefined; roadside?: readonly [number, number] | undefined; reach?: number | undefined; at: readonly [number, number]; sprite?: string; view?: { url: string; at: readonly [number, number]; tall: number | null } }
export interface Fixture { portrait?:Portrait; /** 有實際樹幹的地標，標出圖中樹心的水平位置 */ trunk?: number; bounds?: ArtBounds; /** 路口故事；名字要看讀過沒有，進場時才寫 */ spot?: { region: number; fork: number };  /** 地圖物件的立牌（world/props.ts） */ sheet?: Sheet; key: string; url: string; x: number; y: number; /** 指定寬度；沒有時照門的高度換算 */ width?: number; label?: () => string; main?: boolean; resident?: boolean; gate?: Gate; /** 觀察牌與路旁見聞的落腳點，tall 為 null 時裱在木牌上 */ way?: ReturnType<typeof waysideGround> }
/** 沒有街景可用的地方，直接用全圖上的那座建築 */
const LANDMARKS: Readonly<Record<string, readonly [key: string, width: number]>> = { 石磨鎮: ['millstone', 362], 長明城: ['castle', 620], 學徒庭: ['practice', 380], 玻璃匠村: ['glass-lake', 372], 騎士校場: ['knights', 380], 燭匠街: ['lantern-street', 352], 晚鐘號: ['evening-bell', 348], 回頭礁: ['turnback-reef', 390], 東橋遺址: ['east-bridge', 372], 雷痕崖: ['thunder-cliff', 430] };

// 這三處的近景原本有額外退讓。取景寬度固定在原來的世界尺度，不隨美術換檔拉近。
const FRAME_WIDTH: Readonly<Record<string, number>> = {
  'relief-east-bridge': 356, 'relief-evening-bell': 332, 'relief-turnback-reef': 376,
};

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
export function roomyWithoutRoad(realm: Realm, x: number, y: number, w: number, h: number) {
  // 寬樹冠裡可能穿過整條小徑。先用外接圓排除遠離路面的物件，再查近路的格點。
  const reach = Math.hypot(w,h)/(2*S)+.21;
  if (realm.verge(x/S,(y-h/2)/S,reach)>=reach) return true;
  // 每格至多 40 像素，最遠角距 28.3 像素，小於小徑半寬加路肩。
  const nx=2*Math.max(1,Math.ceil(w/80)), ny=2*Math.max(1,Math.ceil(h/80));
  for (let i=0;i<=nx;i++) for(let j=0;j<=ny;j++) {
    if (realm.verge((x + (i/nx-.5)*w)/S, (y - j/ny*h)/S, .22) < .21) return false;
  }
  return true;
}

/** 一塊地磚：soil 是平的底圖（字型到齊時要靠它補字），sheet 是照坡度投影過、要掛上去的 */
export interface Tile { soil: HTMLCanvasElement; sheet: HTMLCanvasElement }

export class Survey {
  readonly ground: Ground;
  readonly relief: Relief;
  /** 有實牆的房子，和門口往旁邊偏多少 */
  readonly walls: [Gate, number][] = [];
  readonly fixtures: Fixture[] = [];
  private readonly layout = new PlantLayout();
  private known = '';
  constructor(readonly realm: Realm, readonly step: number, readonly art: Art, readonly area: number, density = 1) {
    this.ground = new Ground(realm, art, density);
    this.relief = new Relief(realm, TILE, reliefWeight, density);
    this.settle();
    for (const s of realm.spots) {
      const key = landmarkOf(s.region, s.fork), site = storySite(realm, s);
      if (site.dock) this.ground.docks.push(site);
      this.fixtures.push({ spot: { region: s.region, fork: s.fork }, key, url: roadFile(key), x: site.x, y: site.y, ...(/^r\d-/.test(key) ? { width: site.width } : {}) });
    }
    this.pitch();
    // 城外車道分岔，枝葉向路面伸，兩邊車轍和路西刻痕石片留空。勘地和行走共用樹心。
    for (const [key, x, y, height, width, trunk, foot] of [
      ['south-camphor', 616.76, 798.18, 356, 267, .658, .902],
      ['camphor', 617.48, 791.78, 261, 268, .5, .97],
    ] as const) if (!realm.fade(x,y)) {
      this.fixtures.push({key, url:key==='south-camphor'?camphor:roadFile(key), x:x*S, y:y*S, width, trunk,
        way:{tall:height/PER_METER, foot, inset:3, shade:.42, flatten:true}});
    }
    // 巨木、樹下五叢蕨及路標都有固定圖號。雪線只換同一株的冬冠。
    for(const {id,root:[x,y],size,key,aspect} of giants) if(!realm.fade(x,y)) {
      this.fixtures.push(atSite({key, url:roadFile(key), x:x*S, y:y*S, width:size*aspect,
        way:{tall:size/PER_METER,foot:.97,inset:3,shade:.65,flatten:true}},id+"/tree"));
      for(const [i,[dx,dy,h]] of ([[-81,7,34],[-61,11,19],[56,7,20],[86,2,38],[40,16,13]] as const).entries())
        this.fixtures.push(atSite({key:'fern',url:roadFile('fern'),x:x*S+dx,y:y*S+dy,width:h,
          way:{tall:h/PER_METER,foot:.97,inset:1,shade:.73,flatten:true}},id+"/fern"+i));
    }
    for(const {id,at:[x,y],width,aspect,url} of traces)if(!realm.fade(x,y))
      this.fixtures.push({key:id,url,x:x*S,y:y*S,width,
        way:{tall:width/aspect/PER_METER,foot:.96,inset:1,shade:.78,flatten:true}});
    for(const {at:[x,y],key,id,step} of guideStones(realm)) this.fixtures.push(atSite({key:'forest-cairn-'+key,url:cairn,x:x*S,y:y*S,
      width:35, way:{tall:.95,foot:.96,inset:2,shade:.85,flatten:true}},id+"/cairn"+step));
  }
  /** 樹冠最寬多少。樹石的圖全部到了才問 */
  get span(): number {
    let span = 0;
    for (const key of new Set([...LOOK.flatMap(l => l.trees), 'fir-snow','crag','snow-rock','cypress','basalt'])) {
      const tree = this.art[key];
      if (tree?.height) span = Math.max(span, 122 * tree.width / tree.height + 8);
    }
    return span;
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
        this.walls.push([gate, dx]);
        this.ground.entries.push({ x, y, base: { x: mx, y: my, width }, doorX: mx + dx, doorY: my + (block?.dy ?? -4) });
      }
      taken.push([mx, my, width / 2]);
      this.fixtures.push(atSite({ key, url: block ? RELIEF[block.id]! : big ? RELIEF[big[0]]! : roadFile(key), x: mx, y: my, width, label: () => s.name, main: true, gate }, s.name+'/'+key));
      // 新聚落圖已包含工坊、木料與樹叢，避免把同一棵樹或攤車再畫到入口。
      if (block || sea || !town) continue;
      // 屋後已按地貌配置防風林，不再疊上舊的第三件樹石。
      for (const [i, key] of town.slice(1,3).entries()) {
        const side = i ? 1 : -1;
        const choices = [[178,-34],[190,66],[-150,78],[250,-70],[0,110],[232,88],[-232,88],[-244,-62]];
        const seats = choices.map(([a,b]) => [a!*side,b!] as const).filter(([a,b]) =>
          (Math.abs(x+a-mx) > width/2 + 48 || y+b > my+80) &&
          roomy(x+a,y+b,42) > 0 && realm.dryLand((x+a)/S,(y+b)/S,.3) && [-42,0,42].every(d=>!inCreek((x+a+d)/S,(y+b)/S,.4)) && roomyWithoutRoad(realm,x+a,y+b,84,78));
        if (!seats.length) continue;
        const [px,py] = spot(seats,42);
        this.fixtures.push(atSite({ key, url: roadFile(key), x: px, y: py }, s.name+'/'+key));
      }
    }
  }

  /** 小站：主景蓋在路旁比較空的一側；海上的蓋在自己的小島上 */
  private pitch(): void {
    for (const s of this.realm.stations) {
      const key = STATION[s.id] ? `st-${s.id}` : STAND_IN[s.id] ?? 'stores', url = STATION[s.id] ?? roadFile(key), [x, y] = [s.at[0] * S, s.at[1] * S];
      const [w, h] = stationFrames[key] ?? sizes[key] ?? [256, 190], width = s.art?.[2] ?? widthOf(s.id), height = h * width / w;
      const [px, py] = s.art ? [x+s.art[0],y+s.art[1]] : s.isle ? [s.isle[0] * S, s.isle[1] * S + 60] : setback(this.realm, x, y, width, height, false);
      const gate = { at: { x, y }, x: px, y: py, width, height };
      // 市集、屋舍有實牆。觀景點、農田與離島仍照原本的地形走。
      if (!s.isle && ['cloud-sea-hut','covered-walk','walled-garden','banyan-market','ox-sugar-mill','free-tea','lantern-market'].includes(s.id)) this.walls.push([gate, 0]);
      this.fixtures.push({ key, url, x: px, y: py, ...(STATION[s.id] ? { width } : {}), label: () => s.name, main: true, gate });
      const items = [s.id + '-a', s.id + '-b'], spans = items.map(id => (widths[id] ?? 1) * PER_METER);
      const seats = arrange(gate.at, gate, width, [26, ...spans], (a, b) =>
        this.realm.dryLand(a / S, b / S, .14) && !inCreek(a / S, b / S, .3) && this.realm.verge(a / S, b / S, 2) > .13);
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
      if (d < dist) { gate = f.gate; dist = d; source = FRAME_WIDTH[f.key] ?? stationFrames[f.key]?.[0] ?? sizes[f.key]?.[0] ?? Infinity; }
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
    // 環形谷南門的哨樓立在水溝對岸，照平常取景有一大半在畫面外，按鈕卻已經出來了。走近時鏡頭往東讓，和大樹同一種做法
    const { at: [u, v], art: [a, b], tall } = southPost;
    if (!gate && Math.hypot(u * S - x, v * S - y) < 440 && this.realm.fade(a, b) < .55)
      gate = { at: { x: u * S, y: v * S }, x: a * S, y: b * S, width: tall! * PER_METER, height: tall! * PER_METER };
    const frame = framing(x, y, w, h, gate);
    // 近看時避免低解析度入口放大過頭。離開外圈平順恢復，不改建物尺寸。
    if (gate && frame.zoom * gate.width > source) {
      const mix = smooth(Math.min(1, (440-dist)/115));
      frame.zoom += (source/gate.width - frame.zoom) * mix;
    }
    return frame;
  }
  /** 這一塊種哪些樹石，會被擋住的不種。路旁的東西擺得不一樣，或是圖又多到了幾張（要圖的長寬才排得了），就重排。季節和積雪換了也是：雪裡不長蕨和百合 */
  resetPlants(){this.layout.clear();}
  sow(key: string, fixtures: readonly Fixture[]): Growth[] {
    const known = [...fixtures.slice(this.fixtures.length).map((f) => `${f.key}@${f.x},${f.y}`), ...Object.keys(this.art).filter((k) => k === 'range-snow' || !/^(ground|range)-/.test(k)).sort(), sun.term, laidOn(sun)].join();
    if (known !== this.known) { this.known = known; this.layout.clear(); }
    const [i, j] = key.split('/').map(Number) as [number, number];
    return this.layout.get(key, () => {
      const nearby = fixtures.filter(f => Math.abs(f.x-(i+.5)*TILE) < TILE/2 + 540 && Math.abs(f.y-(j+.5)*TILE) < TILE/2 + 330);
      return this.ground.scatter(i, j, g => {
        if (nearby.some(f => obscures(g,f))) return false;
        // 避免遠方的樹根貼在塔尖。城牆左右已經有原畫的樟樹。
        if (Math.abs(g.x - this.realm.k.center.at[0]*S) < 226 && Math.abs(g.y - this.realm.k.center.at[1]*S + 458) < 165) return false;
        // 路肩小草在配置時即已檢查整株淨空。
        return lowPlant(g.key) || roomyWithoutRoad(this.realm, g.x, g.y, g.w * .86, g.h * .92);
      });
    });
  }
  /** 把畫好的一塊地磚搬進顯示卡 */
  hang(textures: Textures, key: string, { soil, sheet }: Tile): void {
    const [i, j] = key.split('/').map(Number) as [number, number];
    inkedCanvas(textures, `soil-${key}`, sheet, () => this.relief.project(this.ground.tile(i, j), i, j), soil);
  }
}
let latest: Survey | undefined;
/** 白霧退了一步、換了大區才重新勘地；只留最近的一份。
 * area 是大區代號（district.ts）：山水的圖隨大區增減，用的一直是同一個 art 物件，只看物件會以為沒變。 */
export function survey(realm: Realm, art: Art, area: number, density = 1): Survey {
  if (latest?.realm !== realm || latest.step !== realm.faded || latest.art !== art || latest.area !== area || latest.ground.density !== density)
    latest = new Survey(realm, realm.faded, art, area, density);
  return latest;
}

/** 大道旁走近就能讀的東西 */
export function wayside(marks: readonly Mark[]): Fixture[] {
  const out: Fixture[] = [];
  for (const m of marks) if (m.view) {
    const {url,at,tall}=m.view, way=waysideGround(m.id,tall);
    const bounds=m.id.startsWith('verge-') ? boundsFor.get(url) : undefined;
    if(bounds)way.foot=bounds[6];
    out.push({key:'way-'+m.id,url,x:at[0]*S,y:at[1]*S,way,...(bounds?{bounds}:{})});
  }
  for (const m of marks) { const sheet = m.sprite && SHEETS[m.sprite]; if (sheet) out.push(atSite({ key: `mark-${m.sprite}`, url: sheet.url, x: m.at[0] * S, y: m.at[1] * S, sheet },m.id)); }
  return out;
}
/** 圖號和網址一起選，快取不會在換季時誤用舊圖。建築與樹的大小、座標仍由勘地決定。 */
export function fixturePicture(f: Fixture, term = sun.term) {
  const id = f.key.startsWith('relief-') ? f.key : 'land-' + f.key;
  const crown = winterCrown(f.key, f.x, f.y, term);
  if (f.portrait) {
    const {name,snow,url}=f.portrait;
    const winter=snow && (f.key==='camphor' ? !!crown : covered(f.x/S,f.y/S,term));
    // 不向樹林借用共用圖。預抓與進場兩條路必須讀同一個檔案。
    return {id:'land-site-'+name+(winter?'~snow':''), url:winter?snow!:url, source:undefined};
  }
  if (crown) return { id: 'land-' + crown, url: roadFile(crown), source: crown };
  const pair = landmarks[f.key.replace(/^relief-/, '')];
  // 衡塔旁的岩山和其他城鎮旁的倉、杉，與小鎮共用同一組原圖。
  const neighbour = SHEETS['town-' + f.key + '~bare'];
  if (neighbour && SHEETS['town-' + f.key]?.url === f.url && !covered(f.x / S, f.y / S, term))
    return { id: id + '~bare', url: neighbour.url, source: undefined };
  if (pair) {
    const { x, y } = f.gate?.at ?? f;
    const snow = covered(x / S, y / S, term);
    return { id: id + (snow ? '~snow' : '~bare'), url: snow ? pair.snow ?? f.url : pair.bare, source: undefined };
  }
  return { id, url: f.url, source: f.key };
}
export const idOf = (f: Fixture): string => fixturePicture(f).id;
// 兩條步道的指路枝各有樹種，底下的石堆照個別形狀等比擺放。
function branchStone(pic:HTMLImageElement, needles:boolean) {
  const canvas=document.createElement('canvas');
  canvas.width=80; canvas.height=96;
  const g=canvas.getContext('2d')!;
  const scale=Math.min(72/pic.width,80/pic.height);
  g.drawImage(pic,40-pic.width*scale/2,93-pic.height*scale,pic.width*scale,pic.height*scale);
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
export function hangPicture(textures: Textures, f: Fixture, img: HTMLImageElement, id = idOf(f)): void {
  if (f.way?.tall === null) fixedCanvas(textures, id, boardOf(img));
  else if(f.key.startsWith('forest-cairn-')) fixedCanvas(textures,id,branchStone(img,f.key.endsWith('taiwania')));
  else mount(textures, id, img);
}

/** 立牌大約多高。進場以前要知道哪些看得到 */
export const tallOf = (f: Fixture): number => f.gate?.height ?? (f.key === 'relief-knights' ? boroughs.騎士校場!.height : f.way?.tall ? f.way.tall * PER_METER : 192);

/** 橋面：第一次走上大地圖時搬進顯示卡，之後進城也留著（合計約 1.7 MB），出城就不必重搬。一次一張。
 * 樹石不放在這裡：山水和農舍的圖一多，全部留著會超過手機的量，由大地圖照看得到的範圍借還（country.ts 的 local）。 */
export function* nursery(textures: Textures, art: Art, ground: Ground): Generator<void> {
  for (const stone of [true, false]) {
    const key = stone ? 'arch-span' : 'wood-span';
    if (textures.exists(key) || !ground.crossings.some(({ gate }) => (gate.material === 'stone') === stone)) continue;
    const deck = decks(art[stone?'stone-bridge':'footbridge'] ?? art[stone?'footbridge':'stone-bridge'] ?? art['ground-cobble'] ?? art['ground-dirt']!, stone);
    yield;
    fixedCanvas(textures, key, deck.base); fixedCanvas(textures, key + '-rail', deck.rail); yield;
  }
}

/** 進場以前先備好的地磚和看得到的地標。只給下一次進場用，用完或改去別的地方就放掉 */
export class Stock {
  plan: Survey | null = null;
  /** 地磚照哪一季畫的 */
  term: Term | undefined;
  // 只在動筆時記一次，等候樹石載入途中天氣可能已經變了。
  private surface?: string;
  startGround() { this.surface = laidOn(sun); }
  sameGround() { return this.surface === laidOn(sun); }
  readonly soil = new Map<string, Tile>();
  readonly art = new Map<string, HTMLImageElement>();
  /** 已經搬進顯示卡的貼圖名字 */
  readonly hung = new Set<string>();
  has(id: string): boolean { return this.hung.has(id) || this.art.has(id); }
  /** 搬進顯示卡，一次一張 */
  *hang(textures: Textures, fixtures: readonly Fixture[]): Generator<void> {
    for (const [key, tile] of this.soil) {
      const id = `soil-${key}`;
      if (textures.exists(id)) continue;
      this.plan!.hang(textures, key, tile); this.hung.add(id); yield;
    }
    // 移交地磚時一格格備好樹腳，避免進入林地的第一幀同時繪製所有地表。
    if (this.plan && typeof document !== 'undefined' && !textures.exists(ROOTS)) {
      yield* mountForest(textures, this.plan.art['ground-litter']);
      this.hung.add(ROOTS); yield;
    }
    const byId = new Map(fixtures.map(f => [fixturePicture(f, this.term).id, f]));
    for (const [id, img] of this.art) {
      if (textures.exists(id)) continue;
      const f = byId.get(id);
      if (f) hangPicture(textures, f, img, id);
      else if (id.startsWith(UNDER)) mountLow(textures, id, img);
      else mount(textures, id, img);
      this.hung.add(id); yield;
    }
  }
  /** 場景接手了，這裡不再記著 */
  forget(): void { delete this.surface; this.plan = null; this.soil.clear(); this.art.clear(); this.hung.clear(); }
  /** 沒有用到，連貼圖一起收掉 */
  clear(textures: Textures): void {
    for (const id of this.hung) if (textures.exists(id)) textures.remove(id);
    this.forget();
  }
}
