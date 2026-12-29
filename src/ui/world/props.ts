import { townKey } from '../../../assets/map/millstone/scenery.ts';
import { inkedCanvas, mapInk } from './lettering.ts';
import { neighbour, neighbours } from '../../../assets/map/town048/people.ts';
/**
 * 小地圖立牌登記表：有正式圖就用圖，沒有就用程式畫。
 * Codex 交件後只要在 SHEETS 加一行，例如：'house-1': { url: houseA, chimney: [30, 120] }
 */
import { facade } from '../../../assets/map/ratio048/facades.ts';
import { details, detailOf, normalKey } from '../../../assets/map/details.ts';
import type Phaser from 'phaser';
import groundGrass from '../../../assets/map/ground-grass.webp';
import groundDirt from '../../../assets/map/ground-dirt.webp';
import groundCobble from '../../../assets/map/ground-cobble.webp';
import groundStone from '../../../assets/map/ground-stone.webp';
import groundPlank from '../../../assets/map/ground-plank.webp';
import tower from '../../../assets/map/prop-tower.webp';
import bell from '../../../assets/map/prop-bell.webp';
import school from '../../../assets/map/bldg-school.webp';
import houseB from '../../../assets/map/house-b.webp';
import houseC from '../../../assets/map/house-c.webp';
import inn from '../../../assets/map/inn.webp';
import mill from '../../../assets/map/mill.webp';
import granary from '../../../assets/map/granary.webp';
import treeOak1 from '../../../assets/map/tree-oak-1.webp';
import treeOak2 from '../../../assets/map/tree-oak-2.webp';
import treeOak3 from '../../../assets/map/tree-oak-3.webp';
import treePine from '../../../assets/map/tree-pine.webp';
import treeWillow from '../../../assets/map/tree-willow.webp';
import treeBirch from '../../../assets/map/tree-birch.webp';
import rockA from '../../../assets/map/rock-a.webp';
import rockB from '../../../assets/map/rock-b.webp';
import cliff from '../../../assets/map/cliff.webp';
import propBarrel from '../../../assets/map/prop-barrel.webp';
import propWell from '../../../assets/map/prop-well.webp';
import propSignpost from '../../../assets/map/prop-signpost.webp';
import propFence from '../../../assets/map/prop-fence.webp';
import propLamp from '../../../assets/map/prop-lamp.webp';
import propLampLit from '../../../assets/map/prop-lamp-lit.webp';
import propChest from '../../../assets/map/prop-chest.webp';
import propChestOpen from '../../../assets/map/prop-chest-open.webp';
import inHearth from '../../../assets/map/in-hearth.webp';
import inBookshelf from '../../../assets/map/in-bookshelf.webp';
import inDesk from '../../../assets/map/in-desk.webp';
import inBed from '../../../assets/map/in-bed.webp';
import inTable from '../../../assets/map/in-table.webp';
import inLadder from '../../../assets/map/in-ladder.webp';
import inSacks from '../../../assets/map/in-sacks.webp';
import propCrate from '../../../assets/map/prop-crate.webp';
import propBin from '../../../assets/map/prop-bin.webp';
import propStoneWall from '../../../assets/map/prop-stone-wall.webp';
import propDeadTree from '../../../assets/map/prop-dead-tree.webp';
import propBoatHull from '../../../assets/map/prop-boat-hull.webp';
import propNet from '../../../assets/map/prop-net.webp';
import propFishrack from '../../../assets/map/prop-fishrack.webp';
import propAnchor from '../../../assets/map/prop-anchor.webp';
import inShelfJars from '../../../assets/map/in-shelf-jars.webp';
import inTableBread from '../../../assets/map/in-table-bread.webp';
import inCandles from '../../../assets/map/in-candles.webp';
import inTally from '../../../assets/map/in-tally.webp';
import inSpindle from '../../../assets/map/in-spindle.webp';
import inBrushes from '../../../assets/map/in-brushes.webp';
import inMeasureBox from '../../../assets/map/in-measure-box.webp';
import propBrazier from '../../../assets/map/prop-brazier.webp';
import propCart from '../../../assets/map/prop-cart.webp';
import propGravestone from '../../../assets/map/prop-gravestone.webp';
import propHaystack from '../../../assets/map/prop-haystack.webp';
import propNoticeboard from '../../../assets/map/prop-noticeboard.webp';
import propStall from '../../../assets/map/prop-stall.webp';
import smithy from '../../../assets/map/smithy.webp';
import groundSnow from '../../../assets/map/ground-snow.webp';
import { suits } from '../../../assets/map/party/suits.ts';
import player from '../../../assets/map/player.webp';
import playerSide from '../../../assets/map/player-side.webp';
import playerBack from '../../../assets/map/player-back.webp';
import sylvie from '../../../assets/map/sylvie.webp';
import sylvieSide from '../../../assets/map/sylvie-side.webp';
import sylvieBack from '../../../assets/map/sylvie-back.webp';
import dragon from '../../../assets/map/dragon.webp';
import dragonSide from '../../../assets/map/dragon-side.webp';
import dragonBack from '../../../assets/map/dragon-back.webp';
import juvenile from '../../../assets/map/juvenile.webp';
import juvenileSide from '../../../assets/map/juvenile-side.webp';
import juvenileBack from '../../../assets/map/juvenile-back.webp';
import type { ZoneObject } from '../../content/schema.ts';
import { PERSON_FOOT, SHEET_SCALE } from '../../../assets/map/scale.ts';
import { frosted } from '../../../assets/map/verge/frost.ts';
import { actorCode } from '../art.ts';
import { includeGestures } from '../../../assets/map/gestures/index.ts';
import { NPC, TRACE } from '../art-list.ts';
import { fits } from '../../../assets/map/traces/sheet.ts';
import { drawMaterial, type Material, type Tile, type Tiles } from './ground.ts';
import { INDOORS } from './indoors.ts';
import { OLD_CITY } from './oldcity.ts';
import oldDragon from '../../../assets/battle/actors/ancient-idle.webp';
import { drawBin, drawGranary, drawHouse, drawMill, drawProp, drawRock, drawTree, OUTDOORS, PROPS } from './town.ts';

