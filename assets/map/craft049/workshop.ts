import type Phaser from 'phaser';
import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { frame, type Trade } from '../town-life/atlas.ts';
import coast from './coast.webp';
import hills from './hills.webp';
import peaks from './peaks.webp';

// 一座鎮只預載一張小圖集。圖框和舊工坊等大，取各自的接地線，避免浮在原有的陰影上。
const files = { coast, hills, peaks };
type Room = readonly [room: string, column: number, width: number];
function piece(group: keyof typeof files, index: number, trade: Trade, foot: number, room?: Room) {
  return { key: 'town-workshop-' + group, url: files[group], index, trade, foot: foot / frame, room };
}
export const workshops: Readonly<Record<string, ReturnType<typeof piece>>> = {
  everlight:           piece('coast', 0, 'bread', 142, ['my-kitchen', 2.5, 42]),
  millstone:           piece('coast', 1, 'grain', 145, ['granary-hall', 5.9, 45]),
  'three-lamps-harbor':piece('coast', 2, 'fish', 143, ['shed-hall', 5.72, 49]),
  'crossroads-inn':    piece('coast', 3, 'smith', 146, ['stable-hall', 4.5, 31]),
  'chime-watch':       piece('coast', 4, 'wool', 142, ['watch-hall', 6, 32]),
  'east-post':         piece('coast', 5, 'dye', 147, ['laundry-room', 6.8, 55]),
  'seven-wells':       piece('coast', 6, 'smith', 144, ['mine-room', 8.5, 53]),
  'evening-bell':      piece('coast', 7, 'fish', 147),
  'parchment-mill':    piece('coast', 8, 'paper', 147, ['mill-hall', 5.8, 58]),
  'cloud-pasture':     piece('hills', 0, 'wool', 149, ['barn-room', 5, 50]),
  'old-ferry':         piece('hills', 1, 'barrel', 147),
  'north-store':       piece('hills', 2, 'grain', 145),
  'silent-granary':    piece('hills', 3, 'grain', 148),
  'thunder-cliff':     piece('hills', 4, 'stone', 149),
  'sealed-library':    piece('hills', 5, 'paper', 149, ['bindery-room', 4.5, 50]),
  'turnback-reef':     piece('hills', 6, 'fish', 142, ['cabin', 2, 40]),
  'east-bridge':       piece('hills', 7, 'stone', 146),
  'scale-tower':       piece('hills', 8, 'clay', 147),
  'star-tower':        piece('peaks', 0, 'barrel', 147, ['barrel-room', 3.5, 41]),
  'book-tower':        piece('peaks', 1, 'paper', 147, ['copy-hall', 6, 44]),
  'tide-tower':        piece('peaks', 2, 'fish', 148, ['dock-hall', 10.5, 50]),
  'road-tower':        piece('peaks', 3, 'smith', 144, ['boot-room', 5.5, 43]),
  'pear-pass':         piece('peaks', 4, 'tea', 136, ['rest-room', 2.65, 37]),
  'late-pear':         piece('peaks', 5, 'pear', 147, ['inn-hall', 3.95, 30]),
  greyford:            piece('peaks', 6, 'smith', 149),
  'everlight-tower':   piece('peaks', 7, 'paper', 147, ['copy-room', 6.8, 47]),
  'tower-square':      piece('peaks', 8, 'lamp', 149, ['page-room', 10.25, 43]),
};

export function workshopFrame(scene: Phaser.Scene, id: string) {
  const prop = workshops[id];
  if (!prop || !scene.textures.exists(prop.key)) return;
  const texture = scene.textures.get(prop.key);
  if (!texture.has(id)) texture.add(id, 0, prop.index % 3 * frame, Math.floor(prop.index / 3) * frame, frame, frame);
  return prop;
}

// 靠北牆的工具在牆腳內側，位置固定。劇情新增線索、掛件或人物佔用時一律讓出。
export function roomSpot(map: Zone, id: string, room: string) {
  const spot = workshops[id]?.room;
  if (!spot || spot[0] !== room) return;
  const [,col,width] = spot, x = col * TILE, y = 2 * TILE;
  const left = Math.floor(col - width / 2 / TILE), right = Math.floor(col + width / 2 / TILE);
  for (let c = left; c <= right; c++) {
    if (map.rows[1]?.[c] !== 'W' || !'_:'.includes(map.rows[2]?.[c] ?? 'W')) return;
  }
  const objects: readonly ZoneObject[] = map.objects;
  for (const o of objects) {
    const [c,r] = o.at, span = o.size?.[0] ?? 1;
    if (r <= 3 && Math.abs(c + span / 2 - col) * TILE < (span * TILE + width) / 2 + (r === 2 ? 8 : -12)) return;
    if (o.left?.some(t => t.sprite && t.at && t.at[1] <= 3 && Math.abs(t.at[0]+.5-col)*TILE < width/2+26)) return;
  }
  return { x, y, width };
}

export function dressWorkshop(scene: Phaser.Scene, map: Zone, id: string, room: string) {
  const site = roomSpot(map, id, room);
  if (!site) return;
  const prop = workshopFrame(scene, id);
  if (!prop) return;
  const { x, y, width } = site;
  if (scene.textures.exists('threshold-shade')) {
    scene.add.image(x, y, 'threshold-shade').setDisplaySize(width * 1.08, 8).setAlpha(.86).setDepth(y - 3);
  }
  scene.add.image(x, y, prop.key, id).setOrigin(.5, prop.foot).setDisplaySize(width,width).setDepth(y - 2);
}
