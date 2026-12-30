import { readRoad } from './road/read.ts';
import { Explore } from './road/Explore.tsx';
import { boundsFor } from '../../assets/maps/ways085/sheet.ts';
import { glimpses } from './road/glimpses.ts';
import { FieldSketch } from './nature/FieldSketch.tsx';
import { observations } from './nature/observations.ts';
import { RoadProfile } from './nature/RoadProfile.tsx';
import { fieldNote, topics, type Note } from './nature/field-notes.ts';
/** 大道旁的觀察牌：走近讀一兩句，再翻手札小註；看過的收在手札「沿路看見的」 */
import { useState } from 'react';
import { cleftWalls } from './cleft-posts.ts';
import { Plate } from './Plate.tsx';
import { lookedAt, pageAt, pastPages, realm, roadPages, type RoadPage } from './realm.ts';
import { Remark } from './Notes.tsx';

const Leaf = ({ of: w, open, short }: { of: Pick<RoadPage, 'id' | 'name' | 'look' | 'note' | 'topic' | 'url'>; open: boolean; /** 翻開小註時把圖縮小，字才放得下 */ short?: boolean }) => <>
  <div className={open && short ? 'looking short' : 'looking'}><Plate src={w.url} crop={w.id.startsWith('verge-')?boundsFor.get(w.url):undefined} alt={w.name} /></div>
  {w.look.split('\n').map((p) => <p className="sample" key={p}>{p}</p>)}
  {open && cleftWalls[w.id] && <div className="looking short"><Plate src={cleftWalls[w.id]!} /></div>}
  {open && w.note && <Remark of={{ title: w.topic ?? w.name, text: w.note }} />}
</>;

// 這是手札裡俯看古道的草圖。兩道方孔是工匠留下的，水窪的形狀才是步伐。
function Footsteps({point}:{point?:(i:number)=>void}) {
  return <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:3,margin:'0 auto 6px',maxWidth:point?'100%':162}}>
    {['第一塊','第二塊','第三塊','第四塊'].map((name,i)=>{
      const slab=<svg viewBox="0 0 64 90" style={{display:'block',width:'100%'}} aria-hidden="true">
        <path fill="#a99778" stroke="#614b32" d="M2 4 59 2 62 12 60 82 55 88 4 86 1 76Z"/>
        <path fill="#d8c9a9" stroke="#614b32" d="M2 4 58 2 62 12 61 74 55 80 4 78 1 70Z"/>
        <path fill="#725e42" d="M10 79h7v5h-7zm33 1h7v5h-7z"/>
        <path fill="none" stroke="#ae9a78" strokeWidth="1.2" d="m2 18 13 5 5-6m9 62 6-6-2-6 9-5m19-41-5 5 2 6"/>
        <g transform={'translate(32 '+(i%2?53:28)+') rotate('+(i===3?180:0)+')'}>
          <path fill="#60847f" stroke="#3e514e" strokeWidth="1.5"
            d="M-17-5Q-12-10-5-7L7-19Q9-21 8-16L4-6 21-3Q26-1 21 1L4 4 8 16Q9 21 5 17L-6 6Q-14 9-17 5T-17-5Z"/>
          <path fill="none" stroke="#d0e2d9" strokeWidth="1.6" strokeLinecap="round" d="M-12-4l6-1 8-8M3-2l10 .6"/>
        </g>
      </svg>;
      return point?<button key={name} type="button" className="quiet" aria-label={name+(i===3?'，趾尖朝左':'，趾尖朝右')}
        style={{padding:3,minWidth:0}} onClick={()=>point(i)}>{slab}{name}</button>:<div key={name}>{slab}</div>;
    })}
  </div>;
}

function FieldPicture({entry}:{entry:Note}) {
  if(entry.group==="field-relic-wood" || entry.group==="field-relic-carving")return <FieldSketch wood={entry.group==="field-relic-wood"}/>;
  return entry.url ? <div className="looking short"><Plate src={entry.url}/></div> : null;
}

export function FieldText({entry,open,reading=false}:{entry:Note;open:boolean;reading?:boolean}) {
  const clue=entry.kind==='沿路生態' || entry.kind==='尋古';
  return <>
    {(open || !clue) && <FieldPicture entry={entry}/>}
    {(!open || (reading && entry.kind==='路上的故事') || (clue && (reading || !entry.study))) && <p className="sample">{entry.look}</p>}
    {reading && entry.group==='field-relic-track' && <Footsteps/>}
    {reading && entry.study && <p>{entry.study.prompt}</p>}
    {open && <p className="sample">{entry.note}</p>}
    {open && entry.profile && <RoadProfile line={entry.profile}/>}
    {open && entry.remark && <Remark of={entry.remark}/>}
  </>;
}