/** 立牌的附加點，單位為地圖像素；以腳底中央為原點，往上為正 */
interface Spots { windows?: readonly (readonly [number, number])[]; chimney?: readonly [number, number]; /** 火光的位置與半徑 */ fire?: readonly [number, number, number] }
/** 正式圖。scale 預設 0.25（1 公尺＝圖上 128 px＝地圖 32 px）；foot 為腳底在圖高的比例 */
export interface Sheet extends Spots { url: string; scale?: number; foot?: number; /** 牆上的字，單位為原圖像素；有 down 就直排，每個字往下隔幾像素，y 是第一個字的中心 */ words?: { text: string; x: number; y: number; size: number; down?: number } }

const person = (url: string): Sheet => ({ url, foot: PERSON_FOOT });
const HOUSE_1 = { url: houseC, foot: 0.963 }, HOUSE_2 = { url: houseB, foot: 0.963 };
export const SHEETS: Partial<Record<string, Sheet>> = {
  ...details,
  'ground-grass': { url: groundGrass }, 'ground-dirt': { url: groundDirt }, 'ground-cobble': { url: groundCobble }, 'ground-flag': { url: groundStone }, 'ground-plank': { url: groundPlank },
  tower: { url: tower, fire: [0, 190, 55] }, bell: { url: bell }, school: { url: school },
  'house-1': HOUSE_1, 'house-1-lit': { ...HOUSE_1, windows: [[-39, 39], [40, 39], [1, 95]], chimney: [-42, 150] },
  'house-2': HOUSE_2, 'house-2-lit': { ...HOUSE_2, windows: [[-38, 40], [39, 41], [0, 89]], chimney: [39, 150] },
  inn: { url: inn, foot: 0.966, windows: [[-30, 38], [43, 38], [-20, 95], [35, 95]], chimney: [-38, 164] },
  mill: { url: mill, foot: 0.963 }, granary: { url: granary, foot: 0.968, windows: [[105, 47]], words: { text: '一百二十日', x: 332, y: 346, size: 92 } },
  'tree-oak-1': { url: treeOak1 }, 'tree-oak-2': { url: treeOak2 }, 'tree-oak-3': { url: treeOak3 },
  'tree-pine-1': { url: treePine }, 'tree-pine-2': { url: treePine, scale: 0.22 }, 'tree-pine-3': { url: treePine, scale: 0.28 },
  'tree-willow': { url: treeWillow, scale: .22 },
  'tree-birch-1': { url: treeBirch }, 'tree-birch-2': { url: treeBirch, scale: 0.22 }, 'tree-birch-3': { url: treeBirch, scale: 0.27 },
  'rock-1': { url: cliff, scale: 0.3 }, 'rock-2': { url: rockB, scale: 0.3 }, 'rock-3': { url: cliff, scale: 0.26 }, stone: { url: rockA, scale: 0.18 },
  barrel: { url: propBarrel }, well: { url: propWell }, sign: { url: propSignpost }, fence: { url: propFence }, chest: { url: propChest, scale: 0.16 }, 'chest-open': { url: propChestOpen, scale: 0.16 },
  lamp: { url: propLamp }, 'lamp-lit': { url: propLampLit, fire: [0, 64, 110] },
  hearth: { url: inHearth, fire: [0, 30, 190] }, bookshelf: { url: inBookshelf }, desk: { url: inDesk }, bed: { url: inBed }, table: { url: inTable }, ladder: { url: inLadder }, sacks: { url: inSacks },
  crate: { url: propCrate }, bin: { url: propBin }, 'stone-wall': { url: propStoneWall }, 'dead-tree': { url: propDeadTree }, 'boat-hull': { url: propBoatHull }, net: { url: propNet }, fishrack: { url: propFishrack }, anchor: { url: propAnchor }, shelf: { url: inShelfJars }, 'table-bread': { url: inTableBread, fire: [-30, 53, 90] }, candles: { url: inCandles, fire: [0, 64, 130] }, tally: { url: inTally }, spindle: { url: inSpindle }, brushes: { url: inBrushes }, 'measure-box': { url: inMeasureBox },
  brazier: { url: propBrazier, fire: [0, 34, 130] }, cart: { url: propCart }, gravestone: { url: propGravestone }, haystack: { url: propHaystack }, noticeboard: { url: propNoticeboard }, stall: { url: propStall }, smithy: { url: smithy, foot: 0.966 },
  'ground-snow': { url: groundSnow },
  'player': person(player),
  'player-side': person(playerSide),
  'player-back': person(playerBack),
  'sylvie': person(sylvie),
  'sylvie-side': person(sylvieSide),
  'sylvie-back': person(sylvieBack),
  'dragon': person(dragon),
  'dragon-side': person(dragonSide),
  'dragon-back': person(dragonBack),
  'juvenile': person(juvenile),
  'juvenile-side': person(juvenileSide),
  'juvenile-back': person(juvenileBack),
  // 尾聲院子裡的大龍；等 Codex 的睡姿圖
  'old-dragon': { url: oldDragon, scale: 0.2, foot: 0.969 },
  // 鎮民：圖放進 assets/map/npc-<代號>.webp 就會自動登記（bun run content）
  ...Object.fromEntries(Object.entries(NPC).map(([k, url]) => [`npc-${k}`, person(url)])),
};

