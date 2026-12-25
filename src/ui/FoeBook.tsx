/** 失名者圖鑑：叫回真名的看得到全部，只輸過的留下交手線索，沒遇過的只說還有幾種 */
import { useState } from 'react';
import { BREATH, breathOf } from '../engine/breath.ts';
import { clueOf } from '../engine/duel.ts';
import type { SaveData } from '../save/types.ts';
import { FOES } from './battle-art.ts';
import { foes } from './content.ts';
import { Plate } from './Plate.tsx';

export const metFoes = ({ restored, losses }: Pick<SaveData['progress'], 'restored' | 'losses'>) =>
  foes.flatMap((foe) => { const named = restored.includes(foe.id); return named || losses[foe.id] ? [{ foe, named }] : []; });

export function FoeBook({ progress }: { progress: SaveData['progress'] }) {
  const [open, setOpen] = useState(''), met = metFoes(progress), named = met.filter((m) => m.named).length, rest = foes.length - met.length;
  return <>
    <p className="soft">{met.length === 0 ? '遇過的失名者會記在這裡。叫回牠的真名，就看得到牠原來的樣子。' : `叫回真名的有 ${named} 種。${rest > 0 ? `王國裡還有 ${rest} 種沒有遇過。` : '王國裡的失名者，你全都遇過了。'}`}</p>
    {met.map(({ foe, named }) => { const air = BREATH[breathOf(foe.kind)], on = open === foe.id, clue = clueOf(foe.id); return <article key={foe.id}>
      <button type="button" className="found" aria-expanded={on} onClick={() => setOpen(on ? '' : foe.id)}><span><b>{named ? foe.friend ?? foe.name : foe.name}</b><small>{named ? '　已經叫回真名' : '　還叫不出真名'}</small></span><span>{on ? '收起' : '翻開'}</span></button>
      {on && <>
        {FOES[foe.id] && <div className="looking short"><Plate src={FOES[foe.id]![named ? 'restored' : 'blank']} /></div>}
        <p>{foe.intro}</p>
        {named && <><p>{foe.restored}</p>{foe.inscription && <blockquote>{foe.inscription}</blockquote>}</>}
        <p className="soft">牠是{air.wakes}，缺少的是<b style={{ color: air.color }}>{air.name}</b>。</p>
        {clue && <p className="soft">交手時記下的：{clue}</p>}
      </>}</article>; })}
  </>;
}
