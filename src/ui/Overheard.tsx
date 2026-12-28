/** 路上聽見的話：在城鎮或野外走動，經過合適的地方，畫面角落淡出一兩句。不用按、不擋手指（規則在 src/engine/overheard.ts） */
import { Picture, pictures } from '../../assets/map/wheel055/Picture.tsx';
import { useEffect, useRef, useState } from 'react';
import { heardTalks, lineTime, nextTalk, quietLeft, TALK, type Said } from '../engine/overheard.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { overheard, plateOf, zones } from './content.ts';
import { her, veil } from './knight.ts';
import { fieldIds } from '../content/field-talks.ts';
import { fieldArt, heardInField, nextInField } from './field-talks.ts';
import { realm } from './realm.ts';
import { Plate } from './Plate.tsx';
import { on } from './world/link.ts';

const TICK = 200, FADE = 700;
const Words = ({ line }: { line: Said['lines'][number] }) => <>{line.who !== 'road' && <b>{line.who === 'sylvie' ? her() : plateOf(line.who)}</b>}{veil(line.text)}</>;

function Illustration({ said }: { said: Said }) {
  const key=fieldIds.get(said.id);
  if (!key) return <Picture id={said.id} />;
  return <div className="field-picture" role="img" aria-label={said.spot+'插圖'}><Plate src={fieldArt[key]} /></div>;
}

export function Overheard({ zone, open, indoors, save, act, reportSightings }: { reportSightings?:()=>boolean; /** 野外用 kingdom，封面用 null */ zone: string | null; /** 沒有別的事要看，可以說話 */ open: boolean; indoors: () => boolean; save: SaveData; act: (a: GameAction) => unknown }) {
  /** shown：排出來幾句；兩句都說完以後 fading，記進手札 */
  const [talk, setTalk] = useState<{ said: Said; shown: 1 | 2; fading: boolean } | null>(null);
  const live = useRef({ zone, open, indoors, save, act, reportSightings });
  live.current = { zone, open, indoors, save, act, reportSightings };
  const now = useRef({ talk, left: TALK.settle as number, until: 0, at: null as [number, number] | null, moved: 0 });
  useEffect(() => {
    const s = now.current, show = (t: typeof talk, ms = 0) => { s.talk = t; s.until = performance.now() + ms; setTalk(t); };
    // 換地圖時不混用城鎮的像素與野外座標。已說完的冷卻時間帶到下一張圖。
    s.at=null;
    s.moved=-Infinity;
    s.left=Math.max(s.left,TALK.settle);
    if (s.talk) show(null);
    const off = [
      on('travel', ({at}) => {
        if (zone!=='kingdom') return;
        if (s.at && Math.hypot(at[0]-s.at[0],at[1]-s.at[1])>.01) s.moved=performance.now();
        s.at=at;
      }),
      on('tread', (x, y) => { if (zone==='kingdom') return; if (s.at && Math.hypot(x - s.at[0], y - s.at[1]) > 1) s.moved = performance.now(); s.at = [x, y]; }),
      on('arrive', () => { s.at = null; s.left = Math.max(s.left, TALK.settle); if (s.talk) show(null); }),
    ];
    let last = performance.now();
    const beat = setInterval(() => {
      const { zone, open, indoors, save, act, reportSightings } = live.current, t = performance.now(), dt = Math.min(1000, t - last), mode = save.settings.talk;
      last = t;
      const may = open && zone !== null && !document.hidden && (zone==='kingdom' || !indoors());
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
      if (may && zone==='kingdom' && reportSightings?.()) return;
      if (mode === 'off' || !may) return;
      s.left = quietLeft(s.left, dt, true, mode);
      if (s.left > 0 || !s.at || t - s.moved > 500) return;
      const said = zone==='kingdom' ? nextInField(overheard,realm(),save.progress,s.at) : nextTalk(overheard, zone, save.progress, s.at);
      if (said) show({ said, shown: 1, fading: false }, lineTime(said.lines[0]!.text, zone==='kingdom' || !!pictures[said.id]));
    }, TICK);
    return () => { clearInterval(beat); off.forEach((f) => f()); };
  }, [zone]);
  // 面板一打開就讓位，不等下一拍
  if (!talk || talk.said.zone !== zone || !open || save.settings.talk==='off') return null;
  return <aside data-field={zone==='kingdom' || undefined} className={talk.fading ? 'overheard fading' : 'overheard'} aria-live="polite">
    <Illustration key={talk.said.id} said={talk.said} />
    {talk.said.lines.slice(0, talk.shown).map((l) => <p key={l.text}><Words line={l} /></p>)}
  </aside>;
}

// 展開才請求這張圖，翻開手札不會一口氣載入所有棲地的圖包。
function Memory({said}: {said:Said}) {
  const [expanded,expand]=useState(false);
  return <details onToggle={e=>expand(e.currentTarget.open)}><summary><small>{said.spot}</small><Words line={said.lines[0]!} /></summary>
    {expanded && <Illustration said={said}/>}
    <p><Words line={said.lines[1]!} /></p>{said.note && <p className="soft">{said.note}</p>}
  </details>;
}

/** 手札：聽過的話可以再看一次。沒聽過的不提，也不寫還差幾段 */
export function HeardBook({ save }: { save: SaveData }) {
  const list = [...heardTalks(overheard, save.progress),...heardInField(save.progress)];
  if (!list.length) return null;
  return <details className="changes talks"><summary><b>路上聽見的話</b></summary>
    {[...zones,{id:'kingdom',name:'野外'}].filter((z) => list.some((t) => t.zone === z.id)).map((z) => <article key={z.id}><p><b>{z.name}</b></p>
      {list.filter((t) => t.zone === z.id).map((t) => <Memory key={t.id} said={t} />)}
    </article>)}</details>;
}
