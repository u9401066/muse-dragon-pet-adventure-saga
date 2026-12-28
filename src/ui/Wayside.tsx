/** 大道旁的觀察牌：走近讀一兩句，再翻手札小註；看過的收在手札「沿路看見的」 */
import { useState } from 'react';
import { cleftWalls } from './cleft-posts.ts';
import { Plate } from './Plate.tsx';
import { lookedAt, pageAt, pastPages, roadPages, type RoadPage } from './realm.ts';
import { Remark } from './Notes.tsx';

const Leaf = ({ of: w, open, short }: { of: Pick<RoadPage, 'id' | 'name' | 'look' | 'note' | 'topic' | 'url'>; open: boolean; /** 翻開小註時把圖縮小，字才放得下 */ short?: boolean }) => <>
  <div className={open && short ? 'looking short' : 'looking'}><Plate src={w.url} /></div>
  <p className="sample">{w.look}</p>
  {open && cleftWalls[w.id] && <div className="looking short"><Plate src={cleftWalls[w.id]!} /></div>}
  {open && w.note && <Remark of={{ title: w.topic ?? w.name, text: w.note }} />}
</>;

export function Lookout({ id, onClose }: { id: string; onClose: () => void }) {
  const [open, setOpen] = useState(false), w = pageAt.get(id)!;
  return <section className="sheet low">
    <h2>{w.name}</h2>
    <div className="scroll"><Leaf of={w} open={open} short />
      {id.startsWith('nature-') && <p className="soft">翻開手札的「自然圖鑑」，找找看{w.topic}。</p>}</div>
    <div className="row">{!open && w.note && <button type="button" className="quiet" onClick={() => setOpen(true)}>翻開手札小註</button>}
      <button type="button" data-back className="go" onClick={onClose}>繼續走</button></div>
  </section>;
}

export function WaysideBook({ flags }: { flags: readonly string[] }) {
  const [open, setOpen] = useState(''), seen = (w: { id: string }) => flags.includes(lookedAt(w.id)), old = pastPages.filter(seen), found = [...roadPages.filter(seen), ...old];
  if (!found.length) return null;
  return <><h3>沿路看見的</h3>
    {found.map((w) => <article key={w.id}>
      <button type="button" className="found" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? '' : w.id)}><span><b>{w.name}</b><small>{open === w.id ? '收起' : '翻開'}</small></span></button>
      {open === w.id && <Leaf of={w} open />}</article>)}
    <p className="soft">看過 {found.length} 處。沿途一共有 {roadPages.length + old.length} 處。</p></>;
}
