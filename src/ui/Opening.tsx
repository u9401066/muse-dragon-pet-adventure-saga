import gold from '../../assets/opening/cover-gold.webp';
import { Lettering } from '../../assets/opening/Lettering.tsx';
import { gentle } from '../../assets/gentle/mode.ts';
/** 五幕各用一對同原點的遠、近景。字與旁白由程式呈現（docs/opening.md）。 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import sky from '../../assets/opening/cover-sky.webp';
import city from '../../assets/opening/cover-city.webp';
import lamp from '../../assets/opening/cover-lamp.webp';
import party from '../../assets/opening/cover-party.webp';
import front from '../../assets/opening/cover-front.webp';
import flat from '../../assets/opening/cover-flat.webp';
import book from '../../assets/opening/s1-back.webp';
import quill from '../../assets/opening/s1-front.webp';
import street from '../../assets/opening/s2-back.webp';
import sign from '../../assets/opening/s2-front.webp';
import school from '../../assets/opening/s3-back.webp';
import hand from '../../assets/opening/s3-front.webp';
import egg from '../../assets/opening/s4-back.webp';
import pillar from '../../assets/opening/s4-front.webp';
import road from '../../assets/opening/s5-back.webp';
import group from '../../assets/opening/s5-front.webp';
import { sound } from './audio.ts';
import { canWarm } from '../../assets/runtime/media.ts';
import { urlNow, urlOf } from './bundle.ts';
import { lane, laneClear } from './world-door.ts';
import { GAME } from './game.ts';
import { still } from './motion.ts';

/** 圖先等比填滿手機，再放大 zoom 倍，將 (x, y) 對準畫面中心。 */
type View = readonly [x: number, y: number, zoom: number];
interface Word { text: string; x: number; y: number; at: number; turn?: number }
interface Shot { id: string; image: string; front: string; from: View; to: View; secs: number; say: string; words?: readonly Word[]; gone?: boolean }

export const COVER = { sky, city, lamp, travellers: party, front };
export const SHOTS: readonly Shot[] = [
  { id: 'names', image: book, front: quill, from: [.5, .5, 1.01], to: [.5, .53, 1.13], secs: 5, say: '在洛恩，每一樣東西都有名字。',
    words: [{ text: '山有山的名字', x: 31, y: 55.5, at: .3 }, { text: '河有河的名字', x: 31, y: 58.7, at: 1.1 }, { text: '橋是誰蓋的', x: 31, y: 61.9, at: 2 }, { text: '路通往哪裡', x: 31, y: 65.1, at: 2.7 }] },
  { id: 'gone', image: street, front: sign, from: [.46, .5, 1.09], to: [.54, .5, 1.09], secs: 5, say: '有一天早上，字不見了。', gone: true,
    words: [{ text: '街燈', x: 19, y: 42, at: .2 }, { text: '晨光', x: 40, y: 31, at: .7 }, { text: '石板路', x: 57, y: 70, at: 1 }, { text: '遠山', x: 62, y: 29, at: 1.6 }, { text: '長明塔', x: 80, y: 32, at: 2 }] },
  { id: 'still', image: school, front: hand, from: [.5, .5, 1], to: [.5, .5, 1], secs: 4, say: '只有你，還看得見。',
    words: [{ text: '還有人讀到這裡，', x: 65, y: 60.7, at: .6 }, { text: '就請把我叫醒。', x: 66, y: 64.3, at: 1.6 }] },
  { id: 'egg', image: egg, front: pillar, from: [.5, .5, 1.01], to: [.5, .51, 1.1], secs: 5, say: '三百年沒有動過的東西，醒了。' },
  { id: 'road', image: road, front: group, from: [.5, .55, 1.14], to: [.5, .49, 1.04], secs: 5, say: '去吧，把名字念給它們聽。' },
];

export function BookName() {
  return <Lettering name={GAME.name} src={useArt(gold)} />;
}

/** 圖包到了才有網址；沒送到就只剩底色，字照樣看得到。剛打開時讓遊戲世界先下載，按鈕才早一點能按 */
export function useArt(src: string): string | undefined {
  const [url, setUrl] = useState(() => (laneClear() ? urlNow(src) : undefined));
  useEffect(() => {
    let live = true, later: ReturnType<typeof setTimeout> | undefined;
    // 封面是孩子看到的第一張圖：網路一時斷了，過幾秒自己再要一次
    const ask = () => { urlOf(src).then((u) => { if (live) setUrl(u); }, () => { if (live) later = setTimeout(ask, 6000); }); };
    if (laneClear()) ask(); else void lane().then(() => { if (live) ask(); });
    return () => { live = false; clearTimeout(later); };
  }, [src]);
  return url;
}
function Art({ src, layer, onLoad }: { src: string; layer: string; onLoad?: (() => void) | undefined }) {
  const url = useArt(src), [again, setAgain] = useState(0);
  return url ? <img key={again} className={layer} src={url} alt="" onLoad={onLoad} onError={() => { if (again < 5) setTimeout(() => setAgain(again + 1), 1500 * (again + 1)); }} /> : null;
}

