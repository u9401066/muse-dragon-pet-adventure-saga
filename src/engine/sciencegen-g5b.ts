/** 五年級自然「天氣與水循環」的出題句型：水珠的凝結、豪雨的分級、颱風的路徑。分級標準照中央氣象署，寫在題目的圖裡 */
import { DIRS, table, turn, type Dir } from './gen-figures.ts';
import { track } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, VILLAGES, type Claim } from './gen-kit.ts';
import type { Make, Skill } from './mathgen-core.ts';

// ── 水珠的凝結 ────────────────────────────

const CUPS = FOUR.map((n) => `${n}杯`);
const COOL = '空氣裡的水蒸氣碰到夠冷的東西，會變成小水珠';
const sweat: Make = (r) => {
  const line = r.n(10, 24), wet = r.n(0, 1) === 1, t = r.mix(Array.from({ length: 29 }, (_, i) => 4 + i).filter((x) => Math.abs(x - line) > 1)).slice(0, 4), at = single(t, (x) => x < line === wet);
  if (at === null) return null;
  return { q: `今天房間裡的水蒸氣，碰到低於 ${line} 度的東西就會變成小水珠。四個一樣的杯子，外面擦乾以後量溫度，結果如表。哪一杯的外面${wet ? '會' : '不會'}出現水珠？`, a: CUPS[at]!, w: others(r, CUPS, CUPS[at]!), figure: table([['', ...CUPS], ['杯子的溫度', ...t.map((x) => `${x} 度`)]]), s: `${CUPS[at]}是 ${t[at]} 度，${wet ? `比 ${line} 度低，水蒸氣碰到它就變成水珠` : `沒有低於 ${line} 度，水蒸氣不會變成水珠`}。水珠是從空氣裡來的，不是杯子裡的水漏出來。` };
};
const PLACES = ['廚房', '地窖', '閣樓', '書房', '浴室', '穀倉', '馬廄'];
const whichRoom: Make = (r) => {
  const names = r.mix(PLACES).slice(0, 4), dew = r.mix(Array.from({ length: 20 }, (_, i) => 6 + i)).slice(0, 4), cup = r.n(8, 23), wet = r.n(0, 1) === 1, at = single(dew, (x) => cup < x === wet), warm = dew.map((x) => x + r.n(2, 12)), damp = only(warm, wet);
  if (at === null || dew.some((x) => Math.abs(x - cup) < 2) || damp === at || damp === null) return null;
  return { q: `四個地方的氣溫不同，水蒸氣開始變成水珠的溫度也不同。把同一個 ${cup} 度的水壺分別放進去，在哪裡壺的外面${wet ? '會' : '不會'}有水珠？`, a: names[at]!, w: others(r, names, names[at]!, [names[damp]!]), figure: table([['', '氣溫', '低於幾度會有水珠'], ...names.map((n, i) => [n, `${warm[i]} 度`, `${dew[i]} 度`])]), s: `${COOL}。${names[at]}要低於 ${dew[at]} 度才會有水珠，水壺是 ${cup} 度，所以${wet ? '會' : '不會'}有。要看的是水壺夠不夠冷，不是哪裡的氣溫比較${wet ? '高' : '低'}。` };
};
/** 由四個杯子的結果推出界線，再判斷別的杯子 */
const findLine: Make = (r) => {
  const line = r.n(10, 22), t = r.mix([line - r.n(6, 8), line - r.n(1, 3), line + r.n(2, 3), line + r.n(6, 8)]), wet = t.map((x) => x < line), lo = Math.max(...t.filter((_, i) => wet[i])), hi = Math.min(...t.filter((_, i) => !wet[i])), sure = r.n(0, 1) === 1, a = sure ? lo - r.n(1, 4) : hi + r.n(1, 4), say = (x: number) => `${x} 度的杯子`, no = sure ? [hi, hi + r.n(1, 2), hi + r.n(3, 6)] : [lo, lo - r.n(1, 2), lo - r.n(3, 6)];
  if (hi - lo < 3 || t.includes(a) || a < 2 || no.some((x) => x < 2)) return null;
  const w = no.map((x, i) => (i ? x : sure ? hi + 7 : lo - 7)).filter((x) => x > 1);
  if (new Set(w).size < 3) return null;
  return { q: `同一個房間裡，四個杯子擦乾後放一會兒，有沒有水珠如表。再放一個杯子進去，哪一個的外面一定${sure ? '會' : '不會'}有水珠？`, a: say(a), w: w.map(say), figure: table([['', ...CUPS], ['杯子的溫度', ...t.map((x) => `${x} 度`)], ['外面的水珠', ...wet.map((x) => (x ? '有' : '沒有'))]]), s: `${lo} 度的杯子有水珠，${hi} 度的沒有，所以開始有水珠的溫度在這兩個中間。${a} 度比 ${sure ? lo : hi} 度還${sure ? '低，一定會有' : '高，一定不會有'}。杯子越冷，越容易有水珠。` };
};

