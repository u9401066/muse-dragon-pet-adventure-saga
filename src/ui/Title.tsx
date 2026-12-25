/** 書封：選一本存檔繼續，或翻開新的一本 */
import { useState } from 'react';
import cover from '../../assets/opening/cover.webp';
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import type { Backend } from '../save/book.ts';
import type { SaveData, TimeMode } from '../save/types.ts';
import { sound } from './audio.ts';
import { zones } from './content.ts';
import { GAME } from './game.ts';
import { Opening, SHOTS, useArt } from './Opening.tsx';

/** 封面暫用三個人走在路上的背影；Codex 的 assets/opening/cover-* 到了就換（docs/opening.md） */
/** 飄過封面的白紙：左、延遲、大小、秒數 */
const PAGES = [[8, 0, 26, 15], [34, 6, 18, 19], [62, 2.5, 22, 17], [84, 9, 30, 14], [48, 12, 15, 21]] as const;

/** broken：讀不懂的存檔，原檔保留 */
export type Slot = { save: SaveData } | { broken: true } | null;
export const TIMES: readonly (readonly [TimeMode, string])[] = [['standard', '標準'], ['relaxed', '加長'], ['off', '不限時']];
const KEPT = { cloud: '進度存在你的帳號，換手機也能接著玩', device: '進度存在這台裝置的瀏覽器', none: '這裡無法保存進度，關掉頁面就會重來' };
const day = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' });

export function TimeChoice({ value, onChange }: { value: TimeMode; onChange: (m: TimeMode) => void }) {
  return <fieldset><legend>作答時間</legend>{TIMES.map(([v, t]) => (
    <label key={v}><input type="radio" name="time" checked={value === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

export function SoundChoice({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <fieldset><legend>聲音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
    <label key={t}><input type="radio" name="sound" checked={on === v} onChange={() => onChange(v)} />{t}</label>))}</fieldset>;
}

export function Title({ slots, where, ready, failed, error, onOpen, onNew, onRemove, onRetry }: {
  slots: Slot[] | null; where: Backend['where']; ready: boolean; failed: boolean; error: boolean;
  onOpen: (slot: number) => void; onNew: (slot: number) => void; onRemove: (slot: number) => void; onRetry: () => void;
}) {
  /** 開場播完要做什麼：watch 回到封面，new 開新的一本 */
  const [opening, setOpening] = useState<'watch' | 'new' | null>(null);
  const jacket = useArt(cover);
  useArt(SHOTS[0]!.image); // 趁孩子看封面時先把開場的圖拿來
  const [fresh, setFresh] = useState(false);
  const [loud, setLoud] = useState(sound.on);
  const [drop, setDrop] = useState<number | null>(null);
  const empty = slots?.findIndex((s) => s === null) ?? -1, used = slots?.some((s) => s !== null) ?? false;
  const form = fresh || !used;
  if (opening) return <Opening onDone={() => { const next = opening; setOpening(null); if (next === 'new') onNew(empty); }} />;
  return (
    <section className="title">
      <div className="jacket" aria-hidden="true">{jacket && <img src={jacket} alt="" />}{PAGES.map(([x, wait, size, secs]) => <i key={x} style={{ left: `${x}%`, width: size, height: size * 1.35, animationDelay: `-${wait}s`, animationDuration: `${secs}s` }} />)}</div>
      <div>
        <h1><span>{GAME.name}<small>{GAME.tagline}</small></span></h1>
        {failed ? <p className="note">這台裝置無法啟動遊戲畫面，請換一個瀏覽器再試。</p>
          : error ? <><p className="note">暫時讀不到存檔。你的進度沒有消失，請稍後再試。</p><button type="button" className="go" onClick={onRetry}>再試一次</button></>
          : !slots ? <p>正在找你的書…</p>
          : form ? <>
            <p>王國的字正在一個一個消失。只有你，還看得見。</p>
            <div className="row">{used && <button type="button" className="quiet" onClick={() => setFresh(false)}>回去</button>}
              <button type="button" className="go" disabled={!ready} onClick={() => setOpening('new')}>{ready ? '翻開第一頁' : '準備中…'}</button></div>
          </> : <>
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
        <button type="button" className="quiet" onClick={() => setOpening('watch')}>看開場</button>
        <SoundChoice on={loud} onChange={(on) => { sound.enable(on); setLoud(on); }} />
        <p className="soft">試玩版：石磨鎮、三燈港、岔路旅店、無聲穀窖、雷痕崖、封印書庫、風鈴哨塔、回頭礁、東橋遺址{slots && !error && <><br />{KEPT[where]}</>}</p>
      </div>
    </section>
  );
}