/** 任務留下的東西：圖放進 assets/map/traces/<代號>.webp 就會自動登記 */
for (const [k, url] of Object.entries(TRACE)) SHEETS[`trace-${k}`] = { url, ...fits[k as keyof typeof fits] };
/** 「trace-<代號>|<代用圖>」：新圖交件了用新圖，還沒有就用代用圖 */
export const settle = (sprite: string): string => { const [mine, spare] = sprite.split('|'); return spare === undefined || SHEETS[mine!] ? mine! : spare; };

interface Drawn extends Spots { make: () => HTMLCanvasElement }
const DRAWN: Record<string, Drawn> = {
  granary: { make: () => drawGranary('一百二十日'), windows: [[-98, 38], [-46, 38], [90, 38], [0, 178]] },
  mill: { make: drawMill },
  bin: { make: drawBin },
  'house-1': { make: () => drawHouse(1, false) }, 'house-1-lit': { make: () => drawHouse(1, true), windows: [[-50, 49], [50, 49], [0, 111]], chimney: [-40, 194] },
  'house-2': { make: () => drawHouse(2, false) }, 'house-2-lit': { make: () => drawHouse(2, true), windows: [[-52, 50], [52, 50], [0, 107]], chimney: [52, 184] },
  hearth: { make: INDOORS.hearth!, fire: [0, 26, 190] }, candles: { make: INDOORS.candles!, fire: [0, 58, 130] },
  'table-bread': { make: INDOORS['table-bread']!, fire: [-39, 48, 90] },
};
DRAWN.school = DRAWN['house-1-lit']!;
for (const [k, make] of Object.entries(INDOORS)) DRAWN[k] ??= { make };
for (const [k, make] of Object.entries({ ...OUTDOORS, ...OLD_CITY })) DRAWN[k] = { make };
for (const k of PROPS) DRAWN[k] = { make: () => drawProp(k) };
DRAWN['lamp-lit']!.fire = [0, 56, 110];
for (let n = 1; n <= 3; n++) {
  DRAWN[`rock-${n}`] = { make: () => drawRock(n * 31) };
  for (const t of ['oak', 'pine', 'birch'] as const) DRAWN[`tree-${t}-${n}`] = { make: () => drawTree(t, n * 17) };
}

