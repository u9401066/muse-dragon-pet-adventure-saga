/**
 * 動手題的六種作答畫面（docs/practice.md「動手題」）。每一種都只負責把手上的作答寫成一段文字交出去，
 * 還沒做完時交 null；對錯由 engine/hands.ts 的 judge 判定。
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { Hand } from '../engine/hands-core.ts';
import { voice } from './voice.ts';

type Of<K extends Hand['kind']> = Extract<Hand, { kind: K }>;
interface Props<K extends Hand['kind']> { h: Of<K>; /** 已經送出，不能再改 */ done: boolean; onChange: (text: string | null) => void }

/** 送出以前隨時回報目前的作答 */
const useDraft = (text: string | null, onChange: (text: string | null) => void) => useEffect(() => onChange(text), [text]);

export function Hands({ h, voiced, ...rest }: { h: Hand; /** 設定裡開著配音 */ voiced: boolean; done: boolean; onChange: (text: string | null) => void }) {
  switch (h.kind) {
    case 'number': return <Keypad h={h} {...rest} />;
    case 'line': return <NumberLine h={h} {...rest} />;
    case 'typo': return <Typos h={h} {...rest} />;
    case 'tiles': return <Tiles h={h} voiced={voiced} {...rest} />;
    case 'order': return <Ranking h={h} {...rest} />;
    case 'match': return <Match h={h} {...rest} />;
  }
}

/** 自己畫的數字鍵盤，手機不會跳出鍵盤；電腦可以直接打字 */
function Keypad({ h, done, onChange }: Props<'number'>) {
  const names = h.form === 'plain' ? ['答案'] : h.form === 'fraction' ? ['分子', '分母'] : ['整數', '分子', '分母'];
  const [cells, setCells] = useState<string[]>(names.map(() => '')), [at, setAt] = useState(h.form === 'mixed' ? 1 : 0), [minus, setMinus] = useState(false);
  const [top, bottom] = cells.slice(-2) as [string, string], whole = h.form === 'mixed' ? cells[0]! : '';
  const text = h.form === 'plain' ? cells[0]! : top && bottom ? `${whole ? `${whole} ` : ''}${top}/${bottom}` : whole && !top && !bottom ? whole : '';
  useDraft(/^0+$|\.$|\/0+$/.test(text) && text !== '0' || !text ? null : minus ? `-${text}` : text, onChange);
  const press = (key: string) => {
    if (done) return;
    setCells((all) => all.map((c, i) => {
      if (i !== at) return c;
      if (key === '擦掉') return c.slice(0, -1);
      if (key === '.') return h.form !== 'plain' || c.includes('.') ? c : `${c || '0'}.`;
      return c.length >= (h.form === 'plain' ? 8 : 4) ? c : c === '0' ? key : c + key;
    }));
  };
  const sign = () => { if (!done) setMinus((x) => !x); };
  const last = useRef(press), flip = useRef(sign); last.current = press; flip.current = sign;
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.key === '-' && h.signed) { e.preventDefault(); flip.current(); return; } const key = e.key === 'Backspace' ? '擦掉' : /^[0-9.]$/.test(e.key) ? e.key : ''; if (!key) { if (e.key === '/' && names.length > 1) setAt(names.length - 1); return; } e.preventDefault(); last.current(key); };
    window.addEventListener('keydown', down); return () => window.removeEventListener('keydown', down);
  }, []);
  const cell = (i: number) => <button key={i} type="button" className="hand-cell" aria-pressed={!done && names.length > 1 && i === at} aria-label={`${names[i]}：${cells[i] || '還沒填'}`} disabled={done} onClick={() => setAt(i)}>{cells[i] || '　'}</button>;
  return (
    <>
      <div className="hand-number" role="group" aria-label="你的答案">
        {h.signed && <button type="button" className="hand-cell sign" aria-pressed={minus} aria-label={minus ? '負號：有' : '負號：沒有'} disabled={done} onClick={sign}>{minus ? '−' : '　'}</button>}
        {h.form === 'mixed' && cell(0)}{h.form === 'plain' ? cell(0) : <span className="hand-frac">{cell(names.length - 2)}<i />{cell(names.length - 1)}</span>}{h.unit && <b>{h.unit}</b>}</div>
      {!done && h.signed && <p className="soft">答案是負的，就點最左邊那一格寫上負號，再點一次會拿掉。</p>}
      {!done && h.form !== 'plain' && <p className="soft">點格子換著填。{h.form === 'mixed' ? '答案比 1 大的時候，前面可以寫整數，也可以空著。' : ''}</p>}
      {!done && <div className="hand-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', h.form === 'plain' ? '.' : '', '0', '擦掉'].map((k, i) => (k ? <button key={k} type="button" className={k === '擦掉' ? 'undo' : ''} aria-label={k === '.' ? '小數點' : k} onClick={() => press(k)}>{k}</button> : <span key={i} />))}</div>}
    </>
  );
}

