import { FieldBook, finds } from '../../assets/map/atlas/FieldBook.tsx';
import '../../assets/map/atlas/field.css';
/** 城鎮地圖：右上角的羊皮紙小圖，點開看全鎮（docs/small-map.md）。只畫走過的地方 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Zone } from '../content/schema.ts';
import { cleared, streetOf } from '../../assets/map/streets/index.ts';
import { kindOf } from '../engine/streets.ts';
import { landmarks, spotOn, trace, SIGHT, type Landmark } from '../engine/chart.ts';
import { groundAt, tileAt, TILE, type Ground } from '../engine/map.ts';
import { folkName } from './content.ts';
import { boots, on } from './world/link.ts';
import type { Pin } from './world/ZoneScene.ts';

type Points = readonly (readonly [number, number])[];
const INK = '#3a2817';
const WASH: Record<Ground, string> = { grass: '#e6d8a8', dirt: '#cfae78', cobble: '#c9b38c', flag: '#d5c6a2', water: '#a9bdb4', rock: '#cdbb92' };
const DOT = { main: '#8f2d1b', taken: '#2f5d7c', open: '#2f5d7c' } as const, SIGN = { main: '！', taken: '！', open: '？' } as const;

/** 把整張圖畫成墨線羊皮紙，再依足跡擦出看得見的部分。k 是一格幾個像素 */
function ink(town: Zone, k: number): HTMLCanvasElement {
  // 蓋了背景房屋的格子當成草地，才不會畫成一排樹
  const zone = cleared(town);
  const W = zone.rows[0]!.length, H = zone.rows.length, el = document.createElement('canvas');
  el.width = W * k; el.height = H * k;
  const g = el.getContext('2d')!, line = Math.max(1, k * 0.09);
  g.lineWidth = line; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  const path = (pts: readonly (readonly [number, number])[], fill?: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); } g.stroke(); };
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { g.fillStyle = WASH[tileAt(zone, c, r) === 'B' ? 'dirt' : groundAt(zone, c, r)]; g.fillRect(c * k, r * k, k + 1, k + 1); }
  // 路邊與岸邊的墨線
  const edge = (t: string) => (t === '~' ? 'w' : '=:B'.includes(t) ? 'p' : '');
  g.globalAlpha = 0.55;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const me = edge(tileAt(zone, c, r));
    if (c + 1 < W && me !== edge(tileAt(zone, c + 1, r))) path([[c + 1, r], [c + 1, r + 1]]);
    if (r + 1 < H && me !== edge(tileAt(zone, c, r + 1))) path([[c, r + 1], [c + 1, r + 1]]);
  }
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const t = tileAt(zone, c, r), odd = (c * 7 + r * 13) % 4;
    if (t === '~' && odd === 0) path([[c + 0.1, r + 0.5], [c + 0.35, r + 0.38], [c + 0.6, r + 0.5], [c + 0.85, r + 0.38]]);
    if (t === '#') path([[c + 0.1, r + 0.85], [c + 0.45, r + 0.2 + odd * 0.05], [c + 0.85, r + 0.85]]);
    if (t === 'B') path([[c, r + 0.5], [c + 1, r + 0.5]]);
  }
  g.globalAlpha = 1;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (tileAt(zone, c, r) === 'T') path([[c + 0.5, r + 0.05], [c + 0.88, r + 0.72], [c + 0.12, r + 0.72]], '#a9ad72');
  // 進不去的房子只畫淡淡的屋頂，不畫門
  g.globalAlpha = 0.5;
  for (const { art, at: [x, y] } of streetOf(zone.id).houses) {
    const { size: [w, d], homes } = kindOf(art), foot = y + d;
    if (homes && foot > 0.5 && y < H) path([[x + 0.15, foot - 0.1], [x + 0.15, foot - 0.9], [x + 0.6, foot - 1.5], [x + w - 0.6, foot - 1.5], [x + w - 0.15, foot - 0.9], [x + w - 0.15, foot - 0.1]], '#d8c79c');
  }
  g.globalAlpha = 1;
  for (const o of zone.objects) {
    if (o.kind !== 'building' || !o.size) continue;
    const [x, y] = o.at, [w, h] = o.size, eave = y + h * 0.55;
    path([[x + 0.12, eave], [x + w - 0.12, eave], [x + w - 0.12, y + h - 0.05], [x + 0.12, y + h - 0.05]], '#efe2bd');
    path([[x + 0.02, eave], [x + Math.min(0.7, w * 0.25), y + 0.12], [x + w - Math.min(0.7, w * 0.25), y + 0.12], [x + w - 0.02, eave]], '#b5653f');
    if (o.door) { g.fillStyle = INK; g.fillRect((o.door.at[0] + 0.3) * k, (y + h - 0.55) * k, 0.4 * k, 0.5 * k); }
  }
  return el;
}

