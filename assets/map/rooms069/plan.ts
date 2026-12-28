import { boundBell } from '../interior/sheet.ts';
import { roomArt } from '../roomart069/art.ts';
import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { reachable, roomZone, standTiles, TILE } from '../../../src/engine/map.ts';
import { roomSpot } from '../craft049/workshop.ts';
import { windowWall } from '../living049/light.ts';
import { rooms, sizes, type Art } from './rooms.ts';

type Cell = [number, number];
export interface Furnishing {
  id: Art; x: number; y: number; w: number; h: number;
  layer: 'wall' | 'floor' | 'prop' | 'attached'; solid: Cell[];
}

const aspect: Record<Exclude<Art, keyof typeof roomArt>, number> = {
  boots: 104/184, books: 152/136, press: 1, bench: 192/104, rack: 512/384,
  dishes: 160/264, jars: 168/184, ladles: 136/144, winch: 1, paper: 320/256,
  rope: 104/88, sewing: 116/92, shelf: 184/232, mail: 144/168, shoes: 168/96,
  wool: 320/384, basin: 128/120, barrel: 128/176, crate: 168/192, net: 344/308,
  anchor: 188/232, hay: 240/256, lantern: 107/192, cloak: 168/185, bales: 330/217,
  quilt: 168/166, yarn: 168/160, pots: 168/146,
};
// 左側量穀，右側記帳。木梯下方及左右麥袋前各留一條相通的走道。
const granary: Partial<Record<Art, Cell>> = {
  'rice-sacks': [2,4], 'grain-bin': [1,4], pallet: [1,8], basket: [8,3],
  winnow: [2,7], 'grain-spill': [3,7], crate: [8,8],
};
const cellar: Partial<Record<Art, Cell>> = {
  winch:[3,2], pallet:[8,5], rope:[3,3], crate:[4,7], 'grain-bin':[3,7], 'grain-spill':[4,6],
};
const hanging: Art[] = ['ladles', 'cloak', 'lantern', 'herb-bundle', 'tools', 'net'];

/** 只改走路用的副本，畫地板、開窗、算光影仍用原地圖。 */
function obstruct(map: Zone, cells: Cell[]): Zone {
  const rows = map.rows.slice();
  for (const [c, r] of cells) {
    const row = rows[r]!;
    rows[r] = row.slice(0, c) + '#' + row.slice(c + 1);
  }
  return { ...map, rows };
}

export function furnish(map: Zone, room: string, items = furnishings(map, room)): Zone {
  return obstruct(map, items.flatMap(item => item.solid));
}

