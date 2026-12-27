/** 沙盤〈水往哪裡流〉：推高、挖低、下雨，看水自己找路。規則在 src/engine/sand/，畫法在 paint.ts（docs/sand.md） */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { advance, begin, inTray, rainOf, shower, taskOf, TASKS, type Id, type Run } from '../../engine/sand/tasks.ts';
import { DT, H, press, stroke, W } from '../../engine/sand/tray.ts';
import { kept, keep, pack, unpack } from './keep.ts';
import { painter, side } from './paint.ts';

/** 筆刷半徑幾格；劃一筆大約改變幾公分；停著不動每秒幾公分 */
const WIDE = 4, PASS = 1.5, HOLD = 4;
/** 打開時水已經流到哪裡；減少動態時一次算完幾秒 */
const HEAD = Math.round(5 / DT), SETTLE = 24, BACK = 10;
type Pt = [number, number];
type Panel = 'tasks' | 'about' | null;
const mL = (n: number): string => Math.round(n).toLocaleString('zh-TW');

/** 挑戰做到哪裡了 */
function gauge(r: Run): string {
  const raining = r.left > 0;
  switch (r.task.id) {
    case 'free': return `盤子裡有水 ${mL(inTray(r))} 毫升・盤尾每秒流出 ${mL(r.flow)} 毫升`;
    case 'wheel': return `流過水車的水：每秒 ${mL(r.wheel)} 毫升，要 20`;
    case 'lake': return `湖裡有 ${mL(r.lake)} 毫升，要 500`;
    case 'huts': { const wet = r.hit.filter(Boolean).length; return !r.showers ? '準備好了，就按「漲大水」' : raining ? `大水來了，進水的小屋：${wet} 間` : wet ? `這一次有 ${wet} 間進水。改一改，再漲一次` : '三間都是乾的'; }
    case 'ridge': return r.showers ? `左邊流出 ${mL(r.sides[0])} 毫升，右邊流出 ${mL(r.sides[1])} 毫升` : '先下一場雨，看看兩邊各流出多少';
    case 'slow': return r.showers ? `最大的一股：每秒 ${mL(r.peak)} 毫升・流出 ${mL(r.sides[0] + r.sides[1])}／${mL(rainOf(r.task))} 毫升` : '先下一場雨，看看最大的一股有多大';
  }
}

