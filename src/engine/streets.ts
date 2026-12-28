/**
 * 街景（docs/world-scale.md）：看得到、進不去的房子，和不說話的路人。
 * 只算位置和人數，純函式，不碰畫面。房子的圖在 assets/map/streets/catalog.ts。
 */
import type { Street, Zone } from '../content/schema.ts';

/** 可走範圍以外多畫幾格：左右、北、南。人物、出口、尋路和存檔都不用 */
export const SIDE = 5, NORTH = 8, SOUTH = 9;
/** 遠山落腳的地方：可走範圍往北幾格。背景房屋最北只蓋到這裡 */
export const SKYLINE = 3;

export type Cell = readonly [number, number];
export type House = Street['houses'][number];
/** size 佔幾格；homes 算幾戶人家；tall 立起來遮住腳底往上幾格（圖還沒到以前的估計，寧可多算） */
export interface Kind { size: Cell; homes: number; tall: number }
export const KINDS: Readonly<Record<string, Kind>> = {
  front: { size: [3, 2], homes: 1, tall: 4 }, side: { size: [2, 3], homes: 1, tall: 4 },
  row: { size: [6, 2], homes: 3, tall: 4 }, back: { size: [8, 2], homes: 3, tall: 4 },
  empty: { size: [3, 2], homes: 1, tall: 4 }, shed: { size: [2, 2], homes: 0, tall: 2 },
  alley: { size: [2, 2], homes: 0, tall: 3 }, wall: { size: [3, 1], homes: 0, tall: 1 },
  field: { size: [4, 3], homes: 0, tall: 0 }, far: { size: [12, 3], homes: 0, tall: 3 },
};
/** 排一張街景要問上千萬次，同一個代號只拆一次 */
const known = new Map<string, Kind>();
/** 圖的代號 ridge/front-a-snow → front */
export function kindOf(art: string): Kind {
  let kind = known.get(art);
  if (!kind) known.set(art, (kind = KINDS[/\/([a-z]+)/.exec(art)?.[1] ?? ''] ?? KINDS.front!));
  return kind;
}
export const homesIn = (houses: readonly House[]): number => houses.reduce((n, h) => n + kindOf(h.art).homes, 0);
/** 看得到幾間：原有的建築加上背景房屋 */
export const homesSeen = (zone: Zone, houses: readonly House[]): number => zone.objects.filter((o) => o.kind === 'building').length + homesIn(houses);

export function* cellsOf(h: House): Generator<Cell> {
  const [w, d] = kindOf(h.art).size;
  for (let r = 0; r < d; r++) for (let c = 0; c < w; c++) yield [h.at[0] + c, h.at[1] + r];
}

/** 門前那一排：不長樹石、不站人，門才看得清楚。田圃、矮牆和後排沒有門 */
export function porchOf(h: House): Cell[] {
  const { size: [w, d], homes } = kindOf(h.art);
  return homes && !h.art.includes('/back') ? Array.from({ length: w }, (_, i) => [h.at[0] + i, h.at[1] + d]) : [];
}

/** 原有建築正前方一排，加上正中間再往前一格：路人不可以停在這裡，看起來才不像站在門口等人 */
export const doorsteps = (zone: Zone): Cell[] => zone.objects.filter((o) => o.kind === 'building').flatMap(({ at: [c, r], size: [w, h] = [1, 1] }): Cell[] => [...Array.from({ length: w }, (_, i): Cell => [c + i, r + h]), [c + Math.floor(w / 2), r + h + 1]]);

/** 外框沿用最靠邊的那一格，道路、水面和樹林才會一路延伸出去 */
export const edgeTile = (zone: Zone, c: number, r: number): string => {
  const rows = zone.rows, w = rows[0]!.length;
  return rows[Math.max(0, Math.min(rows.length - 1, r))]![Math.max(0, Math.min(w - 1, c))]!;
};
export const inside = (zone: Zone, c: number, r: number): boolean => r >= 0 && c >= 0 && r < zone.rows.length && c < zone.rows[0]!.length;

