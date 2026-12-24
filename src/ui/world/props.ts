/**
 * 小地圖立牌登記表：有正式圖就用圖，沒有就用程式畫。
 * Codex 交件後只要在 SHEETS 加一行，例如：'house-1': { url: houseA, chimney: [30, 120] }
 */
import type Phaser from 'phaser';
import grass from '../../../assets/map/ground-grass.webp';
import type { ZoneObject } from '../../content/schema.ts';
import { drawMaterial, type Material, type Tile, type Tiles } from './ground.ts';
import { INDOORS } from './indoors.ts';
import { drawBin, drawGranary, drawHouse, drawMill, drawProp, drawRock, drawTree, OUTDOORS, PROPS } from './town.ts';

/** 立牌的附加點，單位為地圖像素；以腳底中央為原點，往上為正 */
interface Spots { windows?: readonly (readonly [number, number])[]; chimney?: readonly [number, number]; /** 火光的位置與半徑 */ fire?: readonly [number, number, number] }
/** 正式圖。scale 預設 0.25（1 公尺＝圖上 128 px＝地圖 32 px）；foot 為腳底在圖高的比例 */
export interface Sheet extends Spots { url: string; scale?: number; foot?: number }
export const SHEETS: Partial<Record<string, Sheet>> = {
  'ground-grass': { url: grass },
};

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
for (const [k, make] of Object.entries(INDOORS)) DRAWN[k] ??= { make };
for (const [k, make] of Object.entries(OUTDOORS)) DRAWN[k] = { make };
for (const k of PROPS) DRAWN[k] = { make: () => drawProp(k) };
DRAWN['lamp-lit']!.fire = [0, 56, 110];
for (let n = 1; n <= 3; n++) {
  DRAWN[`rock-${n}`] = { make: () => drawRock(n * 31) };
  for (const t of ['oak', 'pine', 'birch'] as const) DRAWN[`tree-${t}-${n}`] = { make: () => drawTree(t, n * 17) };
}

export const DRAWN_NAMES: readonly string[] = Object.keys(DRAWN);
/** 有燈火的房子才點窗、才有炊煙；同一種立牌依 id 換樣子 */
export const spriteOf = (o: ZoneObject): string =>
  (o.sprite === 'house' ? `house-${(o.id.charCodeAt(o.id.length - 1) % 2) + 1}${o.door ? '-lit' : ''}` : o.sprite);

export interface Look { key: string; scale: number; foot: number; spots: Spots }
/** 場景用的圖庫：第一次用到才畫，離開地區時整批清掉 */
export class Props {
  private made = new Set<string>();
  constructor(private textures: Phaser.Textures.TextureManager) {}
  /** 找不到同名的點燈版正式圖時，退回一般版 */
  look(name: string): Look {
    const key = SHEETS[name] ? name : SHEETS[name.replace(/-lit$/, '')] ? name.replace(/-lit$/, '') : name, sheet = SHEETS[key];
    if (sheet && this.textures.exists(key)) return { key, scale: sheet.scale ?? 0.25, foot: sheet.foot ?? 0.97, spots: sheet };
    const drawn = DRAWN[name];
    if (!drawn) return { key: name, scale: 0.5, foot: 1, spots: {} };
    return { key: this.make(name, drawn.make), scale: 0.5, foot: 1, spots: drawn };
  }
  make(key: string, draw: () => HTMLCanvasElement): string {
    if (!this.textures.exists(key)) { this.textures.addCanvas(key, draw()); this.made.add(key); }
    return key;
  }
  /** 可拼接的地面材質；正式圖登記為 ground-grass 等 */
  readonly tile: Tiles = (kind: Material): Tile => {
    const key = `ground-${kind}`, sheet = SHEETS[key];
    if (sheet && this.textures.exists(key)) return { img: this.textures.get(key).getSourceImage() as HTMLImageElement, unit: 1 / (sheet.scale ?? 0.25) };
    return { img: this.textures.get(this.make(key, () => drawMaterial(kind))).getSourceImage() as HTMLCanvasElement, unit: 2 };
  };
  clear(): void { for (const k of this.made) if (this.textures.exists(k)) this.textures.remove(k); this.made.clear(); }
}