/** 希爾薇換上的行裝，穿上時才載入 */
for (const [id, views] of Object.entries(suits)) views!.forEach((url, i) => { SHEETS[id + ['', '-side', '-back'][i]!] = person(url); });
for (const [id, views] of Object.entries(neighbours)) {
  views.forEach((url, i) => { SHEETS['npc-' + id + ['', '-side', '-back'][i]!] = person(url); });
}
/** 去掉方向與狀態，取得立牌的本名 */
const base = (key: string): string => key.replace(/-(side|back|left|open|lit)$/, '');
/** 隊伍走到哪都要用的圖，一開場就載入 */
const PARTY = ['player', 'sylvie', 'dragon', 'juvenile'];
export const partySheets = (): string[] => Object.keys(SHEETS).filter((k) => PARTY.includes(base(k)));
export const suitSheets = (suit?: string): string[] => Object.keys(suits).filter((k) => !suit || k === suit).flatMap((k) => [k, `${k}-side`, `${k}-back`]);
/** 進這個地區要用的圖：地面、樹石、房屋共用；人物和這裡列的只在會出場時載入 */
const RARE = ['old-dragon', 'ground-snow', 'tower', 'bell', 'school', 'brazier', 'cart', 'gravestone', 'haystack', 'noticeboard', 'stall', 'smithy',
  // 地區林帶已用各地的樹種。舊樹只在劇情點名時載入，林帶缺圖時仍有 DRAWN
  'dead-tree',
  // 只有幾座鎮有：以前每座鎮都載，長明城白佔 8 MB
  'inn', 'mill', 'granary', 'bin', 'boat-hull', 'fishrack'];
export function zoneSheets(sprites: readonly string[]): string[] {
  const here = new Set(sprites.map((s) => base(settle(s))));
  includeGestures(here);
  if (here.has('npc-king-dog')) here.add('npc-king-dog-rest');
  return Object.entries(SHEETS).flatMap(([k, s]) => {
    if (!s || PARTY.includes(base(k)) || base(k) in suits) return [];
    const common = s.foot !== PERSON_FOOT && !RARE.includes(k) && !details[k] && !k.startsWith('trace-') && !k.startsWith('tree-');
    return common || here.has(base(normalKey(k))) ? [k] : [];
  });
}

/** 預抓和真正進鎮要用同一份圖。是否有雪依進鎮時的地面決定，含故事指定的積雪。 */
export const townSheets = (sprites: readonly string[], ground?: string) =>
  zoneSheets(ground ? [...sprites, `ground-${ground}`] : sprites).map(key => townKey(key, ground === 'snow'));

export const isDrawn = (name: string): boolean => name in DRAWN;
export const DRAWN_NAMES: readonly string[] = [...new Set([...Object.keys(DRAWN), ...Object.keys(SHEETS)])];
/** 鎮民的立牌：依名字找正式圖，還沒有圖的先用劇本指定的墨線小人 */
const oldTown: Record<string,string> = {
  'castle-hall':'palace', 'castle-ivy':'ivy', 'castle-twin':'twin', columns:'columns',
  'ruin-keep':'roofless', 'ruin-tower':'round', 'ruin-wall':'wall',
};
export function bodyOf(o: ZoneObject): string {
  if (o.kind === 'building' && oldTown[o.sprite]) return 'town-' + oldTown[o.sprite];
  if (o.kind === 'npc') {
    const id = actorCode(o) || settle(o.sprite);
    const own = 'npc-' + (id === 'boy' && o.name === '小布' ? 'bram' : id);
    if (SHEETS[own] && !(id === 'innkeeper' && o.name === '伙房的大嬸')) return own;
    const original = settle(o.sprite);
    if (SHEETS[original]) return original;
    const extra = neighbour(o);
    if (extra && SHEETS[extra]) return extra;
    // 有獨立頭像的人，仍可沿用地圖指定的立牌（例如霍伯特的 old-courier）。
    if (SHEETS['npc-' + original]) return 'npc-' + original;
  }
  return (o.changed ? undefined : detailOf(o)) ?? settle(o.sprite);
}
/** 有燈火的房子才點窗、才有炊煙；同一種立牌依 id 換樣子 */
export const spriteOf = (o: ZoneObject): string =>
  o.sprite.includes('|') ? settle(o.sprite) : detailOf(o) ?? (o.sprite === 'house' ? `house-${(o.id.charCodeAt(o.id.length - 1) % 2) + 1}${o.door ? '-lit' : ''}` : o.sprite);

