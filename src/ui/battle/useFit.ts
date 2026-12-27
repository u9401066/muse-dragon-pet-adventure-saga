/** 每題優先用原字距，依序收緊選項、讓出部分戰場，最後才提示捲動。 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Round } from './useRound.ts';

export function useFit({ q, live, picked, leaving, choosing, casting }: Round) {
  const sheet = useRef<HTMLDivElement>(null), why = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState({ q: q.id, step: 0 }), step = fit.q === q.id ? fit.step : 0;
  const [slid, setSlid] = useState(''), [more, setMore] = useState(false);
  const measuring = live && !leaving && !choosing && !casting;
  useLayoutEffect(() => {
    sheet.current?.scrollTo(0, 0);
    setMore(false);
    setSlid('');
  }, [q.id]);

  useLayoutEffect(() => {
    const el = sheet.current, panel = el?.closest<HTMLElement>('.battle');
    if (!el || !panel || !measuring) return;
    let w = panel.clientWidth, h = panel.clientHeight;
    // 只在外框尺寸或字型變動時重新放寬，切換選項欄數不會自己觸發往返重排。
    const restart = () => {
      w = panel.clientWidth; h = panel.clientHeight;
      setMore(false);
      setFit({ q: q.id, step: 0 });
      setSlid(el.scrollTop > 8 ? q.id : '');
    };
    const measure = () => {
      if (!el.clientHeight) return;
      if (panel.clientWidth !== w || panel.clientHeight !== h) { restart(); return; }
      const over = el.scrollHeight > el.clientHeight + 2;
      if (over && step < 2) setFit({ q: q.id, step: step + 1 });
      else setMore(over);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    observer.observe(el);
    for (const node of el.children) observer.observe(node);
    document.fonts?.addEventListener('loadingdone', restart);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', restart);
    };
  }, [q.id, measuring, step, fit]);
  useEffect(() => { if (picked !== null) why.current?.scrollIntoView({ block: 'nearest' }); }, [picked]);
  return {
    sheet, why, step, more: more && slid !== q.id,
    scrolled: (top: number) => { if (top > 8) setSlid(q.id); },
  };
}
export type Fit = ReturnType<typeof useFit>;
