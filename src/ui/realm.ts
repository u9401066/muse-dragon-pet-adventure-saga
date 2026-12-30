import { dressRoads, roadWater } from '../../assets/map/crossings070/works.ts';
import { cleftPosts } from './cleft-posts.ts';
import { imageFor } from '../../assets/maps/ways085/sheet.ts';
import { roadVisits } from '../content/road-visits.ts';
import { junctionPosts } from './junction-posts.ts';
import { schoolPosts } from './school-posts.ts';
import { borderPosts, borderWildlife } from './border-posts.ts';
import { bankSurvey } from './bank-survey.ts';
import { pictures } from './nature/pictures.ts';
import { onTheRoad } from './nature/trail.ts';
import { visits } from '../../assets/maps/ways070/visits.ts';
import { WAYSIDE } from './art-list.ts';
/** 走在王國裡需要的東西：地形、路邊故事，以及舊存檔的位置換算 */
import shape from '../content/maps/kingdom-shape.json';
import stationsJson from '../content/maps/kingdom-stations.json';
import marksJson from '../content/maps/kingdom-traces.json';
import { type RoadTrace, roadTraceSchema, type Trace, stationFileSchema, waysideFileSchema, type ZoneObject } from '../content/schema.ts';
import waysidesJson from '../content/maps/kingdom-waysides.json';
import openingsJson from '../content/maps/kingdom-openings.json';
import movesJson from '../content/maps/kingdom-moves.json';
import laidJson from '../content/maps/kingdom-laid.json';
import { apart } from '../engine/company.ts';
import { laidIn, without } from '../engine/laid.ts';
import { shutIn, type Openings } from '../engine/openings.ts';
import { Realm, type Pt, type Shape } from '../engine/realm.ts';
import { netOf, resettle, type Relaying } from '../engine/resettle.ts';
import { activeTraces, artOf } from '../engine/trace.ts';
import type { RoadMark, SaveData } from '../save/types.ts';
import { kingdom, mistOf, talesOn, terrain } from './content.ts';
import { endOf, regionOf, trekOn } from './road/walk.ts';
import { WIDTH } from '../../assets/maps/expedition/route.ts';
import { bodyOf, settle } from './world/props.ts';
import { traceApproach } from '../engine/road-interactions.ts';
import type { Mark, Tale } from './world/country.ts';
import type { SpotMark } from './world/link.ts';

/** 照資料鋪好的路網（content/maps/kingdom-laid.json）；空的就照底圖算 */
const laid = laidIn(laidJson);
export const stations = stationFileSchema.parse(stationsJson).stations;
/** 大道旁的觀察牌；看過的記在旗標裡，手札「沿路看見的」翻得到 */
export const { waysides, past } = waysideFileSchema.parse(waysidesJson);
// 追花的蜂車與白夾子的螃蟹沿用舊的手札旗標與小註，地圖各只擺一張圖。
export interface RoadPage {
  kind?: string; sea?: boolean; again?: string; solo?: string;
  id: string; region: string; name: string; action: string; look: string; topic?: string; note: string; url: string;
  at: [number, number]; art: [number, number]; tall: number | null; reach?: number;
}
const originals = new Map(waysides.map(w => [w.id, w]));
const visitsById = new Map(visits.map(v => [v.id, v]));
export const originalPages: RoadPage[] = [
  ...waysides.filter(w => !visitsById.has(w.id)).map(w => ({ ...w, action: '看看' + w.name, url: WAYSIDE[w.id]! })),
  ...visits.map(v => {
    const old = originals.get(v.id);
    return { ...v, name: v.action.slice(1), look: old?.look ?? v.look, note: old?.note ?? v.note ?? '' };
  }),
];
// 這批座標量自重鋪後的路，不能再套用舊位置換算。
export type RoadListing = RoadPage | (Omit<RoadPage, "look"|"note"|"again"|"solo"> & { look?:never; note?:never });
export const vergePages: RoadListing[] = roadVisits.map(v=>({...v,url:imageFor.get(v.id)!}));
/** 路重鋪以前，路邊的東西原本在哪裡。重鋪都從這裡算起，鋪第二次才不會越搬越偏 */
export const pagesBefore: readonly RoadPage[] = [...originalPages, ...onTheRoad(pictures), ...bankSurvey, ...borderPosts, ...borderWildlife, ...schoolPosts, ...cleftPosts, ...junctionPosts];
const previous: RoadPage[] = pagesBefore.map((w) => { const to = laid?.marks[w.id]; return to ? { ...w, at: [to.at[0], to.at[1]], art: to.art ? [to.art[0], to.art[1]] : w.art } : w; });
export const roadPages: RoadListing[] = [...previous, ...vergePages];
/** 從路上撤下的舊牌子，只給手札用。 */
export const pastPages = past.map((w) => ({ ...w, url: WAYSIDE[w.id]! }));
export const pageAt = new Map(roadPages.map(w => [w.id, w]));
export const lookedAt = (id: string) => `saw:way-${id}`;
let built: Realm | null = null;
/** 現在這一本存檔的王國。第一次用到時才算，之後共用；換一本或故事往前了，用 realmFor 換 */
export const realm = (): Realm => (built ??= dressRoads(new Realm(kingdom, shape as unknown as Shape, terrain, stations, roadWater, undefined, laid)));
/** 哪些路要等故事打開（content/maps/kingdom-openings.json） */
export const openings: Openings = openingsJson as Openings;
/** 路重鋪過幾次、舊存檔怎麼搬（content/maps/kingdom-moves.json） */
const moves = movesJson as unknown as Relaying[];
/** 現在這份路網的代號，和大地圖的位置一起存 */
export const net = netOf(moves);
const viewOf = (p: SaveData['progress'], list: Openings): Realm => realm().without(shutIn(list, p));
/** 照這一本存檔退霧、開路。看大地圖、全圖或量路以前都從這裡拿，不要自己退霧。list 只給測試換 */
export const realmFor = (p: SaveData['progress'], list: Openings = openings): Realm => { const r = (built = dressRoads(viewOf(p, list))), step = mistOf(p); return r.mistStep === step ? r : r.retreat(step); };
/** 故事剛打開了一條路，畫面上的地圖還是舊的 */
export const roadsOpened = (p: SaveData['progress'], drawn: Realm): boolean => viewOf(p, openings) !== drawn;
/** 後來才打開的路，已經開了的。底圖只印一開始就有的路，這幾條另外描上去 */
export const lateRoads = (r: Realm, list: Openings = openings): readonly (readonly Pt[])[] => r.roads.lines.flatMap((l, i) => (l.length > 0 && r.roadIds[i]! in list ? (r.bare[i]?.length ? without(l, r.bare[i]) : [l]) : []));
/** 翻開存檔時人站在大地圖的哪裡：站不住的挪到旁邊；路重鋪過就搬到新的路上，net 是要記下來的路網代號 */
export function standing(save: SaveData, at: Pt, list: readonly Relaying[] = moves): { at: [number, number]; net?: string } {
  const r = realmFor(save.progress), pos = save.player.mapPos;
  return (pos?.zone === 'kingdom' && resettle(list, r, pos)) || { at: r.settle(...at) };
}

