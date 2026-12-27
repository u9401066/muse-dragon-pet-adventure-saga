/** 讀懂的瞬間：打開一頁古字，它從看不懂變成讀得懂。點一下就直接看；減少動態與安心顯示時不演 */
import { useEffect, useState, type ReactNode } from 'react';
import { gentle } from '../../assets/gentle/mode.ts';
import { oldInk, type Ink } from './hand.ts';

const still = (): boolean => gentle() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Veil({ ink, text, art, again, children }: { ink?: Ink | undefined; text: string; /** 插圖占的位置，兩層才對得齊 */ art?: ReactNode; /** 讀到一半回來的，不再演一次 */ again: boolean; children: ReactNode }) {
  const [on, setOn] = useState(() => !!ink && !again && !still());
  useEffect(() => { const t = on && setTimeout(() => setOn(false), 3200); return () => { if (t) clearTimeout(t); }; }, []);
  return <div className={on ? `veil ${ink}` : 'veil'} onPointerDown={on ? () => setOn(false) : undefined}>
    {children}
    {on && ink === 'east' && <div className="scroll old-ink" aria-hidden="true">{art}{text.split('\n\n').map((p, i) => <p key={i}>{oldInk(p).map((r, k) => (r.seal ? <b key={k}>{r.text}</b> : <span key={k}>{r.text}</span>))}</p>)}</div>}
  </div>;
}
