import { useState } from 'react';
import type { Pt } from '../engine/realm.ts';
import { riverDirectory } from './WaterChart.tsx';

const categories=['已標河道','沿海暫名','推估水系'];
const size=10;
function RiverList({locate}:{locate:(at:Pt,water:boolean)=>void}){
  const [term,search]=useState(''),[kind,filter]=useState(''),[page,turn]=useState(0);
  const query=term.trim().replaceAll('台','臺');
  const rows=riverDirectory().filter(s=>(!kind||s.kind===kind)&&
    (!query||s.name.includes(query)||s.destination?.includes(query)||s.near?.includes(query)));
  const first=page*size;
  return <section aria-label="河名索引" className="place-finder">
    <div>
      <input type="search" aria-label="查河名、河口或流向" placeholder="查河名、河口或流向" value={term}
        onChange={e=>{search(e.target.value);turn(0);}}/>
      <select aria-label="河道分類" value={kind} onChange={e=>{filter(e.target.value);turn(0);}}>
        <option value="">全部水系</option>
        {categories.map(k=><option key={k}>{k}</option>)}
      </select>
    </div>
    <p className="soft">點河名到水文圖上找。淺藍線是照地勢推算的，相連的支流合用一個名字。沿海幾條溪還在核對，先用暫名。</p>
    <small aria-live="polite">{rows.length?'共 '+rows.length+' 筆，第 '+(page+1)+'／'+Math.ceil(rows.length/size)+' 頁':'這一帶還找不到相符的河名。'}</small>
    {page>0 && <button type="button" onClick={()=>turn(page-1)}>回上一頁</button>}
    {rows.slice(first,first+size).map(s=><button type="button" key={s.name} onClick={()=>locate(s.at,true)}>
      {s.name}<span>{s.near?s.near+'・暫名':s.destination?'推估往'+s.destination:s.kind}　›</span>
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
