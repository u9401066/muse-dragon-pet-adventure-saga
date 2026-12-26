import { TILE } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { towns } from '../millstone/scenery.ts';

import { SIDE, NORTH } from './bounds.ts';
export { SIDE, NORTH };

/** 場外地面只給畫筆讀。人物、出口、尋路和存檔都用原圖。 */
export function outskirts(zone: Zone, south: number) {
  const rows = zone.rows.map(row => row[0]!.repeat(SIDE) + row + row.at(-1)!.repeat(SIDE));
  rows.unshift(...Array<string>(NORTH).fill(rows[0]!));
  const floor = {
    ...zone, rows, objects: zone.objects.map(o => ({ ...o, at: [o.at[0]+SIDE, o.at[1]+NORTH] as [number, number] })),
  };
  // 單邊不超過 4096。大圖以每格整數像素繪製，避免接縫累積誤差。
  const size = Math.max(rows[0]!.length, rows.length + south);
  const scale = Math.min(TILE*2, Math.floor(4096 / size)) / TILE;
  return { floor, scale };
}

/** 迎風岩脊有高低、裂縫和背風的小片樹叢，避免逐格重複同一座尖峰。 */
export function outcrop(zone: Zone, c: number, r: number) {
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
