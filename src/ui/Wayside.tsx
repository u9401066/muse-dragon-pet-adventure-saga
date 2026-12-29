import { fieldNote, topics, type Note } from './nature/field-notes.ts';
/** 大道旁的觀察牌：走近讀一兩句，再翻手札小註；看過的收在手札「沿路看見的」 */
import { useState } from 'react';
import { cleftWalls } from './cleft-posts.ts';
import { Plate } from './Plate.tsx';
import { lookedAt, pageAt, pastPages, realm, roadPages, type RoadPage } from './realm.ts';
import { Remark } from './Notes.tsx';

const Leaf = ({ of: w, open, short }: { of: Pick<RoadPage, 'id' | 'name' | 'look' | 'note' | 'topic' | 'url'>; open: boolean; /** 翻開小註時把圖縮小，字才放得下 */ short?: boolean }) => <>
  <div className={open && short ? 'looking short' : 'looking'}><Plate src={w.url} /></div>
  {w.look.split('\n').map((p) => <p className="sample" key={p}>{p}</p>)}
  {open && cleftWalls[w.id] && <div className="looking short"><Plate src={cleftWalls[w.id]!} /></div>}
  {open && w.note && <Remark of={{ title: w.topic ?? w.name, text: w.note }} />}
</>;

const prefix=lookedAt('field-');
function observations(flags:readonly string[]) {
  const found=new Map<string,Note>();
  for(const flag of flags)if(flag.startsWith(prefix)){
    const note=fieldNote(realm(),flag.slice(lookedAt('').length));
    if(note)found.set(note.id,note);
  }
  return [...found.values()];
}

function FieldText({entry,open}:{entry:Note;open:boolean}) {
  return <>
    {entry.url && (open || entry.kind!=='沿路生態') && <div className="looking short"><Plate src={entry.url}/></div>}
    <p className="sample">{open ? (entry.kind==='沿路生態'?entry.look:'')+entry.note : entry.look}</p>
    {open && entry.remark && <Remark of={entry.remark}/>}
  </>;
}

function FieldVisit({entry,flags,onClose,onSkip}:{entry:Note;flags:readonly string[];onClose:()=>void;onSkip:()=>void}) {
  const [open,setOpen]=useState(false);
  const prior=observations(flags).filter(n=>n.group===entry.group && n.id!==entry.id);
  return <section className="sheet low">
    <h2>{entry.name}</h2>
    <div className="scroll" key={String(open)}>
      <FieldText entry={entry} open={open}/>
      {open && prior.map(old=><details key={old.id}><summary>上回看到的　{old.name}</summary><p>{old.kind==='沿路生態'?old.look:old.note}</p></details>)}
    </div>
    <div className="row">
      <button type="button" data-back className={open?'go':'quiet'} onClick={open?onClose:onSkip}>{open?'記進手札':'先離開'}</button>
      {!open && <button type="button" className="go" onClick={()=>setOpen(true)}>{entry.inspect}</button>}
    </div>
  </section>;
}

export function Lookout({ id, onClose, onSkip=onClose, flags=[] }: { id: string; onClose: () => void; onSkip?:()=>void; flags?:readonly string[] }) {
  const [open, setOpen] = useState(false), w = pageAt.get(id)!;
  const field=id.startsWith('field-') && fieldNote(realm(),id);
  if(field) return <FieldVisit entry={field} flags={flags} onClose={onClose} onSkip={onSkip}/>;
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
  const fields=observations(flags);
  if (!found.length && !fields.length) return null;
  return <>{topics.map(kind=>{
    const pages=fields.filter(w=>w.kind===kind);
    return pages.length>0 && <section key={kind}>
      <h3>{kind}</h3>
      {pages.map(w=><article key={w.id}>
        <button type="button" className="found" aria-expanded={open===w.id} onClick={()=>setOpen(open===w.id?'':w.id)}><span><b>{w.name}</b><small>{open===w.id?'收起':'翻開'}</small></span></button>
        {open===w.id && <FieldText entry={w} open/>}
      </article>)}
    </section>;
  })}
    {found.length>0 && <><h3>沿路看見的</h3>
    {found.map((w) => <article key={w.id}>
      <button type="button" className="found" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? '' : w.id)}><span><b>{w.name}</b><small>{open === w.id ? '收起' : '翻開'}</small></span></button>
      {open === w.id && <Leaf of={w} open />}</article>)}
    <p className="soft">看過 {found.length} 處。沿途一共有 {roadPages.length + old.length} 處。</p></>}</>;
}
