/** C17 第二批，動作與數值由呼叫端決定，這裡只呈現當下狀態。 */
import type { ReactElement } from 'react'

const frames = { plain: '平常', polished: '打磨過', engraved: '刻銘過', edged: '鑲過邊', cursed: '詛咒', local: '當地才有' }
type Finish = keyof typeof frames

/** 包住原來的 ItemIcon，保留分包與墨線替代圖。 */
export function ItemFrame({ state, name, children }: { state: Finish; name: string; children: ReactElement }) {
  return <span className="c17-frame" data-finish={state} role="img" aria-label={name + '，' + frames[state]}>
    <span className="c17-setting">{children}</span>
  </span>
}

const compare = {
  better: ['較好', 'M12 2 22 13H16V22H8V13H2Z'],
  worse: ['較差', 'M12 22 2 11H8V2H16V11H22Z'],
  same: ['一樣', 'M3 6H21V10H3ZM3 14H21V18H3Z'],
} as const
export function CompareMark({ state }: { state: keyof typeof compare }) {
  const [text, path] = compare[state]
  return <span className="c17-compare" role="img" aria-label={'和身上的相比，' + text} data-change={state}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} fill="currentColor"/></svg>{text}
  </span>
}

const effects = {
  ember: ['餘燼', <path d="M11 2q2 5-2 9l-2-3C1 19 9 22 12 22c-5-3 1-6 0-10 5 4 6 6 2 10C25 19 18 6 11 2Z"/>],
  friend: ['夥伴幫忙', <><circle cx="8" cy="8" r="3.6"/><circle cx="17" cy="9" r="3"/>
    <path d="M1 20c0-10 14-10 14 0zm13-6q8-3 9 6h-6q0-4-3-6Z"/></>],
  hungry: ['肚子餓', <path d="M2 11h20q-1 9-10 9T2 11Zm6 11h8M5 3l14 17" fill="none" stroke="currentColor" strokeWidth="2"/>],
  full: ['吃飽', <path d="M2 12h20q-1 8-10 8T2 12Zm2-2q1-4 5-4 3-6 7 0 4 1 4 4Z M8 21h8v2H8Z"/>],
  curse: ['詛咒', <path fillRule="evenodd" d="M3 2l6 4h6l6-4-2 7q3 6-3 8l-1 5-3-2-3 2-1-5Q2 15 5 9Zm4 8q-1 6 4 4l-1-2Zm10 0q1 6-4 4l1-2Z"/>],
} as const
export function BuffIcon({ state }: { state: keyof typeof effects }) {
  const [text, symbol] = effects[state]
  return <span className="c17-buff" data-buff={state} role="img" aria-label={text} title={text}>
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{symbol}</svg>
  </span>
}

/** 只在連對里程碑出現。呼叫端在演出結束時移除元件。 */
export function Combo({ count }: { count: 2 | 3 | 5 }) {
  return <span role="status" className="c17-combo" key={count} data-count={count}>
    連對 <strong>{count}</strong> 題
  </span>
}