/** 這一格可不可以蓋：原本就擋路的樹石，或外框裡不是水、也不是路的地方 */
export function mayBuild(zone: Zone, c: number, r: number): boolean {
  const w = zone.rows[0]!.length, h = zone.rows.length;
  if (c < -SIDE || c >= w + SIDE || r < -SKYLINE || r >= h + SOUTH) return false;
  const t = edgeTile(zone, c, r);
  if (inside(zone, c, r)) return t === '#' || t === 'T';
  if (/[~=:B]/.test(t)) return false;
  // 出城的路往外延伸，兩旁各留一格
  return !(zone.exits ?? []).some(({ at: [x, y], dir }) =>
    dir === 'north' || dir === 'south'
      ? (dir === 'south') === (r >= h) && (r < 0 || r >= h) && Math.abs(c - x) <= 2
      : (dir === 'east') === (c >= w) && (c < 0 || c >= w) && Math.abs(r - y) <= 1);
}

/** 房子立起來以後，圖會蓋住哪些格子（腳底以內往上算） */
export function hides(h: House, c: number, r: number): boolean {
  const { size: [w, d], tall } = kindOf(h.art), foot = h.at[1] + d;
  return c >= h.at[0] && c < h.at[0] + w && r < foot && r >= foot - tall;
}
/** 並排或前後緊貼 */
export function touching(a: House, b: House): boolean {
  const [aw, ad] = kindOf(a.art).size, [bw, bd] = kindOf(b.art).size;
  return a.at[0] <= b.at[0] + bw && b.at[0] <= a.at[0] + aw && a.at[1] <= b.at[1] + bd && b.at[1] <= a.at[1] + ad;
}

/**
 * 背景房屋有沒有守規矩。keep 是一定要看得到的格子：任何時候會出現的任務物件、門口、痕跡、小田、出口。
 * 回傳看得懂的說明，沒有問題就是空的。
 */
export function faults(zone: Zone, houses: readonly House[], keep: readonly Cell[]): string[] {
  const out: string[] = [], used = new Map<string, number>(), spare = new Set(spareOf(zone.id).map((c) => c.join()));
  for (const [i, h] of houses.entries()) {
    const name = `第 ${i + 1} 間 ${h.art} ${h.at.join(',')}`;
    for (const [c, r] of cellsOf(h)) {
      const key = `${c},${r}`;
      if (!mayBuild(zone, c, r)) out.push(`${name}：${key} 不能蓋房子`);
      if (spare.has(key)) out.push(`${name}：${key} 留給還沒畫好的圖`);
      if (used.has(key)) out.push(`${name}：${key} 和第 ${used.get(key)! + 1} 間重疊`);
      used.set(key, i);
    }
    for (const [c, r] of keep) if (hides(h, c, r)) out.push(`${name}：擋住 ${c},${r}`);
    for (const [j, o] of houses.entries()) if (j > i && o.art === h.art && touching(h, o)) out.push(`${name}：和第 ${j + 1} 間相鄰，用了同一張圖`);
  }
  return out;
}

