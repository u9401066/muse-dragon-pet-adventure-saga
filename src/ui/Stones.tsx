/** 名字石：讀石頭的故事，把四片石頭從最早排到最晚（docs/word-stones.md）。不計時、不扣東西，想走就走 */
import { useEffect, useState } from 'react';
import type { Stone } from '../content/schema.ts';
import { choicesOf, pieced, scattered, settled, STYLES } from '../engine/stones.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { sound } from './audio.ts';
import { stones } from './content.ts';
import liFont from './fonts/moe-li.ttf';
import { Leave } from './Leave.tsx';
import { type Ready, useOldFont } from './old-font.ts';
import { AskReal } from './truth/doors.tsx';
import { voice } from './voice.ts';
import shards from '../../assets/ui/stone-shards.webp';
const rock = { '--rock': 'url(' + shards + ')' } as React.CSSProperties;

/** 教育部隸書不能縮小，整套有 5 MB，看到東方的石頭才下載 */
let li: Promise<boolean> | undefined;
const loadLi = () => (li ??= new FontFace('Moe Li', `url(${JSON.stringify(liFont)})`).load().then((f) => { document.fonts.add(f); return true; }, () => { li = undefined; return false; }));
function useLi(east: boolean): Ready {
  const [ready, set] = useState<Ready>(east ? 'wait' : 'ok');
  useEffect(() => { let on = true; if (east) void loadLi().then((ok) => { if (on) set(ok ? 'ok' : 'none'); }); return () => { on = false; }; }, [east]);
  return ready;
}
/** 最早的那一片：東方是篆書，西方是盧恩 */
const FIRST = { east: 'Seal Game', sea: 'Rune Game' } as const;
/** 一片石頭上的字。篆書、隸書、盧恩還沒載好時先空著，載不到就只看說明 */
const Carved = ({ stone, at, li: ready }: { stone: Stone; at: number; li: Ready }) => {
  const first = useOldFont(at === 0 ? FIRST[stone.line] : null, stone.forms[at]!), state = at === 0 ? first : stone.line === 'east' && at === 1 ? ready : 'ok';
  return <span className={`carved ${stone.line}${at}`} aria-hidden="true">{state === 'ok' ? stone.forms[at] : state === 'wait' ? '…' : '？'}</span>;
};
/** 排好的一整排 */
function Row({ stone, li: ready }: { stone: Stone; li: Ready }) {
  return <ol className="stonerow" style={rock} aria-label="從最早到最晚">{STYLES[stone.line].map(([name, look], i) => <li key={name}><Carved stone={stone} at={i} li={ready} /><b>{name}</b><small>{look}</small></li>)}</ol>;
}
const Note = ({ stone }: { stone: Stone }) => <aside className="remark"><small>手札小註</small><b>{stone.note.title}</b><p>{stone.note.text}</p>
  {stone.en && <p><button type="button" className="seaword" onClick={() => voice.say({ key: '', en: stone.en!, speaker: '' })}><span><b lang="en">{stone.en}</b>　{stone.word}</span></button></p>}<AskReal urls={stone.note.sources} /></aside>;
const Told = ({ stone }: { stone: Stone }) => <>{stone.text.split('\n\n').map((p) => <p key={p} className="sample">{p}</p>)}</>;

