/** 把沙盤畫成羊皮紙地圖：高低用顏色和左上方的光、每公分一條等高線、水是藍墨水。只讀盤面，不改它 */
import { contours, drain } from '../../engine/sand/drain.ts';
import { at, H, N, W } from '../../engine/sand/tray.ts';
import type { Prop, Run } from '../../engine/sand/tasks.ts';

export interface View { /** 等高線 */ lines: boolean; /** 雨水匯集的路 */ paths: boolean; /** 剖面在哪一排；null 是不看 */ row: number | null; /** 手指或游標在哪裡 */ brush: { x: number; y: number; r: number; dig: boolean } | null; /** 減少動態 */ still: boolean }
const INK = '#4a2f18', WATER = '#2f6a8c', KIND = 4, WET = 4;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const LOW = [240, 226, 189], HIGH = [196, 153, 96];
const LEAVES = 130;

/** 一格切成 k×k 小點，中間的值用旁邊四格內插 */
function each(k: number, f: (i: number, p: number, a: number, b: number) => void): void {
  for (let y = 0, i = 0; y < H * k; y++) {
    const v = Math.max(0, Math.min(H - 1.001, (y + .5) / k - .5)), j = v | 0, b = v - j;
    for (let x = 0; x < W * k; x++, i++) { const u = Math.max(0, Math.min(W - 1.001, (x + .5) / k - .5)), q = u | 0; f(i, j * W + q, u - q, b); }
  }
}
const blend = (g: Float32Array, p: number, a: number, b: number): number => (g[p]! * (1 - a) + g[p + 1]! * a) * (1 - b) + (g[p + W]! * (1 - a) + g[p + W + 1]! * a) * b;
const sheet = (k: number) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d')!; return { c, g, img: g.createImageData(W * k, H * k), k }; };

