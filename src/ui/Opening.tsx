import gold from '../../assets/opening/cover-gold.webp';
import { Lettering } from '../../assets/opening/Lettering.tsx';
import { gentle } from '../../assets/gentle/mode.ts';
/** 五幕各用一對同原點的遠、近景。字與旁白由程式呈現（docs/opening.md）。 */
import { useEffect, useState, type CSSProperties } from 'react';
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
import { urlNow, urlOf } from './bundle.ts';
import { GAME } from './game.ts';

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

/** 圖包到了才有網址；沒送到就只剩底色，字照樣看得到 */
export function useArt(src: string): string | undefined {
  const [url, setUrl] = useState(() => urlNow(src));
  useEffect(() => {
    let live = true, later: ReturnType<typeof setTimeout> | undefined;
    // 封面是孩子看到的第一張圖：網路一時斷了，過幾秒自己再要一次
    const ask = () => { urlOf(src).then((u) => { if (live) setUrl(u); }, () => { if (live) later = setTimeout(ask, 6000); }); };
    ask();
    return () => { live = false; clearTimeout(later); };
  }, [src]);
  return url;
}
function Art({ src, layer }: { src: string; layer: string }) {
  const url = useArt(src), [again, setAgain] = useState(0);
  return url ? <img key={again} className={layer} src={url} alt="" onError={() => { if (again < 5) setTimeout(() => setAgain(again + 1), 1500 * (again + 1)); }} /> : null;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Cover() {
  const [still] = useState(() => reduced() || !window.CSS?.supports('animation-name', 'cover-push'));
  const there = useArt(still ? flat : sky);
  return <div className="jacket" aria-hidden="true">
    {!there && <p className="on-the-way">封面的圖還在路上……</p>}
    {still ? <Art src={flat} layer="flat" /> : <>
      {Object.entries(COVER).map(([layer, src]) => <Art key={layer} src={src} layer={layer} />)}
      {[12, 59, 83].map((x, i) => <i key={x} style={{ left: `${x}%`, animationDelay: `-${i * 4}s` }} />)}
    </>}
  </div>;
}

const vars = (s: Shot): CSSProperties => {
  const [fx, fy, fz] = s.from, [tx, ty, tz] = s.to;
  return { '--fx': fx, '--fy': fy, '--fz': fz, '--tx': tx, '--ty': ty, '--tz': tz, '--secs': `${s.secs}s` } as CSSProperties;
};

/** onDone：看完或略過 */
export function Opening({ onDone }: { onDone: () => void }) {
  const [still] = useState(reduced), calm = gentle();
  const [at, setAt] = useState(0), title = at >= SHOTS.length, shot = SHOTS[at];
  useEffect(() => {
    if (!shot) { sound.play('naming'); return; }
    if (shot.id === 'egg' && still && !calm) sound.play('evolve');
    else if (at > 0) sound.play('page');
    if (still) return;
    const glow = shot.id === 'egg' && !calm ? setTimeout(() => sound.play('evolve'), 2400) : undefined;
    const t = setTimeout(() => setAt(at + 1), shot.secs * 1000);
    return () => { clearTimeout(glow); clearTimeout(t); };
  }, [at, shot, still, calm]);
  return <section className="opening" data-calm={calm || undefined} data-shot={shot?.id ?? 'title'} role="dialog" aria-modal="true" aria-label="開場">
    {SHOTS.map((s, i) => (i === at || (!still && i === at - 1)) && <div key={s.id} data-scene={s.id} className={i === at ? 'shot' : 'shot out'} style={vars(s)} aria-hidden="true">
      <div className="reel">
        <Art src={s.image} layer="far" /><Art src={s.front} layer="near" />
        {s.words?.map((w) => <b key={w.text} className={s.gone ? 'word gone' : 'word'} style={{ left: `${w.x}%`, top: `${w.y}%`, '--at': `${w.at}s`, '--turn': `${w.turn ?? 0}deg` } as CSSProperties}>{w.text}</b>)}
      </div>
    </div>)}
    {title && <Cover />}
    <button type="button" className="turn" onClick={() => title ? onDone() : setAt(at + 1)} aria-label={title ? '翻開第一頁' : '下一格'} />
    {title ? <div className="name"><h1><BookName /></h1><p>{GAME.tagline}</p>
      <button type="button" className="go" onClick={onDone}>翻開第一頁</button></div>
      : shot && <p key={shot.id} className="say" role="status">{shot.say}</p>}
    {!title && <button type="button" className="quiet skip" onClick={onDone}>略過</button>}
  </section>;
}
