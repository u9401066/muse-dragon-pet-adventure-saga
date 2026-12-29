import { termsIn, type Term } from '../engine/lexicon.ts';
import { WordArt } from './WordArt.tsx';
import { WordCard } from './Words.tsx';
import { gentleText } from '../../assets/gentle/display.ts';
import { gentle } from '../../assets/gentle/mode.ts';
/** 劇情：旁白、對話、殘卷與閱讀題、選擇。逐節點走完一段劇本 */
import { actNote, actTitle } from './saga.ts';
import { dotted, nested } from '../engine/typeset.ts';
import { spotOf, type Spot } from '../engine/spot.ts';
import { steady } from '../engine/steady.ts';
import { logged, tried } from '../engine/tries.ts';
import { DialogueImages, upcoming } from '../../assets/runtime/dialogue.ts';
import { Plate } from './Plate.tsx';
import { cluesFrom } from './clues.ts';
import { Entry, Phrases } from './Entry.tsx';
import { Fragment, type ReactNode, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { StoryNode } from '../content/schema.ts';
import { faceOf, taleArt } from './art.ts';
import { content, itemById, plateOf, type Script } from './content.ts';
import { ItemIcon } from '../../assets/items/icons/ItemIcon.tsx';
import { Mark, Retelling } from './Retelling.tsx';
import { Novel } from './Novel.tsx';
import { ahead, type Flow, flows, land, stretchOf, type Told, turnOf } from '../engine/retell.ts';
import { Choices, useShuffled } from './Quiz.tsx';
import { Speech, voice } from './voice.ts';
import { DeskContext, SIZES } from './desk.ts';
import { Recall, Write } from './Coda.tsx';
import { Face } from './Face.tsx';
import { useHere, useNext } from './focus.ts';
import { flourish, handOf, printed, type Hand, type Ink } from './hand.ts';
import { Leave } from './Leave.tsx';
import { glide } from './motion.ts';
import { LookoutCall } from './LookoutCall.tsx';
import { Veil } from './Veil.tsx';
import { Remark } from './Notes.tsx';
import { TowerReply } from '../../assets/battle/masters/TowerReply.tsx';
import { ProofSeal } from '../../assets/battle/masters/ProofSeal.tsx';
import glennStand from '../../assets/battle/masters/glenn-stand.webp';
import glennYield from '../../assets/battle/masters/glenn-yield.webp';

/** 對證時的全身立繪：還在堅持，以及被說服 */
const STANCE: Record<string, { stand: string; yield: string } | undefined> = { glenn: { stand: glennStand, yield: glennYield } };

type Passage = Extract<StoryNode, { type: 'passage' }>;

/** 走在路上和人閒聊、看東西：一次一句 */
export function Bubble({ who, face, text, onNext, below }: { who: string; /** 立繪代號；東西沒有 */ face?: string | undefined; text: string; onNext: () => void; /** 對話框上面多放的一小塊 */ below?: ReactNode }) {
  return (
    <div className="talk">
      {below}
      <button type="button" className="bubble" data-page={text} onClick={onNext}>
        {face !== undefined && <Face code={face} name={who} />}
        <span className="words"><b>{who}</b><span>{text}</span></span>
        <i className="more" aria-hidden="true">▾</i>
      </button>
    </div>
  );
}

/** 有的證詞自己帶了引號，不再包一層；裡面還有引號的，換成雙引號 */
const quoted = (s: string) => nested(s.startsWith('「') && s.endsWith('」') ? s : `「${s}」`);



/** 可點生難詞的長文 */
function Prose({ text, terms, zh, en, letter, grade, active, card, onWord }: { text: string; /** 是信：署名另外排 */ letter: boolean; grade: number; terms: readonly Term[]; /** 海語讀物，和每一段底下的中文 */ en: boolean; zh?: readonly string[] | undefined; active: string | undefined; card: string; onWord: (t: Term, source: HTMLButtonElement) => void }) {
  const split = termsIn(terms);
  const plain = (p: string) => split(p).map(({ part, term }, k) => term ?
    <button key={k} type="button" className="term" aria-expanded={active === term.word} aria-controls={active === term.word ? card : undefined} onClick={e => onWord(term, e.currentTarget)}>{part}</button> : part);
  const lines = letter ? flourish(text, grade) : undefined;
  return <>{text.split('\n\n').map((p, i) => (
    <Fragment key={i}><p data-p={i} lang={en ? 'en' : undefined} className={p.includes('\n') ? 'verse' : undefined}>{lines?.[i]?.some((l) => l.style) ? lines[i].map((l, k, all) => <Fragment key={k}>{l.style ? <span className={l.style}>{plain(l.text)}</span> : plain(l.text)}{k < all.length - 1 && !l.style && !all[k + 1]!.style && '\n'}</Fragment>) : plain(p)}</p>{zh?.[i] && <p className="zh">{gentleText(zh[i])}</p>}</Fragment>
  ))}</>;
}

/** 海語讀物：中文對照與念出聲音。zh 只在答完題目之後才給 */
export interface Sea { key: string; zh?: string | undefined; /** 一打開就把中文放在旁邊 */ open?: boolean }
/** 按了才念；裝置不能念英文，或設定關掉配音時不顯示 */
function ReadAloud({ id, text }: { id: string; text: string }) {
  const { on } = useContext(Speech);
  useEffect(() => () => voice.stop(), []);
  const line = { key: id, en: text, speaker: 'narrator' };
  if (!on || !voice.reads(line)) return null;
  return <><button type="button" className="quiet small" onClick={() => voice.say(line)}>念給我聽</button><button type="button" className="quiet small" onClick={() => voice.say(line, true)}>慢慢念</button><button type="button" className="quiet small" onClick={() => voice.stop()}>停</button></>;
}

/** 書籤與字的大小。keep：記住讀到哪一段的代號；q：正在答第幾題；spot：答錯一次，翻到哪一段 */

export function Page({ node, grade = 3, ink, found, art, tale, sea, done, keep, q = 0, spot, esc, onDone }: { spot?: Spot | undefined; /** 自己就是一張的時候，返回和 Esc 等於按最下面的按鈕；有「先離開」的就不寫 */ esc?: boolean; /** 這一篇是寫給幾年級的 */ grade?: number; ink?: Ink | undefined; keep?: string | undefined; q?: number; found?: string | undefined; node: { title: string; text: string; glossary?: Term[] | undefined; hand?: Hand | undefined }; art?: string | undefined; tale?: boolean; sea?: Sea | undefined; done: string; onDone: () => void }) {
  const [beside, setBeside] = useState(!!sea?.open), zh = beside ? sea?.zh?.split('\n\n') : undefined;
  const [word, setWord] = useState<Term | null>(null), source = useRef<HTMLButtonElement | null>(null), card = useId();
  const close = () => { setWord(null); source.current?.focus({ preventScroll: true }); };
  const toggle = (t: Term, button: HTMLButtonElement) => {
    source.current = button;
    setWord(word?.word === t.word ? null : t);
  };
  const desk = useContext(DeskContext), box = useRef<HTMLDivElement>(null), [from] = useState(() => (spot === undefined && keep && desk.markOf(keep)?.y) || 0), here = useHere<HTMLHeadingElement>();
  const paras = () => [...box.current!.querySelectorAll<HTMLElement>('p:not(.zh)')], touched = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** 回到上次讀到的那一段；插圖晚到會把字往下推，所以載入後再對一次 */
  const back = () => { const p = touched.current ? undefined : spot !== undefined ? box.current!.querySelector<HTMLElement>(`[data-p="${spot.at}"]`) : from ? paras()[from] : undefined; if (p) box.current!.scrollTop = p.offsetTop - box.current!.offsetTop; };
  useEffect(() => { back(); return () => clearTimeout(timer.current); }, []);
  const note = () => {
    if (!keep) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = box.current; if (!el) return;
      const y = Math.max(0, paras().findIndex((p) => p.offsetTop - el.offsetTop + p.offsetHeight > el.scrollTop + 8)), old = desk.markOf(keep);
      if (y !== (old?.y ?? 0)) desk.mark(keep, { q: Math.max(q, old?.q ?? 0), y });
    }, 600);
  };
  const hand = tale ? 'page' : handOf(node.title, node.hand), plate = art && <Plate src={art} />;
  return (
    <section className={`sheet letter${tale ? ' tale' : ''}${sea ? ' sea' : ''} on-${hand}${!sea && printed(hand, grade) ? ' print' : ''}${grade >= 5 && /^[A-Z][a-z]/.test(node.title) ? ' ship' : ''}`}>
      <div className="heading"><h2 {...here}>{gentleText(node.title)}</h2><button type="button" className="size" data-tap="size" aria-label={`字的大小：${SIZES.find(([s]) => s === desk.size)![1]}。按一下換一種`} onClick={() => desk.resize(SIZES[(SIZES.findIndex(([s]) => s === desk.size) + 1) % SIZES.length]![0])}>字<small>{SIZES.find(([s]) => s === desk.size)![1]}</small></button></div>
      {spot !== undefined && <p className="soft" role="status">{spot.by === 'answer' ? '答案在這一段附近。' : '題目說的那句話在這一段，答案不一定也在這裡。'}往上捲，可以從頭看。</p>}
      {from > 0 && <p className="soft">接著上次讀到的地方。往上捲，可以從頭看。</p>}
      {found && <p className="soft">{found}</p>}
      {sea && <div className="aids"><ReadAloud id={sea.key} text={gentleText(node.text)} />{sea.zh && <button type="button" className={beside ? 'quiet small on' : 'quiet small'} aria-pressed={beside} onClick={() => setBeside(!beside)}>中文對照</button>}</div>}
      <Veil ink={ink} text={gentleText(node.text)} art={plate} again={q > 0 || from > 0 || spot !== undefined}><div className="scroll" ref={box} onScroll={note} onLoadCapture={back} onPointerDown={() => { touched.current = true; }} onWheel={() => { touched.current = true; }}>
        {plate}
        <Prose text={dotted(nested(gentleText(node.text)))} terms={(node.glossary ?? []).map(({word,meaning}) => ({word: gentleText(word), meaning: gentleText(meaning)}))} onWord={toggle} card={card} active={word?.word} zh={zh} en={!!sea} letter={hand === 'letter'} grade={grade} />
      </div></Veil>
      {word && <WordCard key={word.word} id={card} term={word} art={<WordArt word={word.word} small />} onClose={close} />}
      <button type="button" className="go" data-back={esc && !word || undefined} onClick={onDone}>{done}</button>
    </section>
  );
}