/** 數線：點哪裡就吸到最近的刻度，也可以一格一格移 */
function NumberLine({ h, done, onChange }: Props<'line'>) {
  const [at, setAt] = useState<number | null>(null), rail = useRef<HTMLDivElement>(null), right = Number(h.accept[0]);
  useDraft(at === null ? null : `${at}`, onChange);
  const go = (to: number) => { if (!done) setAt(Math.max(0, Math.min(h.n, to))); }, step = (by: number) => go(at === null ? 0 : at + by);
  const drop = (e: PointerEvent) => { const box = rail.current!.getBoundingClientRect(); go(Math.round((e.clientX - box.left) / box.width * h.n)); };
  const where = (i: number) => ({ left: `${i / h.n * 100}%` }), marks = new Map(h.labels);
  return (
    <>
      <div className="hand-line" role="slider" tabIndex={0} aria-label={`數線，從 ${h.labels[0]![1]} 到 ${h.labels.at(-1)![1]}，平分成 ${h.n} 小格`} aria-valuemin={0} aria-valuemax={h.n} aria-valuenow={at ?? 0} aria-valuetext={at === null ? '還沒點' : `從左邊數來第 ${at} 小格`} aria-disabled={done}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drop(e); }} onPointerMove={(e) => { if (e.buttons) drop(e); }}
        onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); step(by); } }}>
        <div ref={rail}>
          {Array.from({ length: h.n + 1 }, (_, i) => <i key={i} className={marks.has(i) ? 'big' : ''} style={where(i)}>{marks.has(i) && <span>{marks.get(i)}</span>}</i>)}
          {at !== null && <b className={done ? (at === right ? 'right' : 'wrong') : ''} style={where(at)} />}
          {done && at !== right && <b className="right" style={where(right)} />}
        </div>
      </div>
      {!done && <div className="row"><button type="button" className="quiet" onClick={() => step(-1)}>往左一格</button><button type="button" className="quiet" onClick={() => step(1)}>往右一格</button></div>}
    </>
  );
}

function Typos({ h, done, onChange }: Props<'typo'>) {
  const [picked, setPicked] = useState<number[]>([]), bad = h.accept[0]!.split(',').map(Number);
  useDraft(picked.length === 0 || h.many > 0 && picked.length < h.many ? null : [...picked].sort((a, b) => a - b).join(), onChange);
  // 說好有幾個，多點一個就放掉最早點的
  const pick = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(h.many ? -h.many : 0)));
  return <p className="hand-typo">{[...h.text].map((c, i) => (/[，。？！、；：]/.test(c) ? <span key={i}>{c}</span>
    : <button key={i} type="button" aria-pressed={picked.includes(i)} disabled={done} className={done ? (bad.includes(i) ? 'right' : picked.includes(i) ? 'wrong' : '') : ''} onClick={() => pick(i)}>{c}</button>))}</p>;
}

