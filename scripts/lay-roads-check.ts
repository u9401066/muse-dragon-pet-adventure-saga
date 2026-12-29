/**
 * 鋪好的路走不走得通：bun scripts/lay-roads.ts <資料夾> --check。拿遊戲現在讀到的那份路網，跟規劃的三個檔對。
 * 每段旅程先照帶路找路，再用大地圖真正的走路程式一步一步走過去（牆、水、岩壁、橋、繩子都算）。只看不改。
 */
import { leftRoute, walk } from '../src/engine/kingdom-walk.ts';
import { shutAfter } from '../src/engine/openings.ts';
import { length, paceOf, SCALE as S, type Pt, type Realm } from '../src/engine/realm.ts';
import { wayfoot } from '../src/engine/foot.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { spans } from '../src/engine/bridges.ts';
import { openings, realm, taleAt } from '../src/ui/realm.ts';
import type { Survey } from './lay-roads.ts';

const { hypot, max, min, round } = Math;
const GRADES: Readonly<Record<string, number>> = { 一開始: 2, 三年級: 3, 四年級: 4, 五年級: 5, 六年級: 6, 國一: 7 };
/** 比規劃多走超過幾公里，就算沒有照規劃的路走到 */
const ROUND = 10;
const say = (p: Pt) => `(${round(p[0])},${round(p[1])})`;
/** 照路線一小步一小步走。走不動就回報卡在哪裡，走得到是 null */
export function stroll(r: Realm, walls: TownPaths, from: Pt, path: readonly Pt[]): Pt | null {
  let x = from[0], y = from[1];
  for (const p of leftRoute(r, walls, path)) for (let tries = 0; hypot(p[0] - x, p[1] - y) > 0.45; tries++) {
    const d = hypot(p[0] - x, p[1] - y), go = min(0.2, d) / (paceOf(r.ground(x, y)) || 1), was = [x, y] as const, s = walk(r, walls, { x: x * S, y: y * S }, ((p[0] - x) / d) * go, ((p[1] - y) / d) * go, () => true);
    x = s.x; y = s.y;
    if (r.ground(x, y) === '?' || hypot(x - was[0], y - was[1]) < 1e-4 || tries > 4000) return [x, y];
  }
  return null;
}

/** 柴車離開雪路後不留車轍。只量規劃的行程，不把這截雪地加進玩家可以自動行走的道路。 */
export function measureRide(s: Survey, trip: Survey['journeys'][number], grade: number) {
  const ride = s.rides?.find(r => r.from === trip.from && r.to === trip.to);
  if (!ride) return;
  const same = (p: Pt, q: Pt) => hypot(p[0]-q[0],p[1]-q[1]) <= .05;
  const tail = ride.ptsOffRoad;
  let at: Pt = s.nodes[trip.from]!, roadKm = 0;
  for (const [i,id] of trip.segments.entries()) {
    const part = s.roads.find(q => q.id === id);
    if (!part) {
      if (i === trip.segments.length-1 && id === '雪地（不畫線）') break;
      throw Error(ride.name+' 找不到路段 '+id);
    }
    if (part.openKey !== 'START' && (!/^g[3-7]$/.test(part.openKey) || Number(part.openKey.slice(1)) > grade)) throw Error(ride.name+' 前面的路還沒開 '+id);
    const a = part.pts[0]!, b = part.pts.at(-1)!;
    if (same(at,a)) at = b;
    else if (same(at,b)) at = a;
    else throw Error(ride.name+' 路線不連續 '+id);
    roadKm += length(part.pts)/4;
  }
  if (tail.length < 2 || !same(at,ride.leavesRoadAt) || !same(at,tail[0]!) || !same(tail.at(-1)!,s.nodes[trip.to]!)) throw Error(ride.name+' 雪道頭尾沒有接到路口和目的地');
  const snowKm = length(tail)/4, km = roadKm + snowKm;
  if (!Number.isFinite(km) || ride.days <= 0) throw Error(ride.name+' 里程或天數有誤');
  if (Math.abs(snowKm-ride.offRoadKm) > .1 || Math.abs(km-ride.km) > .1 || Math.abs(km-trip.km) > .1) throw Error(ride.name+' 路程和規劃不符');
  return { roadKm, snowKm, km, days:ride.days };
}

