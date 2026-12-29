/** 一本打開的書怎麼接起來：存檔、提示、走路、進出地區、故事、戰鬥、面板。先接的不必知道後接的；畫面在 App.tsx */
import { storyTerm } from '../../assets/map/daylight/calendar.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { WorldEvents, priority, companionState } from '../engine/world-events.ts';
import { walks } from './walk-tip.ts';
import { homeZone, folkFiles, quests, scripts, traceFiles, zones } from './content.ts';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Backend } from '../save/book.ts';
import { aimsOf } from './aims.ts';
import { coverOf } from './cover.ts';
import type { Overlay } from './flow.ts';
import { openNovel } from './book/Novel.tsx';
import { openTruth, type Reader } from './truth/doors.tsx';
import type { Tab } from './panels.ts';
import { pagesOf } from './pages.ts';
import { useAmbience } from './useAmbience.ts';
import { useBattle } from './useBattle.ts';
import { changeover } from './edition.ts';
import { useRenewed } from './Renewed.tsx';
import { fontsReady } from './typeface.ts';
import { useNotice } from './useNotice.ts';
import { useShelf } from './useShelf.ts';
import { useStory } from './useStory.ts';
import { useTravel } from './useTravel.ts';
import { useWalk } from './useWalk.ts';
import { useWeather } from './useWeather.ts';
import { on, passage } from './world/link.ts';

/** given：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function usePlay(given: Backend | undefined) {
  const shelf = useShelf(given), { book, save, act } = shelf;
  /** 蓋在地圖上的那一張 */
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const requests = useNotice();
  const [events] = useState(() => new WorldEvents(requests.pending));
  // 換地圖和路邊故事各有自己的取消時機，其餘載入跟著發起的頁面一起收掉。
  const ready: typeof requests.ready = (job, then, abandon, signal = events.signal) =>
    requests.ready(job, then, abandon, signal);
  const notice = { ...requests, ready }, { tell } = notice;
  const show = useCallback((page: Overlay | null) => {
    events.display(page);
    setOverlay(page);
  }, [events]);
  const walk = useWalk({ book, tell }), { world, stage, zone, at, wild } = walk;
  // 走路時靠近物件、顯示提示不會改變任務。分包內容是原陣列追加，不能只比陣列本身。
  const aims = useMemo(() => save ? aimsOf(save, zone) : null, [save, zone, quests.length, scripts.length, folkFiles.length, traceFiles.length]);
  const term = save ? storyTerm(zones, save.progress, aims?.mainStop) : undefined;
  useLayoutEffect(() => {
    sun.term = term;
    return () => { sun.term = undefined; };
  }, [term]);
  useWeather(world, save, overlay, aims?.following?.questId ?? null);
  const trip = useTravel({ walk, shelf, notice, aims, overlay, show }), { mark, goZone, fetchZone, cross, halt, moveTo } = trip;
  const turn = priority(walk.where, !!overlay, !!notice.wait, !!aims?.unread, !!aims?.turn);
  useLayoutEffect(() => { events.sync(walk.where, turn); }, [events, walk.where, turn, overlay]);
  useLayoutEffect(() => { events.moved(); }, [events, walk.place, walk.beside]);
  const story = useStory({ shelf, notice, aims, free: trip.free && !notice.wait, place: walk.place?.name, show }), { stand, resume } = story;
  const battle = useBattle({ events, world, stage, book, zone, at, wild, arrive: walk.arrive, moveTo, act, tell, mark, show, goZone, fetchZone, cross, halt, ready, stand, resume });
  // 碰到了就開打。剛好有別的東西蓋上來，就當作躲過了
  const meet = useRef(battle.meet), was = useRef<Overlay | null>(null);
  meet.current = battle.meet;
  useEffect(() => on('ferry', offer => {
    const page = { kind: 'ferry', offer } as const;
    if (events.offer(offer, page)) setOverlay(page);
  }), [events]);
  useEffect(() => on('meet', (m) => {
    if (!wild.current || !book.current) return;
    const next = events.meet(m.id);
    if (next === 'leave') wild.current?.finish('left');
    if (next === 'fight') meet.current(m);
  }), [events, book, wild]);
  useEffect(() => {
    const last = was.current?.kind; was.current = overlay;
    if (overlay || walk.where !== 'kingdom') return;
    if (last === 'story') wild.current?.storied();
    // 剛收起來的那一下，手指可能還在搖桿上
    if (last === 'wayside' || last === 'talk') wild.current?.pause(2);
  }, [overlay]);
  useLayoutEffect(() => {
    // 橋頭問一次橋名，喚回來以後永遠雙向通行。還沒贏過第一場的孩子先放行，不讓守橋人搶在教學戰前面；
    // 小龍躺著的時候沒辦法喚名，也先放行，免得過不了橋。這兩種情形都不記，下次過橋再問。
    passage.allow = (b) => {
      const save = book.current?.save;
      if (!save) return false;
      const next = events.bridge(b, save);
      if (next === 'ask') show({ kind: 'bridge', bridge: b });
      return next === 'pass';
    };
    return () => { delete passage.allow; };
  }, [book, events, show]);
  useAmbience({ walk, save, overlay, stand });
  const cover = coverOf({ shelf, notice, walk, trip, resume, show }), pages = pagesOf({ shelf, walk, trip, overlay, show });
  /** 翻開電子小說。閱讀器另外一包，按了才下載 */
  const novel = (back?: Tab) => ready(() => Promise.all([openNovel(), fontsReady()]), () => show({ kind: 'novel', ...(back && { back }) }));
  const truth = (who: Reader, back?: Tab) => ready(() => Promise.all([openTruth(), fontsReady()]), () => show({ kind: 'truth', who, ...(back && { back }) }));
  /** 封面上字比較多的頁（學科練習、製作群、給家長的說明）：等整套字型再翻 */
  const lettered = (then: () => void) => ready(fontsReady, then);
  /** 書只放在記憶體裡，重新打開就會不見。還沒開書、書架也是空的，就沒有東西會不見 */
  const risky = shelf.backend?.where === 'none' && (!!book.current || !!shelf.slots?.some(Boolean));
  const seen = useRenewed(walk.where === 'title' ? 'title' : walk.where === 'zone' && trip.free ? zone.id : '');
  /** 換上新的一版：先把站的地方和進度存好 */
  const renew = () => { trip.mark(); return changeover(risky, book.current && (() => book.current!.saveNow())); };
  const edition = { fresh: seen.fresh && !risky, later: seen.later, risky, renew };
  const { scene } = pages;
  const companion = companionState(turn, !!book.current?.stuck || !!notice.toast,
    scene.alone || scene.early || !save || !walks(save.progress, homeZone.story),
    walk.where === 'kingdom' ? !!(walk.chasing || walk.friend || walk.place || walk.beside)
      : walk.guiding || walk.near?.kind === 'foe' || !!(walk.near && walk.near.id === aims?.guide));
  return { events, turn, companion, edition, shelf, notice, walk, trip, story, battle, cover, pages, aims, novel, truth, lettered, overlay, show };
}
export type Play = ReturnType<typeof usePlay>;
