/** 路上聽見的話：在城鎮裡自由走動，經過合適的地方，畫面角落淡出一兩句。不用按、不擋手指（規則在 src/engine/overheard.ts） */
import { Picture, pictures } from '../../assets/map/wheel055/Picture.tsx';
import { useEffect, useRef, useState } from 'react';
import { heardTalks, lineTime, nextTalk, quietLeft, TALK, type Said } from '../engine/overheard.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { overheard, plateOf, zones } from './content.ts';
import { her, veil } from './knight.ts';
import { on } from './world/link.ts';

const TICK = 200, FADE = 700;
const Words = ({ line }: { line: Said['lines'][number] }) => <>{line.who !== 'road' && <b>{line.who === 'sylvie' ? her() : plateOf(line.who)}</b>}{veil(line.text)}</>;

export function Overheard({ zone, open, indoors, save, act }: { /** 不在城鎮裡是 null */ zone: string | null; /** 沒有別的事要看，可以說話 */ open: boolean; indoors: () => boolean; save: SaveData; act: (a: GameAction) => unknown }) {
  /** shown：排出來幾句；兩句都說完以後 fading，記進手札 */
  const [talk, setTalk] = useState<{ said: Said; shown: 1 | 2; fading: boolean } | null>(null);
  const live = useRef({ zone, open, indoors, save, act });
  live.current = { zone, open, indoors, save, act };
  const now = useRef({ talk, left: TALK.settle as number, until: 0, at: null as [number, number] | null, moved: 0 });
  useEffect(() => {
    const s = now.current, show = (t: typeof talk, ms = 0) => { s.talk = t; s.until = performance.now() + ms; setTalk(t); };
    const off = [
      on('tread', (x, y) => { if (s.at && Math.hypot(x - s.at[0], y - s.at[1]) > 1) s.moved = performance.now(); s.at = [x, y]; }),
      on('arrive', () => { s.at = null; s.left = Math.max(s.left, TALK.settle); if (s.talk) show(null); }),
    ];
    let last = performance.now();
    const beat = setInterval(() => {
      const { zone, open, indoors, save, act } = live.current, t = performance.now(), dt = Math.min(1000, t - last), mode = save.settings.talk;
      last = t;
      const may = open && zone !== null && !document.hidden && !indoors();
      // 被別的事打斷就收起來，沒說完的不記
      if (mode === 'off' || !may) { if (s.talk && !s.talk.fading) show(null); if (mode !== 'off') s.left = quietLeft(s.left, dt, false, mode); }
      if (s.talk) {
        if (t < s.until) return;
        const { said, shown, fading } = s.talk;
        if (fading) return show(null);
        if (shown === 1) return show({ said, shown: 2, fading }, lineTime(said.lines[1]!.text));
        act({ type: 'overheard', id: said.id, version: said.version });
        if (mode !== 'off') s.left = TALK.gap[mode];
        return show({ said, shown, fading: true }, FADE);
      }
      if (mode === 'off' || !may) return;
      s.left = quietLeft(s.left, dt, true, mode);
      if (s.left > 0 || !s.at || t - s.moved > 500) return;
      const said = nextTalk(overheard, zone, save.progress, s.at);
      if (said) show({ said, shown: 1, fading: false }, lineTime(said.lines[0]!.text, !!pictures[said.id]));
    }, TICK);
    return () => { clearInterval(beat); off.forEach((f) => f()); };
  }, []);
  // 面板一打開就讓位，不等下一拍
  if (!talk || !zone || (!open && !talk.fading)) return null;
  return <aside className={talk.fading ? 'overheard fading' : 'overheard'} aria-live="polite">
    <Picture key={talk.said.id} id={talk.said.id} />
    {talk.said.lines.slice(0, talk.shown).map((l) => <p key={l.text}><Words line={l} /></p>)}
  </aside>;
}

/** 手札：聽過的話可以再看一次。沒聽過的不提，也不寫還差幾段 */
export function HeardBook({ save }: { save: SaveData }) {
  const list = heardTalks(overheard, save.progress);
  if (!list.length) return null;
  return <details className="changes talks"><summary><b>路上聽見的話</b></summary>
    {zones.filter((z) => list.some((t) => t.zone === z.id)).map((z) => <article key={z.id}><p><b>{z.name}</b></p>
      {list.filter((t) => t.zone === z.id).map((t) => <details key={t.id}><summary><small>{t.spot}</small><Words line={t.lines[0]!} /></summary>
        <Picture id={t.id} book />
        <p><Words line={t.lines[1]!} /></p>{t.note && <p className="soft">{t.note}</p>}</details>)}
    </article>)}</details>;
}
