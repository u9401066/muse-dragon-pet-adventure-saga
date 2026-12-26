import { passages, stops, type Passage, type Place, type Visit } from './passages.ts';

export type Pace = 'quiet' | 'normal' | 'chatty';
export const cooldown = { quiet: 180_000, normal: 90_000, chatty: 45_000 };
export interface Walk {
  place: Place;
  completed: (id: string) => boolean;
  free: boolean;
  dragon: boolean;
  sylvie: boolean;
}
export function stage(w: Walk): Visit | undefined {
  if (!w.free || !w.dragon) return;
  const gates = stops[w.place].gates;
  if (!w.completed(gates[0])) return;
  if (!w.completed(gates[1])) return 0;
  return w.completed(gates[2]) ? 2 : 1;
}

/** 排在較後的章節也要檢查個別線索。跳卷舊檔不假定讀過先前的故事。 */
export function available(w: Walk): Passage[] {
  const visit = stage(w);
  if (visit === undefined) return [];
  return passages.filter(p => {
    if (p.place !== w.place || p.visit !== visit) return false;
    if (!w.sylvie && p.lines.some(l => l.speaker === '希爾薇')) return false;
    if (visit > 0) {
      if (p.id.startsWith('millstone/cat/') && !w.completed('m3-growing-granary')) return false;
      if (p.id.startsWith('millstone/rope/') && !w.completed('q3-three-lines')) return false;
      if (p.id.startsWith('three-lamps-harbor/bell/') &&
        !(w.completed('q3-three-lines') && w.completed('ch-g3-harbor-bowl'))) return false;
      if (p.id.startsWith('three-lamps-harbor/bowl/') && !w.completed('ch-g3-harbor-bowl')) return false;
    }
    return true;
  });
}

/** now 為累計自由行走毫秒。只在兩句都播完時把 id 加進 heard。 */
export function pick(w: Walk, heard: ReadonlySet<string>, now: number, last: number | undefined, pace: Pace) {
  if (last !== undefined && now - last < cooldown[pace]) return;
  return available(w).find(p => !heard.has(p.id));
}
