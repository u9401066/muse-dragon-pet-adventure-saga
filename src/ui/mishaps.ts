/** 最近出過的錯：只留在這臺裝置，不上傳；孩子自己按「複製回報」才會離開手機（出錯頁與檢查面板） */
import type { SaveData } from '../save/types.ts';
import { VERSION } from './version.ts';

export interface Mishap { at: string; /** 哪一版 */ app: string; text: string }
const KEY = 'dragon-mishaps', MOST = 10;

/** 網址只留檔名：網域、資料夾和 ? 後面的都拿掉 */
export const plain = (text: string): string => text.replace(/data:[\w/+-]+;base64,[\w+/=]+/g, '內嵌圖').replace(/(?:https?|blob|file):[^\s'")]+/g, (u) => u.split(/[?#]/)[0]!.split('/').slice(-2).join('/'));
/** 把孩子取的名字換掉。短的名字可能包在長的裡面，先換長的 */
export const hide = (text: string, names: readonly string[]): string => [...new Set(names)].filter(Boolean).sort((a, b) => b.length - a.length).reduce((t, n) => t.replaceAll(n, '＿'), text);
/** 這些書裡孩子取的名字，只拿來從回報裡遮掉 */
export const namesIn = (saves: readonly (SaveData | null | undefined)[]): string[] => saves.flatMap((s) => (s ? [s.player.name, s.dragon.name] : []));
/** 錯誤只取訊息；物件可能帶著存檔內容，不記 */
export const wordsOf = (args: readonly unknown[]): string => plain(args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === 'string' ? a : '')).filter(Boolean).join(' ')).slice(0, 200);

export function mishaps(): Mishap[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((m): m is Mishap => typeof m?.at === 'string' && typeof m?.text === 'string') : []; } catch { return []; }
}
/** 記一筆。同一件事接連發生只記一次，不會每一格都寫 */
let last = '';
export function noteMishap(where: string, error: unknown, now = new Date()): void {
  const text = `${where}：${wordsOf([error]) || '沒有說明'}`;
  if (text === last) return;
  last = text;
  try { localStorage.setItem(KEY, JSON.stringify([...mishaps(), { at: now.toISOString(), app: VERSION, text }].slice(-MOST))); } catch { /* 沒地方記，不影響遊戲 */ }
}
export const mishapLines = (): string => mishaps().map((m) => `${new Date(m.at).toLocaleString('zh-TW', { hour12: false })}（${m.app}）${m.text}`).join('\n');
/** 沒有人接住的錯也記下來。整個遊戲只要叫一次 */
export function watchMishaps(): void {
  window.addEventListener('error', (e) => { if (e.error ?? e.message) noteMishap('程式', e.error ?? e.message); });
  window.addEventListener('unhandledrejection', (e) => noteMishap('等候', e.reason));
}
