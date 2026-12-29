import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
/** 走路時上方那一列：現在該做的事、帶路、小地圖、存檔狀態 */
import { SaveMark } from '../../assets/ui/kit.tsx';
import { bearing } from '../engine/map.ts';
import { type Aims, wayTo } from './aims.ts';
import { kingdom, zones } from './content.ts';
import { stopOf } from './flow.ts';
import { useGauge } from './gauge.ts';
import { SkyDial } from './SkyDial.tsx';
import { MiniMap } from './TownMap.tsx';
import type { Play } from './usePlay.ts';
import { brow, jotting, type Travel } from './world/link.ts';

const SAVING = { saving: '存檔中…', failed: '還沒存好，會自動再試', conflict: '另一份有新的進度', newer: '遊戲更新了，請重新整理' } as const;
const degree = (v: number) => { const m = Math.round(Math.abs(v) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′`; };
/** 從腳下到那裡：方向與公里數 */
const wayTowards = (travel: Travel | null, at: readonly [number, number]) => (travel ? bearing(kingdom.geo, travel.at, at) : null);
const wayFrom = (travel: Travel | null, aims: Aims | null) => wayTowards(travel, stopOf(aims?.heading ?? zones[0]!).at);
/** 大地圖上的下一步 */
export const routeOf = (travel: Travel | null, aims: Aims | null) => (aims ? wayTo(aims, wayFrom(travel, aims)?.dir) : undefined);

/** 主線沒有下一站的時候：全書讀完，或下一部還沒寫好 */
const NTH = { one: '一', two: '二', three: '三' } as const;
const upTo = (aims: Aims | null) => { const done = aims?.ended; return !done ? '這一帶的墨線都長回來了' : done.id === 'three' && done.grade === 7 ? '五本書都讀完了，想去哪裡都可以' : `第${NTH[done.id]}部走完了，後面的故事還在寫`; };

export function Hud({ play: { shelf, notice, walk, trip, pages, aims } }: { play: Play }) {
  const { book, save, refresh } = shelf, { world, where, zone, near, place, guiding, meter } = walk, { explored, pins, quarry, seek } = trip, { turn } = pages;
  const gauged = useGauge(), { travel, fps } = useSyncExternalStore(meter.subscribe, meter.read, meter.read);
  const bar = useRef<HTMLElement>(null);
  // 野外的失名者躲在這一列後面時不算看得到，所以要知道它多高
  useLayoutEffect(() => {
    const el = bar.current!, tell = () => { brow.height = el.offsetTop + el.offsetHeight; }, watch = new ResizeObserver(tell);
    tell(); watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const { aim, guide, heading, about } = aims ?? {}, way = wayFrom(travel, aims);
  const town = <>{about && <i className={about.side ? 'tag side' : 'tag'}>{about.side ? '委託' : '主線'}</i>}{gentleText(aim?.objective ?? aims?.onward ?? '')}</>;
  /** 去找住下來的失名者 */
  const chase = quarry && wayTowards(travel, quarry.at);
  const open = quarry ? <>{chase && `往${chase.dir}方走，`}去找{quarry.name}{chase && chase.km > 0 && <small> 約 {chase.km} 公里</small>}</> : <>
    {routeOf(travel, aims) ?? upTo(aims)}
    {heading && way && <small> 約 {way.km} 公里</small>}</>;
  return (
    <header className="hud" ref={bar}>
      <div className="objective">
        <button type="button" className="aim" aria-label="打開任務" onClick={() => turn('tasks')}><span>{where === 'zone' ? town : open}</span></button>
        {where === 'kingdom'
          ? (quarry || (heading && (guiding || place?.name !== heading.name))) && <button type="button" className="guide-walk"
              onClick={() => { if (guiding) { world!.kingdomScene.halt(); seek(null); } else trip.walkTo(quarry?.at ?? stopOf(heading!).at); }}>{guiding ? '停下' : '沿路走'}</button>
          : (guiding || (guide && near?.id !== guide)) &&
            <button type="button" className="guide-walk"
              onClick={() => { if (guiding) world?.zoneScene.stopWalk(); else { seek(null); world?.zoneScene.guideTo(guide!, guide!.startsWith('exit-')); } }}>{guiding ? '停下' : '帶路'}</button>}
      </div>
      {save && where === 'zone' && <MiniMap zone={trip.view(zone)} points={explored.current} pins={pins}
        onTrace={(p) => { explored.current = p; refresh(); }} onOpen={() => turn('town')} />}
      {/* 進出城鎮時位置不一樣，換一個重新量 */}
      <SkyDial key={where} onTell={notice.tell} at={walk.at} inside={() => where === 'zone' && !!world?.zoneScene.indoors} />
      <div className="whisper" ref={jotting}>
        {where === 'kingdom' && travel &&
          <small>北緯 {degree(travel.lat)}　{travel.lon < 0 ? '西' : '東'}經 {degree(travel.lon)}　{travel.terrain}</small>}
        <output className="fps">
          {/* 書只放在記憶體裡，寫入也會說成功，不能印「已存檔」 */}
          {book.current?.where === 'none' ? '這裡存不起來' : book.current && book.current.state !== 'saved' ? SAVING[book.current.state] : <SaveMark key={book.current?.savedAt} />}{gauged && `　${fps} FPS`}</output></div>
    </header>
  );
}