/** 大道旁的痕跡：做完的事，走在路上也看得到（docs/traces.md） */
export const tracesBefore: readonly RoadTrace[] = marksJson.traces.map((t) => roadTraceSchema.parse(t));
export const roadTraces: RoadTrace[] = tracesBefore.map((t) => { const to = laid?.marks[t.id]; return to ? { ...t, at: [to.at[0], to.at[1]] } : t; });
export const marksIn = (p: SaveData['progress']): RoadTrace[] => activeTraces({ traces: roadTraces }, p, 0);
/** 走近時當成一件可以讀的東西 */
export const markObject = (t: RoadTrace | Trace): ZoneObject => ({ id: t.id, kind: t.kind === 'npc' ? 'npc' : 'clue', sprite: artOf(t), name: t.name ?? '', at: [0, 0], talk: t.talk });
/** 一個地方的痕跡要先備好的圖。人的立牌照名字找，只備 sprite 會變成黑色方塊 */
export const traceSheets = (traces: readonly Trace[]): string[] => traces.flatMap((t) => (t.sprite ? [settle(artOf(t)), bodyOf(markObject(t))] : []));

const views = roadPages.map(w => ({ id: w.id, at: w.at, reach: w.reach, sea: w.sea, view: { url: w.url, at: w.art, tall: w.tall } }));
/** 同一份落點供遊戲與道路重播使用。先篩掉未解鎖的痕跡，再依當下白霧範圍決定是否顯示。 */
export function travelMarks(r: Realm, traces: readonly RoadTrace[], sprite: (o: ZoneObject) => string): Mark[] {
  return [
    ...traces.filter(t => r.fade(...t.at) < .55 && r.served(...t.at)).map(t => ({
      id: t.id, at: t.at, sprite: sprite(markObject(t)), roadside: traceApproach(r,t.at),
    })),
    ...views.filter(m => r.fade(...m.at) < .55 && r.fade(...m.view.at) < .55 && r.served(...m.at)),
  ];
}

/** 收下的旅行木章，記在旗標裡 */
export const stampOf = (id: string) => `stamp:${id}`;
export const taleAt = (s: SpotMark) => talesOn(kingdom.regions[s.region]!.id)[s.fork];
export const talesIn = (p: SaveData['progress']): Tale[] => kingdom.regions.flatMap((r, region) => talesOn(r.id).flatMap((t, fork) => (t ? [{ region, fork, title: t.title, done: !!p.story[t.id]?.ending }] : []).filter((t) => t.done || !apart(p))));

/** 舊版的長路存的是「走了多遠」；換成王國地圖上的同一段路 */
export function placeOf(pos: { zone: string; at: [number, number] } | null | undefined): [number, number] | null {
  const region = regionOf(pos?.zone);
  if (!pos || region < 0) return null;
  const { pts, marks } = realm().ways[region]!, f = Math.min(3, Math.max(0, (pos.at[0] * 3) / WIDTH)), leg = Math.min(2, Math.floor(f)), want = marks[leg]! + (marks[leg + 1]! - marks[leg]!) * (f - leg);
  let gone = 0;
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1]!, pts[i]!]; gone += Math.hypot(b[0] - a[0], b[1] - a[1]); if (gone >= want) return [b[0], b[1]]; }
  const end: Pt = pts.at(-1)!; return [end[0], end[1]];
}

/** 手札裡「走過的路」：站在哪一區的大道上、看過哪幾條小路。只會增加 */
export function roadsAt(at: Pt, old: Readonly<Record<string, RoadMark>>): { region: string; x: number; max: number; depths: number[] } | null {
  for (const [region, { id }] of kingdom.regions.entries()) {
    const f = realm().progress(region, at[0], at[1]), spot = realm().spots.find((s) => s.region === region && Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) < 3);
    if (f === null && !spot) continue;
    const t = trekOn(region, old[id], f === null ? undefined : f * WIDTH);
    if (spot) t.depths[spot.fork] = Math.abs(endOf(t, spot.fork));
    return { region: id, x: Math.round(t.x), max: Math.round(t.max), depths: t.depths.map(Math.ceil) };
  }
  return null;
}
