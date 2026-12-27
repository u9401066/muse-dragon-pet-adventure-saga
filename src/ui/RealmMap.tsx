/** 王國全圖：去過的地方、故事與委託在哪裡，以及驛馬（docs/world-map.md） */
import { useState, type ReactNode } from 'react';
import { ZoomSheet } from '../../assets/map/atlas053/zoom.tsx';
import levels from '../../assets/maps/kingdom-height.webp';
import { beacon, towerHills } from '../engine/landform/towers.ts';
import { benchmarks } from '../engine/landform/spurs.ts';
import { riverHistory, riverHint, riverCaption } from './river-history.ts';
import { MountainChart, peakNote } from './Mountains.tsx';
import { nearestPeak, reliefOf } from '../engine/landform/mountains.ts';
import { WaterChart, readWater } from './WaterChart.tsx';
import { Geography, waterNote } from './Geography.tsx';
import { mapHint } from './terrain-notes.ts';
import { heights } from '../engine/landform/index.ts';
import mapImage from '../../assets/maps/kingdom.webp';
import type { Zone } from '../content/schema.ts';
import { rideTo, visited, type Ride } from '../engine/chart.ts';
import { onOffer, stateOf, trackedOf, sealed } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { inCastle, inMist, kingdom, quests, stopNamed, zones } from './content.ts';
import { realm, stampOf } from './realm.ts';

const bend = [877,940] as const;

function Channels(){
  const river=riverHistory();
  return <svg className="river-lines" viewBox="0 0 1200 1680" role="img" aria-label={river.caption}>
    <g fill="none" strokeLinejoin="round">
      <path d={river.old} stroke="#fff3c9" strokeWidth="7" />
      <path d={river.old} stroke="#a1431c" strokeWidth="4.5" strokeDasharray="9 4" />
      <path d={river.current} stroke="#fff3c9" strokeWidth="6" />
      <path d={river.current} stroke="#006c92" strokeWidth="3.5" />
    </g>
  </svg>;
}

const stopOf = (z: Zone) => stopNamed(z.name).at;
const WHY: Record<Exclude<Ride, 'ok'>, string> = {
  here: '你現在就在這裡。', unknown: '還沒去過。第一次要自己走，走到了，驛馬才認得路。',
  closed: '時候還沒到，路口封著。', wild: '這裡沒有大道，驛馬走不進來。先走回大道上，再叫牠。',
};

