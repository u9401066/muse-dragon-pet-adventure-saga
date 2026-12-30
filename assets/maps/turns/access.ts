import { MAX_FOOTPRINT_RADIUS } from './footprint.ts';
import { spans } from '../../../src/engine/bridges.ts';
import { SCALE as S, type Pt, type Realm } from '../../../src/engine/realm.ts';
import { giants } from '../../../src/ui/world/exploration.ts';
import type { Growth } from '../../../src/ui/world/land.ts';
import type { Fixture, Mark } from '../../../src/ui/world/survey.ts';
import { crossingLayers } from '../../map/crossings070/layer.ts';
import { relicsOf, sitesOf, walkOf } from '../../map/road051/observations.ts';
import { boroughs } from '../boroughs/index.ts';

type Tree = Pick<Growth, 'x' | 'y' | 'w' | 'h'>;
// 世界像素。即使同株換季、換樹形，預留的通道都能容下最寬的樹幹碰撞。
const pad = MAX_FOOTPRINT_RADIUS;
const doors = new Map(Object.values(boroughs).map(b => [b.key, b.dx]));

function near(g: Tree, x: number, y: number, radius: number) {
  return Math.abs(g.x - x) <= radius && (g.x - x) ** 2 + (g.y - y) ** 2 <= radius ** 2;
}

// 斜向引道要保護兩個端點和中間的通路。先排除遠點，兩端重合時照樣可量。
function along(g: Tree, ax: number, ay: number, bx: number, by: number, radius: number) {
  if (g.x < Math.min(ax, bx) - radius || g.x > Math.max(ax, bx) + radius ||
      g.y < Math.min(ay, by) - radius || g.y > Math.max(ay, by) + radius) return false;
  const u = bx - ax, v = by - ay;
  const t = Math.max(0, Math.min(1, ((g.x - ax) * u + (g.y - ay) * v) / (u*u + v*v || 1)));
  return near(g, ax + u*t, ay + v*t, radius);
}
function path(g: Tree, a: Pt, b: Pt) {
  return along(g, a[0]*S, a[1]*S, b[0]*S, b[1]*S, S/2 + pad);
}

function byGate(g: Tree, f: Fixture) {
  const gate = f.gate;
  if (!gate) return false;
  // TownPaths.add 的門檻、approach 的引道，以及沿牆帶路的轉角都要留空。
  const dx = doors.get(f.key) ?? (f.key === 'relief-millstone' ? -6 : 0);
  return (Math.abs(g.x - gate.x) <= gate.width/2 + 28 + pad &&
      g.y >= gate.y - gate.height - 23 - pad && g.y <= gate.y + 22 + pad) ||
    along(g, gate.at.x, gate.at.y, gate.x + dx, gate.y + 24, 64 + pad);
}

function byBridge(g: Tree, realm: Realm) {
  // 新路網沿用該存檔已開放的橋梁、渡口與涵洞。clearance 取寬的四成，高不到 35 視為草。
  const layer = crossingLayers.get(realm);
  if (layer) {
    const clear = layer.clearance(g.x - pad, g.y - pad, 2*pad);
    return !!clear && !clear({ x: g.x, y: g.y + pad, w: pad/.4, h: 2*pad + 1 });
  }
  // 舊路網依實際斜橋軸線判斷，橋頭延伸半格供隊伍轉入橋面。包括不在 realm.bridges 的支流橋。
  for (const b of spans(realm)) {
    const dx = g.x - b.x, dy = g.y - b.y;
    if (Math.abs(dx*b.c + dy*b.s) <= b.span/2 + S/2 + pad &&
        Math.abs(dy*b.c - dx*b.s) <= 72 + pad) return true;
  }
  return false;
}

/** 只在建磚時檢查已可見的樹幹。g 是未投影的世界像素，marks 和 realm 點位是王國格。
 * false 只取消碰撞，樹仍顯示。fixtures 可傳勘地資料中靠近本磚的部分。 */
export function treeClearance(g: Tree, fixtures: readonly Fixture[], realm: Realm, marks: readonly Mark[] = []): boolean {
  if (!(g.w > 0 && g.h > 0 && Number.isFinite(g.x) && Number.isFinite(g.y))) return false;
  // verge 同時計入大道和故事小徑。Realm.ground 的路緣還有 0.12 格可走。
  const u = g.x/S, v = g.y/S, margin = .12 + pad/S;
  if (realm.verge(u, v, margin) < margin || byBridge(g, realm)) return false;
  const terrain = realm.ground(u, v);
  if (terrain !== '.' && terrain !== 't') return false;
  // nearestPlace、nearestSpot 的觸發圓在路口，未必和立圖或建築物重合。
  for (const p of realm.stops) if (near(g, p.at[0]*S, p.at[1]*S, 3.6*S + pad)) return false;
  for (const p of realm.stations) {
    if (near(g, p.at[0]*S, p.at[1]*S, 3.6*S + pad) ||
        (p.isle && near(g, p.isle[0]*S, p.isle[1]*S, 3.6*S + pad))) return false;
  }
  for (const s of realm.spots) if (near(g, s.at[0]*S, s.at[1]*S, 2*S + pad)) return false;
  for (const f of fixtures) {
    if (byGate(g, f) || near(g, f.x, f.y, pad + (f.spot ? 2*S : f.resident || f.way || f.sheet ? 1.5*S : S/2))) return false;
  }
  for (const m of marks) {
    if (near(g, m.at[0]*S, m.at[1]*S, (m.reach ?? 1.5)*S + pad)) return false;
    const other = m.view?.at ?? m.roadside;
    if (other && (near(g, other[0]*S, other[1]*S, 1.5*S + pad) || path(g, m.at, other))) return false;
  }
  // 觀察物件有些直接種在地磚上，並不經過 wayside。巨木林徑也不在驛道網內。
  for (const s of sitesOf(realm)) if (path(g, s.at, s.mark)) return false;
  for (const s of walkOf(realm).stops) if (path(g, s.at, s.mark)) return false;
  for (const s of relicsOf(realm)) if (path(g, s.stop, s.at)) return false;
  for (const s of giants) if (path(g, s.start, s.root)) return false;
  return true;
}
