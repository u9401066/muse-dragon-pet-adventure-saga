/** 題目區放不放得下：先縮小行距（1），再把戰鬥畫面往上推（2），還放不下才提示往下滑。答完捲到解析 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Round } from './useRound.ts';

export function useFit({ q, live, picked }: Round) {
  const sheet = useRef<HTMLDivElement>(null), why = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState<{ q: string; step: number }>({ q: q.id, step: 0 }), step = fit.q === q.id ? fit.step : 0;
  /** 已經往下滑過的那一題 */
  const [slid, setSlid] = useState(''), [more, setMore] = useState(false);
  /** 附圖載入後高度才確定，要再量一次 */
  const [, setDrawn] = useState('');
  // 每一題都從頭讀起，不留在上一題捲到的位置
  useLayoutEffect(() => { sheet.current?.scrollTo(0, 0); }, [q.id]);
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el || !live) return;
    const over = el.scrollHeight > el.clientHeight + 2;
    if (over && step < 2) setFit({ q: q.id, step: step + 1 }); else setMore(over);
  });
  useEffect(() => { if (picked !== null) why.current?.scrollIntoView({ block: 'nearest' }); }, [picked]);
  return {
    sheet, why, step, /** 還有選項在下面，孩子還沒滑過 */ more: more && slid !== q.id,
    drawn: () => setDrawn(q.id), scrolled: (top: number) => { if (top > 8) setSlid(q.id); },
  };
}
export type Fit = ReturnType<typeof useFit>;
