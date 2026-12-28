/** 墨線淡彩繪圖工具：與王國全圖同一套語彙（棕黑墨線、紙色底、右側陰影） */
export const INK = '#3a2817';
export const PAPER = '#ecdcb4';
export const RED = '#8f2d1b';
export const WASH = { grass: '#a9ad6a', path: '#dcc08a', water: '#9fb0a2', rock: '#a4917a', wood: '#b98f5a', stone: '#c9bb9c', leaf: '#8b9a55' };

export type Pt = readonly [number, number];

export class Ink {
  private seed: number;
  constructor(readonly g: CanvasRenderingContext2D, seed = 1) {
    this.seed = seed;
    g.lineCap = 'round';
    g.lineJoin = 'round';
  }
  rnd(a = 0, b = 1): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return a + (this.seed / 2147483647) * (b - a);
  }
  /** 手繪抖動的折線 */
  private trace(pts: readonly Pt[], wobble: number, close: boolean): void {
    const g = this.g;
    g.beginPath();
    const all = close ? [...pts, pts[0]!] : pts;
    all.forEach(([x, y], i) => {
      if (i === 0) return g.moveTo(x, y);
      const [px, py] = all[i - 1]!;
      const n = Math.max(1, Math.round(Math.hypot(x - px, y - py) / 18));
      for (let k = 1; k <= n; k++) {
        const end = k === n;
        g.lineTo(px + ((x - px) * k) / n + (end ? 0 : this.rnd(-wobble, wobble)), py + ((y - py) * k) / n + (end ? 0 : this.rnd(-wobble, wobble)));
      }
    });
    if (close) g.closePath();
  }
  line(pts: readonly Pt[], w = 1.6, color = INK, alpha = 1, wobble = 0.8): void {
    this.trace(pts, wobble, false);
    this.g.globalAlpha = alpha; this.g.strokeStyle = color; this.g.lineWidth = w; this.g.stroke(); this.g.globalAlpha = 1;
  }
  poly(pts: readonly Pt[], fill: string | null, w = 1.8, alpha = 1, wobble = 0.8): void {
    this.trace(pts, wobble, true);
    if (fill) { this.g.globalAlpha = alpha; this.g.fillStyle = fill; this.g.fill(); this.g.globalAlpha = 1; }
    if (w) { this.g.strokeStyle = INK; this.g.lineWidth = w; this.g.stroke(); }
  }
  /** 斜影線 */
  hatch(x: number, y: number, w: number, h: number, gap = 6, alpha = 0.5): void {
    for (let i = gap; i < w; i += gap) this.line([[x + i, y + this.rnd(0, h * 0.2)], [x + i - h * 0.25, y + h * this.rnd(0.6, 1)]], 0.9, INK, alpha, 0.3);
  }
  blot(x: number, y: number, r: number, color: string, alpha: number): void {
    const g = this.g, grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color); grad.addColorStop(0.6, color); grad.addColorStop(1, `${color}00`);
    g.globalAlpha = alpha; g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  }
}

/** 圓角方塊的外框。Safari 16 以前（停在 iOS 15 的 iPhone）沒有 roundRect，改用弧線接成一樣的形狀。直接叫會出錯，梨坡關的地面和幾種石牆就畫不出來 */
export function rounded(g: CanvasPath, x: number, y: number, w: number, h: number, r: number): void {
  if (typeof g.roundRect === 'function') return g.roundRect(x, y, w, h, r);
  const c = Math.min(r, w / 2, h / 2);
  g.moveTo(x + c, y); g.arcTo(x + w, y, x + w, y + h, c); g.arcTo(x + w, y + h, x, y + h, c); g.arcTo(x, y + h, x, y, c); g.arcTo(x, y, x + w, y, c); g.closePath();
}

/** 建立高解析畫布；draw 使用邏輯座標 */
export function canvas(w: number, h: number, scale: number, draw: (ink: Ink) => void, seed = 7): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = Math.ceil(w * scale); el.height = Math.ceil(h * scale);
  const g = el.getContext('2d')!;
  g.scale(scale, scale);
  draw(new Ink(g, seed));
  return el;
}
