/** 題目文字。「聽一句，選意思」有聲音時先用聽的，隨時可以改看文字；裝置念不出這一句時，直接就是看文字的題目 */
import { useEffect, useMemo, useState } from 'react';
import type { Question } from '../content/schema.ts';
import { toHear } from './content.ts';
import { voice } from './voice.ts';

export function Ask({ q, on, done, className }: { q: Question; /** 設定裡開著配音 */ on: boolean; /** 已經作答 */ done: boolean; className: string }) {
  const line = useMemo(() => { const l = toHear(q.id); return on && l && voice.reads(l) ? l : undefined; }, [q.id, on]);
  const [read, setRead] = useState('');
  useEffect(() => (line ? () => voice.stop() : undefined), [line]);
  if (!line) return <p className={className}>{q.prompt}</p>;
  const shown = done || read === q.id;
  return (
    <>
      <p className={className}>{shown ? q.prompt : '按「聽一聽」，這句海語是什麼意思？'}</p>
      <div className="row hear"><button type="button" className="quiet small" onClick={() => voice.say(line)}>聽一聽</button><button type="button" className="quiet small" onClick={() => voice.say(line, true)}>慢慢聽</button>{!shown && <button type="button" className="quiet small" onClick={() => setRead(q.id)}>看文字</button>}</div>
    </>
  );
}
