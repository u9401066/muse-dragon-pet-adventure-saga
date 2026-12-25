/** 地面：草地、泥路、卵石、石板、水岸與室內地板。先畫可拼接的材質，再依格子剪出自然的邊緣，一層層疊上去 */
import type { Zone } from '../../content/schema.ts';
import { groundAt, TILE, tileAt } from '../../engine/map.ts';
import { canvas, Ink, INK, type Pt } from './ink.ts';

const T = TILE;
export type Material = 'snow' | 'grass' | 'dirt' | 'cobble' | 'flag' | 'water' | 'plank';
/** 材質圖；unit 為每一個邏輯像素對應的圖片像素 */
export interface Tile { img: CanvasImageSource; unit: number }
export type Tiles = (kind: Material) => Tile;

/** 128 × 128 可無縫拼接的材質：超出邊界的筆觸會從另一側接回來 */
export const drawMaterial = (kind: Material) => canvas(128, 128, 2, (ink) => {
  const g = ink.g, S = 128;
  const wrap = (x: number, y: number, r: number, fn: (x: number, y: number) => void) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) fn(x + dx, y + dy);
  };
  const base = { snow: '#e4e9ee', grass: '#979f5f', dirt: '#c2a06b', cobble: '#7d7461', flag: '#6f685a', water: '#7ea3a0', plank: '#6a4a2c' }[kind];
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const spots = (colors: string[], n: number, r: number, a: number) => { for (let i = 0; i < n; i++) { const c = colors[i % colors.length]!, rr = ink.rnd(r * 0.6, r); wrap(ink.rnd(0, S), ink.rnd(0, S), rr, (x, y) => ink.blot(x, y, rr, c, a)); } };
  const stones = (rows: number, wide: number, tones: string[], round: number) => {
    const h = S / rows, n = Math.round(S / wide), w = S / n;
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      const x = c * w + (r % 2) * w * 0.5 + ink.rnd(-1, 1), y = r * h + ink.rnd(-0.8, 0.8), tone = tones[Math.floor(ink.rnd(0, tones.length))]!, k = ink.rnd(0, w * 0.12), hi = ink.rnd(0.25, 0.5);
      wrap(x, y, w + 4, (a, b) => {
        g.fillStyle = tone; g.beginPath(); g.roundRect(a + 1, b + 1, w - 2 - k, h - 2, round); g.fill();
        g.strokeStyle = '#fff6da'; g.globalAlpha = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(a + round, b + 2); g.lineTo(a + w - k - round - 1, b + 2); g.stroke();
        g.strokeStyle = INK; g.globalAlpha = 0.45; g.lineWidth = 0.9; g.beginPath(); g.roundRect(a + 1, b + 1, w - 2 - k, h - 2, round); g.stroke(); g.globalAlpha = 1;
      });
    }
  };
  if (kind === 'snow') spots(['#f6f8fa', '#cfd8e2', '#eef2f5'], 20, 34, 0.4);
  else if (kind === 'grass') {
    spots(['#848f4c', '#a9ab6d', '#8c9856'], 18, 34, 0.35);
    for (let i = 0; i < 230; i++) { const x = ink.rnd(0, S), y = ink.rnd(0, S), l = ink.rnd(3, 6), lean = ink.rnd(-1.6, 1.6), c = i % 3 ? '#6f7b3d' : '#bfbf7d', a = ink.rnd(0.25, 0.55); wrap(x, y, 8, (p, q) => ink.line([[p, q], [p + lean, q - l]], 1, c, a, 0)); }
  } else if (kind === 'dirt') {
    spots(['#b18d58', '#d2b47f', '#bb9861'], 16, 30, 0.32);
    for (let i = 0; i < 90; i++) { const x = ink.rnd(0, S), y = ink.rnd(0, S), r = ink.rnd(0.5, 1.5), c = i % 3 ? '#8d6b41' : '#e6cf9f'; wrap(x, y, 3, (p, q) => { g.globalAlpha = 0.5; g.fillStyle = c; g.beginPath(); g.ellipse(p, q, r * 1.4, r, 0, 0, 7); g.fill(); g.globalAlpha = 1; }); }
  } else if (kind === 'cobble') stones(10, 14, ['#b3a88f', '#c0b59b', '#a59a83', '#b9ab8b'], 5);
  else if (kind === 'flag') { stones(5, 32, ['#a39a86', '#aea590', '#978e7b', '#a89d85'], 2.5); spots(['#5c5648', '#c8bfa6'], 8, 26, 0.12); }
  else if (kind === 'water') {
    spots(['#6b9294', '#94b5ab', '#75999a'], 16, 30, 0.3);
    for (let i = 0; i < 15; i++) { const x = ink.rnd(0, S), y = ink.rnd(0, S), w = ink.rnd(9, 20); wrap(x, y, 24, (p, q) => { g.strokeStyle = i % 3 ? '#c9dccd' : '#4f7577'; g.globalAlpha = 0.45; g.lineWidth = 1.1; g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + w / 2, q - 3.5, p + w, q); g.stroke(); g.globalAlpha = 1; }); }
  } else for (let r = 0; r < 8; r++) {
    const y = r * 16, tone = ['#9a7143', '#a57c4c', '#8f683d', '#a0764a'][r % 4]!, cut = ink.rnd(10, 118);
    g.fillStyle = tone; g.fillRect(0, y + 0.8, S, 14.6);
    g.fillStyle = '#f2d9a4'; g.globalAlpha = 0.22; g.fillRect(0, y + 1, S, 1.2); g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const yy = y + ink.rnd(4, 14); g.strokeStyle = '#5d3f22'; g.globalAlpha = 0.28; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(40, yy + 2, 88, yy - 2, S, yy); g.stroke(); g.globalAlpha = 1; }
    ink.line([[cut, y + 1], [cut, y + 15]], 1.4, '#3f2815', 0.85, 0); for (const d of [-4, 4]) { g.fillStyle = '#3f2815'; g.beginPath(); g.arc(cut + d, y + 8, 0.9, 0, 7); g.fill(); }
  }
}, 23);

