/** 第一場戰鬥時，希爾薇和小龍在旁邊說的話。不接手指、不用按掉，過幾秒自己收起來。由 Fights.tsx 與路上的影子接上，不必改戰鬥畫面 */
import { useEffect, useRef, useState } from 'react';
import type { Foe, Question } from '../content/schema.ts';
import { callOf } from '../engine/names.ts';
import type { SaveData } from '../save/types.ts';
import { Face } from './Face.tsx';
import { flagOfTip, TIP_MS, TIP_WAIT, tipNow, type Tip } from './first-tips.ts';

/** run 是第幾次開打；重來就從頭數 */
export function useFirstTips(save: SaveData, foe: Pick<Foe, 'period'>, run: number, onSaid: (flag: string) => unknown) {
  const [count, setCount] = useState({ run, answers: 0, right: 0 }), [now, setNow] = useState<{ tip: Tip; run: number } | null>(null);
  const mine = count.run === run ? count : { run, answers: 0, right: 0 }, next = tipNow(save, foe.period, mine);
  const said = useRef(onSaid); said.current = onSaid;
  const busy = now?.run === run, id = busy ? undefined : next?.id;
  useEffect(() => {
    if (!id) return undefined;
    const t = setTimeout(() => { setNow({ tip: next!, run }); said.current(flagOfTip(id)); }, TIP_WAIT);
    return () => clearTimeout(t);
  }, [id, run]);
  useEffect(() => {
    if (!now) return undefined;
    const t = setTimeout(() => setNow(null), TIP_MS);
    return () => clearTimeout(t);
  }, [now]);
  return {
    /** 每答一題叫一次 */
    answered: (q: Question, choice: number) => setCount((c) => { const was = c.run === run ? c : { answers: 0, right: 0 }; return { run, answers: was.answers + 1, right: was.right + Number(choice === q.answer) }; }),
    view: busy && now ? <div className="first-tip"><p key={now.tip.id} role="status"><Face code={now.tip.who} name={now.tip.who === 'sylvie' ? '希爾薇' : callOf(save.dragon.name)} /><span>{now.tip.text}</span></p></div> : null,
  };
}
