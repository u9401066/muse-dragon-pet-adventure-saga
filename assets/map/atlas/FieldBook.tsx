import { useEffect, useState } from 'react';
import { urlOf } from '../../../src/ui/bundle.ts';
import { pages, seen, type Note } from './index.ts';
import { plates } from './plates.ts';

type Points = readonly (readonly [number,number])[];
type Area = { zone: string; points: Points };
export function finds({zone, points}: Area) {
  const all = pages.filter(p => p.zone === zone);
  return { all, count: all.filter(p => seen(p, points)).length };
}

function Leaf({entry}: {entry: Note}) {
  const plate = plates[entry.id]!;
  const [picture, setPicture] = useState(''), [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false), [open, reveal] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    void urlOf(plate.src).then(url => { if (live) setPicture(url); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [entry.id, attempt]);
  return <div className="leaf scroll">
    <h2>{entry.title}</h2><p className="soft">{entry.hint}</p>
    {failed ? <button className="quiet" type="button" onClick={()=>{setPicture('');retry(attempt+1);}}>重新載入圖畫</button>
      : picture ? <div className="print"><img src={picture} alt={entry.title} style={{top: (-plate.offset * 100) + "%",height: (plate.count * 100) + "%"}} onError={()=>setFailed(true)} /></div> : <p>正在翻頁…</p>}
    <p>{entry.look}</p>
    {open ? <p className="answer" ref={el => el?.scrollIntoView({block: "nearest"})}><strong>手札小註</strong>{entry.note}</p>
      : <button className="go" type="button" onClick={()=>reveal(true)}>翻開手札小註</button>}
  </div>;
}

/** 以城鎮圖已探查的格子解鎖，不另存欄位。一次只讀開啟的那一頁。 */
export function FieldBook({zone, points, name, back}: Area & { name: string; back: () => void }) {
  const {all, count} = finds({zone, points});
  const [entry, choose] = useState<Note | null>(null);
  return <section className="sheet fieldbook">
    <div className="binding"><b>{name} · 山海手札</b><span>{count} / {all.length}</span></div>
    {entry ? <Leaf key={entry.id} entry={entry}/> : <div className="scroll">
      <p className="soft">走到線索附近，手札就會添上一幅畫。</p>
      {all.map(p => {
        const found = seen(p, points);
        return <button key={p.id} type="button" disabled={!found} onClick={()=>choose(p)}>
          <i aria-hidden="true">{found ? '✦' : '◇'}</i><span>{found ? p.title : p.hint}
          <small>{found ? p.hint : '還沒找到'}</small></span>{found && <b>›</b>}
        </button>;
      })}
    </div>}
    <div className="row">
      {entry && <button data-back className="quiet" type="button" onClick={()=>choose(null)}>目錄</button>}
      <button data-back={!entry || undefined} className="quiet" type="button" onClick={back}>回到地圖</button>
    </div>
  </section>;
}
