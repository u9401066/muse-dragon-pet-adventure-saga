/**
 * 鍵盤與讀屏（docs/access.md）：面板打開時焦點進去，關掉回到原來的按鈕，Esc 可以關；答完題移到「下一題」。
 * 只管面板和題目，不碰走路與戰鬥的按鍵。用手指點的時候看不出差別。
 */
import { useEffect, useRef, type KeyboardEvent as Pressed } from 'react';
import type { Overlay } from './flow.ts';

/** 剛才按的按鈕。那一頁換掉以後按鈕會重新產生，所以連代號和字一起記 */
interface Key { el: HTMLElement; id: string; text: string; head: string }
const textOf = (el: Element): string => el.getAttribute('aria-label') ?? el.textContent ?? '';
const headOf = (el: Element): string => el.querySelector('b:not(.heed)')?.textContent ?? '';
let pressed: Key | null = null;
const note = (e: Event) => { const el = (e.target as Element).closest?.<HTMLElement>('button'); if (el) pressed = { el, id: el.id, text: textOf(el), head: headOf(el) }; };

/** 焦點跟著消失的按鈕一起不見了 */
const adrift = (): boolean => !document.activeElement || document.activeElement === document.body;
/** 開著的面板的開頭：目前的分頁，沒有分頁就是標題 */
function land(): void {
  const box = document.querySelector('.panel') ?? document.querySelector('.sheet.practice'), to = box?.querySelector<HTMLElement>('.ribbon [aria-selected=true]') ?? box?.querySelector<HTMLElement>('h2');
  if (!to) return;
  if (!to.matches('button')) to.tabIndex = -1;
  to.focus({ preventScroll: true });
}
function back(key: Key | null): void {
  if (!key || !adrift()) return;
  const all = [...document.querySelectorAll<HTMLElement>('.phone button')];
  const el = key.el.isConnected ? key.el : all.find((b) => key.id && b.id === key.id) ?? all.find((b) => textOf(b) === key.text) ?? (key.head ? all.find((b) => headOf(b) === key.head) : undefined);
  el?.focus();
  if (adrift()) land();
}

/** 翻開裡面的一頁，闔上以後回到原來那個按鈕 */
export function useReturn(open: boolean): void {
  const from = useRef<Key | null>(null), was = useRef(false);
  useEffect(() => {
    if (open) from.current = pressed; else if (was.current) back(from.current);
    was.current = open;
  }, [open]);
}

/** 新的一頁或新的一題：原來的焦點不見了，就放到這裡，讀屏從這裡接著念 */
export function useHere<T extends HTMLElement>(key?: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => { if (adrift()) ref.current?.focus({ preventScroll: true }); }, [key]);
  return { ref, tabIndex: -1 } as const;
}

/** 答完就把焦點移到這個按鈕。按著 Enter 不放不會連著按下去，解說才不會一閃就過 */
export function useNext(ready: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (ready) ref.current?.focus({ preventScroll: true }); }, [ready]);
  return { ref, onKeyDown: (e: Pressed) => { if (e.repeat) e.preventDefault(); } } as const;
}

const SHEETS: ReadonlySet<Overlay['kind']> = new Set(['panel', 'bag', 'practice']);
/** 走路面板、行囊和學科練習。Esc 按的是最上面那一個標了 data-esc 的按鈕，和用手點一樣 */
export function useSheetKeys(o: Overlay | null): void {
  const open = !!o && SHEETS.has(o.kind), at = open ? (o.kind === 'panel' ? o.tab : o.kind) : null, gone = o === null;
  const from = useRef<Key | null>(null), was = useRef(false);
  useEffect(() => { document.addEventListener('click', note, true); return () => document.removeEventListener('click', note, true); }, []);
  useEffect(() => {
    if (open && !was.current) { from.current = pressed; land(); } else if (open) { if (adrift()) land(); } else if (gone && was.current) back(from.current);
    was.current = open;
  }, [at, gone]);
  useEffect(() => {
    if (!open) return undefined;
    const shut = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return;
      const on = e.target as HTMLElement;
      // 正在打字：先離開輸入框，寫到一半的字不會跟著面板關掉
      if (on.matches?.('textarea, input:not([type=radio], [type=checkbox], [type=range])')) { on.blur(); return; }
      const keys = document.querySelectorAll<HTMLButtonElement>('.phone [data-esc]:not(:disabled)');
      if (keys.length) { e.preventDefault(); keys[keys.length - 1]!.click(); }
    };
    window.addEventListener('keydown', shut); return () => window.removeEventListener('keydown', shut);
  }, [open]);
}
