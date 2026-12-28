/** 走在世界裡：把 Phaser 開起來，記住人在哪裡、腳邊有什麼。進出地區在 useTravel.ts */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { type Encounter, RoadWatch } from '../../assets/battle/encounters/road.ts';
import { watchFrames, watchMedia } from '../../assets/runtime/monitor.ts';
import type { Zone } from '../content/schema.ts';
import type { Book } from '../save/book.ts';
import { sound } from './audio.ts';
import { foes, places, zones } from './content.ts';
import { START } from './flow.ts';
import { gauge } from './gauge.ts';
import { firstSight } from './nature/sightings.ts';
import { realm } from './realm.ts';
import { World } from './world/index.ts';
import { attire, hold, on, type Near, type PlaceMark, type SpotMark, type Travel } from './world/link.ts';

const WALLED: Record<string, string> = {
  '^': '山壁太陡，翻不過去。沿著大道找路口吧。',
  '~': '前面是水，走不過去。找一座橋，或到三燈港搭船。',
  '?': '前面白茫茫的，什麼也沒有。幼龍咬住你的衣角，不讓你再往前。',
};
/** 走到旁邊會停下來的地方：城鎮、村子與小站 */
export const TOWNS: PlaceMark[] = [...places, ...realm().stations.map((s) => ({ name: s.name, at: s.at, grade: s.grade, isle: s.isle }))];

export type Where = 'title' | 'kingdom' | 'zone';

/** 座標和幀率只更新抬頭顯示。收起地圖時仍記住最新位置，讓手札與回顧拿到正確方向。 */
function instruments() {
  let value: { travel: Travel | null; fps: number } = { travel: null, fps: 0 };
  const listeners = new Set<() => void>();
  const update = (travel: Travel | null, fps: number) => {
    const last = value.travel;
    if (last?.at[0] === travel?.at[0] && last?.at[1] === travel?.at[1] && last?.terrain === travel?.terrain &&
        last?.lon === travel?.lon && last?.lat === travel?.lat && value.fps === fps) return;
    value = { travel, fps };
    listeners.forEach((fn) => fn());
  };
  return {
    read: () => value,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    travel: (t: Travel) => update(t, value.fps),
    fps: (f: number) => update(value.travel, Math.round(f)),
  };
}

export function useWalk({ book, tell }: { book: RefObject<Book | null>; tell: (text: string) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false), [lost, setLost] = useState(false);
  const [where, setWhere] = useState<Where>('title');
  /** 目前（或最近一次）走進的地區 */
  const [zone, setZone] = useState<Zone>(zones[0]!);
  const [guiding, setGuiding] = useState(false);
  const [near, setNear] = useState<Near | null>(null);
  const [place, setPlace] = useState<PlaceMark | null>(null);
  const [meter] = useState(instruments);
  /** 腳邊的路邊故事 */
  const [beside, setBeside] = useState<SpotMark | null>(null);
  const [wayside, setWayside] = useState<string | null>(null);
  /** 路旁冒出來的影子，要按了才會開始喚名 */
  const [shadow, setShadow] = useState<Encounter | null>(null), shadowAt = useRef<readonly [number, number] | null>(null);
  /** 大地圖上的位置、走過的地方、路上的遭遇 */
  const at = useRef<[number, number]>(START), walked = useRef<[number, number][]>([]), road = useRef<RoadWatch | null>(null);
  /** 大地圖上走得到的城鎮與小站；白霧退了會多幾座 */
  const stops = useRef<PlaceMark[]>(TOWNS);
  // 和旅伴對話共用空檔。先入手札，等任務、對話和遇敵提示都結束才合併提醒。
  const discoveries=useRef<string[]>([]);
  const reportSightings=()=>{
    if (!discoveries.current.length || spot.current!=='kingdom' || hold.on || shadowAt.current || document.hidden) return false;
    const found=discoveries.current.splice(0);
    tell('看見了'+found.join('、')+'！翻開自然圖鑑，看看生態觀察手札。');
    return true;
  };
  const spot = useRef<Where>('title');
  spot.current = where;
  const inside = useRef(zone);
  inside.current = zone;

  const enabled = book.current?.save.settings.encounters;
  useEffect(() => {
    road.current?.arrive(at.current);
    if (!enabled) { shadowAt.current = null; setShadow(null); }
  }, [enabled]);
  const step = (t: Travel) => {
    at.current = t.at; meter.travel(t);
    if (spot.current === 'kingdom' && !hold.on && !document.hidden && book.current?.save.settings.encounters && !attire.resting) {
      const encounter = road.current?.advance(t.at, realm().ground(...t.at), stops.current, book.current.save, foes, performance.now());
      // 只在路旁冒出按鈕，不打斷走路；不理牠，再走一小段就不見了
      if (encounter) { shadowAt.current = t.at; setShadow(encounter); tell(encounter.lead); }
      else if (shadowAt.current && Math.hypot(t.at[0] - shadowAt.current[0], t.at[1] - shadowAt.current[1]) > 16) { shadowAt.current = null; setShadow(null); }
    }
    const last = walked.current.at(-1);
    if (last && Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) <= 12) return;
    if (!walked.current.some((p) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 9)) walked.current.push([Math.round(t.at[0]), Math.round(t.at[1])]);
  };
  useEffect(() => {
    let alive = true;
    World.boot(stage.current!).then((w) => { if (alive) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed(true); });
    const stopFrames = watchFrames();
    let stopStats = watchMedia(0);
    const off = [
      on('guiding', setGuiding), on('near', setNear), on('place', setPlace), on('spot', setBeside), on('mark', setWayside),
      on('lost', () => { void book.current?.flush(); setLost(true); }),
      on('fps', (f) => {
        gauge.note(f);
        if (meter.read().fps === Math.round(f)) return;
        meter.fps(f); stopStats?.(); stopStats = watchMedia(meter.read().fps);
      }),
      on('step', (g) => sound.play(`step-${g}`)), on('toll', (v) => sound.play('bell', 0, v)),
      on('hint', (text) => tell(text)),
      on('sighting', (key, x, y, highlight) => {
        if (spot.current !== 'kingdom' || hold.on || document.hidden || !book.current) return;
        const name = firstSight(book.current, key, x, y);
        if (name) { highlight?.(); discoveries.current.push(name); }
      }),
      on('blocked', (g) => tell(WALLED[g] ?? WALLED['^']!)),
      on('travel', step),
    ];
    return () => { alive = false; stopFrames?.(); stopStats?.(); off.forEach((f) => f()); };
  }, []);

  return {
    reportSightings, stage, world, failed, lost, where, setWhere, zone, setZone, guiding, near, place, setPlace, meter, get travel() { return meter.read().travel; }, get fps() { return meter.read().fps; }, beside, wayside, shadow,
    at, walked, road, stops, spot, inside,
    /** 換到大地圖：手邊的東西都先放下 */
    clear: () => { discoveries.current=[]; shadowAt.current=null; setNear(null); setBeside(null); setWayside(null); setShadow(null); setPlace(null); },
    /** 走近影子以後，路旁的按鈕收起來 */
    meet: () => { shadowAt.current = null; setShadow(null); },
  };
}
export type Walk = ReturnType<typeof useWalk>;
