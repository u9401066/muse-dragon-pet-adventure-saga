/** 存檔頁：這本書寫到哪裡、存在哪裡、什麼時候存的；可以自己存一次，或換一本 */
import { useState } from 'react';
import { levelOf, STAGE_NAME } from '../engine/growth.ts';
import { finished } from '../engine/library.ts';
import type { Backend, BookState } from '../save/book.ts';
import { countOf } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { chapterTitle, quests, readings, towns, zones } from './content.ts';
import { metNoOne } from './met.ts';
import { callOf } from '../engine/names.ts';
import { her } from './knight.ts';

export interface Keeping { where: Backend['where']; slot: number; state: BookState; /** 手上這一份有一格不對，寫不進去 */ flawed: boolean; savedAt: string; onSave: () => Promise<boolean>; onLeave: () => void }
const WHERE = { cloud: '你的帳號，換手機也能接著玩', device: '這臺裝置的瀏覽器', none: '這裡無法保存，關掉頁面就會重來' };
const STATE = { saved: '已存好', saving: '正在寫…', failed: '還沒存好，會自動再試', conflict: '另一份有新的進度', newer: '這一頁還是舊版的遊戲，先不寫進去' };

const FLAWED = '有一個地方記錯了，先不寫進去';

export function Record({ save, keep }: { save: SaveData; keep: Keeping }) {
  /** 按過哪一顆：存檔，或換一本書 */
  const [asked, setAsked] = useState<'save' | 'leave' | null>(null), flawed = keep.state === 'failed' && keep.flawed;
  const said = !asked || keep.state === 'saving' ? '' : keep.state === 'saved' ? '寫好了。現在關掉也沒關係。' : keep.state === 'newer' ? '請重新整理，換成新版就能接著寫。'
    : flawed ? '上次存好的那一份沒有動。重新打開遊戲，會從那裡接著玩。' : asked === 'leave' ? '還沒存好，先不離開。請等一下再試。' : '還沒存好，會自動再試。請先不要關掉。';
  const { progress: p, dragon, sylvie } = save, at = zones.find((z) => z.id === save.player.mapPos?.zone)?.name ?? '王國全圖';
  const ended = towns.filter((z) => p.story[z.story]?.ending), acts = quests.filter((q) => p.story[q.questId]?.ending);
  const right = Object.values(p.subjects).reduce((n, s) => n + s.correct, 0), all = Object.values(p.subjects).reduce((n, s) => n + s.answered, 0);
  const rows: [string, string][] = [
    ['目前在', at], ...(metNoOne(p) ? [] : [['旅伴', `${her()} ${sylvie.level} 級、${callOf(dragon)}（${STAGE_NAME[dragon.stage]}）${levelOf(dragon.xp)} 級`] as [string, string]]),
    ['讀完的章節', ended.length ? ended.map((z) => chapterTitle(z.story)).join('、') : '還沒有'],
    ['完成的故事', `主線 ${acts.filter((q) => q.thread === 'main').length} 幕、託付 ${acts.filter((q) => q.thread !== 'main').length} 件`],
    ['撿到的文字', `讀過 ${readings.filter((r) => finished(r, p)).length} 篇`], ['答過的題', `${all} 題，答對 ${right} 題`], ['銅幣、星莓', `${save.player.coins} 枚、${countOf(save, 'star-berry')} 顆`],
  ];
  return <>
    <div className="grow"><h3>存檔</h3>
      <p><b>{flawed ? FLAWED : STATE[keep.state]}</b>　{new Date(keep.savedAt).toLocaleString('zh-TW', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      <p className="soft">存在{WHERE[keep.where]}。每答一題、每翻一頁都會自動存，走路時每 6 秒記一次位置。戰鬥打到一半離開，會從那一場的開頭再打。</p>
      <div className="row"><button type="button" className="go" disabled={keep.state === 'saving'} onClick={() => void keep.onSave().then(() => setAsked('save'))}>{keep.state === 'saving' ? '正在寫…' : '立即存檔'}</button>
        <button type="button" className="quiet" onClick={() => void keep.onSave().then((ok) => { if (ok) keep.onLeave(); else setAsked('leave'); })}>換一本書</button></div>
      {said && <p className="note" role="status">{said}</p>}</div>
    <article className="record"><p><b>第 {keep.slot + 1} 本</b></p>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></article>
  </>;
}
