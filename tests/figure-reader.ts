/**
 * 讀附圖用的小工具：只看 SVG 裡畫出來的東西（字、方塊、線、圓），不引用出題程式，
 * 讓自然與社會出題的測試能從圖重新推出答案。
 */
export interface Text { x: number; y: number; size: number; anchor: string; s: string }
export interface Rect { x: number; y: number; w: number; h: number; fill: string; cls: string }
export interface Line { x1: number; y1: number; x2: number; y2: number; w: number; cls: string }
export interface Circle { x: number; y: number; r: number }
export interface Figure { svg: string; w: number; h: number; texts: Text[]; rects: Rect[]; lines: Line[]; circles: Circle[]; ellipses: { x: number; y: number; rx: number; ry: number; fill: string }[]; polylines: [number, number][][]; polygons: [number, number][][]; paths: { d: string; w: number; fill: string; dash: boolean }[] }

const attrs = (s: string): Record<string, string> => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]));
const points = (s: string): [number, number][] => s.trim().split(/\s+/).map((p) => p.split(',').map(Number) as [number, number]);

export function read(svg: string): Figure {
  const body = svg.replace(/<defs>.*?<\/defs>/s, ''), all = (tag: string) => [...body.matchAll(new RegExp(`<${tag}\\s([^>]*?)/?>`, 'g'))].map((m) => attrs(m[1]!)), n = (v: string | undefined) => Number(v ?? 0), root = attrs(/<svg([^>]*)>/.exec(svg)![1]!);
  return {
    svg, w: n(root['width']), h: n(root['height']),
    texts: [...body.matchAll(/<text\s([^>]*)>([^<]*)<\/text>/g)].map((m) => { const a = attrs(m[1]!); return { x: n(a['x']), y: n(a['y']), size: n(a['font-size']), anchor: a['text-anchor'] ?? 'start', s: m[2]! }; }),
    rects: all('rect').slice(1).map((a) => ({ x: n(a['x']), y: n(a['y']), w: n(a['width']), h: n(a['height']), fill: a['fill'] ?? '', cls: a['class'] ?? '' })),
    lines: all('line').map((a) => ({ x1: n(a['x1']), y1: n(a['y1']), x2: n(a['x2']), y2: n(a['y2']), w: n(a['stroke-width']), cls: a['class'] ?? '' })),
    circles: all('circle').map((a) => ({ x: n(a['cx']), y: n(a['cy']), r: n(a['r']) })),
    ellipses: all('ellipse').map((a) => ({ x: n(a['cx']), y: n(a['cy']), rx: n(a['rx']), ry: n(a['ry']), fill: a['fill']! })),
    polylines: all('polyline').map((a) => points(a['points']!)), polygons: all('polygon').map((a) => points(a['points']!)),
    paths: all('path').map((a) => ({ d: a['d']!, w: n(a['stroke-width']), fill: a['fill'] ?? '', dash: 'stroke-dasharray' in a })),
  };
}

