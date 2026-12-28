/**
 * 大塊地面切成幾張畫布（docs/world-scale.md 第五節）。單張太大，手機會縮小或畫不出來。
 * 畫的人照樣拿到一支筆：每一筆同時落在每一塊上，各塊只差整數像素的位移，
 * 亂數、材質與抗鋸齒都一樣，所以接縫看不出來。相鄰兩塊另外重疊幾個像素，縮放時不會露出底色。
 */
import { Ink } from './ink.ts';

/** 一塊在整張地面裡的位置，單位是像素 */
export interface Part { x: number; y: number; w: number; h: number }
/** 能拿來畫地面的紙：一張畫布，或切成幾塊的 Board */
export interface Sheetlike { width: number; readonly height: number; getContext(kind: '2d'): CanvasRenderingContext2D | null; /** 這一小塊落不落在紙上；單位是像素。沒有這一項就當作都在 */ holds?(x: number, y: number, w: number, h: number): boolean }

/** 一塊的邊長上限。4096 的顯示晶片也留著一半餘裕 */
const LONGEST = 2600, LAP = 4;
/** cell 是一格幾個像素；只在格線上切 */
export function cut(cols: number, rows: number, cell: number): Part[] {
  const line = (n: number) => {
    const pieces = Math.ceil(n * cell / LONGEST), step = Math.ceil(n / pieces);
    return Array.from({ length: pieces }, (_, i) => { const from = i * step * cell - (i ? LAP : 0); return [from, Math.min(n, (i + 1) * step) * cell - from] as const; });
  };
  return line(rows).flatMap(([y, h]) => line(cols).map(([x, w]) => ({ x, y, w, h })));
}

type Brush = CanvasRenderingContext2D & Record<string, unknown>;
/** 一支筆畫在好幾張紙上 */
function fan(brushes: Brush[], parts: readonly Part[]): CanvasRenderingContext2D {
  const first = brushes[0]!, out: Record<string, unknown> = {};
  for (const name in first) {
    const value = first[name];
    if (typeof value === 'function') {
      out[name] = /^(create|measure|is|get)/.test(name) ? value.bind(first)
        : (...args: unknown[]) => { for (const b of brushes) (b[name] as (...a: unknown[]) => void)(...args); };
    } else Object.defineProperty(out, name, { get: () => first[name], set: (v: unknown) => { for (const b of brushes) (b as Record<string, unknown>)[name] = v; } });
  }
  out.setTransform = (a: number, b: number, c: number, d: number, e: number, f: number) => brushes.forEach((g, i) => g.setTransform(a, b, c, d, e - parts[i]!.x, f - parts[i]!.y));
  // 貼圖最多，落在別塊的就不送出去，省下重複的工
  out.drawImage = (...args: unknown[]) => {
    const [img, ...n] = args as [{ width: number; height: number }, ...number[]], m = first.getTransform();
    const [x, y, w, h] = n.length === 8 ? n.slice(4) as [number, number, number, number] : [n[0]!, n[1]!, n[2] ?? img.width, n[3] ?? img.height];
    const cx = m.a * (x + w / 2) + m.c * (y + h / 2) + m.e + parts[0]!.x, cy = m.b * (x + w / 2) + m.d * (y + h / 2) + m.f + parts[0]!.y;
    const rx = (Math.abs(m.a * w) + Math.abs(m.c * h)) / 2 + 2, ry = (Math.abs(m.b * w) + Math.abs(m.d * h)) / 2 + 2;
    brushes.forEach((g, i) => { const p = parts[i]!; if (cx + rx > p.x && cx - rx < p.x + p.w && cy + ry > p.y && cy - ry < p.y + p.h) (g.drawImage as (...a: unknown[]) => void)(...args); });
  };
  return out as unknown as CanvasRenderingContext2D;
}

export class Board implements Sheetlike {
  readonly sheets: HTMLCanvasElement[];
  private pen: CanvasRenderingContext2D;
  readonly height: number;
  private wide: number;
  private readonly mine: readonly Part[];
  /** only：只畫其中一塊。寬高照樣是整片地面的，畫的人要靠它算出南邊還有幾列 */
  constructor(readonly parts: readonly Part[], only?: number) {
    this.wide = Math.max(...parts.map((p) => p.x + p.w));
    this.height = Math.max(...parts.map((p) => p.y + p.h));
    const mine = this.mine = only === undefined ? parts : [parts[only]!];
    this.sheets = mine.map((p) => { const el = document.createElement('canvas'); el.width = p.w; el.height = p.h; return el; });
    this.pen = fan(this.sheets.map((el) => el.getContext('2d') as Brush), mine);
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
  }
  get width(): number { return this.wide; }
  /** 和畫布一樣，寬度設成 0 就把記憶體還回去 */
  set width(n: number) { this.wide = n; if (!n) for (const el of this.sheets) el.width = 0; }
  getContext(_kind: '2d'): CanvasRenderingContext2D { return this.pen; }
  holds(x: number, y: number, w: number, h: number): boolean { return this.mine.some((p) => x < p.x + p.w + 2 && x + w > p.x - 2 && y < p.y + p.h + 2 && y + h > p.y - 2); }
}

/** 一座鎮的地面，一塊一張紙。分開畫，兩塊之間才能讓出主執行緒 */
export class Slabs {
  /** 收尾時鎮上的樣子（town048/floor.ts 的 finishedFor）；空的表示還只有底圖 */
  done = '';
  constructor(readonly boards: Board[]) {}
  get width(): number { return this.boards[0]?.width ?? 0; }
  /** 寬度設成 0 就把記憶體還回去 */
  set width(n: number) { if (!n) for (const b of this.boards) b.width = 0; }
}

/** 和 ink.ts 的 canvas 一樣用邏輯座標畫，只是畫在切好的幾塊上 */
export const spread = (parts: readonly Part[], only?: number) => (_w: number, _h: number, scale: number, draw: (ink: Ink) => void, seed: number): Board => {
  const board = new Board(parts, only), g = board.getContext('2d');
  g.setTransform(scale, 0, 0, scale, 0, 0);
  draw(new Ink(g, seed));
  return board;
};

export const partKey = (zone: string, i: number): string => `${zone}-ground-${i}`;
/** 從切好的地面抄一小塊下來；北口的坡道要沿用同一片路面。x、y、w、h 是像素 */
export function swatch(parts: readonly Part[], sheet: (i: number) => CanvasImageSource, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const g = el.getContext('2d')!;
  parts.forEach((p, i) => { if (p.x < x + w && p.x + p.w > x && p.y < y + h && p.y + p.h > y) g.drawImage(sheet(i), p.x - x, p.y - y); });
  return el;
}
