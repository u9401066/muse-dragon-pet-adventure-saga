/** 華麗效果開不開。只改這臺裝置的顯示，不寫進存檔；關掉時走原本手繪的那一套，畫面不缺東西 */
import type Phaser from 'phaser';

export const RICH = [['auto', '自動'], ['full', '華麗'], ['plain', '省電']] as const;
export type Rich = typeof RICH[number][0];
const KEY = 'muse-rpg-rich-v1';
const read = (): Rich => { try { const v = localStorage.getItem(KEY); return v === 'full' || v === 'plain' ? v : 'auto'; } catch { return 'auto'; } };

let choice = read(), slow = 0, tired = false;
export const rich = (): Rich => choice;
export function setRich(next: Rich): boolean {
  choice = next; slow = 0; tired = false;
  try { localStorage.setItem(KEY, next); return true; } catch { return false; }
}
/** 現在該不該畫。每一格都可以問，設定或自動降級馬上生效 */
export const lively = (): boolean => choice === 'full' || (choice === 'auto' && !tired);
/** 自動：連續約六秒低於 40 格就改用省電，這次開啟遊戲期間不再打開，免得忽亮忽暗 */
export function pace(fps: number): void {
  if (choice !== 'auto' || tired) return;
  slow = fps > 0 && fps < 40 ? slow + 1 : 0;
  if (slow > 45) tired = true;
}
/** WebGL 才有著色器。手機退回 Canvas 時全部走手繪版 */
export const able = (scene: Phaser.Scene): boolean => 'gl' in scene.sys.renderer && !!scene.sys.renderer.gl;
