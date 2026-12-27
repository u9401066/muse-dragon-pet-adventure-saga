/** 「手指按住畫面拖動」什麼時候出現：十秒後淡掉；之後站著不動一陣子，再提醒一次，就不再說（docs/ui-kit.md「走路介面」） */
import { useEffect, useRef, useState } from 'react';
import type { SaveData } from '../save/types.ts';
import { on, stick } from './world/link.ts';

/** 走過路的旗標；讓帶路走過幾次也算會走 */
export const TIP = 'tip-walk', RIDES = 3;
/** 不必再教走路：自己走過、帶路走過幾次，或第一段主線（first）讀完了 */
export const walks = ({ flags, story }: Pick<SaveData['progress'], 'flags' | 'story'>, first: string): boolean => flags.includes(TIP) || !!story[first]?.ending;

export const SHOW_MS = 10_000, REST_MS = 40_000, FADE_MS = 700, TIMES = 2;
export interface Hint { /** 出現過幾次 */ times: number; /** 這一次出現了多久 */ shown: number; /** 站著不動多久 */ still: number; on: boolean }
export const START: Hint = { times: 1, shown: 0, still: 0, on: true };
/** 過了 ms 毫秒。moved：這段時間裡有走動 */
export function pass(h: Hint, ms: number, moved: boolean): Hint {
  if (h.on) return h.shown + ms >= SHOW_MS ? { ...h, on: false, shown: 0, still: 0 } : { ...h, shown: h.shown + ms };
  const still = moved ? 0 : h.still + ms;
  return h.times < TIMES && still >= REST_MS ? { times: h.times + 1, shown: 0, still: 0, on: true } : { ...h, still };
}
/** 現在要不要顯示；最後半秒多是淡出 */
export const lookOf = (h: Hint): 'show' | 'fade' | null => (!h.on ? null : h.shown >= SHOW_MS - FADE_MS ? 'fade' : 'show');

const BEAT = 250;
/** active：還沒走過路，而且看得到地圖。被別的畫面蓋住的時間不算 */
export function useWalkTip(active: boolean): 'show' | 'fade' | null {
  const hint = useRef(START), [look, setLook] = useState(lookOf(START));
  useEffect(() => {
    if (!active) return undefined;
    let moved = false, at: readonly [number, number] | null = null;
    const step = (x: number, y: number) => { if (at && Math.hypot(x - at[0], y - at[1]) > 1) moved = true; at = [x, y]; };
    const off = [on('tread', step), on('travel', (t) => step(...t.at))];
    let last = performance.now();
    const beat = setInterval(() => {
      const now = performance.now(), ms = Math.min(1000, now - last);
      last = now;
      if (document.hidden) return;
      hint.current = pass(hint.current, ms, moved || !!stick.x || !!stick.y); moved = false;
      setLook(lookOf(hint.current));
    }, BEAT);
    return () => { clearInterval(beat); off.forEach((f) => f()); };
  }, [active]);
  return active ? look : null;
}
