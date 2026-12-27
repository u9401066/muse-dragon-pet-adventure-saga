/** 舊頁面重新整理過了沒有（docs/save-vault.md「寫不進去、讀不出來」）。記的是從哪一版重新整理的：換到新的一版，或書又正常打開，就從頭算 */
import { STAMP } from './version.ts';

const KEY = 'dragon-refreshed';
/** 重新整理過，還是同一版。沒地方記的時候當作試過，才不會一直請人重新整理 */
export const tried = (): boolean => { try { return sessionStorage.getItem(KEY) === STAMP; } catch { return true; } };
export const refreshing = (): void => { try { sessionStorage.setItem(KEY, STAMP); } catch { /* 記不住也沒關係 */ } };
export const settled = (): void => { try { sessionStorage.removeItem(KEY); } catch { /* 本來就沒有 */ } };
