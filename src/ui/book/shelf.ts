/** 讀到哪裡、字多大：只記在這臺裝置，不寫進任何一本存檔 */
import type { TextSize } from '../../save/types.ts';

export interface Place { /** 正在讀的那一篇，空的是目錄 */ at: string | null; /** 捲到幾成 */ down: number; size: TextSize; /** 校對：顯示劇本編號 */ proof: boolean }
const KEY = 'dragon-novel', START: Place = { at: null, down: 0, size: 'medium', proof: false };
export const place = (): Place => { try { return { ...START, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Place>) }; } catch { return START; } };
/** 存不了就算了，照樣能讀 */
export const keepPlace = (p: Place): void => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 無痕模式 */ } };