const works = { polish: '打磨', engrave: '刻銘', edge: '鑲邊' } as const
export function AnvilWork({ action, anvil, children }: { action: keyof typeof works; anvil?: string | undefined; children?: ReactElement }) {
  return <span className="c17-work" role="status" data-work={action} data-result={children ? (anvil ? "strike" : "ready") : undefined} key={action}>
    {anvil && <svg viewBox="0 -24 164 154" aria-hidden="true">
      <image href={anvil} x="24" y="51" width="78" height="78"/>
      <path fill="#e48f35" stroke="#78371b" strokeWidth="1.5" d="M40 53 53 49H99V54H53Z"/>
      <g className="c17-hammer" stroke="#362414" strokeWidth="1.5" strokeLinejoin="round">
        <path fill="#9b5723" d="M59 28 152 33 151 43 59 35Z"/>
        <path stroke="#dbaa6b" d="M86 31 150 35"/>
        <path fill="#705040" d="M113 31 148 33 147 43 112 40Z"/>
        <path d="M118 31l-3 9m10-9-3 10m10-9-3 9m10-9-3 9m10-8-3 9"/>
        <path fill="#654938" d="M54 14h28l-2 9v14l3 4v8H53v-8l3-4V23Z"/>
        <path fill="#a09986" d="M54 14h28l-2 6H56ZM53 41h30v8H53Z"/>
        <path fill="#efcf89" d="M64 24h9v13h-9Z"/>
      </g>
      <g className="c17-sparks" fill="#ffdc6e" stroke="#c25a19" strokeLinejoin="round">
        <path d="M45 47 29 42 37 47ZM51 42 41 27 43 36ZM88 47 102 42 95 48ZM93 54 109 53 103 58Z"/>
        <circle cx="30" cy="31" r="2"/><circle cx="103" cy="39" r="1.6"/>
      </g>
      {action === 'engrave' && <path className="c17-glyph" d="m93 71 7 9-7 9-7-9Z M93 65v30" fill="#674124" stroke="#ffe595" strokeWidth="2"/>}
      {action === 'edge' && <path className="c17-glyph" d="M87 68h20v13q0 8-10 13-10-5-10-13Z" fill="#1f3c37" stroke="#ffd76a" strokeWidth="3.5" strokeLinejoin="round"/>}
    </svg>}
    {children && <span className="c17-result" aria-hidden="true">{children}</span>}
    <strong>{works[action]}</strong>
  </span>
}

export function ChapterCard({ chapter, act, landmark }: { chapter: string; act: string; landmark: string }) {
  return <div className="c17-chapter" role="heading" aria-level={1} key={chapter + act}>
    <img alt="" src={landmark}/>
    <span>{chapter}</span>
    <strong>{act}</strong>
  </div>
}

/** 沿地圖四邊走動。龍的圖框沿用 map/dragon-side.webp 的腳底對齊留白。 */
export function Loading({ proverb, dragonSide, mapTile }: { proverb: string; dragonSide: string; mapTile?: string }) {
  return <div className="c17-loading" role="status">
    <svg viewBox="0 0 284 158" aria-hidden="true">
      <path d="M29 23Q76 15 128 22T258 20L254 132Q185 127 157 134T26 133Z" fill="#e3c285" stroke="#936032" strokeWidth="2"/>
      <g fill="none" stroke="#966334" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
        <path d="m32 27 73-3 64 5 85-5-5 104-68-2-45 6-104-4Z"/>
        <path d="M39 74Q69 50 99 66T167 66T236 70M45 85Q61 75 85 78T136 77"/>
        <path fill="#bc9459" d="m45 65 19-23 9 12 11-20 21 31-23-5-22 4Z"/>
        <path fill="#fff0c4" d="m56 52 8-10 8 10-8-3Zm18 0 10-18 12 17-10-6-6 7Z"/>
        <path d="M44 114Q54 75 120 90T196 76T227 57" stroke="#793b22" strokeDasharray="3 5" strokeWidth="2.5"/>
        <path d="m126 68-8 53m12-52-8 50" stroke="#657875" strokeWidth="3"/>
        <path d="m113 86 18 3-1 8-18-3Z" fill="#946439"/>
        <path d="M204 98V76h11v24h-13m0-24 7-14 8 14Z M215 88h11V73h10v25h-21Z M223 73l8-13 8 13Z" fill="#f3e5bc"/>
        <path d="m208 75 1-6m22 2v-3m-10 23v7M46 109l-6 8h12Z" stroke="#773f20" strokeWidth="2.5"/>
        <path fill="#66723e" d="m159 107 10-18 10 18h-9v8h-3v-8Zm15 1 12-25 10 25h-9v7h-3v-7Z"/>
      </g>
      {mapTile && <image href={mapTile} x="34" y="28" width="214" height="97" preserveAspectRatio="xMidYMid slice"/>}
      <g className="c17-trailwalk">
        <g className="c17-step">
          <svg width="36" height="42" viewBox="216 630 80 94">
            <image href={dragonSide} width="512" height="768"/>
          </svg>
        </g>
      </g>
    </svg>
    <strong>小龍正在探路</strong>
    <span>{proverb}</span>
  </div>
}
