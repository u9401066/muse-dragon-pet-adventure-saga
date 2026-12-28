// 高程、道路或河道更新後重跑 bun scripts/crag-grid.ts。哪裡陡到走不上去，由定稿的高程算，不再看舊圖的山形符號。
import kingdom from '../src/content/maps/kingdom.json';
import { crags as current } from '../src/engine/landform/crag.ts';
import { heights } from '../src/engine/landform/index.ts';
import { onIsland } from '../src/engine/landform/island.ts';
import { rockFace } from '../src/engine/landform/relief.ts';
import { cutOff } from '../src/engine/landform/townwater.ts';
import { realm } from '../src/ui/realm.ts';

/** 35 度以上走不上去。一格 1 單位（250 公尺），前後各量一格 */
const STEEP = Math.tan(35 * Math.PI / 180), [w, h] = kingdom.size as [number, number], W = w + 1, H = h + 1;
const field = heights(), r = realm().retreat(4), hit = new Uint8Array(W * H);
// 高程一次算一列，留三列就能量坡度
const line = (y: number) => Float32Array.from({ length: W }, (_, x) => field.elevation(x, y)), unit = 2000 * kingdom.geo.kmPerUnit;
let up = line(0), here = line(1);
for (let y = 1; y < h; y++) {
  const down = line(y + 1);
  for (let x = 1; x < w; x++) if (here[x]! > 0 && Math.hypot(here[x + 1]! - here[x - 1]!, down[x]! - up[x]!) / unit >= STEEP && r.isLand(x, y) && !r.isLake(x, y)) hit[y * W + x] = 1;
  up = here; here = down;
}
// 沿路看見的「墨水河的崩壁」：碎石把舊路埋住了，坡沒有那麼陡，還是走不過去（src/ui/bank-survey.ts）
const SCAR = { x: 436, y: 451, r: 6, edge: 440 };
for (let y = SCAR.y - SCAR.r; y <= SCAR.y + SCAR.r; y++) for (let x = SCAR.x - SCAR.r; x <= SCAR.edge; x++) if (Math.hypot(x - SCAR.x, y - SCAR.y) <= SCAR.r) hit[y * W + x] = 1;
/** 相連的一塊一塊 */
function blocks(ok: (k: number) => boolean): number[][] {
  const seen = new Uint8Array(W * H), out: number[][] = [];
  for (let s = 0; s < W * H; s++) if (!seen[s] && ok(s)) {
    const cells = [s]; seen[s] = 1;
    for (let i = 0; i < cells.length; i++) { const k = cells[i]!, x = k % W; for (const n of [x + 1 < W ? k + 1 : -1, x ? k - 1 : -1, k + W, k - W]) if (n >= 0 && n < W * H && !seen[n] && ok(n)) { seen[n] = 1; cells.push(n); } }
    out.push(cells);
  }
  return out;
}
// 四格以下的碎點不算崖
for (const cells of blocks((k) => !!hit[k])) if (cells.length <= 4) for (const k of cells) hit[k] = 0;
// 被崖圍住、走不出去的小塊也算崖，舊存檔才不會挪進去出不來。水和白霧照遊戲裡的規則
const open = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const g = r.ground(x, y), k = y * W + x;
  open[k] = Number(g !== '~' && g !== '?' && !onIsland(x, y) && !cutOff(x, y) && !(r.verge(x, y, 2.5) > 2.4 && (hit[k] || rockFace(x, y) > .5)));
}
const parts = blocks((k) => !!open[k]).sort((a, b) => b.length - a.length), left: string[] = [];
for (const cells of parts.slice(1)) {
  if (cells.length <= 200 && cells.some((k) => hit[k + 1] || hit[k - 1] || hit[k + W] || hit[k - W])) for (const k of cells) hit[k] = 1;
  else if (cells.length > 4) left.push(`${cells[0]! % W},${cells[0]! / W | 0}（${cells.length} 格）`);
}
// 一列存一串：y、起點、長度、起點、長度……
const rows: number[][] = [];
for (let y = 0; y < H; y++) { const row = [y]; for (let x = 0; x < W; x++) if (hit[y * W + x]) { const from = x; while (hit[y * W + x + 1] && x + 1 < W) x++; row.push(from, x - from + 1); } if (row.length > 1) rows.push(row); }
const json = `{"size":[${W},${H}],"rows":[\n${rows.map((l) => `[${l}]`).join(',\n')}\n]}\n`, file = new URL('../src/content/maps/kingdom-crags.json', import.meta.url);
if (process.argv.includes('--check')) {
  if (await Bun.file(file).text() !== json) throw Error('高程、道路或河道變動，請重跑 bun scripts/crag-grid.ts');
} else {
  await Bun.write(file, json);
  console.log(`岩壁 ${(hit.reduce((a, b) => a + b, 0) / 16).toFixed(0)} 平方公里，原本 ${(current / 16).toFixed(0)}；${(json.length / 1024).toFixed(1)} KB。和大路不相連的：${left.join('、') || '沒有'}`);
}