/** 每個地方蓋成什麼樣子：哪一區的圖、一共要看得到幾間（docs/world-scale.md 第五節）、每個畫面多幾個路人 */
export interface Plan { region: 'city' | 'ridge' | 'wood' | 'wind' | 'river' | 'bay'; snow?: true; /** 連原有的建築一共幾間 */ goal?: number; /** 或在原有的建築以外再加幾間 */ more?: number; /** 空屋佔幾成 */ empty: number; /** 一個畫面多幾個路人 */ folk: number; /** 一排房子最寬連幾格，再寬就斷開。不寫是 9 */ line?: number; /** 房子照抄另一張地圖：同一塊地在不同年級是兩張地圖 */ twin?: string; /** 留給還沒畫好的大圖：左上角、寬、深 */ spare?: readonly (readonly [number, number, number, number])[] }
export const PLANS: Readonly<Record<string, Plan>> = {
  everlight: { region: 'city', goal: 60, empty: 0.3, folk: 5 },
  // 長明城的三個城區
  'everlight-market': { region: 'city', goal: 32, empty: 0.12, folk: 5 }, 'everlight-eastgate': { region: 'city', goal: 32, empty: 0.12, folk: 4 }, 'everlight-oldwall': { region: 'city', goal: 26, empty: 0.3, folk: 1.5 },
  // 同一塊地，國一先後是兩張地圖：房子要一模一樣，才不會有一天忽然少了五間。塔前要莊重，不放路人
  'everlight-tower': { region: 'city', more: 6, empty: 0.3, folk: 0, twin: 'tower-square' }, 'tower-square': { region: 'city', more: 6, empty: 0.3, folk: 0, line: 6 },
  millstone: { region: 'ridge', goal: 37, empty: 0.12, folk: 2.5 },
  // 從前一百多戶，現在四十八戶：房子多、關著的多、街上的人少。舊坑口右邊留給廢石堆
  'seven-wells': { region: 'ridge', goal: 30, empty: 0.4, folk: 0.9, line: 7, spare: [[9, 2, 3, 2]] },
  // 進鎮的路兩邊留給一排糧倉和空馬廄
  'north-store': { region: 'ridge', snow: true, goal: 40, empty: 0.2, folk: 2, line: 8, spare: [[14, 21, 8, 3], [0, 22, 6, 3]] },
  // 四十戶都在，街上沒有不認識的人
  greyford: { region: 'ridge', snow: true, goal: 40, empty: 0.3, folk: 0, line: 7 },
  'scale-tower': { region: 'ridge', more: 6, empty: 0.12, folk: 1, line: 6 }, 'silent-granary': { region: 'ridge', snow: true, more: 3, empty: 0.3, folk: 0, line: 6 },
  'star-tower': { region: 'wind', snow: true, goal: 14, empty: 0.12, folk: 1, line: 6 }, 'cloud-pasture': { region: 'wind', more: 4, empty: 0.12, folk: 0.5, line: 5 },
  'crossroads-inn': { region: 'wood', goal: 10, empty: 0.12, folk: 1.5, line: 6 }, 'parchment-mill': { region: 'wood', goal: 11, empty: 0.12, folk: 1, line: 6 },
  'book-tower': { region: 'wood', goal: 9, empty: 0.12, folk: 1, line: 6 }, 'sealed-library': { region: 'wood', more: 2, empty: 0.3, folk: 0, line: 4 },
  // 還沒醒的人不可以站在街上
  'late-pear': { region: 'river', goal: 14, empty: 0.3, folk: 0, line: 5 }, 'road-tower': { region: 'river', more: 4, empty: 0.12, folk: 0.6, line: 5 },
  'east-post': { region: 'river', goal: 9, empty: 0.12, folk: 0.4, line: 5 }, 'old-ferry': { region: 'river', goal: 8, empty: 0.3, folk: 0, line: 4 },
  'three-lamps-harbor': { region: 'bay', goal: 20, empty: 0.12, folk: 2.5, line: 7 }, 'tide-tower': { region: 'bay', goal: 12, empty: 0.12, folk: 1, line: 6 },
  // 三燈港的兩個城區
  'lamp-harbor-quay': { region: 'bay', goal: 36, empty: 0.12, folk: 4 }, 'lamp-harbor-hill': { region: 'bay', goal: 29, empty: 0.12, folk: 2 },
  'turnback-reef': { region: 'bay', goal: 11, empty: 0.12, folk: 0, line: 5 },
  // 東橋遺址、雷痕崖、梨坡關、風鈴哨塔、晚鐘號只補外框，要保持空
};

/** 留給還沒畫好的大圖的格子：不蓋房子，也不可以被前面的房子遮住 */
export const spareOf = (zone: string): Cell[] => (PLANS[zone]?.spare ?? []).flatMap(([c, r, w, d]) => Array.from({ length: w * d }, (_, i): Cell => [c + i % w, r + Math.floor(i / w)]));

/** 每張地圖最多幾個路人 */
export const CROWD = 24;
/** 一個手機畫面看得到 8 × 17 格 */
const SCREEN = 8 * 17;
/**
 * 站在每一個走得到的位置，手機一個畫面（8 × 17 格）看得到幾間。**文件上的數字都用這一個算法**：
 * 房子佔地的正中央在畫面裡才算一間，只露出一角的不算；三間連排的，三間各算各的。
 */
