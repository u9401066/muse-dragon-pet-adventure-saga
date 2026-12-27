/** 選擇題：打亂選項、作答後標示對錯。戰鬥、閱讀與測繪共用 */
import { useEffect, useMemo } from 'react';
import { shuffleChoices } from '../engine/duel.ts';
import { sound } from './audio.ts';

export function useShuffled(id: string, choices: readonly string[], answer: number) {
  // 同一題重新繪製時不可再次打亂
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => shuffleChoices(choices, answer, Math.random), [id]);
}

/** 「規則消失以後會算成多少」的題：答案不是正確的數字，不標綠底的「正確」，回來以後的那個數字也一起指出來 */
const AWAY = '答案：還沒回來時是這個', BACK = '回來以後才是這個';

export function Choices({ choices, answer, real, picked, done, struck = [], once = false, onPick }: { choices: string[]; answer: number; /** 規則回來以後的正確答案（Question.real） */ real?: string | undefined; picked: readonly number[]; done: boolean; /** 用提示劃掉的選項 */ struck?: readonly number[]; /** 只能作答一次 */ once?: boolean; onPick: (i: number) => void }) {
  useEffect(() => { sound.hush(true); return () => sound.hush(false); }, []);
  const short = choices.every((c) => c.length <= 8);
  return (
    <div className={short ? 'choices two' : 'choices'}>
      {choices.map((c, i) => {
        const state = done && i === answer ? 'right' : picked.includes(i) && i !== answer ? 'wrong' : '', away = real !== undefined && state === 'right', back = done && c === real;
        const says = away ? AWAY : state === 'right' ? '正確' : [state && (once || done ? '你的答案' : '再想想'), back && BACK].filter(Boolean).join('。');
        return (
          <button key={c} type="button" className={`choice ${state}${away ? ' away' : ''}${back ? ' back' : ''} ${struck.includes(i) ? 'struck' : ''}`} disabled={done || state === 'wrong' || struck.includes(i)} onClick={() => { sound.play(i === answer ? 'right' : 'wrong'); onPick(i); }}>
            {c}{says && <b>{says}</b>}
          </button>
        );
      })}
    </div>
  );
}
