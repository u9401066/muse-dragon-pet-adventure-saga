/** 故事寫的天氣現在照誰的：正在讀哪一段就照那一段，走在路上照跟著的那件事，都沒有就照主線（docs/sky.md「天氣」） */
import { useLayoutEffect, useReducer, useRef } from 'react';
import { sun, TURN } from '../../assets/map/daylight/sun.ts';
import { pinsOf } from '../engine/weather.ts';
import type { SaveData } from '../save/types.ts';
import { quests, zones } from './content.ts';
import type { Overlay } from './flow.ts';
import type { World } from './world/index.ts';

/** 放下故事以後等幾毫秒才換。走到旁邊接著讀下一段，天氣就不會變過去又變回來 */
export const LINGER = 4000;
/** 天氣換完以後，雪、霧和大風自己還要慢慢退（world/fx），地圖再多動幾毫秒才停，免得剩幾片雪停在半空中 */
export const FADED = 3200;
/**
 * 這時候該照哪一份劇本；null 是照主線，undefined 是先不要換。
 * 重讀和補看不管天氣。戰鬥、營火、聽寫和面板都蓋在上面，回來多半接著讀，先不換
 */
export const leadOf = (overlay: Overlay | null, following: string | null): string | null | undefined =>
  (overlay?.kind === 'story' && !overlay.again ? overlay.script : overlay ? undefined : following);

export function useWeather(world: World | null, save: SaveData | null | undefined, overlay: Overlay | null, following: string | null): void {
  const now = useRef<{ book: string; lead: string | null; /** 剛打開，天氣直接換上，不從上一本慢慢變 */ fresh: boolean } | null>(null), [turned, turn] = useReducer((n: number) => n + 1, 0);
  const book = save?.sync.book ?? null, want = leadOf(overlay, following), reading = overlay?.kind === 'story';
  if (book === null) now.current = null;
  else if (now.current?.book !== book) now.current = { book, lead: want ?? following, fresh: true };
  const lead = now.current?.lead ?? null;
  useLayoutEffect(() => {
    if (!now.current || want === undefined || want === lead) return;
    const change = () => { if (now.current) { now.current.lead = want; turn(); } };
    if (reading) return change();
    const t = setTimeout(change, LINGER);
    return () => clearTimeout(t);
  }, [want, lead, reading, book]);
  const story = save?.progress.story, flags = save?.progress.flags;
  useLayoutEffect(() => {
    if (!now.current || now.current.fresh) sun.hush();
    if (!now.current || !story || !flags) return;
    now.current.fresh = false;
    sun.tell(pinsOf({ story, flags }, quests, zones, undefined, lead));
    // 讀故事時地圖停著，畫面上半還看得到：讓它動到天氣換完、退乾淨
    if (reading && sun.layers) world?.stir(TURN + FADED);
  }, [book, story, flags, lead, turned, quests.length]);
  useLayoutEffect(() => () => sun.hush(), []);
}
