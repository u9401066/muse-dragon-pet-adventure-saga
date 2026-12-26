/** 戰鬥裡的動手題（docs/battle-depth.md）：五年級以上一場最多一題，只挑手機放得下的短題。純函式 */
import type { Subject } from '../save/types.ts';
import type { Difficulty } from './battle.ts';
import { SEEDS } from './gen.ts';
import type { Hand } from './hands-core.ts';
import { hand, handSkills } from './makers.ts';

/** 動手題猜不到也比較花時間：沙漏加倍，答對的力量是平常的一倍半 */
export const HAND = { fromGrade: 5, time: 2, power: 1.5 } as const;
/** 可能出現的回合（從 0 算）。第一題先熟悉對手，不出動手題 */
const TURNS = [1, 2, 4];

/** 戰鬥畫面只有下半截，太長的留給學科練習 */
export function brief(h: Hand): boolean {
  switch (h.kind) {
    case 'number': return h.prompt.length <= 70;
    case 'line': return h.prompt.length <= 40;
    case 'typo': return h.text.length <= 20;
    case 'tiles': return h.tiles.length <= 8 && h.tiles.join('').length <= 40;
    case 'order': return h.items.length <= 4 && h.items.every((x) => x.length <= 16);
    case 'match': return false;
  }
}

/** 這一場第幾回合出動手題；不出就是 -1。避開「消失的知識」那一題 */
export function handTurn(grade: number, taken: number, rnd: () => number): number {
  if (grade < HAND.fromGrade) return -1;
  const open = TURNS.filter((t) => t !== taken);
  return open[Math.floor(rnd() * open.length)]!;
}

/** 照目前的難度出一題短的；這一科湊不出來就回傳 undefined，改出平常的題目 */
export function handFor(subject: Subject, grade: number, want: Difficulty, rnd: () => number): Hand | undefined {
  const skills = handSkills(subject, grade);
  for (let i = 0; i < 40 && skills.length > 0; i++) {
    const s = skills[Math.floor(rnd() * skills.length)]!;
    // 有些科目最難的那幾種都太長，試過一半還沒有，就改出中等的
    const top = i < 20 ? 3 : 2, level = ([1, 2, 3] as const).filter((d) => d <= top && s.make[d].length > 0).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
    const h = level && hand(subject, grade, s.id, level, Math.floor(rnd() * SEEDS));
    if (h && brief(h)) return h;
  }
  return undefined;
}