export function inView(zone: Zone, houses: readonly House[], stands: readonly Cell[]): { mean: number; none: number } {
  const homes = [...zone.objects.filter((o) => o.kind === 'building').map(({ at: [c, r], size: [w, h] = [1, 1] }): Cell => [c + w / 2, r + h / 2]),
    ...houses.flatMap((h): Cell[] => { const { size: [w, d], homes: n } = kindOf(h.art); return Array.from({ length: n }, (_, i): Cell => [h.at[0] + w * (i + 0.5) / n, h.at[1] + d / 2]); })];
  const seen = stands.map(([c, r]) => homes.filter(([x, y]) => Math.abs(x - c - 0.5) <= 4 && Math.abs(y - r - 0.5) <= 8.5).length);
  return { mean: seen.reduce((a, b) => a + b, 0) / seen.length, none: seen.filter((n) => !n).length / seen.length };
}
/** 早上是白天的七成，傍晚一點二倍，晚上兩成 */
const busy = (hour: number): number => (hour < 5 || hour >= 19 ? 0.2 : hour < 9 ? 0.7 : hour >= 16.5 ? 1.2 : 1);
/** 白天街上有幾個路人；傍晚再乘一點二倍也不超過上限 */
export function daytimeFolk(zone: Zone): number {
  const screens = zone.rows.length * zone.rows[0]!.length / SCREEN;
  return Math.min(CROWD / 1.2, Math.round(screens * (PLANS[zone.id]?.folk ?? 0)));
}
/** 資料裡一共要排幾個人：最多人的傍晚 */
export const mostFolk = (zone: Zone): number => Math.round(daytimeFolk(zone) * 1.2);
/** 站著不動的十二組人：幾個人、該站在哪裡。open 是在外面擺攤或做手工，晚上和下雨天要收；young 有小孩，晚上要回家 */
export interface Company { people: 2 | 3; by: 'water' | 'road' | 'square' | 'any'; open?: true; young?: true }
export const COMPANIES: Readonly<Record<string, Company>> = {
  'common/folk-01': { people: 2, by: 'any' }, 'common/folk-02': { people: 3, by: 'any' }, 'common/folk-03': { people: 2, by: 'water' },
  'common/folk-04': { people: 2, by: 'square', open: true }, 'common/folk-05': { people: 2, by: 'any', young: true }, 'common/folk-06': { people: 2, by: 'square', open: true },
  'common/folk-07': { people: 2, by: 'any' }, 'common/folk-08': { people: 3, by: 'any' }, 'common/folk-09': { people: 2, by: 'water' },
  'common/folk-10': { people: 2, by: 'road', open: true }, 'common/folk-11': { people: 2, by: 'any', young: true }, 'common/folk-12': { people: 2, by: 'square', open: true },
};
export const peopleIn = (s: Pick<Street, 'folk' | 'groups'>): number => s.folk.length + s.groups.reduce((n, g) => n + COMPANIES[g.art]!.people, 0);
/** 這個鐘點誰在街上。走動的和站著的輪流算，人少的時候兩種都還有 */
export function about({ folk, groups }: Pick<Street, 'folk' | 'groups'>, hour: number, wet = false): { folk: boolean[]; groups: boolean[] } {
  const night = hour < 5 || hour >= 19, out = { folk: folk.map(() => false), groups: groups.map(() => false) };
  const line = [...folk.map((_, i) => ({ list: out.folk, i, rank: (i + 0.4) / folk.length, people: 1, stay: false })),
    ...groups.map((g, i) => { const c = COMPANIES[g.art]!; return { list: out.groups, i, rank: (i + 0.5) / groups.length, people: c.people, stay: (!!c.open && (night || wet)) || (!!c.young && night) }; })].sort((a, b) => a.rank - b.rank);
  let room = Math.ceil(peopleIn({ folk, groups }) / 1.2 * busy(hour) - 0.01);
  for (const p of line) if (!p.stay && p.people <= room) { p.list[p.i] = true; room -= p.people; }
  return out;
}