const reduced = still;
/** onDrawn：封面的每一層圖都到了，網路空出來了 */
export function Cover({ onDrawn }: { onDrawn?: () => void }) {
  const drawn = useRef(new Set<string>());
  const [still] = useState(() => reduced() || !window.CSS?.supports('animation-name', 'cover-push'));
  const there = useArt(still ? flat : sky), layers = still ? 1 : Object.keys(COVER).length;
  const came = (layer: string) => { if (drawn.current.has(layer)) return; if (drawn.current.add(layer).size === layers) onDrawn?.(); };
  return <div className="jacket" aria-hidden="true">
    {!there && <p className="on-the-way">封面的圖還在路上……</p>}
    {still ? <Art src={flat} layer="flat" onLoad={() => came('flat')} /> : <>
      {Object.entries(COVER).map(([layer, src]) => <Art key={layer} src={src} layer={layer} onLoad={() => came(layer)} />)}
      {[12, 59, 83].map((x, i) => <i key={x} style={{ left: `${x}%`, animationDelay: `-${i * 4}s` }} />)}
    </>}
  </div>;
}

const vars = (s: Shot): CSSProperties => {
  const [fx, fy, fz] = s.from, [tx, ty, tz] = s.to;
  return { '--fx': fx, '--fy': fy, '--fz': fz, '--tx': tx, '--ty': ty, '--tz': tz, '--secs': `${s.secs}s` } as CSSProperties;
};

/** 只多準備下一格。圖包晚到時，已掛好的圖層沿用當下運鏡進度。 */
async function prepareLayer(src: string) {
  const image = new Image();
  // 這時背後也在抓第一頁要用的東西，下一幕的圖排它們前面
  image.fetchPriority = 'high';
  image.src = await urlOf(src);
  await image.decode?.();
}

/** onDone：看完或略過；onLoaded：下一幕的圖第一次備好，網路空出來了（減少動態時不多抓，要等最後一幕） */
export function Opening({ onDone, onLoaded }: { onDone: () => void; onLoaded?: () => void }) {
  const [still] = useState(reduced), calm = gentle();
  const [at, setAt] = useState(0), title = at >= SHOTS.length, shot = SHOTS[at];
  const [started, start] = useState({ at: -1, fallback: false }), waiting = !!shot && started.at !== at;
  const [hidden, hide] = useState(() => document.hidden);
  const root = useRef<HTMLElement>(null), spare = useRef(false);
  useEffect(() => {
    const visibility = () => hide(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);
  useEffect(() => {
    if (!shot || !root.current) return;
    let active = true;
    // 只等這一幕實際用到的字型，不等其他頁面。斷線仍可看字、翻頁或略過。
    const type = Array.from(root.current.querySelectorAll<HTMLElement>('.say, .shot:not(.out) .word'), node => {
      const css = getComputedStyle(node);
      return document.fonts?.load(`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`, node.textContent ?? '');
    });
    let fontsReady = false;
    const fonts = Promise.all(type).then(() => { fontsReady = true; });
    const begin = () => {
      if (!active) return;
      active = false;
      clearTimeout(timeout);
      // 本幕播到一半才送到的字型留到下一幕用，避免換行或書頁上的字跳位。
      start({ at, fallback: !fontsReady });
    };
    const timeout = setTimeout(begin, 800);
    void Promise.allSettled([prepareLayer(shot.image), prepareLayer(shot.front), fonts]).then(begin);
    return () => { active = false; clearTimeout(timeout); };
  }, [at, shot]);
  useEffect(() => {
    if (waiting) return;
    if (!shot) { sound.play('naming'); return; }
    if (shot.id === 'egg' && still && !calm) sound.play('evolve');
    else if (at > 0) sound.play('page');
    // 只多準備下一幕；減少動態時不多抓，等最後一幕自己到
    const soon = still ? (at === SHOTS.length - 1 ? shot : undefined) : SHOTS[at + 1];
    if (soon && canWarm()) void Promise.all([prepareLayer(soon.image), prepareLayer(soon.front)]).then(() => { if (!spare.current) { spare.current = true; onLoaded?.(); } }, () => { /* 圖沒到就不搶，播到那一幕會自己再要 */ });
  }, [at, shot, still, calm, waiting]);
  return <section ref={root} className="opening" data-calm={calm || undefined} data-shot={shot?.id ?? 'title'}
    data-paused={hidden || waiting || undefined} role="dialog" aria-modal="true" aria-label="開場" data-back="hold">
    {SHOTS.map((s, i) => (i === at || (!still && i === at - 1)) && <div key={s.id} data-scene={s.id} className={i === at ? 'shot' : 'shot out'} style={vars(s)} data-fallback={started.at === i && started.fallback || undefined}
      onAnimationEnd={event => {
        // 只接受本幕運鏡的結束事件，點擊切掉的上一幕不能再推進一格。
        if (i !== at || still || waiting) return;
        if (event.animationName === 'shot-move') setAt(i + 1);
        if (event.animationName === 'egg-crack' && !calm) sound.play('evolve');
      }}>
      <div className="reel" aria-hidden="true">
        <div className="far"><Art src={s.image} layer="art" /></div>
        <div className="near"><Art src={s.front} layer="art" /></div>
        {s.words?.map((w) => <b key={w.text} className={s.gone ? 'word gone' : 'word'} style={{ left: `${w.x}%`, top: `${w.y}%`, '--at': `${w.at}s`, '--turn': `${w.turn ?? 0}deg` } as CSSProperties}>{w.text}</b>)}
      </div>
      {i === at && <p className="say" role="status">{s.say}</p>}
    </div>)}
    {title && <Cover />}
    <button type="button" className="turn" data-page={at} onClick={() => title ? onDone() : setAt(at + 1)} aria-label={title ? '翻開第一頁' : '下一格'} />
    {title && <div className="name"><h1><BookName /></h1><p>{GAME.tagline}</p>
      <button type="button" className="go" onClick={onDone}>翻開第一頁</button></div>}
    {!title && <button type="button" className="quiet skip" onClick={onDone}>略過</button>}
  </section>;
}