/** 一篇文字與它的題目。found、onLeave 只有手札裡的短篇會用到 */
export function Reading({ node, grade, ink, art, found, keep, translation, known, alone, back, onDone, onLeave, onAnswer }: { /** 從「寫錯的題」翻回來，只再答這一題；不動那一頁的書籤 */ alone?: boolean; grade: number; /** 沒有指定時看頁面自己寫的 */ ink?: Ink | undefined; /** 回去看故事前面說了什麼 */ back?: React.ReactNode; /** 海語讀物的中文對照，答完才給看 */ translation?: string | undefined; /** 以前就讀完過 */ known?: boolean; /** 書籤的代號 */ keep: string; art?: string | undefined; node: Pick<Passage, 'title' | 'text' | 'glossary' | 'questions' | 'hand' | 'ink'>; found?: string; onLeave?: () => void; onDone: () => void; /** strike：只劃掉錯題，不列入紀錄 */ onAnswer: (id: string, choice: number, strike?: true) => void }) {
  const desk = useContext(DeskContext), [start] = useState(() => alone ? 0 : Math.min(desk.markOf(keep)?.q ?? 0, node.questions.length));
  const [index, setIndex] = useState(start - 1);
  /** 第 n 題（從 1 起算），0 是還在讀 */
  const mark = (n: number) => !alone && desk.mark(keep, { q: n, y: desk.markOf(keep)?.y ?? 0 });
  const [picked, setPicked] = useState<number[]>([]);
  const [letter, setLetter] = useState(start === 0), [over, setOver] = useState(false), [before] = useState(!!known);
  const q = node.questions[Math.max(0, index)]!;
  const s = useShuffled(q.id, q.choices, q.answer), { missed, right, done } = tried(picked, s.answer);
  const spot = useMemo(() => spotOf(node.text, q), [q]), hint = missed > 0 ? spot : undefined;
  const here = useHere<HTMLHeadingElement>(`${index}${letter}`), next = useNext(done), again = useNext(missed > 0 && !done);
  const sea = translation === undefined ? undefined : { key: `readings/${keep}`, zh: before || over ? translation : undefined };
  if (over) return <Page key="over" node={node} grade={grade} sea={{ ...sea!, open: true }} done="夾回手札" esc onDone={onDone} />;
  const leave = onLeave && <Leave onLeave={onLeave} />;
  if (letter) return <>{leave}<Page node={node} grade={grade} ink={before ? undefined : ink ?? node.ink} art={art} found={found} sea={sea} keep={alone ? undefined : keep} q={index + 1} spot={hint} done={index >= 0 ? '回到題目' : alone ? '再答一次' : '我讀完了'} onDone={() => { setLetter(false); if (index < 0) { setIndex(0); mark(1); } }} /></>;
  return (<>{leave}
    <section className="sheet">
      <p className="count">〈{gentleText(node.title)}〉第 {index + 1} 題，共 {node.questions.length} 題</p>
      <h2 className="ask" {...here}>{gentleText(q.prompt)}</h2>
      <Choices choices={s.choices.map(gentleText)} answer={s.answer} picked={picked} done={done} onPick={(i) => {
        const log = logged(picked, i, s.answer, !!alone), given = q.choices.indexOf(s.choices[i]!);
        if (log === 'first') onAnswer(q.id, given); else if (log) onAnswer(q.id, given, true);
        setPicked((p) => [...p, i]);
      }} />
      <div className="told" role="status">{done ? <p className="why"><b>{right ? '答對了' : `一起看看為什麼。答案是：${gentleText(q.choices[q.answer]!)}`}</b>{dotted(gentleText(q.explanation))}</p>
        : missed > 0 && <p className="why">再想想。按「再讀一次文章」，{!spot ? '回去找一找。' : spot.by === 'answer' ? '會翻到答案附近的那一段。' : '會翻到題目說的那句話。'}</p>}</div>
      <div className="row">
        {!done && back}<button type="button" className="quiet again" {...again} onClick={() => setLetter(true)}>再讀一次文章</button>
        {done && <button type="button" className="go" {...next} onClick={() => {
          if (index + 1 >= node.questions.length) { if (!alone) desk.mark(keep, null); return sea ? setOver(true) : onDone(); }
          setIndex(index + 1); setPicked([]); mark(index + 2);
        }}>{index + 1 < node.questions.length ? '下一題' : sea ? '看中文對照' : '讀完了'}</button>}
      </div>
    </section></>
  );
}