type SaveNote=(record?:string)=>void;
function FieldVisit({entry,flags,onClose,onSkip}:{entry:Note;flags:readonly string[];onClose:SaveNote;onSkip:()=>void}) {
  const [phase,setPhase]=useState<'look'|'tracks'|'study'|'result'>('look');
  const [hint,setHint]=useState(''),[page,setPage]=useState(entry);
  const prior=observations(flags).filter(n=>n.group===entry.group && n.id!==entry.id);
  const after=prior.at(-1)?.returnVisit,open=phase==='result';
  return <section className="sheet low">
    <h2>{page.name}</h2>
    <div className="scroll" key={phase}>
      {phase==='look' && after ? <p className="sample">{after}</p> :
        phase==='tracks' ? <>
          <p className="sample">從左往右看。水窪都有三根趾頭。找找看，哪一塊石板上的腳印跟另外三個走反了？</p>
          <Footsteps point={i=>{
            if(i===3){setHint('');setPhase('study');}
            else setHint('這一步朝右，另外還有兩步也朝右。再看看哪一步迎面走來。');
          }}/>
        </> :
        phase==='study' && entry.study ? <>
          {entry.group==='field-relic-track'?<Footsteps/>:<FieldPicture entry={entry}/>}
          <p className="sample">{entry.study.prompt}</p>
          <div style={{display:'grid',gap:8}}>
            {entry.study.choices.map(c=><button key={c.label} type="button" className="quiet" onClick={()=>{
              if(c.retry){setHint(c.retry);return;}
              if(c.record)setPage(fieldNote(realm(),c.record)!);
              setPhase('result');
            }}>{c.label}</button>)}
          </div>
        </> : <FieldText entry={page} open={open}/>}
      {open && prior.filter(old=>old.id!==page.id).map(old=><details key={old.id}><summary>上回看到的　{old.name}</summary>
        <p>{old.kind==='沿路生態'?old.look:old.note}</p></details>)}
    </div>
    {phase!=='result' && hint && <p role="status">{hint}</p>}
    <div className="row">
      <button type="button" data-back className={open?'go':'quiet'} onClick={()=>open?onClose(page.id):onSkip()}>{open?'記進手札':'先離開'}</button>
      {phase==='look' && <button type="button" className="go"
        onClick={()=>setPhase(entry.group==='field-relic-track'?'tracks':entry.study?'study':'result')}>{after?'回想當時的辦法':entry.inspect}</button>}
    </div>
  </section>;
}

export function Lookout({ id, onClose, onSkip=onClose, flags=[], withDragon=true }: { withDragon?:boolean; id: string; onClose: SaveNote; onSkip?:()=>void; flags?:readonly string[] }) {
  const [open, setOpen] = useState(false), entry = pageAt.get(id);
  const visit=entry && readRoad(entry,withDragon), w=visit ?? glimpses.get(id);
  const field=id.startsWith('field-') && fieldNote(realm(),id);
  if(field) return <FieldVisit entry={field} flags={flags} onClose={onClose} onSkip={onSkip}/>;
  if (!w) return <section className="sheet low"><button type="button" className="go" data-back onClick={onSkip}>繼續走</button></section>;
  const already=flags.includes(lookedAt(id));
  const look=w.look;
  const again=already && visit?.again;
  return <section className="sheet low">
    <h2>{w.name}</h2>
    <div className="scroll"><Leaf of={{...w,look:again || look}} open={open} short />
      {again && <details><summary>第一次來的時候</summary><p className="sample">{look}</p></details>}
      {visit?.kind==='探索' && !open && <Explore key={id} id={id}/>}
      {id.startsWith('nature-') && <p className="soft">翻開手札的「自然圖鑑」，找找看{w.topic}。</p>}</div>
    <div className="row">{!open && w.note && <button type="button" className="quiet" onClick={() => setOpen(true)}>翻開手札小註</button>}
      <button type="button" data-back className="go" onClick={()=>onClose()}>繼續走</button></div>
  </section>;
}

export function WaysideBook({ flags, withDragon=true }: { flags: readonly string[]; withDragon?:boolean }) {
  const [open, setOpen] = useState(''), read = new Set(flags), seen = (w: { id: string }) => read.has(lookedAt(w.id));
  const old = pastPages.filter(seen), found = [...roadPages.filter(seen).map(p=>readRoad(p,withDragon)), ...Array.from(glimpses.values()).filter(seen), ...old];
  const fields=observations(flags);
  if (!found.length && !fields.length) return null;
  return <>{topics.map(kind=>{
    const pages=fields.filter(w=>w.kind===kind);
    return pages.length>0 && <section key={kind}>
      <h3>{kind}</h3>
      {pages.map(w=><article key={w.id}>
        <button type="button" className="found" aria-expanded={open===w.id} onClick={()=>setOpen(open===w.id?'':w.id)}><span><b>{w.name}</b><small>{open===w.id?'收起':'翻開'}</small></span></button>
        {open===w.id && <FieldText entry={w} open reading/>}
      </article>)}
    </section>;
  })}
    {found.length>0 && <><h3>沿路看見的</h3>
    {found.map((w) => <article key={w.id}>
      <button type="button" className="found" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? '' : w.id)}><span><b>{w.name}</b><small>{open === w.id ? '收起' : '翻開'}</small></span></button>
      {open === w.id && <Leaf of={w} open />}</article>)}
    <p className="soft">看過 {found.length} 處。沿途一共有 {roadPages.length + glimpses.size + old.length} 處。</p></>}</>;
}
