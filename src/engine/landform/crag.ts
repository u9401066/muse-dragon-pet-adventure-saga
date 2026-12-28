/** 陡到走不上去的岩壁：scripts/crag-grid.ts 從定稿的高程算好，一格 1 單位（250 公尺）。大道、小路和城鎮旁邊由 Realm.ground 讓開 */
import data from '../../content/maps/kingdom-crags.json';

const [W, H] = data.size as [number, number], bits = new Uint8Array((W * H >> 3) + 1);
/** 一共幾格 */
export let crags = 0;
for (const row of data.rows) for (let i = 1; i < row.length; i += 2) for (let x = row[i]!, n = row[i + 1]!; n--; x++) { const k = row[0]! * W + x; bits[k >> 3]! |= 1 << (k & 7); crags++; }
const at = (x: number, y: number) => { if (x < 0 || y < 0 || x >= W || y >= H) return 0; const k = y * W + x; return bits[k >> 3]! >> (k & 7) & 1; };

/** 四格之間內插，邊界才不會一格一格 */
export function steepRock(x: number, y: number): boolean {
  const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
  return a + b + c + d > 0 && (a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t > .5;
}
