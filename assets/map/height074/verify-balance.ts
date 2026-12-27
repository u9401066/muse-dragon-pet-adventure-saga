// 全境排水驗收。獨立檢查每格的去向、終點、集水面積和年水量。
// 在回填後的格網檢查流向，無法據此排除原始地形的局部窪地。
import { drainage, lakeEvaporation, type FlowGrid } from './runoff.ts';
import { realm } from '../../../src/ui/realm.ts';

function checkTree(g: FlowGrid, step: number) {
  const { parent, levels, order, w, owner, count } = g;
  if (order.length !== parent.length) throw Error('排水未涵蓋全圖');
  const seen = new Uint8Array(parent.length);
  const world = realm();
  let land = 0, edges = 0;
  for (const i of order) {
    const p = parent[i]!;
    if (seen[i]) throw Error('同一格排水重複計入 ' + i);
    if (p !== i) {
      if (!seen[p]) throw Error('循環或去向不明 ' + i);
      if (levels[p]! > levels[i]!) throw Error('水流逆坡 ' + i);
      if (Math.abs(i % w - p % w) > 1 || Math.abs(Math.floor(i / w) - Math.floor(p / w)) > 1)
        throw Error('跨越不相鄰的格子 ' + i);
      edges++;
    } else {
      const x = (i % w + .5) * step, y = (Math.floor(i / w) + .5) * step;
      if (owner[i]! < 0 && world.isLand(x, y) && !world.isMirrorLake(x, y))
        throw Error('水流在陸上中斷 ' + [x, y]);
      land += count[i]! * g.area;
    }
    seen[i] = 1;
  }
  return { cells: parent.length, edges, land };
}

export function verifyBalance(step: number) {
  let grid: ReturnType<typeof checkTree> | undefined;
  const d = drainage(step, g => { grid = checkTree(g, step); });
  if (!grid || grid.land !== d.land) throw Error('集水面積與陸地不符');
  // 第 4 線是入湖支流，已算入第 5 線。海岸短溪另外加一次。
  const mouths = [0, 1, 2, 4].map(r => d.stations[r]!.at(-1)!);
  const area = mouths.reduce((a, m) => a + m[1], d.direct);
  const supply = d.totalWater + d.lakeRain - d.lakeArea * lakeEvaporation;
  const ocean = mouths.reduce((v, m) => v + m[3], d.directWater);
  // 四個出口的表值各自四捨五入至小數三位。
  if (Math.abs(area - d.land) > .00201 || Math.abs(ocean - supply) > .00201)
    throw Error('河口和直接入海的水量或面積不守恆');
  return { metres: 250 * step, ...grid, lake: d.lakeArea, supply, ocean,
    residualM3: (ocean - supply) * 1000, outlet: d.outletVolume / 31557.6 };
}

if (import.meta.main) for (const step of [2, 1, .5]) console.log(verifyBalance(step));
