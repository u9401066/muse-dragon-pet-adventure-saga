/** 整本書第一次有失名者抬頭要走過來：旅伴小聲說一句怎麼躲。和路上的短句同一個樣子，不用按、不擋手指，遊戲也不停 */
import { useEffect, useRef, useState } from 'react';
import { lineTime } from '../engine/overheard.ts';
import { TUNE } from '../engine/roam/tune.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { plateOf } from './content.ts';
import { DODGE, DODGE_LINE, dodgeTeller } from './dodge.ts';
import { her } from './knight.ts';
import { covering, on } from './world/link.ts';

const TICK = 100, FADE = 700;
/** 讀滿幾毫秒才算說過 */
const READ = TUNE.lesson.read * 1000;
/** 牠在左上角這一塊裡，話就改放在下面，免得蓋住牠 */
const CORNER = { left: 300, top: 260 };

export function Dodge({ open, crowded, met, save, act }: { /** 沒有別的東西蓋著 */ open: boolean; /** 左上角有別的提示 */ crowded: boolean; /** 已經碰到牠，開打了 */ met: boolean; save: SaveData; act: (a: GameAction) => unknown }) {
  const [tip, setTip] = useState<{ who: 'sylvie' | 'dragon'; low: boolean; fading: boolean } | null>(null);
  const live = useRef({ open, save, act }), read = useRef(0);
  live.current = { open, save, act };
  useEffect(() => on('dodge', ({ left, top }) => {
    const who = dodgeTeller(live.current.save);
    // 被打斷過的，下一隻再接著說；說到一半不重來
    if (who) setTip((t) => { if (t) return t; read.current = 0; return { who, low: left < CORNER.left && top < CORNER.top, fading: false }; });
  }), []);
  // 牠走開了、被設定關掉了，「牠過來了」就不對了。還沒讀滿就收掉，不算說過，留給下一隻；讀滿的讓它說完
  useEffect(() => on('chase', (coming) => { if (!coming && read.current < READ) setTip(null); }), []);
  const up = !!tip;
  useEffect(() => {
    if (!up) return undefined;
    if (met) { setTip(null); return undefined; }
    const done = () => { const { save, act } = live.current; if (!save.progress.flags.includes(DODGE)) act({ type: 'flag', flag: DODGE }); };
    let last = performance.now();
    const beat = setInterval(() => {
      const now = performance.now(), gone = now - last; last = now;
      // 打開面板的時候大地圖停著，話也停著，回來接著說
      if (!live.current.open || document.hidden) return;
      read.current += gone;
      if (read.current >= READ) done();
      if (read.current >= lineTime(DODGE_LINE)) setTip((t) => t && { ...t, fading: true });
      if (read.current >= lineTime(DODGE_LINE) + FADE) setTip(null);
    }, TICK);
    return () => clearInterval(beat);
  }, [up, met]);
  if (!tip || !open) return null;
  return <aside ref={covering} data-dodge={tip.low || crowded ? 'low' : ''} className={tip.fading ? 'overheard fading' : 'overheard'} role="status">
    <p><b>{tip.who === 'sylvie' ? her() : plateOf('dragon')}</b>{DODGE_LINE}</p></aside>;
}
