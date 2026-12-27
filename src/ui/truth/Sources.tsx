/** 來源清單：先看得懂是哪裡，按了先說會離開遊戲，再按一次才開新的分頁 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import sitesJson from '../../content/sites.json';
import { siteOf, tails } from '../../engine/truth.ts';
import { Style } from './Style.tsx';

interface Source { url: string; /** 有寫就用這個，沒有就寫網站的名字 */ name?: string; lang?: string | undefined }
const about = (s: Source, tail: string) => { const site = siteOf(s.url, sitesJson.sites); return { name: s.name ?? [site?.name, tail && `（${tail}）`].join(''), lang: s.name ? s.lang : site?.lang, host: site?.host ?? new URL(s.url).hostname.replace(/^www\./, '') }; };

export function Sources({ list, lead }: { list: readonly Source[]; lead?: string }) {
  const [ask, setAsk] = useState<string | null>(null), box = useRef<HTMLUListElement>(null), stay = useRef<HTMLButtonElement>(null), was = useRef<string | null>(null), more = tails(list.map((s) => s.url), sitesJson.sites);
  // 打開時整塊捲進畫面，停在「先不去」；收起來就回到剛才按的那一個
  useEffect(() => {
    if (ask) { stay.current?.closest('.leaving')?.scrollIntoView({ block: 'nearest' }); stay.current?.focus({ preventScroll: true }); }
    else if (was.current) box.current?.querySelector<HTMLElement>(`[data-url="${CSS.escape(was.current)}"]`)?.focus({ preventScroll: true });
    was.current = ask;
  }, [ask]);
  // 外面那一條收起來，提示也跟著收，返回才不會按到看不見的按鈕
  useEffect(() => {
    if (!ask) return;
    const shut = (e: Event) => { const d = e.target; if (d instanceof HTMLDetailsElement && !d.open && d.contains(box.current)) { was.current = null; setAsk(null); } };
    document.addEventListener('toggle', shut, true);
    return () => document.removeEventListener('toggle', shut, true);
  }, [ask]);
  return <div className="sources"><Style />{lead && <span className="lead">{lead}</span>}<ul ref={box}>{list.map((s, i) => { const { name, lang, host } = about(s, more[i]!); return <li key={s.url}>
    <button type="button" data-url={s.url} aria-expanded={ask === s.url} onClick={() => setAsk(ask === s.url ? null : s.url)}><b>{name || host}</b><small>{lang && `${lang}　`}{host}</small></button>
    {ask === s.url && <div className="leaving"><span>這會離開遊戲，打開別的網站。先問過大人，再去看。{lang && `那個網站寫的是${lang}。`}</span>
      <div className="row"><button type="button" ref={stay} className="quiet small" onClick={() => setAsk(null)}>先不去</button>
        <a className="go small" href={s.url} target="_blank" rel="noopener noreferrer">打開網站</a></div></div>}</li>; })}</ul>
    {/* 返回要先收提示。提示長在一頁的中間，那一頁的關閉鈕排在它後面，所以另外在最後面放一顆看不見的（docs/truth.md「返回」） */}
    {ask && createPortal(<button type="button" hidden data-back onClick={() => setAsk(null)} />, document.body)}</div>;
}
