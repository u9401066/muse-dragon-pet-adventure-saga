/** 選擇題：打亂選項、作答後標示對錯。戰鬥、閱讀與測繪共用 */
import { useEffect, useMemo } from 'react';
import { shuffleChoices } from '../engine/duel.ts';
import { sound } from './audio.ts';

export function useShuffled(id: string, choices: readonly string[], answer: number) {
  // 同一題重新繪製時不可再次打亂
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => shuffleChoices(choices, answer, Math.random), [id]);
}

export function Choices({ choices, answer, picked, done, struck = [], once = false, onPick }: { choices: string[]; answer: number; picked: readonly number[]; done: boolean; /** 用提示劃掉的選項 */ struck?: readonly number[]; /** 只能作答一次 */ once?: boolean; onPick: (i: number) => void }) {
  useEffect(() => { sound.hush(true); return () => sound.hush(false); }, []);
  const short = choices.every((c) => c.length <= 8);
  return (
    <div className={short ? 'choices two' : 'choices'}>
      {choices.map((c, i) => {
        const state = done && i === answer ? 'right' : picked.includes(i) && i !== answer ? 'wrong' : '';
        return (
          <button key={c} type="button" className={`choice ${state} ${struck.includes(i) ? 'struck' : ''}`} disabled={done || state === 'wrong' || struck.includes(i)} onClick={() => { sound.play(i === answer ? 'right' : 'wrong'); onPick(i); }}>
            {c}{state && <b>{state === 'right' ? '正確' : once ? '你的答案' : '再想想'}</b>}
          </button>
        );
      })}
    </div>
  );
}
