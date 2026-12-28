/**
 * 連點的第二下，不能按到剛換上來的另一顆按鈕（docs/ui-kit.md「連點」）。
 * 整個遊戲只在 App 最外層接一次，每個畫面都算數，各自的元件不必再寫計時。
 * 只擋一種情形：手指沒有移開，底下的東西卻在剛才那一下以後換掉了，而且才換好沒多久。剛展開的，也算換了樣子。
 * 同一顆按鈕連按幾下、按別的地方、用 Tab 移到別顆，都不等。
 * 孩子自己用手指把畫面捲過去，原來就在紙上的東西來到手指底下，也不等（拼碎紙：點碎紙、捲一下、點格子）。
 * 孩子沒有捲過時，程式自己捲的照樣擋：那是按了以後畫面才動，孩子還沒看清楚。
 * 孩子剛捲過、程式又接著捲，就分不出是誰捲的（手指放開以後畫面還會滑一段），這時不擋。
 */
import { useEffect, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type WheelEvent } from 'react';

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

/** 一顆按得到的東西。sign 不同就是換了別顆；hold 是剛換上來要等多久，沒寫就是 HOLD；slid 是它原來就在紙上，只是被孩子捲過來 */
export interface Seen { sign: unknown; hold?: number; slid?: boolean }
/** 手指點的，還是鍵盤按的。鍵盤沒有位置，看現在停在哪一顆 */
export interface Tap { at: number; x: number; y: number; keys: boolean; on: Seen | null }

const same = (a: Seen | null, b: Seen | null) => a?.sign === b?.sign;
/** 記著上一下按了什麼，回答這一下算不算。look：上一下的位置現在是什麼 */
export function steadyTaps(look: (tap: Tap) => Seen | null) {
  /** seen：那個位置最近一次看到的東西；since：從什麼時候開始是它；swapped：最近一次不是捲過來、真的換掉的時候；rolling：按了以後，孩子自己捲過 */
  let last: Tap | null = null, seen: Seen | null = null, since = 0, swapped = 0, rolling = false;
  const watch = (now: number): boolean => {
    if (!last || now - last.at > WATCH) return false;
    const here = look(last);
    if (!same(here, seen)) { seen = here; since = now; if (here ? !here.slid : !rolling) swapped = now; }
    return true;
  };
  /** 回傳 false：這一下不算 */
  const tap = (t: Tap): boolean => {
    if (last && last.keys === t.keys && (t.keys || Math.hypot(t.x - last.x, t.y - last.y) <= NEAR) && t.on && !same(t.on, last.on)
      && watch(t.at) && !same(seen, last.on) && t.at - (t.on.slid ? swapped : since) < (t.on.hold ?? HOLD)) return false;
    last = t.on ? t : null; seen = t.on; since = swapped = -Infinity; rolling = false;
    return true;
  };
  /** 孩子自己用鍵盤移到別顆，就不是畫面換掉的 */
  const moved = () => { if (last?.keys) last = null; };
  /** 孩子開始捲了。回傳 true：這是按了以後第一次捲，要記下紙上現在有什麼、在哪裡 */
  const roll = (now: number): boolean => !rolling && !last?.keys && (rolling = watch(now));
  return { tap, watch, moved, roll };
}

/**
 * 按得到的東西。data-tap：寫一樣的就算同一顆（餵東西的「剩幾個」、一塊一塊收回的磚），不是按鈕、按了也會怎樣的底也要寫；
 * data-page：同一顆，內容已經翻到下一頁；data-press：手指一碰就動的（沙盤），不等放開
 */
const PRESS = 'button, a, summary, label, input, select, textarea, [data-page], [data-tap]';
const signs = new WeakMap<Element, Map<string, object>>();
// 按標籤的字，瀏覽器會再替裡面的選項補一下，兩下算同一顆
const pressOf = (e: Element | null | undefined) => e?.closest('label') ?? e?.closest(PRESS);
export function seenAt(e: Element | null | undefined): Seen | null {
  const on = pressOf(e);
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

/** 在紙上的位置：把捲掉的距離加回去，怎麼捲都一樣；roll 是一共捲了多少 */
interface Spot { sign: unknown; x: number; y: number; roll: number }
function spotOf(on: Element): Spot {
  const box = on.getBoundingClientRect(); let left = 0, top = 0;
  for (let up = on.parentElement; up; up = up.parentElement) { left += up.scrollLeft; top += up.scrollTop; }
  return { sign: seenAt(on)?.sign, x: box.left + left, y: box.top + top, roll: left + top };
}
/** 開始捲的時候就在那裡、樣子沒變、位置也只差捲掉的距離，才是捲過來的。後來才出現的、被擠過來的都不是 */
const slidFrom = (was: Spot | undefined, now: Spot) => !!was && was.sign === now.sign && was.roll !== now.roll && Math.hypot(now.x - was.x, now.y - was.y) <= 2;

interface Hears { onClickCapture: (e: MouseEvent) => void; onPointerDownCapture: (e: PointerEvent) => void; onKeyDownCapture: (e: KeyboardEvent) => void; onPointerCancelCapture: (e: PointerEvent) => void; onWheelCapture: (e: WheelEvent) => void }
/** 攤開在最外層。程式代按的（返回鍵、走路時的第二根手指）不擋也不記 */
export function useSteadyTaps(): Hears {
  const [{ hears, stop }] = useState(() => {
    let page: Document | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    /** 孩子開始捲的那一刻，紙上按得到的東西各在哪裡 */
    let spots = new Map<Element, Spot>();
    const see = (e: Element | null): Seen | null => { const s = seenAt(e), on = pressOf(e), was = on && spots.get(on); return s && was ? { ...s, slid: slidFrom(was, spotOf(on)) } : s; };
    const taps = steadyTaps((t) => (page ? see(t.keys ? page.activeElement : page.elementFromPoint(t.x, t.y)) : null));
    const stop = () => clearTimeout(timer), look = () => { stop(); if (taps.watch(performance.now())) timer = setTimeout(look, LOOK); };
    const press = (e: MouseEvent) => {
      if (!e.nativeEvent.isTrusted) return;
      page = (e.target as Element).ownerDocument;
      if (taps.tap({ at: performance.now(), x: e.clientX, y: e.clientY, keys: e.type === 'click' && e.detail === 0, on: see(e.target as Element) })) { spots = new Map(); stop(); timer = setTimeout(look, 0); }
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const roll = () => { if (page && taps.roll(performance.now())) spots = new Map([...page.querySelectorAll(PRESS)].map((on) => [on, spotOf(on)])); };
    const hears: Hears = {
      onClickCapture: press,
      onPointerDownCapture: (e) => { if ((e.target as Element).closest('[data-press]')) press(e); },
      onKeyDownCapture: (e) => { if (e.key !== 'Enter' && e.key !== ' ') taps.moved(); },
      // 手指按著拖，瀏覽器決定拿去捲畫面的那一刻，會送出 pointercancel；電腦上是滾輪
      onPointerCancelCapture: roll, onWheelCapture: roll,
    };
    return { hears, stop };
  });
  useEffect(() => stop, []);
  return hears;
}