type Has = (c: number, r: number) => boolean;
/** 把符合的格子連成一整塊，角落圓、邊緣毛 */
function region(ink: Ink, cols: number, rows: number, has: Has, grow: number, ragged: number): void {
  const g = ink.g, h = T / 2;
  g.fillStyle = '#000'; g.beginPath();
  const dot = (x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
  for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) {
    if (!has(c, r)) continue;
    const x = c * T + h, y = r * T + h, right = has(c + 1, r), down = has(c, r + 1);
    dot(x, y, h + grow);
    if (right) g.rect(x, y - h - grow, T, T + grow * 2);
    if (down) g.rect(x - h - grow, y, T + grow * 2, T);
    if (right && down && has(c + 1, r + 1)) g.rect(x, y, T, T);
    for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      if (has(c + dc, r + dr)) continue;
      for (let i = 0; i < 9; i++) { const k = ink.rnd(-h, h), r2 = ink.rnd(1.2, 1.2 + ragged * ink.rnd(0.3, 1)), e = h + grow - ink.rnd(0, r2); dot(x + (dc ? dc * e : k), y + (dr ? dr * e : k), r2); }
    }
  }
  g.fill();
  // 再從外側咬掉一些小缺口，邊緣才不會像一排雲
  g.globalCompositeOperation = 'destination-out'; g.beginPath();
  for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) if (has(c, r)) for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    if (has(c + dc, r + dr)) continue;
    for (let i = 0; i < 6; i++) { const k = ink.rnd(-h, h), r2 = ink.rnd(1, 1 + ragged * 0.55), e = h + grow + ink.rnd(-1, r2 * 0.8), x = c * T + h, y = r * T + h; dot(x + (dc ? dc * e : k), y + (dr ? dr * e : k), r2); }
  }
  g.fill(); g.globalCompositeOperation = 'source-over';
}

