/** 冒險裡那條龍現在的樣子，認名以後疊上紋路。龍巢那一隻不用這個（docs/dragon-lineage.md 第 9 節） */
import { useContext } from 'react';
import { NestDragon } from '../../assets/dragon/NestDragon.tsx';
import { crestAt, type Crest } from '../engine/crest.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import type { DragonStage } from '../save/types.ts';
import { LOOK } from './art-list.ts';
import { ACTOR_ART, dragonActor } from './battle-art.ts';
import { DeskContext } from './desk.ts';

/** 全身圖都是 1200×1024，朝右、同一條腳底線。脖子的位置隨大小不同 */
const NECK: Partial<Record<DragonStage, string>> = { hatchling: 'translate(542 430) scale(.92)', juvenile: 'translate(648 296)', young: 'translate(836 306) scale(1.05)', adult: 'translate(806 330) scale(1.12)', ancient: 'translate(790 344) scale(1.1)' };
/** 畫師的圖到了，換掉這兩組線就好 */
const PART = ['M0 0C2 38 26 66 40 100', 'M26 -12C30 24 60 52 76 84', 'M-20 28C-18 58 -2 80 8 100'];
const FULL = ['M808 604C748 590 676 594 612 616C536 642 486 690 440 740C396 784 318 796 276 862C250 910 262 944 306 962', 'M786 640C730 628 676 634 626 654', 'M764 676C726 668 688 672 654 686', 'M548 690C520 712 502 738 494 768', 'M588 704C562 726 546 750 540 780', 'M420 796C376 826 338 836 316 872'];

export function Lines({ stage, crest }: { stage: DragonStage; crest: Crest }) {
  if (crest === 'none' || !NECK[stage]) return null;
  return <svg className="crest" viewBox="0 0 1200 1024" aria-hidden="true"><g transform={NECK[stage]}>{PART.map((d) => <path key={d} d={d} />)}</g>{crest === 'full' && FULL.map((d) => <path key={d} d={d} />)}</svg>;
}

export function DragonFigure({ stage, look, crest, className = '' }: { stage: DragonStage; look: string; crest: Crest; className?: string }) {
  return <span className={`dragon-now ${className}`}><NestDragon stage={stage} look={look} fallback={LOOK[`${look}-idle`] ?? ACTOR_ART[dragonActor(stage)]!.poses.idle} alt={STAGE_NAME[stage]} /><Lines stage={stage} crest={crest} /></span>;
}

/** 劇本裡寫了 show: "dragon" 的那一格：牠現在多大、什麼樣子，就畫什麼樣子 */
export function DragonNow() {
  const { figure } = useContext(DeskContext);
  return figure && <DragonFigure {...figure} crest={crestAt(figure.stage)} className="big" />;
}