export function RealmMap({ head, save, at, zone, target, onRide, onWalk }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; at: readonly [number, number]; /** 人在城鎮裡時，是哪一座 */ zone: Zone | null; target: Zone | undefined; onRide: (z: Zone) => void; /** 沿著大道自己走過去；人在城鎮裡時沒有 */ onWalk?: ((z: Zone) => void) | undefined }) {
  const [pick, setPick] = useState<Zone | null>(null), { progress } = save, [W, H] = kingdom.size;
  const [chart, setChart] = useState<'map'|'terrain'|'peaks'|'water'|'river'>('map');
  const topo=chart!=='map', compare=chart==='river', hydro=chart==='water', peaks=chart==='peaks';
  const [level, setLevel]=useState(800);
  const [probe, setProbe] = useState<readonly [number,number]>();
  const [book, setBook]=useState(false);
  const [focus, setFocus]=useState<readonly [number,number]>();
  const locate=(at:readonly [number,number])=>{
    setBook(false);setChart(hydro?'water':'terrain');setPick(null);setProbe(at);setFocus([at[0],at[1]]);
  };
  const summit=(p:readonly [number,number])=>{
    const peak=nearestPeak(p,.01)?.peak;
    if(peak)setLevel(Math.max(1,Math.floor(reliefOf(peak).altitude*.6/50)*50));
    setBook(false);setChart('peaks');setPick(null);setProbe(p);setFocus([p[0],p[1]]);
  };
  const me = zone ? stopOf(zone) : at;
  const offers = onOffer(quests, progress).filter((q) => q.thread !== 'main').map((q) => ({ q, state: stateOf(q, progress) }));
  const road = !!zone || realm().byRoad(...at);
  // 塔前的幾張圖在長明城裡，目標標在城上
  const goal = target && inCastle(target) ? zones.find((z) => z.home) : target;
  const spots = zones.filter((z) => !inCastle(z) && !inMist(z, progress)).map((z) => {
    const been = visited(z, progress), here = offers.filter((o) => o.q.zone === z.id);
    // 沒去過的地方只標出下一站，其餘留給孩子自己發現
    return { z, been, goal: goal?.id === z.id, taken: here.filter((o) => o.state === 'taken').length, open: been ? here.filter((o) => o.state === 'open').length : 0 };
  }).filter((s) => s.been || s.goal || (s.z.closed && !sealed(s.z, progress)));
  const info = pick && spots.find((s) => s.z.id === pick.id)!, ride = pick && rideTo(pick, zone?.id ?? null, road, progress), following = trackedOf(quests, progress);
  const css = ([x, y]: readonly [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const location = pick ? stopOf(pick) : probe ?? me;
  const hidden = topo && realm().fade(...location) > .01;
  const height = topo && !hidden && realm().isLand(...location) ? heights().elevation(...location) : 0;
  const read = (x:number, y:number) => {
    setPick(null);
    if(peaks) { setProbe(nearestPeak([x,y],10)?.peak.at ?? [x,y]); return; }
    if(hydro) { setProbe(readWater([x,y])?.at ?? [x,y]); return; }
    // 縮成全圖後，一個螢幕像素可能跨過整個三角點。
    const hill=towerHills.find(t=>Math.hypot(x-t.at[0],y-t.at[1])<=6);
    const islet = Math.hypot(x-beacon[0],y-beacon[1])<=4;
    setProbe(hill?.at ?? (islet ? beacon : benchmarks.find(([u,v])=>Math.hypot(x-u,y-v)<=8)) ?? [x,y]);
  };
  return (
    <section className="sheet map survey">{head}
      <div className="atlas-tools charts" role="group" aria-label="選擇地圖">
        <button type="button" aria-label="王國全圖" aria-pressed={!book && !topo} onClick={()=>{setBook(false);setChart('map');setFocus(undefined);}}>王國<b>全圖</b></button>
        <button type="button" aria-pressed={!book && (chart==='terrain'||peaks)} onClick={()=>{setBook(false);setChart('terrain');setFocus(undefined);}}>等高線圖</button>
        <button type="button" aria-pressed={!book && hydro} onClick={()=>{setBook(false);setChart('water');setFocus(undefined);setPick(null);}}>水文圖</button>
        <button type="button" aria-label="河道今昔" aria-pressed={!book && compare} onClick={()=>{setBook(false);setFocus(undefined);setPick(null);setProbe(undefined);setChart('river');}}>河道<b>今昔</b></button>
        <button type="button" aria-pressed={book} onClick={()=>setBook(!book)}>地理誌</button>
      </div>
      <div className="atlas-body">
      {book && <Geography peaks={peaks} at={location} name={pick?.name ?? (probe ? '測量點' : zone?.name ?? '這裡')} locate={locate} summit={summit}/>}
      <ZoomSheet focus={compare ? bend : focus} onRead={topo ? read : undefined} me={me} size={kingdom.size} kmPerUnit={kingdom.geo.kmPerUnit}><img draggable={false} src={topo ? levels : mapImage} alt={hydro ? "洛恩王國水文圖" : topo ? "洛恩王國等高線圖" : "洛恩王國全圖"} />
        {compare && <Channels/>}
        {hydro && <WaterChart/>}
        {peaks && <MountainChart at={location} level={level}/>}
        {!hydro && !peaks && spots.map((s) => <button key={s.z.id} type="button" className={`stop ${s.been ? 'been' : ''} ${pick === s.z ? 'on' : ''}`} style={css(stopOf(s.z))} aria-label={s.z.name} onClick={() => setPick(s.z)}>
          {s.goal ? <b className="main">！</b> : s.taken ? <b className="taken">！</b> : s.open ? <b className="open">？</b> : null}</button>)}
        {!hydro && !peaks && realm().stations.filter((s) => progress.flags.includes(stampOf(s.id))).map((s) => <span key={s.id} className="camp" style={css(s.isle ?? s.at)}>{s.name}</span>)}
        {probe && !pick && <span className="probe" aria-label="測量點" style={css(probe)} />}
        <i style={css(me)} aria-label="你在這裡" /></ZoomSheet>
      <p className="reading" aria-live="polite">{compare && !pick && !probe ? riverCaption : topo ?
        hidden ? '白霧遮住了這一帶，先到別處量量看。' :
        <>{pick?.name ?? (probe ? (benchmarks.some(p=>p===probe) ? '三角點' : '測量點') : '目前位置')}　海拔約 {Math.round(height)} 公尺<br/>{compare ? (riverHint(location, progress) ?? riverCaption) :
          peaks ? peakNote(location,level) : hydro ? (probe && !pick && (readWater(probe)?.note || waterNote(probe)) || '箭頭朝下游，淺藍細線是推估的溪流。點河道查看水量。') :
          probe || pick ? (!pick && waterNote(location) || mapHint(location)) : '點圖測高。低地每 50 公尺一條線，從 200 公尺起每 200 公尺一條。'}</> :
        <>褐線是聯絡道，虛線是航線。<br/>切換等高線圖，看看哪段路沿著山腰走。</>}</p>
      {info && ride ? <div className="picked"><div><p><b>{info.z.name}</b></p><p className="soft">{[
          info.goal && (following?.zone === info.z.id ? `〈${following.title}〉還在等你` : '接下來的故事在這裡'),
          info.taken > 0 && !(info.goal && following?.zone === info.z.id && info.taken === 1) && `答應了 ${info.taken} 件事`, info.open > 0 && `有 ${info.open} 個人想找你幫忙`,
          ride !== 'ok' && WHY[ride]].filter(Boolean).join('　') || '去過的地方。'}</p></div>
          {onWalk && ride !== 'here' && ride !== 'closed' && <button type="button" className="quiet" onClick={() => onWalk(info.z)}>沿路走</button>}
          {ride === 'ok' && <button type="button" className="go" onClick={() => onRide(info.z)}>搭驛馬</button>}</div>
        : peaks ? <div className="ridge-controls">
          <label>只看海拔 <output>{level}</output> 公尺以上
            <input aria-label="山群最低海拔" type="range" min="0" max="6200" step="50" value={level===1?0:level} onChange={e=>setLevel(Math.max(1,Number(e.target.value)))}/>
          </label>
          <button type="button" className="quiet" onClick={()=>setBook(true)}>找山峰</button>
        </div> : chart==='terrain' ? <button type="button" className="quiet" onClick={()=>summit(((probe || pick) && nearestPeak(location)?.peak.at) ?? benchmarks[1])}>看山群與鞍部</button> :
        <p className="soft">{hydro ? '細線只標出地勢往下的河段，尚未確認的地方會留白。' : '點一座去過的城鎮，可以搭驛馬直接到，也可以沿著大道走過去。'}</p>}
      </div>
    </section>
  );
}
