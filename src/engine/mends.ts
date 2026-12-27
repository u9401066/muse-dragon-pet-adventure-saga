/**
 * 一起蓋：鎮上有人想做一樣東西，孩子拿銅幣出一份，做好以後就一直留在街上（docs/mends.md）。
 * 不催、不會壞、也不擋任何事；沒有出錢，什麼都不會少。純函式，不碰畫面。
 */
import type { Mend, ZoneObject } from '../content/schema.ts';

export const MEND = 'mend';
/** 出過幾份了。資料改短過也不會超出去 */
export const paidOf = (m: Mend, mended: Record<string, number>): number => Math.min(mended[m.zone] ?? 0, m.steps.length);
/** 下一份要做什麼；都做好了就沒有 */
export const nextOf = (m: Mend, paid: number): Mend['steps'][number] | undefined => m.steps[paid];

/** 地圖上看得到的東西：一開始是那個人先放著的，每出一份換一個樣子，全部做好以後旁邊再多兩樣 */
export function mendObjects(m: Mend, paid: number): ZoneObject[] {
  const look = paid ? m.steps[paid - 1]! : m.before, done = paid >= m.steps.length;
  const thing = (id: string, at: readonly [number, number], l: Pick<Mend['before'], 'sprite' | 'name' | 'talk'>): ZoneObject => ({ id, kind: 'clue', at: [at[0], at[1]], name: l.name, sprite: l.sprite, talk: l.talk });
  return [thing(MEND, m.at, look), ...(done ? m.extras.map((e, i) => thing(`${MEND}-${i + 1}`, e.at, e)) : [])];
}
/** 每一階段用得到的圖 */
export const mendSprites = (m: Mend | undefined): string[] => (m ? [m.before, ...m.steps, ...m.extras].map((l) => l.sprite) : []);