const span = (t: Text): [number, number] => { const w = [...t.s].reduce((s, c) => s + (c.charCodeAt(0) > 0x2100 ? t.size : t.size * 0.6), 0), left = t.anchor === 'start' ? t.x : t.anchor === 'end' ? t.x - w : t.x - w / 2; return [left, left + w]; };
/** 圖本身的毛病：不准的內容、太小的字、超出畫面的字、疊在一起的字 */
export function faults(f: Figure): string[] {
  const out: string[] = [], texts = f.texts.filter((t) => t.s.trim());
  if (/<script|<image|<foreignObject|href|\son\w+=|https?:(?!\/\/www\.w3\.org\/2000\/svg")|NaN|undefined|null/i.test(f.svg)) out.push('有不准的內容');
  if (f.w !== 340 || f.h > 190 || f.h < 60) out.push(`尺寸 ${f.w}×${f.h}`);
  if (/[濕污濶台]/.test(texts.map((t) => t.s).join(''))) out.push('不是標準字');
  for (const [i, t] of texts.entries()) {
    const [a, b] = span(t);
    if (t.size < 14) out.push(`字太小：${t.s}`);
    if (a < 0 || b > f.w || t.y - t.size * 0.85 < -1 || t.y + 3 > f.h) out.push(`字超出畫面：${t.s}`);
    for (const u of texts.slice(i + 1)) { const [c, d] = span(u); if (Math.min(b, d) - Math.max(a, c) > 1 && Math.min(t.y, u.y) + 2 - Math.max(t.y - t.size * 0.8, u.y - u.size * 0.8) > 1) out.push(`字疊在一起：${t.s}／${u.s}`); }
  }
  return out;
}

/** 表格還原成一列一列的字；標題那一列只有一段字，略過 */
export function table(f: Figure): string[][] {
  const rows = new Map<number, Text[]>();
  for (const t of f.texts) rows.set(t.y, [...(rows.get(t.y) ?? []), t]);
  const list = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r.sort((a, b) => a.x - b.x)).filter((r) => r.length > 1);
  if (list.some((r) => r.length !== list[0]!.length || r.some((t, i) => Math.abs(t.x - list[0]![i]!.x) > 0.2))) throw new Error('表格對不齊');
  return list.map((r) => r.map((t) => t.s));
}
/** 「列名 → 欄名 → 內容」 */
export function grid(f: Figure): { rows: string[]; cols: string[]; at: (row: string, col: string) => string; num: (row: string, col: string) => number; row: (row: string) => number[]; col: (col: string) => number[] } {
  const [head, ...body] = table(f), cols = head!.slice(1), rows = body.map((r) => r[0]!), at = (row: string, col: string): string => { const r = rows.indexOf(row), c = cols.indexOf(col); if (r < 0 || c < 0) throw new Error(`表裡沒有 ${row}／${col}`); return body[r]![c + 1]!; }, num = (row: string, col: string) => { const v = Number(/^\d+/.exec(at(row, col))?.[0] ?? NaN); if (Number.isNaN(v)) throw new Error(`不是數字：${row}／${col}`); return v; };
  return { rows, cols, at, num, row: (r) => cols.map((c) => num(r, c)), col: (c) => rows.map((r) => num(r, c)) };
}

const EIGHT = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
/** 圖上一個位移代表哪個方位：和指北箭頭夾幾度 */
export function bearing(f: Figure, dx: number, dy: number): string {
  const n = f.texts.find((t) => t.s === '北')!, head = f.polygons.find((p) => p.length === 3 && Math.hypot(p[0]![0] - n.x, p[0]![1] - n.y + 6) < 20)!, tail = f.lines.filter((l) => l.w === 3).sort((a, b) => Math.hypot(a.x2 - head[0]![0], a.y2 - head[0]![1]) - Math.hypot(b.x2 - head[0]![0], b.y2 - head[0]![1]))[0]!;
  const up = Math.atan2(head[0]![1] - tail.y1, head[0]![0] - tail.x1), turn = (((Math.atan2(dy, dx) - up) * 180) / Math.PI + 720) % 360, k = Math.round(turn / 45);
  if (Math.abs(turn - k * 45) > 4) throw new Error(`方位不清楚：${turn}`);
  return EIGHT[k % 8]!;
}
export const opposite = (d: string): string => EIGHT[(EIGHT.indexOf(d) + 4) % 8]!;
/** 面向某方時，順時針轉幾個直角的方位 */
export const quarter = (d: string, k: number): string => EIGHT[(EIGHT.indexOf(d) + k * 2 + 8) % 8]!;

/** 統計圖：由座標軸的數字換算每一項的數量 */
export function chart(f: Figure): { name: string; v: number }[] {
  const axis = f.texts.filter((t) => t.anchor === 'end' && /^\d+$/.test(t.s)).map((t) => ({ y: t.y - 5, v: Number(t.s) })).sort((a, b) => a.v - b.v), [lo, hi] = [axis[0]!, axis[axis.length - 1]!], names = f.texts.filter((t) => t.anchor === 'middle' && /^\d+$/.test(t.s));
  if (lo.v !== 0 || axis.some((a) => Math.abs(lo.y + ((hi.y - lo.y) * a.v) / hi.v - a.y) > 0.3)) throw new Error('座標軸的刻度不均勻');
  const marks = f.polylines.length ? f.polylines[0]! : f.rects.map((r) => { if (Math.abs(r.y + r.h - lo.y) > 0.3) throw new Error('長條沒有從 0 開始'); return [r.x + r.w / 2, r.y] as [number, number]; });
  if (marks.length !== names.length) throw new Error('項目和資料的個數不同');
  return marks.map(([x, y]) => ({ name: names.find((n) => Math.abs(n.x - x) < 0.5)!.s, v: Math.round((((y - lo.y) / (hi.y - lo.y)) * hi.v) / 10) * 10 }));
}
/** 某個點落在哪個花樣裡：最後畫的在最上面 */
export const fillAt = (f: Figure, x: number, y: number): string => [...f.ellipses].reverse().find((e) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 < 1)?.fill ?? f.rects[0]!.fill;

export const nums = (s: string): number[] => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
export const total = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
/** 唯一的最大或最小；並列就算出錯題 */
export function best(v: readonly number[], most: boolean): number { const x = most ? Math.max(...v) : Math.min(...v); if (v.filter((y) => y === x).length !== 1) throw new Error(`並列：${v}`); return v.indexOf(x); }
/** 唯一符合的那一個 */
export function one<T>(list: readonly T[], ok: (x: T, i: number) => boolean): T { const hit = list.filter(ok); if (hit.length !== 1) throw new Error(`符合的有 ${hit.length} 個`); return hit[0]!; }

/** 一條規則：題幹的樣子 → 答案（文字完全相同、選項裡第一個數相同，或逐一判斷每個選項） */
export type Rule = readonly [RegExp, (m: string[], f: Figure, p: string) => string | number | ((choice: string) => boolean)];
export function mismatch(rules: readonly Rule[], q: { prompt: string; choices?: string[] | undefined; answer?: unknown; figure?: string | undefined }): string[] {
  const hits = rules.filter(([re]) => re.test(q.prompt));
  if (hits.length !== 1) return [`有 ${hits.length} 種解法：${q.prompt}`];
  try {
    const [re, solve] = hits[0]!, want = solve([...re.exec(q.prompt)!], q.figure ? read(q.figure) : (null as unknown as Figure), q.prompt), fits = typeof want === 'function' ? want : typeof want === 'number' ? (c: string) => nums(c).length === 1 && Math.abs(nums(c)[0]! - want) < 1e-9 : (c: string) => c === want;
    const right = q.choices!.flatMap((c, i) => (fits(c) ? [i] : []));
    return right.length === 1 && right[0] === q.answer ? [] : [`${q.prompt} ${q.choices!.join('|')} 標準答案 ${q.choices![q.answer as number]}，重算符合的是 ${right.map((i) => q.choices![i]).join('|') || '無'}`];
  } catch (e) { return [`${(e as Error).message}（${q.prompt}）`]; }
}
/** 解析裡寫錯的算式（只有加減乘除，沒有括號） */
export function badSums(text: string): string[] {
  const calc = (s: string): number => s.split(/ ([+−]) /).reduce((sum, part, i, all) => (i % 2 ? sum : sum + (all[i - 1] === '−' ? -1 : 1) * part.split(/ ([×÷]) /).reduce((v, x, j, l) => (j % 2 ? v : j === 0 ? Number(x) : l[j - 1] === '×' ? v * Number(x) : v / Number(x)), 1)), 0);
  return [...text.matchAll(/\d[\d.]*(?: [+−×÷] \d[\d.]*)* = \d[\d.]*(?: 餘 \d+)?/g)].map((m) => m[0]).filter((c) => { const [l, r] = c.split(' = ') as [string, string], [v, rest] = r.split(' 餘 ').map(Number) as [number, number | undefined], [a, b] = nums(l) as [number, number]; return rest === undefined ? Math.abs(calc(l) - v) > 1e-9 : v * b + rest !== a || rest >= b; });
}
/** 每個說法用一條規則判斷對錯；沒有規則的說法算出錯題；want 是 false 時找不對的那一句 */
export type Judge = readonly [RegExp, (m: string[]) => boolean];
export const truth = (rules: readonly Judge[], want = true) => (c: string): boolean => { const hit = rules.filter(([re]) => re.test(c)); if (hit.length !== 1) throw new Error(`有 ${hit.length} 種判斷：${c}`); return hit[0]![1]([...hit[0]![0].exec(c)!]) === want; };