/** 用材質填滿一塊區域，再連同邊緣的影子貼到底圖 */
function lay(ink: Ink, w: number, h: number, scale: number, tile: Tile | string, shape: (i: Ink) => void, rim: string, blur: number): void {
  const layer = canvas(w, h, scale, (i) => {
    shape(i);
    i.g.globalCompositeOperation = 'source-in';
    if (typeof tile === 'string') i.g.fillStyle = tile;
    else { const p = i.g.createPattern(tile.img, 'repeat')!; p.setTransform(new DOMMatrix().scale(1 / tile.unit)); i.g.fillStyle = p; }
    i.g.fillRect(0, 0, w, h);
  }, 31);
  if (blur) {
    // 縮小再放大就是柔邊的影子，比 shadowBlur 省得多
    const soft = canvas(w, h, 1 / blur, (i) => { i.g.drawImage(layer, 0, 0, w, h); i.g.globalCompositeOperation = 'source-in'; i.g.fillStyle = rim; i.g.fillRect(0, 0, w, h); });
    ink.g.drawImage(soft, 0, 0, soft.width * blur, soft.height * blur);
  }
  ink.g.drawImage(layer, 0, 0, w, h);
  layer.width = 0; // 立刻還記憶體
}

const tuft = (ink: Ink, x: number, y: number, s = 1) => { for (let i = -2; i <= 2; i++) ink.line([[x + i * 1.7 * s, y], [x + i * 3.1 * s, y - (8 - Math.abs(i) * 1.6) * s]], 1.3, i % 2 ? '#56652c' : '#7b8a41', 0.95, 0.2); };
const pebble = (ink: Ink, x: number, y: number, r: number) => { const g = ink.g; g.fillStyle = INK; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(x + 1, y + r * 0.5, r * 1.3, r * 0.7, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#cfc2a2'; g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, 7); g.fill(); g.stroke(); };
const flower = (ink: Ink, x: number, y: number, c: string) => { ink.line([[x, y], [x, y - 6]], 1, '#56652c', 1, 0); const g = ink.g; g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i * 1.257; g.beginPath(); g.arc(x + Math.cos(a) * 1.9, y - 7 + Math.sin(a) * 1.9, 1.5, 0, 7); g.fill(); } g.fillStyle = '#e8c65a'; g.beginPath(); g.arc(x, y - 7, 1.2, 0, 7); g.fill(); };

/** 車轍：沿著一整段直路壓出來的凹痕 */
function ruts(ink: Ink, cols: number, rows: number, dirt: Has): void {
  const run = (n: number, m: number, at: (i: number, k: number) => Pt, has: (i: number, k: number) => boolean) => {
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      if (!has(i, k) || has(i, k - 1)) continue;
      let e = k; while (e < m && has(i, e)) e++;
      if (e - k < 5) continue;
      const pts: Pt[] = []; for (let j = k; j < e; j++) { const [x, y] = at(i, j); pts.push([x + ink.rnd(-3, 3), y + ink.rnd(-3, 3)]); }
      for (const [w, c, a, o] of [[6, '#a07b48', 0.45, 0], [2, '#7c5a32', 0.55, 1.4]] as const) {
        const g = ink.g, mid = (q: number): Pt => { const p = pts[Math.min(Math.max(q, 0), pts.length - 1)]!, n = pts[Math.min(q + 1, pts.length - 1)]!; return [(p[0] + n[0]) / 2 + o, (p[1] + n[1]) / 2 + o]; };
        g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt';
        // 兩端漸漸淡掉；遇到岔路時不會突然斷開
        for (let q = 1; q < pts.length - 1; q++) { const [x, y] = mid(q - 1), [u, v] = pts[q]!, [m, n] = mid(q); g.globalAlpha = a * Math.min(1, 0.35 * Math.min(q, pts.length - 1 - q)); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(u + o, v + o, m, n); g.stroke(); }
        g.globalAlpha = 1; g.lineCap = 'round';
      }
    }
  };
  const h = T / 2;
  run(cols, rows, (c, r) => [c * T + h, r * T + h], (c, r) => dirt(c, r));
  run(rows, cols, (r, c) => [c * T + h, r * T + h], (r, c) => dirt(c, r));
}

