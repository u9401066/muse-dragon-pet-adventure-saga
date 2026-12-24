/** 虛擬搖桿（左下）＋鍵盤方向鍵／WASD，寫入共用輸入 */
import { useEffect, useRef, useState } from 'react';
import { stick } from './world/link.ts';

const R = 46;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
const set = (x: number, y: number) => {
  const d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1;
  stick.x = d < 0.16 ? 0 : x * k; stick.y = d < 0.16 ? 0 : y * k;
};

export function Stick({ hidden }: { hidden: boolean }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const down = new Set<string>();
    const apply = () => { let x = 0, y = 0; for (const k of down) { x += KEYS[k]![0]; y += KEYS[k]![1]; } set(x, y); };
    const press = (e: KeyboardEvent) => { if (KEYS[e.key]) { down.add(e.key); apply(); if (e.key.startsWith('Arrow')) e.preventDefault(); } };
    const lift = (e: KeyboardEvent) => { if (down.delete(e.key)) apply(); };
    const stop = () => { down.clear(); set(0, 0); setKnob({ x: 0, y: 0 }); };
    window.addEventListener('keydown', press); window.addEventListener('keyup', lift); window.addEventListener('blur', stop);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('keyup', lift); window.removeEventListener('blur', stop); };
  }, []);
  useEffect(() => { if (hidden) { set(0, 0); setKnob({ x: 0, y: 0 }); } }, [hidden]);

  const drag = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R;
    const k = Math.min(1, 1 / Math.max(0.001, Math.hypot(x, y)));
    set(x, y); setKnob({ x: x * k * R, y: y * k * R });
  };
  const end = () => { set(0, 0); setKnob({ x: 0, y: 0 }); };
  return (
    <div ref={base} className="stick" hidden={hidden} aria-hidden="true"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e); }}
      onPointerUp={end} onPointerCancel={end}>
      <i style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