/** 詞語磚與字母磚。點上面排好的磚就收回去 */
function Tiles({ h, voiced, done, onChange }: Props<'tiles'> & { voiced: boolean }) {
  const [picked, setPicked] = useState<number[]>([]), need = h.slots ?? h.tiles.length, lang = h.hear || h.gap ? 'en' : undefined;
  useDraft(picked.length === need ? picked.map((i) => h.tiles[i]).join(h.gap) : null, onChange);
  return (
    <>
      {h.hear && <Listen word={h.hear} id={h.id} hint={h.hint!} letters={need} twin={!!h.twin} on={voiced} done={done} />}
      {h.hear ? <p className="hand-built letters" lang="en" role="status" aria-label={`拼好的：${picked.map((i) => h.tiles[i]).join(' ') || '還沒有'}`}>{Array.from({ length: need }, (_, i) => <i key={i}>{h.tiles[picked[i]!] ?? ''}</i>)}</p> : <p className="hand-built" lang={lang} role="group" aria-label="排好的">
        {picked.map((i) => <button key={i} type="button" data-tap="back" disabled={done} aria-label={`收回 ${h.tiles[i]}`} onClick={() => setPicked(picked.filter((x) => x !== i))}>{h.tiles[i]}</button>)}
        {h.slots ? Array.from({ length: need - picked.length }, (_, i) => <i key={i} />) : null}{h.end && <span>{h.end}</span>}</p>}
      {!done && <div className="hand-tiles" lang={lang}>{h.tiles.map((t, i) => <button key={i} type="button" disabled={picked.includes(i) || picked.length >= need} onClick={() => setPicked([...picked, i])}>{t}</button>)}
        {h.hear && <button type="button" className="undo" lang="zh-Hant" disabled={picked.length === 0} onClick={() => setPicked(picked.slice(0, -1))}>擦掉</button>}</div>}
      {!done && <p className="soft">{h.slots ? `要用 ${need} 個，會有剩下的。` : '每一個都要用到。'}{!h.hear && '點上面排好的，就會放回來。'}</p>}
    </>
  );
}
/** 念得出來就先用聽的；關掉配音或裝置念不出來時，直接看中文和第一個字母 */
function Listen({ word, id, hint, letters, twin, on, done }: { word: string; id: string; hint: string; letters: number; twin: boolean; on: boolean; done: boolean }) {
  const line = useMemo(() => ({ key: id, en: word, speaker: 'narrator' }), [id]), can = on && voice.reads(line), [read, setRead] = useState(false);
  useEffect(() => { if (can) voice.say(line); return () => voice.stop(); }, [line]);
  return (
    <>
      <p className="hand-hint">{!can || read || twin || done ? hint : `${letters} 個字母`}</p>
      {can && <div className="row hear"><button type="button" className="quiet small" onClick={() => voice.say(line)}>聽一聽</button><button type="button" className="quiet small" onClick={() => voice.say(line, true)}>慢慢聽</button>{!read && !twin && !done && <button type="button" className="quiet small" onClick={() => setRead(true)}>看中文</button>}</div>}
    </>
  );
}

function Ranking({ h, done, onChange }: Props<'order'>) {
  const [picked, setPicked] = useState<number[]>([]), right = h.accept[0]!.split(',').map(Number);
  useDraft(picked.length === h.items.length ? picked.join() : null, onChange);
  return (
    <>
      {!done && <p className="soft">從第一個開始點，再點一次可以取消。</p>}
      <div className="choices">{h.items.map((x, i) => { const n = picked.indexOf(i); return (
        <button key={x} type="button" className={`choice ranked ${done ? (right[n] === i ? 'right' : 'wrong') : ''}`} aria-label={`${n < 0 ? '還沒排' : `第 ${n + 1} 個`}：${x}`} disabled={done} onClick={() => setPicked(n < 0 ? [...picked, i] : picked.filter((y) => y !== i))}><i>{n < 0 ? '' : n + 1}</i>{x}</button>); })}</div>
    </>
  );
}

/** 配對：字少的那一欄放在上面當名牌，掛到下面那一欄。先點哪一邊都可以 */
function Match({ h, done, onChange }: Props<'match'>) {
  const size = (list: readonly string[]) => Math.max(...list.map((x) => x.length)), flip = size(h.right) < size(h.left), tags = flip ? h.right : h.left, rows = flip ? h.left : h.right;
  /** 每一列掛著第幾張名牌 */
  const [on, setOn] = useState<(number | null)[]>(rows.map(() => null)), [hold, setHold] = useState<{ tag?: number; row?: number }>({});
  const full = on.every((x) => x !== null), right = h.accept[0]!.split(',').map(Number);
  useDraft(full ? (flip ? on : tags.map((_, t) => on.indexOf(t))).join() : null, onChange);
  const hang = (tag: number, row: number) => { setOn(on.map((x, i) => (i === row ? tag : x === tag ? null : x))); setHold({}); };
  const good = (row: number) => (flip ? right[row] === on[row] : right[on[row]!] === row);
  return (
    <>
      {!done && <p className="soft">點一張名牌，再點它要配的那一格。配錯了可以重新配。</p>}
      {!done && <div className="hand-tiles" role="group" aria-label="名牌">{tags.map((t, i) => <button key={t} type="button" aria-pressed={hold.tag === i} aria-label={on.includes(i) ? `${t}，已經配好` : t} className={on.includes(i) ? 'used' : ''} onClick={() => (hold.row !== undefined ? hang(i, hold.row) : setHold(hold.tag === i ? {} : { tag: i }))}>{t}</button>)}</div>}
      <div className="choices">{rows.map((x, i) => <button key={x} type="button" aria-pressed={hold.row === i} className={`choice hand-row ${done ? (good(i) ? 'right' : 'wrong') : ''}`} disabled={done}
        onClick={() => (hold.tag !== undefined ? hang(hold.tag, i) : on[i] !== null ? setOn(on.map((y, k) => (k === i ? null : y))) : setHold(hold.row === i ? {} : { row: i }))}><em>{on[i] === null ? '？' : tags[on[i]!]}</em><span>{x}</span></button>)}</div>
    </>
  );
}
