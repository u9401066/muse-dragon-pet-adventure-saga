/** 進出地區與大地圖、帶路、記下走到哪裡。走路時的狀態在 useWalk.ts */
import { useEffect, useRef } from 'react';
import { journeyHome } from '../../assets/items/checks/consumables.ts';
import { remember } from '../../assets/map/memory/echoes.ts';
import { sceneryKeys } from '../../assets/map/millstone/scenery.ts';
import type { Zone } from '../content/schema.ts';
import { objectsOf } from '../engine/map.ts';
import { departure, unmet } from '../engine/quest.ts';
import { calmedIn } from '../engine/trigger.ts';
import { aheadOf } from './ahead.ts';
import { completedOf, freshIn, gateHint, grow, viewOf, type Aims } from './aims.ts';
import { crops, folkAt, plotAt, FAR, foes, kingdom, mistOf, quests, traceFiles, zones } from './content.ts';
import { plotSprites } from '../engine/plots.ts';
import { gateOf, home, START, type Overlay } from './flow.ts';
import { still } from './motion.ts';
import { needPacks, zonePacks } from './packs.ts';
import { marksIn, realm, roadsAt, talesIn, traceSheets, travelMarks } from './realm.ts';
import type { Notice } from './useNotice.ts';
import type { Shelf } from './useShelf.ts';
import { TOWNS, type Walk } from './useWalk.ts';
import { prepareMist } from '../../assets/map/atlas/Mist.ts';
import { SCALE, type Pt } from '../engine/realm.ts';
import { Ground, type Art } from './world/land.ts';
import { landArt } from './world/country.ts';
import { hold, on } from './world/link.ts';
import { bodyOf, settle } from './world/props.ts';

const plotKeys = (zone: string): string[] => { const p = plotAt(zone); return p ? plotSprites(p, crops).map(settle) : []; };
/** 走進一個地區以前要先備好的圖 */
const spritesOf = (z: Zone) => [
  ...sceneryKeys(z.id), ...(z.ground ? [`ground-${z.ground}`] : []),
  ...[...objectsOf(z).flatMap((o) => [o, grow(o)]), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])].flatMap((o) => [bodyOf(o), ...(o.foe ? [`${o.foe}-blank`] : [])]),
  ...(folkAt(z.id)?.chores ?? []).flatMap((c) => c.after.sprite ?? []),
  ...traceSheets(traceFiles.find((t) => t.zone === z.id)?.traces ?? []),
  ...plotKeys(z.id),
];

type Trip = { walk: Walk; shelf: Shelf; notice: Notice; aims: Aims | null; overlay: Overlay | null; show: (o: Overlay | null) => void };

