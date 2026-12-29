/** 電子小說：整個故事排成一本書（docs/ebook.md）。內容直接來自劇本，走到哪一節才下載那一區 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import novelJson from '../../content/novel.json';
import type { StoryNode } from '../../content/schema.ts';
import { lay, quoted, words, type Leaf, type Para, type Volume } from '../../engine/novel.ts';
import { named, petName, UNNAMED } from '../../engine/names.ts';
import { nested } from '../../engine/quotes.ts';
import { retell } from '../../engine/retell.ts';
import { gentle } from '../../../assets/gentle/mode.ts';
import { gentleName, gentleText } from '../../../assets/gentle/display.ts';
import type { SaveData } from '../../save/types.ts';
import { taleArt } from '../art.ts';
import { foeById, plateOf, scriptOf, type Script } from '../content.ts';
import { SIZES } from '../desk.ts';
import { GAME } from '../game.ts';
import { needPacks } from '../packs.ts';
import { Plate } from '../Plate.tsx';
import { Unsent } from '../Renewed.tsx';
import { VOLUME } from '../saga.ts';
import { keepPlace, place, type Place } from './shelf.ts';

const BOOK = novelJson as unknown as Volume[];
/** 主線接主線，外傳接外傳：翻頁不會從主線跳進外傳 */
const LINES = (['main', 'side'] as const).map((k) => BOOK.flatMap((v) => v[k].flatMap((s) => s.leaves.map((leaf) => ({ leaf, section: s, volume: v.volume, side: k === 'side' })))));
type Spot = (typeof LINES)[number][number];
const spotOf = (id: string): Spot | undefined => LINES.flat().find((s) => s.leaf.id === id);
const show = (text: string) => nested(gentle() ? gentleText(text) : text);
const NTH = ['一', '二', '三', '四', '五'];
const paras = (text: string) => text.split('\n\n').map((p, i) => <p key={i} className={p.includes('\n') ? 'verse' : undefined}>{p}</p>);

function Bit({ p, story, names }: { p: Para; story: Script; names: { name: string; dragon: string } }) {
  const text = 'text' in p ? named(show(p.text), names) : '';
  switch (p.kind) {
    case 'tells': return <p className={text.includes('\n') ? 'verse' : undefined}>{text}</p>;
    case 'says': return <p className="says">{!p.on && <b>{plateOf(p.who, story, p.id, names.dragon)}</b>}{quoted(text)}</p>;
    case 'you': return <p className="says you"><b>你</b>{text}</p>;
    case 'did': return <p className="did">——{text}</p>;
    case 'tale': return <article className="told"><h3>{show(p.title)}</h3>{paras(text)}</article>;
    case 'paper': return <blockquote><h4>{show(p.title)}</h4>{paras(text)}</blockquote>;
    case 'lines': return <blockquote><ol>{p.lines.map((l) => <li key={l}>{show(l)}</li>)}</ol></blockquote>;
    case 'word': return <p className="word">{text}</p>;
    case 'mark': return <p className="when">{p.of === 'tried' ? '以下是大家試排的' : '以下是當年真的發生過的事'}</p>;
    case 'diary': return <aside><h4>手札　{show(p.title)}</h4><p>{text}</p></aside>;
    case 'name': {
      const foe = foeById(p.foe), verse = p.verse ?? foe.inscription;
      return <div className="found"><p className="word">{verse.match(/.{1,8}/gu)!.map((l) => <span key={l}>{l}</span>)}</p>
        <p>{show(p.part ?? `你把${gentle() ? gentleName(foe.id, foe.name) : foe.name}的名字念完整了。${foe.restored}`)}</p></div>;
    }
  }
}