/** 戶外地面。rows 可以多畫幾列，讓道路與樹林延伸到操作鈕底下 */
export function drawGround(zone: Zone, rows: number, scale: number, tiles: Tiles): HTMLCanvasElement {
  const cols = zone.rows[0]!.length, W = cols * T, H = rows * T;
  const is = (...kinds: string[]): Has => (c, r) => kinds.includes(groundAt(zone, c, r));
  const cell = (c: number, r: number) => tileAt(zone, Math.min(Math.max(c, 0), cols - 1), Math.min(Math.max(r, 0), zone.rows.length - 1));
  return canvas(W, H, scale, (ink) => {
    const g = ink.g, each = (has: Has, fn: (x: number, y: number, c: number, r: number) => void) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (has(c, r)) fn(c * T, r * T, c, r); };
    const snowy = zone.ground === 'snow';
    lay(ink, W, H, scale, tiles(snowy ? 'snow' : 'grass'), (i) => i.g.fillRect(0, 0, W, H), '', 0);
    for (let i = 0; i < 60; i++) ink.blot(ink.rnd(0, W), ink.rnd(0, H), ink.rnd(50, 130), snowy ? '#9fb0c4' : i % 2 ? '#6f7d3f' : '#cdbf7f', ink.rnd(0.08, 0.2)); // 打散重複感
    lay(ink, W, H, scale, '#85795f', (i) => region(i, cols, rows, is('rock'), 4, 9), '#3a2817aa', 7);
    if (zone.rows.some((r) => r.includes('~'))) {
      lay(ink, W, H, scale, '#947c52', (i) => region(i, cols, rows, is('water'), 9, 8), '#4b3a1e88', 5);
      lay(ink, W, H, scale, '#5a4728', (i) => region(i, cols, rows, is('water'), 1, 5), '', 0);
      // 水面往南挪一點，北岸就露出一截土壁
      lay(ink, W, H, scale, tiles('water'), (i) => { i.g.translate(0, 7); region(i, cols, rows, is('water'), 0, 4); i.g.translate(0, -7); }, '#2f3f3a', 3);
    }
    lay(ink, W, H, scale, tiles('dirt'), (i) => region(i, cols, rows, (c, r) => is('dirt', 'cobble')(c, r), 3, 8), '#5a4a22bb', 5);
    ruts(ink, cols, rows, is('dirt'));
    lay(ink, W, H, scale, tiles('cobble'), (i) => region(i, cols, rows, is('cobble'), -2, 9), '#4a3a22cc', 3);
    lay(ink, W, H, scale, tiles('flag'), (i) => region(i, cols, rows, is('flag'), 4, 3), '#2b2015cc', 6);
    // 水岸：北岸看得到土壁；河邊有蘆葦與睡蓮，海面只有細浪，崖外是一團團雲霧
    each(is('water'), (x, y, c, r) => {
      const wet = is('water');
      if (zone.water === 'mist') { ink.blot(x + T / 2, y + T / 2, 44, '#dfe6ea', 0.9); ink.blot(x + ink.rnd(0, T), y + ink.rnd(0, T), ink.rnd(30, 58), ink.rnd() < 0.5 ? '#f4f6f6' : '#b9c6cf', 0.45); return; }
      if (!wet(c, r - 1)) for (let i = 0; i < 5; i++) { const a = x + ink.rnd(0, T); ink.line([[a, y], [a + ink.rnd(-2, 2), y + 6]], 1.1, i % 2 ? INK : '#a58a5a', 0.45, 0.2); }
      if (cell(c, r) === 'B') return;
      if (zone.water === 'sea') { if (ink.rnd() < 0.45) { const a = x + ink.rnd(4, 20), b = y + ink.rnd(12, T - 6), w = ink.rnd(12, 26); ink.line([[a, b], [a + w / 2, b - 2.5], [a + w, b]], 1.4, '#e8f0ea', 0.55, 0.2); } return; }
      const bank = !wet(c, r - 1) ? y + 11 : !wet(c, r + 1) ? y + T + 5 : null;
      if (bank !== null && ink.rnd() < 0.5) { const a = x + ink.rnd(6, T - 6); for (let i = 0; i < 5; i++) { const b = a + i * 3 - 6, tall = ink.rnd(12, 21); ink.line([[b, bank], [b + ink.rnd(-3, 3), bank - tall]], 1.5, '#5f6d33', 1, 0.3); if (i % 2) ink.line([[b, bank - tall + 1], [b, bank - tall + 7]], 3, '#7a4f2a', 1, 0); } }
      else if (ink.rnd() < 0.2) for (let i = 0; i < 3; i++) { const a = x + ink.rnd(8, T - 8), b = y + ink.rnd(14, T - 10); g.fillStyle = '#7f9651'; g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.ellipse(a, b, 5.5, 3.2, 0, 0.35, 6); g.lineTo(a, b); g.closePath(); g.fill(); g.stroke(); }
    });
    // 木橋：石墩、橋板、扶手
    each((c, r) => cell(c, r) === 'B', (x, y, c, r) => {
      const first = cell(c, r - 1) !== 'B', last = cell(c, r + 1) !== 'B', top = first ? y - 8 : y, bottom = y + T + (last ? 8 : 0);
      for (let yy = top; yy < bottom - 1; yy += 9) { g.fillStyle = ['#a97f4e', '#b58b58', '#9e7445', '#ad8452'][Math.round(yy / 9) % 4]!; g.fillRect(x, yy, T, 8.6); ink.line([[x, yy + 8.6], [x + T, yy + 8.6]], 1.3, INK, 0.75, 0.3); ink.line([[x + ink.rnd(2, 20), yy + 4], [x + ink.rnd(24, 46), yy + 4]], 0.8, '#5d3f22', 0.4, 0.4); }
      for (const [side, px] of [[cell(c - 1, r) !== 'B', x + 3], [cell(c + 1, r) !== 'B', x + T - 3]] as const) {
        if (!side) continue;
        ink.line([[px, top], [px, bottom]], 6, '#4a3018', 1, 0.4); ink.line([[px - 1, top], [px - 1, bottom]], 2.4, '#b08a58', 1, 0.4);
        for (const py of [top + 2, bottom - 4]) { g.fillStyle = '#7d5a35'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(px - 5, py - 9, 10, 13, 2); g.fill(); g.stroke(); }
      }
    });
    // 建築與樹在地上的影子：光從左上來
    const shadow = (x: number, y: number, rx: number, ry: number, a: number) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); ink.blot(0, 0, rx, '#2a2410', a); g.restore(); };
    for (const o of zone.objects) if (o.kind === 'building') { const [w, h] = o.size ?? [1, 1]; shadow((o.at[0] + w / 2) * T + 14, (o.at[1] + h) * T - 4, w * T * 0.66, 34, 0.5); shadow((o.at[0] + w) * T + 8, (o.at[1] + h) * T - 18, 40, 42, 0.32); }
    each((c, r) => cell(c, r) === 'T', (x, y) => shadow(x + T / 2 + 9, y + T - 5, 46, 17, 0.5));
    // 草叢蓋過路緣，花草只長在草地
    const road = is('dirt', 'cobble');
    each(is('grass'), (x, y, c, r) => {
      if (cell(c, r) === 'H') return;
      if (snowy) { if (ink.rnd() < 0.16) tuft(ink, x + ink.rnd(8, T - 8), y + ink.rnd(12, T - 6), ink.rnd(0.6, 0.9)); return; }
      for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) if (road(c + dc, r + dr)) for (let i = 0; i < 2; i++) { const k = ink.rnd(4, T - 4), e = ink.rnd(-1, 6); tuft(ink, dc ? x + (dc > 0 ? T - e : e) : x + k, dr ? y + (dr > 0 ? T - e : e + 5) : y + k, ink.rnd(0.7, 1)); }
      const p = ink.rnd(), a = x + ink.rnd(8, T - 8), b = y + ink.rnd(12, T - 6);
      if (p < 0.34) tuft(ink, a, b, ink.rnd(0.8, 1.25));
      else if (p < 0.5 && zone.term === 'winter') { tuft(ink, a, b, 0.7); pebble(ink, a + 9, b + 2, 2); }
      else if (p < 0.5) { const tone = ['#b8412c', '#f3ead0', '#5b73a4', '#d9a53a'][Math.floor(ink.rnd(0, 4))]!; for (let i = 0; i < 4; i++) flower(ink, a + ink.rnd(-11, 11), b + ink.rnd(-7, 7), tone); }
      else if (p < 0.6) { pebble(ink, a, b, ink.rnd(2.5, 4.5)); pebble(ink, a + 8, b + 3, 2); }
    });
    each(is('dirt'), (x, y) => { if (ink.rnd() < 0.5) pebble(ink, x + ink.rnd(6, T - 6), y + ink.rnd(6, T - 6), ink.rnd(1.2, 2.8)); });
  }, 11);
}

