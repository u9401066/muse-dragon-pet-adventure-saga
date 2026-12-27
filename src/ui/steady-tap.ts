/**
 * 連點的第二下，不能按到剛換上來的另一顆按鈕（docs/ui-kit.md「連點」）。
 * 整個遊戲只在 App 最外層接一次，每個畫面都算數，各自的元件不必再寫計時。
 * 只擋一種情形：手指沒有移開，底下的東西卻在剛才那一下以後換掉了，而且才換好沒多久。剛展開的，也算換了樣子。
 * 同一顆按鈕連按幾下、按別的地方、用 Tab 移到別顆，都不等。
 */
import { useEffect, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

/** 換上來以後，這麼久以內按到都不算（毫秒） */
export const HOLD = 400;
/** 一句一句往下翻的，寫 data-page，等短一點，讀得快的孩子才不會覺得卡 */
export const PAGE_HOLD = 250;
/** 一按就離開、看不到結果的，寫 data-linger，等久一點（路砧的「收工」） */
export const LINGER = 800;
/** 按下去以後，看著原來那個位置多久。慢的手機，新畫面會晚一點才出現 */
export const WATCH = 2000;
/** 兩下離這麼近，才算同一個位置（像素） */
const NEAR = 24;
const LOOK = 40;

/** 一顆按得到的東西。sign 不同就是換了別顆；hold 是剛換上來要等多久，沒寫就是 HOLD */
export interface Seen { sign: unknown; hold?: number }
/** 手指點的，還是鍵盤按的。鍵盤沒有位置，看現在停在哪一顆 */
export interface Tap { at: number; x: number; y: number; keys: boolean; on: Seen | null }

const same = (a: Seen | null, b: Seen | null) => a?.sign === b?.sign;
/** 記著上一下按了什麼，回答這一下算不算。look：上一下的位置現在是什麼 */
export function steadyTaps(look: (tap: Tap) => Seen | null) {
  /** seen：那個位置最近一次看到的東西；since：從什麼時候開始是它 */
  let last: Tap | null = null, seen: Seen | null = null, since = 0;
  const watch = (now: number): boolean => {
    if (!last || now - last.at > WATCH) return false;
    const here = look(last);
    if (!same(here, seen)) { seen = here; since = now; }
    return true;
  };
  /** 回傳 false：這一下不算 */
  const tap = (t: Tap): boolean => {
    if (last && last.keys === t.keys && (t.keys || Math.hypot(t.x - last.x, t.y - last.y) <= NEAR) && t.on && !same(t.on, last.on)
      && watch(t.at) && !same(seen, last.on) && t.at - since < (t.on.hold ?? HOLD)) return false;
    last = t.on ? t : null; seen = t.on; since = -Infinity;
    return true;
  };
  /** 孩子自己用鍵盤移到別顆，就不是畫面換掉的 */
  const moved = () => { if (last?.keys) last = null; };
  return { tap, watch, moved };
}

/**
 * 按得到的東西。data-tap：寫一樣的就算同一顆（餵東西的「剩幾個」、一塊一塊收回的磚），不是按鈕、按了也會怎樣的底也要寫；
 * data-page：同一顆，內容已經翻到下一頁；data-press：手指一碰就動的（沙盤），不等放開
 */
const PRESS = 'button, a, summary, label, input, select, textarea, [data-page], [data-tap]';
const signs = new WeakMap<Element, Map<string, object>>();
export function seenAt(e: Element | null | undefined): Seen | null {
  // 按標籤的字，瀏覽器會再替裡面的選項補一下，兩下算同一顆
  const on = e?.closest('label') ?? e?.closest(PRESS);
  if (!on) return null;
  const page = on.getAttribute('data-page'), tap = on.getAttribute('data-tap'), hold = page !== null ? PAGE_HOLD : on.hasAttribute('data-linger') ? LINGER : HOLD;
  // 展開和收起是兩個樣子：剛打開的，第二下不會又關掉
  const open = on.getAttribute('aria-expanded') ?? (on.tagName === 'SUMMARY' ? `${(on.parentNode as Element).hasAttribute('open')}` : '');
  if (page === null && tap !== null) return { sign: `${tap}/${open}`, hold };
  const key = `${page ?? on.getAttribute('aria-label') ?? on.textContent}/${open}`;
  const mine = signs.get(on) ?? new Map<string, object>(); signs.set(on, mine);
  const sign = mine.get(key) ?? {}; mine.set(key, sign);
  return { sign, hold };
}

interface Hears { onClickCapture: (e: MouseEvent) => void; onPointerDownCapture: (e: PointerEvent) => void; onKeyDownCapture: (e: KeyboardEvent) => void }
/** 攤開在最外層。程式代按的（返回鍵、走路時的第二根手指）不擋也不記 */
export function useSteadyTaps(): Hears {
  const [{ hears, stop }] = useState(() => {
    let page: Document | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    const taps = steadyTaps((t) => (page ? seenAt(t.keys ? page.activeElement : page.elementFromPoint(t.x, t.y)) : null));
    const stop = () => clearTimeout(timer), look = () => { stop(); if (taps.watch(performance.now())) timer = setTimeout(look, LOOK); };
    const press = (e: MouseEvent) => {
      if (!e.nativeEvent.isTrusted) return;
      page = (e.target as Element).ownerDocument;
      if (taps.tap({ at: performance.now(), x: e.clientX, y: e.clientY, keys: e.type === 'click' && e.detail === 0, on: seenAt(e.target as Element) })) timer = (stop(), setTimeout(look, 0));
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const hears: Hears = {
      onClickCapture: press,
      onPointerDownCapture: (e) => { if ((e.target as Element).closest('[data-press]')) press(e); },
      onKeyDownCapture: (e) => { if (e.key !== 'Enter' && e.key !== ' ') taps.moved(); },
    };
    return { hears, stop };
  });
  useEffect(() => stop, []);
  return hears;
}
