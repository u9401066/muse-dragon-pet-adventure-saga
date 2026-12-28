/** 帶路時往旁邊走，躲開正在過來的那一隻：先讓孩子自己走，放手一下再接回去。不碰畫面，大地圖每格問一次該做什麼 */
import type { Pt } from '../../engine/realm.ts';

/** 放手多久才接回去（毫秒） */
export const BACK = 1500;
/** 這一格：孩子推著搖桿嗎、正沿著路走嗎、有沒有一隻正在過來、終點在哪裡、對話或面板開著嗎 */
export interface Hold { pushed: boolean; guiding: boolean; chased: boolean; to: Pt | null; held: boolean }
/** swap 先換手，終點留著；halt 不帶了；back 接回去了；again 找不到路，等一下再試；lost 兩次都找不到，跟孩子說 */
export type Turn = 'swap' | 'halt' | 'back' | 'again' | 'lost' | null;

export class Detour {
  private to: Pt | null = null;
  private since = 0;
  private tries = 0;
  /** 換手以後，還沒接回去 */
  get on(): boolean { return !!this.to; }
  drop(): void { this.to = null; }
  /** walk：從現在的位置重新找路，找到就開始走。沒有失名者過來的時候推搖桿，和以前一樣就是不帶了 */
  step(dt: number, { pushed, guiding, chased, to, held }: Hold, walk: (to: Pt) => boolean): Turn {
    if (pushed && guiding) {
      if (!chased || !to) { this.drop(); return 'halt'; }
      this.to = to; this.since = this.tries = 0;
      return 'swap';
    }
    const goal = this.to, { tries } = this;
    if (!goal || held) return null;
    if (pushed) { this.since = 0; return null; }
    if ((this.since += dt) < BACK) return null;
    const found = walk(goal);
    if (found || tries) { this.drop(); return found ? 'back' : 'lost'; }
    this.to = goal; this.since = 0; this.tries = 1;
    return 'again';
  }
}
