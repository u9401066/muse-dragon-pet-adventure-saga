import { PeakSheets } from './PeakSheets.tsx';
import { MountainSlip } from './MountainSlip.tsx';
import type { Pt } from '../engine/realm.ts';
import { above, nearestPeak, ranges, reliefOf } from '../engine/landform/mountains.ts';
import { realm } from './realm.ts';

const visible=(p:Pt)=>!realm().fade(...p);
const round=Math.round;

export function MountainChart({at,level}:{at:Pt;level:number}){
  const picked=nearestPeak(at,.01)?.peak;
  const root=picked && above(picked,level);
  return <svg className="river-lines" viewBox="0 0 1200 1680" role="img" aria-label="山群與鞍部">
    {ranges.flatMap(g=>g.peaks.map(peak=>{
      if(!visible(peak.at))return null;
      const same=root && above(peak,level)===root;
      const [x,y]=peak.at;
      return <path key={peak.at.join()} transform={`translate(${x} ${y})`} d="M0 -7 L-6 4 H6Z"
        fill={peak===picked?'#a22b0f':same?'#034d53':'#f8ebca'} stroke={same?'#fff2c5':'#72401f'} strokeWidth={1.6}><title>{g.name+'・'+peak.label}</title></path>;
    }))}
    {picked?.saddle && visible(picked.saddle) && !reliefOf(picked).lake &&
      <circle cx={picked.saddle[0]} cy={picked.saddle[1]} r={4} fill="#fff3cf" stroke="#1e4041" strokeWidth={2}/>}
  </svg>;
}

export function peakNote(at:Pt,level:number){
  const match=nearestPeak(at,.01);
  if(!match)return '點三角形選一座山，看看哪些峰和它連在一起。';
  const {peak,group}=match, {altitude,lake}=reliefOf(peak);
  const name=group.name+'・'+peak.label;
  if(lake)return '湖心島。島頂比湖面高 40 公尺，四面都隔著水。';
  if(altitude<level)return name+'低於選定高度。試著把高度往下調。';
  const root=above(peak,level);
  const n=ranges.flatMap(g=>g.peaks).filter(p=>visible(p.at) && above(p,level)===root).length;
  return name+'。'+(n>1 ? '連同紅色這座，共有 '+n+' 個高點相連。':'這座峰和其他高點分開了。');
}

export function MountainBook({at,locate}:{at:Pt;locate:(p:Pt)=>void}){
  const match=visible(at) && nearestPeak(at,.01);
  const active=match && match.group;
  return <>
    <h3>一條山脈有幾座峰？</h3>
    <PeakSheets at={at}/>
    <MountainSlip />
    <p>只看比某條等高線更高的地方。兩座山中間的低處叫鞍部。選的高度比鞍部高，原本相連的山就分開了。</p>
    <p className="soft">紅色是你選的山，深綠色是和它相連的高點。調整高度，看看哪些三角形會變成淺色。</p>
    {match && match.peak.saddle && visible(match.peak.saddle) && !reliefOf(match.peak).lake &&
      <p>從{match.group.name}的{match.peak.label}沿稜線走到更高的山，至少得下到海拔約 {round(reliefOf(match.peak).base)} 公尺。圖上的小圓圈標出這處鞍部。</p>}
    {ranges.map(group=>{
      const peaks=group.peaks.filter(p=>visible(p.at));
      if(!peaks.length)return null;
      return <details key={group.name} open={group===active}>
        <summary>{group.range}　{group.name}（{peaks.length}）</summary>
        <p>{group.note}</p>
        {peaks.map(p=><button key={p.at.join()} type="button" onClick={()=>locate(p.at)}>
          <b>{p.label}</b><span>約 {round(reliefOf(p).altitude)} 公尺　›</span></button>)}
      </details>;
    })}
    <p className="soft">列出與周邊低處相差至少 20 公尺的高點，含丘陵與島嶼。山口能不能走，還要看坡度、積雪和路況。</p>
  </>;
}
