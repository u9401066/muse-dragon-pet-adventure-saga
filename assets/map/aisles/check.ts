import { stance } from './stance.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { approach, atGate, type Gate, isBlocked, nearest, reachable, standTiles, TILE } from '../../../src/engine/map.ts';

type Finding = { object: string; what: string; kind: 'gate' | 'spawn' | 'button' | 'detour' };
const empty = new Set<string>();

/** 檢查已依劇情擺好的單張地圖。用和帶路相同的格心與按鈕規則，只在製作時執行。 */
export function inspect(map: Zone, gates: Gate[], way = reachable(map)): Finding[] {
  const out: Finding[] = [];
  const free = (x: number, y: number) => way.has(x + ',' + y);
  if (!free(...map.spawn)) return [{ kind: 'spawn', object: '', what: '出發點被擋住' }];
  for (const gate of gates) {
    const { tile, end } = approach(map, gate);
    const x = gate.edge ? end[0] : (tile[0] + .5) * TILE;
    const y = gate.edge ? end[1] : (tile[1] + .5) * TILE;
    if (!free(...tile) || !atGate(gate, x, y) || nearest(map.objects, gates, x, y, empty) !== gate)
      out.push({ kind: 'gate', object: gate.id, what: '帶路到「' + gate.label + '」卻無法進出' });
  }
  for (const o of map.objects) {
    if (o.buried || o.path || o.kind === 'foe' || o.kind === 'building') continue;
    const [x,y] = o.at;
    const spots = standTiles(o).filter(([a,b]) => free(a,b));
    const target = new Set([o.id]);
    if (!spots.some(tile => stance(tile, (a, b) => nearest(map.objects, gates, a, b, target) === o)))
      out.push({ kind: 'button', object: o.id, what: '帶路後沒有一格能選到「' + o.name + '」' });
    if (o.size && (o.size[0] !== 1 || o.size[1] !== 1)) continue;
    // 一格障礙的兩側都能站，但兩條相鄰的平行通道也都被堵。
    // 原本直走兩步的路，改走四方向後至少六步。橫、直各查一次。
    const across = (u: number, v: number) => {
      if (isBlocked(map, x-u, y-v) || isBlocked(map, x+u, y+v)) return false;
      const bypass = (a: number, b: number) => free(a-u,b-v) && free(a,b) && free(a+u,b+v);
      return !bypass(x-v,y+u) && !bypass(x+v,y-u);
    };
    if (across(1,0) && across(0,1))
      out.push({ kind: 'detour', object: o.id, what: '「' + o.name + '」在 [' + o.at + '] 擋住直路，兩側也沒有短路可繞' });
  }
  return out;
}
