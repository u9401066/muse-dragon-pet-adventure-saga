import { TILE } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { edgesOf, towns } from '../millstone/scenery.ts';

import { cut } from '../../../src/ui/world/board.ts';
import { BED, SIDE, SOUTH } from './bounds.ts';
export { BED, NORTH, SIDE, SKYLINE, SOUTH } from './bounds.ts';

// 與開場的相機一樣固定倍率。預繪、進場、北口取樣和水面著色都必須取到同一組切片。
const memory = typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory;
const density = typeof window === 'undefined' || (memory ?? 4) <= 2 ? 1 : Math.min(window.devicePixelRatio || 1, 2);

/** 場外地面只給畫筆讀。人物、出口、尋路和存檔都用原圖。floor 已經含北邊和兩側，南邊另外多畫 SOUTH 列。 */
export function outskirts(zone: Zone, ratio = density) {
  const rows = zone.rows.map(row => row[0]!.repeat(SIDE) + row + row.at(-1)!.repeat(SIDE));
  rows.unshift(...Array<string>(BED).fill(rows[0]!));
  const floor = {
    ...zone, rows, objects: zone.objects.map(o => ({ ...o, at: [o.at[0]+SIDE, o.at[1]+BED] as [number, number] })),
  };
  // 低密度與小記憶體裝置沿用原本的 4096 上限。高密度時只補到相機需要的解析度。
  const wide = rows[0]!.length, high = rows.length + SOUTH;
  const base = Math.min(TILE*2, Math.floor(4096 / Math.max(zone.rows[0]!.length + 4, zone.rows.length + 10)));
  // 用舊地面最大的約 72 MiB 當預算，連切片重疊的像素一起算。每格仍用整數像素。
  const limit = 72 * 1024 * 1024 / 4;
  const upper = Math.floor(Math.sqrt(limit / (wide * high)));
  let cell = Math.max(base, Math.min(upper, TILE * 2, Math.ceil(TILE * ratio)));
  let parts = cut(wide, high, cell);
  while (cell > base && parts.reduce((sum, p) => sum + p.w * p.h, 0) > limit) {
    cell--;
    parts = cut(wide, high, cell);
  }
  return { floor, scale: cell / TILE, high, parts };
}

/** 迎風岩脊有高低、裂縫和背風的小片樹叢，避免逐格重複同一座尖峰。 */
function formation(zone: Zone, c: number, r: number) {
  const art = towns[zone.id];
  if (!art) return;
  const rock = zone.rows[r]![c] === '#';
  const seed = Math.imul(c + 71, 73856093) ^ Math.imul(r + 37, 19349663);
  const hash = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b) >>> 0;
  // 港口防波堤與潮間帶只能露出低礁，不在海中央種樹。
  if (rock && zone.water === 'sea' && [zone.rows[r-1]?.[c], zone.rows[r+1]?.[c],
    zone.rows[r]![c-1], zone.rows[r]![c+1]].includes('~')) {
    return { id: 'basalt', width: 66 + hash % 22, x: (c+.5)*TILE, y: (r+1)*TILE-4, flip: !!(hash & 64) };
  }
  // 北面的石灰岩沿著長明城舊城基往下切，山溝裡長著樟樹與欒樹。
  if (zone.id === 'everlight' && rock && r < 2) {
    const hollow = Math.sin(.69 * c + .6 * r) + Math.cos(1.59 * c + r) > .41;
    const id = hollow ? art.trees[(hash >>> 12) % art.trees.length]!
      : r === 0 && c % 4 === 0 ? 'crag' : 'marble';
    return { id, width: (hollow ? 72 : 90) + hash % 27,
      x: (c + .5) * TILE + (hash >>> 8) % 17 - 8,
      y: (r + 1) * TILE - 2 - (hash >>> 20) % 20, flip: !!(hash & 64) };
  }
  // 石磨鎮的河谷緊貼糧倉。探索霧退去後，屋後是樹籬與零星岩塊，
  // 北面留出低矮的缺口看水車和橋，東面不再整列堆放同一塊大理石。
  if (rock && zone.id === 'millstone') {
    const front = zone.rows[r+1]?.[c] !== '#';
    const edge = zone.rows[r]?.[c-1] !== '#' || zone.rows[r]?.[c+1] !== '#';
    const gap = r === 1 && (c === 10 || c === 11);
    const grove = !gap && (r === 0 || (c + 2*r) % 4 !== 0);
    const trees = ['camphor', 'rain-tree', 'cypress', 'fern-tree'] as const;
    const id = grove ? trees[(c + r + (hash >>> 16) % 2) % trees.length]! : gap && c === 11 ? 'tea' : 'marble';
    const width = (grove ? (front || edge ? 74 : 85) : (gap ? 58 : 73)) + hash % 20;
    return { id, width, x: (c+.5)*TILE + (hash >>> 8)%13-6,
      y: (r+1)*TILE - (front ? 4 : 9) - (hash >>> 20)%11, flip: !!(hash & 64) };
  }
  const grove = Math.sin(.94*c + .54*r) + Math.cos(1.3*r - .3*c) > .88;
  const stone = rock && !grove && art.rock;
  const low = stone && art.ledges && hash % 5 !== 0;
  const id = low ? art.ledges![(hash >>> 5) % art.ledges!.length]!
    : stone || art.trees[(hash >>> 12) % art.trees.length]!;
  const width = (low ? 99 : stone ? 78 : id === 'fern-tree' ? 80 : 89) + hash % (low ? 36 : 29);
  return { id, width, x: (c+.5)*TILE + (hash >>> 8)%19-9,
    y: (r+1)*TILE - 9 + (hash >>> 20)%15, flip: !!(hash & 64) };
}

