import { useLayoutEffect, useRef, type ReactNode } from 'react';

type Point = { x: number; y: number };
type Command = 'in' | 'out' | 'home' | 'fit';
const bound = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));
const offset = (n: number, sheet: number, frame: number) => sheet <= frame ? (frame - sheet) / 2 : bound(n, frame - sheet, 0);
const span = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** 地圖縮小時，手指離兩個圖示的距離只差這麼多像素，就分不出想點哪一個 */
const CLOSE = 4;

/** 同一張圖。地標仍用百分比定位，只有紙張變大，觸控區和字不跟著放大。 */
export function ZoomSheet({ children, me, size, kmPerUnit, onRead, focus }: {
  focus?: readonly [number,number] | undefined;
  onRead?: ((x:number,y:number)=>void) | undefined;
  children: ReactNode; me: readonly [number, number]; size: readonly [number, number]; kmPerUnit: number;
}) {
  const read=useRef(onRead);
  useLayoutEffect(()=>{read.current=onRead;},[onRead]);
  const frame = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), scale = useRef<HTMLSpanElement>(null);
  const act = useRef<(command: Command) => void>(() => {});
  const centerView = useRef<(x:number,y:number)=>void>(()=>{});
  const [w, h] = size, [mx, my] = me;
  useLayoutEffect(() => {
    const box = frame.current!, page = paper.current!, ruler = scale.current!;
    const fingers = new Map<number, Point>(), controller = new AbortController(), signal = controller.signal;
    let width = 0, height = 0, zoom = 1, fit = 1, x = 0, y = 0, moved = false, start = { x: 0, y: 0 };
    const limit = (z: number) => bound(z, fit, 2400 / w);
    const paint = () => {
      x = offset(x, w * zoom, width); y = offset(y, h * zoom, height);
      page.style.width = w * zoom + 'px';
      page.style.setProperty('--pin', String(bound(zoom * 1.5, .34, 1)));
      page.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      // 讓附在工具列的比例尺隨地圖變動，避免移到圖外就讀不到距離。
      const km = [100, 50, 20, 10, 5, 2, 1].find(d => d * zoom / kmPerUnit <= 62) ?? 1;
      ruler.textContent = km + ' 公里';
      ruler.style.setProperty('--measure', km * zoom / kmPerUnit + 'px');
    };
    const locate = () => {
      zoom = limit(Math.max(zoom, 800 / w));
      x = width / 2 - mx * zoom; y = height / 2 - my * zoom; paint();
    };
    centerView.current = (a,b) => {
      zoom=limit(Math.max(.68,Math.min(width/280,height/400)));
      x=width/2-a*zoom; y=height/2-b*zoom; paint();
    };
    const resize = () => {
      const cx = (width / 2 - x) / zoom, cy = (height / 2 - y) / zoom, fitted = zoom === fit, first = !width;
      width = box.clientWidth; height = box.clientHeight;
      if (!width || !height) return;
      fit = Math.min(width / w, height / h);
      if (first) { zoom = fit; locate(); return; }
      zoom = fitted ? fit : limit(zoom);
      x = width / 2 - cx * zoom; y = height / 2 - cy * zoom; paint();
    };
    const change = (factor: number, from: Point, to = from) => {
      const next = limit(zoom * factor);
      x = to.x - (from.x - x) * next / zoom;
      y = to.y - (from.y - y) * next / zoom;
      zoom = next; paint();
    };
    act.current = cmd => {
      if (cmd === 'home') locate();
      else if (cmd === 'fit') { zoom = fit; paint(); }
      else change(cmd === 'in' ? 1.4 : 1 / 1.4, { x: width / 2, y: height / 2 });
    };
    const point = (e: MouseEvent) => {
      const rect = box.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const gesture = () => {
      const [a, b] = Array.from(fingers.values()) as [Point, Point?];
      return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(8, span(a,b)) } : { ...a, span: 1 };
    };
    box.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const p = point(e);
      if (!fingers.size) { start = p; moved = false; } else moved = true;
      fingers.set(e.pointerId, p);
      (e.target as Element).setPointerCapture(e.pointerId);
    }, { signal });
    box.addEventListener('pointermove', e => {
      if (!fingers.has(e.pointerId)) return;
      const p = point(e);
      if (!moved && span(start,p) < 6) return;
      moved = true;
      const before = gesture();
      fingers.set(e.pointerId,p);
      const after = gesture();
      change(after.span / before.span, before, after);
    }, { signal });
    const release = (e: PointerEvent) => { fingers.delete(e.pointerId); };
    for (const event of ['pointerup','pointercancel','lostpointercapture'] as const) box.addEventListener(event, release, { signal });
    box.addEventListener('click', e => {
      if (!e.detail) return;
      if (moved) { e.preventDefault(); e.stopPropagation(); return; }
      // 全圖上的按鈕仍保持 44 像素。兩個按鈕重疊時，選手指最靠近的地點。
      const tapped = (e.target as Element).closest('button.stop');
      if (!tapped) return;
      // 手機會把觸點吸到最上面那顆按鈕的中心，擠在一起時就選到別的。一律用手指真正落下的位置，保留圈內 44 像素。
      const original=(e as PointerEvent).pointerType==='touch';
      const frame=box.getBoundingClientRect();
      const px=original ? frame.left+start.x : e.clientX, py=original ? frame.top+start.y : e.clientY;
      let nearest = tapped, best = Infinity, rival: Element | null = null, second = Infinity;
      for (const option of Array.from(page.querySelectorAll<HTMLButtonElement>('button.stop'))) {
        const r = option.getBoundingClientRect();
        if (px < r.left || px > r.right || py < r.top || py > r.bottom) continue;
        const d = Math.hypot(px - r.left - r.width / 2, py - r.top - r.height / 2);
        if (d < best) { rival = nearest; second = best; best = d; nearest = option; } else if (d < second) { rival = option; second = d; }
      }
      if(read.current && original && best===Infinity) {
        e.stopPropagation();
        const r=page.getBoundingClientRect();
        if(px>=r.left && px<=r.right && py>=r.top && py<=r.bottom)
          read.current?.((px-r.left)*w/r.width,(py-r.top)*h/r.height);
        return;
      }
      // 矮的手機看整張圖時，小圖會疊在一起。分不出是哪一隻，就先在手指這裡放大，再點一次
      const roomy = limit(800 / w);
      if (zoom < roomy - .01 && second - best < CLOSE && [nearest, rival!].some(o => o.matches('.foe-pin'))) {
        e.stopPropagation();
        change(roomy / zoom, { x: px - frame.left, y: py - frame.top });
        return;
      }
      if (nearest !== tapped) { e.stopPropagation(); (nearest as HTMLButtonElement).click(); }
    }, { signal, capture: true });
    box.addEventListener('wheel', e => {
      e.preventDefault();
      change(Math.exp(bound(-e.deltaY * (e.deltaMode ? .04 : .002), -.5, .5)), point(e));
    }, { signal, passive: false });
    box.addEventListener('focusin', e => {
      const target = e.target as HTMLElement;
      if (target.matches('.stop:focus-visible')) {
        x = width / 2 - target.offsetLeft - target.offsetWidth / 2;
        y = height / 2 - target.offsetTop - target.offsetHeight / 2; paint();
      }
    }, { signal });
    resize();
    const observer = new ResizeObserver(resize); observer.observe(box);
    return () => { observer.disconnect(); controller.abort(); };
  }, [mx,my,w,h,kmPerUnit]);
  useLayoutEffect(()=>{ if(focus)centerView.current(...focus); },[focus]);
  return <>
    <div className="atlas-window" ref={frame}>
      <div className="sheetmap" style={{ aspectRatio: w + '/' + h }} ref={paper} onClick={e=>{
        if (!onRead || (e.target as Element).closest('button')) return;
        const r=e.currentTarget.getBoundingClientRect();
        onRead((e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height);
      }}>{children}</div>
    </div>
    <div role="group" aria-label="地圖大小與位置" className="atlas-tools">
      <button type="button" aria-label="縮小地圖" onClick={() => act.current('out')}>−</button>
      <span ref={scale} />
      <button type="button" aria-label="放大地圖" onClick={() => act.current('in')}>＋</button>
      <button type="button" onClick={() => act.current('fit')}>全圖</button>
      <button type="button" onClick={() => act.current('home')}>我在哪</button>
    </div>
  </>;
}
