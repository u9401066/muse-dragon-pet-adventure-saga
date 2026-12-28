import { fieldIds } from '../content/field-talks.ts';
/** 路上聽見的話：現在能說哪一段、隔多久說一次。純函式，不碰畫面（docs/small-map.md「路上的話」） */
import type { Overheard, Talk } from '../content/overheard.ts';
import type { SaveData, TalkMode } from '../save/types.ts';
import { absent } from './company.ts';
import { TILE } from './map.ts';
import { has } from './quest.ts';

type Progress = Pick<SaveData['progress'], 'flags' | 'story' | 'talks'>;

/** 節奏的數字都在這裡，單位毫秒。先照試讀的起點訂，待實機試玩再調整 */
export const TALK = {
  /** 說完一段以後，要自由走動多久才會有下一段 */
  gap: { quiet: 180_000, normal: 90_000, chatty: 45_000 } satisfies Record<Exclude<TalkMode, 'off'>, number>,
  /** 剛走進一個地方、剛關掉面板或說到一半被打斷，先安靜一會兒 */
  settle: 6_000,
  /** 一句停在畫面上的時間：底數加上每個字 */
  line: 2_300, perChar: 180, minimum: 4_000, picture: 2_500,
} as const;

/** 短句也能讀完。有圖時只在第一句多留一次看圖的時間。 */
export const lineTime = (text: string, picture = false): number =>
  Math.max(TALK.minimum, TALK.line + text.length * TALK.perChar) + (picture ? TALK.picture : 0);

/** 選定版本以後的一段話；version 是空字串時就是沒有分支的那一種 */
export interface Said { id: string; version: string; zone: string; spot: string; lines: Talk['lines']; note?: string | undefined }

const said = (zone: string, t: Talk, key: string): Said => {
  const v = t.versions?.find((e) => e.key === key);
  return { id: t.id, version: v?.key ?? '', zone, spot: t.spot, lines: v?.lines ?? t.lines, note: v ? v.note : t.note };
};

/** 第幾次來。中間的關卡沒走過就停在前一次，不假定讀過 */
export function visitOf(gates: readonly string[], p: Progress): number {
  const n = gates.findIndex((g) => !p.story[g]?.ending);
  return (n < 0 ? gates.length : n) - 1;
}

/** 這個地方、這個時候說得出口的話，不管站在哪裡、聽過沒有 */
export function tellable(file: Overheard, zone: string, p: Progress): (Said & { area: Talk['area'] })[] {
  const place = file.overheard.find((e) => e.zone === zone);
  if (!place || absent('dragon', p) || (has(p, file.hush.from) && !has(p, file.hush.until))) return [];
  const visit = visitOf(place.gates, p), alone = absent('sylvie', p);
  return place.talks.filter((t) => t.visit === visit && (t.needs ?? []).every((f) => has(p, f)) && !(t.until ?? []).some((f) => has(p, f)))
    .map((t) => ({ ...said(zone, t, t.versions?.find((v) => has(p, v.if))?.key ?? ''), area: t.area }))
    // 希爾薇不在身邊時，她說的、說到她的都不出現
    .filter((t) => !alone || !t.lines.some((l) => l.who === 'sylvie' || l.text.includes('希爾薇')));
}

/** 站在這裡（像素）會聽見的下一段；聽過的不重複 */
export function nextTalk(file: Overheard, zone: string, p: Progress, at: readonly [number, number]): Said | null {
  const c = at[0] / TILE, r = at[1] / TILE;
  const t = tellable(file, zone, p).find((e) => !(e.id in p.talks) && c >= e.area[0] && c < e.area[0] + e.area[2] && r >= e.area[1] && r < e.area[1] + e.area[3]);
  if (!t) return null;
  const { area: _, ...rest } = t;
  return rest;
}

/** 有沒有這一段、這一種說法；存檔只收認得的 */
export const knownTalk = (file: Overheard, id: string, version: string): boolean =>
  (version === '' && fieldIds.has(id)) || file.overheard.some((e) => e.talks.some((t) => t.id === id && (version === '' || !!t.versions?.some((v) => v.key === version))));

/** 手札：聽過的話，照當時的說法。後來選了別的路，也不改寫 */
export const heardTalks = (file: Overheard, p: Progress): Said[] =>
  file.overheard.flatMap((e) => e.talks.flatMap((t) => (t.id in p.talks ? [said(e.zone, t, p.talks[t.id]!)] : [])));

/**
 * 還要安靜多久（毫秒）。open 是可以說話的時候：在城鎮裡自由走動，沒有面板、提示、對手或帶路。
 * 不能說話時不倒數；重新能說話以後，至少先安靜 settle 這麼久。換成比較健談的檔位，馬上照新的間隔算。
 */
export const quietLeft = (left: number, dt: number, open: boolean, mode: Exclude<TalkMode, 'off'>): number =>
  open ? Math.max(0, Math.min(left, TALK.gap[mode]) - dt) : Math.max(left, TALK.settle);
