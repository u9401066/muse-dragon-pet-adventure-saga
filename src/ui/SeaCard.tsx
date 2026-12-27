/** 對話底下的海語字卡：一次一個字，按了才翻開它在的那一句（docs/english-voice.md〈慢慢加〉） */
import { useContext, useEffect, useRef, useState } from 'react';
import type { SaveData } from '../save/types.ts';
import { type SeaWord, wordAt, wordsMet } from './content.ts';
import { Speech, voice } from './voice.ts';

/** 五年級起直接看到整句 */
const WHOLE = 5;
const say = (w: SeaWord, whole: boolean) => { const s = { key: whole ? w.key : '', en: whole ? w.en : w.word, speaker: w.speaker }; if (voice.reads(s)) voice.say(s); };

/** 把字標在句子裡 */
function Line({ w }: { w: SeaWord }) {
  const hit = new RegExp(`(^|[^\\w-])${w.word}(?![\\w-])`).exec(w.en), at = hit ? hit.index + hit[1]!.length : -1;
  return <q lang="en">{at < 0 ? w.en : <>{w.en.slice(0, at)}<b>{w.word}</b>{w.en.slice(at + w.word.length)}</>}</q>;
}

export function SeaCard({ of }: { of: SeaWord }) {
  const { on, sea } = useContext(Speech), whole = sea === 'more' || of.grade >= WHOLE, [open, setOpen] = useState(false), box = useRef<HTMLButtonElement>(null);
  // 翻開後多了一行，捲到看得見
  useEffect(() => { if (open) box.current?.scrollIntoView({ block: 'nearest' }); }, [open]);
  return <button ref={box} type="button" className="seaword" aria-label={`海語：${of.word}，${of.gloss}`} onClick={() => { setOpen(true); if (on) say(of, open || whole); }}>
    <span><b lang="en">{of.word}</b>　{of.gloss}</span>{(open || whole) && <Line w={of} />}</button>;
}
/** 這一格要不要放字卡。已經印出整句英文的字幕，就不必再放 */
export const cardFor = (key: string, sea: SaveData['settings']['sea'], subtitle: SaveData['settings']['subtitle']): SeaWord | undefined => (sea === 'off' || subtitle !== 'zh' ? undefined : wordAt(key));

/** 手札「見聞」：遇見過的海語 */
export function SeaShelf({ save }: { save: SaveData }) {
  const words = wordsMet(save.progress.story).sort((a, b) => a.word.localeCompare(b.word, 'en')), [more, setMore] = useState(false);
  return <><h3 id="to-sea">學到的海語{words.length > 0 && <small>　{words.length} 個字</small>}</h3>
    <p className="soft">{words.length ? '故事裡遇見過的海語。按一下，聽聽看它怎麼念，再看看它在哪一句話裡。' : '還沒有學到海語。故事裡有人說話的時候，底下偶爾會多一張小字卡。'}</p>
    <div className="seawords">{(more ? words : words.slice(0, 24)).map((w) => <SeaCard key={w.word} of={w} />)}</div>
    {words.length > 24 && <button type="button" className="quiet" onClick={() => setMore(!more)}>{more ? '收起來' : `看全部 ${words.length} 個`}</button>}</>;
}
