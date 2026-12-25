/** 用正式 Realm.route 和 Realm.step 核對王國，位置皆為全圖單位。 */
import { SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { kingdom } from '../../../src/ui/content.ts';
import { realm, taleAt } from '../../../src/ui/realm.ts';
import proposals from './proposals.ts';

const r = realm();
type Point = {name: string, at: Pt};
const original = r.stops;
export const points = [...original, ...r.stations];
const mouths = r.spots.map(s => ({name: taleAt(s)!.title, at: s.mouth}));
const forks = r.spots.map(s => ({name: taleAt(s)!.title, at: s.at}));
const extras = proposals.map(p => ({...p, at: [p.at[0]!, p.at[1]!] as Pt}));
const distance = (a: Pt, b: Pt) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const round = (x: number) => Math.round(x*100)/100;
const home = original[0]!.at;

/** 沿用 KingdomScene 的自動前進方式，略過已讀岔路的停留，逐步模擬每秒 20 幀。 */
export function walk(from: Pt, to: Pt, via: Point[] = []) {
  const path = r.route(from,to).filter((_,i) => i%2 === 0);
  if (!path.length) throw Error('沒有路線 ' + to);
  path.push(to);
  let [x,y] = from, frame = 0, idle = 0;
  const nearest = via.map(p => ({name: p.name, at: p.at, d: Infinity, seconds: 0}));
  for (const p of path) {
    while (distance([x,y],p) >= .55) {
      const step = STROLL / 20 / SCALE / distance([x,y],p);
      const next = r.step(x,y,(p[0]-x)*step,(p[1]-y)*step);
      idle = Math.hypot(next.x-x,next.y-y) < .001 ? idle+1 : 0;
      if (idle > 18 || ++frame > 24000) throw Error('行進中斷 ' + [x,y] + ' 往 ' + to);
      x=next.x; y=next.y;
      for (const q of nearest) {
        const d = distance([x,y],q.at);
        if (d < q.d) { q.d=d; q.seconds=frame/20; }
      }
    }
  }
  const timeline = nearest.filter(p => p.d < (mouths.some(m => m.at === p.at) ? 1.1 : 3.6)).sort((a,b) => a.seconds-b.seconds);
  const stops = timeline.map((p,i) => ({name:p.name, seconds:p.seconds, gap:round(p.seconds-(timeline[i-1]?.seconds??0))}));
  return {seconds:frame/20, error:round(distance([x,y],to)), stops};
}

export function audit() {
  const where = (p: Point) => {
    const path = r.route(home,p.at), end = path.at(-1);
    return {name:p.name, at:p.at, terrain:r.ground(...p.at), reachable:!!end && distance(end,p.at)<3};
  };
  const closest = (p: Point, options: Point[]) => {
    const candidates = options.filter(q => q!==p).sort((a,b) => distance(p.at,a.at)-distance(p.at,b.at));
    return {nearest:candidates[0]!.name, clearance:round(distance(p.at,candidates[0]!.at))};
  };
  const controls: Point[] = [...points,...mouths];
  const markers: Point[] = [...controls,...forks];
  const journeys = kingdom.regions.map((region,i) => {
    const from=region.stops[0]!.at, to=region.stops[3]!.at;
    return {id:region.id,...walk(from,to,controls), back:walk(to,from).seconds};
  });
  const shore = r.roads.lines[r.shore]!;
  journeys.push({id:'shore',...walk(shore[0]!,shore.at(-1)!,controls),back:walk(shore.at(-1)!,shore[0]!).seconds});
  return {
    existing:original.map(where),
    planned:r.stations.map(p => ({id:p.id,...where(p),...closest(p,markers),fromCastle:walk(home,p.at).seconds})),
    proposed:extras.map(p => {
      const [a,b] = p.between.map(name => points.find(q => q.name===name)!);
      const trip = walk(a!.at,b!.at,[p]);
      if (!trip.stops.length) throw Error('沒有經過候選點 ' + p.name);
      const t = trip.stops[0]!.seconds;
      return {id:p.id,...where(p),...closest(p,[...markers,...extras]),between:p.between,
        gap:round(distance(a!.at,b!.at)), seconds:trip.seconds, split:[t,round(trip.seconds-t)]};
    }),
    journeys,
  };
}
if (import.meta.main) console.log(JSON.stringify(audit(), null, 2));
