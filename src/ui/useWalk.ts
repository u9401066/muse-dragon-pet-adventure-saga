/** 走在世界裡：把 Phaser 開起來，記住人在哪裡、腳邊有什麼。進出地區在 useTravel.ts */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { watchFrames, watchMedia } from '../../assets/runtime/monitor.ts';
import type { Zone } from '../content/schema.ts';
import type { Realm } from '../engine/realm.ts';
import type { Book } from '../save/book.ts';
import { sound } from './audio.ts';
import { places, zones } from './content.ts';
import { START } from './flow.ts';
import { gauge } from './gauge.ts';
import { firstSight } from './nature/sightings.ts';
import { realm } from './realm.ts';
import { useWild } from './useWild.ts';
import type { World } from './world/index.ts';
import { seekWorld } from './world-door.ts';
import type { Fault } from './edition.ts';
import { hold, on, type Near, type PlaceMark, type SpotMark, type Travel } from './world/link.ts';

const WALLED: Record<string, string> = {
  '^': '山壁太陡，翻不過去。沿著大道找路口吧。',
  '~': '前面是水，走不過去。找一座橋，或到三燈港搭船。',
  '?': '前面白茫茫的，什麼也沒有。小龍咬住你的衣角，不讓你再往前。',
};
/** 走到旁邊會停下來的地方：城鎮、村子與小站 */
export const TOWNS: PlaceMark[] = [...places, ...realm().stations.map((s) => ({ name: s.name, at: s.at, grade: s.grade, isle: s.isle }))];
/** 這時候走得到的那些；路還沒打開的小站不算。沿用同一個物件，站在旁邊時才認得出是同一處 */
export const townsOn = (r: Realm): PlaceMark[] => TOWNS.filter((t) => r.stations.some((s) => s.name === t.name) || !r.whole.stations.some((s) => s.name === t.name));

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
  /** boot：送到了，啟動時出錯；其他的是那一包沒有送到，還可以再試（Late.tsx） */
  const [failed, setFailed] = useState<Fault | 'boot' | null>(null), [lost, setLost] = useState(false), [tries, setTries] = useState(0);
  const here = useRef(true);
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
  /** 野外的失名者：走過來、碰到就開打 */
  const { wild, chasing, friend, arrive, reset } = useWild(book);
  /** 大地圖上的位置、走過的地方 */
  const at = useRef<[number, number]>(START), walked = useRef<[number, number][]>([]);
  /** 大地圖上走得到的城鎮與小站；白霧退了會多幾座 */
  const stops = useRef<PlaceMark[]>(TOWNS);
  // 和旅伴對話共用空檔。先入手札，等任務、對話和遇敵提示都結束才合併提醒。
  const discoveries=useRef<string[]>([]);
  const reportSightings=()=>{
    if (!discoveries.current.length || spot.current!=='kingdom' || hold.on || chasing || document.hidden) return false;
    const found=discoveries.current.splice(0);
    tell('看見了'+found.join('、')+'！翻開自然圖鑑，看看生態觀察手札。');
    return true;
  };
  const spot = useRef<Where>('title');
  spot.current = where;
  const inside = useRef(zone);
  inside.current = zone;

  const step = (t: Travel) => {
    at.current = t.at; meter.travel(t);
    const last = walked.current.at(-1);
    if (last && Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) <= 12) return;
    if (!walked.current.some((p) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 9)) walked.current.push([Math.round(t.at[0]), Math.round(t.at[1])]);
  };
  /** 拿到遊戲世界那一包，把它開起來。沒送到就說原因，等人再按，或等網路回來 */
  const [raise] = useState(() => seekWorld((why) => { if (here.current) setFailed(why); }, (kit) => {
    if (!here.current) return;
    setFailed(null);
    kit.World.boot(stage.current!).then((w) => { if (here.current) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed('boot'); });
  }));
  useEffect(() => {
    here.current = true;
    void raise();
    // raise 失敗過才會真的再抓：還在抓或已經抓到時，叫了也沒有動作
    const back = () => { if (navigator.onLine !== false && !document.hidden) void raise(); };
    window.addEventListener('online', back); document.addEventListener('visibilitychange', back);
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
    return () => { here.current = false; window.removeEventListener('online', back); document.removeEventListener('visibilitychange', back); stopFrames?.(); stopStats?.(); off.forEach((f) => f()); };
  }, []);

  return {
    reportSightings, stage, world, failed, /** 再抓一次遊戲世界 */ retry: () => { setTries(tries + 1); setFailed(null); void raise(); }, tries, lost, where, setWhere, zone, setZone, guiding, near, place, setPlace, meter, get travel() { return meter.read().travel; }, get fps() { return meter.read().fps; }, beside, wayside, wild, chasing, friend, arrive, reset,
    at, walked, stops, spot, inside,
    /** 換到大地圖：手邊的東西都先放下 */
    clear: () => { discoveries.current=[]; setNear(null); setBeside(null); setWayside(null); setPlace(null); },
  };
}
export type Walk = ReturnType<typeof useWalk>;