export function painter(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!, land = sheet(KIND), wet = sheet(WET);
  let thin = new Path2D(), bold = new Path2D(), marks: [string, number, number][] = [], ways: [number, Path2D][] = [], size = 0, big = 0, turn = 0;
  const tone = new Float32Array(N);
  /** 順水漂的小筆畫：位置和剩下的時間 */
  const drift = Array.from({ length: LEAVES }, () => ({ x: 0, y: 0, left: 0 }));
  const X = (x: number): number => (x + .5) * size;

  /** 粗線上寫幾公分。從幾個固定的地方找最近的線，推沙時數字才不會到處跳 */
  function label(text: string, list: number[]): void {
    for (const [ax, ay] of [[9, 12], [38, 12], [9, 36], [38, 36], [9, 60], [38, 60]] as const) {
      let best = 10, spot: [number, number] | null = null;
      for (let i = 0; i < list.length; i += 4) {
        const x = (list[i]! + list[i + 2]!) / 2, y = (list[i + 1]! + list[i + 3]!) / 2, far = Math.hypot(x - ax, y - ay);
        if (far < best && x > 2 && x < W - 3 && y > 2 && y < H - 3) { best = far; spot = [x, y]; }
      }
      if (spot && marks.every(([, x, y]) => Math.hypot(x - spot[0], y - spot[1]) > 6)) marks.push([text, ...spot]);
    }
  }

  /** 沙變了才重畫：底色、等高線、雨水匯集的路 */
  function ground({ t: { z } }: Run): void {
    const px = land.img.data;
    each(KIND, (i, p, a, b) => {
      const v = blend(z, p, a, b), dx = (z[p + 1]! - z[p]!) * (1 - b) + (z[p + W + 1]! - z[p + W]!) * b, dy = (z[p + W]! - z[p]!) * (1 - a) + (z[p + W + 1]! - z[p + 1]!) * a;
      const light = Math.max(-62, Math.min(26, (dx + dy) * 26)), grain = ((i * 7919) % 13) * .7 - 4, h = Math.min(1, v / 13);
      for (let c = 0; c < 3; c++) px[i * 4 + c] = mix(LOW[c]!, HIGH[c]!, h) + light * (c === 2 ? 1.15 : 1) + grain;
      px[i * 4 + 3] = 255;
    });
    land.g.putImageData(land.img, 0, 0);
    const trace = (list: number[]): Path2D => { const path = new Path2D(); for (let i = 0; i < list.length; i += 4) { path.moveTo(X(list[i]!), X(list[i + 1]!)); path.lineTo(X(list[i + 2]!), X(list[i + 3]!)); } return path; };
    thin = trace(contours(z, 1, (n) => n % 5 !== 0)); bold = new Path2D(); marks = [];
    for (const v of [5, 10]) { const list = contours(z, 1, (n) => n === v); bold.addPath(trace(list)); label(`${v}`, list); }
    const { gather, to } = drain(z), sets = [20, 60, 180, 540, Infinity];
    ways = sets.slice(0, -1).map((low, k) => {
      const path = new Path2D();
      for (let i = 0; i < N; i++) if (gather[i]! >= low && gather[i]! < sets[k + 1]! && to[i]! >= 0) { path.moveTo(X(i % W), X((i / W) | 0)); path.lineTo(X(to[i]! % W), X((to[i]! / W) | 0)); }
      return [(1 + k * 1.1) * size / 7, path];
    });
  }

  /** 雨剛落下的薄薄一層畫得很淡，匯成溪或積成湖才濃 */
  function water({ t: { h, qx, qy } }: Run): void {
    const px = wet.img.data;
    for (let p = 0; p < N; p++) { const d = h[p]!; tone[p] = d < .04 ? 0 : Math.min(1, d / 1.3 + (Math.abs(qx[p]!) + Math.abs(qy[p]!)) / 9); }
    each(WET, (i, p, a, b) => {
      const v = blend(tone, p, a, b), o = i * 4;
      if (v < .03) { px[o + 3] = 0; return; }
      // 濃淡交界的地方加一圈墨線
      const deep = Math.min(1, blend(h, p, a, b) / 3), edge = Math.max(0, 1 - Math.abs(v - .3) / .09) * .45;
      px[o] = mix(mix(112, 26, deep), 40, edge); px[o + 1] = mix(mix(164, 80, deep), 84, edge); px[o + 2] = mix(mix(180, 122, deep), 112, edge);
      px[o + 3] = 255 * (v < .24 ? v * .9 : Math.min(.7 + deep * .22, .216 + (v - .24) * 4.5));
    });
    wet.g.putImageData(wet.img, 0, 0);
  }

  /** 水往哪裡流：會動的是順水漂的短筆畫，減少動態時改成固定的箭頭 */
  function flow({ t: { h, qx, qy } }: Run, still: boolean): void {
    const speed = (p: number): [number, number] => { const d = Math.max(.12, h[p]!); return [qx[p]! / d, qy[p]! / d]; };
    g.strokeStyle = '#f3fbf6'; g.globalAlpha = .75; g.lineWidth = Math.max(1, size / 6); g.lineCap = 'round'; g.beginPath();
    if (still) {
      for (let y = 2; y < H - 1; y += 4) for (let x = 2; x < W - 1; x += 3) {
        const p = at(x, y), [u, v] = speed(p), n = Math.hypot(u, v);
        if (h[p]! < .12 || n < 1.5) continue;
        const a = u / n * size * 1.1, b = v / n * size * 1.1, tip = [X(x) + a, X(y) + b] as const;
        g.moveTo(X(x) - a, X(y) - b); g.lineTo(...tip); g.moveTo(tip[0] - a * .8 - b * .5, tip[1] - b * .8 + a * .5); g.lineTo(...tip); g.lineTo(tip[0] - a * .8 + b * .5, tip[1] - b * .8 - a * .5);
      }
    } else for (const s of drift) {
      const p = at(Math.round(s.x), Math.round(s.y));
      if (s.left <= 0 || h[p]! < .06 || tone[p]! < .15) {
        // 隨手挑一格，有水才放
        const q = (Math.random() * (N - W)) | 0;
        if (tone[q]! > .22) { s.x = q % W; s.y = (q / W) | 0; s.left = 20 + Math.random() * 50; }
        continue;
      }
      const [u, v] = speed(p), n = Math.hypot(u, v), long = Math.min(1.6, n * .05);
      if (n > .6) { g.moveTo(X(s.x), X(s.y)); g.lineTo(X(s.x - u / n * long), X(s.y - v / n * long)); }
      s.x = Math.max(0, Math.min(W - 1, s.x + u / 60)); s.y = Math.max(0, Math.min(H - 1, s.y + v / 60)); s.left--;
    }
    g.stroke(); g.globalAlpha = 1;
  }

  function prop(r: Run, p: Prop, wet: boolean): void {
    g.save(); g.translate(X(p.x), X(p.y)); g.scale(size / 7, size / 7); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2;
    if (p.kind === 'wheel') {
      g.fillStyle = '#8a5a2e'; g.fillRect(-19, -3, 5, 16); g.fillRect(14, -3, 5, 16); g.strokeRect(-19, -3, 5, 16); g.strokeRect(14, -3, 5, 16);
      g.rotate(turn); g.lineWidth = 3; g.strokeStyle = '#6d3f1c'; g.fillStyle = '#e9cd92cc';
      g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.stroke(); g.beginPath();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); }
      g.stroke();
    } else {
      g.fillStyle = '#f7e9c6'; g.beginPath(); g.rect(-10, -6, 20, 15); g.fill(); g.stroke();
      g.fillStyle = '#a5482f'; g.beginPath(); g.moveTo(-14, -5); g.lineTo(0, -18); g.lineTo(14, -5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = wet ? WATER : '#6d3f1c'; g.fillRect(-3, 0, 6, 9);
      if (wet) { g.strokeStyle = WATER; g.lineWidth = 2.5; g.beginPath(); for (const y of [12, 17]) { g.moveTo(-15, y); g.quadraticCurveTo(-7.5, y - 5, 0, y); g.quadraticCurveTo(7.5, y + 5, 15, y); } g.stroke(); }
    }
    g.restore();
  }

  /** 淹在深水裡的線看不清楚，那裡就不寫數字 */
  function numbers({ t: { h } }: Run): void {
    g.font = `700 ${big}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = big * .4; g.strokeStyle = '#ecd6ac'; g.fillStyle = INK;
    for (const [text, x, y] of marks) if (h[at(Math.round(x), Math.round(y))]! < 1) { g.strokeText(text, X(x), X(y)); g.fillText(text, X(x), X(y)); }
  }

  function rain(): void {
    g.strokeStyle = '#2f6a8c'; g.globalAlpha = .45; g.lineWidth = 1.5; g.beginPath();
    for (let k = 0; k < 70; k++) { const x = Math.random() * canvas.width, y = Math.random() * canvas.height; g.moveTo(x, y); g.lineTo(x - size * .35, y + size * 1.6); }
    g.stroke(); g.globalAlpha = 1;
  }

  /** fresh：沙變過，底圖要重畫 */
  return function draw(r: Run, view: View, fresh: boolean): void {
    if (size !== canvas.width / W) { size = canvas.width / W; big = Math.round(Math.max(size * 2, 11 * canvas.width / (canvas.clientWidth || canvas.width))); fresh = true; }
    if (fresh) ground(r);
    water(r);
    g.imageSmoothingEnabled = true; g.lineCap = 'round';
    g.drawImage(land.c, 0, 0, canvas.width, canvas.height);
    if (view.lines) { g.strokeStyle = '#7a4a22'; g.globalAlpha = .5; g.lineWidth = Math.max(1, size / 9); g.stroke(thin); g.globalAlpha = .85; g.lineWidth = Math.max(1.5, size / 5); g.stroke(bold); g.globalAlpha = 1; }
    g.drawImage(wet.c, 0, 0, canvas.width, canvas.height);
    if (view.lines) numbers(r);
    if (view.paths) { g.strokeStyle = '#1d4a6ecc'; for (const [w, path] of ways) { g.lineWidth = w; g.stroke(path); } }
    flow(r, view.still);
    if (!view.still) turn += Math.min(.14, r.wheel * .0022);
    let hut = 0;
    for (const p of r.task.props) prop(r, p, p.kind === 'hut' && r.hit[hut++] === true);
    if (r.left > 0 && !view.still && r.task.shower.rain) rain();
    if (view.row !== null) { g.strokeStyle = '#8f2d1b'; g.lineWidth = Math.max(1.5, size / 5); g.setLineDash([size, size * .7]); g.beginPath(); g.moveTo(0, X(view.row)); g.lineTo(canvas.width, X(view.row)); g.stroke(); g.setLineDash([]); }
    if (view.brush) {
      const { x, y, r: wide, dig } = view.brush, d = wide * size;
      for (const [color, w] of [['#fff8e4', size / 2.2], [dig ? '#2d3d25' : '#8f2d1b', size / 4.5]] as const) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(X(x), X(y), d, 0, 7); g.moveTo(X(x) - size, X(y)); g.lineTo(X(x) + size, X(y)); if (!dig) { g.moveTo(X(x), X(y) - size); g.lineTo(X(x), X(y) + size); } g.stroke(); }
    }
  };
}

/** 從側面看其中一排：沙有多高，水停在哪裡 */
export function side(canvas: HTMLCanvasElement, { t: { z, h } }: Run, row: number): void {
  const g = canvas.getContext('2d')!, { width: w, height: tall } = canvas, s = w / W, up = tall / 14.6, Y = (v: number): number => tall - v * up;
  g.fillStyle = '#f8ecd0'; g.fillRect(0, 0, w, tall);
  const area = (top: (p: number) => number, color: string): void => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, tall);
    for (let x = 0; x < W; x++) { if (!x) g.lineTo(0, Y(top(at(0, row)))); g.lineTo((x + .5) * s, Y(top(at(x, row)))); }
    g.lineTo(w, Y(top(at(W - 1, row)))); g.lineTo(w, tall); g.fill();
  };
  area((p) => z[p]! + (h[p]! > .03 ? h[p]! : 0), '#3d7c9c'); area((p) => z[p]!, '#c79a5e');
  g.strokeStyle = INK; g.lineWidth = Math.max(1, s / 5); g.beginPath();
  for (let x = 0; x < W; x++) g.lineTo((x + .5) * s, Y(z[at(x, row)]!));
  g.stroke(); g.globalAlpha = .35; g.lineWidth = 1; g.beginPath();
  for (const v of [5, 10]) { g.moveTo(0, Y(v)); g.lineTo(w, Y(v)); }
  g.stroke(); g.globalAlpha = 1; g.fillStyle = INK; g.strokeStyle = '#f8ecd0'; g.lineWidth = s / 3; g.font = `${Math.round(s * 1.7)}px sans-serif`;
  for (const v of [5, 10]) { g.strokeText(`${v} 公分`, s * .5, Y(v) - s * .3); g.fillText(`${v} 公分`, s * .5, Y(v) - s * .3); }
}