/** 校對用：岔路口其他的選項，與這一篇裡沒走到的段落 */
const options = (n: StoryNode | undefined, taken: string): string[] => (n?.type === 'choice' ? n.options.filter((o) => o.text !== taken).map((o) => `${o.text} → ${o.next}`) : []);
function Unseen({ story, seen, names }: { story: Script; seen: ReadonlySet<string>; names: { name: string; dragon: string } }) {
  const rest = Object.entries(story.nodes).filter(([id, n]) => !seen.has(id) && n.type !== 'branch');
  return rest.length > 0 && <details className="unseen"><summary>這條路沒有走到的 {rest.length} 段</summary>
    {rest.map(([id, n]) => <p key={id}><code>{id}</code>{n.type === 'line' ? `${plateOf(n.speaker, story, id, names.dragon)}：` : ''}{'text' in n ? named(n.text, names) : 'prompt' in n ? n.prompt : 'title' in n ? n.title : n.type}</p>)}</details>;
}

function Page({ leaf, mine, names, proof }: { leaf: Leaf; mine: SaveData['progress']['story'][string] | undefined; names: { name: string; dragon: string }; proof: boolean }) {
  const story = scriptOf(leaf.id), [copied, setCopied] = useState('');
  const { body, seen } = useMemo(() => {
    const told = retell(story, mine ?? { beat: story.beats.length, at: null, ending: leaf.ending, turns: leaf.turns });
    return { body: lay(told), seen: new Set(told.map((t) => t.id)) };
  }, [story, mine]);
  const copy = (id: string) => { const at = `${leaf.id}/${id}`; void navigator.clipboard?.writeText(at).catch(() => { /* 不給複製就只顯示 */ }); setCopied(id); };
  const drawn = new Set<string>();
  return <>{proof && <p className="proof"><code>{leaf.id}</code>　{words(body).toLocaleString()} 字，按編號可以複製</p>}
    {body.map((p, i) => {
      const art = drawn.has(p.id) ? undefined : taleArt(leaf.id, p.id);
      drawn.add(p.id);
      return <Fragment key={i}>{art && <Plate src={art} />}
        {proof && <button type="button" className="tag" onClick={() => copy(p.id)}>{p.id}{copied === p.id ? '　已複製' : ''}</button>}
        <Bit p={p} story={story} names={names} />
        {proof && (p.kind === 'you' || p.kind === 'did') && options(story.nodes[p.id], p.text).map((o) => <p key={o} className="other">也可以：{o}</p>)}</Fragment>;
    })}
    {proof && <Unseen story={story} seen={seen} names={names} />}</>;
}

function Contents({ at, side, onSide, onOpen }: { at: string | null; side: boolean; onSide: (side: boolean) => void; onOpen: (id: string) => void }) {
  const here = at ? spotOf(at) : undefined;
  return <>
    <div className="tabs" role="tablist">{([[false, '正文'], [true, '外傳']] as const).map(([v, t]) =>
      <button key={t} type="button" role="tab" aria-selected={side === v} className={side === v ? 'on' : ''} onClick={() => onSide(v)}>{t}</button>)}</div>
    {here && <button type="button" className="go" onClick={() => onOpen(at!)}>接著讀〈{show(here.leaf.title)}〉</button>}
    {side && <p className="soft">外傳是路上遇到的人和他們的事，可以挑著讀，不照順序也沒關係。</p>}
    {BOOK.map((v) => {
      const list = side ? v.side : v.main;
      return list.length > 0 && <section key={v.volume}><h3>第{NTH[v.volume - 3]}卷　{VOLUME[v.volume]}</h3>
        {list.map((s) => <details key={s.sub + s.title} open={here?.section === s || undefined}>
          <summary><b>{s.title}</b>{!side && <small>{s.sub}</small>}{side && <small>{s.leaves.length} 篇</small>}</summary>
          <ol>{s.leaves.map((l) => <li key={l.id}><button type="button" className={l.id === at ? 'here' : ''} onClick={() => onOpen(l.id)}>{show(l.title)}</button></li>)}</ol></details>)}
      </section>;
    })}</>;
}

