import { gentleText } from '../../assets/gentle/display.ts';
import { gentle } from '../../assets/gentle/mode.ts';
/** 連讀頁：連著的旁白與對話排成一頁小說，讀過的留在上面，可以往上捲（docs/story-format.md） */
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Flow } from '../engine/retell.ts';
import type { Subtitle } from '../save/types.ts';
import { faceOf } from './art.ts';
import { plateOf, type Script } from './content.ts';
import { named } from '../engine/names.ts';
import { DeskContext } from './desk.ts';
import { Face } from './Face.tsx';
import { Para } from './Retelling.tsx';
import { cardFor, SeaCard } from './SeaCard.tsx';
import { Speech, voice, type Spoken } from './voice.ts';
import { silent } from '../content/schema.ts';
import { glide } from './motion.ts';

/** 句子上下留的空，免得貼著邊 */
const PAD = 10;

export function Novel({ story, lines, rest, foot, onReach, onNext, onBack }: {
  story: Script; /** 讀到的格子 */ lines: readonly string[];
  /** 整段展開時，後面還沒讀到的格子 */ rest: readonly string[];
  /** 讀完這一段以後的選擇，留在文字下面 */ foot?: ReactNode;
  /** 整段展開時，往下看到 rest 的第幾格 */ onReach: (i: number) => void;
  onNext: () => void; onBack?: (() => void) | undefined;
}) {
  const { on, subtitle, sea } = useContext(Speech), desk = useContext(DeskContext), { pace, repace } = desk, whole = pace === 'whole';
  const box = useRef<HTMLDivElement>(null), touched = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** 看得到最後一句的尾巴 */
  const [low, setLow] = useState(true);
  /** 按「往下看」捲了幾次；moving：還在捲，再按不算 */
  const [rolled, setRolled] = useState(0), moving = useRef(false);
  /** 「先聽再看」已經翻開的句子，和剛才念的那一句 */
  const [open, setOpen] = useState<readonly string[]>(lines.slice(0, -1)), [said, setSaid] = useState<string | null>(null);
  const shown = [...lines, ...rest], last = lines.at(-1)!, now = story.nodes[last] as Flow;
  const spoken = (id: string): Spoken | null => { const n = story.nodes[id] as Flow, key = `${story.id}/${id}`; return n.en ? { key, en: gentleText(n.en), speaker: n.type === 'line' ? n.speaker : 'narrator' } : null; };
  const heard = (id: string) => { const s = silent(story.quest?.hush, story.nodes[id] as Flow) ? null : spoken(id); return on && s && voice.reads(s) ? s : null; };
  const veiled = (id: string) => subtitle === 'listen' && !!heard(id) && !open.includes(id) && (whole || (id === last && !foot));
  const say = (id: string, slow = false) => { const s = heard(id); if (s) { voice.say(s, slow); setSaid(id); } };

  /** 捲到剛好看得到這一句；本來就看得到，就不動 */
  const reveal = (id: string, behavior: ScrollBehavior) => {
    const el = box.current!, p = el.children[shown.indexOf(id)] as HTMLElement | undefined;
    if (!p) return;
    const top = p.offsetTop - PAD, under = p.offsetTop + p.offsetHeight + PAD - el.clientHeight;
    if (top < el.scrollTop) el.scrollTo({ top, behavior }); else if (under > el.scrollTop) el.scrollTo({ top: Math.min(top, under), behavior });
  };
  const atEnd = () => box.current!.scrollHeight <= box.current!.scrollTop + box.current!.clientHeight + 2 * PAD;
  /** 捲動停下來以後：看得到底了沒；整段展開時，看到哪一句就記到哪一句 */
  const settle = () => {
    const el = box.current;
    if (!el) return;
    moving.current = false; setLow(atEnd());
    const end = el.scrollTop + el.clientHeight + PAD, at = [...el.children].filter((p) => (p as HTMLElement).offsetTop + (p as HTMLElement).offsetHeight <= end).length - 1;
    if (at >= lines.length) onReach(at - lines.length);
  };
  const latest = useRef(settle);
  latest.current = settle;
  const soon = () => { clearTimeout(timer.current); timer.current = setTimeout(() => latest.current(), 120); };

  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (whole && !foot && mounted.current) return;
    const smooth = mounted.current && !foot;
    reveal(last, smooth ? glide() : 'auto');
    if (!smooth) setLow(atEnd());
    mounted.current = true; touched.current = false;
  }, [last, whole, !!foot]);
  useEffect(() => { soon(); }, [last, whole, !!foot]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // 一句一句讀的時候，出現一句就念一句；整段展開時按了才念
  useEffect(() => { if (whole || foot) setSaid(null); else say(last); return () => voice.stop(); }, [whole ? null : last, !!foot]);

  const step = () => {
    const el = box.current!;
    if (moving.current) return;
    if (!low) { moving.current = true; setRolled(rolled + 1); el.scrollBy({ top: el.clientHeight * 0.85, behavior: glide() }); soon(); }
    else if (!whole && veiled(last)) setOpen([...open, last]);
    else onNext();
  };
  const words = (id: string) => {
    const n = story.nodes[id] as Flow, text = named(gentleText(n.text), desk);
    // 孩子的名字全書只印一次，那一格不再用海語印一遍
    const s = n.en?.includes('{name}') ? null : spoken(id);
    if (veiled(id)) return <button type="button" className="unheard" onClick={() => { if (!whole) return step(); setOpen([...open, id]); }}>先聽聽看。聽完點這裡，看看寫了什麼。</button>;
    const mode: Subtitle = !s ? 'zh' : subtitle === 'listen' ? 'both' : subtitle;
    return <>{mode !== 'zh' && <span lang="en" className={mode === 'en' ? 'en only' : 'en'}>{named(s!.en, desk)}</span>}{mode !== 'en' && text}</>;
  };
  const card = (id: string) => { const w = !silent(story.quest?.hush, story.nodes[id] as Flow) && cardFor(`${story.id}/${id}`, sea, subtitle); return w && <SeaCard of={w} />; };
  // 往下捲一段、捲到底了，都算換了一頁：剛捲好的，第二下不會又翻過去
  const band = !whole && !foot, page = `${last}/${rolled}/${low}`;
  return (
    <div className="novel">
      {band && <div className="band">{now.type === 'line' && <Face key={now.speaker} large code={faceOf(now.speaker, story.cast)} name={plateOf(now.speaker, story, last, desk.dragon)} expr={now.expr} />}</div>}
      <section className="sheet letter">
        <div className="tools">
          {onBack && <button type="button" className="quiet small" onClick={() => { voice.stop(); onBack(); }}>往回看</button>}
          {said && <button type="button" className="quiet small" onClick={() => say(said, true)}>慢慢聽</button>}
          {!foot && <button type="button" className="quiet small pace" onClick={() => repace(whole ? 'line' : 'whole')}>{whole ? '一句一句' : '整段展開'}</button>}
        </div>
        <div className={band ? 'scroll tap' : 'scroll'} data-page={band ? page : undefined} ref={box} tabIndex={0} aria-live={band ? 'polite' : undefined} onScroll={soon}
          onPointerDown={() => { touched.current = true; }} onWheel={() => { touched.current = true; }}
          // 插圖晚到會把字往下推，還沒自己捲過就再對一次
          onLoadCapture={() => { if (!touched.current) reveal(last, 'auto'); soon(); }}
          onClick={(e) => { if (band && !(e.target as Element).closest('button')) step(); }}>
          {shown.map((id, i) => <div key={i} className="told"><Para story={story} id={id} node={story.nodes[id] as Flow} prev={i > 0 ? story.nodes[shown[i - 1]!] : undefined} faces={whole}>
            {words(id)}{heard(id) && <button type="button" className="ear" aria-label="聽這一句" onClick={() => say(id)}><i aria-hidden="true">▶</i></button>}{card(id)}</Para></div>)}
        </div>
        {foot ? <div className="foot">{foot}</div> : <button type="button" className="go" data-page={page} onClick={step}>{!low ? '往下看' : whole ? '讀完了' : '繼續'}</button>}
      </section>
    </div>
  );
}