// ── 豪雨的分級 ────────────────────────────

const RAINS = [['大雨', 80], ['豪雨', 200], ['大豪雨', 350], ['超大豪雨', 500]] as const;
const RULES = table([['24 小時的雨量', '叫做'], ['80 毫米以上', '大雨'], ['200 毫米以上', '豪雨'], ['350 毫米以上', '大豪雨'], ['500 毫米以上', '超大豪雨']]);
const rank = (mm: number): number => RAINS.filter(([, n]) => mm >= n).length - 1;
const near = (mm: number): boolean => RAINS.some(([, n]) => mm < n && n - mm < 5);
const nameRain: Make = (r) => {
  const mm = r.n(82, 640), k = rank(mm);
  if (near(mm)) return null;
  return { q: `${r.of(VILLAGES)}從昨天早上 8 時到今天早上 8 時，一共下了 ${mm} 毫米的雨。照表上的標準，這場雨叫做什麼？`, a: RAINS[k]![0], w: others(r, RAINS.map((x) => x[0]), RAINS[k]![0]), figure: RULES, s: `${mm} 毫米已經到了 ${RAINS[k]![1]} 毫米${k < 3 ? `，還不到 ${RAINS[k + 1]![1]} 毫米` : ''}，所以叫做${RAINS[k]![0]}。要找出它到達的最高一級。` };
};
const addUp: Make = (r) => {
  const most = r.of([75, 150, 190, 260]), v = [0, 1, 2, 3].map(() => r.n(3, most)), all = v.reduce((a, b) => a + b, 0), top = Math.max(...v), k = rank(all);
  if (k < 0 || near(all) || k === rank(top) || v.slice(0, 3).reduce((a, b) => a + b, 0) >= RAINS[k]![1]) return null;
  return { q: `測站每 6 小時記一次雨量，這一天的四次是 ${v.join('、')} 毫米。照表上的標準，這一天的雨叫做什麼？`, a: RAINS[k]![0], w: others(r, RAINS.map((x) => x[0]), RAINS[k]![0]), figure: RULES, s: `標準說的是 24 小時的雨量，要把四次加起來：${v.join(' + ')} = ${all}（毫米），到了 ${RAINS[k]![1]} 毫米，叫做${RAINS[k]![0]}。只看其中一次會分錯級。` };
};
const stillNeed: Make = (r) => {
  const names = r.mix(VILLAGES).slice(0, 4), now = names.map(() => r.n(60, 330)), per = names.map(() => r.n(5, 40)), h = r.n(2, 6), goal = r.n(1, 2), line = RAINS[goal]![1], after = now.map((x, i) => x + per[i]! * h), at = single(after, (x) => x >= line), most = only(now, true), fast = only(per, true);
  if (at === null || now.some((x) => x >= line) || after.some((x) => Math.abs(x - line) < 4) || most === null || most === at || fast === null) return null;
  return { q: `四個村子今天到目前的雨量，和現在每小時的雨勢如表。照這樣再下 ${h} 小時，就滿 24 小時。${RAINS[goal]![0]}的標準是 ${line} 毫米以上，哪個村子會達到？`, a: names[at]!, w: others(r, names, names[at]!, [names[most]!, names[fast]!].filter((n) => n !== names[at])), figure: table([['', '目前的雨量', '每小時'], ...names.map((n, i) => [n, `${now[i]} 毫米`, `${per[i]} 毫米`])]), s: `${names[at]}再下 ${h} 小時會多 ${per[at]} × ${h} = ${per[at]! * h}（毫米），${now[at]} + ${per[at]! * h} = ${after[at]}（毫米），超過 ${line}。${names[most]}目前最多，但後來只到 ${after[most]} 毫米。目前的雨量和雨勢都要算。` };
};

// ── 颱風的路徑 ────────────────────────────

