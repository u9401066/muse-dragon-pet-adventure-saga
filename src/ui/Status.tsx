/** 底部列左邊的旅伴：走路時隨時看得到。點一下打開「旅伴」；有事找你時直接翻到那一頁 */
import { useEffect, useRef } from 'react';
import { XPBar } from '../../assets/ui/kit.tsx';
import { absent } from '../engine/company.ts';
import { levelOf } from '../engine/growth.ts';
import { statsOf } from '../engine/stats.ts';
import type { SaveData } from '../save/types.ts';
import { Face } from './Face.tsx';
import { callOf } from '../engine/names.ts';
import { DragonXP, useWas } from './Reward.tsx';

const Bar = ({ label, value, low = false }: { label: string; value: number; low?: boolean }) =>
  <i className={low ? 'low' : ''} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${Math.max(3, Math.min(100, value))}%` }} /></i>;

/** 第一次可以學技能，希爾薇說一次 */
export const TIP_LEARN = 'tip-learn', TOLD_MS = 9000;
export interface Heed { /** 可以學技能的人 */ sylvie: boolean; dragon: boolean; hungry: boolean; /** 可以長大了 */ grow: boolean }
/** 還沒說過「幫我選一招」，現在該說 */
export const teaching = (save: SaveData, alone: boolean, heed: Heed | null | undefined, open: boolean): boolean => !alone && !!heed?.sylvie && !open && !save.progress.flags.includes(TIP_LEARN);
export function Status({ save, alone, heed, open, quiet, onOpen, onTold }: { save: SaveData; /** 序章還沒遇見希爾薇和小龍 */ alone: boolean; heed: Heed; /** 「旅伴」正開著 */ open: boolean; /** 旁邊沒有別的事，可以說話 */ quiet: boolean; onOpen: () => void; /** 「幫我選一招」說過了 */ onTold: () => void }) {
  const away = absent('sylvie', save.progress), { dragon, sylvie } = save, before = useWas(dragon.xp), knight = statsOf(save, { slash: 0, breath: 0 }).sylvie, name = callOf(dragon.name);
  const news = [heed.sylvie && '希爾薇可以學新技能', heed.dragon && `${name}可以學新技能`, heed.hungry && `${name}肚子餓了`, heed.grow && `${name}可以長大了`].filter(Boolean);
  const tip = teaching(save, alone, heed, open), told = useRef(onTold);
  told.current = onTold;
  // 看得到的時間夠長才算說過；被故事打斷，下次再說
  useEffect(() => { if (!tip || !quiet) return undefined; const t = setTimeout(() => told.current(), TOLD_MS); return () => clearTimeout(t); }, [tip, quiet]);
  // 還沒遇見她和小龍以前，這一格是你自己
  if (alone) return <button type="button" className="pals" aria-expanded={open} aria-label="看自己的狀態" onClick={onOpen}>
    <span className="pal"><Face code="" name="你" /><em>你</em></span></button>;
  return <button type="button" className="pals" aria-expanded={open} aria-label={['看旅伴的狀態', ...news].join('，')} onClick={() => { if (tip) onTold(); onOpen(); }}>
    {tip && quiet && <span className="pal-says" role="status">點這裡，幫我選一招。</span>}
    {!away && <span className="pal"><Face code="sylvie" name="希爾薇" /><em>{sylvie.level} 級</em>{heed.sylvie && <b className="heed" />}
      <XPBar size="party" value={Math.min(knight.have, knight.want)} max={knight.want} label="希爾薇的經驗" /></span>}
    <span className="pal"><Face code="dragon" name={name} /><em>{levelOf(dragon.xp)} 級</em>{heed.hungry ? <b className="heed">餓</b> : (heed.dragon || heed.grow) && <b className="heed" />}
      <DragonXP size="party" xp={dragon.xp} before={before} /><Bar label="飽食" value={dragon.needs.hunger} low={heed.hungry} /></span>
  </button>;
}