export interface Look { key: string; scale: number; foot: number; spots: Spots }
/** 場景用的圖庫：第一次用到才畫，離開地區時整批清掉 */
export class Props {
  private made = new Set<string>();
  constructor(private textures: Phaser.Textures.TextureManager) {}
  /** 找不到同名的點燈版正式圖時，退回一般版。snow：積了雪的城，房子屋腳的蕨撒上雪 */
  look(name: string, anew?: ZoneObject['wall'], snow = false): Look {
    const key = SHEETS[name] ? name : SHEETS[name.replace(/-lit$/, '')] ? name.replace(/-lit$/, '') : name, sheet = SHEETS[key];
    if (sheet && this.textures.exists(key)) {
      const plain = this.textures.get(key).getSourceImage() as HTMLImageElement, white = snow ? '~frost' : '', img = snow ? frosted(plain, 'foot') : plain;
      const source = sheet.words ? this.write(key + white, img, sheet.words, anew) : snow ? this.make(key + white, () => frosted(plain, 'foot')) : key;
      return facade(key.split('~')[0]!, source, sheet, this.textures.get(source).getSourceImage() as HTMLImageElement, (id,draw) => this.make(id,draw));
    }
    const drawn = DRAWN[name];
    if (!drawn) return { key: name, scale: 0.5, foot: 1, spots: {} };
    return { key: this.make(name, drawn.make), scale: 0.5, foot: 1, spots: drawn };
  }
  /** 把劇情要的字寫在空白的牆上；字用字型畫，不請繪圖模型寫 */
  private write(key: string, img: HTMLImageElement | HTMLCanvasElement, w: NonNullable<Sheet['words']>, anew?: ZoneObject['wall']): string {
    return this.make(`${key}-${w.text}${anew ? `-${anew.text}` : ''}`, () => {
      const el = document.createElement('canvas'); el.width = img.width; el.height = img.height;
      const g = el.getContext('2d')!; g.drawImage(img, 0, 0);
      const put = (text: string, y: number, size: number, ink: string) => { mapInk(g, size, text); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(text, w.x, y); };
      if (w.down) { [...w.text].forEach((one, i) => put(one, w.y + i * w.down!, w.size, '#1f140a')); return el; }
      if (!anew) { put(w.text, w.y, w.size, '#1f140a'); return el; }
      // 舊字往上挪一點，騰出位置給新寫的
      const old = w.size * 0.8, y = w.y - w.size * 0.55;
      put(w.text, y, old, anew.strike ? 'rgba(31,20,10,.6)' : '#1f140a');
      if (anew.strike) { g.strokeStyle = '#1f140a'; g.lineWidth = w.size * 0.09; g.lineCap = 'round'; const half = w.text.length * old * 0.53; g.beginPath(); g.moveTo(w.x - half, y + 5); g.lineTo(w.x + half, y - 5); g.stroke(); }
      put(anew.text, w.y + w.size * 0.62, anew.strike ? w.size * 1.12 : w.size * 0.54, anew.strike ? '#120b05' : '#3b342c');
      return el;
    });
  }
  make(key: string, draw: () => HTMLCanvasElement): string {
    if (!this.textures.exists(key)) { inkedCanvas(this.textures, key, draw(), draw); this.made.add(key); }
    return key;
  }
  /** 等地區立牌時，備用材質只畫進底圖，不提前登記到還在使用的場景。 */
  readonly draftTile: Tiles = kind => this.material(kind) ?? { img: drawMaterial(kind), unit: 2 };
  /** 可拼接的地面材質；正式圖登記為 ground-grass 等 */
  private material(kind: Material): Tile | undefined {
    const key = `ground-${kind}`, sheet = SHEETS[key];
    if (sheet && this.textures.exists(key)) return { img: this.textures.get(key).getSourceImage() as HTMLImageElement, unit: 1 / (sheet.scale ?? 0.25) };
    return undefined;
  }
  readonly tile: Tiles = kind => {
    const key = `ground-${kind}`;
    return this.material(kind) ?? { img: this.textures.get(this.make(key, () => drawMaterial(kind))).getSourceImage() as HTMLCanvasElement, unit: 2 };
  };
  clear(): void { for (const k of this.made) if (this.textures.exists(k)) this.textures.remove(k); this.made.clear(); }
}
