/** 只畫回饋。由遊戲傳入當前數值、上一幕的數值、圖檔網址與文字。 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'

type Gauge = {
  value: number
  max: number
  before?: number
  beforeMax?: number
  label?: string
}

function ratio(value: number, max: number) {
  return max > 0 && Number.isFinite(value) ? Math.min(1, Math.max(0, value / max)) : 0
}

function Channel({ value, max, before = value, beforeMax = max, label, kind, rollover }: Gauge & {
  kind: 'gold' | 'safe' | 'worn' | 'danger' | 'true'
  rollover?: boolean
}) {
  const from = ratio(before, beforeMax)
  const to = ratio(value, max)
  const motion = rollover ? 'roll' : from === to ? 'rest' : kind !== 'gold' && from > to ? 'loss' : 'flow'
  return <span className="c17-channel" data-ink={kind}
    style={{ '--old': from, '--new': to } as CSSProperties}
    role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1, max)}
    aria-valuenow={Math.max(0, Math.min(value, max))}>
    <span className="c17-well" key={[motion, from, to].join('-')} data-motion={motion}>
      {motion === 'loss' && <span className="c17-trail"/>}
      <span className="c17-liquid"/>
    </span>
  </span>
}

export function XPBar({ size, leveled = false, label = '經驗', ...gauge }: Gauge & {
  size: 'party' | 'result' | 'companion'
  leveled?: boolean
}) {
  return <span className="c17-xp" data-size={size}>
    {size !== 'party' && <span className="c17-caption">{label}<span>{gauge.value} / {gauge.max}</span></span>}
    <Channel {...gauge} label={label} kind="gold" rollover={leveled}/>
  </span>
}

const conditions = { safe: '足夠', worn: '已耗過半', danger: '危急', true: '' }
export function VitalBar({ state, compact = false, label = state === 'true' ? '真名' : '體力', ...gauge }: Gauge & {
  state: keyof typeof conditions
  compact?: boolean
}) {
  const title = label + conditions[state]
  return <span className="c17-vital" data-compact={compact}>
    {!compact && <span className="c17-caption">{title}<span>{gauge.value} / {gauge.max}</span></span>}
    <Channel {...gauge} label={title} kind={state}/>
  </span>
}

type Upgrade = { name: string; portrait: string; level: number; gain: string; onClose?: () => void }
export function LevelUp({ name, portrait, level, gain, onClose }: Upgrade) {
  const [closed, setClosed] = useState(false)
  const finished = useRef(false)
  const callback = useRef(onClose)
  useEffect(() => { callback.current = onClose }, [onClose])
  function close() {
    if (finished.current) return
    finished.current = true
    setClosed(true)
    callback.current?.()
  }
  useEffect(() => {
    const timer = setTimeout(close, 1420)
    return () => clearTimeout(timer)
  }, [])
  if (closed) return null
  return <button type="button" className="c17-up" onClick={close}
    aria-label={name + '升到 ' + level + ' 級，' + gain + '。點一下跳過'}>
    <img alt="" src={portrait}/>
    <span aria-live="polite"><strong>{name}升到 {level} 級</strong>{gain}</span>
  </button>
}

function count(n: number) { return Math.min(5, Math.max(0, Math.trunc(n))) }

export function StarRow({ value, before = value, ready = false }: { value: number; before?: number; ready?: boolean }) {
  const n = count(value)
  const prior = count(before)
  const text = '技能星 ' + n + ' / 5' + (n > prior ? '，得到 ' + (n - prior) + ' 顆' : '') + (ready ? '，可放技能' : '')
  return <span className="c17-stars" data-ready={ready} role="img" aria-label={text}>
    <span className="c17-sockets" key={prior + '-' + n}>
      {[0, 1, 2, 3, 4].map(i => <span key={i} data-star={i >= n ? 'empty' : i < prior ? 'lit' : 'new'}/>)}
    </span>
    {ready && <span>可放技能</span>}
  </span>
}

type Loot = { image: string; name: string; quantity: number }
export function LootCard({ items }: { items: readonly Loot[] }) {
  if (!items.length) return null
  return <span className="c17-loot" role="group" aria-label="得到物品">
    {items.slice(0, 3).map(({ name, image, quantity }, i) =>
      <span className="c17-item" key={i}>
        <img src={image} loading="lazy" alt=""/>
        <span>{name}</span><strong>× {quantity}</strong>
      </span>)}
    {items.length > 3 && <span className="c17-more">還有 {items.length - 3} 件</span>}
  </span>
}

const seals = {
  accepted: ['接下任務', 'M12 5v14M5 12h14'],
  progress: ['新進展', 'M5 5l7 7-7 7M13 5l7 7-7 7'],
  completed: ['任務完成', 'M4 12l5 5L20 6'],
} as const
export function QuestBanner({ state, title }: { state: keyof typeof seals; title: string }) {
  const [label, glyph] = seals[state]
  return <span role="status" className="c17-quest" data-seal={state} key={state + title}>
    <span className="c17-wax">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={glyph} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
    <span><strong>{label}</strong>{title}</span>
  </span>
}

export function SaveMark({ failed = false }: { failed?: boolean }) {
  return <span role="status" className="c17-save" data-failed={failed}>
    <svg viewBox="0 0 40 36" aria-hidden="true" key={String(failed)} fill="currentColor">
      {!failed && <path className="c17-stroke" d="M2 32q15-3 34-1l-25 1z"/>}
      <g className="c17-pen">
        <path d="M5 30l6-12 3-3 2 3 4-1-1 3-6 2z"/>
        <g transform={failed ? 'translate(4 -4) rotate(15 20 13)' : undefined}>
          <path d="M13 16q5-11 20-13l-6 5 5-2-3 6-6 2 4 1-8 5 1-4-4 1z"/>
          <path fill="none" d="M16 16L29 6" stroke="#f7d690" strokeWidth="1.2"/>
        </g>
      </g>
      {failed && <path d="M24 24l10 10m0-10L24 34" fill="none" stroke="currentColor" strokeWidth="3"/>}
    </svg>
    {failed ? '存檔失敗' : '已存檔'}
  </span>
}

export { AnvilWork, BuffIcon, ChapterCard, Combo, CompareMark, ItemFrame, Loading } from './craft.tsx'
