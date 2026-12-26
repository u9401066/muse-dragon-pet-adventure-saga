import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { TILE, tileAt, reachable } from '../../../src/engine/map.ts';

type Site = { x: number; y: number; score: number };
type Rect = { l: number; t: number; r: number; b: number };

function exclusions(zone: Zone) {
  const keep: Rect[] = [];
  function reserve([c, r]: Zone['spawn'], dx: number, up: number, down: number) {
    const x = (c + .5) * TILE, y = (r + 1) * TILE;
    keep.push({ l: x - dx, t: y - up, r: x + dx, b: y + down });
  }
  reserve(zone.spawn, 56, 88, 38);
  reserve(zone.lamp, 18, 64, 4);
  for (const exit of zone.exits ?? []) reserve(exit.at, 52, 88, 36);
  for (const o of zone.objects as ZoneObject[]) {
    const [c, r] = o.at, [w, h] = o.size ?? [1, 1];
    const base = (r + h) * TILE;
    if (o.kind === 'building') {
      // 磨坊門柱和木梯也可能立在平地上，不一定標成 H。
      if (tileAt(zone, c, r) !== 'H') keep.push({ l: c*TILE, t: r*TILE, r: (c+w)*TILE, b: base });
      if (o.door) reserve(o.door.at, 38, 68, 60);
    } else if (o.kind === 'foe') {
      // 對手能離開原位，左右各走 52、上下各走 34。
      reserve(o.at, 80, 100, 40);
    } else {
      keep.push({ l: c * TILE, t: base - Math.max(h * TILE, 64), r: (c + w) * TILE, b: base + 6 });
    }
    for (const t of o.left ?? []) if (t.sprite) reserve([t.at?.[0] ?? c, r + h - 1], 24, 52, 5);
    // 巡邏有斜向路段，依整段範圍留空，包含從最後一站回家的路。
    if (o.path) {
      const stops = [o.at, ...o.path];
      const xs = stops.map(p => p[0]), ys = stops.map(p => p[1]);
      keep.push({ l: Math.min(...xs) * TILE, t: Math.min(...ys) * TILE - 20,
        r: (Math.max(...xs) + 1) * TILE, b: (Math.max(...ys) + 1) * TILE + 4 });
    }
  }
  return keep;
}

/** 傳入未篩選的戶外地圖（可附加支線的戶外物件）。前後兩幕共用同一批位置。
 * 回傳世界座標的底邊中心，樹與山壁深度用 y + 1，其他用 y - 2。只供布景，不改碰撞或尋路。 */
export function sites(zone: Zone, width: number, height: number): Site[] {
  if (!(width > 0 && height > 0 && Number.isFinite(width + height))) return [];
  const rows = zone.rows.length, cols = zone.rows[0]!.length;
  const keep = exclusions(zone);
  const seen = reachable(zone);
  const free = (c: number, r: number) => seen.has(c + ',' + r);
  const out: Site[] = [];
  const half = width / 2;

  function add(x: number, y: number, score: number) {
    if (x < half || x + half > cols * TILE || y < height ||
        keep.some(o => o.l < x + half && o.r > x - half && o.t < y && o.b > y - height)) return;
    out.push({ x, y, score: score + (x * 17 + y * 31) % 11 });
  }

  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const tile = tileAt(zone, c, r);
    // 只用面南的牆腳，讓物件背靠外牆、正面看得到。貼齊牆內一像素，
    // 即使下面是一格寬的巷子也不侵入巷口。門的範圍由 exclusions 扣掉。
    if ('H#T'.includes(tile) && free(c, r + 1)) {
      for (const offset of [0, 12, 24, 36]) {
        const x = c * TILE + offset;
        const left = Math.floor((x - half) / TILE), right = Math.ceil((x + half) / TILE);
        let clear = true;
        for (let i = left; i < right; i++) {
          if (tileAt(zone, i, r) !== tile || !free(i, r + 1) || tileAt(zone, i, r + 1) === 'B') clear = false;
          if (height > TILE - 1 && '=B:'.includes(tileAt(zone, i, r - 1))) clear = false;
        }
        if (clear) add(x, (r + 1) * TILE - 1, tile === 'H' ? 88 : 68);
      }
      continue;
    }
    if (tile !== '.' || !free(c, r)) continue;
    // 兩側不通的瓶頸、道路內角及橋頭都留給隊伍。
    const around = [tileAt(zone, c, r-1), tileAt(zone, c-1, r), tileAt(zone, c+1, r), tileAt(zone, c, r+1)];
    const sides = +free(c, r-1) + +free(c-1, r) + +free(c+1, r) + +free(c, r+1);
    if (sides < 3 || around.includes('B') || around.filter(s => '=:'.includes(s)).length > 1) continue;
    for (const offset of [0, 24]) for (const base of [14, 36]) {
      const x = c * TILE + offset, y = r * TILE + base;
      const l = x - half, right = x + half, t = y - height;
      if (l < 0 || right > cols * TILE || t < 0) continue;
      // 前方留一格視野，往上檢查整片輪廓，別遮住後方路上的人。
      let clear = true;
      for (let i = Math.floor(l / TILE); i < Math.ceil(right / TILE); i++) {
        if (tileAt(zone, i, r) !== '.' || !free(i, r) || !'.~'.includes(tileAt(zone, i, r+1))) clear = false;
        for (let j = Math.floor(t / TILE); j < r; j++) if ('=B:'.includes(tileAt(zone, i, j))) clear = false;
      }
      if (!clear) continue;
      const score = around.includes('H') ? 94 : around.includes('~') ? 90 : around.includes('T') ? 80
        : around.includes('#') ? 78 : around.includes('=') ? 60 : 42;
      add(x, y, score);
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