type Testify = Extract<StoryNode, { type: 'testify' }>;
/** 對證：上面是他說的話，下面是紀錄。先點一句說錯的話，再點和它對不上的紀錄，都在同一頁 */
function Testimony({ node, story, back, onDone }: { back: React.ReactNode; node: Testify; story: Script; onDone: () => void }) {
  const [claim, setClaim] = useState<number | null>(null), [solved, setSolved] = useState<number[]>([]), [fine, setFine] = useState<number[]>([]);
  const [says, setSays] = useState<{ text: string; hit: boolean } | null>(null), misses = useRef(0), records = useRef<HTMLHeadingElement>(null), top = useRef<HTMLDivElement>(null);
  const all = node.claims.filter((c) => c.evidence).length, left = all - solved.length, name = plateOf(node.speaker, story), stance = STANCE[node.speaker];
  const code = faceOf(node.speaker, story.cast);
  const thinking = (code === 'maree' || code === 'rhodes') && !node.unmoved && solved.length > 0;
  const expression = thinking ? (left === 0 ? 'exposed' : 'weary') : 'neutral';
  const pick = (i: number) => { setSays(null); setClaim(i === claim ? null : i); if (i !== claim) requestAnimationFrame(() => records.current?.scrollIntoView({ block: 'start', behavior: glide() })); };
  const show = (id: string) => {
    if (claim === null) { setSays({ hit: false, text: `先從上面點一句${name}說的話，再拿這張紀錄來比。` }); return; }
    const c = node.claims[claim]!, hit = c.evidence === id;
    if (hit) { setSolved([...solved, claim]); setSays({ hit, text: `${name}：${c.reply}` }); setClaim(null); }
    else if (c.evidence) { setSays({ hit, text: '這句話確實有問題，不過這張紀錄說的是別的事。換一張比比看。' }); return; }
    // 每試錯兩次，就把一句沒有問題的話劃掉
    else if (++misses.current % 2 === 0) { setFine([...fine, claim]); setClaim(null); setSays({ hit, text: '這句話和紀錄一樣，沒有說錯，已經幫你劃掉了。換一句看看。' }); }
    else { setClaim(null); setSays({ hit, text: '這句話和紀錄沒有衝突。換一句看看。' }); }
    top.current?.scrollIntoView({ block: 'start', behavior: glide() });
  };
  return (
    <section className="sheet testify">
      <div className="witness">{!stance && <Face code={code} name={name} expr={expression} />}<p className="count">{name}說的話　{node.unmoved ? (left > 0 ? `能問他的有 ${all} 句，問了 ${solved.length} 句` : '你想問的都問完了') : left > 0 ? `說錯 ${all} 句，找到 ${solved.length} 句` : '說錯的都找到了'}</p></div>
      <div className="scroll"><div ref={top} />
        {!node.unmoved && <TowerReply speaker={node.speaker} solved={solved.length} total={all} />}
        {stance && <img className="stance" src={left === 0 && !node.unmoved ? stance.yield : stance.stand} alt="" />}
        <Mark of={node} /><h2 className="ask">{gentleText(node.prompt)}</h2>
        <h3><i>1</i>{node.unmoved ? '點一句你想問他的話' : '點一句你覺得說錯的話'}</h3>
        <div className="choices claims">{node.claims.map((c, i) => { const ok = solved.includes(i), no = fine.includes(i); return (
          <button key={i} type="button" className={`choice${ok ? ' right' : no ? ' struck' : i === claim ? ' on' : ''}`} aria-pressed={i === claim} disabled={left === 0 || ok || no} onClick={() => pick(i)}>{quoted(c.text)}{ok && <b>{node.unmoved ? '問過了' : '說錯了，已經找到'}</b>}{no && <b>沒有說錯</b>}</button>); })}</div>
        {left > 0 && <><h3 ref={records} className={claim === null ? 'wait' : ''}><i>2</i>{claim === null ? '再點一張和它對不上的紀錄' : '哪一張紀錄和這句話對不上？'}</h3>
          {claim !== null && <blockquote>{quoted(node.claims[claim]!.text)}</blockquote>}
          <div className="choices records">{node.evidence.map((e) => <button key={e.id} type="button" className={claim === null ? 'choice record wait' : 'choice record'} onClick={() => show(e.id)}><b className="name">{e.title}</b>{dotted(e.quote)}</button>)}</div></>}
      </div>
      {says && <p className="why" role="status">{says.hit && !node.unmoved && <ProofSeal speaker={node.speaker} />}{says.text}</p>}
      {left === 0 ? <button type="button" className="go" onClick={onDone}>接著聽下去</button> : back}
    </section>
  );
}

