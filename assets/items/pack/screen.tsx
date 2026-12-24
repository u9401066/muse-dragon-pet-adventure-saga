import { useRef, useState, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Item } from '../../../src/content/schema.ts';
import { perkText, perksOf, sideText } from '../../../src/engine/gear.ts';
import { DRAGON_SLOTS, type Slot } from '../../../src/save/types.ts';
import { LIMIT, item, kg, load, move, slots, startingPack, valid, weight, type Pack, type Place } from './model.ts';

declare const art: Record<string, string>;
const KEY = 'lorne.pack.preview.v1';
const filters = { all:'全部', gear:'裝備', food:'食物', tool:'用品', decor:'其他' };
const left: Slot[] = ['helm','armor','weapon','gloves','boots'];
const right: Slot[] = ['charm','ring','shield','belt'];
type Panel = 'stats' | 'guide' | 'confirm' | 'reset' | { id:string; from:Place } | { slot:Slot };
const locationName = { bag:'行囊', vault:'龍巢倉庫', worn:'穿戴中' };
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as Pack;
    if (valid(saved)) return saved;
  } catch { /* 私密瀏覽或舊格式可直接從試玩初始值開始。 */ }
  return startingPack();
}
function detail(i: Item) {
  if (i.kind === 'gear') return perkText(i);
  if (i.kind === 'food') return '飽食 +' + i.effect.hunger + '　心情 +' + i.effect.mood;
  if (i.kind === 'tool') return { hint:'喚名時劃掉一個錯誤選項', heal:'喚名時恢復 40 點體力', home:'回到長明城' }[i.use];
  return '龍巢擺設';
}

function Dialog({close,children}: {close:()=>void;children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  },[]);
  return <dialog ref={ref} aria-labelledby="panelTitle" onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="paper"><button className="close" aria-label="關閉" onClick={close}>×</button>{children}</div>
  </dialog>;
}

function Portrait({pack,dragon}:{pack:Pack;dragon:boolean}) {
  const w = pack.worn;
  const overlay = (slot:Slot) => {
    const id = w[slot];
    return id ? <img className={slot} src={art[id]} alt="" /> : null;
  };
  return <div className={dragon?'actor dragon':'actor'} aria-hidden="true">
    <img className="base" src={art[dragon?'dragon':'knight']} alt="" />
    {dragon ? <>{overlay('cape')}{overlay('bell')}{overlay('crest')}</>
      : <>{overlay('charm')}{overlay('weapon')}{overlay('shield')}</>}
  </div>;
}

