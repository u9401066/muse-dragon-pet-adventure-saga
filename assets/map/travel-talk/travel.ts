import { passages, stops, type Passage, type Place, type Visit } from './passages.ts';

export type Pace = 'quiet' | 'normal' | 'chatty';
export const cooldown = { quiet: 180_000, normal: 90_000, chatty: 45_000 };
export interface Walk {
  place: Place;
  completed: (id: string) => boolean;
  hasFlag?: (id: string) => boolean;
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
  }).map(p => withMemories(p, w.hasFlag));
}

/** now 為累計自由行走毫秒。只在兩句都播完時把 id 加進 heard。 */
export function pick(w: Walk, heard: ReadonlySet<string>, now: number, last: number | undefined, pace: Pace) {
  if (last !== undefined && now - last < cooldown[pace]) return;
  return available(w).find(p => !heard.has(p.id));
}

/** 只回應確定的主線記憶。舊檔沒有旗標就保留不指定分支的台詞。 */
function withMemories(p: Passage, flag: Walk['hasFlag']): Passage {
  if (!flag) return p;
  if (p.id === 'silent-granary/numbers/2') {
    if (flag('coal-stopped')) return { ...p, lines: [
      { speaker:'小龍', text:'木板背面，貝琪那句「先問為什麼」還在。' },
      { speaker:'希爾薇', text:'底下多了幾個小字。「那天是誰先問的？」' }],
      note:'你還記得那晚大家為什麼想搬炭爐嗎？還有什麼辦法能讓珊妮暖一點？' };
    if (flag('coal-hurt')) return { ...p, lines: [
      { speaker:'路旁', text:'有人要擦掉木板背面的票數。布才拿起來，旁邊就有人按住了。' },
      { speaker:'小龍', text:'他說，留著吧。下回才記得先問。' }],
      note:'炭爐不可搬進室內，開窗也不安全。艾文先前投了贊成票。後來要開口，為什麼那麼難？' };
  }
  if (p.id !== 'millstone/rope/2') return p;
  const version = flag('song-reed') ? '有個孩子站在橋頭當蘆花，唱到點頭，整個人都彎下去了。'
    : flag('song-bell') ? '唱到銅鐘，小孩拿湯匙敲了一下空桶。橋底下也響了一聲。'
    : flag('song-both') ? '橋頭唱蘆花，橋尾回一聲銅鐘。兩頭的人同時拉緊了繩子。' : '';
  return version ? { ...p, lines: [{ speaker: '路旁', text: version },
    { speaker: '小龍', text: '那天你教小布的時候，還沒這一招。' }], note: '同一句歌傳到別人手上，多了些你沒教過的動作。換成你，會怎麼教？' } : p;
}