export function StoneSheet({ stone, save, act, onClose }: { stone: Stone; save: SaveData; act: (a: GameAction) => unknown; onClose: () => void }) {
  const [known] = useState(save.progress.flags.includes(pieced(stone.id))), [placed, setPlaced] = useState<number[]>([]), [misses, setMisses] = useState(0), [say, setSay] = useState('');
  const [step, setStep] = useState<'sort' | 'ask' | 'done'>(known ? 'done' : 'sort'), [struck, strike] = useState<number[]>([]);
  const ready = useLi(stone.line === 'east'), first = useOldFont(FIRST[stone.line], stone.forms[0]!), looks = STYLES[stone.line], order = scattered(stone.id), done = step === 'done';
  const finish = () => { if (!known) act({ type: 'flag', flag: pieced(stone.id) }); sound.play('right'); setSay(''); setStep('done'); };
  const sorted = () => { if (!stone.ask) return finish(); sound.play('right'); setSay(''); setStep('ask'); };
  const check = () => {
    const good = settled(placed);
    if (good === 4) return sorted();
    sound.play('wrong'); setMisses(misses + 1); setPlaced(placed.slice(0, good));
    setSay(`${good ? `前面 ${good} 片放對了，後面的先拿下來。` : '最早的那一片還不對。'}${stone.hint}`);
  };
  const pick = (i: number) => {
    if (i === stone.ask!.answer) return finish();
    sound.play('wrong'); strike([...struck, i]); setSay('再回去讀一次故事，答案寫在裡面。');
  };
  return <>{!done && <Leave onLeave={onClose} />}<section className="sheet stones">
    <h2>{stone.title}</h2>
    <div className="scroll">
      {!done && <><Told stone={stone} /><hr /></>}
      {step === 'sort' && <>
        <p className="ask-text">讀完故事，把四片石頭從最早排到最晚。</p>
        <div className="slots" style={rock} role="group" aria-label="排好的石頭，點一下可以拿下來">{[0, 1, 2, 3].map((i) => { const p = placed[i]; return <button key={i} type="button" className="slot" disabled={p === undefined}
          aria-label={p === undefined ? `第 ${i + 1} 格，空的` : `第 ${i + 1} 格：${looks[p]![1]}`} onClick={() => setPlaced(placed.filter((q) => q !== p))}>
          {p === undefined ? <i>{i === 0 ? '最早' : i === 3 ? '最晚' : i + 1}</i> : <Carved stone={stone} at={p} li={ready} />}</button>; })}</div>
        <div className="shards" style={rock}>{order.map((p) => <button key={p} type="button" className="shard" disabled={placed.includes(p)} onClick={() => { sound.play('tap'); setPlaced([...placed, p]); }}>
          <Carved stone={stone} at={p} li={ready} /><small>{looks[p]![1]}</small></button>)}</div>
        {(ready === 'none' || first === 'none') && <p className="soft">有一片的字沒有載下來。看下面的說明，一樣排得出來。</p>}</>}
      {step === 'ask' && <><Row stone={stone} li={ready} /><p className="ask-text">{stone.ask!.prompt}</p>
        {stone.ask!.table && <p className="runes" role="group" aria-label="對照表">{stone.ask!.table.map(([r, l]) => <span key={r}><b>{r}</b>{l}</span>)}</p>}
        <div className="choices">{choicesOf(stone).map((i) => { const o = stone.ask!.options[i]!; return <button key={o} type="button" className="choice" disabled={struck.includes(i)} onClick={() => pick(i)}>{o}</button>; })}</div></>}
      {done && <><Row stone={stone} li={ready} />{!known && stone.ask && <p className="sample">{stone.ask.why}</p>}<Note stone={stone} />
        {known && <details className="done"><summary><b>再讀一次石頭的故事</b></summary><Told stone={stone} /></details>}</>}
      {say && <p className="why" role="status">{say}</p>}
    </div>
    {step === 'sort' && <div className="row">{misses > 1 && <button type="button" className="quiet" onClick={() => { setPlaced([0, 1, 2, 3]); sorted(); }}>幫我排好</button>}
      <button type="button" className="go" disabled={placed.length < 4} onClick={check}>排好了</button></div>}
    {done && <button type="button" data-back className="go" onClick={onClose}>{known ? '回去走走' : '收進手札'}</button>}
  </section></>;
}

/** 手札「見聞」：排好的名字石 */
export function StoneShelf({ flags }: { flags: readonly string[] }) {
  const had = stones.filter((s) => flags.includes(pieced(s.id))), [open, setOpen] = useState<string | null>(null), ready = useLi(had.some((s) => s.id === open && s.line === 'east'));
  if (!had.length) return null;
  return <details className="stoneshelf"><summary>名字石</summary>
    <p className="soft">排好了 {had.length} 塊，各地一共有 {stones.length} 塊。盧恩照古英文的拼法寫，給你看當時的樣子。</p>
    {had.map((s) => <div key={s.id}><button type="button" className="found" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}><span><b>{s.word}{s.en && `　${s.en}`}</b><small>{s.title}</small></span></button>
      {open === s.id && <><Row stone={s} li={ready} /><Note stone={s} /></>}</div>)}
  </details>;
}