/** 室內：石牆、木樑、拱窗與地板。牆的正面只畫在看得到地板的那一側 */
export function drawRoom(zone: Zone, scale: number, tiles: Tiles): HTMLCanvasElement {
  const cols = zone.rows[0]!.length, rows = zone.rows.length, W = cols * T, H = rows * T;
  const at = (c: number, r: number) => tileAt(zone, c, r), floor = (c: number, r: number) => '_:D'.includes(zone.rows[r]?.[c] ?? 'W');
  return canvas(W, H, scale, (ink) => {
    const g = ink.g, pattern = (kind: Material) => { const t = tiles(kind), p = g.createPattern(t.img, 'repeat')!; p.setTransform(new DOMMatrix().scale(1 / t.unit)); return p; };
    const wood = pattern('plank'), stone = pattern('flag');
    g.fillStyle = '#17110c'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (floor(c, r)) { g.fillStyle = at(c, r) === '_' ? wood : stone; g.fillRect(c * T, r * T, T, T); }
    let l = cols, right = 0, top = rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (floor(c, r) && at(c, r) !== 'D') { l = Math.min(l, c); right = Math.max(right, c + 1); top = Math.min(top, r); }
    const x0 = l * T, x1 = right * T, y1 = top * T, y0 = y1 - 92, dug = zone.rows.every((row) => !row.includes('_'));
    // 後牆：下半石砌，上半灰泥與木樑；地窖整面都是石頭
    g.fillStyle = dug ? '#7d7565' : '#cdb88c'; g.fillRect(x0, y0, x1 - x0, 92);
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, 92); g.clip(); for (let i = 0; i < 26; i++) ink.blot(ink.rnd(x0, x1), ink.rnd(y0, y1), ink.rnd(14, 34), i % 2 ? '#6d5a3a' : '#efe0b8', 0.12); g.restore();
    const course = dug ? y0 : y1 - 34;
    for (let y = course, k = 0; y < y1; y += 11.4, k++) for (let x = x0 - (k % 2) * 13; x < x1;) { const w = ink.rnd(19, 33), a = Math.max(x, x0), b = Math.min(x + w, x1); if (b - a > 3) { g.fillStyle = ['#8f8672', '#9d947e', '#857c69', '#a59b83'][Math.floor(ink.rnd(0, 4))]!; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.roundRect(a + 0.6, y + 0.6, b - a - 1.2, 10.4, 2.5); g.fill(); g.stroke(); } x += w; }
    const beam = (a: number, b: number, w: number, h: number) => { g.fillStyle = '#5a3c21'; g.strokeStyle = INK; g.lineWidth = 1.5; g.fillRect(a, b, w, h); g.strokeRect(a, b, w, h); g.fillStyle = '#d9ad6d'; g.globalAlpha = 0.25; g.fillRect(a + 1, b + 1, w > h ? w - 2 : 2, w > h ? 2 : h - 2); g.globalAlpha = 1; };
    if (!dug) {
      for (let c = l; c <= right; c += 2) beam(Math.min(c * T, x1 - 8) - (c === l ? 0 : 4), y0, 8, 58);
      beam(x0, course - 6, x1 - x0, 7);
      // 拱窗：外面的天光。前面擺著高家具的位置不開窗
      const tall = zone.objects.filter((o) => o.at[1] === top), free = (x: number) => !tall.some((o) => x > o.at[0] * T - 26 && x < (o.at[0] + (o.size?.[0] ?? 1)) * T + 26);
      for (let c = l + 1, last = -9; c < right; c++) {
        const cx = c * T + ((c - l) % 2 ? 0 : T), w = 15, b = course - 12;
        if ((c - l) % 2 === 0 || c - last < 3 || !free(cx)) continue;
        last = c;
        const arch = (e: number) => { g.beginPath(); g.moveTo(cx - w - e, b + e); g.lineTo(cx - w - e, b - 20); g.quadraticCurveTo(cx - w - e, b - 36 - e, cx, b - 41 - e); g.quadraticCurveTo(cx + w + e, b - 36 - e, cx + w + e, b - 20); g.lineTo(cx + w + e, b + e); g.closePath(); };
        arch(4); g.fillStyle = '#8f8672'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
        arch(0); const sky = g.createLinearGradient(0, b - 40, 0, b); sky.addColorStop(0, '#9fb6c4'); sky.addColorStop(1, '#f0dfae'); g.fillStyle = sky; g.fill(); g.stroke();
        g.save(); arch(0); g.clip(); for (let i = -4; i < 5; i++) { ink.line([[cx + i * 9 - 20, b + 2], [cx + i * 9 + 24, b - 44]], 0.9, INK, 0.65, 0); ink.line([[cx + i * 9 + 20, b + 2], [cx + i * 9 - 24, b - 44]], 0.9, INK, 0.65, 0); } g.restore();
        // 灑在地板上的光
        g.fillStyle = '#ffe9b0'; g.globalAlpha = 0.2; g.beginPath(); g.moveTo(cx - 13, y1 + 4); g.lineTo(cx + 15, y1 + 4); g.lineTo(cx + 44, y1 + 92); g.lineTo(cx + 2, y1 + 92); g.fill(); g.globalAlpha = 1;
      }
    }
    beam(x0 - 6, y0 - 6, x1 - x0 + 12, 9);
    // 牆腳與兩側的陰影，讓房間有深度
    const dim = (a: number, b: number, w: number, h: number, dx: number, dy: number) => { const s = g.createLinearGradient(a, b, a + dx, b + dy); s.addColorStop(0, '#120b06b0'); s.addColorStop(1, '#120b0600'); g.fillStyle = s; g.fillRect(a, b, w, h); };
    dim(x0, y1, x1 - x0, 30, 0, 30); dim(x0, y1, 34, H, 34, 0); g.save(); g.beginPath(); g.rect(0, y1, x1, H); g.clip(); dim(x1, y1, -34, H, -34, 0); g.restore();
    // 剖開的牆頂與門口
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * T, y = r * T;
      if (at(c, r) === 'D') {
        dim(x, y + T, T, -T, 0, -T); g.fillStyle = '#ffe9b0'; g.globalAlpha = 0.35; g.fillRect(x + 6, y + 8, T - 12, T - 8); g.globalAlpha = 1;
        for (const px of [x - 4, x + T - 4]) beam(px, y - 10, 8, T + 10);
      } else if (!floor(c, r) && y >= y1) {
        // 牆的剖面：外側一圈切開的石塊
        const cut = (a: number, b: number, w: number, h: number) => { g.fillStyle = ['#574d3d', '#62573f', '#50473a'][Math.floor(ink.rnd(0, 3))]!; g.strokeStyle = '#120b06'; g.lineWidth = 1.4; g.fillRect(a, b, w, h); g.strokeRect(a, b, w, h); };
        for (let i = 0; i < 2; i++) { if (floor(c + 1, r)) cut(x + T - 13, y + i * 24, 13, 24); if (floor(c - 1, r)) cut(x, y + i * 24, 13, 24); if (floor(c, r - 1)) cut(x + i * 24, y, 24, 14); }
      }
    }
  }, 17);
}
