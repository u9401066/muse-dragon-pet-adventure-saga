/** 讀四、六、七年級附圖用的小工具，規則同 figure-reader.ts */
import { one, type Figure } from './figure-reader.ts';

/** 等高線或等壓線，由外往內；數字寫在圈的左端或右端 */
export const loops = (f: Figure) => { const label = f.texts.filter((t) => /^\d+$/.test(t.s)); return f.ellipses.map((e) => ({ ...e, h: Number(one(label, (t) => Math.abs(Math.abs(t.x - e.x) - e.rx) < 1 && Math.abs(t.y - 5 - e.y) < 1).s) })).sort((a, b) => b.rx - a.rx); };
/** 紅點的位置，名字寫在它上面 */
export const spot = (f: Figure, name: string) => { const t = one(f.texts, (x) => x.s === name); return one(f.circles, (c) => Math.abs(c.x - t.x) < 1 && Math.abs(c.y - t.y - 7) < 1); };
/** 小於 1 在圈裡面，剛好 1 在線上 */
export const inside = (e: { x: number; y: number; rx: number; ry: number }, p: { x: number; y: number }): number => Math.hypot((p.x - e.x) / e.rx, (p.y - e.y) / e.ry);
/** 站在某點，夾住它的兩條線隔多寬（沿最近的方向） */
export const width = (f: Figure, name: string): number => { const p = spot(f, name), near = (e: { x: number; y: number; rx: number; ry: number }) => Math.min(...Array.from({ length: 720 }, (_, i) => Math.hypot(e.x + e.rx * Math.cos((i * Math.PI) / 360) - p.x, e.y + e.ry * Math.sin((i * Math.PI) / 360) - p.y))), rings = loops(f), out = rings.filter((e) => inside(e, p) < 1).pop()!, inn = rings.find((e) => inside(e, p) > 1)!; return near(out) + near(inn); };
/** 長條圖：欄名是文字時用這個讀 */
export const columns = (f: Figure) => { const axis = f.texts.filter((t) => t.anchor === 'end' && /^\d+$/.test(t.s)), lo = one(axis, (t) => t.s === '0'), hi = axis.reduce((a, b) => (Number(a.s) > Number(b.s) ? a : b)); return new Map(f.rects.map((r) => [one(f.texts, (t) => t.anchor === 'middle' && Math.abs(t.x - r.x - r.w / 2) < 1).s, Math.round(((lo.y - 5 - r.y) / (lo.y - hi.y)) * Number(hi.s))])); };
