/**
 * 照資料鋪的路網。資料是 content/maps/kingdom-laid.json，由 scripts/lay-roads.ts 從規劃好的座標算出來，不用手改。
 * 檔案是空的（{}）時，路照原本的底圖和 kingdom-crossroads.json 算，遊戲一格也不變。
 */
import type { Pt } from './realm.ts';

/** 從第幾點到第幾點 */
export type Span = readonly [number, number];
/** 一條路。同一條路分兩次打開的，拆成兩筆；代號給 kingdom-openings.json、存檔換位置用 */
export interface LaidRoad {
  id: string; name: string; pts: readonly Pt[];
  /** 合併前的路段代號，橋、支路和沿路故事用它跟著道路開放。 */
  sections?: readonly string[];
  /** 全圖上從第幾點到第幾點畫細。人少的地方細一點；走在路上看到的路一樣寬 */
  thin?: readonly Span[];
  /** 從第幾點到第幾點是小徑：全圖上斷斷續續 */
  trail?: readonly Span[];
  /** 從第幾點到第幾點走得過去，但是長滿草，看不到路 */
  bare?: readonly Span[];
}
/** 橋。只寫位置和代號；沒有名字的（verse 空的）直接走過去，不問橋名 */
export interface LaidBridge { id: string; at: Pt; material: 'stone' | 'wood' }
/** 涵洞：路底下過小溪，兩邊各露一塊石板 */
export interface Culvert { at: Pt; /** 路的走向（弧度） */ angle: number }
/** 封住的舊路：看得到，不算路，帶路和驛馬都不走 */
export interface OldRoad { id: string; name: string; pts: readonly Pt[] }
/** 攔路的繩子：站不上去。until 是「這條路打開就收掉」 */
export interface Barrier { name: string; at: Pt; /** 路的走向（弧度），繩子橫在路上 */ angle: number; until?: string }
export interface Laid {
  roads: readonly LaidRoad[];
  /** 五境大道各從長明城走到塔：依序走第幾條路、從第幾點到第幾點 */
  ways: readonly (readonly (readonly [road: number, from: number, to: number])[])[];
  /** 三燈灣海岸路是第幾條 */
  shore: number;
  /** 路口故事，照 region、fork 的順序 */
  spots: readonly { mouth: Pt; at: Pt }[];
  bridges: readonly LaidBridge[]; culverts: readonly Culvert[]; old: readonly OldRoad[]; barriers: readonly Barrier[];
  /** 小站搬去哪裡 */
  stations: Readonly<Record<string, Pt>>;
  /** 路邊見聞、痕跡搬去哪裡：人站的地方，和圖的腳點 */
  marks: Readonly<Record<string, { at: Pt; art?: Pt }>>;
}

const { ceil, cos, hypot, sin, abs } = Math;
/** 空的檔案當作沒有 */
export const laidIn = (data: object): Laid | undefined => ('roads' in data ? (data as Laid) : undefined);

/** 補點：原本的點照原樣留著，中間最多隔 1.1 單位。map 是原本第幾點現在排第幾 */
function dense(pts: readonly Pt[]): { line: Pt[]; map: number[] } {
  const line: Pt[] = [], map: number[] = [];
  pts.forEach((p, i) => {
    const q = pts[i - 1];
    if (q) { const n = ceil(hypot(p[0] - q[0], p[1] - q[1]) / 1.1); for (let j = 1; j < n; j++) line.push([q[0] + ((p[0] - q[0]) * j) / n, q[1] + ((p[1] - q[1]) * j) / n]); }
    map.push(line.length); line.push(p);
  });
  return { line, map };
}
/** 鋪開來：每條路的線、五境大道整條的線；看不到的、要畫細的那幾截也換成補點以後的編號 */
export function spread(laid: Laid): { lines: Pt[][]; avenues: Pt[][]; bare: Span[][]; thin: Span[][]; trail: Span[][] } {
  const all = laid.roads.map((r) => dense(r.pts)), lines = all.map((d) => d.line);
  const avenues = laid.ways.map((way) => way.flatMap(([road, from, to], n) => {
    const { line, map } = all[road]!, a = map[from]!, b = map[to]!, part = a <= b ? line.slice(a, b + 1) : line.slice(b, a + 1).reverse();
    return n ? part.slice(1) : part;
  }));
  const spans = (key: 'bare' | 'thin' | 'trail') => laid.roads.map((r, i) => (r[key] ?? []).map(([a, b]) => [all[i]!.map[a]!, all[i]!.map[b]!] as const));
  return { lines, avenues, bare: spans('bare'), thin: spans('thin'), trail: spans('trail') };
}
/** 把一條線裡的幾截挖掉，剩下的各成一段 */
export function without(line: readonly Pt[], spans: readonly Span[] = []): Pt[][] {
  const out: Pt[][] = []; let at = 0;
  for (const [a, b] of [...spans, [line.length, line.length] as const]) { const part = line.slice(at, a + 1); if (part.length > 1) out.push(part); at = b; }
  return out;
}
/** 繩子有多寬、多厚（單位） */
export const ROPE = { half: 1.9, thick: 0.3 } as const;
/** 腳下是不是攔路的繩子 */
export const roped = (list: readonly Barrier[], x: number, y: number): boolean => list.some(({ at, angle }) => {
  const dx = x - at[0], dy = y - at[1];
  return abs(dx) < 3 && abs(dy) < 3 && abs(dx * cos(angle) + dy * sin(angle)) < ROPE.thick && abs(dy * cos(angle) - dx * sin(angle)) < ROPE.half;
});
