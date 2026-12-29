/**
 * 退一層：手機的返回和鍵盤的 Esc 走同一條路（docs/leave.md）。整個遊戲只有這裡聽 Esc，按一次才不會關掉兩層。
 * 每一層在自己的關閉鈕上寫 data-back，返回就是替孩子按下最上面那一顆，所以該問的會照樣先問。
 * 不能中斷的畫面寫 data-back="hold"，或什麼都不寫：返回不做事，也不會離開遊戲。
 */
import { useEffect, useRef } from 'react';

/** 戰鬥的畫面在 battle/ 裡，用原本的按鈕：離開・重來、繼續打、收起龍息、先不打 */
const LAYERS = '[data-back], .battle .quit, .ask-quit .go, .spell-head button, .outfit-row .quiet:first-child';
/** 按下最上面一層的關閉鈕。後畫的蓋在先畫的上面；open 是還有東西蓋著。回傳 false：已經退到最底了 */
export function backTarget(page: ParentNode): HTMLElement | undefined {
  const layers = [...page.querySelectorAll<HTMLElement>(LAYERS)].filter(e => !e.closest('[inert]'));
  const top = layers.at(-1);
  // 先離開排在文章前面。詢問視窗打開時，不能穿過它按到底下的詞義。
  if (top?.dataset.back === 'detail') return [...layers].reverse().find(e => e.closest('[aria-modal="true"]')) ?? top;
  return top;
}

export function stepBack(page: ParentNode, open: boolean): boolean {
  const top = backTarget(page);
  if (!top) return open;
  if (top.dataset.back !== 'hold') top.click();
  return true;
}

/** 正在打字的地方 */
const TYPING = 'textarea, input:not([type=radio], [type=checkbox], [type=range])';

type Win = Pick<Window, 'history' | 'addEventListener' | 'removeEventListener'>;
/** 再按一次才離開，等這麼久 */
export const AGAIN = 2000;

/** 原本那一格上面墊幾格。畫面忙的時候，瀏覽器會先收下好幾下返回，只墊一格就退出去了 */
export const DEEP = 4;
/** 按了返回，過一下才走回最上面 */
export const REST = 150;

/**
 * 網址紀錄固定是原本那一格，加上面墊的 DEEP 格。返回會往下退一格，處理完再走回最上面。
 * 不重新 pushState，因為沒有碰過畫面就加的紀錄，瀏覽器會跳過去。墊的也等第一次點畫面才放。
 * step：退一層，已經到底就回傳 false；warn：說「再按一次就離開」。
 * stay：等「再按一次」的時候蓋上了新的畫面，就不等了。
 */
export function watchBack(win: Win, { step, warn }: { step: () => boolean; warn: () => void }): { stop: () => void; stay: () => void } {
  const { history } = win, depth = () => Number((history.state as { pad?: number } | null)?.pad ?? 0);
  /** ask：說完「再按一次」在等；leave：正在離開 */
  let mode: 'play' | 'ask' | 'leave' = 'play', wait: ReturnType<typeof setTimeout> | undefined, rest: ReturnType<typeof setTimeout> | undefined;
  /** 上次在第幾格，或正要走去第幾格（比它低才是有人按了返回）；laid：上面真的有墊著的 */
  let at = depth(), laid = at > 0;
  const to = (next: typeof mode) => { clearTimeout(wait); mode = next; if (next !== 'play') wait = setTimeout(() => { to('play'); walk(); }, AGAIN); };
  /** 平常待在最上面；等「再按一次」時待在原本那一格，下一次返回由瀏覽器自己離開，分頁裡只有遊戲時也關得掉 */
  const walk = (tries = 10) => {
    clearTimeout(rest); rest = undefined;
    const goal = mode === 'ask' ? 0 : DEEP, now = depth();
    if (mode === 'leave' || !laid) return;
    at = goal;
    if (now === goal) return;
    history.go(goal - now);
    // 畫面忙的時候會走不成，往上多試幾次；往下不重走，走兩次就離開了
    if (goal && tries) later(REST * 2, tries - 1);
  };
  const later = (ms = REST, tries?: number) => { rest ??= setTimeout(() => walk(tries), ms); };
  const onPop = () => {
    const from = at;
    at = depth(); laid ||= at > 0;
    // 往上或停在原處的是自己走的；等「再按一次」時還沒退到底，就再往下走
    if (at < from && mode === 'play' && !step()) { warn(); to('ask'); }
    later();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.repeat || e.isComposing) return;
    // 正在打字：先離開輸入框，寫到一半的字不會跟著畫面關掉
    const on = e.target as HTMLElement | null;
    if (on?.matches?.(TYPING)) { on.blur(); return; }
    // 分頁裡只有遊戲，沒有上一頁可以回，或已經在離開了：只關面板，不說做不到的話
    if (step() || mode === 'leave' || history.length <= (laid ? DEEP : 0) + 1) return;
    if (mode === 'ask') { to('leave'); history.go(-depth() - 1); } else { warn(); to('ask'); later(); }
  };
  const onClick = (e: Event) => {
    if (!e.isTrusted) return;
    to('play');
    try { while (depth() < DEEP) { history.pushState({ pad: depth() + 1 }, ''); laid = true; } } catch { /* 外層網頁不准改紀錄：返回照瀏覽器原本的做 */ }
    at = depth();
  };
  // 已經在離開了，上一頁載得慢也不要把人拉回來
  const onLeave = () => { to('leave'); clearTimeout(wait); };
  // 從別的網頁按「前進」回來，畫面可能原封不動接著用
  const onShow = () => { to('play'); at = depth(); later(); };
  win.addEventListener('beforeunload', onLeave); win.addEventListener('pageshow', onShow);
  win.addEventListener('popstate', onPop); win.addEventListener('keydown', onKey, true); win.addEventListener('click', onClick, true);
  return {
    stay: () => { if (mode === 'ask') { to('play'); walk(); } },
    stop: () => {
      clearTimeout(wait); clearTimeout(rest); win.removeEventListener('beforeunload', onLeave); win.removeEventListener('pageshow', onShow);
      win.removeEventListener('popstate', onPop); win.removeEventListener('keydown', onKey, true); win.removeEventListener('click', onClick, true);
    },
  };
}

/** open：有東西蓋在地圖或封面上 */
export function useBack(open: boolean, warn: () => void) {
  const now = useRef({ open, warn }), watch = useRef<ReturnType<typeof watchBack>>(undefined);
  now.current = { open, warn };
  useEffect(() => {
    watch.current = watchBack(window, { step: () => stepBack(document, now.current.open), warn: () => now.current.warn() });
    return () => watch.current?.stop();
  }, []);
  // 走著走著自己跳出來的畫面，沒有點過也要接得住返回
  useEffect(() => { if (open) watch.current?.stay(); }, [open]);
}
