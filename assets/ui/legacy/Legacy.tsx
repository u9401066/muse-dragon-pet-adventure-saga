import { useState } from 'react';
import { glyphs } from './glyphs.ts';

type Mark = keyof typeof glyphs;
const words = [
  ['日', '外面繞一圈，中間有一橫。', '換成今天的寫法，哪裡變方了？'],
  ['月', '左邊那一筆往裡彎，右邊那一筆拖著長長的尾巴。', '找找看，裡頭還有幾道短線？'],
  ['山', '中間一座高，兩旁各一座矮。', '用手指沿著底下那條弧線走走看。'],
  ['水', '順著中間那道彎彎的線往下看，再找找兩旁的短線。', '你在哪裡看過這樣的水紋？'],
] as const;

function Ink({ mark }: { mark: Mark }) {
  const glyph = glyphs[mark];
  return <g transform={glyph.transform || undefined}>{glyph.path.map((d, i) => <path key={i} d={d} />)}</g>;
}

/** 朱文與白文共用原字的筆畫，二字從右讀起。只在真名已找回的手札項目上蓋印。 */
export function NameSeal({ white = false, size = 60 }: { white?: boolean; size?: number }) {
  const red = '#992e1c', ink = white ? '#fff1cd' : red;
  return <svg role="img" aria-label={white ? '歸名印，白文' : '歸名印，朱文'} viewBox="0 0 180 144"
    width={size} height={Math.round(size * .8)} style={{ flex: 'none', verticalAlign: 'middle', transform: 'rotate(-4deg)' }}>
    <path d="M7 8L56 6L57 9L61 6L172 7L174 75L171 77L174 80L172 136L123 138L118 135L115 138L7 136L6 44L9 42L6 39Z"
      fill={white ? red : 'none'} stroke={red} strokeWidth="6" strokeLinejoin="round" />
    <g fill={ink}>
      <path d="M88 13L91 13L92 129L89 131Z" />
      <g transform="translate(69 12) scale(.405)"><Ink mark="歸" /></g>
      <g transform="translate(-10 12) scale(.405)"><Ink mark="名" /></g>
    </g>
  </svg>;
}

/** 只供手札翻讀。切換到下一張時先收起今字，沒有計分、倒數或動畫。 */
export function RubbingBook() {
  const [page, setPage] = useState(0), [show, reveal] = useState(false);
  const [word, outline, note] = words[page]!;
  return <details style={{ marginBlock: 10, borderBlock: '1px solid #9a6a38', color: 'var(--ink, #372611)' }}>
    <summary style={{ cursor: 'pointer', lineHeight: '44px', color: 'var(--red, #882c1b)', fontFamily: 'var(--kai)', fontWeight: 700 }}>古字拓本</summary>
    <div style={{ padding: '0 2px 12px', display: 'grid', gap: 10 }}>
      <p>選一張拓本，猜猜看，這個小篆像什麼？</p>
      <div role="group" aria-label="四張拓本" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {words.map(([mark], i) => <button type="button" key={i} aria-label={`第 ${i + 1} 張`} aria-pressed={page === i}
          onClick={() => { setPage(i); reveal(false); }}
          style={{ minHeight: 54, padding: 4, color: page === i ? '#fff3d8' : '#473423', background: page === i ? '#882c1b' : '#f5e8c7', border: '1px solid #886132', borderRadius: 4 }}>
          <svg viewBox={glyphs[mark].box} width="100%" height="44" style={{ display: 'block' }} fill="currentColor" aria-hidden="true"><Ink mark={mark} /></svg>
        </button>)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', background: 'linear-gradient(105deg,#342c26,#534539,#362f29)', borderRadius: 5, padding: '10px 0', color: '#fff2d6' }}>
          <svg viewBox={glyphs[word].box} role="img" aria-label={`第 ${page + 1} 張小篆。${outline}`} width="42%" height="100" fill="currentColor"><Ink mark={word} /></svg>
          <span aria-hidden="true">→</span>
          <span style={{ width: '42%', textAlign: 'center', font: '900 76px/1.2 var(--song, var(--kai, serif))' }}>{show ? word : '？'}</span>
        </div>
        {show && <p style={{ marginTop: 8 }}>今天寫成「{word}」。{outline}{note}</p>}
      </div>
      <button type="button" className="quiet" aria-expanded={show} style={{ minHeight: 44 }} onClick={() => reveal(!show)}>
        {show ? '先把答案蓋起來' : '看今天的寫法'}
      </button>
    </div>
  </details>;
}