export function useTravel({ walk, shelf: { book, act }, notice: { tell, ready, wait }, aims, overlay, show }: Trip) {
  const { world, where, zone, at, walked, road, stops, spot, inside } = walk;
  /** 回城物品只允許從原本打開的行囊扣除。 */
  const openBag = useRef(overlay);
  openBag.current = overlay;
  /** 目前這個地區走過的格子 */
  const explored = useRef<[number, number][]>([]);
  /** 在城鎮地圖上點的地方：地圖收起來就帶路過去 */
  const errand = useRef<string | null>(null);
  /** 在全圖上點的地方：地圖收起來就沿路走過去 */
  const bound = useRef<readonly [number, number] | null>(null);
  /** 王國的地面與樹石；第一次走出城時下載 */
  const land = useRef<Art | null>(null);
  /** 走上大地圖以前：地面樹石，還有走在路上的三個夥伴 */
  const first = useRef<{ at:Pt; floor:Ground | undefined } | undefined>(undefined);
  const fetchLand = async (start: Pt = at.current) => {
    let floor: Ground | undefined;
    const artReady = landArt.enter(realm(), start, async art => {
      floor = new Ground(realm(), art);
      await floor.prime(start);
    });
    const [art] = await Promise.all([artReady, world!.prepare([]), prepareMist(kingdom.size, SCALE)]);
    first.current = {at:[...start], floor};
    land.current = art;
  };
  useEffect(() => on('ferry', offer => show({ kind: 'ferry', offer })), [show]);
  useEffect(() => {
    hold.on = overlay !== null || wait !== null || where === 'title';
    // 地圖被蓋住時停下來；戰鬥和路旁的影子照常，換地方的時候也要動
    world?.cover(where !== 'title' && wait === null && overlay !== null && overlay.kind !== 'battle' && overlay.kind !== 'road');
  }, [world, overlay, wait, where]);

  /** 走動時每 6 秒記一次位置；離開頁面時立刻寫入 */
  const mark = () => {
    const b = book.current;
    if (!b || spot.current === 'title') return;
    const town = spot.current === 'zone', id = town ? inside.current.id : 'kingdom', old = b.save.player.mapPos;
    let now = town ? world!.zoneScene.where : at.current.map((n) => Math.round(n * 10) / 10) as [number, number];
    // 岸邊四捨五入可能把人存到船上。剛靠岸或剛出航也要記下來。
    if (!town && realm().isLand(...now) !== realm().isLand(...at.current)) now = at.current;
    if (old?.zone === id && (town || realm().isLand(...old.at) === realm().isLand(...now)) && Math.hypot(old.at[0] - now[0], old.at[1] - now[1]) < (town ? 4 : 0.5)) return;
    b.act({
      type: 'move', zone: id, at: now, walked: [...walked.current],
      ...(id === 'kingdom' ? { road: roadsAt(now, b.save.progress.roads) ?? undefined } : { explored: [...explored.current] }),
    });
  };
  const marker = useRef(mark);
  marker.current = mark;
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) marker.current(); }, 6000);
    const leave = () => { if (document.hidden) { marker.current(); void book.current?.flush(); } };
    // 手機直接滑掉分頁時，有的瀏覽器只送 pagehide
    const gone = () => { marker.current(); void book.current?.flush(); };
    document.addEventListener('visibilitychange', leave); window.addEventListener('pagehide', gone);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', leave); window.removeEventListener('pagehide', gone); };
  }, []);

  const big = () => (book.current!.save.dragon.stage === 'hatchling' ? 1 : 1.4);
  /** 尾聲：一百年後的院子，身後沒有人跟著 */
  const later = (z: Zone) => {
    const s = book.current?.save.progress.story;
    return z.id === 'tower-square' && !!s?.['m7-last-shift']?.ending && !s['m7-pick-up-the-pen']?.ending;
  };
  /** 按城門、按離開和搭驛馬都在動身以前確認，讀取最新進度。 */
  const blocked = () => {
    if (spot.current !== 'zone' || !book.current) return false;
    const gate = departure(inside.current, book.current.save.progress);
    if (gate.locked) tell(gateHint(gate.next));
    return gate.locked;
  };
  const hasLand = (at:Pt) => land.current && landArt.complete(realm(), at);
  const goKingdom = () => {
    if (blocked()) return;
    // 比對實際落腳點。舊檔可能要挪到岸上，取消回城後也不能借用城門的預繪。
    const start = realm().retreat(mistOf(book.current!.save.progress)).settle(...at.current);
    if (first.current && first.current.at.some((v,i)=>v!==start[i])) first.current=undefined;
    if (!first.current && !hasLand(start)) return ready(()=>fetchLand(start), arriveKingdom);
    arriveKingdom();
  };
  const arriveKingdom = () => {
    if (!land.current) return;
    if (spot.current === 'zone') marker.current();
    road.current?.arrive(at.current);
    const { progress } = book.current!.save, step = mistOf(progress);
    stops.current = [...TOWNS, ...FAR.filter((f) => f.step <= step)];
    world!.kingdom({
      realm: realm().retreat(step), art: land.current, first: first.current?.floor, at: at.current, walked: walked.current, places: stops.current,
      tales: () => talesIn(book.current!.save.progress),
      marks: travelMarks(realm(), marksIn(progress), bodyOf), big: big(),
    });
    first.current = undefined;
    walk.clear(); show(null); walk.setWhere('kingdom');
  };

  const view = (z: Zone) => remember(viewOf(z, book.current!.save.progress), book.current!.save.progress);
  const completed = () => completedOf(book.current!.save.progress);
  const calmed = (z: Zone) => calmedIn(objectsOf(view(z)), book.current!.save.progress);
  const looks = (z: Zone) => objectsOf(view(z)).map((e) => `${e.id}${e.sprite}${e.at}${e.left?.map((t) => t.id) ?? ''}`).join() + '/' + completed().join() + '/' + calmed(z).join();
  const shown = useRef('');
  /** 劇情走完一段後，把新出現或消失的東西換上 */
  const redress = () => {
    const z = inside.current;
    if (spot.current === 'zone' && z.home && !unmet(z, book.current!.save.progress, zones)) world!.zoneScene.befriend();
    const now = looks(z);
    if (spot.current !== 'zone' || now === shown.current) return;
    shown.current = now;
    const v = view(inside.current);
    world!.stir();
    world!.zoneScene.refresh({ zone: v, completed: completed(), fresh: freshIn(v, book.current!.save.progress), calmed: calmed(inside.current) });
  };
  const goZone = (z: Zone, from: [number, number] | null = null) => {
    const { progress, player } = book.current!.save, solved = !!progress.story[z.story]?.ending;
    const opened = objectsOf(view(z)).flatMap((o) => (progress.opened.includes(`${z.id}/${o.id}`) ? [o.id] : []));
    shown.current = looks(z);
    world!.zone({
      zone: view(z), explored: progress.explored[z.id] ?? [], completed: completed(), fresh: freshIn(view(z), progress), foes, childGrade: player.grade,
      restored: solved || !!z.home, alone: unmet(z, progress, zones) || later(z), calmed: calmed(z), opened, at: from, big: big(),
    });
    explored.current = [...progress.explored[z.id] ?? []];
    inside.current = z; walk.setZone(z); walk.setPlace(null); show(null); walk.setWhere('zone');
  };
  const fetchZone = async (z: Zone) => { await needPacks(zonePacks(z.id)); await world!.prepare(spritesOf(z), z); void aheadOf(z.id); };
  const enter = (z: Zone, from: [number, number] | null = null) => ready(() => fetchZone(z), () => goZone(z, from));
  /** 搭驛馬到去過的地方 */
  const ride = (z: Zone) => {
    if (blocked()) return;
    marker.current();
    at.current = gateOf(z);
    road.current?.arrive(at.current);
    ready(() => fetchZone(z), () => { goZone(z); tell(`驛馬把你們送到了${z.name}`); });
  };

  const homeNearby = where === 'zone' ? !!zone.home : walk.place?.name === home.name || Math.hypot(at.current[0] - START[0], at.current[1] - START[1]) < .5;
  const returnHome = (item: string) => {
    const current = book.current;
    journeyHome(
      () => !!current && current === book.current && !homeNearby && overlay?.kind === 'bag' && overlay === openBag.current,
      (arrive) => (hasLand(START) ? arrive() : ready(() => fetchLand(START), arrive)),
      () => { marker.current(); return !act({ type: 'use', item }).refused; },
      () => {
        openBag.current = null;
        bound.current = null;
        at.current = [...START];
        spot.current = 'kingdom';
        goKingdom();
        marker.current();
        void current!.flush();
      },
    );
  };

  const pins = aims?.pins ?? [], trail = aims?.trail ?? null, free = overlay === null && where !== 'title';
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(pins); }, [world, where, zone, JSON.stringify(pins)]);
  useEffect(() => { if (world && where === 'zone') world.zoneScene.follow(trail); }, [world, where, zone, trail]);
  useEffect(() => () => world?.zoneScene.stopWalk(), [world, where, aims?.guide, overlay]);
  /** 沿著大道自動走過去；搖桿一推就停 */
  const walkTo = (to: readonly [number, number]) => { if (!world!.kingdomScene.walkTo(to)) tell('這裡沒有路通往那邊'); };
  // 在設定裡改了「減少動態」：關掉面板以後，地圖照新的設定重畫。要排在出發前面，重畫會清掉路線
  useEffect(() => { if (!free) return; if (where === 'zone') world?.zoneScene.redraw(still()); else if (world?.stale && land.current) goKingdom(); }, [free]);
  useEffect(() => { const to = bound.current; if (free && to && where === 'kingdom') { bound.current = null; walkTo(to); } }, [free, where]);
  useEffect(() => { const id = errand.current; if (free && id) { errand.current = null; world!.zoneScene.guideTo(id, true); } }, [free]);

  return {
    /** 沒有蓋著任何東西，可以走路 */ free, pins, explored, errand, bound, homeNearby, returnHome,
    mark: () => marker.current(), later, view, redress, goKingdom, goZone, fetchZone, fetchLand, spritesOf, enter, ride, walkTo,
  };
}
export type Travel = ReturnType<typeof useTravel>;
