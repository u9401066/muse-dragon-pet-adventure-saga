/** 書封：選一本存檔繼續，或翻開新的一本 */
import { useState } from 'react';
import mapImage from '../../assets/maps/kingdom.webp';
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import type { Backend } from '../save/book.ts';
import type { Grade, SaveData, TimeMode } from '../save/types.ts';
import { sound } from './audio.ts';
import { zones } from './content.ts';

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
  onOpen: (slot: number) => void; onNew: (slot: number, grade: Grade, time: TimeMode) => void; onRemove: (slot: number) => void; onRetry: () => void;
}) {
  const [grade, setGrade] = useState<Grade>(3);
  const [time, setTime] = useState<TimeMode>('standard');
  const [fresh, setFresh] = useState(false);
  const [loud, setLoud] = useState(sound.on);
  const [drop, setDrop] = useState<number | null>(null);
  const empty = slots?.findIndex((s) => s === null) ?? -1, used = slots?.some((s) => s !== null) ?? false;
  const form = fresh || !used;
  return (
    <section className="title" style={{ backgroundImage: `linear-gradient(#ecdcb400 30%, #ecdcb4 62%), url(${mapImage})` }}>
      <div>
        <h1>幼龍養成冒險記</h1>
        {failed ? <p className="note">這台裝置無法啟動遊戲畫面，請換一個瀏覽器再試。</p>
          : error ? <><p className="note">暫時讀不到存檔。你的進度沒有消失，請稍後再試。</p><button type="button" className="go" onClick={onRetry}>再試一次</button></>
          : !slots ? <p>正在找你的書…</p>
          : form ? <>
            <p>王國的字正在一個一個消失。只有你，還看得見。</p>
            <fieldset><legend>讀者程度</legend>{([3, 4, 5] as const).map((g) => (
              <label key={g}><input type="radio" name="grade" checked={grade === g} onChange={() => setGrade(g)} />{'三四五'[g - 3]}年級</label>))}</fieldset>
            <TimeChoice value={time} onChange={setTime} />
            <div className="row">{used && <button type="button" className="quiet" onClick={() => setFresh(false)}>回去</button>}
              <button type="button" className="go" disabled={!ready} onClick={() => onNew(empty, grade, time)}>{ready ? '翻開第一頁' : '準備中…'}</button></div>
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
                    <b>{'零一二三四五六七'[s.save.player.grade]}年級　{STAGE_NAME[s.save.dragon.stage]} {levelOf(s.save.dragon.xp)} 級</b>
                    <span>{zones.find((z) => z.id === s.save.player.mapPos?.zone)?.name ?? '洛恩王國'}　{day(s.save.sync.updatedAt)}</span></button>
                  <button type="button" className="quiet" aria-label={`刪除第 ${i + 1} 本`} onClick={() => setDrop(i)}>刪除</button>
                </>}
              </div>))}
            {empty >= 0 && <button type="button" className="quiet" onClick={() => setFresh(true)}>翻開新的一本</button>}
          </>}
        <SoundChoice on={loud} onChange={(on) => { sound.enable(on); setLoud(on); }} />
        <p className="soft">試玩版：三年級石磨鎮、三燈港，五年級無聲穀窖、雷痕崖、封印書庫{slots && !error && <><br />{KEPT[where]}</>}</p>
      </div>
    </section>
  );
}
