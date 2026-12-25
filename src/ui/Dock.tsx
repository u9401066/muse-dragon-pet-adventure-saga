/** 走路時最底下的一條列：左邊是旅伴，右邊是行囊、手札、地圖與離開。開著面板時也留在原位，可以直接換一個面板 */
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { deck } from './world/link.ts';

export type DockKey = 'bag' | 'notes' | 'atlas' | 'leave';
const ITEMS: readonly (readonly [DockKey, string])[] = [['bag', '行囊'], ['notes', '手札'], ['atlas', '地圖'], ['leave', '離開']];

export function Dock({ children, open, leave, missed, onPress }: { /** 旅伴的狀態 */ children: ReactNode; /** 哪一個面板正開著 */ open: string | null; /** 在鎮上，而且可以出城 */ leave: boolean; /** 寫錯的題還有幾題 */ missed: number; onPress: (key: DockKey) => void }) {
  const bar = useRef<HTMLElement>(null);
  // 地圖的鏡頭要知道下面被佔去多高，主角才不會走到列的後面
  useLayoutEffect(() => {
    const el = bar.current!, tell = () => { deck.height = el.offsetHeight; }, watch = new ResizeObserver(tell);
    tell(); watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <nav className="dock" ref={bar} aria-label="旅伴與隨身物品">{children}
    {ITEMS.filter(([k]) => k !== 'leave' || leave).map(([k, name]) => <button key={k} type="button" className={`gem-${k}`} aria-expanded={k === 'leave' ? undefined : open === k} onClick={() => onPress(k)}>{name}{k === 'notes' && missed > 0 && <b className="heed" aria-label={`，寫錯的題有 ${missed} 題`}>{missed}</b>}</button>)}
  </nav>;
}
