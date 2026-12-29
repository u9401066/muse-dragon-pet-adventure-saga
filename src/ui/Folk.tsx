/** 順手幫忙與雙語牌子（docs/folk.md）。自己按了才開始，想走就走；做錯可以再試，兩次以後對方會一起做完 */
import { useContext, useMemo, useState } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
import type { FolkFile, Zone } from '../content/schema.ts';
import { choreAt, roundOf, taskOf, TIP } from '../engine/folk.ts';
import { judge, type Hand } from '../engine/hands-core.ts';
import { nested } from '../engine/typeset.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { sound } from './audio.ts';
import { folkAt } from './content.ts';
import { Hands } from './Hands.tsx';
import { Leave } from './Leave.tsx';
import { Speech, voice } from './voice.ts';

export function ChoreSheet({ zone, on, save, act, onClose }: { zone: Zone; on: string; save: SaveData; act: (a: GameAction) => boolean; onClose: () => void }) {
  // 做完以後存檔就變了，這一張要留著原來的內容
  const [{ chore, round }] = useState(() => { const c = choreAt(folkAt(zone.id), on, save.progress)!; return { chore: c, round: roundOf(c, save.progress) }; });
  const h = useMemo((): Hand => ({ ...taskOf(round.deed, `${chore.id}/${round.prompt}`), id: chore.id, unitId: '', difficulty: 1, prompt: round.prompt, explanation: '' }), []);
  const [begun, setBegun] = useState(false), [text, setText] = useState<string | null>(null), [misses, setMisses] = useState(0), [done, setDone] = useState<'mine' | 'ours' | null>(null);
  const finish = (how: 'mine' | 'ours') => { act({ type: 'chore', zone: zone.id, id: chore.id }); sound.play('right'); setDone(how); };
  const give = () => { if (judge(h, text!)) return finish('mine'); sound.play('wrong'); setMisses(misses + 1); };
  return <>{begun && !done && <Leave onLeave={onClose} />}<section className="sheet low chore">
    <h2>{chore.name}</h2>
    <div className="scroll">
      {!begun ? <p className="sample"><b>{gentleText(chore.by)}</b>：{nested(`「${gentleText(chore.ask)}」`)}</p> : <>
        <p className="ask-text">{gentleText(h.prompt)}</p>
        {done !== 'ours' && <Hands h={h} voiced={false} done={!!done} onChange={setText} />}
        {!done && misses > 0 && <p className="soft" role="status">{gentleText(round.hint)}</p>}
        {done && <div className="why" role="status">{done === 'ours' && <p className="made">{h.shown.split('\n').map((l) => <span key={l}>{l}</span>)}</p>}
          <p><b>{gentleText(chore.by)}</b>：{nested(`「${gentleText(round.thanks)}」`)}</p><p className="soft">得到 {TIP} 枚銅幣。</p></div>}
      </>}
    </div>
    <div className="row">
      {!begun && <button type="button" data-back className="quiet" onClick={onClose}>先不要</button>}
      {!begun ? <button type="button" className="go" onClick={() => setBegun(true)}>好，我來</button>
        : done ? <button type="button" data-back className="go" onClick={onClose}>不客氣</button>
        : <>{misses > 1 && <button type="button" className="quiet" onClick={() => finish('ours')}>一起做</button>}
          <button type="button" className="go" disabled={text === null} onClick={give}>做好了</button></>}
    </div>
  </section></>;
}

/** 牌子上的海語，按了會念 */
export function Sign({ sign }: { sign: FolkFile['signs'][number] }) {
  const { on } = useContext(Speech);
  return <button type="button" className="seaword sign" aria-label={`牌子上的海語：${sign.en}，${sign.zh}`} onClick={() => { const s = { key: '', en: sign.en, speaker: '' }; if (on && voice.reads(s)) voice.say(s); }}>
    <span><b lang="en">{sign.en}</b>　{sign.zh}</span></button>;
}
