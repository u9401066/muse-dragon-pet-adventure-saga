import { NameSeal } from '../../assets/ui/legacy/Legacy.tsx';
/** 失名者圖鑑：叫回真名的看得到全部，只輸過的留下交手線索，沒遇過的只說還有幾種 */
import { useState } from 'react';
import { BREATH, breathOf } from '../engine/breath.ts';
import { clueOf } from '../engine/duel.ts';
import type { SaveData } from '../save/types.ts';
import { gentle } from '../../assets/gentle/mode.ts';
import { gentleName, gentleText } from '../../assets/gentle/display.ts';
import { FOES, gentleUrl } from './battle-art.ts';
import { foes } from './content.ts';
import { fetched } from './fetched.tsx';
import type { Seek } from './FoeHome.tsx';
import { Plate } from './Plate.tsx';

const Origin = fetched(() => import('./FoeOrigin.tsx').then((m) => m.FoeOrigin), '正在找小註…');
const Home = fetched(() => import('./FoeHome.tsx').then((m) => m.FoeHome), '正在找牠住在哪裡…'), Homes = fetched(() => import('./FoeHome.tsx').then((m) => m.FoeHomes), '正在找牠們住在哪裡…');
export const metFoes = ({ restored, losses }: Pick<SaveData['progress'], 'restored' | 'losses'>) =>
  foes.flatMap((foe) => { const named = restored.includes(foe.id); return named || losses[foe.id] ? [{ foe, named }] : []; });

export function FoeBook({ progress, onSeek }: { progress: SaveData['progress']; /** 帶路去找住下來的那一隻 */ onSeek?: Seek }) {
  const [open, setOpen] = useState(''), met = metFoes(progress), named = met.filter((m) => m.named).length, /** 在野外住下來的也遇過了，只是故事裡還沒有 */ rest = foes.filter((f) => !progress.settled[f.id] && !met.some((m) => m.foe.id === f.id)).length;
  const calm = gentle(), text = (s: string) => calm ? gentleText(s) : s;
  const empty = calm ? '遇過的失名者會記在這裡。叫回牠的真名，就能讀到後來的故事。' : '遇過的失名者會記在這裡。叫回牠的真名，就看得到牠原來的樣子。';
  return <>
    <p className="soft">{met.length === 0 ? empty : `叫回真名的有 ${named} 種。${rest > 0 ? `王國裡還有 ${rest} 種沒有遇過。` : '王國裡的失名者，你全都遇過了。'}`}</p>
    {met.map(({ foe, named }) => {
      const air = BREATH[breathOf(foe.kind)], on = open === foe.id, clue = clueOf(foe.id);
      const name = named ? foe.friend ?? foe.name : foe.name;
      return <article key={foe.id}>
      <button type="button" className="found" aria-expanded={on} onClick={() => setOpen(on ? '' : foe.id)}><span><b>{calm ? gentleName(foe.id, name) : name}</b><small>{named ? '　已經叫回真名' : '　還叫不出真名'}</small></span><span>{on ? '收起' : '翻開'}</span></button>
      {on && <>
        {(calm || FOES[foe.id]) && <div className="looking short"><Plate key={String(calm)} src={calm ? gentleUrl(foe.id) : FOES[foe.id]![named ? 'restored' : 'blank']} /></div>}
        <p>{text(foe.intro)}</p>
        {progress.settled[foe.id] && <Home id={foe.id} progress={progress} onSeek={onSeek} />}
        {named && <><div style={{display: 'flex', gap: 12, alignItems: 'center'}}><span style={{flexShrink: 0}}><NameSeal size={52} /></span><p>{text(foe.restored)}</p></div>{foe.inscription && <blockquote>{text(foe.inscription)}</blockquote>}<Origin id={foe.id} /></>}
        <p className="soft">牠是{air.wakes}，缺少的是<b style={{ color: air.color }}>{air.name}</b>。</p>
        {clue && <p className="soft">交手時記下的：{text(clue)}</p>}
      </>}</article>; })}
    {Object.keys(progress.settled).some((id) => !met.some((m) => m.foe.id === id)) && <Homes but={met.map((m) => m.foe.id)} progress={progress} onSeek={onSeek} />}
  </>;
}
