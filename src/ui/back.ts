/**
 * 退一層：手機的返回和鍵盤的 Esc 走同一條路（docs/leave.md）。
 * 每一層在自己的關閉鈕上寫 data-back，返回就是替孩子按下最上面那一顆，所以該問的會照樣先問。
 * 不能中斷的畫面寫 data-back="hold"，或什麼都不寫：返回不做事，也不會離開遊戲。
 */
import { useEffect, useRef } from 'react';

/** 戰鬥的畫面在 battle/ 裡，用原本的按鈕：離開・重來、繼續打、收起龍息、先不打 */
const LAYERS = '[data-back], .battle .quit, .ask-quit .go, .spell-head button, .outfit-row .quiet:first-child';
/** 按下最上面一層的關閉鈕。後畫的蓋在先畫的上面；open 是還有東西蓋著。回傳 false：已經退到最底了 */
export function stepBack(page: ParentNode, open: boolean): boolean {
  const top = [...page.querySelectorAll<HTMLElement>(LAYERS)].filter((e) => !e.closest('[inert]')).at(-1);
  if (!top) return open;
  if (top.dataset.back !== 'hold') top.click();
  return true;
}

type Win = Pick<Window, 'history' | 'addEventListener' | 'removeEventListener'>;
/** 再按一次才離開，等這麼久 */
export const AGAIN = 2000;

/**
 * 網址紀錄永遠只有兩格：原本那一格，和上面墊著的一格。返回會退到原本那一格，處理完再往前走回來。
 * 不重新 pushState，因為沒有碰過畫面就加的紀錄，瀏覽器會跳過去。墊的那一格也等第一次點畫面才放。
 * step：退一層，已經到底就回傳 false；warn：說「再按一次就離開」。
 */
export function watchBack(win: Win, { step, warn }: { step: () => boolean; warn: () => void }): () => void {
  const { history } = win, padded = () => (history.state as { pad?: boolean } | null)?.pad === true;
  let again: ReturnType<typeof setTimeout> | undefined;
  const calm = () => { clearTimeout(again); again = undefined; };
  /** 回傳 true：第二次按，真的要離開 */
  const back = () => {
    if (step()) { calm(); return false; }
    if (again !== undefined) { calm(); return true; }
    warn();
    again = setTimeout(() => { calm(); if (!padded()) history.go(1); }, AGAIN);
    return false;
  };
  const onPop = () => {
    if (padded()) return;
    if (back()) history.go(-1);
    // 說完「再按一次」就停在原本那一格等，第二次返回由瀏覽器自己離開；分頁裡只有遊戲時也關得掉
    else if (again === undefined) history.go(1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.repeat || e.isComposing) return;
    // 分頁裡只有遊戲，沒有上一頁可以回：只關面板，不說做不到的話
    if (history.length <= (padded() ? 2 : 1)) return void step();
    if (back()) history.go(padded() ? -2 : -1);
  };
  const onClick = (e: Event) => {
    if (!e.isTrusted || padded()) return;
    calm();
    try { history.pushState({ pad: true }, ''); } catch { /* 外層網頁不准改紀錄：返回照瀏覽器原本的做 */ }
  };
  // 已經在離開了，上一頁載得慢也不要把人拉回來
  win.addEventListener('beforeunload', calm);
  win.addEventListener('popstate', onPop); win.addEventListener('keydown', onKey, true); win.addEventListener('click', onClick, true);
  return () => {
    calm(); win.removeEventListener('beforeunload', calm);
    win.removeEventListener('popstate', onPop); win.removeEventListener('keydown', onKey, true); win.removeEventListener('click', onClick, true);
  };
}

/** open：有東西蓋在地圖或封面上 */
export function useBack(open: boolean, warn: () => void) {
  const now = useRef({ open, warn });
  now.current = { open, warn };
  useEffect(() => watchBack(window, { step: () => stepBack(document, now.current.open), warn: () => now.current.warn() }), []);
}
