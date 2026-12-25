/** 同一座標的風雨、草穗與動物共用一個時鐘。畫面離開時不留計時器。 */
import { roadY } from '../route.ts';

export type Detail = 'auto' | 'full' | 'low';
type Paint = CanvasRenderingContext2D;
interface Clock { last: number; time: number; late: number; low: boolean }
const clocks = new WeakMap<Paint, Clock>();
const { sin, cos, max, min, floor, ceil, PI } = Math;
const clamp = (n: number) => max(0, min(1, n));

/** 連續掉幀才降階，平穩較久才調回。換頁、暫停、讀圖後先接回前一刻。 */
export function frame(g: Paint, still: boolean, detail: Detail, now = performance.now()) {
  let c = clocks.get(g);
  if (!c) {
    c = { last: now, time: 0, late: 0, low: false };
    clocks.set(g, c);
  }
  const dt = now - c.last;
  c.last = now;
  if (!still && dt > 0 && dt < 180) {
    c.time += min(66, dt) / 1000;
    c.late = max(0, min(960, c.late + (dt > 32 ? dt : dt < 24 ? -dt / 3 : 0)));
    if (c.late > 720) c.low = true;
    if (c.late === 0) c.low = false;
  }
  return { time: still ? 0 : c.time, low: still || detail === 'low' || (detail === 'auto' && c.low) };
}

/** 光影與水氣由山線往海面推進。林裡是細雨，低地間歇雨，海灣雨絲向一側偏。 */
export function squall(r: number, x: number, t: number): number {
  const band = cos((x - 31 * t) / 593 - r * .73) + .33 * sin(x / 281 - t / 6);
  return clamp((band + .24) * .93) * [0, 1, 0, .66, .55][r]!;
}

export function drizzle(g: Paint, r: number, x: number, y: number, w: number, h: number, t: number, low: boolean) {
  const amount = squall(r, x + w / 2, t);
  if (amount < .01) return;
  g.save();
  g.globalAlpha = amount * .19;
  g.fillStyle = '#34445a';
  g.fillRect(x, y, w, h);
  const slant = r === 4 ? .52 : .18;
  g.strokeStyle = '#e1f3ff';
  const count = min(low ? 32 : 108, ceil(w * h / 2620));
  // 錯開兩層景深。雨滴投影在世界座標，鏡頭停下、回頭或移動時都同方向。
  for (const z of [0, 1]) {
    const speed = 287 + z * 129, len = 9 + z * 7, pw = w + 40, ph = h + 40;
    g.globalAlpha = amount * (.19 + z * .15);
    g.lineWidth = .78 + z * .32;
    g.beginPath();
    for (let i = z; i < count; i += 2) {
      const a = i * 4079.3 + speed * t * slant, b = i * i * 33.21 + speed * t;
      const u = a - floor((a - x + 20) / pw) * pw;
      const v = b - floor((b - y + 20) / ph) * ph;
      g.moveTo(u, v); g.lineTo(u + slant * len, v + len);
    }
    g.stroke();
  }
  // 水珠打在泥地上散開，兩側的樹冠不畫水圈。
  if (!low) {
    g.lineWidth = .8;
    for (let i = floor(x / 61); i <= ceil((x + w) / 61); i++) {
      const p = t * 1.35 + i * .713, f = p - floor(p);
      const u = i * 61 + 26 * sin(floor(p) * 17 + i);
      const v = roadY(r, u) + 26 * cos(floor(p) * 2.2);
      g.globalAlpha = (1 - f) * amount * .64;
      g.beginPath(); g.ellipse(u, v, 1 + f * 8, .6 + f * 2, 0, .4, 5.6); g.stroke();
    }
  }
  g.restore();
}

/** 高原借上升氣流盤旋的鷹。轉彎時內翼傾低，山風強時收攏翼尖。 */
export function soar(g: Paint, x: number, w: number, t: number, low: boolean) {
  const gap = 870;
  g.save();
  for (let i = floor((x - 230) / gap); i <= ceil((x + w + 230) / gap); i++) {
    const center = i * gap + 130, angle = i * 2.1 + t * .43;
    const u = center + cos(angle) * 126;
    if (u < x - 76 || u > x + w + 76) continue;
    const v = roadY(2, center) + sin(angle) * 71 - 61;
    const heading = Math.atan2(71 * cos(angle), -126 * sin(angle));
    for (const shadow of [true, false]) {
      if (low && shadow) continue;
      g.save();
      g.translate(u + (shadow ? 37 : 0), v + (shadow ? 65 : 0));
      g.rotate(heading);
      g.globalAlpha = shadow ? .21 : .91;
      const dark = shadow ? '#1f1d19' : '#412d20';
      g.fillStyle = dark;
      g.beginPath(); g.moveTo(-3, -2); g.lineTo(-10, -3); g.lineTo(-10, 3); g.lineTo(-3, 2);
      g.ellipse(1, 0, 8, 2.4, 0, 0, PI * 2); g.fill();
      if (!shadow) { g.fillStyle = '#baa081'; g.beginPath(); g.arc(6, 0, 2.1, 0, PI * 2); g.fill(); }
      for (const side of [-1, 1]) {
        g.save(); g.scale(1, side * (.84 + side * .11 + .07 * cos(angle * 3)));
        g.fillStyle = dark;
        g.beginPath(); g.moveTo(5, 0); g.quadraticCurveTo(8, 7, 1, 21);
        for (let n = 0; n < 4; n++) {
          g.lineTo(-n * 2, 16 - n); g.lineTo(-n * 2 - 2, 20 - n * 1.4);
        }
        g.lineTo(-4, 8); g.lineTo(-4, 0); g.fill();
        if (!shadow) {
          g.fillStyle = '#875434';
          g.beginPath(); g.moveTo(4, 1); g.lineTo(4, 12); g.lineTo(-3, 7); g.lineTo(-3, 1); g.fill();
        }
        g.restore();
      }
      g.restore();
    }
  }
  g.restore();
}

/** 蝶群沿林緣短飛，在濃雨帶收翅。避開主路正中央，保留隊伍輪廓。 */
export function butterflies(g: Paint, x: number, w: number, t: number, low: boolean) {
  g.save();
  for (let i = floor((x - 80) / 623); i <= ceil((x + w + 80) / 623); i++) {
    const u = i * 623 + 184 * sin(i * 12), rain = squall(1, u, t);
    if (u < x - 76 || u > x + w + 76 || rain >= .8) continue;
    const bank = i % 2 ? -1 : 1;
    for (let k = 0; k < (low ? 1 : 3); k++) {
      const phase = t + i * 4 + k * 15;
      const a = u + 36 * sin(phase * .78) + 21 * cos(phase * 2);
      const b = roadY(1, a) + bank * (86 + 21 * cos(phase * 1.2) + 6 * sin(phase * 4));
      const opening = .59 + .39 * sin(phase * 23);
      g.save();
      g.translate(a, b);
      g.globalAlpha = clamp((.8 - rain) * 4);
      g.rotate(1.2 * sin(phase));
      for (const s of [-1, 1]) {
        g.fillStyle = '#1e2931';
        g.beginPath(); g.ellipse(s * opening * 3, 0, opening * 3.2, 4.6, s * .42, 0, 2 * PI); g.fill();
        g.fillStyle = '#96ccdf';
        g.beginPath(); g.ellipse(s * opening * 3, 0, opening * 1.45, 3.2, s * .42, 0, 2 * PI); g.fill();
      }
      g.restore();
    }
  }
  g.restore();
}