export function SandTable({ still: asked, onClose }: { still: boolean; onClose: () => void }) {
  const store = useRef(kept()), still = asked || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const run = useRef<Run>(null!); run.current ??= warm(taskOf('free'), store.current.z ? unpack(store.current.z) : undefined);
  const map = useRef<HTMLCanvasElement>(null), cut = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null);
  const past = useRef<Float32Array[]>([]), hand = useRef<{ from: Pt; at: Pt; to: Pt; moved: number; id: number } | null>(null), cursor = useRef<Pt | null>(null), fresh = useRef(true);
  /** 減少動態：還要在背後算幾步 */
  const todo = useRef(still ? Math.round(SETTLE / DT) : 0);
  const [dig, setDig] = useState(true), [lines, setLines] = useState(true), [paths, setPaths] = useState(false), [cutting, setCutting] = useState(() => window.innerHeight >= 740), [row, setRow] = useState(38), [wash, setWash] = useState(false);
  const [panel, setPanel] = useState<Panel>(null), [said, setSaid] = useState(''), [meter, setMeter] = useState(''), [raining, setRaining] = useState(false), [won, setWon] = useState(false), [undo, setUndo] = useState(0), [done, setDone] = useState(store.current.done);
  const look = useRef({ dig, lines, paths, cutting, row }); look.current = { dig, lines, paths, cutting, row };

  const save = useCallback(() => { if (run.current.task.id === 'free') store.current.z = pack(run.current.t.z); keep(store.current); }, []);
  /** 沙或雨變了：減少動態時重新算一段，再換成結果 */
  const stir = () => { if (still) todo.current = Math.round((SETTLE + run.current.left * DT) / DT); };

  useEffect(() => {
    const canvas = map.current!, draw = painter(canvas);
    let raf = 0, last = 0, tick = 0, shown = true;
    const fit = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = box.current!, wide = Math.floor(Math.min(w, (h * W) / H)), dense = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.width = `${wide}px`; canvas.style.height = `${(wide * H) / W}px`; canvas.width = wide * dense; canvas.height = (wide * dense * H) / W; box.current!.style.setProperty('--wide', `${wide}px`);
      shown = false;
    });
    fit.observe(box.current!);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const r = run.current, gone = Math.min(.05, (now - last) / 1000); last = now; tick++;
      // 手指按著：移動時沿著路畫，停著就一直長高或挖深
      const h = hand.current, way = look.current.dig ? -1 : 1;
      if (h) {
        const [a, b] = [h.at, h.to], far = Math.hypot(b[0] - a[0], b[1] - a[1]);
        h.moved += far > .3 ? stroke(r.t, a, b, WIDE, way * PASS) : press(r.t, b[0], b[1], WIDE, way * HOLD * gone);
        if (far > .3) h.at = b;
        fresh.current = true; cursor.current = [...b]; stir();
      }
      const was = r.done;
      let paint = !still || !!h || fresh.current || !shown;
      // 照真的時間往前走；算超過 5 毫秒就先畫，水流得慢一點，結果不變
      if (!still) { const t0 = performance.now(); for (let n = Math.max(1, Math.round(gone / DT)); n-- && performance.now() - t0 < 5;) advance(r); }
      else if (todo.current > 0 && !h) { for (let n = Math.min(60, todo.current); n--; todo.current--) advance(r); if (todo.current <= 0) paint = true; }
      if (r.wash && tick % 12 === 0 && (!still || todo.current > 0)) fresh.current = true;
      const v = look.current;
      if (paint) {
        const c = cursor.current, again = fresh.current && (!h || tick % 2 === 0);
        draw(r, { lines: v.lines, paths: v.paths, row: v.cutting ? v.row : null, still, brush: c && (h || document.activeElement === canvas && canvas.dataset.keys) ? { x: c[0], y: c[1], r: WIDE, dig: v.dig } : null }, again);
        if (again) fresh.current = false;
        shown = true;
        if (v.cutting && cut.current) side(cut.current, r, v.row);
      }
      if (tick % 12 === 0) { setMeter(still && todo.current > 0 ? '水正在流，等一下就看得到結果……' : gauge(r)); setRaining(r.left > 0); }
      if (r.done && !was) {
        setWon(true); setSaid('');
        if (!store.current.done.includes(r.task.id)) { store.current.done = [...store.current.done, r.task.id]; setDone(store.current.done); }
        keep(store.current);
      }
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
    const see = () => { if (document.hidden) { cancelAnimationFrame(raf); hand.current = null; save(); } else start(); };
    document.addEventListener('visibilitychange', see); start();
    return () => { cancelAnimationFrame(raf); fit.disconnect(); document.removeEventListener('visibilitychange', see); save(); };
  }, []);

  const remember = () => { past.current = [...past.current, Float32Array.from(run.current.t.z)].slice(-BACK); setUndo(past.current.length); };
  const spot = (e: PointerEvent): Pt => { const b = map.current!.getBoundingClientRect(), s = b.width / W; return [Math.max(0, Math.min(W - 1, (e.clientX - b.left) / s - .5)), Math.max(0, Math.min(H - 1, (e.clientY - b.top) / s - .5))]; };
  const told = (moved: number) => setSaid(`這一筆${look.current.dig ? '挖掉' : '堆上'} ${mL(moved)} 立方公分的沙`);
  const down = (e: PointerEvent<HTMLCanvasElement>) => { if (hand.current || !e.isPrimary) return; e.currentTarget.setPointerCapture(e.pointerId); delete e.currentTarget.dataset.keys; remember(); const p = spot(e); hand.current = { from: p, at: p, to: p, moved: 0, id: e.pointerId }; };
  const drag = (e: PointerEvent) => { if (hand.current?.id === e.pointerId) hand.current.to = spot(e); };
  const up = (e: PointerEvent) => { const h = hand.current; if (h?.id !== e.pointerId) return; hand.current = null; fresh.current = true; told(h.moved); setRow(Math.round((h.from[1] + h.to[1]) / 2)); save(); };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const [x, y] = cursor.current ?? [W / 2, H / 2], go = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, Pt>)[e.key];
    e.currentTarget.dataset.keys = '1';
    if (go) { cursor.current = [Math.max(0, Math.min(W - 1, x + go[0])), Math.max(0, Math.min(H - 1, y + go[1]))]; setRow(Math.round(cursor.current[1])); fresh.current = true; }
    else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) remember(); told(press(run.current.t, x, y, WIDE, look.current.dig ? -.8 : .8)); fresh.current = true; stir(); }
    else return;
    e.preventDefault();
  };
  const swap = (z: Float32Array) => { run.current.t.z.set(z); fresh.current = true; stir(); };
  const back = () => { const z = past.current.pop(); if (z) { swap(z); setUndo(past.current.length); setSaid('退回一步，水照樣流'); } };
  /** 換一盤，或把這一盤的沙和水都倒回一開始的樣子 */
  const lay = (id: Id, z?: ArrayLike<number>) => { save(); run.current = warm(taskOf(id), z); run.current.wash = wash; fresh.current = true; setWon(false); setSaid(''); setMeter(gauge(run.current)); stir(); };
  const over = () => { remember(); lay(run.current.task.id); setSaid('倒回一開始的樣子。想要剛才的沙，按「退一步」'); };
  const pick = (id: Id) => { past.current = []; setUndo(0); lay(id, id === 'free' && store.current.z ? unpack(store.current.z) : undefined); shut(); };
  const rain = () => { shower(run.current); setRaining(run.current.left > 0); stir(); };
  const open = (p: Panel) => { opener.current = document.activeElement as HTMLElement; setPanel(p); }, shut = () => setPanel(null);
  // 紙條收起來以後，焦點回到打開它的那一顆
  useEffect(() => { if (!panel) opener.current?.focus(); }, [panel]);

  const { task } = run.current, free = task.id === 'free';
  const chip = (name: string, on: boolean, flip: () => void) => <button type="button" aria-pressed={on} onClick={flip}>{name}</button>;
  return <section className="sheet sand">
    <div className="sand-in" inert={!!panel}>
      <header><h2>水往哪裡流</h2><button type="button" className="quiet" onClick={() => open('tasks')}>試試看</button><button type="button" className="quiet" onClick={() => open('about')}>說明</button>
        <button type="button" className="shut" data-back aria-label="闔上" autoFocus onClick={onClose}>×</button></header>
      <div className={`sand-aim ${won ? 'won' : ''}`} role="status">{won ? <p><b>做到了！</b>{task.after}</p> : <p>{!free && <b>{task.name}　</b>}{task.goal}</p>}</div>
      <p className="sand-meter">{meter}</p>
      <div className="sand-box" ref={box}><div>
        <canvas ref={map} tabIndex={0} role="application" aria-label="沙盤。方向鍵移動，空白鍵推高或挖低" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onContextMenu={(e) => e.preventDefault()} />
        <p className="sand-said" role="status">{said}</p>
      </div></div>
      {cutting && <figure className="sand-cut"><canvas ref={cut} width={768} height={150} role="img" aria-label="從側面看紅色虛線那一排：沙有多高，水停在哪裡" />
        <input type="range" min={0} max={H - 1} value={row} aria-label="看哪一排的側面" onChange={(e) => { setRow(Number(e.target.value)); fresh.current = true; }} /></figure>}
      <div className="sand-chips" role="group" aria-label="看什麼">{chip('等高線', lines, () => { setLines(!lines); fresh.current = true; })}{chip('水量', paths, () => { setPaths(!paths); fresh.current = true; setSaid(paths ? '' : '線愈粗，匯到那裡的雨愈多'); })}{chip('側面', cutting, () => { setCutting(!cutting); fresh.current = true; })}{chip('沖沙', wash, () => { run.current.wash = !wash; setWash(!wash); stir(); setSaid(wash ? '沙不會動了' : '水會帶走沙，流得慢的地方就放下'); })}</div>
      <div className="sand-tools" role="group" aria-label="動手">
        <button type="button" aria-pressed={!dig} onClick={() => setDig(false)}><i>▲</i>推高</button><button type="button" aria-pressed={dig} onClick={() => setDig(true)}><i>▼</i>挖低</button>
        <button type="button" className={raining ? 'on' : ''} onClick={rain}><i>☂</i>{raining ? '停' : task.shower.name}</button>
        <button type="button" disabled={!undo} onClick={back}><i>↶</i>退一步</button><button type="button" onClick={over}><i>⟲</i>重來</button></div>
    </div>
    {panel && <div className="leave-ask"><section className="sheet" role="dialog" aria-modal="true" aria-labelledby="sand-more">
      <header><h2 id="sand-more">{panel === 'tasks' ? '試試看' : '這盤沙怎麼算'}</h2><button type="button" className="shut" data-back aria-label="關閉" autoFocus onClick={shut}>×</button></header>
      <div className="scroll">{panel === 'tasks' ? <><p className="soft">想試哪一盤都可以，沒有時間限制，也不會扣東西。辦法不只一種。</p>
        {TASKS.map((t) => <button key={t.id} type="button" className="found" aria-current={t.id === task.id || undefined} onClick={() => pick(t.id)}><span><b>{t.name}</b><small>{[t.id === task.id && '正在玩', done.includes(t.id) && '做到了'].filter(Boolean).join('・')}</small></span><span>{t.goal}</span></button>)}</> : <About />}</div>
    </section></div>}
  </section>;
}
const warm = (...a: Parameters<typeof begin>): Run => { const r = begin(...a); for (let n = 0; n < HEAD; n++) advance(r); return r; };