/** 排出先後：依序點選，排錯會指出從哪裡開始不對 */
function Order({ node, back, onDone }: { back: React.ReactNode; node: Extract<StoryNode, { type: 'order' }>; onDone: () => void }) {
  const items = useMemo(() => {
    const mixed = [...node.items];
    for (let i = mixed.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [mixed[i], mixed[k]] = [mixed[k]!, mixed[i]!]; }
    // 剛好排成正解時換掉頭兩項
    return mixed.every((x, i) => x === node.items[i]) ? [mixed[1]!, mixed[0]!, ...mixed.slice(2)] : mixed;
  }, [node]);
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const good = picked.findIndex((x, i) => x !== node.items[i]), done = checked && good < 0;
  return (
    <section className="sheet">
      <h2 className="ask">{gentleText(node.prompt)}</h2><p className="soft">{node.hint ?? '依照發生的先後點選，再點一次可以取消。'}</p>
      <div className="scroll choices">{items.map((x) => { const n = picked.indexOf(x); return (
        <button key={x} type="button" className={`choice ranked ${done ? 'right' : ''}`} disabled={done} onClick={() => { setChecked(false); setPicked((p) => (n < 0 ? [...p, x] : p.filter((y) => y !== x))); }}><i>{n < 0 ? '' : n + 1}</i>{gentleText(x)}</button>); })}</div>
      {checked && <p className="why" role="status">{done ? gentleText(node.explanation) : good === 0 ? '第一件就排錯了。想想看，哪一件事沒有發生，後面的事就都不會發生？' : `前 ${good} 件排對了，從第 ${good + 1} 件開始再想想。`}</p>}
      {!done && back}
      {done ? <button type="button" className="go" onClick={onDone}>就是這樣</button>
        : <button type="button" className="go" disabled={picked.length < items.length} onClick={() => setChecked(true)}>這樣排</button>}
    </section>
  );
}