function PackScreen() {
  const [pack, setPack] = useState(restore);
  const [dragon,setDragon] = useState(false);
  const [where, setWhere] = useState<'bag'|'vault'>('bag');
  const [filter,setFilter] = useState('all');
  const [sorted,setSorted] = useState(false);
  const [panel,setPanel] = useState<Panel|null>(null);
  const [num,setNum] = useState(1);
  const [toast,say] = useState('');
  const timer = useRef<number>(0);
  const grid = useRef<HTMLDivElement>(null);
  const open = (p: Panel|null) => { setPanel(p); setNum(1); say(''); };
  const close = () => open(null);
  function notice(msg:string) {
    window.clearTimeout(timer.current); say(msg);
    timer.current = window.setTimeout(()=>say(''),2600);
  }
  const owner = dragon?'幼龍':'希爾薇';
  const units = load(pack);
  const active = pack[where];
  const ids = Object.keys(active).filter(id=>filter==='all'||item(id).kind===filter);
  if(sorted) ids.sort((a,b)=>weight[b]!*active[b]!-weight[a]!*active[a]!);
  const worn = pack.worn;
  const showSlot = (s: Slot) => {
    const id = worn[s];
    return <button key={s} className={'socket'+(id?'':' empty')} aria-label={slots[s]+'，'+(id?item(id).name:'未穿戴')}
      onClick={()=>open(id?{id,from:'worn'}:{slot:s})}>
      {id?<img alt="" src={art[id]}/>:slots[s]}
    </button>;
  };
  function save(next:Pack) {
    setPack(next);close();
    try {
      localStorage.setItem(KEY,JSON.stringify(next));
      notice('已儲存這次整備');
    } catch { notice('瀏覽器無法儲存，這次整備只保留到關閉頁面。'); }
  }
  function body(p:Panel) {
    if(p==='guide')return <>
      <h2 id="panelTitle">旅人手札</h2>
      <p>點兩側裝備可卸下或替換。點名字旁的箭頭，替幼龍整備。右下角的金色圖示能查看全隊加成。</p>
      <p>行囊最多 30 公斤。穿在身上的裝備不占行囊負重。換下的物品會回到新裝備原本的位置。倉庫不限重。</p>
      <p>這是獨立試穿。銀甲底衣常駐，劍、盾、飾品與龍具會疊上立繪。其餘看裝備格與加成。確認後只儲存在這台裝置。</p>
      <button className="action" onClick={()=>open('reset')}>重設試玩</button></>;
    if(p==='reset')return <>
      <h2 id="panelTitle">重設試玩？</h2><p>還原起始裝備、行囊與倉庫，也會取代這台裝置上的試玩紀錄。正式遊戲存檔不受影響。</p>
      <div className="actions"><button className="action" onClick={close}>取消</button>
      <button className="action red" onClick={()=>{save(startingPack());setWhere('bag');setFilter('all');setSorted(false);setDragon(false)}}>重設</button></div></>;
    if(p==='stats') {
      const totals = perksOf(worn,item);
      const rows = Object.entries(totals).filter(([,n])=>n!==0);
      const names:Record<string,string> = {slash:'劍技傷害',breath:'龍息傷害',guard:'傷害減免',time:'作答時間',pace:'步行速度',sight:'探路範圍',stars:'開戰星星',berry:'額外星莓',hint:'提示次數'};
      return <><h2 id="panelTitle">隊伍加成</h2>
        {rows.length?rows.map(([k,n])=><p className="line" key={k}>{names[k]}<strong>{n>0?'+':''}{['hint','stars','berry'].includes(k)?n:Math.round(n*100)+'%'}</strong></p>):<p>還沒有裝備。</p>}
        <button className="action" onClick={close}>返回</button></>;
    }
    if(p==='confirm')return <>
      <h2 id="panelTitle">確認整備</h2>
      <p className="line">行囊負重<strong>{kg(units)} / 30 公斤</strong></p>
      <p>還能帶 {kg(LIMIT-units)} 公斤。已穿戴 {Object.values(worn).filter(Boolean).length} 件裝備。</p>
      <p>只會儲存這台裝置上的試穿與收納配置。</p>
      <div className="actions"><button className="action" onClick={close}>再看看</button>
      <button className="action red" onClick={()=>save(pack)}>儲存整備</button></div></>;
    if('slot' in p) {
      const candidates = (['bag','vault'] as const).flatMap(from=>Object.keys(pack[from]).filter(id=>{
        const it=item(id);return it.kind==='gear'&&it.slot===p.slot;
      }).map(id=><button className="choice" key={id} onClick={()=>open({id,from})}>
        <img alt="" src={art[id]}/><span>{item(id).name}<small>{detail(item(id))}</small></span><small>{locationName[from]}</small></button>));
      return <><h2 id="panelTitle">選擇{slots[p.slot]}</h2>{candidates.length?candidates:<p>行囊和倉庫裡沒有可替換的{slots[p.slot]}。</p>}</>;
    }
    const { id,from }=p, i=item(id);
    const count=from==='worn'?1:pack[from][id]!;
    const old=i.kind==='gear'?worn[i.slot]:null;
    const to=from==='bag'?'vault':'bag';
    const action=from==='worn'?'卸到行囊':to==='bag'?'放進行囊':'存入倉庫';
    const take=move(pack,{id,from,to,count:num});
    const locked=i.kind==='gear'&&!!i.curse;
    const swap=i.kind==='gear'&&from!=='worn'?move(pack,{id,from,to:'worn',count:1}):null;
    const max=Math.min(count,Math.floor((LIMIT-units)/weight[id]!));
    function apply(dest: Place){
      const r=move(pack,{id,from,to:dest,count:dest==='worn'?1:num});
      if (!r.ok)return;
      setPack(r.pack); close();
      if(i.kind==='gear' && dest==='worn')setDragon(DRAGON_SLOTS.includes(i.slot));
      notice(i.name + (dest==='worn'?'已穿戴':'已放入'+locationName[dest]));
    }
    return <>
      <div className="focus"><img src={art[id]} alt=""/><div>
        <small>{locationName[from]}　{ i.kind==='gear'?slots[i.slot]+' · '+(DRAGON_SLOTS.includes(i.slot)?'幼龍':'希爾薇'): '共 '+count+' 件' }</small>
        <h2 id="panelTitle">{i.name}</h2><strong>{detail(i)}</strong>
      </div></div>
      <p>{i.text}</p>
      {i.kind==='gear'&&i.curse&&<p className="warn">詛咒效果為{sideText(i.curse.side)}。戴上後鎖定，試玩版只能重設，正式遊戲需打贏解咒戰。</p>}
      {old&&from!=='worn'&&<p className="compare">換下 {item(old).name}　{detail(item(old))}<br/>原裝備將放回{locationName[from]}。</p>}
      {count>1&&<div className="step">
        <button aria-label="減少" disabled={num===1} onClick={()=>setNum(num-1)}>−</button>
        <b>{num} / {count}</b>
        <button aria-label="增加" disabled={num===count} onClick={()=>setNum(num+1)}>＋</button>
        <button onClick={()=>setNum(count)}>全部</button>
        {from==='vault'&&max>0&&max<count&&<button onClick={()=>setNum(max)}>可帶 {max}</button>}
      </div>}
      <p className="line">{kg(weight[id]!)} 公斤{num>1?' × '+num:''}<strong>{action}後 {kg(units)} → {kg(units+(to==='bag'?1:-1)*weight[id]!*num)} 公斤</strong></p>
      {!take.ok&&<p className="warn" role="status">{action}時，{take.reason}</p>}
      {swap&&(!swap.ok?<p className="warn">穿戴時，{swap.reason}</p>:<p>穿戴後負重 {kg(units)} → {kg(load(swap.pack))} 公斤</p>)}
      {from==='worn'&&i.kind==='gear'&&!locked&&<button className="action" onClick={()=>open({slot:i.slot})}>查看可替換裝備</button>}
      <div className="actions">
        <button className={'action'+(i.kind==='gear'?'':' red')} disabled={!take.ok} onClick={()=>apply(to)}>
          {action}
        </button>
        {swap&&<button className="action red" disabled={!swap.ok} onClick={()=>apply('worn')}>{locked?'接受詛咒並穿戴':old?'替換裝備':'穿戴'}</button>}
        {from==='worn'&&!locked&&<button className="action red" onClick={()=>apply('vault')}>卸到倉庫</button>}
      </div>
    </>;
  }
  return <main>
    <header><img src={art.bag} alt=""/><h1>行囊與裝備</h1><span aria-label="385 金幣"><img alt="" src={art.coins}/>385</span>
      <button aria-label="說明與重設" onClick={()=>open('guide')}>?</button></header>
    <section className="scene" aria-label={owner+'的裝備'}>
      <Portrait pack={pack} dragon={dragon}/>
      <div className="rack">{(dragon?['crest','cape'] as Slot[]:left).map(showSlot)}</div>
      <div className="rack">{(dragon?['bell'] as Slot[]:right).map(showSlot)}
        <button className="socket stats" aria-label="隊伍加成" onClick={()=>open('stats')}><i/><i/><i/></button>
      </div>
      <div className="who"><button aria-label="上一位" onClick={()=>setDragon(!dragon)}>◀</button>
        <button aria-label={'切換到'+(dragon?'希爾薇':'幼龍')} onClick={()=>setDragon(!dragon)}>{owner}</button>
        <button aria-label="下一位" onClick={()=>setDragon(!dragon)}>▶</button></div>
    </section>
    <nav aria-label="收納位置">{(['bag','vault'] as const).map(k=>
      <button className={'action'+(where===k?' red':'')} key={k} aria-pressed={where===k}
        onClick={()=>{setWhere(k);setFilter('all');grid.current?.scrollTo(0,0)}}>
        <img alt="" src={k==='bag'?art.bag:art.dragon}/>{locationName[k]}</button>)}</nav>
    <div className="weight" aria-label="行囊負重"><span>負重　{kg(units)} / 30</span>
      <div role="meter" aria-label="公斤" aria-valuemin={0} aria-valuemax={30} aria-valuenow={units/10}>
        <div style={{width: units/LIMIT*100+'%',backgroundColor:units===LIMIT?'#d34521':'#f29d24'}}/></div>
    </div>
    <div className="categories">{Object.entries(filters).map(([key,name])=>
      <button key={key} aria-pressed={filter===key} onClick={()=>{setFilter(key);grid.current?.scrollTo(0,0)}}>{name}</button>)}</div>
    <div className="grid" ref={grid} aria-label={locationName[where]}>
      {ids.map(id=><button key={id} className="tile" aria-label={item(id).name+'，'+active[id]+' 件'} onClick={()=>open({from:where,id})}>
        <img src={art[id]} alt=""/>{active[id]!>1&&<span>{active[id]}</span>}
      </button>)}
      {!ids.length&&<p>這裡還沒有物品。</p>}
    </div>
    <footer><button className="action" aria-pressed={sorted} onClick={()=>{
      setSorted(!sorted);grid.current?.scrollTo(0,0);notice(sorted?'已恢復原本順序':'已按每疊總重由重到輕排列');
    }}>{sorted?'原順序':'整理'}</button>
      <button className="action red" onClick={()=>open('confirm')}>確認整備</button></footer>
    {panel&&<Dialog close={close}>{body(panel)}</Dialog>}
    <div role="status" className="toast">{toast}</div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<PackScreen/>);