const lane = (t?: string) => t === '=' || t === ':' || t === 'B';

/** 山徑內彎留出視線。路下的高樹換成低灌木，岩坡換成同一地區的矮岩。
 * 路旁的樹冠至多探進六個像素，立牌和樹蔭共用這個落點。 */
export function outcrop(zone: Zone, c: number, r: number) {
  const shape = formation(zone, c, r);
  if (!shape) return;
  const row = zone.rows[r]!, art = towns[zone.id]!;
  const behind = zone.rows[r-1]?.[c];
  const previous = c > 0 && /[#T]/.test(row[c-1]!) ? formation(zone,c-1,r) : undefined;
  const uphill = behind === 'T' || behind === '#' ? formation(zone,c,r-1) : undefined;
  const patch = (c * 31 + r * 53 + zone.id.length * 7) % 17;
  const edges = edgesOf(zone), grass = edges.find(id => id !== 'lily') ?? edges[0]!;
  // 相鄰兩格的大樹與岩壁若取到同一輪廓，改成當地的林下層或小岩脊，保留高低落差。
  const sameRow = previous?.id === shape.id && previous.width >= 70;
  const sameSlope = uphill?.id === shape.id && uphill.width >= 70;
  if (shape.width >= 70 && (sameRow || sameSlope)) {
    const tree = art.trees.findIndex(id => id === shape.id);
    if (tree >= 0 && patch < 3 && zone.ground !== 'snow') shape.id = grass;
    else if (tree >= 0) shape.id = art.trees[(tree+1) % art.trees.length]!;
    else if (shape.id !== 'basalt' && patch < 9) shape.id = art.trees[patch % art.trees.length]!;
    else if (shape.id === 'marble' && art.rock && patch > 12) shape.id = art.rock;
    shape.width = shape.id === grass ? 32 + patch : 52 + patch;
    shape.y = (r+1)*TILE - 4 - patch;
    if (sameSlope && c > 0 && c+1 < row.length) shape.x += (patch % 2 ? 1 : -1) * 7;
  }
  // 位在空地正前方時改用矮樹叢，行人走到路肩以外也保留視線。
  if (behind === '.' && shape.id !== 'basalt') {
    const ledge = art.ledges?.[patch % art.ledges.length];
    shape.id = ledge && (row[c] === '#' || patch < 6) ? ledge : grass;
    shape.width = shape.id === ledge ? 51 + patch : 25 + patch;
    shape.y = (r+1)*TILE - 4;
  }
  if (lane(behind)) {
    const ledge = row[c] === '#' && art.ledges?.[0];
    shape.id = ledge || grass;
    shape.width = ledge ? 55 + c % 13 : 34 + c % 7;
    shape.y = (r+1)*TILE - 3;
  }
  const left = lane(row[c-1]), right = lane(row[c+1]);
  // 臺灣杉窄而高。兩列外還有小徑時，高度以實際樹冠比例收至小徑邊緣。
  const next = zone.rows[r-2]?.[c];
  if (next === '.' || lane(next)) {
    const ratio = shape.id === 'taiwania' ? 1.71 : shape.id === 'fir-snow' ? 1.25 : 1.1;
    shape.width = Math.min(shape.width, (shape.y-(r-1)*TILE)/ratio);
  }
  if (left || right) {
    shape.width = Math.min(shape.width, TILE + 8 + (r+c) % 5);
    shape.x = (c+.5)*TILE + (Number(left)-Number(right))*4;
  }
  return shape;
}
