/** 走在地圖上隨時看得到的旅伴狀態；點一下打開手札的旅伴頁 */
import { levelOf, xpAt } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import { Face } from './Face.tsx';

const Bar = ({ label, value, low = false }: { label: string; value: number; low?: boolean }) =>
  <i className={low ? 'low' : ''} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${Math.max(3, Math.min(100, value))}%` }} /></i>;

export function Status({ save, alone, onOpen }: { save: SaveData; /** 序章還沒遇見幼龍 */ alone: boolean; onOpen: () => void }) {
  const { dragon, sylvie } = save, level = levelOf(dragon.xp), from = xpAt(level), hungry = dragon.needs.hunger < 30;
  return <button type="button" className="party" onClick={onOpen} aria-label="看旅伴的狀態">
    <span className="who"><Face code="sylvie" name="希爾薇" /><span><small>希爾薇</small><b>{sylvie.level} 級</b></span></span>
    {!alone && <span className="who"><Face code="dragon" name={dragon.name || '幼龍'} /><span><small>{hungry ? '肚子餓了' : dragon.name || '幼龍'}</small><b>{level} 級</b>
      <Bar label="經驗" value={((dragon.xp - from) / Math.max(1, xpAt(level + 1) - from)) * 100} /><Bar label="飽食" value={dragon.needs.hunger} low={hungry} /></span></span>}
  </button>;
}