const STEP: Record<Dir, readonly [number, number]> = { 北: [0, -1], 東北: [1, -1], 東: [1, 0], 東南: [1, 1], 南: [0, 1], 西南: [-1, 1], 西: [-1, 0], 西北: [-1, -1] };
const inMap = (c: number, r: number): boolean => c >= 1 && c <= 9 && r >= 1 && r <= 5;
const moving: Make = (r) => {
  const d = r.of(DIRS), k = r.n(2, 3), c = r.n(0, 10), y = r.n(0, 5), at = [0, 1, 2].map((i) => ({ c: c + STEP[d][0] * k * i, r: y + STEP[d][1] * k * i, text: `${6 + i * 6} 時` }));
  if (at.some((p) => !inMap(p.c, p.r))) return null;
  return { q: '紅點是颱風中心今天三個時刻的位置，圖的上方是北方。颱風往哪一個方向移動？', a: `往${d}方`, w: [`往${turn(d, 4)}方`, ...r.mix([1, -1, 2, -2]).map((n) => `往${turn(d, n)}方`)], figure: track(at, []), s: `從 6 時的點往 18 時的點看，颱風是往${d}方移動。要照時刻的先後看，看反了就變成${turn(d, 4)}方。` };
};
const nextSpot: Make = (r) => {
  const dx = r.n(-3, 3), dy = r.n(-2, 2), c = r.n(0, 10), y = r.n(0, 5), at = [0, 1].map((i) => ({ c: c + dx * i, r: y + dy * i, text: `${8 + i * 6} 時` })), end = { c: c + dx * 2, r: y + dy * 2 }, w = [{ c: c + dx * 3, r: y + dy * 3 }, { c: c + dx * 2, r: y }, { c: c + dx, r: y + dy * 2 }, { c: c - dx, r: y - dy }, { c: c + dx * 2 + 1, r: y + dy * 2 + 1 }, { c: c + dx * 2 - 2, r: y + dy * 2 }].filter((p) => inMap(p.c, p.r));
  if (Math.abs(dx) + Math.abs(dy) < 2 || !inMap(at[1]!.c, at[1]!.r) || !inMap(end.c, end.r)) return null;
  const spots: { c: number; r: number }[] = [end];
  for (const p of w) if (spots.length < 4 && [...spots, ...at].every((s) => Math.abs(s.c - p.c) > 1 || Math.abs(s.r - p.r) > 1)) spots.push(p);
  if (spots.length < 4 || at.some((s) => Math.abs(s.c - end.c) < 2 && Math.abs(s.r - end.r) < 2)) return null;
  const list = r.mix(spots), i = list.indexOf(end);
  return { q: '紅點是颱風中心今天兩個時刻的位置。如果方向和快慢都不變，到了 20 時，颱風中心大約會在哪裡？', a: FOUR[i]!, w: others(r, FOUR, FOUR[i]!), figure: track(at, list.map((p, n) => ({ name: FOUR[n]!, ...p }))), s: `從 8 時到 14 時是 6 小時，移動了${[dx ? `往${dx > 0 ? '東' : '西'} ${Math.abs(dx)} 格` : '', dy ? `往${dy > 0 ? '南' : '北'} ${Math.abs(dy)} 格` : ''].filter(Boolean).join('、')}。到 20 時又過 6 小時，再照樣移一次，就到${FOUR[i]}。` };
};
const arrive: Make = (r) => {
  const way = r.of([1, -1]), v = 2, hours = r.of([3, 6]), k = r.of([20, 25, 30, 50]), y = r.n(1, 5), c0 = way === 1 ? r.n(1, 2) : r.n(8, 9), at = [0, 1].map((i) => ({ c: c0 + way * v * i, r: y, text: `${6 + hours * i} 時` })), far = r.n(1, 3), goal = at[1]!.c + way * v * far, village = r.of(VILLAGES), a = 6 + hours + hours * far;
  if (goal < 1 || goal > 9 || a > 24) return null;
  const list: Claim[] = [{ t: `大約 ${a} 時到${village}`, ok: true, why: `從 ${6 + hours} 時的位置到${village}還有 ${v * far} 格，每 ${hours} 小時走 ${v} 格，還要 ${hours * far} 小時` }, ...[a - hours, a + hours, hours * far, hours * far + 6].filter((x, i, l) => x !== a && l.indexOf(x) === i && x <= 24).map((x) => ({ t: `大約 ${x} 時到${village}`, ok: false, why: `還要 ${hours * far} 小時才會到` })),
    ...[v * k, v * k * 2].map((x) => ({ t: `每 ${hours} 小時移動 ${x} 公里`, ok: x === v * k, why: `每 ${hours} 小時走 ${v} 格，是 ${v * k} 公里` })), { t: `颱風正往${way === 1 ? '西' : '東'}方移動`, ok: false, why: `後來的位置在${way === 1 ? '東' : '西'}邊` }];
  return oneTrue(r, `圖上一格是 ${k} 公里，紅點是颱風中心的位置。如果方向和快慢都不變，哪一個說法正確？`, list, { figure: track(at, [{ name: village, c: goal, r: y }]) });
};

export const WEATHER5: readonly Skill[] = [
  { id: 'dew', unitId: 'science-III-weather', codes: ['INd-III-2', 'INa-III-2'], name: '水珠從哪裡來', make: levels([sweat], [whichRoom], [findLine]) },
  { id: 'downpour', unitId: 'science-III-weather', codes: ['INf-III-5'], name: '雨下得多大', make: levels([nameRain], [addUp], [stillNeed]) },
  { id: 'typhoon', unitId: 'science-III-weather', codes: ['INf-III-5'], name: '颱風往哪裡去', make: levels([moving], [nextSpot], [arrive]) },
];
