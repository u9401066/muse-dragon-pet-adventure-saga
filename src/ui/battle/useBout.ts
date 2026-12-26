/** 一場戰鬥怎麼接起來：抽題、回合狀態、沙漏、作答、出招、用品、版面。先接的不必知道後接的；畫面在 BattlePanel.tsx */
import { useWas } from '../Reward.tsx';
import type { BattleProps } from './props.ts';
import { useClock } from './useClock.ts';
import { useFit } from './useFit.ts';
import { useMoves } from './useMoves.ts';
import { useQuestions } from './useQuestions.ts';
import { useRound } from './useRound.ts';
import { useTools } from './useTools.ts';
import { useTurn } from './useTurn.ts';

export function useBout(props: BattleProps) {
  const questions = useQuestions(props), round = useRound(props, questions), fit = useFit(round), tools = useTools(props, round);
  const clock = useClock(props, round), turn = useTurn(props, questions, round, clock), moves = useMoves(props, round, turn);
  /** 量條從剛才的位置流到現在的位置。喊真名時題目區會收起來，所以記在這裡 */
  const was = { hp: useWas(round.bars.hp), foeHp: useWas(round.bars.foeHp), stars: useWas(round.duel.stars) };
  return { props, questions, round, clock, turn, moves, tools, fit, was };
}
export type Bout = ReturnType<typeof useBout>;
