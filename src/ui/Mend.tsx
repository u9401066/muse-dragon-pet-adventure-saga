/** 一起蓋：聽那個人說想做什麼，要不要出一份都可以；手札列出出過的每一份（docs/mends.md） */
import { useState } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
import type { Zone } from '../content/schema.ts';
import { nextOf, paidOf } from '../engine/mends.ts';
import { nested } from '../engine/typeset.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { sound } from './audio.ts';
import { mendAt, mends, zoneById } from './content.ts';
import { Plate } from './Plate.tsx';
import { SHEETS, settle } from './world/props.ts';

const pictureOf = (sprite: string): string => SHEETS[settle(sprite)]!.url;
/** 還剩幾份，用圈圈表示 */
const Shares = ({ paid, all }: { paid: number; all: number }) => <p className="shares" aria-label={`一共 ${all} 份，已經有 ${paid} 份`}>{Array.from({ length: all }, (_, i) => <i key={i} className={i < paid ? 'on' : ''} />)}</p>;

export function MendSheet({ zone, save, act, onClose }: { zone: Zone; save: SaveData; act: (a: GameAction) => boolean; onClose: () => void }) {
  const m = mendAt(zone.id)!, paid = paidOf(m, save.progress.mended), next = nextOf(m, paid), look = paid ? m.steps[paid - 1]! : m.before, { coins } = save.player;
  /** 剛出過一份：先看做好的樣子和對方說的話 */
  const [fresh, setFresh] = useState(false), lines = fresh ? [] : look.talk;
  const give = () => { if (next && act({ type: 'mend', zone: zone.id, share: paid })) { sound.play('chest'); setFresh(true); } };
  return <section className="sheet low plot mend">
    <h2>{gentleText(next || fresh ? m.title : look.name)}</h2>
    <div className="scroll">
      <div className="looking bed"><Plate src={pictureOf(look.sprite)} /></div>
      <Shares paid={paid} all={m.steps.length} />
      {lines.map((t) => <p key={t}>{gentleText(t)}</p>)}
      {fresh ? <p className="sample" role="status"><b>{gentleText(m.by)}</b>：{nested(`「${gentleText(look.thanks!)}」`)}</p>
        : next && <><p className="sample"><b>{gentleText(m.by)}</b>：{nested(`「${gentleText(next.ask)}」`)}</p>
          <p className="soft">{coins < next.coins ? `這一份要 ${next.coins} 枚，你有 ${coins} 枚。不急，等你哪天想出再來。` : `這一份要 ${next.coins} 枚，你有 ${coins} 枚。不出也沒關係。`}</p></>}
    </div>
    <div className="row">
      {!fresh && next && coins >= next.coins ? <><button type="button" data-back className="quiet" onClick={onClose}>先不要</button>
        <button type="button" className="go" onClick={give}>出 {next.coins} 枚</button></>
        : <button type="button" data-back data-linger={fresh || undefined} className="go" onClick={onClose}>{fresh ? '去看看' : '回去走走'}</button>}
    </div>
  </section>;
}

/** 手札「世界」：你出過錢、大家一起做的東西 */
export function MendList({ mended }: { mended: SaveData['progress']['mended'] }) {
  const had = mends.map((m) => ({ m, paid: paidOf(m, mended) })).filter((e) => e.paid > 0);
  if (!had.length) return null;
  return <details className="changes mends"><summary><b>一起做的東西</b>　{had.length} 處</summary>
    {had.map(({ m, paid }) => <article key={m.zone} className="mended"><img src={pictureOf(m.steps[paid - 1]!.sprite)} alt="" loading="lazy" />
      <div><p><b>{gentleText(m.title)}</b><small>　{zoneById(m.zone).name}</small></p><p>{gentleText(m.steps[paid - 1]!.talk[0]!)}</p><Shares paid={paid} all={m.steps.length} /></div></article>)}
  </details>;
}
