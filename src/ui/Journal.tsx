/** 旅人手札：路上拾來的文字（書庫短篇，docs/reading.md）與寫錯的題 */
import { useState } from 'react';
import type { Reading as Text } from '../content/schema.ts';
import { finished, shelf } from '../engine/library.ts';
import type { SaveData } from '../save/types.ts';
import { lookup, readings } from './content.ts';
import { Reading } from './StoryPanel.tsx';

const GENRE: Record<Text['genre'], string> = { tale: '傳說', letter: '書信', record: '紀錄', guide: '須知', notice: '告示', ballad: '歌謠', bestiary: '生靈志', debate: '爭論' };

export function Journal({ save, onAnswer, onClose }: { save: SaveData; onAnswer: (id: string, choice: number) => void; onClose: () => void }) {
  const [tab, setTab] = useState<'found' | 'missed'>('found');
  const [open, setOpen] = useState<Text | null>(null);
  const { progress } = save;
  if (open) return <Reading key={open.readingId} node={open} found={open.found} onAnswer={onAnswer} onLeave={() => setOpen(null)} onDone={() => setOpen(null)} />;

  const { fresh, read } = shelf(readings, save.player.grade, progress);
  const missed = progress.wrongBook.flatMap((id) => { const q = lookup(id); return q ? [{ id, ...q }] : []; });
  const row = (r: Text) => (
    <button key={r.readingId} type="button" className="found" onClick={() => setOpen(r)}>
      <span><b>{r.title}</b><small>{GENRE[r.genre]}{finished(r, progress) && '　讀過了'}</small></span><span>{r.found}</span>
    </button>
  );
  return (
    <section className="sheet">
      <h2>旅人手札</h2>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'found'} onClick={() => setTab('found')}>拾來的文字</button>
        <button type="button" role="tab" aria-selected={tab === 'missed'} onClick={() => setTab('missed')}>寫錯的題</button>
      </div>
      <div className="scroll">
        {tab === 'found' ? <>
          <p className="soft">{fresh.length > 0 ? '路上撿到的紙頁，希爾薇都替你夾在這裡。讀完一張，又會翻出一張。' : '夾著的紙頁都讀完了。再往前走，還會撿到新的。'}</p>
          {fresh.map(row)}
          {read.length > 0 && <><h3>讀過的</h3>{read.map(row)}</>}
        </> : missed.length === 0 ? <p>第一頁寫著：「錯了，就寫下來。」後面的羊皮紙還是空白的。</p> : <>
          <p className="soft">再遇到同一題並答對，這一條就會劃掉。</p>
          {missed.map((q) => <article key={q.id}><p>{q.prompt}</p><p><b>{q.right}</b></p><p className="soft">{q.explanation}</p></article>)}</>}
      </div>
      <button type="button" className="go" onClick={onClose}>闔上</button>
    </section>
  );
}
