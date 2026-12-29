import { useState } from 'react';
import type { WalkLine } from './walk-lines.ts';

// 觀察物件就能讀完故事。想試著讀地形的人才展開，不影響手札、任務或獎勵。
export function RoadProfile({line}:{line:WalkLine}){
  const [answer,choose]=useState<number>();
  const {z,from,to}=line,low=Math.min(...z),high=Math.max(...z);
  const y=(n:number)=>104-72*(n-low)/Math.max(4,high-low);
  const points=z.map((n,i)=>(31+32*i)+','+y(n)).join(' ');
  const a=z[0]!,b=z[8]!,delta=Math.abs(a-b),correct=a>b?0:a<b?1:2;
  return <details className="sample">
    <summary style={{cursor:'pointer',paddingBlock:8}}>看看這段路的高低</summary>
    <div style={{fontSize:'0.9em'}}>左邊往{from}，右邊往{to}。紅點是故事發生的地方。</div>
    <svg role="img" aria-label={'從左到右的海拔，單位是公尺。'+z.join('、')} viewBox="0 0 318 149" style={{width:'100%',display:'block',maxWidth:460,margin:'auto'}}>
      <polygon fill="#9daa78" points={'31,113 '+points+' 287,113'}/>
      {z.map((n,i)=><path key={i} stroke="#b49866" strokeDasharray="3 4" d={'M'+(31+i*32)+' 113V'+y(n)}/>)}
      <polyline points={points} fill="none" stroke="#315b48" strokeWidth="3"/>
      {[0,4,8].map(i=><g key={i} textAnchor="middle" fontSize="17" fill="#352918">
        <circle cx={31+32*i} cy={y(z[i]!)} r="5" fill={i===4?'#9d351b':'#315b48'}/>
        <text x={31+32*i} y={y(z[i]!)-10}>{z[i]}</text>
        <text x={31+32*i} y={136}>{i===4?'這裡':'一公里'}</text>
      </g>)}
    </svg>
    <div>海拔以公尺為單位，兩側各走一公里，哪一端比較高？</div>
    <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBlock:8}}>
      {['左端','右端','一樣高'].map((label,i)=><button key={i} type="button" className="quiet" aria-pressed={answer===i}
        style={{flex:'1 1 auto',minHeight:44,padding:6}} onClick={()=>choose(i)}>{label}</button>)}
    </div>
    {answer!==undefined&&<p role="status">{answer===correct?'看對了！':'再看看左右兩端的數字。'}左端 {a} 公尺，右端 {b} 公尺，{delta?'相差 '+delta+' 公尺。':'兩邊一樣高。'}</p>}
  </details>;
}
