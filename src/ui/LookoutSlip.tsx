import { useId, useState } from 'react';
import hill from '../../assets/map/height074/optic/hill.webp';
import lenses from '../../assets/map/height074/optic/lenses.webp';
import instrument from '../../assets/map/height074/optic/instrument.webp';
import { Plate } from './Plate.tsx';

// 手札重演不授予進度。任務可另外傳入真正的喚名結果，只有成功才讓鏡面回暖。
export function LookoutGlass({ named, onCall }: { named: boolean; /** 沒給就不畫「喚名」，由外面放 */ onCall?: () => void }) {
  const [centered, center] = useState(false);
  const [zoom, magnify] = useState(false), round = useId();
  const near = named && zoom;
  const lamp = named && (!near || centered);
  const message = !named ? '鏡面蒙著一層白霧。銅環上的浪花，跟腳下的石座刻得一模一樣。'
    : !lamp ? '怎麼只剩下海？把銅環轉回去，先找塔。'
    : near ? '海霧散開了一會兒。燈沒亮。燈旁站著一個人，一動也不動。'
    : centered ? '塔在正中間了。再轉一格試試看。'
    : '銅環暖了，鏡片清楚了。很遠很遠的海上，還飄著一點霧。右邊有座塔！';
  const button = { minHeight: 44, padding: '6px 12px', font: 'inherit', flex: '1 1 auto' };
  return <section>
    <svg viewBox="0 0 300 176" role="img" aria-label={message} style={{width:'100%',display:'block'}}>
      <circle cx="150" cy="88" r="84" fill="#8c6539" stroke="#614429" strokeWidth="3"/>
      {/* 圓從鏡片正中間量。用 CSS 的 circle(50%) 會把露出去的海和雲也算進去，圓就歪了 */}
      <clipPath id={round}><circle r="78"/></clipPath>
      <svg x="72" y="10" width="156" height="156" viewBox="-78 -78 156 156"><g clipPath={`url(#${round})`}>
        <rect x="-78" y="-78" width="156" height="156" fill="#c9dedb"/>
        {/* 放大到 64 倍，鏡筒裡只裝得下塔頂，看不到海面 */}
        {!(near && lamp) && <><rect x="-78" y="11" width="156" height="70" fill="#517981"/>
          <path d="M-74 26h29m68 30h23m-60-12h47m-80 0h10m73-18h50" stroke="#c0d9d4"/></>}
        {/* 塔又高又細，像一根針（d19 蒂莉說的） */}
        {lamp && <g transform={near ? 'translate(0 156) scale(4)' : `translate(${centered ? 0 : 46} 0)`}>
          <path d="M-3.4 16L-2.8-38H2.8L3.4 16" fill="#a28160"/>
          <path d="M-4-38V-44.5H4V-38Z" fill="#f9ecd1"/>
          <path d="M-5-44.5L0-50L5-44.5ZM-5-38H5" fill="#734637" stroke="#614429" strokeWidth=".6"/>
          <circle cx="-1.2" cy="-40.9" r="1.7" fill="#616e6c"/><path d="M-1.2-39.2V-38" stroke="#614429" strokeWidth=".6"/>
          <g fill="#2a3634" transform="translate(-.8 -32.1)"><circle cx="3.2" cy="-10" r=".55"/><path d="M2.8-9.45H3.6L4.1-7.5H3.72L3.8-6H3.34L3.2-7.3L3.06-6H2.6L2.68-7.5H2.3Z"/></g>
        </g>}
        <path d="M-80 8Q-35-8-2 9T80 6V24Q30 28 10 19T-80 22Z" fill="#e1eee8" opacity=".74"/>
        <rect key={named?"clear":"mist"} x="-78" y="-78" width="156" height="156" fill="#eff1e4" opacity={named?0:.94}
          >{named && <animate attributeName="opacity" from=".94" to="0" dur="1.1s" />}</rect>
      </g></svg>
      <g stroke="#60421f" strokeWidth="2"><path d="M67 88h15m136 0h15M150 5v15m0 136v15"/></g>
      <text x="5" y="165" fill="#54351d" fontSize="16">{named ? near ? '64 倍' : '16 倍' : ''}</text>
    </svg>
    <p aria-live="polite">{message}</p>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      {!named ? onCall && <button type="button" style={button} onClick={()=>{center(false);magnify(false);onCall();}}>喚名</button>
      : <>
        {!zoom && !centered && <button type="button" style={button} onClick={()=>center(true)}>對準塔</button>}
        <button type="button" style={button} onClick={()=>magnify(!zoom)}>{zoom?'轉回 16 倍':'轉到 64 倍'}</button>
      </>}
    </div>
    <small>視野示意圖，距離和大小沒有按比例畫。</small>
  </section>;
}

function Replay() {
  const [state, set] = useState<'sleep'|'ask'|'retry'|'awake'>('sleep');
  return <>
    <Plate src={hill} />
    <p>港邊的人照著古城留下的石座和銅環，重做了這支大鏡筒。你摸摸環上的刻字，只剩下「望□鏡」。</p>
    {state==='ask'||state==='retry' ? <>
      <Plate src={instrument} />
      <p aria-live="polite">{state==='retry'?'再摸摸石座，手指順著一道道浪花滑了過去。':'看著浪花，想想看，這支鏡筒望向哪裡？'}</p>
      {['山','海','林'].map(t=><button type="button" style={{minHeight:44,minWidth:48,font:'inherit',margin:4}} key={t}
        onClick={()=>set(t==='海'?'awake':'retry')}>{t}</button>)}
    </> : <LookoutGlass named={state==='awake'} onCall={()=>set('ask')}/>}
    {state==='awake' && <button type="button" style={{minHeight:44,font:'inherit'}} onClick={()=>set('sleep')}>再試一次</button>}
  </>;
}

export function LookoutSlip(){
  const [open, show] = useState(false);
  const [play, setPlay] = useState(false);
  return <details onToggle={e=>show(e.currentTarget.open)}>
    <summary style={{cursor:'pointer',paddingBlock:12}}>透鏡小註　鏡片清了，海上怎麼還有霧？</summary>
    {open && <>
      <figure style={{margin:0}}><Plate src={lenses}/>
        <figcaption>左邊的小鏡片是目鏡，右邊的大鏡片是物鏡。</figcaption>
      </figure>
      <p>三燈港這支望遠鏡用的透鏡，中間厚，邊緣薄。物鏡把遠方來的光聚在一起，在鏡筒裡形成塔的影像。你從目鏡望進去，就能把這個影像放大來看。</p>
      <p>鏡片冷了，水氣會在上頭結成小水滴。有些望遠鏡裝了加熱環，讓鏡片暖一點，就不容易起霧。會發熱的符文是故事裡的魔法。海上的霧離鏡片那麼遠，還得等風吹散。</p>
      <p><strong>千萬別用望遠鏡看太陽，會傷眼睛。</strong></p>
      <details onToggle={e=>setPlay(e.currentTarget.open)}><summary style={{cursor:'pointer',paddingBlock:12}}>試試看　喚回鏡筒的名字</summary>{play && <Replay/>}</details>
    </>}
  </details>;
}