/** 大圖只畫一次，直接在底圖上遮罩。小圖保留底圖和走過的足跡，沿路補畫。 */
function chart(base: HTMLCanvasElement, k: number, sight: number, mini = false) {
  const layer = () => {
    const el = document.createElement('canvas');
    el.width = base.width; el.height = base.height;
    return el;
  };
  const sheet = mini ? layer() : base, veil = layer();
  const g = sheet.getContext('2d')!, v = veil.getContext('2d')!;
  const reach = SIGHT * k * (1 + sight), radius = Math.ceil(reach * 1.15) + 1;
  let previous: Points = [];
  function update(points: Points) {
    // 讀另一個存檔、退回先前的進度時，不能看見舊的足跡。
    const append = previous.length <= points.length && previous.every(([c, r], i) => points[i]![0] === c && points[i]![1] === r);
    if (!append) v.clearRect(0, 0, veil.width, veil.height);
    for (let i = append ? previous.length : 0; i < points.length; i++) {
      const [c, r] = points[i]!;
      const x = (c + 0.5) * k, y = (r + 0.5) * k, s = v.createRadialGradient(x, y, reach * 0.72, x, y, reach * 1.15);
      s.addColorStop(0, '#000'); s.addColorStop(1, '#0000'); v.fillStyle = s;
      v.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    previous = points;
    if (mini) { g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(veil, 0, 0);
    return sheet;
  }
  return { sheet, update };
}

/** 地圖換了物件或走到新地方時才重畫 */
const signOf = (zone: Zone, points: Points) => `${zone.id}/${points.length}/${zone.objects.map((o) => o.id).join()}`;

const VIEW = 92, STEP = 8;
export function MiniMap({ zone, points, pins, onTrace, onOpen }: { zone: Zone; points: Points; pins: readonly Pin[]; /** 走到新的地方 */ onTrace: (points: [number, number][]) => void; onOpen: () => void }) {
  const box = useRef<HTMLCanvasElement>(null), at = useRef<[number, number] | null>(null);
  const { sight } = boots;
  // 足跡變動只更新迷霧；房子位置、外形或門口改變才重畫地形。
  const buildings = zone.objects.filter((o) => o.kind === 'building').map((o) => [o.at, o.size, o.door?.at]);
  const base = useMemo(() => ink(zone, STEP * 2), [zone.id, zone.rows, JSON.stringify(buildings)]);
  const { sheet, update } = useMemo(() => chart(base, STEP * 2, sight, true), [base, sight]);
  useLayoutEffect(() => { update(points); }, [update, points]);
  const paint = () => {
    const g = box.current?.getContext('2d'), k = STEP * 2, size = VIEW * 2;
    if (!g || !at.current) return;
    const [x, y] = at.current.map((v) => (v / TILE) * k) as [number, number], clamp = (v: number, full: number) => (full <= size ? (full - size) / 2 : Math.min(Math.max(v - size / 2, 0), full - size));
    const left = clamp(x, sheet.width), top = clamp(y, sheet.height);
    g.clearRect(0, 0, size, size); g.drawImage(sheet, -left, -top);
    // 目標在畫面外時，貼在邊上指出方向
    const dot = (cx: number, cy: number, r: number, color: string) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff6e0'; g.stroke(); };
    const stay = (v: number) => Math.min(Math.max(v, 16), size - 16);
    for (const pin of [...pins].reverse()) { const p = !pin.shy && spotOn(zone, pin.id); if (p && (pin.kind !== 'open' || points.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= SIGHT * (1 + sight)))) dot(stay(p[0] * k - left), stay(p[1] * k - top), 10, DOT[pin.kind]); }
    g.beginPath(); g.arc(x - left, y - top, 9, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  };
  const live = useRef({ paint, points, onTrace }); live.current = { paint, points, onTrace };
  useEffect(() => on('tread', (x, y) => {
    const [px, py] = at.current ?? [-99, -99];
    if (Math.hypot(px - x, py - y) < 2) return;
    at.current = [x, y];
    const more = trace(live.current.points, x, y);
    if (more) live.current.onTrace(more);
    live.current.paint();
  }), []);
  useEffect(() => { at.current = null; }, [zone.id]);
  useEffect(paint, [sheet, points, JSON.stringify(pins)]);
  return <button type="button" className="mini" onClick={onOpen} aria-label={`打開${zone.name}的地圖`}><canvas ref={box} width={VIEW * 2} height={VIEW * 2} /><span>{zone.name}</span></button>;
}

export function TownMap({ head, zone, points, pins, here, onGo }: { /** 面板的分頁列 */ head: ReactNode; zone: Zone; points: Points; pins: readonly Pin[]; here: readonly [number, number]; onGo: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), W = zone.rows[0]!.length, H = zone.rows.length;
  const [pick, setPick] = useState<Landmark | null>(null);
  const [book, setBook] = useState(false);
  const { all, count } = finds({zone: zone.id, points});
  const { sight } = boots;
  const marks = useMemo(() => landmarks(zone, points, sight), [signOf(zone, points), sight]);
  const goals = pins.flatMap((pin) => { const p = !pin.shy && spotOn(zone, pin.id); return p && (pin.kind !== 'open' || marks.some((m) => Math.hypot(m.c - p[0], m.r - p[1]) < 3)) ? [{ pin, p }] : []; });
  useEffect(() => {
    if (book) return;
    const el = chart(ink(zone, 40), 40, sight).update(points), host = box.current!; el.setAttribute('aria-hidden', 'true');
    host.prepend(el);
    return () => el.remove();
  }, [book, sight, signOf(zone, points)]);
  const place = ([c, r]: readonly [number, number]) => ({ left: `${(c / W) * 100}%`, top: `${(r / H) * 100}%` });
  /** 邊緣的字往內收，不被裁掉 */
  const tucked = (at: readonly [number, number]) => { const { left, top } = place(at); return { left: `clamp(20px, ${left}, calc(100% - 20px))`, top: `clamp(11px, ${top}, calc(100% - 11px))` }; };
  // 手指比圖上的小人大：點在附近就選最近的一個
  const touch = (e: React.MouseEvent) => {
    const b = box.current!.getBoundingClientRect(), c = ((e.clientX - b.left) / b.width) * W, r = ((e.clientY - b.top) / b.height) * H;
    const near = marks.map((m) => ({ m, d: Math.hypot(m.c - c, m.r - r) - (m.kind === 'building' ? 0.4 : 0) })).sort((x, y) => x.d - y.d)[0];
    setPick(near && near.d < 2.6 ? near.m : null);
  };
  if (book) return <FieldBook zone={zone.id} points={points} name={zone.name} back={() => setBook(false)} />;
  return (
    <section className="sheet town">{head}
      <div className="town-name"><h2>{zone.name}</h2>{all.length > 0 && <button className="folio" type="button" onClick={() => setBook(true)}>山海手札 {count}/{all.length}</button>}</div>
      <div className="scroll">
        <div className="townmap" ref={box} style={{ aspectRatio: `${W} / ${H}` }} onClick={touch}>
          {marks.filter((m) => m.kind !== 'npc').map((m) => <span key={m.id} className={m.kind} style={tucked([m.c, m.kind === 'building' ? m.r + 1 : m.r])}>{m.kind === 'exit' ? '出口' : m.name}</span>)}
          {marks.filter((m) => m.kind === 'npc').map((m) => <i key={m.id} className="folk" style={place([m.c, m.r])} />)}
          {goals.map(({ pin, p }) => <b key={pin.id} className={pin.kind} style={place([p[0], p[1] - 0.7])}>{SIGN[pin.kind]}</b>)}
          <i className="me" style={place([here[0] / TILE, here[1] / TILE])} aria-label="你在這裡" />
          {pick && <i className="ring" style={place([pick.c, pick.r])} />}
        </div>
      </div>
      {pick ? <div className="picked"><p><b>{folkName(pick.name)}</b></p><button type="button" className="go" onClick={() => onGo(pick.id)}>走過去</button></div>
        : <p className="soft">{marks.length ? '點一個人或一棟房子，就帶你走過去。' : '走到哪裡，地圖就畫到哪裡。'}</p>}
    </section>
  );
}