const About = () => <>
  <p>盤子裡有 {(W * H).toLocaleString('zh-TW')} 個小方格，一格是 1 公分見方。每一格都記著沙有多高、水有多深。水面高的那一格，會把水推給旁邊低的那一格，一秒算 120 次。</p>
  <p>所以一格的水深 1 公分，就是 1 立方公分，也就是 1 毫升。</p>
  <h3>地圖怎麼看</h3>
  <p>同一條棕色的線上，每個地方一樣高。隔壁一條線，差 1 公分。線擠在一起的地方比較陡，線離得遠的地方比較平。</p>
  <p>打開「水量」，藍線愈粗，表示有愈多格的雨會匯到那裡。打開「側面」，可以看紅色虛線那一排的沙和水。</p>
  <h3>哪裡和真的河不一樣</h3>
  <p>這是一盤想像的沙，不是真的河。水不會滲進沙裡，也不會晒乾。雨下得比真的大很多，好讓你馬上看到結果。</p>
  <p>沒有打開「沖沙」的時候，沙不會被水帶走。打開以後，沙走得比真的快很多。</p>
  <p>真的蓋堤防，還要看土牢不牢、雨下多久。這盤沙不能告訴你家旁邊會不會淹水。下大雨的時候，聽大人和政府發布的消息。</p>
</>;
