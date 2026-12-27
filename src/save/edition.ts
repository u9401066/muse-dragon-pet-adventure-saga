/** 遊戲版本：存檔記下最後由哪一版寫的，舊頁面看到較新的存檔就先不寫（docs/save-vault.md） */
import { version } from '../../package.json';

export const EDITION: string = version;
/** a 是不是比 b 新。一段一段比數字，0.6.10 比 0.6.9 新；沒有記的舊存檔都不算新 */
export function newer(a: string, b: string = EDITION): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map((n) => Number.parseInt(n, 10) || 0)) as [number[], number[]];
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d > 0; }
  return false;
}
