/** 自己玩的那一盤和做到的挑戰，只留在這臺裝置上（比照 odd.ts），不進存檔 */
import { N, TOP } from '../../engine/sand/tray.ts';
import type { Id } from '../../engine/sand/tasks.ts';

const KEY = 'dragon-sand';
export interface Kept { done: Id[]; /** 每格沙高，一格兩個十六進位字 */ z?: string }
export function kept(): Kept {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>; return { done: Array.isArray(v.done) ? v.done : [], ...(typeof v.z === 'string' && v.z.length === N * 2 && /^[\da-f]+$/.test(v.z) ? { z: v.z } : {}) }; } catch { return { done: [] }; }
}
export const keep = (k: Kept): void => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* 存不下就算了，不是進度 */ } };
export const pack = (z: Float32Array): string => Array.from(z, (v) => Math.round((v / TOP) * 255).toString(16).padStart(2, '0')).join('');
export const unpack = (s: string): number[] => Array.from({ length: N }, (_, i) => (parseInt(s.slice(i * 2, i * 2 + 2), 16) / 255) * TOP);
