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
export interface Entrance { x: number; y: number; doorX: number; doorY: number }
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
    // 10–18 像素一塊，約 31–56 公分。每塊石板的縫隙、磨損、埋進土裡的深度不同。
    for (let j = 0; j + 1 < path.length; j++) {
      const t = j / (path.length - 1), p = path[j]!, q = path[j + 1]!;
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      for (let i = -3; i <= 3; ++i) {
        const n = sample(x + i, y + j, 11), wear = sample(i, j, x);
        const edge = Math.abs(i) / 3;
        if (wear < edge ** 3 * .79 || t + wear < .31) continue;
        const u = (n - .5) * 3, v = (i + (j % 2 ? .25 : -.25)) * 14;
        const long = 11 + wear * 5;
        g.globalAlpha = Math.min(.94, .45 + n * .51 + t * .3) * (1 - edge * .52) * Math.min(1, .22 + t * 3);
        g.beginPath(); g.moveTo(u - 4, v + 2); g.lineTo(u - 3, v - 4);
        g.lineTo(u + 3, v - 5); g.lineTo(u + 5, v + long - 8);
        g.lineTo(u + 2, v + long - 5); g.lineTo(u - 3, v + long - 6); g.closePath();
        g.fillStyle = colors[Math.floor(n * colors.length)]!;
        g.fill(); g.lineWidth = 1; g.strokeStyle = '#4233268a'; g.stroke();
        g.fillStyle = '#fff6d875'; g.fillRect(u - 2, v - 4, 5, 1);
      }
      g.restore();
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