/** bad 是不合格的項目；有一項，指令的離開碼就不是 0 */
export function check(s: Survey): { text: string; bad: string[] } {
  const faults: string[] = [];
  const all = realm(), out: string[] = [`# 走一遍：${s.version}`, ''], worlds = new Map<number, { r: Realm; walls: TownPaths }>();
  // 白霧到國一才退。六年級以前要照蓋著霧的樣子走
  const world = (v: number) => { let w = worlds.get(v); if (!w) { const r = all.without(shutAfter(openings, v)).retreat(v < 7 ? 0 : 4); worlds.set(v, w = { r, walls: new TownPaths(r) }); } return w; };
  // 每個年級
  out.push('## 每個年級打開的路', '', '| 讀完 | 該開（規劃） | 沒開到 | 早開了 | 看得到的封路 |', '| --- | --- | --- | --- | --- |');
  let wrong = 0;
  for (const [name, v] of Object.entries(GRADES)) {
    const { r } = world(v), lines = r.roads, on = (q: Survey['roads'][number]) => { const m = q.pts[q.pts.length >> 1]!; return (lines.near(...m, 0.6)?.d ?? 9) < 0.6; };
    const walkable = s.roads.filter((q) => q.kind !== '渡口'), due = walkable.filter((q) => q.openKey !== 'NEVER' && (q.openKey === 'START' || Number(q.openKey.slice(1)) <= v));
    const miss = due.filter((q) => !on(q)), early = walkable.filter((q) => !due.includes(q) && on(q)); wrong += miss.length + early.length;
    if (miss.length + early.length) faults.push(`${name}：沒開到 ${miss.map((q) => q.id).join('、') || '無'}，早開了 ${early.map((q) => q.id).join('、') || '無'}`);
    out.push(`| ${name} | ${due.length} 段 | ${miss.map((q) => q.id).join('、') || '無'} | ${early.map((q) => q.id).join('、') || '無'} | ${r.old.length} 條、繩子 ${r.barriers.length} |`);
  }
  // 讀到那個年級，那個年級的小站和路口故事就要在地圖上
  const whole = all.whole, hidden: string[] = [];
  whole.stations.forEach((q) => { if (!world(q.grade).r.stations.some((k) => k.id === q.id)) hidden.push(`小站「${q.name}」是 ${q.grade} 年級的，旁邊的路那時候還沒開`); });
  whole.spots.forEach((q) => { const t = taleAt(q); if (t && !world(t.grade).r.spots.some((k) => k.region === q.region && k.fork === q.fork)) hidden.push(`路口故事〈${t.title}〉是 ${t.grade} 年級的，旁邊的路那時候還沒開`); });
  out.push('', '## 該看得到的小站和路口故事', '', ...(hidden.length ? hidden.map((h) => `- ${h}`) : ['- 每個年級的都看得到'])); faults.push(...hidden);
  // 旅程
  out.push('', '## 旅程', '', '| 從 | 到 | 年級 | 規劃公里 | 遊戲公里 | 差 | 故事要 | 走得到 |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
  const rides: string[] = [], review: string[] = [];
  let reached = 0, close = 0, fits = 0, widest = 0;
  for (const j of s.journeys) {
    const { r, walls } = world(GRADES[j.grade]!), a = s.nodes[j.from]!, b = s.nodes[j.to]!, way = wayfoot(r, a, b), walkKm = length([a, ...way.path, ...(way.whole ? [b] : [])]) / 4;
    const ride = measureRide(s,j,GRADES[j.grade]!);
    const km = ride?.km ?? walkKm;
    if (ride) rides.push(`- ${j.from}到${j.to}，沿路 ${ride.roadKm.toFixed(2)} 公里、雪地 ${ride.snowKm.toFixed(2)} 公里，隨車 ${ride.days} 天。另走大路需 ${walkKm.toFixed(1)} 公里。`);
    const stuck = way.path.length ? stroll(r, walls, a, way.path) : a, ok = way.whole && !stuck, d = km - j.km, need = j.needKm;
    const pass = s.journeyOk?.find((q) => q.from === j.from && q.to === j.to && q.grade === j.grade);
    const off = !ok ? '走不到' : d > ROUND ? `要繞遠路：規劃 ${j.km.toFixed(1)} 公里，遊戲裡 ${km.toFixed(1)} 公里` : null;
    if (off && !pass) faults.push(`${j.grade}「${j.from}到${j.to}」${off}，也不在核可的名單上（lay.json 的 journeyOk）`);
    if (ok) reached++; if (Math.abs(d) <= 1) close++;
    if (!need || (km >= need[0]! - 0.05 && km <= need[1]! + 0.05)) fits++;
    else review.push(`- ${j.grade}，${j.from}到${j.to}，${ride ? '隨車' : '帶路'} ${km.toFixed(1)} 公里，原訂 ${need.join('–')} 公里。${j.source ?? ''}`);
    widest = max(widest, Math.abs(d));
    out.push(`| ${j.from} | ${j.to} | ${j.grade} | ${j.km.toFixed(1)} | ${km.toFixed(1)} | ${d >= 0 ? '+' : ''}${d.toFixed(1)} | ${need ? need.join('–') : '—'} | ${ok ? (ride ? '是，另驗隨車里程' : '是') : stuck ? `卡在 ${say(stuck)}` : '帶不到'}${off && pass ? `（主人同意：${pass.why}）` : ''} |`);
  }
  out.splice(2, 0, `旅程 ${s.journeys.length} 段：走得到 ${reached} 段，和規劃差 1 公里以內 ${close} 段，合故事要的 ${fits} 段，差最多 ${widest.toFixed(1)} 公里。年級開路不對的 ${wrong} 段。`, '');
  if (rides.length) out.push('', '## 隨車與步行分開計算', '', ...rides);
  if (review.length) out.push('', '## 和原故事里程不同，需核對文字或行程', '', ...review);
  // 落腳處
  const bad: string[] = [], { r } = world(7), foot = (label: string, p: Pt, road = false) => { const g = r.ground(...p); if (!paceOf(g)) bad.push(`${label} ${say(p)} 站在${g === '~' ? '水裡' : g === '^' ? '岩壁裡' : '霧裡'}`); else if (road && r.verge(...p, 3) > 0.3) bad.push(`${label} ${say(p)} 不在路上`); };
  r.spots.forEach((q) => { foot(`岔口 ${q.region}/${q.fork}`, q.mouth, true); foot(`路口故事 ${q.region}/${q.fork}`, q.at); });
  r.stations.forEach((q) => { if (!q.isle) foot(`小站 ${q.name}`, q.at as Pt); });
  r.stops.forEach((q) => foot(`城鎮 ${q.name}`, q.at));
  for (const [i, line] of r.roads.lines.entries()) { const no = line.filter((p) => !paceOf(r.ground(...p))); if (no.length) bad.push(`路 ${r.roadIds[i]} 有 ${no.length} 個點走不上去，第一個在 ${say(no[0]!)}`); }
  // 從岔口走到故事那裡
  r.spots.forEach((q) => { const w = wayfoot(r, q.mouth, q.at); if (!w.whole || stroll(r, world(7).walls, q.mouth, w.path)) bad.push(`路口故事 ${q.region}/${q.fork} ${say(q.at)} 從岔口走不進去`); });
  out.push('', `## 落腳處（岔口 ${r.spots.length} 個、小站 ${r.stations.length} 個、橋 ${spans(r).length} 座）`, '', ...(bad.length ? bad.map((b) => `- ${b}`) : ['- 沒有站在水裡、岩壁裡或路外的']));
  faults.push(...bad);
  out.splice(2, 0, faults.length ? `**不合格 ${faults.length} 項：**\n\n${faults.map((f) => `- ${f}`).join('\n')}` : review.length ? `通行檢查合格，另有 ${review.length} 段需核對原故事里程。` : '全部合格。', '');
  return { text: out.join('\n') + '\n', bad: faults };
}
