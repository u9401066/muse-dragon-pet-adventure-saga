import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';

// 雪地的灰板岩、林間苔石、沙地砂岩、草原褐石、海港玄武岩、王畿石灰岩。
const paving = [
  ['#949796', '#abaeab', '#cbc7be', '#a3a2a1'],
  ['#7e7960', '#a49a7c', '#99967a', '#84765c'],
  ['#b18b60', '#c9a981', '#d2ae7c', '#9b7d5c'],
  ['#9a7457', '#bc9c77', '#c9a376', '#967256'],
  ['#736961', '#968878', '#afa293', '#857c73'],
  ['#a48b70', '#bda98f', '#c7b291', '#967e65'],
];

/** 城前鋪面順著既有道路收邊。石板和磨損烘進地磚，不增加每幀物件。 */
export interface Entrance { x: number; y: number; doorX: number; doorY: number; base?: { x: number; y: number; width: number } }
export function court(g: CanvasRenderingContext2D, { x, y, doorX, doorY }: Entrance, realm: Realm) {
  const dry = (a: number, b: number) => realm.dryLand(a / SCALE, b / SCALE, .24);
  if (!dry(x, y)) return;
  const royal = x === realm.k.center.at[0] * SCALE && y === realm.k.center.at[1] * SCALE;
  g.save();
  g.translate(x, y);
  if (royal) {
    // 沿王城門前廣場的八方石紋，接到各條大道，不在路面上加路障。
    g.scale(1, .68);
    g.fillStyle = '#543c2c89';
    g.beginPath(); g.arc(0, 0, 153, 0, Math.PI * 2); g.fill();
    const colors = ['#96755a', '#c5aa82', '#ac9071', '#b69c79', '#bfa583'];
    for (let row = 0; row < 8; row++) {
      const n = (row + 1) * 6, arc = 2 * Math.PI / n;
      for (let i = 0; i < n; i++) {
        const a = (i + .5 * (row % 2)) * arc;
        g.beginPath();
        g.arc(0, 0, row * 19, a, a + arc);
        g.arc(0, 0, row * 19 + 19, a + arc, a, true);
        g.closePath();
        g.fillStyle = colors[Math.floor(5 * sample(row, i, 16))]!;
        g.fill(); g.lineWidth = 1; g.strokeStyle = '#4b311f89'; g.stroke();
      }
    }
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      const tip = i % 2 ? 114 : 78;
      for (const side of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(14 * side, 32); g.lineTo(0, tip); g.closePath();
        g.fillStyle = side < 0 ? '#ecd196ad' : '#704025bb';
        g.fill(); g.stroke();
      }
    }
    g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.fillStyle = '#b48142'; g.fill(); g.stroke();
  } else {
    const dx = doorX - x, dy = doorY - y;
    if (dy > 0 || Math.hypot(dx, dy) > 390) { g.restore(); return; }
    // 門口到大道用緩彎的小徑，避免每個村莊都貼同一片橢圓廣場。
    const colors = paving[realm.biomeAt(x / SCALE, y / SCALE, .5)]!;
    const dirt = colors[1]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
    const bend = Math.min(76, Math.max(28, -dy * .65));
    const point = (t: number) => ({ x: dx * (2 * t - t * t), y: dy * t + bend * t * (1 - t) });
    // 等弧長取樣，讓石縫不會在轉彎處擠成一團，材料與附近的地表相近。
    const path = [point(0)];
    for (let j = 1; j <= steps; j++) {
      const p = point(j / steps), last = path.at(-1)!;
      if (!dry(x + p.x, y + p.y)) { g.restore(); return; }
      if (Math.hypot(p.x - last.x, p.y - last.y) >= 9) path.push(p);
    }
    for (const p of path) {
      const earth = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 51);
      earth.addColorStop(0, dirt + '99'); earth.addColorStop(.55, dirt + '56'); earth.addColorStop(1, dirt + '00');
      g.fillStyle = earth; g.fillRect(p.x - 51, p.y - 51, 102, 102);
    }
    // 依世界座標砌石，不隨轉角放射旋轉。每排錯開半磚，往土路逐漸磨散。
    const lo = Math.min(0, dx) - 56, hi = Math.max(0, dx) + 56;
    for (let row = Math.floor((dy - 10) / 8); row <= 6; row++) {
      for (let col = Math.floor(lo / 15); col * 15 < hi; col++) {
        const noise = (seed: number) => sample(x + col, y + row, seed);
        const u = col * 15 + (row & 1) * 7 + noise(1) * 3, v = row * 8 + noise(2) * 2;
        let best = Infinity, along = 0;
        for (let j = 0; j < path.length; j++) {
          const p = path[j]!, d = (p.x - u) ** 2 + (p.y - v) ** 2;
          if (d < best) { best = d; along = j / Math.max(1, path.length - 1); }
        }
        const wear = Math.sqrt(best) / 43 + (1 - along) * .48;
        if (wear + .52 * noise(3) > 1.12 || !dry(x + u, y + v)) continue;
        const w = 4.5 + noise(4) * 2.7;
        g.globalAlpha = Math.min(.97, 1.1 - .76 * wear);
        g.beginPath(); g.moveTo(u - w, v - 2); g.lineTo(u + w - 2, v - 3);
        g.lineTo(u + w, v); g.lineTo(u + w - 1, v + 3);
        g.lineTo(u - w + 2, v + 3); g.lineTo(u - w, v + 1); g.closePath();
        g.fillStyle = colors[Math.floor(noise(5) * colors.length)]!;
        g.fill(); g.lineWidth = 1; g.strokeStyle = '#392b20ac'; g.stroke();
        g.fillStyle = '#fff6d899'; g.fillRect(u - w + 1, v - 2, w * 1.45, 1);
      }
    }
  }
  g.restore();
}

/** 湖上原本能走的路仍是同一條，橫木與繫繩跟著路線轉向。 */
export function jetty(g: CanvasRenderingContext2D, x: number, y: number, n: number, angle: number) {
  const tone = sample(n, 422, 29);
  g.save(); g.translate(x, y); g.rotate(angle);
  g.fillStyle = '#392c23'; g.fillRect(-8, -42, 16, 85);
  g.fillStyle = ['#876344', '#917356', '#a47c51', '#ab8963'][Math.floor(4 * tone)]!;
  g.fillRect(-6, -41, 11.5, 82);
  g.fillStyle = '#f3d19796'; g.fillRect(-6, -41, 1.2, 81);
  for (let k = 0; k < 5; ++k) {
    const u = sample(n, k, 92), v = sample(n, k, 39);
    g.fillStyle = k % 2 ? '#fae7b033' : '#43291b48';
    g.fillRect(-5 + 10 * u, -38 + 45 * v, .8, 10 + v * 25);
  }
  for (const sign of [-1, 1]) {
    const edge = 39 * sign;
    g.fillStyle = '#322010b3'; g.fillRect(-1.3, edge * .84, 2.6, 2.6);
    g.fillRect(-6, edge - 2, 12, 5);
    g.fillStyle = '#e5bc81'; g.fillRect(-6, edge - 2, 12, 1.5);
    if (n % 6 === 0) {
      g.fillStyle = '#402e1c'; g.beginPath(); g.arc(0, edge, 6.4, 0, 2 * Math.PI); g.fill();
      g.fillStyle = '#c59a62'; g.beginPath(); g.arc(-1, edge - 1, 4.8, 0, 2 * Math.PI); g.fill();
    }
  }
  g.restore();
}
