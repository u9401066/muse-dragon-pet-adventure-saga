/** 王國全圖：去過的地方、故事與委託在哪裡，以及驛馬（docs/world-map.md） */
import { memo, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ZoomSheet } from '../../assets/map/atlas053/zoom.tsx';
import levels from '../../assets/maps/kingdom-height.webp';
import { beacon, towerHills } from '../engine/landform/towers.ts';
import { benchmarks } from '../engine/landform/spurs.ts';
import { riverHistory, riverHint, riverCaption } from './river-history.ts';
import { MountainChart, peakNote } from './Mountains.tsx';
import { nearestPeak, reliefOf } from '../engine/landform/mountains.ts';
import { WaterChart, readWater } from './WaterChart.tsx';
import { Geography, waterNote } from './Geography.tsx';
import type { Place } from './place-index.ts';
import { isReef } from '../engine/landform/reefs.ts';
import { mapHint } from './terrain-notes.ts';
import { heights } from '../engine/landform/index.ts';
import { townStreams } from '../engine/landform/townwater.ts';
import { MIST, type Pt, type Realm } from '../engine/realm.ts';
import mapImage from '../../assets/maps/kingdom.webp';
import type { Zone } from '../content/schema.ts';
import { DRAWN, farWord, markSides, MARK, nameBoxes, pinAt, ringLift, type Box } from './map-names.ts';
import { rideTo, visited, type Ride } from '../engine/chart.ts';
import { onOffer, stateOf, trackedOf, sealed } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { FAR, hostOf, inMist, kingdom, quests, stopNamed, zones } from './content.ts';
import { spread } from '../engine/roam/whereabouts.ts';
import { TUNE } from '../engine/roam/tune.ts';
import { FoeFace } from './FoeFace.tsx';
import type { Seek } from './FoeHome.tsx';
import { lodges } from './homes.ts';
import { lateRoads, realm, realmFor, stampOf } from './realm.ts';
import './homes.css';

const bend = [877,940] as const;
const farShown=(r:Realm,step:number)=>FAR.filter(p=>p.step<=step && !r.fade(...p.at));

