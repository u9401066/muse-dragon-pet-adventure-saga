import { useState } from 'react';
import type { Pt } from '../engine/realm.ts';
import { riverDirectory } from './WaterChart.tsx';

const size=10;
function RiverList({locate}:{locate:(at:Pt,water:boolean)=>void}){
  const [term,search]=useState(''),[page,turn]=useState(0);
  const query=term.trim().replaceAll('台','臺');
  const rows=riverDirectory().filter(s=>s.name.includes(query));
  const first=page*size;
  return <section aria-label="河名索引" className="place-finder">
    <div>
      <input type="search" aria-label="查河名" placeholder="查河名" value={term}
        onChange={e=>{search(e.target.value);turn(0);}}/>
    </div>
    <p className="soft">點河名到水文圖上找。想知道淺藍色的小溪往哪裡流，可以直接點圖上的溪流。</p>
    <small aria-live="polite">{rows.length?'共 '+rows.length+' 筆，第 '+(page+1)+'／'+Math.ceil(rows.length/size)+' 頁':'這一帶還找不到相符的河名。'}</small>
    {page>0 && <button type="button" onClick={()=>turn(page-1)}>回上一頁</button>}
    {rows.slice(first,first+size).map(s=><button type="button" key={s.name} onClick={()=>locate(s.at,true)}>
      {s.name}<span>　›</span>
    </button>)}
    {first+size<rows.length && <button type="button" onClick={()=>turn(page+1)}>再看下一頁　›</button>}
  </section>;
}

export function RiverBook({locate}:{locate:(at:Pt,water:boolean)=>void}){
  const [opened,open]=useState(false);
  return <details onToggle={e=>open(e.currentTarget.open)}>
    <summary>查河名與水系　›</summary>
    {opened && <RiverList locate={locate}/>}
  </details>;
}
