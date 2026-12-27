/** 搬存檔與備份：複製成一段文字或存成檔案，到別的手機或網址打開；也能拿回前幾天的進度。原來那一本不會消失（docs/save-vault.md） */
import { useEffect, useRef, useState } from 'react';
import { STAGE_NAME } from '../engine/growth.ts';
import type { Kept } from '../save/keep.ts';
import { zones } from './content.ts';
import { farOf, JUST } from './met.ts';
import { filed } from './storage.ts';
import { saveBook, saveFile } from './Take.tsx';
import { asides, dropAsides, forget, kept, type Aside } from './vault.ts';
import { packSave, unpackSave } from '../save/carry.ts';
import type { SaveData } from '../save/types.ts';
import type { Slot } from './Title.tsx';

const when = (iso: string) => new Date(iso).toLocaleString('zh-TW', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const filedOn = (book: string) => { const day = filed.day(book); return day ? `上次存成檔案：${day}` : '在這臺裝置還沒有存成檔案'; };

export function Carry({ slots, onTake, onBack }: { slots: readonly Slot[]; /** 放進空位；存不進去時回報 false */ onTake: ((slot: number, save: SaveData) => Promise<boolean>) | null; onBack: () => void }) {
  const [code, setCode] = useState<{ slot: number; text: string; copied: boolean } | null>(null), [paste, setPaste] = useState(''), [said, setSaid] = useState<{ good: boolean; text: string } | null>(null), [busy, setBusy] = useState(false);
  const [old, setOld] = useState<Kept[]>([]), [raws, setRaws] = useState<Aside[]>([]), [wipe, setWipe] = useState(false), [, redraw] = useState(0);
  useEffect(() => { void kept().then(setOld); void asides().then(setRaws); }, []);
  const box = useRef<HTMLTextAreaElement>(null), empty = slots.findIndex((s) => s === null);
  useEffect(() => { if (code && !code.copied) { box.current?.focus(); box.current?.select(); } }, [code]);
  const copy = async (slot: number, save: SaveData) => {
    const text = await packSave(save);
    // 有些網頁不准程式直接複製，這時把整段反白，讓人自己按複製
    const copied = await (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('不能複製'))).then(() => true, () => false);
    setCode({ slot, text, copied }); setSaid(null);
  };
  const take = async (from: string) => {
    if (!onTake || empty < 0) return;
    setBusy(true); setSaid(null);
    try {
      const save = await unpackSave(from);
      const twin = slots.some((s) => s && 'save' in s && s.save.sync.book === save.sync.book);
      const ok = await onTake(empty, twin ? { ...save, sync: { ...save.sync, book: '' } } : save);
      setSaid(ok ? { good: true, text: `搬好了，放在第 ${empty + 1} 本。按「回去」就能翻開。` } : { good: false, text: '存不進去，請稍後再試一次。' });
      if (ok) setPaste('');
    } catch (e) { setSaid({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };
  return <div className="carry">
    <h3>帶走一本</h3>
    <p>把進度變成一段文字，貼到別的手機或網址，就能接著玩；也可以存成檔案，收在安全的地方。原來這一本還會留著。</p>
    {slots.map((s, i) => s && 'save' in s && <div key={i} className="lift"><p>第 {i + 1} 本　{farOf(s.save)}<br /><small>{filedOn(s.save.sync.book)}</small></p>
      <button type="button" className="quiet" aria-label={`複製第 ${i + 1} 本`} onClick={() => void copy(i, s.save)}>複製</button>
      <button type="button" className="quiet" aria-label={`把第 ${i + 1} 本存成檔案`} onClick={() => void saveBook(i, s.save).then(() => redraw((n) => n + 1))}>存成檔案</button></div>)}
    {slots.some((s) => s && 'save' in s) && <p className="soft">裡面有你取的名字和答題紀錄，請不要公開貼在網路上。「想一想」寫的字只留在這臺裝置，不會一起帶走。</p>}
    {!slots.some((s) => s && 'save' in s) && <p className="soft">這裡還沒有書可以帶走。</p>}
    {code && <><p role="status"><b>{code.copied ? `第 ${code.slot + 1} 本複製好了。` : '請長按下面這段文字，選「全選」，再按「複製」。'}</b></p>
      <textarea ref={box} readOnly rows={3} value={code.text} aria-label="存檔文字" onFocus={(e) => e.currentTarget.select()} /></>}
    {onTake && <><h3>搬來一本</h3>
      {empty < 0 ? <p>三本都滿了，先刪掉一本才放得下。</p> : <>
        <textarea rows={3} value={paste} aria-label="貼上存檔文字" placeholder="把複製的文字貼在這裡" onChange={(e) => { setPaste(e.target.value); setSaid(null); }} />
        <button type="button" className="go" disabled={busy || !paste.trim()} onClick={() => void take(paste)}>{busy ? '正在搬…' : '搬進來'}</button>
        <label className="quiet file">打開存檔檔案<input type="file" accept=".txt,text/plain" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then(take); }} /></label></>}
      {said && <p role="status" className={said.good ? '' : 'note'}>{said.text}</p>}</>}
    {onTake && old.length + raws.length > 0 && <><h3>以前的存檔</h3>
      {old.length > 0 && <p>每一本都會自動留下最近玩過的五天。拿回來會放進空位，不會蓋掉現在的書。</p>}
      {old.map((k) => <div key={k.book + k.at} className="lift"><p>{when(k.at)}<br />{k.unmet ? JUST : `${STAGE_NAME[k.stage]} ${k.level} 級`}　{zones.find((z) => z.id === k.place)?.name ?? '洛恩王國'}</p>
        <button type="button" className="quiet" disabled={busy || empty < 0} onClick={() => void take(k.text)}>拿回來</button></div>)}
      {raws.map((r) => <div key={r.at + r.slot} className="lift"><p>{when(r.at)}<br />第 {r.slot + 1} 本　沒辦法翻開，先收起來的原檔</p>
        <button type="button" className="quiet" onClick={() => saveFile('原檔', r.slot, r.text)}>帶走原檔</button></div>)}
      {wipe ? <div className="lift"><p>要把這些舊存檔{raws.length > 0 && '和原檔'}全部清掉嗎？正在玩的書不會動到。</p>
        <button type="button" data-back className="quiet" onClick={() => setWipe(false)}>留著</button>
        <button type="button" className="quiet danger" onClick={() => { setWipe(false); void Promise.all([...[...new Set(old.map((k) => k.book))].map(forget), dropAsides()]).then(() => Promise.all([kept(), asides()])).then(([k, r]) => { setOld(k); setRaws(r); }); }}>清掉</button></div>
        : <button type="button" className="quiet" onClick={() => setWipe(true)}>清掉舊存檔</button>}</>}
    {/* 正在問要不要清掉：返回先收起這一問 */}
    <button type="button" data-back={!wipe || undefined} className="quiet" onClick={onBack}>回去</button>
  </div>;
}