const shuffled = (n: number): number[] => {
  const mixed = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [mixed[i], mixed[k]] = [mixed[k]!, mixed[i]!]; }
  return mixed;
};
/** 每一片的撕痕。相鄰兩片共用同一條邊，拼對了才會密合 */
function tornEdge(i: number, cols: number, total: number): string {
  const row = Math.floor(i / cols), col = i % cols, rows = total / cols, jag = (line: number, k: number) => (((line * 53 + k * 37) % 11) - 5) * 1.3;
  const cut = (line: number) => Array.from({ length: 9 }, (_, k) => [k * 12.5, line === 0 || line === rows ? 0 : jag(line, k)] as const);
  const side = (line: number) => Array.from({ length: 5 }, (_, k) => [line === 0 || line === cols ? 0 : jag(line + 20 + row * 3, k) * 0.8, k * 25] as const);
  const pt = (x: string, y: string) => `${x} ${y}`, off = (base: number, d: number, unit: string) => `calc(${base}% + ${d.toFixed(1)}${unit})`;
  return `polygon(${[
    ...cut(row).map(([x, d]) => pt(`${x}%`, off(0, d + 7, 'px'))), ...side(col + 1).slice(1, -1).map(([d, y]) => pt(off(100, d - 7, 'px'), `${y}%`)),
    ...cut(row + 1).reverse().map(([x, d]) => pt(`${x}%`, off(100, d - 7, 'px'))), ...side(col).slice(1, -1).reverse().map(([d, y]) => pt(off(0, d + 7, 'px'), `${y}%`)),
  ].join(', ')})`;
}
/** 把撕碎的信拼回去：點一片，再點它該放的位置。放對的會黏住，放錯的退回來 */
export function Mend({ node, back, onDone }: { back?: React.ReactNode; node: Extract<StoryNode, { type: 'mend' }>; onDone: () => void }) {
  const { pieces, cols } = node, [order] = useState(() => shuffled(pieces.length));
  const [placed, setPlaced] = useState<(number | null)[]>(() => pieces.map(() => null));
  const [fixed, setFixed] = useState<number[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  const [says, setSays] = useState<string | null>(null);
  const loose = order.filter((i) => !placed.includes(i)), done = fixed.length === pieces.length;
  const put = (slot: number) => {
    if (fixed.includes(slot)) return;
    setSays(null);
    if (held === null) { setHeld(placed[slot]!); setPlaced((p) => p.map((v, i) => (i === slot ? null : v))); return; }
    setPlaced((p) => p.map((v, i) => (i === slot ? held : v === held ? null : v)));
    setHeld(null);
  };
  const check = () => {
    const good = placed.flatMap((v, i) => (v === i ? [i] : []));
    setFixed(good); setPlaced(placed.map((v, i) => (v === i ? v : null)));
    if (good.length < pieces.length) setSays(good.length ? `有 ${good.length} 片拼對了。剩下的再讀讀看，上一片的話應該接哪一片？` : '撕開的邊都對不起來。先找找看，哪一片像是開頭？');
  };
  const scrap = (i: number) => <span className="scrap" style={{ clipPath: tornEdge(i, cols, pieces.length) }}>{pieces[i]}</span>;
  return (
    <section className="sheet mend">
      <h2 className="ask">{gentleText(node.prompt)}</h2>
      {!done && <p className="soft">點一片碎紙，再點它該放的位置。</p>}
      <div className="scroll">
        <div className={`slots two-${cols === 2}${done ? ' whole' : ''}`} aria-label={gentleText(node.title)}>{placed.map((v, i) => (
          <button key={i} type="button" disabled={fixed.includes(i)} className={fixed.includes(i) ? 'slot set' : 'slot'} onClick={() => put(i)} aria-label={v === null ? `第 ${i + 1} 個位置，空的` : `第 ${i + 1} 個位置：${pieces[v]}`}>{v === null ? <i>{i + 1}</i> : scrap(v)}</button>))}</div>
        {loose.length > 0 && <div className="loose">{loose.map((i) => (
          <button key={i} type="button" className={held === i ? 'held' : undefined} aria-pressed={held === i} onClick={() => { setSays(null); setHeld(held === i ? null : i); }}>{scrap(i)}</button>))}</div>}
      </div>
      {(says || done) && <p className="why" role="status">{done ? node.explanation : says}</p>}
      {done ? <button type="button" className="go" onClick={onDone}>拼好了</button>
        : <div className="row">{back}<button type="button" className="go" disabled={placed.includes(null)} onClick={check}>黏上去</button></div>}
    </section>
  );
}

/** 這個結局會放進行囊的東西 */
const gifts = (id: string, ending: string) => [...new Set(content.ending(id, ending)?.items ?? [])].flatMap((x) => itemById(x) ?? []);

/** 做到一半、離開後要從頭做起的節點；閱讀題有書籤，會留在同一題 */
const REDO: ReadonlySet<StoryNode['type']> = new Set(['testify', 'order', 'mend', 'recall', 'write']);

export function StoryPanel({ story, again, hear, onLeave, finder, at, until, holds, told, onAt, onAnswer, onBattle, onFlag, onGrade, onStop, onShut, onEnding }: {
  story: Script; /** 走完以後再走一次：不再送東西 */ again?: boolean | undefined; /** 暫緩故事：停在這一頁，之後從這裡接著讀 */ onLeave: () => void; /** 回來時要找誰、要去哪裡 */ finder: string; /** 這一篇有海語可以聽寫 */ hear: boolean;
  at: string; until?: string | undefined;
  /** 旗標是否成立，分岔時查詢 */
  holds: (flag: string) => boolean;
  /** 到目前為止讀過的內容 */
  told: () => Told[];
  /** 走到新的節點，供存檔記住位置；turns 是這一步經過的岔路 */
  onAt: (id: string, turns: readonly string[]) => void; onAnswer: (id: string, choice: number) => void;
  onBattle: (foe: string, next: string, turns: readonly string[], tune: Extract<StoryNode, { type: 'battle' }>['tune']) => void; onFlag: (flag: string) => void; onGrade: (grade: 3 | 5) => void; onStop: (turns: readonly string[]) => void; /** 在 close 那一頁把書闔上 */ onShut: () => void; onEnding: (id: string, dictate: boolean) => void;
}) {
  /** 主線每一幕開始前的前情，只在第一次開始時出現 */
  const grade = Number(/\d/.exec(story.id)?.[0] ?? 3);
  const act = actNote(story.id), [intro, setIntro] = useState(() => (told().length === 0 ? act?.before : undefined));
  /** 還沒存進存檔的岔路。和位置一起存，中途離開也不會重複記 */
  const turns = useRef<string[]>([]);
  const spend = () => turns.current.splice(0);
  const [past, setPast] = useState<Told[] | null>(null);
  const settle = (to: string) => { const s = land(story.nodes, to, until, holds); turns.current.push(...s.turns); return s.id; };
  const [id, setId] = useState(() => { turns.current = []; return settle(at); });
  /** 這一頁上讀過的旁白與對話。中途回來，照存檔把前面幾句排回去 */
  const [lines, setLines] = useState<readonly string[]>(() => { const t = told(); return t.at(-1)?.id === id ? stretchOf(t) : flows(story.nodes[id]) ? [id] : []; });
  /** 換了幾頁 */
  const leaf = useRef(0);
  const node = story.nodes[id]!, desk = useContext(DeskContext), remark = story.remark;
  const [pictures] = useState(() => new DialogueImages());
  useEffect(() => {
    if (!past) return pictures.schedule(upcoming(story, id, until));
    return undefined;
  }, [story, id, until, past, pictures]);
  useEffect(() => { if (node.type === 'battle') onBattle(node.foe, node.next, spend(), node.tune); else onAt(id, spend()); }, [id]);
  const go = (next: string, option?: number, read = lines) => {
    if (option !== undefined) turns.current.push(turnOf(next, option));
    const to = settle(next), on = flows(node);
    if (to === until) return onStop(spend());
    if (!on) leaf.current++;
    setLines(flows(story.nodes[to]) ? [...(on ? read : []), to] : on ? read : []); setId(to);
  };
  // 剛開口的第一句沒有前文可看
  const onBack = told().length > 1 ? () => { voice.stop(); setPast(told()); } : undefined;
  const back = onBack && <button type="button" className="quiet" onClick={onBack}>往回看</button>;
  /** 結局與闔書那兩頁本來就有離開的按鈕 */
  const leave = node.type !== 'ending' && node.type !== 'close' && node.type !== 'battle' && <Leave title="故事先停在這裡嗎？" stay="接著讀" onLeave={() => { voice.stop(); onLeave(); }}
    say={<><p>讀過的都會留著。想接著讀，{finder}，就會從這一頁開始。</p>{REDO.has(node.type) && <p className="soft">這一題還沒做完，回來時要重新做。</p>}</>} />;
  if (intro) return <>{leave}<section className="sheet low intro"><p className="count">前情提要</p><h2>{actTitle(story.id)}</h2><p>{intro}</p><button type="button" className="go" onClick={() => setIntro(undefined)}>開始</button></section></>;
  const page = show();
  return <>{!past && leave}{page}{past && <Retelling story={story} told={past} latest done="接著讀" onClose={() => setPast(null)} />}</>;
  function novel(foot?: React.ReactNode) {
    const rest = desk.pace === 'whole' && !foot ? ahead(story.nodes, id, until, holds) : [];
    /** 整段展開時讀到 rest 的第幾格，經過的岔路一起記下 */
    const reach = (n: number) => { const read = [...lines, ...rest.slice(0, n).map((r) => r.id)]; turns.current.push(...rest.slice(0, n).flatMap((r) => r.turns)); return read; };
    return <Novel key={leaf.current} story={story} lines={lines} rest={rest.map((r) => r.id)} foot={foot} onBack={told()[0]?.id !== lines[0] ? onBack : undefined}
      onReach={(i) => { const read = reach(i + 1); setLines(read); setId(read.at(-1)!); }}
      onNext={() => { const read = reach(rest.length); go((story.nodes[read.at(-1)!] as Flow).next, undefined, read); }} />;
  }
  function show() {
  switch (node.type) {
    case 'narration': case 'line': return novel();
    case 'tale': return <Page key={id} tale node={node} grade={grade} art={taleArt(story.id, id)} done="翻到下一頁" keep={`${story.id}/${id}`} onDone={() => { desk.mark(`${story.id}/${id}`, null); go(node.next); }} />;
    case 'passage': return <Reading key={id} grade={grade} back={back} keep={`${story.id}/${id}`} node={node} art={taleArt(story.id, id)} onAnswer={onAnswer} onDone={() => go(node.next)} />;
    case 'testify': return <Testimony key={id} back={back} node={node} story={story} onDone={() => go(node.next)} />;
    case 'recall': return node.show === 'lookout' ? <LookoutCall key={id} back={back} node={node} onDone={() => go(node.next)} /> : <Recall key={id} back={back} node={node} onDone={() => go(node.next)} />;
    case 'write': return <Write key={id} back={back} node={node} onDone={() => go(node.next)} />;
    case 'mend': return <Mend key={id} back={back} node={node} onDone={() => go(node.next)} />;
    case 'order': return <Order key={id} back={back} node={node} onDone={() => go(node.next)} />;
    case 'choice': {
      // 「三個辦法都試試」這類會回來的選擇：試過的打勾；全部試過就都能再選，不會卡住
      const tried = node.options.map((o) => (o.effects ?? []).some((e) => e.kind === 'flag' && holds(e.flag))), all = tried.every(Boolean);
      const ask = <><Mark of={node} prev={lines.length ? story.nodes[lines.at(-1)!] : undefined} /><h2 className="ask">{gentleText(node.prompt)}</h2>
        <div className="choices">{(node.table ? node.options.map((_, i) => i) : steady(`${story.id}/${id}`, node.options.length)).map((i) => ({ o: node.options[i]!, i })).map(({ o, i }) => (
          <button key={o.text} type="button" className="choice" disabled={tried[i] && !all && !node.table} onClick={() => { for (const e of o.effects ?? []) { if (e.kind === 'flag') onFlag(e.flag); if (e.kind === 'grade') onGrade(e.grade); } go(o.next, i); }}>{gentleText(o.text)}{tried[i] && (!all || node.table) && <b>看過了</b>}</button>
        ))}</div></>;
      return lines.length ? novel(ask) : <section className="sheet low">{ask}{back}</section>;
    }
    case 'close': {
      const art = taleArt(story.id, node.page ?? id);
      return <section className="sheet letter close"><p className="count">全書完</p><h2><Phrases text={gentleText(node.title)} /></h2>
        <div className="scroll">{art && <Plate src={art} />}<Entry text={node.entry} /></div>
        <button type="button" className="go" onClick={onShut}>把書闔上</button><button type="button" className="quiet" onClick={() => go(node.next)}>翻回桌邊</button></section>;
    }
    case 'ending': {
      const art = taleArt(story.id, id);
      return (
      <section className="sheet low ending"><p className="count">{story.quest || story.tale ? gentleText(story.title) : `${gentleText(story.title)}　完`}</p><h2><Phrases text={gentleText(node.title)} /></h2>
        <div className="scroll">{art && <Plate src={art} />}<Entry text={node.entry} />
        {remark && <Remark id={story.id} of={remark} />}
        {story.quest?.remembers && <p><b>想起來的人：{gentleText(story.quest.remembers.name)}</b><br />{gentleText(story.quest.remembers.note)}</p>}
        {!again && gifts(story.id, node.endingId).map((i) => <div key={i.id} className="gift"><ItemIcon item={i} alt="" /><p><b>得到{i.name}</b>{i.text}</p></div>)}
        {act && <p className="still"><b>還要再查</b>{act.still}</p>}
        {!again && cluesFrom(story.id).map((c) => <p key={c.id} className="soft">手札「線索」多了一條：{c.title}</p>)}</div>
        {hear && <button type="button" className="quiet" onClick={() => onEnding(node.endingId, true)}>先聽寫幾句海語</button>}
        <button type="button" className="go" onClick={() => onEnding(node.endingId, false)}>{story.quest || story.tale ? '完成' : '繼續'}</button></section>
      );
    }
    default: return null;
  }
  }
}
