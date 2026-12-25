/** 大道旁的觀察牌：走近讀一兩句，再翻手札小註；看過的收在手札「沿路看見的」 */
import { useState } from 'react';
import type { Wayside } from '../content/schema.ts';
import { WAYSIDE } from './art-list.ts';
import { Plate } from './Plate.tsx';
import { lookedAt, waysides } from './realm.ts';
import { Remark } from './StoryPanel.tsx';

const Leaf = ({ of: w, open, short }: { of: Wayside; open: boolean; /** 翻開小註時把圖縮小，字才放得下 */ short?: boolean }) => <>
  <div className={open && short ? 'looking short' : 'looking'}><Plate src={WAYSIDE[w.id]!} /></div>
  <p className="sample">{w.look}</p>
  {open && <Remark of={{ title: w.name, text: w.note }} />}
</>;

export function Lookout({ id, onClose }: { id: string; onClose: () => void }) {
  const [open, setOpen] = useState(false), w = waysides.find((e) => e.id === id)!;
  return <section className="sheet low">
    <h2>{w.name}</h2>
    <div className="scroll"><Leaf of={w} open={open} short /></div>
    <div className="row">{!open && <button type="button" className="quiet" onClick={() => setOpen(true)}>翻開手札小註</button>}
      <button type="button" className="go" onClick={onClose}>繼續走</button></div>
  </section>;
}

export function WaysideBook({ flags }: { flags: readonly string[] }) {
  const [open, setOpen] = useState(''), found = waysides.filter((w) => flags.includes(lookedAt(w.id)));
  if (!found.length) return null;
  return <><h3>沿路看見的</h3>
    {found.map((w) => <article key={w.id}>
      <button type="button" className="found" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? '' : w.id)}><span><b>{w.name}</b><small>{open === w.id ? '收起' : '翻開'}</small></span></button>
      {open === w.id && <Leaf of={w} open />}</article>)}
    <p className="soft">看過 {found.length} 處。大道旁一共有 {waysides.length} 處。</p></>;
}
