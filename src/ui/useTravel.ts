/** 進出地區與大地圖、帶路、記下走到哪裡。走路時的狀態在 useWalk.ts */
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { journeyHome } from '../../assets/items/checks/consumables.ts';
import { canWarm } from '../../assets/runtime/media.ts';
import type { Zone } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { objectsOf } from '../engine/map.ts';
import { departure, unmet } from '../engine/quest.ts';
import { pinsOf } from '../engine/weather.ts';
import { storyTerm } from '../../assets/map/daylight/calendar.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { aheadOf } from './ahead.ts';
import { Crossing, unmoved, type Live, type Stand } from './crossing.ts';
import { aimsOf, completedOf, freshIn, gateHint, lookOf, type Aims } from './aims.ts';
import { FAR, foes, kingdom, mistOf, quests, zones } from './content.ts';
import type { Lodge } from './homes.ts';
import { metNoOne } from './met.ts';
import { gateOf, home, START, type Overlay } from './flow.ts';
import { spritesOf } from './sprites.ts';
import { still } from './motion.ts';
import { needPacks, zonePacks } from './packs.ts';
import { marksIn, net, realm, realmFor, roadsAt, roadsOpened, talesIn, travelMarks } from './realm.ts';
import type { Notice } from './useNotice.ts';
import type { Shelf } from './useShelf.ts';
import { townsOn, type Walk } from './useWalk.ts';
import { prepareMist } from '../../assets/map/atlas/Mist.ts';
import { SCALE, type Pt, type Realm } from '../engine/realm.ts';
import type { Art } from './world/land.ts';
import { landArt } from './world/country.ts';
import { localArt } from './world/district.ts';
import type { KingdomInit } from './world/KingdomScene.ts';
import { hold, on } from './world/link.ts';
import { bodyOf } from './world/props.ts';

/** 小龍小一點，長大以後大一點 */
const bigOf = (save: SaveData) => (save.dragon.stage === 'hatchling' ? 1 : 1.4);

/** 進城這麼久以後，趁孩子在鎮上，先把大地圖的地面樹石抓回來（毫秒） */
const SOON = 1500;

type Trip = { walk: Walk; shelf: Shelf; notice: Notice; aims: Aims | null; overlay: Overlay | null; show: (o: Overlay | null) => void };

