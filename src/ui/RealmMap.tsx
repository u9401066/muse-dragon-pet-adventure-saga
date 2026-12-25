/** 王國全圖：去過的地方、故事與委託在哪裡，以及驛馬（docs/world-map.md） */
import { useLayoutEffect, useRef, useState } from 'react';
import mapImage from '../../assets/maps/kingdom.webp';
import type { Zone } from '../content/schema.ts';
import { rideTo, visited, type Ride } from '../engine/chart.ts';
import { onOffer, stateOf, trackedOf } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { kingdom, quests, zones } from './content.ts';
import { realm, stampOf } from './realm.ts';

const stopOf = (z: Zone) => (z.home ? kingdom.center.at : kingdom.regions.flatMap((r) => r.stops).find((s) => s.name === z.name)!.at);
const WHY: Record<Exclude<Ride, 'ok'>, string> = {
  here: '你現在就在這裡。', unknown: '還沒去過。第一次要自己走，走到了，驛馬才認得路。',
  closed: '時候還沒到，路口封著。', wild: '這裡沒有大道，驛馬走不進來。先走回大道上，再叫牠。',
};

export function RealmMap({ save, at, zone, target, onRide, onWalk, onTown, onClose }: { save: SaveData; at: readonly [number, number]; /** 人在城鎮裡時，是哪一座 */ zone: Zone | null; target: Zone | undefined; onRide: (z: Zone) => void; /** 沿著大道自己走過去；人在城鎮裡時沒有 */ onWalk?: ((z: Zone) => void) | undefined; onTown?: (() => void) | undefined; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), [pick, setPick] = useState<Zone | null>(null), { progress } = save, [W, H] = kingdom.size;
  const me = zone ? stopOf(zone) : at;
  // 打開時把自己放在畫面中央
  useLayoutEffect(() => { const el = box.current!, w = (el.firstElementChild as HTMLElement).offsetWidth; el.scrollTo((w * me[0]) / W - el.clientWidth / 2, (w * me[1]) / W - el.clientHeight / 2); }, []);
  const offers = onOffer(quests, progress).filter((q) => q.thread !== 'main').map((q) => ({ q, state: stateOf(q, progress) }));
  const road = !!zone || realm().byRoad(...at);
  const spots = zones.map((z) => {
    const been = visited(z, progress), here = offers.filter((o) => o.q.zone === z.id);
    // 沒去過的地方只標出下一站，其餘留給孩子自己發現
    return { z, been, goal: target?.id === z.id, taken: here.filter((o) => o.state === 'taken').length, open: been ? here.filter((o) => o.state === 'open').length : 0 };
  }).filter((s) => s.been || s.goal || s.z.closed);
  const info = pick && spots.find((s) => s.z.id === pick.id)!, ride = pick && rideTo(pick, zone?.id ?? null, road, progress), following = trackedOf(quests, progress);
  const css = ([x, y]: readonly [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  return (
    <section className="sheet map">
      <div className="scroll" ref={box}><div className="sheetmap"><img src={mapImage} alt="洛恩王國全圖" />
        {spots.map((s) => <button key={s.z.id} type="button" className={`stop ${s.been ? 'been' : ''} ${pick === s.z ? 'on' : ''}`} style={css(stopOf(s.z))} aria-label={s.z.name} onClick={() => setPick(s.z)}>
          {s.goal ? <b className="main">！</b> : s.taken ? <b className="taken">！</b> : s.open ? <b className="open">？</b> : null}</button>)}
        {realm().stations.filter((s) => progress.flags.includes(stampOf(s.id))).map((s) => <span key={s.id} className="camp" style={css(s.at)}>{s.name}</span>)}
        <i style={css(me)} aria-label="你在這裡" /></div></div>
      {info && ride ? <div className="picked"><div><p><b>{info.z.name}</b></p><p className="soft">{[
          info.goal && (following?.zone === info.z.id ? `〈${following.title}〉還在等你` : '接下來的故事在這裡'),
          info.taken > 0 && !(info.goal && following?.zone === info.z.id && info.taken === 1) && `答應了 ${info.taken} 件事`, info.open > 0 && `有 ${info.open} 個人想找你幫忙`,
          ride !== 'ok' && WHY[ride]].filter(Boolean).join('　') || '去過的地方。'}</p></div>
          {onWalk && ride !== 'here' && ride !== 'closed' && <button type="button" className="quiet" onClick={() => onWalk(info.z)}>沿路走</button>}
          {ride === 'ok' && <button type="button" className="go" onClick={() => onRide(info.z)}>搭驛馬</button>}</div>
        : <p className="soft">點一座去過的城鎮，可以搭驛馬直接到，也可以沿著大道走過去。</p>}
      <div className="row">{onTown && <button type="button" className="quiet" onClick={onTown}>看這座城鎮</button>}<button type="button" className="go" onClick={onClose}>收起地圖</button></div>
    </section>
  );
}
