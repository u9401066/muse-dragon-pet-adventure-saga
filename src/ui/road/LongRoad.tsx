/** 長路：城鎮之間要走上幾分鐘的大道，路旁有十條小路（docs/long-roads.md） */
import { useEffect, useRef, useState } from 'react';
import { mapFont } from '../world/lettering.ts';
import { SPEED, WIDTH, branches } from '../../../assets/maps/expedition/route.ts';
import { travellers } from '../../../assets/map/party/appearance.ts';
import { dragonProfile } from '../../../assets/dragon/growth.ts';
import { Footsteps, gait } from '../world/gait-clock.ts';
import { media } from '../../../assets/runtime/media.ts';
import { taleArt } from '../art.ts';
import { closedTo } from '../../engine/quest.ts';
import type { SaveData } from '../../save/types.ts';
import { kingdom, scriptOf, talesOn, zoneNamed } from '../content.ts';
import { boots, emit, hold, stick } from '../world/link.ts';
import { still as calm } from '../motion.ts';
import type { Zone } from '../../content/schema.ts';
import { roadSuit, type Art } from './art.ts';
import { suitOf, wornItems } from '../battle-art.ts';
import { RoadLight } from '../../../assets/map/daylight/road.ts';
import { paintRoad, type Look, type Sign } from './paint.ts';
import { atEnd, forkNear, SHOULDER, stationAt, stationX, walk, type Trek } from './walk.ts';

type Tale = NonNullable<ReturnType<typeof talesOn>[number]>;
/** 腳邊的事：畫面只在這些改變時重畫按鈕，不必每一格都重算 */
interface Near { stop: number | null; fork: number; end: boolean; off: boolean; target: Trek['target']; left: number; done: boolean }
const nearOf = (t: Trek): Near => { const fork = forkNear(t); return { stop: stationAt(t.x), fork, end: atEnd(t, fork), off: Math.abs(t.off) > SHOULDER, target: t.target, left: Math.ceil((WIDTH - t.x) / (SPEED * (1 + boots.pace)) / 5) * 5, done: t.x >= WIDTH }; };

