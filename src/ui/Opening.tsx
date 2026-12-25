/**
 * 開場動畫（docs/opening.md）：五格，由程式運鏡，字一個一個浮出來，再一個一個不見。
 * 現在用序章的插圖；Codex 的 assets/opening 到了，只要換掉 SHOTS 的圖與取景。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import egg from '../../assets/dragon/egg.webp';
import hatch from '../../assets/opening/hatch.webp';
import names from '../../assets/opening/names.webp';
import page from '../../assets/opening/page.webp';
import road from '../../assets/opening/road.webp';
import { sound } from './audio.ts';
import { urlNow, urlOf } from './bundle.ts';
import { GAME } from './game.ts';

/** 取景：畫面中央對準圖上的哪一點（0–1），以及放大幾倍（1 是圖高等於畫面高） */
type View = readonly [x: number, y: number, zoom: number];
/** x、y 是在圖上（on: 'picture'）或畫面上的百分比；寫在圖上的字會跟著鏡頭走 */
interface Word { text: string; x: number; y: number; at: number; turn?: number }
interface Shot { id: string; image: string; from: View; to: View; secs: number; say: string; words?: readonly Word[]; on?: 'picture' | 'screen'; gone?: boolean }

export const SHOTS: readonly Shot[] = [
  { id: 'names', image: names, from: [0.17, 0.45, 1.08], to: [0.8, 0.45, 1.08], secs: 6.5, say: '在洛恩，每一樣東西都有名字。',
    on: 'picture', words: [{ text: '街燈', x: 21, y: 8, at: 0.2 }, { text: '晨光', x: 43, y: 25, at: 1.7 }, { text: '石板路', x: 50, y: 78, at: 2 }, { text: '遠山', x: 63, y: 19, at: 3 }, { text: '長明塔', x: 80, y: 23, at: 4.1 }] },
  { id: 'gone', image: page, from: [0.43, 0.45, 1.12], to: [0.5, 0.44, 1.35], secs: 5.5, say: '有一天早上，字不見了。', gone: true,
    on: 'picture', words: [{ text: '山有山的名字', x: 34, y: 27, at: 0.9, turn: -3 }, { text: '河有河的名字', x: 36, y: 36, at: 1.5, turn: -2 }, { text: '橋是誰蓋的', x: 35, y: 46, at: 2, turn: -4 }, { text: '路通往哪裡', x: 37, y: 55, at: 2.5, turn: -2 }] },
  { id: 'still', image: page, from: [0.58, 0.6, 1.7], to: [0.66, 0.68, 2.2], secs: 5.5, say: '只有你，還看得見。',
    words: [{ text: '還有人讀到這裡，', x: 14, y: 26, at: 1 }, { text: '就請把我叫醒。', x: 30, y: 34, at: 2.2 }] },
  { id: 'egg', image: egg, from: [0.5, 0.5, 0.42], to: [0.5, 0.5, 0.5], secs: 5, say: '三百年沒有動過的東西，醒了。' },
  { id: 'hatch', image: hatch, from: [0.5, 0.5, 1.08], to: [0.5, 0.55, 1.3], secs: 4, say: '' },
  { id: 'road', image: road, from: [0.72, 0.45, 1.1], to: [0.36, 0.42, 1.1], secs: 6.5, say: '去吧，把名字念給它們聽。' },
];

/** 圖包到了才有網址；沒送到就只剩底色，字照樣看得到 */
export function useArt(src: string): string | undefined {
  const [url, setUrl] = useState(() => urlNow(src));
  useEffect(() => { let live = true; urlOf(src).then((u) => { if (live) setUrl(u); }, () => undefined); return () => { live = false; }; }, [src]);
  return url;
}
function Art({ src }: { src: string }) { const url = useArt(src); return url ? <img src={url} alt="" /> : null; }

const view = ([x, y, zoom]: View): string => `${x} ${y} ${zoom}`;
const vars = (s: Shot): CSSProperties => {
  const [fx, fy, fz] = view(s.from).split(' '), [tx, ty, tz] = view(s.to).split(' ');
  return { '--fx': fx, '--fy': fy, '--fz': fz, '--tx': tx, '--ty': ty, '--tz': tz, '--secs': `${s.secs}s` } as CSSProperties;
};

/** onDone：看完或略過 */
export function Opening({ onDone }: { onDone: () => void }) {
  const still = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const [at, setAt] = useState(0), title = at >= SHOTS.length, shot = SHOTS[Math.min(at, SHOTS.length - 1)]!;
  const next = () => (title ? onDone() : setAt(at + 1));
  useEffect(() => {
    if (shot.id === 'hatch' && !title) sound.play('evolve');
    else if (title) sound.play('naming'); else if (at > 0) sound.play('page');
    // 減少動態時由孩子自己翻頁
    if (title || still) return;
    const t = setTimeout(() => setAt(at + 1), shot.secs * 1000);
    return () => clearTimeout(t);
  }, [at]);
  const wordsOf = (s: Shot) => s.words?.map((w) => <b key={w.text} className={s.gone ? 'word gone' : 'word'} style={{ left: `${w.x}%`, top: `${w.y}%`, '--at': `${w.at}s`, '--turn': `${w.turn ?? 0}deg` } as CSSProperties}>{w.text}</b>);
  return <section className="opening" data-shot={title ? 'title' : shot.id} role="dialog" aria-modal="true" aria-label="開場">
    {SHOTS.map((s, i) => (i === at || i === at - 1) && <div key={s.id} className={i === at || title ? 'shot' : 'shot out'} style={vars(s)} aria-hidden="true">
      <div className={s.image === egg ? 'reel egg' : 'reel'}><Art src={s.image} />{s.on === 'picture' && wordsOf(s)}</div>
      {i === at && s.on !== 'picture' && wordsOf(s)}
    </div>)}
    <button type="button" className="turn" onClick={next} aria-label={title ? '翻開第一頁' : '下一格'} />
    {title ? <div className="name"><h1>{[...GAME.name].map((c, i) => <span key={i} style={{ '--at': `${0.4 + i * 0.45}s` } as CSSProperties}>{c}</span>)}</h1><p>{GAME.tagline}</p>
      <button type="button" className="go" onClick={onDone}>翻開第一頁</button></div>
      : shot.say && <p key={shot.id} className="say" role="status">{shot.say}</p>}
    {!title && <button type="button" className="quiet skip" onClick={onDone}>略過</button>}
  </section>;
}
