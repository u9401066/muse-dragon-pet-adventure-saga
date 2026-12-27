/** 浮動搖桿：地圖上沒有按鈕的地方，按住拖動就出現（規則在 thumb.ts）。鍵盤方向鍵與 WASD 也寫進同一個輸入 */
import { useEffect, useRef, useState } from 'react';
import { BRIEF, type Grip, hub, linger, press, push, REACH, slide, vector } from './thumb.ts';
import { useWalkTip } from './walk-tip.ts';
import { stick } from './world/link.ts';

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
interface View { hub: readonly [number, number]; x: number; y: number }

export function Stick({ hidden, tip, onPush }: { hidden: boolean; /** 還沒走過路：教一次怎麼走 */ tip: boolean; onPush: () => void }) {
  const pad = useRef<HTMLDivElement>(null), grip = useRef<Grip | null>(null), wait = useRef(0);
  const [view, setView] = useState<View | null>(null), told = useWalkTip(tip && !hidden);
  const moved = useRef(onPush);
  moved.current = onPush;
  const set = (x: number, y: number) => { const v = vector(x, y); stick.x = v.x; stick.y = v.y; if (v.x || v.y) moved.current(); };
  const release = () => { clearTimeout(wait.current); grip.current = null; stick.x = stick.y = 0; setView(null); };
  /** 依手指現在的位置更新方向與畫面 */
  const draw = (g: Grip) => {
    grip.current = g;
    if (!g.live) return;
    const { width: w, height: h } = pad.current!.getBoundingClientRect(), p = push(g, { w, h });
    set(p.x, p.y); setView({ hub: hub(g, { w, h }), ...p });
  };
  const spot = (e: React.PointerEvent) => { const b = pad.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const; };

  useEffect(() => {
    const down = new Set<string>();
    const apply = () => { let x = 0, y = 0; for (const k of down) { x += KEYS[k]![0]; y += KEYS[k]![1]; } set(x, y); };
    const strike = (e: KeyboardEvent) => { if (KEYS[e.key]) { down.add(e.key); apply(); if (e.key.startsWith('Arrow') && !(e.target as Element).closest?.('.panel, .practice')) e.preventDefault(); } };
    const lift = (e: KeyboardEvent) => { if (down.delete(e.key)) apply(); };
    const stop = () => { down.clear(); release(); };
    window.addEventListener('keydown', strike); window.addEventListener('keyup', lift); window.addEventListener('blur', stop);
    return () => { window.removeEventListener('keydown', strike); window.removeEventListener('keyup', lift); window.removeEventListener('blur', stop); };
  }, []);
  useEffect(() => { if (hidden) release(); }, [hidden]);
  // 一根手指還按著時，手機瀏覽器不會替第二根手指送出 click，這裡代送；若瀏覽器自己也送了，就擋掉重複的那次
  useEffect(() => {
    let aim: { id: number; button: HTMLButtonElement } | null = null, sent = -1000;
    const down = (e: PointerEvent) => {
      const button = grip.current && e.pointerId !== grip.current.id ? (e.target as Element).closest('button') : null;
      if (button) aim = { id: e.pointerId, button };
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== aim?.id) return;
      const { button } = aim; aim = null;
      if (document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === button) { sent = performance.now(); button.click(); }
    };
    const off = (e: PointerEvent) => { if (e.pointerId === aim?.id) aim = null; };
    const once = (e: MouseEvent) => { if (e.isTrusted && performance.now() - sent < 400) { e.preventDefault(); e.stopImmediatePropagation(); } };
    window.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', off, true); window.addEventListener('click', once, true);
    return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', off, true); window.removeEventListener('click', once, true); };
  }, []);

  if (hidden) return null;
  const mine = (e: React.PointerEvent) => grip.current?.id === e.pointerId;
  const end = (e: React.PointerEvent) => { if (mine(e)) release(); };
  return <>
    <div ref={pad} className="reach" aria-hidden="true"
      onPointerDown={(e) => {
        if (grip.current || e.button > 0) return;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 手指已經離開 */ }
        grip.current = press(e.pointerId, spot(e), performance.now());
        clearTimeout(wait.current);
        wait.current = window.setTimeout(() => { if (grip.current) draw(linger(grip.current, performance.now())); }, BRIEF + 10);
      }}
      onPointerMove={(e) => { if (mine(e)) draw(slide(grip.current!, spot(e))); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      {view && <div className="stick" style={{ left: view.hub[0], top: view.hub[1] }}><i style={{ transform: `translate(${view.x * REACH}px, ${view.y * REACH}px)` }} /></div>}
    </div>
    {told && !view && <p className={told === 'fade' ? 'walk-tip fading' : 'walk-tip'}>手指按住畫面拖動，就能走路</p>}
  </>;
}