// 底圖不印灰渡支路和河口灣。從行走地圖取回露出白霧的部分，各圖層共用。
const EasternMist=memo(function EasternMist({r,step,hydro}:{r:Realm;step:number;hydro:boolean}){
  const [a,b]=kingdom.finale.at, [size,east]=MIST[step]!;
  const visible=(path:readonly Pt[])=>{
    let d='',pen=false;
    for(const [x,y] of path){
      if(r.fade(x,y)){pen=false;continue;}
      d+=(pen?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
      pen=true;
    }
    return d;
  };
  const road=r.roads.lines.find(line=>line.at(-1)?.[0]===a && line.at(-1)?.[1]===b);
  const d=road && visible(road);
  // 故事打開的路，底圖上沒有印
  const late=lateRoads(r), byLand=late.filter(l=>r.isLand(...l[l.length>>1]!)).map(visible).join(''), bySea=late.filter(l=>!r.isLand(...l[l.length>>1]!)).map(visible).join('');
  // 封住的舊路只剩一點痕跡
  const old=r.old.map(o=>visible(o.pts)).join('');
  const bay=townStreams.find(s=>s.name==='灰渡河口灣')!;
  return <svg className="river-lines" viewBox={`0 0 ${kingdom.size.join(' ')}`} aria-hidden="true">
    <defs><radialGradient id="atlas-mist">
      <stop stopColor="#faf2d9"/><stop offset=".6" stopColor="#fcf3dc"/>
      <stop offset=".82" stopColor="#f8eed8" stopOpacity=".3"/>
      <stop offset="1" stopColor="#f8eed8" stopOpacity="0"/>
    </radialGradient></defs>
    <g fill="none" strokeLinejoin="round">
      {!hydro && step>0 && <path d={visible(bay.path)} stroke="#317793" strokeWidth="1.65"/>}
      {old && <path d={old} stroke="#6d5a3a" strokeWidth="2.4" strokeDasharray="2 6" opacity=".75"/>}
      {byLand && <><path d={byLand} stroke="#f4e7b8" strokeWidth="6.3" opacity=".9"/><path d={byLand} stroke="#874127" strokeWidth="3.2"/></>}
      {bySea && <path d={bySea} stroke="#fff2c6" strokeWidth="2.6" strokeDasharray="5 6"/>}
      {d && <><path d={d} stroke="#744625" strokeWidth="5.5"/><path d={d} stroke="#eed69b" strokeWidth="3.6"/></>}
    </g>
    <ellipse cx={a+east} cy={b} rx={118*1.12*size} ry={96*1.12*size} fill="url(#atlas-mist)"/>
    {!east && <text x={a} y={b+8} textAnchor="middle" letterSpacing="4" fontSize={20*size} fill="#897960">此處無圖</text>}
    {farShown(r,step).map((p)=>{ const {name,at:[x,y]}=p, [u,v,size]=farWord(p); return (
      <g key={name}>
        <circle cx={x} cy={y} r="3.6" fill="#fdf0be" stroke="#582a1c" strokeWidth="1.8"/>
        <text x={u} y={v} fontSize={size} fontWeight="700" textAnchor="middle"
          fill="#422712" stroke="#f6e7bf" strokeWidth="4.5" paintOrder="stroke">{name}</text>
      </g>);})}
  </svg>;
});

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

const stopOf = (z: Zone) => stopNamed((hostOf(z) ?? z).name).at;
const WHY: Record<Exclude<Ride, 'ok'>, string> = {
  here: '你現在就在這裡。', unknown: '還沒去過。第一次要自己走，走到了，驛馬才認得路。',
  closed: '時候還沒到，路口封著。', wild: '這裡沒有大道，驛馬走不進來。按「沿路走」先回到大道上，再叫牠。',
};

export function RealmMap({ head, save, at, zone, target, onRide, onWalk, onSeek }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; at: readonly [number, number]; /** 人在城鎮裡時，是哪一座 */ zone: Zone | null; target: Zone | undefined; onRide: (z: Zone) => void; /** 沿著大道自己走過去；人在城鎮裡時沒有 */ onWalk?: ((z: Zone) => void) | undefined; /** 帶路去找住下來的失名者 */ onSeek?: Seek }) {
  const [pick, setPick] = useState<Zone | null>(null), { progress } = save, [W, H] = kingdom.size;
  const [chart, setChart] = useState<'map'|'terrain'|'peaks'|'water'|'river'>('map');
  const topo=chart!=='map', compare=chart==='river', hydro=chart==='water', peaks=chart==='peaks';
  const [level, setLevel]=useState(800);
  const [probe, setProbe] = useState<readonly [number,number]>();
  const [book, setBook]=useState(false);
  /** 點了哪一隻住下來的失名者 */
  const [den, setDen]=useState('');
  const [pin,setPin]=useState<Place>();
  const [focus, setFocus]=useState<readonly [number,number]>();
  const locate=(at:readonly [number,number],water=hydro)=>{
    setPin(undefined);
    setBook(false);setChart(water?'water':'terrain');setPick(null);setDen('');setProbe(at);setFocus([at[0],at[1]]);
  };
  const summit=(p:readonly [number,number])=>{
    setPin(undefined);
    const peak=nearestPeak(p,.01)?.peak;
    if(peak)setLevel(Math.max(1,Math.floor(reliefOf(peak).altitude*.6/50)*50));
    setBook(false);setChart('peaks');setPick(null);setDen('');setProbe(p);setFocus([p[0],p[1]]);
  };
  const jump=(place:Place)=>{
    if(place.chart==='peaks') summit(place.at);
    else locate(place.at,place.chart==='water');
    setPin(place);
  };
  const me = zone ? stopOf(zone) : at;
  const offers = onOffer(quests, progress).filter((q) => q.thread !== 'main').map((q) => ({ q, state: stateOf(q, progress) }));
  realmFor(progress); // 照這一本存檔算白霧和打開的路，不沿用前一本，免得地名提早露出來
  const road = !!zone || realm().byRoad(...at);
  // 塔前的幾張圖在長明城裡，城區也在自己的城裡，目標和委託都標在城上
  const goal = target && (hostOf(target) ?? target), inside = (zone: string, z: Zone) => zone === z.id || zones.some((o) => o.id === zone && o.ward === z.id);
  const spots = zones.filter((z) => !hostOf(z) && !inMist(z, progress)).map((z) => {
    const been = visited(z, progress), here = offers.filter((o) => inside(o.q.zone, z));
    // 沒去過的地方只標出下一站，其餘留給孩子自己發現
    return { z, been, goal: goal?.id === z.id, taken: here.filter((o) => o.state === 'taken').length, open: been ? here.filter((o) => o.state === 'open').length : 0 };
  }).filter((s) => s.been || s.goal || (s.z.closed && !sealed(s.z, progress)));
  const camps = realm().stations.filter((s) => !realm().fade(...(s.isle ?? s.at)) && progress.flags.includes(stampOf(s.id)));
  // 大頭針和任務記號都讓開地名
  const pinned = useMemo(() => {
    const names: Box[] = [...nameBoxes(topo, farShown(realm(), realm().mistStep)), ...camps.map((s): Box => { const [x, y] = s.isle ?? s.at, half = s.name.length * 5.5 / DRAWN; return [x - half, y - 8.5 / DRAWN, x + half, y + 8.5 / DRAWN]; })], pin = pinAt(me, names);
    return { ...pin, lifts: spots.map((s) => ringLift(stopOf(s.z), names)), sides: markSides(spots.map((s) => ({ at: stopOf(s.z), mark: s.goal || s.taken + s.open > 0 })), names, pin.head) };
  }, [topo, realm().mistStep, me.join(), camps.length, spots.map((s) => [s.z.id, s.goal, s.taken, s.open]).join()]);
  /** 我就站在這裡：大頭針插在上面，不必再畫圈 */
  const mine = (z: Zone) => { const [x, y] = stopOf(z); return Math.hypot(x - me[0], y - me[1]) < 12; };
  // 住下來的失名者。小圖避開城鎮、任務記號、小站的字和孩子站的地方，用細線牽回牠住的地方
  const homes = useMemo(() => lodges({ progress }), [progress]), dens = hydro || peaks || compare ? [] : homes, lodge = !pick && dens.find((h) => h.id === den);
  const shifts = useMemo(() => spread(homes.map((h) => h.at), [
    { at: pinned.head.at, r: 15 }, ...spots.flatMap(({ z, goal, taken, open }, i) => { const [x, y] = stopOf(z), [dx, dy] = pinned.sides[i]!; return [{ at: [x, y + pinned.lifts[i]! / DRAWN] as const, r: 13 }, ...(goal || taken || open ? [{ at: [x + dx / DRAWN, y + dy / DRAWN] as const, r: MARK }] : [])]; }),
    ...camps.flatMap((s) => { const [x, y] = s.isle ?? s.at, half = s.name.length * 5.5; return [-half, 0, half].map((dx) => ({ at: [x + dx / DRAWN, y] as const, r: 9 })); }),
  ], DRAWN), [homes, camps.length, pinned]);
  const info = pick && spots.find((s) => s.z.id === pick.id)!, ride = pick && rideTo(pick, zone?.id ?? null, road, progress), following = trackedOf(quests, progress);
  const css = ([x, y]: readonly [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const location = pick ? stopOf(pick) : probe ?? me;
  const hidden = topo && realm().fade(...location) > .01;
  const height = topo && !hidden && realm().isLand(...location) ? heights().elevation(...location) : 0;
  const read = (x:number, y:number) => {
    setPin(undefined);
    setPick(null);setDen('');
    if(peaks) { setProbe(nearestPeak([x,y],10)?.peak.at ?? [x,y]); return; }
    if(hydro) { setProbe(readWater([x,y])?.at ?? [x,y]); return; }
    // 縮成全圖後，一個螢幕像素可能跨過整個三角點。
    if(!realm().isLand(x,y)&&isReef(x,y)){setProbe([x,y]);return;}
    const hill=towerHills.find(t=>Math.hypot(x-t.at[0],y-t.at[1])<=6);
    const islet = Math.hypot(x-beacon[0],y-beacon[1])<=4;
    setProbe(hill?.at ?? (islet ? beacon : benchmarks.find(([u,v])=>Math.hypot(x-u,y-v)<=8)) ?? [x,y]);
  };
  return (
    <section className="sheet map survey">{head}
      <div className="atlas-tools charts" role="group" aria-label="選擇地圖">
        <button type="button" aria-label="王國全圖" aria-pressed={!book && !topo} onClick={()=>{setBook(false);setChart('map');setFocus(pin?[...pin.at]:undefined);}}>王國<b>全圖</b></button>
        <button type="button" aria-pressed={!book && (chart==='terrain'||peaks)} onClick={()=>{setBook(false);setChart('terrain');setFocus(undefined);}}>等高線圖</button>
        <button type="button" aria-pressed={!book && hydro} onClick={()=>{setBook(false);setChart('water');setFocus(undefined);setPick(null);}}>水文圖</button>
        <button type="button" aria-label="河道今昔" aria-pressed={!book && compare} onClick={()=>{setBook(false);setFocus(undefined);setPick(null);setProbe(undefined);setPin(undefined);setChart('river');}}>河道<b>今昔</b></button>
        <button type="button" aria-pressed={book} onClick={()=>setBook(!book)}>地理誌</button>
      </div>
      <div className="atlas-body">
      {book && <Geography progress={progress} shown={spots.map(s=>s.z.name)} initial={pin} jump={jump} peaks={peaks} at={location} name={pick?.name ?? pin?.name ?? (probe ? '測量點' : zone?.name ?? '這裡')} locate={locate} summit={summit}/>}
      <ZoomSheet focus={compare ? bend : focus} onRead={topo ? read : undefined} me={me} size={kingdom.size} kmPerUnit={kingdom.geo.kmPerUnit}>
        <img key={topo ? 'terrain' : 'map'} draggable={false} src={topo ? levels : mapImage} alt={hydro ? "洛恩王國水文圖" : topo ? "洛恩王國等高線圖" : "洛恩王國全圖"} />
        <EasternMist r={realm()} step={realm().mistStep} hydro={hydro}/>
        {compare && <Channels/>}
        {hydro && <WaterChart key={realm().mistStep}/>}
        {peaks && <MountainChart at={location} level={level}/>}
        {dens.map((h, i) => { const [dx, dy] = shifts[i]!, { left, top } = css(h.at); return <button key={h.id} type="button" className={`stop foe-pin ${lodge && lodge.id === h.id ? 'on' : ''}`} aria-label={`${h.name}，住在${h.where}`}
          style={{ '--x': left, '--y': top, '--dx': dx, '--dy': dy, '--long': Math.hypot(dx, dy), '--turn': `${Math.atan2(-dy, -dx)}rad` } as CSSProperties} onClick={() => { setPin(undefined); setPick(null); setDen(h.id); }}><u /><FoeFace id={h.id} /></button>; })}
        {!hydro && !peaks && spots.map((s, i) => <button key={s.z.id} type="button" className={`stop ${s.been ? 'been' : ''} ${pick === s.z ? 'on' : ''} ${mine(s.z) ? 'mine' : ''}`} style={{ ...css(stopOf(s.z)), '--up': `${pinned.lifts[i]}px`, '--mx': `${pinned.sides[i]![0]}px`, '--my': `${pinned.sides[i]![1]}px` } as CSSProperties} aria-label={s.z.name} onClick={() => {setPin(undefined);setDen('');setPick(s.z);}}>
          {s.goal ? <b className="main">！</b> : s.taken ? <b className="taken">！</b> : s.open ? <b className="open">？</b> : null}</button>)}
        {!hydro && !peaks && camps.map((s) => <span key={s.id} className="camp" style={css(s.isle ?? s.at)}>{s.name}</span>)}
        {(topo || pin) && probe && !pick && !realm().fade(...probe) && <span className="probe" aria-label="測量點" style={css(probe)} />}
        <i style={{ ...css(me), '--lean': `${pinned.turn}deg` } as CSSProperties} aria-label="你在這裡" /></ZoomSheet>
      {/* 點了住下來的那一隻，下面就說牠；矮的手機放不下兩段字 */}
      {!lodge && <p className="reading" aria-live="polite">{compare && !pick && !probe ? riverCaption : topo ?
        hidden ? '白霧遮住了這一帶，先到別處量量看。' :
        probe && !pick && !peaks && !compare && !hydro && !realm().isLand(...probe) && isReef(...probe) ?
        <>海角的礁岩　這裡沒有量過水深。<br/>對照岸上的山稜，看看哪一列礁岩順著它伸進海裡。</> :
        <>{pick?.name ?? pin?.name ?? (probe ? (benchmarks.some(p=>p===probe) ? '三角點' : '測量點') : '目前位置')}　海拔約 {Math.round(height)} 公尺<br/>{compare ? (riverHint(location, progress) ?? riverCaption) :
          peaks ? peakNote(location,level) : hydro ? (probe && !pick && (readWater(probe)?.note || waterNote(probe)) || '箭頭朝下游，淺藍細線是推估的溪流。點河道查看水量。') :
          probe || pick ? (!pick && waterNote(location) || mapHint(location)) : '點圖測高。低地每 50 公尺一條線，從 200 公尺起每 200 公尺一條。'}</> :
        pin && !realm().fade(...pin.at) ? <>{pin.name}　圈起來的地方是你查的位置。<br/>點「地理誌」回去看小註。</> :
        <>褐線是聯絡道，海上虛線是航線。<br/>淺藍細線是推估的溪流，沿路走不用繞開。{homes.length > 0 && <><br/>綠框的小圖是住下來的失名者。</>}</>}</p>}
      {info && ride ? <div className="picked"><div><p><b>{info.z.name}</b></p><p className="soft">{[
          info.goal && (following && inside(following.zone, info.z) ? `〈${following.title}〉還在等你` : '接下來的故事在這裡'),
          info.taken > 0 && !(info.goal && following && inside(following.zone, info.z) && info.taken === 1) && `答應了 ${info.taken} 件事`, info.open > 0 && `有 ${info.open} 個人想找你幫忙`,
          ride !== 'ok' && WHY[ride]].filter(Boolean).join('　') || '去過的地方。'}</p></div>
          {onWalk && ride !== 'here' && ride !== 'closed' && <button type="button" className="quiet" onClick={() => onWalk(info.z)}>沿路走</button>}
          {ride === 'ok' && <button type="button" className="go" onClick={() => onRide(info.z)}>搭驛馬</button>}</div>
        : lodge ? <div className="picked" aria-live="polite"><FoeFace id={lodge.id} /><div><p><b>{lodge.name}</b></p><p className="soft">住在{lodge.where}。{!zone && Math.hypot(at[0] - lodge.at[0], at[1] - lodge.at[1]) <= TUNE.settled.practice && '牠就在旁邊。'}</p></div>
          {onSeek && <button type="button" className="go" onClick={() => onSeek(lodge)}>帶路</button>}</div>
        : peaks ? <div className="ridge-controls">
          <label>只看海拔 <output>{level}</output> 公尺以上
            <input aria-label="山群最低海拔" type="range" min="0" max="6200" step="50" value={level===1?0:level} onChange={e=>setLevel(Math.max(1,Number(e.target.value)))}/>
          </label>
          <button type="button" className="quiet" onClick={()=>setBook(true)}>找山峰</button>
        </div> : chart==='terrain' ? <button type="button" className="quiet" onClick={()=>summit(((probe || pick) && nearestPeak(location)?.peak.at) ?? benchmarks[1])}>看山群與鞍部</button> :
        !topo ? <button type="button" className="quiet" onClick={()=>setBook(true)}>{pin?'回去看小註':'查地名、橋梁和沿途見聞'}　›</button> :
        <p className="soft">{hydro ? '細線只標出地勢往下的河段，未確認的地方留白。沿路走不用繞開細線。' : '點一座去過的城鎮，可以搭驛馬直接到，也可以沿著大道走過去。'}</p>}
      </div>
    </section>
  );
}