export function LongRoad({ trek, art, save, free, hidden, onTown, onTale, onPosts }: { trek: Trek; art: Art; save: SaveData; free: boolean; /** 戰鬥時讓出畫面 */ hidden: boolean; onTown: (z: Zone) => void; onTale: (t: Tale) => void; onPosts: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), [near, setNear] = useState(() => nearOf(trek)), where = useRef<HTMLElement>(null), reached = useRef<HTMLDivElement>(null);
  const tales = talesOn(kingdom.regions[trek.region]!.id), { progress } = save, region = kingdom.regions[trek.region]!;
  const signs: (Sign | undefined)[] = tales.map((t) => t && { title: t.title, done: !!progress.story[t.id]?.ending });
  const latest = useRef(signs); latest.current = signs;
  const fresh = useRef<boolean[]>([]); fresh.current = tales.map((t) => !!t && !progress.story[t.id]);
  const pet: Look['pet'] = save.dragon.stage === 'hatchling' ? 'dragon' : 'juvenile';

  const suit = suitOf(wornItems(save.equipment));
  useEffect(() => { void roadSuit(suit, art); }, [suit, art]);

  useEffect(() => {
    if (hidden) return;
    const el = canvas.current!, g = el.getContext('2d', { alpha: false })!, still = calm() || save.settings.reducedMotion;
    const light = new RoadLight();
    const look: Look = {
      face: '-side', flip: false, walking: false, pet, suit, still,
      hero: new Footsteps(gait.hero), guide: new Footsteps(gait.guide), dragon: new Footsteps(gait.dragon),
    };
    const view = { labelFont: `bold 16px ${mapFont('kai')}`, width: 0, height: 0, dpr: Math.min(2, window.devicePixelRatio || 1) };
    let frame = 0, last = 0, key = '', drawn = false, beat = 0, from = 0;
    const size = () => { view.width = el.clientWidth; view.height = el.clientHeight; el.width = Math.round(view.width * view.dpr); el.height = Math.round(view.height * view.dpr); drawn = false; };
    const watch = new ResizeObserver(size); watch.observe(el); size();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      beat++; if (now - from > 1000) { if (from) emit('fps', (beat * 1000) / (now - from)); beat = 0; from = now; }
      // 面板開著時停下來，水面也不必再動
      if (hold.on && drawn) return;
      if (!hold.on) {
        const x0 = trek.x, ahead = trek.target === 'ahead', got = walk(trek, dt, stick, boots.pace);
        // 沿路走時，經過還沒聽過的故事會停一下，免得錯過
        const passing = ahead ? branches(trek.region).findIndex((p, i) => x0 < p.x && trek.x >= p.x && fresh.current[i]) : -1;
        if (passing >= 0) { trek.target = null; emit('hint', '小路那頭好像有人。要過去看看，還是繼續趕路？'); }
        look.walking = got.dist > 0.01;
        if (got.face !== null) { look.face = got.face; if (got.face === '-side') look.flip = got.flip; }
        const vertical = look.face !== '-side', team = travellers.current;
        look.hero.advance(got.dist, dt * 1000, vertical);
        look.guide.advance(got.dist, dt * 1000, vertical);
        look.dragon.advance(got.dist, dt * 1000, vertical, team ? dragonProfile(team.stage).stride : 1);
        if (look.hero.landed) emit('step', trek.region === 0 && trek.x > 5000 ? 'stone' : 'grass');
      }
      light.step(dt * 1000, still, hold.on);
      if (view.width && view.height) { paintRoad(g, trek, art, view, look, latest.current, light, boots.sight); drawn = true; }
      if (where.current) where.current.style.left = `${(100 * trek.x) / WIDTH}%`;
      if (reached.current) reached.current.style.width = `${(100 * trek.max) / WIDTH}%`;
      const now2 = nearOf(trek), k = JSON.stringify(now2);
      if (k !== key) { key = k; setNear(now2); }
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [trek, art, hidden, pet, suit]);

  const next = region.stops[Math.min(3, 1 + Math.floor((trek.x * 3) / WIDTH))]!, town = near.stop === null || near.off ? undefined : zoneNamed(region.stops[near.stop]!.name);
  const tale = near.fork >= 0 ? tales[near.fork] : undefined, told = tale && progress.story[tale.id], busy = near.target !== null, headed = busy && near.target !== 'ahead';
  // 走進小路才預取故事裡最先出現的插圖，經過路口不下載。
  useEffect(() => {
    if (!free || hidden || !near.off || !tale || told?.ending) return;
    const preview = Object.keys(scriptOf(tale.id).nodes).map(id => taleArt(tale.id, id)).find(Boolean);
    if (preview) void media.warm(preview);
  }, [free, hidden, near.off, tale, told?.ending]);
  const minutes = near.left >= 60 ? `${Math.round(near.left / 60)} 分鐘` : `${near.left} 秒`;
  return (<>
    <canvas ref={canvas} className="road" hidden={hidden} aria-label={`${region.name}的長路`} />
    {free && <header className="hud long">
      <p><b>{region.name}</b><span>{near.done ? `走到${next.name}了` : `往${next.name}　距終點約 ${minutes}`}</span></p>
      <div className="rail" aria-hidden="true"><div ref={reached} />{branches(trek.region).map((p, i) => <s key={p.x} className={signs[i]?.done ? 'read' : ''} style={{ left: `${(100 * p.x) / WIDTH}%` }} />)}{[0, 1, 2, 3].map((i) => <u key={i} style={{ left: `${(100 * i) / 3}%` }} />)}<i ref={where} /></div>
      <div className="row"><button type="button" className="quiet small" onClick={onPosts}>驛站</button>
        <button type="button" className="guide-walk" onClick={() => { trek.target = busy ? null : near.off ? 'back' : near.done ? null : 'ahead'; if (near.done && !busy && !near.off) onPosts(); }}>{busy ? '停下' : near.off ? '走回大路' : near.done ? '往回走' : '沿路走'}</button></div>
    </header>}
    {free && !headed && (near.fork >= 0 && near.end
      ? <button type="button" className="act" onClick={() => { if (tale) onTale(tale); else emit('hint', '風從這裡吹過去。這條小路上，今天沒有別人。'); }}>{!tale ? '四處看看' : told?.ending ? '再讀一次' : told?.at ? '接著往下看' : '過去看看'}</button>
      : near.fork >= 0 ? <button type="button" className="act" onClick={() => { trek.target = near.fork; }}>走進小路</button>
      : town && !closedTo(town, progress) ? <button type="button" className="act" onClick={() => onTown(town)}>走進{town.name}</button> : null)}
  </>);
}

/** 驛站：走過的站可以搭驛馬，在同一條路上來回 */
export function Posts({ trek, onPick, onClose }: { trek: Trek; onPick: (x: number) => void; onClose: () => void }) {
  const region = kingdom.regions[trek.region]!, here = stationAt(trek.x);
  return (
    <section className="sheet low"><h2>{region.name}的驛站</h2><p className="soft">走到過的驛站，馬才認得路。</p>
      <div className="choices">{region.stops.map((s, i) => { const been = trek.max >= stationX(i) - 118; return <button key={s.name} type="button" className="choice" disabled={!been || here === i} onClick={() => onPick(stationX(i))}>{s.name}{here === i ? '　你在這裡' : been ? '' : '　還沒走到'}</button>; })}</div>
      <button type="button" className="go" onClick={onClose}>繼續走</button></section>
  );
}