/** save：讀完全書的那一本存檔，照他走過的路排；沒有就走書裡的那一條 */
export default function Reader({ save, onClose }: { save: SaveData | null; onClose: () => void }) {
  const [spot, move] = useState<Place>(place), [open, setOpen] = useState(false), [side, setSide] = useState(() => !!(spot.at && spotOf(spot.at)?.side));
  const [state, setState] = useState<'wait' | 'ready' | { lost: unknown }>('wait'), [again, retry] = useState(0);
  const box = useRef<HTMLDivElement>(null), spotNow = useRef(spot);
  const go = (next: Partial<Place>) => { spotNow.current = { ...spotNow.current, ...next }; keepPlace(spotNow.current); move(spotNow.current); };
  const now = open && spot.at ? spotOf(spot.at) : undefined, line = now ? LINES[now.side ? 1 : 0]! : [], i = now ? line.indexOf(now) : -1;
  const names = { name: save?.player.name || UNNAMED.player, dragon: petName(save?.dragon) };
  const turn = (id: string) => { setState('wait'); setOpen(true); setSide(!!spotOf(id)?.side); go(id === spotNow.current.at ? {} : { at: id, down: 0 }); };

  useEffect(() => {
    if (!now) return;
    let live = true;
    needPacks([now.leaf.pack]).then(() => { if (live) setState('ready'); }, (e: unknown) => { if (live) setState({ lost: e }); });
    // 下一節先拿好，翻頁不用等
    const next = line[i + 1];
    if (next && next.leaf.pack !== now.leaf.pack) void needPacks([next.leaf.pack]).catch(() => { /* 翻到時會再試 */ });
    return () => { live = false; };
  }, [now, again]);
  // 回到上次停下的地方。插圖還沒到時版面已經留好位置
  useLayoutEffect(() => { const el = box.current; if (el) el.scrollTop = now && state === 'ready' ? spotNow.current.down * (el.scrollHeight - el.clientHeight) : 0; }, [now, state, spot.size]);

  const link = (to: Spot | undefined, text: string): ReactNode => <button type="button" className="quiet" disabled={!to} onClick={() => to && turn(to.leaf.id)}>{text}</button>;
  return <section className="sheet ebook" data-text={spot.size} data-print={now && now.volume >= 5 ? '' : undefined} aria-label="電子小說">
    <header><button type="button" data-back className="quiet" onClick={now ? () => setOpen(false) : onClose}>{now ? '目錄' : '闔上'}</button>
      <h2>{now ? (now.side ? `外傳　${now.section.title}` : now.section.title) : GAME.name}</h2></header>
    <div className="scroll" ref={box} tabIndex={0} onScroll={(e) => {
      const el = e.currentTarget, far = el.scrollHeight - el.clientHeight;
      if (now && state === 'ready' && far > 0) { spotNow.current = { ...spotNow.current, down: el.scrollTop / far }; keepPlace(spotNow.current); }
    }}>
      {!now ? <><Contents at={spot.at} side={side} onSide={setSide} onOpen={turn} />
        <fieldset><legend>字的大小</legend>{SIZES.map(([v, t]) => <label key={v}><input type="radio" name="novel-size" checked={spot.size === v} onChange={() => go({ size: v })} />{t}</label>)}</fieldset>
        <fieldset><legend>段落編號</legend>{([[false, '不顯示'], [true, '顯示']] as const).map(([v, t]) => <label key={t}><input type="radio" name="novel-proof" checked={spot.proof === v} onChange={() => go({ proof: v })} />{t}</label>)}</fieldset>
        <p className="soft">校對時打開，每一段前面會有編號，也看得到沒有走到的其他選項。</p></>
        : <><h1>{show(now.leaf.title)}</h1>
          {state === 'ready' ? <Page key={now.leaf.id} leaf={now.leaf} mine={save?.progress.story[now.leaf.id]?.ending ? save.progress.story[now.leaf.id] : undefined} names={names} proof={spot.proof} />
            : state === 'wait' ? <p className="soft">翻開書頁……</p>
              : <Unsent why={state.lost} what="這一節還沒送到。" onRetry={() => { setState('wait'); retry(again + 1); }} />}</>}
    </div>
    {now && <footer className="row">{link(line[i - 1], '上一節')}{link(line[i + 1], '下一節')}</footer>}
  </section>;
}
