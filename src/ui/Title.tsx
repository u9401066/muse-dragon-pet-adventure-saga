import { GentleChoice } from '../../assets/gentle/Control.tsx';
/** 書封：選一本存檔繼續，或翻開新的一本 */
import { useState } from 'react';
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import type { Backend } from '../save/book.ts';
import type { SaveData, TimeMode } from '../save/types.ts';
import { sound } from './audio.ts';
import { Carry } from './Carry.tsx';
import { zones } from './content.ts';
import { GAME } from './game.ts';
import { STAMP } from './version.ts';
import { BookName, COVER, Cover, Opening, SHOTS, useArt } from './Opening.tsx';

/** broken：讀不懂的存檔，原檔保留 */
export type Slot = { save: SaveData } | { broken: true } | null;
export const TIMES: readonly (readonly [TimeMode, string])[] = [['standard', '標準'], ['relaxed', '加長'], ['off', '不限時']];
const KEPT = { cloud: '進度存在你的帳號，換手機也能接著玩', device: '進度存在這臺裝置的瀏覽器', none: '這裡無法保存進度，關掉頁面就會重來' };
const day = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' });

export function TimeChoice({ value, onChange }: { value: TimeMode; onChange: (m: TimeMode) => void }) {
  return <fieldset><legend>作答時間</legend>{TIMES.map(([v, t]) => (
    <label key={v}><input type="radio" name="time" checked={value === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

export function SoundChoice({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <fieldset><legend>聲音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
    <label key={t}><input type="radio" name="sound" checked={on === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

/** 封面到了以後，才先拿開場的圖，不跟封面搶網路 */
function Ahead({ src }: { src: string }) { useArt(src); return null; }

export function Title({ slots, where, ready, failed, error, onOpen, onNew, onPractice, onRemove, onRetry, onTake }: {
  slots: Slot[] | null; where: Backend['where']; ready: boolean; failed: boolean; error: boolean;
  onOpen: (slot: number) => void; onNew: (slot: number) => void; onPractice: () => void; onRemove: (slot: number) => void; onRetry: () => void; onTake: ((slot: number, save: SaveData) => Promise<boolean>) | null;
}) {
  /** 開場播完要做什麼：watch 回到封面，new 開新的一本 */
  const [opening, setOpening] = useState<'watch' | 'new' | null>(null);
  const jacket = useArt(COVER.sky);
  const [fresh, setFresh] = useState(false), [moving, setMoving] = useState(false);
  const [loud, setLoud] = useState(sound.on);
  const [drop, setDrop] = useState<number | null>(null);
  const empty = slots?.findIndex((s) => s === null) ?? -1, used = slots?.some((s) => s !== null) ?? false;
  const form = fresh || !used;
  const replay = <button type="button" className="quiet" onClick={() => setOpening('watch')}>看開場</button>;
  if (opening) return <Opening onDone={() => { const next = opening; setOpening(null); if (next === 'new') onNew(empty); }} />;
  return (
    <section className="title">
      <Cover />
      {jacket && <Ahead src={SHOTS[0]!.image} />}
      <h1 className="book-name"><span><BookName /><small>{GAME.tagline}</small></span></h1>
      <div className="binding">
        {failed ? <p className="note">這臺裝置無法啟動遊戲畫面，請換一個瀏覽器再試。</p>
          : error ? <><p className="note">暫時讀不到存檔。你的進度沒有消失，請稍後再試。</p><button type="button" className="go" onClick={onRetry}>再試一次</button></>
          : !slots ? <p>正在找你的書…</p>
          : moving ? <Carry slots={slots} onTake={onTake} onBack={() => setMoving(false)} />
          : form ? <>
            <div className="row">{used && <button type="button" className="quiet" onClick={() => setFresh(false)}>回去</button>}
              <button type="button" className="go" disabled={!ready} onClick={() => setOpening('new')}>{ready ? '翻開第一頁' : '準備中…'}</button>{!used && replay}</div>
            <p>王國的字正在一個一個消失。只有你，還看得見。</p>
          </> : <>
            {!ready && <p className="note">正在準備，馬上就好……</p>}
            {slots.map((s, i) => s && (
              <div key={i} className="book">
                {drop === i ? <>
                  <p><b>要刪掉這本書嗎？</b>刪掉後無法復原。</p>
                  <button type="button" className="quiet" onClick={() => setDrop(null)}>留著</button>
                  <button type="button" className="quiet danger" onClick={() => { setDrop(null); onRemove(i); }}>刪掉</button>
                </> : 'broken' in s ? <>
                  <p><b>這本書讀不出來</b>原本的內容還留著，沒有被改動。</p>
                  <button type="button" className="quiet" onClick={() => setDrop(i)}>刪除</button>
                </> : <>
                  <button type="button" className="go" disabled={!ready} onClick={() => onOpen(i)}>
                    <b>第 {i + 1} 本　{STAGE_NAME[s.save.dragon.stage]} {levelOf(s.save.dragon.xp)} 級</b>
                    <span>{zones.find((z) => z.id === s.save.player.mapPos?.zone)?.name ?? '洛恩王國'}　{day(s.save.sync.updatedAt)}</span></button>
                  <button type="button" className="quiet" aria-label={`刪除第 ${i + 1} 本`} onClick={() => setDrop(i)}>刪除</button>
                </>}
              </div>))}
            {empty >= 0 && <button type="button" className="quiet" onClick={() => setFresh(true)}>翻開新的一本</button>}
          </>}
        {(failed || error || !slots || used) && replay}
        {!moving && <div className="row"><button type="button" className="quiet" onClick={onPractice}>學科練習</button>
          {slots && !error && <button type="button" className="quiet" onClick={() => setMoving(true)}>搬存檔</button>}</div>}
        <GentleChoice />
        <SoundChoice on={loud} onChange={(on) => { sound.enable(on); setLoud(on); }} />
        <p className="soft">試玩版：石磨鎮、三燈港、岔路旅店、無聲穀窖、雷痕崖、封印書庫、風鈴哨塔、回頭礁、東橋遺址{slots && !error && <><br />{KEPT[where]}</>}<br /><b>{STAMP}</b></p>
      </div>
    </section>
  );
}
