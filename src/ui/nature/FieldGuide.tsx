import { recordOf } from '../../../assets/map/road051/observations.ts';
import { useState, type ReactNode } from 'react';
import { kingdom } from '../content.ts';
import { lookedAt, pageAt, realm } from '../realm.ts';
import { Plate } from '../Plate.tsx';
import { heights } from '../../engine/landform/index.ts';
import { natureId } from './trail.ts';
import { entries, type Entry } from './entries.ts';
import { more } from './more.ts';
import { comparisons } from './comparisons.ts';
import { pictures } from './pictures.ts';
import { sightings } from './sightings.ts';
import { WildJournal } from './WildJournal.tsx';
import { AnimalTracks, start, type Companion } from './AnimalTracks.tsx';
import roads from '../../content/maps/kingdom-crossroads.json';

const all = [...entries,...more];
const regionOf = (e:Entry) => pageAt.get(e.page)!.region;
const labels = new Map(kingdom.regions.map(r=>[r.id,r.name]));
const groups = ['全部','動物','植物','特有','看過','對照'] as const;
const vergePrefix=lookedAt('field-verge-');
const found = (e:Entry, flags:readonly string[]) => flags.includes(lookedAt(e.page)) || flags.includes(lookedAt(natureId(e.id))) ||
  flags.some(f=>f.startsWith(vergePrefix) && recordOf(f.slice(lookedAt('').length))?.site.ref===e.id) ||
  (e.id==='taiwania' && flags.includes(lookedAt('field-tree-mist')));

function Page({e, flags, pairs}:{e:Entry; flags:readonly string[]; pairs:ReturnType<typeof comparisons>}) {
  const pair=pairs.get(e.id);
  const w=pageAt.get(e.page)!, extra=pageAt.get(natureId(e.id));
  // 路重鋪過，就照牌子現在立在哪條路旁說
  const r=realm().whole, road=!r.laid ? roads.find(r=>r.id===extra?.region) : extra && r.laid.roads[r.roads.near(...extra.at,3)?.line??-1];
  const height=Math.round(heights().elevation(...w.at)/10)*10;
  return <div className="specimen">
    <figure>
      <Plate src={pictures[e.id] ?? w.url} />
      <figcaption>{pictures[e.id] ? e.name+'示意圖' : '沿路見聞圖・'+w.name}</figcaption>
    </figure>
    <h3>在臺灣的{e.habitat}</h3>
    <p>{e.fact}</p>
    <p className="ask-field">{e.observe}</p>
    {pair && <>
      <h3>沿途對照・{pair.place.name}</h3>
      <figure style={{maxWidth:150}}><Plate src={pair.place.url} /></figure>
      <p className="ask-field">{pair.prompt}</p>
    </>}
    <h3>回到洛恩王國</h3>
    {e.id==='taiwania' && flags.includes(lookedAt('field-tree-mist')) && <p>你在七井東坡看過撞月樹。</p>}
    <p>{labels.get(w.region)}・{w.name}　{flags.includes(lookedAt(w.id))?'已看過':'還沒看過'}</p>
    <p className="soft">線索地點海拔約 {height} 公尺。這是遊戲地形，臺灣的分布請查下方資料。</p>
    {extra && road && <p>{road.name}也有觀察牌。{flags.includes(lookedAt(extra.id)) ? '你讀過這面牌子。' : '走過時留意路旁的木牌。'}</p>}
    <details><summary>查資料</summary>
      <a href={e.source} rel="noopener noreferrer" target="_blank">{e.publisher}（另開網頁）</a>
      {e.taxon && e.taxon !== e.source && <a href={e.taxon} rel="noopener noreferrer" target="_blank">臺灣物種名錄（另開網頁）</a>}
    </details>
  </div>;
}

export function FieldGuide({head,flags,companion}:{head:ReactNode;flags:readonly string[];companion?:Companion|undefined}) {
  const [part, setPart] = useState<'index' | 'journal' | 'tracks'>('index');
  const [round, change] = useState(() => start(0));
  const records = sightings(flags);
  const [area,setArea]=useState(''), [filter,setFilter]=useState<typeof groups[number]>('全部');
  const [selected,select]=useState(''), [query,setQuery]=useState('');
  const seen=all.filter(e=>found(e,flags)).length;
  const pairs=comparisons(flags);
  const term=query.trim().replaceAll('台','臺');
  const list=all.filter(e=>(!area||regionOf(e)===area) &&
    (filter==='全部'||filter===e.kind||(filter==='特有'&&e.endemic)||(filter==='看過'&&found(e,flags))||(filter==='對照'&&pairs.has(e.id))) &&
    (e.name+e.habitat+e.fact+(e.endemic??'')+(pairs.get(e.id)?.place.name??'')).replaceAll('台','臺').includes(term));
  const tip=filter==='對照'
    ? (pairs.size?'把走過的地方和臺灣的動植物放在一起比一比。':'沿路看看水門、茶棚或哨塔，回來再翻這頁。')
    : filter==='特有'?'含特有種、特有亞種及特有變種':'走到觀察牌前，讀完就會記在這裡。';
  return <section className="sheet nature">{head}
    <div className="scroll">
      <div className="field-title"><h2>自然圖鑑</h2><span>走訪線索 {seen}／{all.length}</span></div>
      <div className="field-groups field-sections" role="group" aria-label="自然圖鑑分頁">
        <button type="button" aria-pressed={part==='index'} onClick={()=>setPart('index')}>動植物</button>
        <button type="button" aria-pressed={part==='tracks'} onClick={()=>setPart('tracks')}>猜動物</button>
        <button type="button" aria-pressed={part==='journal'} onClick={()=>setPart('journal')}>生態觀察手札〔{records.length}〕</button>
      </div>
      {part==='journal' ? <WildJournal records={records} /> : part==='tracks' ? <AnimalTracks round={round} change={change} companion={companion}/> : <>
      <div className="field-search">
        <input type="search" aria-label="找動植物或棲地" placeholder="找名稱或棲地" value={query} onChange={ev=>setQuery(ev.target.value)}/>
        <select aria-label="王國地區" value={area} onChange={ev=>setArea(ev.target.value)}>
          <option value="">五境</option>
          {kingdom.regions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <div className="field-groups" role="group" aria-label="依類別找">
        {groups.map(g=><button key={g} aria-pressed={filter===g} onClick={()=>setFilter(g)}>{g}</button>)}
      </div>
      <p className="soft" aria-live="polite">共 {list.length} 則　{tip}</p>
      {!list.length && <button className="quiet" onClick={()=>{setFilter('全部');setArea('');setQuery('');}}>回到全部條目</button>}
      {list.map(e=><article key={e.id}>
        <button className="field-index" aria-expanded={selected===e.id} onClick={ev=>{
          const target=ev.currentTarget, open=selected!==e.id;
          select(open?e.id:'');
          if(open)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
        }}>
          <span><b>{e.name}</b>　{e.endemic}<small>{labels.get(regionOf(e))}・{e.habitat}</small>
            {pairs.has(e.id) && <small>對照・{pairs.get(e.id)?.place.name}</small>}</span>
          <span>{found(e,flags)?'看過':''} {selected===e.id?'－':'＋'}</span>
        </button>
        {selected===e.id && <Page e={e} flags={flags} pairs={pairs}/>}
      </article>)}
      </>}
    </div>
  </section>;
}
