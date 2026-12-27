import { useEffect,useMemo,useRef,useState } from 'react';
import type { Pt } from '../engine/realm.ts';
import { ranges,reliefOf } from '../engine/landform/mountains.ts';
import { realm } from './realm.ts';
import { edge,side,examples,exampleSheet,localSheet,overview,survey,type Sheet,type SheetData } from './peak-survey.ts';
import { paint } from './peak-paint.ts';

const input={width:'100%',minHeight:44,font:'inherit',color:'#413221',background:'#fffdf6',border:'1px solid #b99c70',borderRadius:4};

function MapView({data}:{data:SheetData}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [interval,change]=useState(data.auto),[point,measure]=useState<Pt>();
  useEffect(()=>{paint(canvas.current!,data,interval,realm());},[data,interval]);
  const {s}=data,scale=[1,2,5,10,20,50].find(n=>s.km<=n*6)??50;
  const k=point?point[0]+side*point[1]:0;
  return <>
    <label>相鄰等高線相差
      <select value={interval} onChange={e=>change(Number(e.target.value))} style={input}>
        {data.intervals.map(n=><option key={n} value={n}>{n} 公尺{n===data.auto?'（建議）':''}</option>)}
      </select>
    </label>
    <figure style={{padding:6,background:'#fff9e9'}}>
      <div style={{position:'relative'}}>
        <canvas aria-label={s.name+'等高線，點圖量高度'} role="img" ref={canvas} width={768} height={768}
          style={{width:'100%',height:'auto',display:'block',cursor:'crosshair'}}
          onClick={e=>{
            const a=e.currentTarget.getBoundingClientRect();
            const grid=(x:number)=>Math.min(edge,Math.max(0,Math.round(x*edge)));
            measure([grid((e.clientX-a.left)/a.width),grid((e.clientY-a.top)/a.height)]);
          }}/>
        {point&&<i aria-hidden="true" style={{position:'absolute',pointerEvents:'none',left:point[0]/edge*100+'%',top:point[1]/edge*100+'%',
          width:12,height:12,border:'2px solid white',boxShadow:'0 0 0 2px #2c2821',borderRadius:'50%',transform:'translate(-50%,-50%)'}}/>}
      </div>
      <figcaption>
        <div style={{display:'flex',alignItems:'center',gap:6}}>
          <i style={{width:100*scale/s.km+'%',border:'2px solid',borderTop:0,height:6,boxSizing:'border-box'}}/>
          {scale} 公里<b style={{marginLeft:'auto'}}>↑ 北</b>
        </div>
        圖寬 {s.km} 公里，等高距 {interval} 公尺。
        <div aria-live="polite">{!point?'點圖量海拔。線愈密，坡愈陡。':data.mask[k]===2?'這裡還有霧。':data.mask[k]?'這裡是水面。':s.reference!==undefined&&data.z[k]!<=0?'接近海平面，低地讀值有誤差。':'這裡海拔約 '+Math.round(data.z[k]!)+' 公尺。'}</div>
      </figcaption>
    </figure>
    {s.peaks.length>0&&<p>{s.peaks.map((p,i)=><span key={i} style={{display:'inline-block',marginRight:12}}>{i+1}　{p.label} 約 {Math.round(reliefOf(p).altitude)} 公尺</span>)}</p>}
  </>;
}

function LoadSheet({sheet}:{sheet:Sheet}){
  const [data,ready]=useState<SheetData>();
  useEffect(()=>{
    const iterator=survey(sheet,realm());
    function tick(){
      const end=performance.now()+5;
      do{
        const part=iterator.next();
        if(part.done){ready(part.value);return;}
      }while(performance.now()<end);
      frame=requestAnimationFrame(tick);
    }
    let frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[sheet]);
  return data?<MapView data={data}/>:<p role="status" style={{aspectRatio:'1'}}>正在畫等高線……</p>;
}

function Sheets({at}:{at:Pt}){
  const r=realm();
  const groups=ranges.map(g=>({...g,peaks:g.peaks.filter(p=>!r.fade(...p.at))})).filter(g=>g.peaks.length);
  const initial=groups.findIndex(g=>g.peaks.some(p=>p.at.join()===at.join()));
  const [id,select]=useState(Math.max(0,initial));
  const group=groups[id],pair=id-groups.length;
  const [focus,look]=useState(initial<0?-1:groups[initial]!.peaks.findIndex(p=>p.at.join()===at.join()));
  const [tw,toggle]=useState(false);
  const [km,zoom]=useState(8);
  const peak=group?.peaks[focus];
  const sheet=useMemo(()=>group?(peak?localSheet(peak,km):overview(group)):exampleSheet(pair,tw),
    [id,focus,km,tw]);
  const example=examples[pair];
  return <>
    <select aria-label="山群或臺灣對照" style={input} value={id}
      onChange={e=>{select(Number(e.target.value));look(-1);toggle(false);zoom(8);}}>
      <optgroup label="王國山群">{groups.map((g,i)=><option key={g.name} value={i}>{g.range}・{g.name}</option>)}</optgroup>
      <optgroup label="和臺灣比一比">{examples.map(([a,b],i)=><option key={a} value={i+groups.length}>{a}與{b}</option>)}</optgroup>
    </select>
    {group&&<select aria-label="全景或單峰" style={{...input,marginTop:6}} value={focus}
      onChange={e=>{look(Number(e.target.value));zoom(8);}}>
      <option value={-1}>看整組山</option>
      {group.peaks.map((p,i)=><option key={i} value={i}>近看 {i+1}　{p.label}</option>)}
    </select>}
    {peak&&<button type="button" onClick={()=>zoom(km===8?4:8)}>{km===8?'放大到 4 公里':'退回 8 公里'}</button>}
    {example&&<button type="button" onClick={()=>toggle(!tw)}>{example[2]}・{sheet.name}　換看{example[tw?0:1]} ›</button>}
    <LoadSheet key={[id,focus,km,tw].join()} sheet={sheet}/>
    <p>{example?example[tw?4:3]:peak?'從山頂往東、西、南、北各走一樣遠。哪個方向下坡最快？試試看沿途要跨過幾條線。':
      id===0?'找出主峰和東峰。試著在兩座山之間量量看，最低得走到哪個高度才能接著上坡？':group?.note}</p>
    <small>每五條線加粗一條。各圖分開設色。比較兩地的坡度，記得先看比例尺和等高距。{example&&'臺灣地形依 Mapzen Terrain Tiles 高程重繪，圖上沒標出坑道和步道。'}</small>
  </>;
}

export function PeakSheets({at}:{at:Pt}){
  const [open,toggle]=useState(false);
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>讀等高線　看山群、量海拔、對照臺灣</summary>
    {open&&<Sheets key={at.join()+'-'+realm().mistStep} at={at}/>}
  </details>;
}
