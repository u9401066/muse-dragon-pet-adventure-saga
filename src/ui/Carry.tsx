/** 搬存檔：複製成一段文字，到別的手機或網址貼上。原來那一本不會消失 */
import { useEffect, useRef, useState } from 'react';
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import { packSave, unpackSave } from '../save/carry.ts';
import type { SaveData } from '../save/types.ts';
import type { Slot } from './Title.tsx';

export function Carry({ slots, onTake, onBack }: { slots: readonly Slot[]; /** 放進空位；存不進去時回報 false */ onTake: ((slot: number, save: SaveData) => Promise<boolean>) | null; onBack: () => void }) {
  const [code, setCode] = useState<{ slot: number; text: string; copied: boolean } | null>(null), [paste, setPaste] = useState(''), [said, setSaid] = useState<{ good: boolean; text: string } | null>(null), [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null), empty = slots.findIndex((s) => s === null);
  useEffect(() => { if (code && !code.copied) { box.current?.focus(); box.current?.select(); } }, [code]);
  const copy = async (slot: number, save: SaveData) => {
    const text = await packSave(save);
    // 有些網頁不准程式直接複製，這時把整段反白，讓人自己按複製
    const copied = await (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('不能複製'))).then(() => true, () => false);
    setCode({ slot, text, copied }); setSaid(null);
  };
  const take = async () => {
    if (!onTake || empty < 0) return;
    setBusy(true); setSaid(null);
    try {
      const save = await unpackSave(paste);
      const twin = slots.some((s) => s && 'save' in s && s.save.sync.book === save.sync.book);
      const ok = await onTake(empty, twin ? { ...save, sync: { ...save.sync, book: '' } } : save);
      setSaid(ok ? { good: true, text: `搬好了，放在第 ${empty + 1} 本。按「回去」就能翻開。` } : { good: false, text: '存不進去，請稍後再試一次。' });
      if (ok) setPaste('');
    } catch (e) { setSaid({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };
  return <div className="carry">
    <h3>帶走一本</h3>
    <p>把進度變成一段文字，貼到別的手機或網址，就能接著玩。原來這一本還會留著。</p>
    {slots.map((s, i) => s && 'save' in s && <button key={i} type="button" className="quiet" onClick={() => void copy(i, s.save)}>複製第 {i + 1} 本　{STAGE_NAME[s.save.dragon.stage]} {levelOf(s.save.dragon.xp)} 級</button>)}
    {!slots.some((s) => s && 'save' in s) && <p className="soft">這裡還沒有書可以帶走。</p>}
    {code && <><p role="status"><b>{code.copied ? `第 ${code.slot + 1} 本複製好了。` : '請長按下面這段文字，選「全選」，再按「複製」。'}</b></p>
      <textarea ref={box} readOnly rows={3} value={code.text} aria-label="存檔文字" onFocus={(e) => e.currentTarget.select()} /></>}
    {onTake && <><h3>搬來一本</h3>
      {empty < 0 ? <p>三本都滿了，先刪掉一本才放得下。</p> : <>
        <textarea rows={3} value={paste} aria-label="貼上存檔文字" placeholder="把複製的文字貼在這裡" onChange={(e) => { setPaste(e.target.value); setSaid(null); }} />
        <button type="button" className="go" disabled={busy || !paste.trim()} onClick={() => void take()}>{busy ? '正在搬…' : '搬進來'}</button></>}
      {said && <p role="status" className={said.good ? '' : 'note'}>{said.text}</p>}</>}
    <button type="button" className="quiet" onClick={onBack}>回去</button>
  </div>;
}
