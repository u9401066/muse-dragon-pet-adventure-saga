import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import type Phaser from 'phaser';
import { TILE as T } from '../../../src/engine/map.ts';
import { paintContact, type Foot, type Surface } from '../../maps/grounding/contact.ts';
import { rootOf } from '../../maps/grounding/forest.ts';
import { outcrop } from '../horizon/terrain.ts';
import { indoorOffsets } from '../interior/sheet.ts';
import type { Furnishing } from '../rooms069/plan.ts';
import { cleared } from '../streets/index.ts';
import { courts } from './footings.ts';
import { townKey, towns } from './scenery.ts';

type Here = (x: number, y: number, w: number, h: number) => boolean;
type Test = (c: number, r: number) => boolean;
// 多數樹石與大地圖共用原圖。鎮上的玄武岩、低岩和矮松另量實體底寬、根心及底線。
const ledges: Readonly<Record<string, ReturnType<typeof rootOf>>> = {
  basalt: ['stone', .62, .47, .91], marble: ['stone', .70, .46, .94],
  shale: ['stone', .67, .42, .81], pine: ['tree', .59, .46, .83],
};
export const streetRoot = (id: string) => ledges[id] ?? rootOf(id);
const support: Readonly<Record<string, number>> = {
  desk: 43, bookshelf: 39, hearth: 41, table: 43, sacks: 34, ladder: 30, 'measure-box': 24,
  barrel: 28, shelf: 40, 'table-bread': 41, bed: 43, spindle: 24, crate: 33, brazier: 24,
  chest: 31, stone: 32, anvil: 26, well: 44, haystack: 42, cairn: 34,
  noticeboard: 38, fence: 42, 'dead-tree': 18, stall: 43, cart: 40, fishrack: 41, straw: 26,
};

/** 只烘固定物。劇情增減的物件、可挖掘寶箱、牆飾與角色仍交給各自的立牌，搬動後不在地上留斑。 */
export function fixedFoot(map: Zone, o: ZoneObject, room: boolean) {
  if (!towns[map.id] || o.buried || o.when || o.changed || o.foe || indoorOffsets[o.id] || o.id.startsWith('trace-')) return;
  const [w,h] = o.size ?? [1,1], [a,b] = o.at, c = a + Math.floor(w / 2), r = b + h - 1;
  const tile = map.rows[r]?.[c];
  if (!tile || (room ? !'_:'.includes(tile) : !'.H'.includes(tile))) return;
  const x = (a + w / 2) * T, y = (b + h) * T;
  if (o.kind === 'building' && !room && o.size) {
    const id = towns[map.id]!.houses[o.id];
    if (id === 'great-gate' || id === 'qf-mill-side') return;
    const tree = id === 'banyan-square';
    const width = tree ? .32*w*T : Math.min(courts[map.id]?.[o.id] ?? Infinity, .86*w*T);
    return { c, r, x, y: y + 2, width, kind: tree ? 'tree' : 'house' } as const;
  }
  if (o.kind !== 'clue' && o.kind !== 'chest') return;
  const span = support[o.sprite];
  if (!span) return;
  return { c, r, x, y: y - 3, width: span + (w - 1)*T*.68, kind: o.sprite === 'stone' || o.sprite === 'cairn' ? 'stone' : 'prop' } as const;
}

/** 房間鋪好地板和地毯才畫。家具與立牌共用同一份避讓後的座標，船艙只轉上半部，腳底留在原位。 */
export function roomFeet(el: HTMLCanvasElement, map: Zone, pieces: readonly Furnishing[], scale: number) {
  const g = el.getContext('2d')!;
  g.save();
  g.setTransform(scale,0,0,scale,0,0);
  const draw = (x: number, y: number, width: number) => {
    const floor = map.rows[Math.floor(y/T)]?.[Math.floor(x/T)];
    if (floor !== '_' && floor !== ':') return;
    paintContact(g, { x, y, width, kind: 'prop', surface: floor === ':' ? 'stone' : 'wood', seed: x+17*y });
  };
  for (const o of map.objects) {
    const foot = fixedFoot(map,o,true);
    if (foot) draw(foot.x, foot.y, foot.width);
  }
  for (const p of pieces) if (p.layer === 'prop') draw(p.x, p.y, p.w*.79);
  g.restore();
}

/** 鋪地面時一次完成。只對著露出地表的樹石落筆，略過整片山壁內部。分塊畫布仍使用鎮內座標。 */
export function townFeet(g: CanvasRenderingContext2D, zone: Zone, here: Here, water: Test, paved: Test, textures: Phaser.Textures.TextureManager) {
  const town = cleared(zone), rows = town.rows, snow = town.ground === 'snow';
  const ground = (c: number, r: number): Surface => paved(c,r) ? 'stone' : snow ? 'snow' : 'grass';
  function draw(foot: Foot, r: number) {
    const { x, y, width } = foot;
    if (!here(x-width,y-40,width*2,80)) return;
    const start = Math.floor((x - width*.84)/T), end = Math.floor((x + width*.84)/T);
    // 足跡最多探進門檻五像素，橋面、岸外及兩側路中央不畫。
    g.save();
    g.beginPath();
    let used = false;
    for (let col=start; col<=end; col++) {
      // 街景的遠屋也會立在地圖外延伸的陸地，沿用邊格的水陸分界。
      if (foot.kind === 'house' && !rows[r]?.[col]) {
        const a = Math.max(0, Math.min(rows[0]!.length-1,col)), b = Math.max(0, Math.min(rows.length-1,r));
        if (!water(a,b) && rows[b]?.[a] !== 'B') { g.rect(col*T, r*T, T, T+8); used = true; }
        continue;
      }
      if (!'.TH#'.includes(rows[r]?.[col] ?? ' ') || water(col,r)) continue;
      const beyond = rows[r+1]?.[col] ?? ' ';
      const extra = water(col,r+1) || beyond === 'B' ? 0 : '=:'.includes(beyond) ? 5 : 14;
      g.rect(col*T, r*T, T, T+extra); used = true;
    }
    if (used) { g.clip(); paintContact(g, foot); }
    g.restore();
  }
  for (let r=0; r<rows.length; r++) {
    const row = rows[r]!;
    for (let c=0; c<row.length; c++) {
      if ((row[c] !== '#' && row[c] !== 'T') || water(c,r)) continue;
      if (!here(c*T-80,r*T-8,T+160,T+45)) continue;
      if (!/[.=:H]/.test(row[c-1] ?? '') && !/[.=:H]/.test(row[c+1] ?? '') && !/[.=:H]/.test(rows[r+1]?.[c] ?? '')) continue;
      const base = outcrop(town,c,r);
      if (!base) continue;
      const id = townKey('town-' + base.id, snow);
      if (!textures.exists(id)) continue;
      const pic = textures.get(id).getSourceImage();
      const [kind, span, center, bottom] = streetRoot(base.id);
      // ZoneScene 的街樹用 .96 對腳。偏心的樟樹與蘆葦翻面時，根心也要跟著換邊。
      const x = base.x + (center - .5) * base.width * (base.flip ? -1 : 1);
      const y = base.y + (bottom - .96) * base.width * pic.height / pic.width;
      draw({x, y, width:base.width * span, surface:ground(c,r), kind,
        seed:c*31+r*17, strength:kind === 'tree' ? .92 : .74},r);
    }
  }
  for (const o of town.objects) {
    const foot = fixedFoot(town, o, false);
    if (foot) draw({...foot, surface:ground(foot.c,foot.r), seed:foot.c+17*foot.r},foot.r);
  }
  return draw;
}