export function useTravel({ walk, shelf: { book, act }, notice: { tell, ready, wait }, aims, overlay, show }: Trip) {
  const { world, where, zone, at, walked, stops, spot, inside } = walk;
  /** 回城物品只允許從原本打開的行囊扣除。 */
  const openBag = useRef(overlay);
  openBag.current = overlay;
  /** 目前這個地區走過的格子 */
  const explored = useRef<[number, number][]>([]);
  /** 在城鎮地圖上點的地方：地圖收起來就帶路過去 */
  const errand = useRef<string | null>(null);
  /** 在全圖上點的地方：地圖收起來就沿路走過去 */
  const bound = useRef<readonly [number, number] | null>(null);
  /** 正在找哪一隻住下來的失名者：路上停下來時，上方還是寫牠，「沿路走」也接著去找牠 */
  const [quarry, setQuarry] = useState<Pick<Lodge, 'id' | 'name' | 'at'> | null>(null);
  /** 去找牠；人在城裡，就等走上大道再出發。給 null 就是改做別的事了 */
  const seek = (home: typeof quarry) => { setQuarry(home); bound.current = home && home.at; };
  /** 王國的地面與樹石；第一次走出城時下載。裡面的圖跟著大區增減，有這個不代表那一帶的圖都在 */
  const land = useRef<Art | null>(null);
  /** 那一帶的山水、農舍都抓好了沒有 */
  const hasLand = (to: Pt): boolean => !!land.current && localArt(realm(), ...to).every((k) => land.current![k]);
  /** 大地圖此刻的樣子 */
  const outside = (save: SaveData, start: Pt, art: Art): Omit<KingdomInit, 'dpr' | 'still'> => {
    const { progress } = save, step = mistOf(progress), r = realmFor(progress);
    return {
      realm: r, art, at: [start[0], start[1]], walked: walked.current, places: [...townsOn(r), ...FAR.filter((f) => f.step <= step)],
      tales: () => talesIn(book.current?.save.progress ?? progress),
      marks: travelMarks(r, marksIn(progress), bodyOf), wild: () => walk.wild.current, big: bigOf(save),
      term: storyTerm(zones, progress, aimsOf(save, inside.current).mainStop),
    };
  };
  /** 走上大地圖以前：地面樹石，還有走在路上的三個夥伴；第一眼看得到的地方先畫好。
   * 第一次去，或是搭驛馬、回家跨過大區時，畫地面的圖一到就動筆，不等樹石和房子。選配圖失敗時只等這一次。 */
  const fetchLand = async (live: Live, start: Pt = at.current, save: SaveData = book.current!.save) => {
    // 還在封面時，usePlay 還沒把季節和故事天氣換上。先照這份存檔設好，不然進場先看到綠地，雪裡也會長出蕨來
    if (spot.current === 'title') { sun.story = pinsOf(save.progress, quests, zones); sun.term = storyTerm(zones, save.progress, aimsOf(save, inside.current).mainStop); }
    const whole = hasLand(start), { art, floor, all } = landArt.enter(realm(), start);
    if (whole) return world!.approach(outside(save, start, art), live);
    const rest = Promise.all([all, world!.party(), prepareMist(kingdom.size, SCALE)]);
    // 地面先失敗時由 floor 回報
    rest.catch(() => {});
    await floor;
    if (!live()) return;
    await world!.approach(outside(save, start, art), live, rest);
    if (live()) land.current = art;
  };
  /** 換地圖都從這裡走：一次一趟，後按的算數。介面和地圖在遮幕底下一起換好，掀開時才不會看到舊的字 */
  const trips = useRef<Crossing | null>(null);
  const cross = (to: string, prepare: (live: Live) => Promise<unknown>, then: () => void) =>
    (trips.current ??= new Crossing(() => world?.stay())).go(to, ready, prepare, () => flushSync(then));
  /** 不去了 */
  const halt = () => trips.current?.cancel();
  useEffect(() => on('ferry', offer => show({ kind: 'ferry', offer })), [show]);
  useEffect(() => {
    hold.on = overlay !== null || wait !== null || where === 'title';
    // 地圖被蓋住時停下來；戰鬥和開打前那一下照常，換地方的時候也要動
    world?.cover(where !== 'title' && wait === null && overlay !== null && overlay.kind !== 'battle' && overlay.kind !== 'meet');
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
      ...(id === 'kingdom' ? { ...(net && { net }), road: roadsAt(now, b.save.progress.roads) ?? undefined } : { explored: [...explored.current] }),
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

  /** 尾聲：一百年後的院子，身後沒有人跟著 */
  const later = (z: Zone) => {
    const s = book.current?.save.progress.story;
    return z.id === 'tower-square' && !!s?.['m7-last-shift']?.ending && !s['m7-pick-up-the-pen']?.ending;
  };
  /** 按城門、按離開和搭驛馬都在動身以前確認，讀取最新進度。 */
  const blocked = () => {
    if (spot.current !== 'zone' || !book.current) return false;
    const gate = departure(inside.current, book.current.save.progress, zones);
    if (gate.locked) tell(gateHint(gate.next));
    return gate.locked;
  };
  const goKingdom = () => {
    if (blocked()) return;
    // 剛翻開存檔，圖在翻開以前就等過了（cover.ts）；選配圖抓不到也不再等一次。
    // 人已經在路上（換裝長大、改了減少動態）、那一帶的圖也都在，就直接重畫
    if (spot.current === 'title' ? land.current : spot.current === 'kingdom' && hasLand(at.current)) return arrive();
    const now = (): Stand => ({ spot: spot.current, zone: inside.current, book: book.current, page: openBag.current }), was = now();
    cross('kingdom', (live) => fetchLand(live).catch((e: unknown) => {
      if (!land.current) throw e;
      console.warn('大地圖沒有先備好，進場再畫', e);
    }), () => { if (unmoved(was, now())) arrive(); else world!.stay(); });
  };
  /** 大地圖現在畫的是哪一份王國 */
  const drawn = useRef<Realm | null>(null);
  /** 真的走上大地圖 */
  const arrive = () => {
    if (!land.current) return;
    if (spot.current === 'zone') marker.current();
    walk.arrive('gate');
    const init = outside(book.current!.save, at.current, land.current);
    stops.current = init.places; drawn.current = init.realm;
    // usePlay 要等畫面換上才設季節，場景在那以前就建好了。這裡先設，備好的地磚才對得上，不會丟掉重畫
    sun.term = init.term;
    world!.kingdom(init);
    walk.clear(); show(null); walk.setWhere('kingdom');
  };

  const view = (z: Zone) => lookOf(z, book.current!.save.progress).map;
  const completed = () => completedOf(book.current!.save.progress);
  const calmed = (z: Zone) => lookOf(z, book.current!.save.progress).calmed;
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
    // 從這一區走到另一區，就是在忙城裡的事了
    if (spot.current === 'zone' && inside.current.id !== z.id) seek(null);
    const { progress, player } = book.current!.save, solved = !!progress.story[z.story]?.ending;
    const opened = objectsOf(view(z)).flatMap((o) => (progress.opened.includes(`${z.id}/${o.id}`) ? [o.id] : []));
    shown.current = looks(z);
    world!.zone({
      zone: view(z), explored: progress.explored[z.id] ?? [], completed: completed(), fresh: freshIn(view(z), progress), foes, childGrade: player.grade,
      restored: solved || !!z.home, alone: unmet(z, progress, zones) || later(z), unmet: metNoOne(progress), calmed: calmed(z), opened, at: from, gate: [...at.current], big: bigOf(book.current!.save),
    });
    explored.current = [...progress.explored[z.id] ?? []];
    inside.current = z; walk.setZone(z); walk.setPlace(null); show(null); walk.setWhere('zone');
    // 第一次出城、搭驛馬到了別的大區，才不必等下載。省流量、網路慢就不先抓
    setTimeout(() => { if (spot.current === 'zone' && inside.current === z && canWarm() && !hasLand(at.current)) landArt.enter(realm(), at.current); }, SOON);
  };
  const fetchZone = async (z: Zone, live: Live) => {
    await needPacks(zonePacks(z.id));
    if (!live()) return;
    await world!.prepare(spritesOf(z), z, lookOf(z, book.current!.save.progress), live);
    if (live()) void aheadOf(z.id);
  };
  const enter = (z: Zone, from: [number, number] | null = null) => cross(`${z.id}@${from ?? ''}`, (live) => fetchZone(z, live), () => goZone(z, from));
  /** 換到這座城的城門外。要等內容備好、馬上要換畫面時才叫：還在下載的時候大地圖仍然每一格回報位置，會把人寫回原地 */
  const moveTo = (z: Zone) => { at.current = gateOf(z); walk.arrive('coach'); };
  /** 搭驛馬到去過的地方 */
  const ride = (z: Zone) => {
    if (blocked()) return;
    seek(null);
    marker.current();
    cross(`驛馬 ${z.id}`, (live) => fetchZone(z, live), () => { moveTo(z); goZone(z); tell(`驛馬把你們送到了${z.name}`); });
  };

  const homeNearby = where === 'zone' ? !!zone.home : walk.place?.name === home.name || Math.hypot(at.current[0] - START[0], at.current[1] - START[1]) < .5;
  const returnHome = (item: string) => {
    if (blocked()) return;
    const current = book.current;
    let went = false;
    journeyHome(
      () => !!current && current === book.current && !homeNearby && overlay?.kind === 'bag' && overlay === openBag.current,
      (go) => cross('回鎮上', (live) => fetchLand(live, START), () => { go(); if (!went) world!.stay(); }),
      () => { marker.current(); return !act({ type: 'use', item }).refused; },
      () => {
        went = true;
        openBag.current = null;
        seek(null);
        at.current = [...START];
        spot.current = 'kingdom';
        // 圖已經在這一趟備好了，直接走上去；再叫 goKingdom 會又開一趟
        arrive();
        marker.current();
        void current!.flush();
      },
    );
  };

  const pins = aims?.pins ?? [], trail = aims?.trail ?? null, free = overlay === null && where !== 'title';
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(pins); }, [world, where, zone, JSON.stringify(pins)]);
  useEffect(() => { if (world && where === 'zone') world.zoneScene.follow(trail); }, [world, where, zone, trail]);
  useEffect(() => () => world?.zoneScene.stopWalk(), [world, where, aims?.guide, overlay]);
  // 走到了，或自己走到牠旁邊了，就不必再找。在城裡讀起故事，或闔上了書，也是
  useEffect(() => on('came', () => setQuarry(null)), []);
  useEffect(() => { if (quarry && !walk.guiding && walk.friend === quarry.id) setQuarry(null); }, [quarry, walk.guiding, walk.friend]);
  useEffect(() => { if (where === 'title' || (where === 'zone' && overlay?.kind === 'story')) seek(null); }, [where, overlay]);
  /** 沿著大道自動走過去；搖桿一推就停 */
  const walkTo = (to: readonly [number, number]) => { if (!world!.kingdomScene.walkTo(to)) tell('這裡沒有路通往那邊'); };
  // 在設定裡改了「減少動態」，或剛讀完的故事打開了一條路：關掉面板以後，地圖照新的樣子重畫。要排在出發前面，重畫會清掉路線
  useEffect(() => { if (!free) return; if (where === 'zone') world?.zoneScene.redraw(still()); else if (land.current && (world?.stale || (where === 'kingdom' && drawn.current && book.current && roadsOpened(book.current.save.progress, drawn.current)))) goKingdom(); }, [free]);
  useEffect(() => { const to = bound.current; if (free && to && where === 'kingdom') { bound.current = null; walkTo(to); } }, [free, where]);
  useEffect(() => { const id = errand.current; if (free && id) { errand.current = null; world!.zoneScene.guideTo(id, true); } }, [free]);

  return {
    /** 沒有蓋著任何東西，可以走路 */ free, pins, explored, errand, bound, quarry, seek, homeNearby, returnHome,
    mark: () => marker.current(), later, view, redress, goKingdom, goZone, cross, halt, fetchZone, fetchLand, spritesOf, enter, ride, walkTo, moveTo,
  };
}
export type Travel = ReturnType<typeof useTravel>;
