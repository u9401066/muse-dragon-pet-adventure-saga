/** 自己玩的那一盤（沙和水）和做到的挑戰，只留在這臺裝置上（比照 odd.ts），不進存檔 */
import { N, TOP } from '../../engine/sand/tray.ts';
import type { Id } from '../../engine/sand/tasks.ts';

const KEY = 'dragon-sand';
export interface Kept { done: Id[]; /** 每格沙高，一格兩個十六進位字 */ z?: string; /** 每格水深，一格三個字；以前的沒有這一項 */ w?: string }
const hex = (v: unknown, wide: number): v is string => typeof v === 'string' && v.length === N * wide && /^[\da-f]+$/.test(v);
export function kept(): Kept {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>; return { done: Array.isArray(v.done) ? v.done : [], ...(hex(v.z, 2) ? { z: v.z, ...(hex(v.w, 3) ? { w: v.w } : {}) } : {}) }; } catch { return { done: [] }; }
}
export const keep = (k: Kept): void => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* 存不下就算了，不是進度 */ } };
/** 水最深記到幾公分 */
const DEEP = 20;
const write = (a: Float32Array, top: number, wide: number): string => Array.from(a, (v) => Math.round((Math.min(v, top) / top) * (16 ** wide - 1)).toString(16).padStart(wide, '0')).join('');
const read = (s: string, top: number, wide: number): number[] => Array.from({ length: N }, (_, i) => (parseInt(s.slice(i * wide, (i + 1) * wide), 16) / (16 ** wide - 1)) * top);
export const pack = (z: Float32Array): string => write(z, TOP, 2);
export const packWater = (h: Float32Array): string => write(h, DEEP, 3);
/** 上次自己玩的沙和水，照 begin 要的順序 */
export const mine = ({ z, w }: Kept): [z?: number[], h?: number[]] => (z ? [read(z, TOP, 2), w ? read(w, DEEP, 3) : undefined] as [number[], number[]?] : []);
