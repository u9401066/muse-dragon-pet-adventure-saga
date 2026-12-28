import { useState } from 'react';
import { borderPosts, keep } from './border-posts.ts';
import { Plate } from './Plate.tsx';
import type { Pt } from '../engine/realm.ts';

const sites = [keep,...borderPosts];
const stories: Record<string,string> = {
  'q6-who-is-in-the-middle':'road-tower',
  'q6-milestone-twelve':'border-rope',
  'q6-pole-across':'border-raft',
  'q6-first-time-past-the-bar':'border-arch',
  'w5-counting-in-the-fog':'border-flag',
};

export function BorderNotes({id,locate}:{id?:string;locate?:(at:Pt,water:boolean)=>void}){
  const [open,setOpen]=useState(false),[current,select]=useState(keep.id);
  const site=sites.find(s=>s.id===(id?stories[id]:current));
  if(!site)return null;
  return <details onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary style={{cursor:'pointer',paddingBlock:10}}>{id?'看小圖　'+site.name:'路塔與邊關　跟著騎士認路'}</summary>
    {open&&<article>
      {!id&&<select aria-label="選一處看小圖" style={{font:'inherit',width:'100%',minHeight:44}} value={current} onChange={e=>select(e.target.value)}>
        {sites.map(place=><option key={place.id} value={place.id}>{place.name}</option>)}
      </select>}
      <div className="border-sketch" role="img" aria-label={site.name}><Plate src={site.url}/></div>
      <b>{site.topic}</b>
      <p>{site.look}</p>
      <p>{site.note}</p>
      {site===keep&&<details>
        <summary style={{cursor:'pointer',paddingBlock:10}}>拿一把尺，找四個村子</summary>
        <svg viewBox="0 0 300 90" role="img" aria-label="從路塔往東，四村分別在零、五、十二、二十四公里處" style={{width:'100%',display:'block'}}>
          <path d="M18 41H282" stroke="#60371e" strokeWidth="2"/>
          {Array.from({length:25},(_,km)=><path key={km} d={`M${18+km*11} 41v7`} stroke="#60371e"/>)}
          {[0,5,12,24].map((km,i)=><g key={km} transform={`translate(${18+km*11} 41)`} fill="#543215" fontSize="16" textAnchor="middle">
            <circle r="5" fill="#923818"/><text y="-14">{'一二三四'[i]}村</text><text y="28">{km}</text>
          </g>)}
        </svg>
        <p>每一小格是一公里。從第一村走到第四村，走到一半，會在哪個村子？要是從第二村出發呢？</p>
      </details>}
      {locate&&<button type="button" onClick={()=>locate('art' in site?site.art:site.at,site.id==='border-raft'||site.id==='border-arch')}>在{site.id==='border-raft'||site.id==='border-arch'?'水文':'等高線'}圖上找{site.name}　›</button>}
    </article>}
  </details>;
}
