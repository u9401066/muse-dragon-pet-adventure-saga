/** 原頁只顯示這篇的意思。完整查詢才載入詞頭清冊，離線時也能收起。 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Term } from '../engine/lexicon.ts';
import { fetched } from './fetched.tsx';

const Results = fetched(() => import('./Dictionary.tsx').then(m => m.default), '正在翻辭典…');
const Lookup = createContext<(term: Term, button: HTMLElement) => void>(() => {});
export const useLookup = () => useContext(Lookup);

export function WordCard({ term, id, art, onClose }: { term: Term; art: ReactNode; id: string; onClose: () => void }) {
  const open = useLookup();
  return <div className="gloss" id={id}>
    <span role="status">{art}<b>{term.word}</b>　{term.meaning}</span>
    <div><button type="button" className="quiet small" onClick={e => open(term, e.currentTarget)}>查辭典</button>
      <button type="button" className="quiet small" data-back="detail" aria-label="收起詞義" onClick={onClose}>收起</button></div>
  </div>;
}

/** 只讀取按住的那個文字節點，不把整段文字、存檔或輸入框送到站外。 */
function wordAt(target: Element, x: number, y: number) {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const caret = doc.caretPositionFromPoint?.(x, y), range = !caret && document.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? (range && range.startContainer);
  if (!node || node.nodeType !== 3 || !target.contains(node)) return;
  const at = caret?.offset ?? (range ? range.startOffset : 0), text = node.textContent ?? '';
  const mark = document.createRange();
  for (const pos of [at, at - 1]) {
    if (pos < 0 || pos >= text.length) continue;
    mark.setStart(node, pos); mark.setEnd(node, pos + 1);
    const r = mark.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
    const part = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-TW', { granularity: 'word' }).segment(text).containing(pos) : null;
    return part?.isWordLike ? part.segment : text[pos]?.match(/[\p{L}]/u)?.[0];
  }
}

/** 所有閱讀面板共用。切換原畫面就卸下查詢。 */
export function Words({ children, page }: { children: ReactNode; page: unknown }) {
  const [look, set] = useState<{ term: Term; source: HTMLElement; page: unknown } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const open = (term: Term, source: HTMLElement) => set({ term, source, page });
  useEffect(() => { set(null); }, [page]);
  useEffect(() => {
    if (look || !page) return;
    let timer: ReturnType<typeof setTimeout> | undefined, startX = 0, startY = 0;
    const cancel = () => clearTimeout(timer);
    const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) cancel(); };
    const start = (e: PointerEvent) => {
      cancel();
      const el = e.target;
      if (!e.isPrimary || e.button !== 0 || !(el instanceof HTMLElement) || !el.closest('.phone .sheet, .phone .novel') ||
        el.closest('button, a, input, label, textarea, select, [contenteditable], [role="button"], [inert], .battle, .quiz, .leave-ask, .gloss, .wordbook')) return;
      startX = e.clientX; startY = e.clientY;
      timer = setTimeout(() => {
        if (!el.isConnected || !el.contains(document.elementFromPoint(startX, startY))) return;
        const word = wordAt(el, startX, startY);
        if (word) open({ word, meaning: '' }, el);
      }, 550);
    };
    document.addEventListener('pointerdown', start, true);
    document.addEventListener('pointermove', move, true);
    const ends = ['pointercancel','pointerup','scroll','visibilitychange'];
    ends.forEach(k => document.addEventListener(k, cancel, true));
    return () => {
      cancel(); document.removeEventListener('pointerdown', start, true); document.removeEventListener('pointermove', move, true);
      ends.forEach(k => document.removeEventListener(k, cancel, true));
    };
  }, [page, look]);
  useEffect(() => {
    const panel = box.current;
    if (!look || !panel) return;
    const below = [...panel.parentElement!.children].filter((e): e is HTMLElement => 'inert' in e && e !== panel && !e.inert);
    below.forEach(e => { e.inert = true; });
    panel.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    return () => {
      below.forEach(e => { e.inert = false; });
      if (look.source.isConnected) look.source.focus({ preventScroll: true });
    };
  }, [look]);
  return <Lookup.Provider value={open}>{children}
    {look && look.page === page && <div ref={box} className="wordbook" role="dialog" aria-modal="true" aria-labelledby="word-title">
      <section className="sheet"><div className="heading"><h2 tabIndex={-1} id="word-title">隨身辭典</h2>
        <button type="button" className="quiet small" data-back onClick={() => set(null)}>回原頁</button></div>
        <Results term={look.term} />
      </section>
    </div>}
  </Lookup.Provider>;
}
