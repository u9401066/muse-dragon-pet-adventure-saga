/** Smoke：站得住、走得回去——緩坡走得上去、陡坡走不上去；舊存檔停在哪裡，讀進來都走得回長明城 */
import { afterAll, expect, test } from 'bun:test';
import shape from '../src/content/maps/kingdom-shape.json';
import { habitatElevation } from '../src/engine/landform/ecology.ts';
import { heights } from '../src/engine/landform/index.ts';
import { onIsland } from '../src/engine/landform/island.ts';
import { cutOff } from '../src/engine/landform/townwater.ts';
import { paceOf, type Pt } from '../src/engine/realm.ts';
import { kingdom } from '../src/ui/content.ts';
import { realm, roadPages, roadTraces, stations } from '../src/ui/realm.ts';

/** 外海的島：每座島的方框，岸線會微微彎出去，多留三格 */
const isles = shape.isles.map((l) => ({ left: Math.min(...l.map((p) => p[0]!)) - 3, right: Math.max(...l.map((p) => p[0]!)) + 3, top: Math.min(...l.map((p) => p[1]!)) - 3, bottom: Math.max(...l.map((p) => p[1]!)) + 3 }));
const r = realm(), before = r.faded, W = kingdom.size[0]! + 1, H = kingdom.size[1]! + 1;
afterAll(() => { r.retreat(before); });
/** 從長明城走得到的格子，一格 250 公尺 */
function reached(): Uint8Array {
  const [cx, cy] = kingdom.center.at, seen = new Uint8Array(W * H), todo = [Math.round(cy!) * W + Math.round(cx!)];
  seen[todo[0]!] = 1;
  for (let i = 0; i < todo.length; i++) { const k = todo[i]!; for (const n of [k + 1, k - 1, k + W, k - W]) if (n >= 0 && n < W * H && !seen[n] && paceOf(r.ground(n % W, n / W | 0))) { seen[n] = 1; todo.push(n); } }
  return seen;
}

test('舊版走得到的地方，新版也走得到：全國的陸地，不管現在變成河、岩壁還是孤島，讀檔後都走得回長明城', () => {
  const gate = kingdom.finale.at as unknown as Pt;
  for (const mist of [0, 4]) {
    r.retreat(mist); const seen = reached(), stuck: string[] = [], far: string[] = []; let sent = 0, isle = 0;
    const back = ([x, y]: Pt) => [0, 1, -1].some((a) => [0, 1, -1].some((b) => seen[(Math.round(y) + a) * W + Math.round(x) + b]));
    for (let x = 1; x < W - 1; x += 3) for (let y = 1; y < H - 1; y += 2) {
      if (!r.isLand(x, y) || r.fade(x, y) >= .55) continue;
      const to = r.settle(x, y);
      // 外海的大島本來就要搭船，不算
      if (isles.some((i) => x > i.left && x < i.right && y > i.top && y < i.bottom)) { isle++; continue; }
      if (!paceOf(r.ground(...to)) || !back(to)) stuck.push(`${x},${y}`);
      // 灰渡東南那一塊沒有橋，送回灰渡城門；其他的最多挪三公里（鏡湖中央要先上岸，不算）
      if (cutOff(x, y)) { if (mist === 4) { expect(to).toEqual([gate[0], gate[1]]); sent++; } } else if (!r.isLake(x, y) && !onIsland(x, y) && Math.hypot(to[0] - x, to[1] - y) > 12) far.push(`${x},${y}`);
    }
    expect([stuck, far]).toEqual([[], []]); expect(isle).toBeGreaterThan(100); if (mist === 4) expect(sent).toBeGreaterThan(100);
  }
}, 30_000);

test('灰渡東南那一塊走不到，所以沒有城、小站、故事、觀察牌和痕跡', () => {
  r.retreat(4);
  expect([...r.stops, ...stations, ...r.spots, ...roadPages, ...roadTraces].filter((p) => cutOff(p.at[0]!, p.at[1]!)).map((p) => p.at)).toEqual([]);
});

test('高山的緩坡走得上去，三十五度以上走不上去；路旁和城門口不會被封住', () => {
  r.retreat(4); const field = heights(), steep = (x: number, y: number) => Math.atan(Math.hypot(field.elevation(x + 1, y) - field.elevation(x - 1, y), field.elevation(x, y + 1) - field.elevation(x, y - 1)) / 500) * 180 / Math.PI;
  let gentle = 0, shut = 0, cliff = 0, open = 0;
  for (let x = 2; x < W - 2; x += 7) for (let y = 2; y < H - 2; y += 7) {
    if (!r.isLand(x, y) || r.isLake(x, y) || y > 1055 || r.verge(x, y, 3) < 2.5) continue;
    const g = r.ground(x, y), s = steep(x, y); if (g === '~') continue;
    if (s < 25 && habitatElevation(x, y) > 1500) { gentle++; if (g === '^') shut++; }
    if (s > 40) { cliff++; if (g !== '^') open++; }
  }
  // 離群的小碎點不算崖，兩邊都留一點餘地
  expect(gentle).toBeGreaterThan(500); expect(shut / gentle).toBeLessThan(.01);
  expect(cliff).toBeGreaterThan(10); expect(open / cliff).toBeLessThan(.15);
  for (const line of r.roads.lines) for (const [x, y] of line) expect(r.ground(x, y)).not.toBe('^');
});
