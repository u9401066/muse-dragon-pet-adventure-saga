/** 圖鑑裡那一句「牠住在哪裡」，和帶路過去的按鈕。沒有住下來的不顯示 */
import { useMemo } from 'react';
import type { SaveData } from '../save/types.ts';
import { FoeFace } from './FoeFace.tsx';
import { lodges, type Lodge } from './homes.ts';
import './homes.css';

export type Seek = (home: Pick<Lodge, 'id' | 'name' | 'at'>) => void;
type Progress = SaveData['progress'];

/** 圖鑑那一種的頁面 */
export function FoeHome({ id, progress, onSeek }: { id: string; progress: Progress; onSeek?: Seek | undefined }) {
  const [home] = useMemo(() => lodges({ progress }, id), [progress, id]);
  return home ? <div className="lodge"><p>牠住在{home.where}。</p>{onSeek && <button type="button" className="go" onClick={() => onSeek(home)}>帶路</button>}</div> : null;
}

/** 野外喚回名字、故事裡還沒遇過的那幾種：圖鑑還沒有牠的頁面，先記住在哪裡就好 */
export function FoeHomes({ but, progress, onSeek }: { /** 圖鑑已經有頁面的 */ but: readonly string[]; progress: Progress; onSeek?: Seek | undefined }) {
  const homes = useMemo(() => lodges({ progress }).filter((h) => !but.includes(h.id)), [progress, but.join()]);
  return homes.length ? <><h4>住在野外的</h4>{homes.map((h) => <article key={h.id} className="lodge"><FoeFace id={h.id} />
    <p><b>{h.name}</b><br />住在{h.where}。</p>{onSeek && <button type="button" className="go" onClick={() => onSeek(h)}>帶路</button>}</article>)}</> : null;
}