/** 每次室內換景算一次。場景若多出委託人、任務道具或痕跡，家具移到別處或收起。 */
export function furnishings(zone: Zone, room: string): Furnishing[] {
  const design = rooms[zone.id + '/' + room];
  if (!design) return [];
  const map = zone.rooms ? roomZone(zone, room) : zone;
  const result: Furnishing[] = [];
  const { l, right, top, windows } = windowWall(map), bottom = map.rows.length - 2;
  const site = roomSpot(map, zone.id, room);
  const free = reachable(map);
  const custom = room === 'granary-hall' && map.id === 'millstone' ? granary
    : room === 'lower-cellar' && map.id === 'silent-granary' ? cellar : undefined;
  const protectedCells = new Set<string>();
  const protect = ([c, r]: Cell, w = 1, h = 1) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) protectedCells.add([c+i,r+j].join());
  };
  const objects: readonly ZoneObject[] = map.objects;
  for (const o of objects) {
    protect(o.at, o.size?.[0], o.size?.[1]);
    for (const spot of o.path ?? []) protect(spot);
    for (const t of o.left ?? []) if (t.at) protect(t.at);
  }
  const stands = map.objects.map(o => standTiles(o).map(cell => cell.join()).filter(k => free.has(k)));
  const door = map.rows.at(-1)!.indexOf('D');
  const allowed = (c: number, r: number) =>
    free.has(c + ',' + r) && !protectedCells.has(c + ',' + r) &&
    Math.abs(c - map.spawn[0]) > 1 && Math.abs(c - door) > 1;
  let walking = map;
  for (const [i, id] of design.items.entries()) {
    const w = sizes[id], h = w / (id in roomArt ? roomArt[id as keyof typeof roomArt].aspect : aspect[id as keyof typeof aspect]), span = Math.ceil(w/TILE);
    const west = l, east = right-span;
    const layer = hanging.includes(id) ? 'wall' : id === 'grain-spill' ? 'floor' : 'prop';
    if (layer === 'wall') {
      // 掛鉤貼北牆上樑。避開窗洞、原有高架、木梯及專屬的工坊掛件。
      for (let j = 0; j < right-l; j++) {
        const lamp = id === 'lantern' && room !== 'throne-hall';
        const c = lamp ? l + (j + map.spawn[0] - l - 2) % (right-l) : i % 2 ? east-j : west+j;
        const x = (c+.5)*TILE - (room === 'granary-hall' && id === 'lantern' ? 5 : 0), y = top*TILE - 80 + h;
        if (windows.some(p => Math.abs(p-x) < w/2 + 19) ||
          result.some(p => p.layer === 'wall' && Math.abs(p.x-x) < (p.w+w)/2 + 3) ||
          (site && Math.abs(site.x-x) < (site.width+w)/2 && site.y-y < site.width) ||
          map.objects.some(o => o.at[1] === top && (o.sprite === 'ladder' || o.sprite === 'hearth' ||
            o.sprite === 'bookshelf' || o.sprite === 'shelf' || o.sprite === 'lamp') &&
            Math.abs((o.at[0]+(o.size?.[0]??1)/2)*TILE-x) < ((o.size?.[0]??1)*TILE+w)/2 + 3)) continue;
        result.push({id, x, y, w, h, layer, solid: []});
        break;
      }
      continue;
    }
    // 南北兩端離主通道最遠。狹窄的房間只留小物，兩格寬的置物架不跨走道。
    const preferred = custom?.[id];
    const slots: Cell[] = preferred ? [preferred] : [];
    // 寬廳把用品挪到工作處旁。桌前仍可對話，入口的三格寬走道不動。
    if (right - l >= 10 && ['books','paper','quills','sewing','persimmons','yarn','basket','rope','pots','winnow'].includes(id)) {
      const host = map.objects.find(o => ['desk','table','table-bread','spindle','sacks','boat-hull'].includes(o.sprite));
      if (host) {
        const [a,b] = host.at, [cw,rh] = host.size ?? [1,1];
        slots.push([a-1,b+rh-1],[a+cw,b+rh-1]);
      }
    }
    // 手機只看得到隊伍左右各約四格。寬廳把兩組低矮物件收在入口的兩翼。
    if (!custom && right-l >= 9 && (h < TILE || id === 'cargo') && (i === 1 || i === 2 || id === 'bench')) {
      const col = i === 1 ? map.spawn[0]+2 : map.spawn[0]-1-span;
      slots.push([col,bottom-1], [col,bottom]);
    }
    // 主線後昆恩和諾拉會站到窖內與書桌旁，兩側也要能走過。
    for (let j=slots.length-1; j>=0; j--) {
      const [c,r] = slots[j]!;
      if (map.objects.some(o => o.kind === 'npc' && Math.abs(o.at[1]-r) <= 1 &&
        o.at[0] >= c-1 && o.at[0] <= c+span)) slots.splice(j,1);
    }
    const edge = i%2 ? east : west, other = i%2 ? west : east;
    const south = i%3 !== 0 && h < TILE;
    for (let j=0; j<=bottom-top; j++) {
      const r = south ? bottom-j : top+j;
      for (const c of [edge, other]) slots.push([c,r]);
    }
    for (const [c,r] of slots) {
      const solid: Cell[] = span === 1 ? [[c,r]] : [[c,r],[c+1,r]];
      if (!solid.every(([a,b]) => allowed(a,b))) continue;
      const x = (c+span/2)*TILE, y = (r+1)*TILE - 7;
      if (site && y-h < site.y + 3 && Math.abs(site.x-x) < (w+site.width)/2 + 3) continue;
      if (h > TILE && r > top && solid.some(([a,b]) => protectedCells.has([a,b-1].join()))) continue;
      if (result.some(p => Math.abs(x-p.x) < (w+p.w)/2 + 2 && y-h < p.y+3 && p.y-p.h < y+3)) continue;
      const piece = { id, x, y, w, h, layer, solid: layer === 'floor' ? [] : solid } satisfies Furnishing;
      if (piece.solid.length) {
        const next = obstruct(walking, solid), left = reachable(next);
        if (left.size + solid.length !== free.size ||
          stands.some(list => list.length && !list.some(k => left.has(k)))) continue;
        walking = next;
        for (const cell of solid) free.delete(cell.join());
      }
      result.push(piece);
      for (const cell of solid) protect(cell);
      break;
    }
  }
  // 通鋪是貼地的，鋪在兩側剩下的空格，保留當前角色、任務物件和入口。
  if (design.dormitory) {
    const mat = objects.find(o => o.id === 'sleep-straw');
    if (mat) result.push({id:'pear', x:(mat.at[0]+.5)*TILE+15, y:(mat.at[1]+1)*TILE+2,
      w:sizes.pear, h:sizes.pear/roomArt.pear.aspect, layer:'attached', solid:[]});
    for (let r=top+1;r<bottom;r+=2) for (let c=l+1;c<right-1;c++) {
      if (!allowed(c,r)) continue;
      const id = (c+(r-1)/2)%3 === 0 ? 'blanket' : 'bedroll', w = sizes[id];
      result.push({id, x:(c+.5)*TILE, y:(r+1)*TILE-3, w, h:w/roomArt[id].aspect, layer:'floor', solid:[]});
    }
  }
  if (design.chimes) {
    const bell = objects.find(o => o.id === boundBell), w = sizes.frame;
    if (bell) result.push({id:'frame', x:(bell.at[0]+.5)*TILE, y:(bell.at[1]+1)*TILE-4,
      w, h:w/roomArt.frame.aspect, layer:'attached', solid:[]});
  }
  return result;
}
