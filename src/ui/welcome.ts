/** 隔了一段時間回來：小龍迎接的一句話，和「路過可以看看」的好消息（docs/small-map.md「上次說到」）。只說好事，不提隔了多久、不提錯過什麼 */
import { beenAway, lastRead } from '../engine/chart.ts';
import { absent } from '../engine/company.ts';
import { awakened } from '../engine/breath.ts';
import { doorOf } from '../engine/hearts.ts';
import { callOf } from '../engine/names.ts';
import { answeredOf, growthOf, RIPE } from '../engine/plots.ts';
import { departure, unmet } from '../engine/quest.ts';
import { taipeiDate } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { cropIn, hasScript, heartOf, homeZone, plots, quests, zoneById, zones } from './content.ts';

/** 前情提要要說的那一篇；這一版沒有的劇本不算 */
export const lastTale = (p: SaveData['progress']): string | undefined => lastRead(quests, p, hasScript);
/** 讀過任何一頁，隔六小時以上再打開，就先接上故事 */
export const recapDue = (save: SaveData, now: Date): boolean => beenAway(save.sync.updatedAt, now) && lastTale(save.progress) !== undefined;

export const HELLOS: readonly ((name: string) => string)[] = [
  (n) => `${n}從那頭跑過來，鼻子先碰到你的手，尾巴才跟上。`,
  (n) => `${n}跑得太快，在你腳邊滑了一小段，站好以後假裝沒事。`,
  (n) => `${n}叼著一片葉子跑過來，放在你的鞋子上。`,
  (n) => `${n}跑過來繞著你轉了兩圈，在你旁邊坐下。`,
  (n) => `${n}一聽見腳步聲就抬起頭，拍著翅膀朝你跑過來。`,
  (n) => `${n}跑到你面前，抖抖翅膀，抖出一小把草籽。`,
  (n) => `${n}跑過來，把頭擱在你的手心上，暖暖的。`,
  (n) => `${n}跑過來聞聞你的袖子，又聞聞你的口袋，打了一個小噴嚏。`,
];
/** 隔天以上回來，已經認識小龍、牠也在身邊的時候才有；一天換一句 */
export function helloFrom(save: SaveData, now: Date): string | undefined {
  const { progress, dragon, sync } = save, today = taipeiDate(now);
  if (!beenAway(sync.updatedAt, now) || taipeiDate(new Date(sync.updatedAt)) >= today || unmet(homeZone, progress, zones) || absent('dragon', progress)) return undefined;
  return HELLOS[Math.floor(Date.parse(today) / 86_400_000) % HELLOS.length]!(callOf(dragon));
}

/** 最多兩行，沒有就是空的。先說種的東西，再說石門；人在的地方排前面 */
export function passingBy(save: SaveData, here: string | null, now: Date): string[] {
  const { progress } = save, answered = answeredOf(progress);
  const ripe = plots.flatMap(({ zone }) => { const mine = progress.plots[zone], crop = cropIn(mine); return mine && crop && growthOf(crop, mine.from, answered) === RIPE ? [{ zone, crop }] : []; })
    .sort((a, b) => Number(b.zone === here) - Number(a.zone === here)).map(({ zone, crop }) => `${zoneById(zone).name}：你種的${crop.name}可以收了。`);
  // 還在走序章，龍巢去不了，先不提石門
  const early = unmet(homeZone, progress, zones) || (here === homeZone.id && departure(homeZone, progress, zones).locked);
  const awake = early || absent('dragon', progress) ? [] : awakened(save).filter((b) => doorOf(save, b, taipeiDate(now)) === 'open');
  const doors = awake.length ? [`長明塔底：${awake.slice(0, 2).map((b) => heartOf(b).door).join('和')}今天醒著。`] : [];
  return [...ripe.slice(0, doors.length ? 1 : 2), ...doors];
}
/** 「接下來：」後面接的話，本來就用「接下來」開頭的，不說兩次 */
export const afterNext = (next: string): string => next.replace(/^接下來/, '');
