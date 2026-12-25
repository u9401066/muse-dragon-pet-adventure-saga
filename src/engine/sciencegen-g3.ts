/** 三年級自然的出題句型：讀溫度計與紀錄表、公平比較、磁極、溶解、植物生長。折線圖與長條圖還沒教，資料一律用表格 */
import { flag, pairs, rowOfMagnets, table, thermometers, turn, DIRS, type Dir } from './gen-figures.ts';
import { claims, FOUR, levels, only, others, single, type Claim } from './gen-kit.ts';
import { versus, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 溫度計 ───────────────────────────────

const ROOMS = ['窗邊', '地窖', '馬廄', '廚房', '井邊', '閣樓', '穀倉', '院子'];
/** 一支溫度計：step 是一小格幾度，k 是比下面的數字多幾小格 */
const reading = (r: Rng): { at: number; from: number; step: number; low: number; k: number } | null => {
  const step = r.of([1, 1, 2]), from = step === 2 ? 0 : r.of([0, 10, 20]), k = r.n(1, 9), low = from + r.n(0, 1) * 10 * step, at = low + k * step;
  return at < 4 || at > 38 ? null : { at, from, step, low, k };
};
const readOne: Make = (r) => {
  const t = reading(r);
  if (!t) return null;
  const { at, from, step, low, k } = t, up = low + 10 * step, room = r.of(ROOMS);
  return { q: `圖是${room}的溫度計。現在的溫度是幾度？`, a: at, w: [low + k * (3 - step), up - k * step, up + k * step, at + step, at - step], u: '度', figure: thermometers([{ name: room, at, from, step }]),
    s: `${low} 到 ${up} 之間有 10 小格，一小格是 ${step} 度。紅色液柱比 ${low} 高 ${k} 小格，所以是 ${at} 度。要先算一小格是幾度，再從下面的數字往上數。` };
};
const warmer: Make = (r) => {
  const a = reading(r), b = reading(r);
  if (!a || !b || a.step !== b.step || a.from !== b.from || b.at - a.at < 3 || b.at - a.at > 16) return null;
  const d = b.at - a.at, room = r.of(['院子', '市集', '屋頂', '田邊']);
  return { q: `${r.who()}在${room}量了兩次氣溫。中午比清晨高幾度？`, a: d, w: [a.step === 2 ? d / 2 : d * 2, d + a.step, d - a.step, b.at, a.at], u: '度', figure: thermometers([{ name: '清晨', at: a.at, from: a.from, step: a.step }, { name: '中午', at: b.at, from: b.from, step: b.step }]),
    s: `清晨是 ${a.at} 度，中午是 ${b.at} 度，${b.at} − ${a.at} = ${d}（度）。一小格是 ${a.step} 度，不能只數相差幾格。` };
};
const later: Make = (r) => {
  const t = reading(r), n = r.n(2, 9), up = r.n(0, 1) === 1;
  if (!t || t.at > 32 || (up ? t.at + n > 37 : t.at - n < 1) || n === t.step) return null;
  const a = up ? t.at + n : t.at - n, wrong = t.low + t.k * (3 - t.step);
  return { q: `圖是早上的氣溫。到了${up ? '中午，氣溫上升' : '晚上，氣溫下降'} ${n} 度，這時候是幾度？`, a, w: [up ? wrong + n : wrong - n, up ? t.at - n : t.at + n, t.at, a + t.step, a - t.step], u: '度', figure: thermometers([{ name: '早上', at: t.at, from: t.from, step: t.step }]),
    s: `一小格是 ${t.step} 度，早上是 ${t.at} 度。${up ? '上升要加' : '下降要減'}：${t.at} ${up ? '+' : '−'} ${n} = ${a}（度）。看錯一小格的大小，整題就會算錯。` };
};
/** 兩支溫度計的一小格不一樣大，不能直接比液柱的高矮 */
const twoScales: Make = (r) => {
  const a = reading(r), b = reading(r);
  if (!a || !b || a.step === b.step) return null;
  const v = versus('甲杯', '乙杯', a.at, b.at, (a.at - a.from) / a.step - (b.at - b.from) / b.step, '的水比較熱，高', '度');
  return v && { q: '兩支溫度計一小格的大小不一樣。哪一杯水比較熱？高幾度？', a: v.a, w: v.w, figure: thermometers([{ name: '甲杯', at: a.at, from: a.from, step: a.step }, { name: '乙杯', at: b.at, from: b.from, step: b.step }]),
    s: `甲杯一小格 ${a.step} 度，是 ${a.at} 度；乙杯一小格 ${b.step} 度，是 ${b.at} 度，相差 ${v.d} 度。要看旁邊的數字，不能只比紅色液柱的高矮。` };
};
const before: Make = (r) => {
  const t = reading(r), each = r.n(2, 6), n = r.n(3, 8), hot = r.n(0, 1) === 1;
  if (!t || (!hot && t.at - each * n < 1)) return null;
  const a = hot ? t.at + each * n : t.at - each * n;
  return { q: `一杯水的溫度每分鐘${hot ? '下降' : '上升'} ${each} 度。過了 ${n} 分鐘，溫度計如圖。一開始是幾度？`, a, w: [hot ? t.at - each * n : t.at + each * n, hot ? t.at + each : t.at - each, t.at, each * n, a + each], u: '度', figure: thermometers([{ name: '現在', at: t.at, from: t.from, step: t.step }]),
    s: `現在是 ${t.at} 度。${n} 分鐘一共${hot ? '下降' : '上升'} ${each} × ${n} = ${each * n}（度），往回推要${hot ? '加' : '減'}回去：${t.at} ${hot ? '+' : '−'} ${each * n} = ${a}（度）。` };
};

// ── 天氣紀錄 ─────────────────────────────

const WEEK = ['星期一', '星期二', '星期三', '星期四', '星期五'];
interface Week { hi: number[]; lo: number[]; rain: number[]; figure: string }
const week = (r: Rng): Week => {
  const base = r.n(16, 27), hi = WEEK.map(() => base + r.n(0, 7)), lo = hi.map((h) => h - r.n(3, 11)), rain = WEEK.map(() => (r.n(0, 2) === 0 ? 0 : r.n(1, 45)));
  return { hi, lo, rain, figure: table([['', ...WEEK], ['最高溫', ...hi], ['最低溫', ...lo], ['雨量', ...rain]], '氣溫（度）和雨量（毫米）') };
};
const topDay: Make = (r) => {
  const w = week(r), kind = r.n(0, 2), row = [w.rain, w.hi, w.lo][kind]!, at = only(row, kind < 2), back = only(row, kind === 2), near = only(kind === 0 ? w.hi : w.rain, true);
  if (at === null || back === null || near === null) return null;
  const ask = ['下的雨最多', '的最高溫最高', '的最低溫最低'][kind]!, name = ['雨量', '最高溫', '最低溫'][kind]!;
  return { q: `看${r.who()}記的天氣表。哪一天${ask}？`, a: WEEK[at]!, w: others(r, WEEK, WEEK[at]!, [WEEK[near]!, WEEK[back]!]), figure: w.figure, s: `要看「${name}」那一列：${row.join('、')}。${kind === 2 ? '最小' : '最大'}的是 ${row[at]}，在${WEEK[at]}。看錯一列就會選錯。` };
};
/** 風向是風的來向，旗子飄的方向剛好相反 */
const wind = (turned: boolean): Make => (r) => {
  const to = r.of(DIRS), up: Dir = turned ? r.of(['東', '南', '西'] as const) : '北', from = turn(to, 4), thing = r.of(['旗子', '布條', '彩帶']);
  return { q: `從上往下看，竿子上的${thing}被風吹成這樣。現在吹什麼風？${turned ? '（先看指北箭頭）' : ''}`, a: `${from}風`, w: [`${to}風`, `${turn(to, 2)}風`, `${turn(to, -2)}風`], figure: flag(to, up),
    s: `${thing}飄向${to}方，表示風從${from}方吹來，叫做${from}風。風向說的是風從哪裡來，不是吹到哪裡去。${turned ? '這張圖的上方不是北方，要先找指北箭頭。' : ''}` };
};
const widest: Make = (r) => {
  const w = week(r), gap = w.hi.map((h, i) => h - w.lo[i]!), at = only(gap, true), hot = only(w.hi, true), cold = only(w.lo, false);
  if (at === null || hot === null || cold === null || at === hot) return null;
  return { q: '最高溫和最低溫的差叫做溫差。哪一天的溫差最大？', a: WEEK[at]!, w: others(r, WEEK, WEEK[at]!, [WEEK[hot]!, WEEK[cold]!]), figure: w.figure, s: `每一天都用最高溫減最低溫，得到 ${gap.join('、')}，${WEEK[at]}的 ${gap[at]} 度最大。最熱的一天，溫差不一定最大。` };
};
const rainyDays: Make = (r) => {
  const w = week(r), line = r.of(w.rain), a = w.rain.filter((x) => x > line).length;
  if (line < 5 || a === 0) return null;
  return { q: `雨量超過 ${line} 毫米的日子一共有幾天？`, a, w: [w.rain.filter((x) => x >= line).length, 5 - a, w.rain.filter((x) => x > 0).length, a + 1, a - 1], u: '天', figure: w.figure, s: `雨量依序是 ${w.rain.join('、')}，比 ${line} 大的有 ${a} 個。「超過」不包含剛好 ${line} 毫米的那一天。` };
};
const goodDay: Make = (r) => {
  const w = week(r), warm = r.n(0, 1) === 1, line = r.n(20, 30), fits = (i: number) => (warm ? w.hi[i]! > line : w.hi[i]! < line), at = single(WEEK, (_, i) => w.rain[i] === 0 && fits(i));
  const dry = WEEK.filter((_, i) => w.rain[i] === 0 && !fits(i)), wet = WEEK.filter((_, i) => w.rain[i]! > 0 && fits(i));
  if (at === null || !dry.length || !wet.length || w.hi.includes(line)) return null;
  return { q: `${r.who()}要選一天${r.of(['晒麥子', '修屋頂', '去採果子', '晒被子'])}：不能下雨，最高溫要${warm ? '超過' : '低於'} ${line} 度。選哪一天？`, a: WEEK[at]!, w: others(r, WEEK, WEEK[at]!, [r.of(dry), r.of(wet)]), figure: w.figure,
    s: `雨量是 0 又${warm ? '超過' : '低於'} ${line} 度的，只有${WEEK[at]}（${w.hi[at]} 度）。${dry[0]}沒下雨，但溫度不合；${wet[0]}溫度合，但有下雨。兩個條件都要對。` };
};
const weekClaims: Make = (r) => {
  const w = week(r), list: Claim[] = [], [i, j, k, m] = r.mix([0, 1, 2, 3, 4]) as [number, number, number, number];
  const say = (x: number, y: number, more: number) => ({ t: `${WEEK[x]}的最高溫比${WEEK[y]}高 ${more} 度`, ok: w.hi[x]! - w.hi[y]! === more, why: `${WEEK[x]}最高溫 ${w.hi[x]} 度，${WEEK[y]} ${w.hi[y]} 度` });
  const d = w.hi[i]! - w.hi[j]!, gap = w.hi[k]! - w.lo[k]!, wet = w.rain.filter((x) => x > 0).length, more = Math.abs(w.rain[k]! - w.rain[m]!);
  if (d <= 0 || more === 0) return null;
  list.push(say(i, j, d), say(j, i, d));
  for (const g of [gap, w.hi[k]! - w.lo[m]!]) if (g > 0) list.push({ t: `${WEEK[k]}的溫差是 ${g} 度`, ok: g === gap, why: `${WEEK[k]}是 ${w.hi[k]} − ${w.lo[k]} = ${gap}（度）` });
  for (const n of [wet, 5 - wet]) if (n > 0) list.push({ t: `這五天裡，有 ${n} 天下雨`, ok: n === wet, why: `雨量不是 0 的有 ${wet} 天` });
  const [x, y] = w.rain[k]! > w.rain[m]! ? [k, m] : [m, k];
  for (const [p, q] of [[x, y], [y, x]] as const) list.push({ t: `${WEEK[p]}的雨量比${WEEK[q]}多 ${more} 毫米`, ok: p === x, why: `${WEEK[p]}雨量 ${w.rain[p]} 毫米，${WEEK[q]} ${w.rain[q]} 毫米` });
  return claims(r, '看天氣表，哪一個說法正確？', list, { figure: w.figure });
};

// ── 溫度怎麼變 ───────────────────────────

interface Run { rows: [string, string]; /** 時刻：句子裡的說法 */ cols: string[]; data: [number[], number[]]; word: string; figure: string }
/** 太陽下和樹蔭下的氣溫，或加蓋與不加蓋的熱水 */
const run = (r: Rng, sun: boolean): Run => {
  const steps = (lo: number, hi: number) => Array.from({ length: 4 }, () => r.n(lo, hi)), climb = (a: number, d: number[], s: number) => d.reduce((v, x) => [...v, v[v.length - 1]! + s * x], [a]);
  if (sun) {
    const a = r.n(15, 20), data: [number[], number[]] = [climb(a + r.n(1, 3), steps(2, 6), 1), climb(a, steps(1, 3), 1)], cols = ['8 時', '9 時', '10 時', '11 時', '12 時'];
    return { rows: ['太陽下', '樹蔭下'], cols, data, word: '上升', figure: table([['', ...cols], ['太陽下', ...data[0]], ['樹蔭下', ...data[1]]], '上午的氣溫（度）') };
  }
  const a = r.n(82, 95), fall = (lo: number[], more: number) => climb(a, lo.map((x) => x + r.n(0, 2) + more), -1), data: [number[], number[]] = [fall([5, 4, 3, 2], 0), fall([10, 8, 6, 4], 2)], cols = ['一開始', '第 5 分鐘', '第 10 分鐘', '第 15 分鐘', '第 20 分鐘'];
  return { rows: ['加蓋', '沒加蓋'], cols, data, word: '下降', figure: table([['', '開始', '5 分', '10 分', '15 分', '20 分'], ['加蓋', ...data[0]], ['沒加蓋', ...data[1]]], '兩杯熱水的溫度（度）') };
};
const cup = (name: string): string => (name.includes('蓋') ? `${name}的那一杯` : name);
const stepOf: Make = (r) => {
  const t = run(r, r.n(0, 1) === 1), row = r.n(0, 1), i = r.n(0, 3), j = r.n(i + 1, 4), v = t.data[row]!, o = t.data[1 - row]!, d = Math.abs(v[j]! - v[i]!);
  return { q: `從${t.cols[i]}到${t.cols[j]}，${cup(t.rows[row]!)}${t.word}了幾度？`, a: d, w: [Math.abs(o[j]! - o[i]!), Math.abs(v[j]! - o[j]!), d + 10, v[j]!, d + 1, d - 1], u: '度', figure: t.figure,
    s: `${cup(t.rows[row]!)}從 ${v[i]} 度變成 ${v[j]} 度，${Math.max(v[i]!, v[j]!)} − ${Math.min(v[i]!, v[j]!)} = ${d}（度）。要用同一列的兩個數相減。` };
};
const apart: Make = (r) => {
  const t = run(r, r.n(0, 1) === 1), i = r.n(1, 4), [a, b] = [t.data[0][i]!, t.data[1][i]!], d = a - b;
  return { q: `${t.cols[i]}的時候，${cup(t.rows[0])}比${cup(t.rows[1])}高幾度？`, a: d, w: [t.data[0][i - 1]! - t.data[1][i - 1]!, Math.abs(a - t.data[0][0]!), d + 10, d + 1, d - 1], u: '度', figure: t.figure, s: `找到${t.cols[i]}那一行，${a} − ${b} = ${d}（度）。同一個時刻的兩個數才能相比。` };
};
const steepest: Make = (r) => {
  const t = run(r, true), row = r.n(0, 1), v = t.data[row]!, d = [0, 1, 2, 3].map((i) => v[i + 1]! - v[i]!), at = only(d, true), seg = (i: number) => `${t.cols[i]}到 ${t.cols[i + 1]}`;
  return at === null ? null : { q: `${t.rows[row]}的氣溫，在哪一段時間上升最多？`, a: seg(at), w: others(r, [0, 1, 2, 3].map(seg), seg(at), [seg(3)]), figure: t.figure, s: `每一段上升的度數是 ${d.join('、')}，${seg(at)}上升 ${d[at]} 度最多。溫度最高的時候，不一定是上升最多的時候。` };
};
const widestTime: Make = (r) => {
  const t = run(r, r.n(0, 1) === 1), d = t.data[0].map((x, i) => x - t.data[1][i]!), line = r.n(5, 22), at = d.findIndex((x) => x > line);
  if (at < 1 || d.slice(at).some((x) => x <= line)) return null;
  return { q: `從什麼時候開始，${cup(t.rows[0])}和${cup(t.rows[1])}相差超過 ${line} 度？`, a: t.cols[at]!, w: others(r, t.cols, t.cols[at]!, [t.cols[at - 1]!, ...(at < 4 ? [t.cols[at + 1]!] : [])]), figure: t.figure, s: `上下兩個數相減，依序是 ${d.join('、')} 度，到${t.cols[at]}第一次超過 ${line} 度。每一個時刻都要算出相差多少。` };
};
const runClaims = (sun: boolean): Make => (r) => {
  const t = run(r, sun), [a, b] = t.data, all = (v: number[]) => Math.abs(v[4]! - v[0]!), i = r.n(1, 4), [x, y] = t.rows.map(cup) as [string, string], more = Math.max(all(a), all(b)), list: Claim[] = [];
  const row = r.n(0, 1), v = t.data[row]!, name = [x, y][row]!, steps = [0, 1, 2, 3].map((k) => Math.abs(v[k + 1]! - v[k]!));
  if (all(a) === all(b)) return null;
  for (const [p, q] of [[x, y], [y, x]] as const) list.push({ t: `${p}${t.word}的度數比較多`, ok: (p === x ? all(a) : all(b)) === more, why: `${x}一共${t.word} ${all(a)} 度，${y} ${all(b)} 度` });
  for (const n of [all(v), v[4]!]) list.push({ t: `${name}一共${t.word}了 ${n} 度`, ok: n === all(v), why: `${name}從 ${v[0]} 度變成 ${v[4]} 度，${t.word} ${all(v)} 度` });
  for (const n of [a[i]! - b[i]!, a[i - 1]! - b[i - 1]!]) if (n > 0) list.push({ t: `${t.cols[i]}的時候，兩邊相差 ${n} 度`, ok: n === a[i]! - b[i]!, why: `${t.cols[i]}是 ${a[i]} 度和 ${b[i]} 度，相差 ${a[i]! - b[i]!} 度` });
  if (steps.some((s) => s !== steps[0])) list.push({ t: `${name}每一次都${t.word}一樣多`, ok: false, why: `${name}每次${t.word}的度數是 ${steps.join('、')}` });
  return claims(r, `看${sun ? '氣溫' : '水溫'}紀錄，哪一個說法正確？`, list, { figure: t.figure });
};

// ── 公平的比較：只改一樣 ─────────────────

interface Topic { effect: string; things: string; noun: string; names: [string, string, string, string]; values: [string, string][] }
const TOPICS: Topic[] = [
  { effect: '糖溶解的快慢', things: '杯', noun: '糖水', names: ['水溫', '水量', '攪拌', '糖量'], values: [['熱水', '冷水'], ['半杯', '滿杯'], ['攪拌', '不攪拌'], ['一匙', '三匙']] },
  { effect: '豆苗長高', things: '盆', noun: '豆苗', names: ['陽光', '澆水', '泥土', '花盆'], values: [['窗邊', '暗處'], ['天天澆', '不澆水'], ['黑土', '沙土'], ['大盆', '小盆']] },
  { effect: '溼布變乾的快慢', things: '塊', noun: '溼布', names: ['地方', '晾法', '布料', '大小'], values: [['太陽下', '樹蔭下'], ['攤開', '揉成團'], ['棉布', '麻布'], ['大塊', '小塊']] },
  { effect: '小車滑多遠', things: '輛', noun: '小車', names: ['斜坡', '地面', '車子', '載重'], values: [['高坡', '矮坡'], ['木板', '草地'], ['大車', '小車'], ['空車', '載石頭']] },
  { effect: '冰塊融化的快慢', things: '塊', noun: '冰塊', names: ['地方', '大小', '碗', '蓋布'], values: [['太陽下', '地窖裡'], ['大塊', '小塊'], ['木碗', '鐵碗'], ['蓋布', '不蓋布']] },
];
type Setup = number[];
const rowOf = (t: Topic, s: Setup): string[] => s.map((v, i) => t.values[i]![v]!);
const differs = (a: Setup, b: Setup): number[] => a.flatMap((v, i) => (v === b[i] ? [] : [i]));
const setupTable = (t: Topic, list: Setup[], n: number): string => table([['', ...t.names.slice(0, n)], ...list.map((s, i) => [FOUR[i]!, ...rowOf(t, s)])]);
const which: Make = (r) => {
  const t = r.of(TOPICS), a = [0, 1, 2, 3].map(() => r.n(0, 1)), k = r.n(0, 3), b = a.map((v, i) => (i === k ? 1 - v : v));
  return { q: `甲、乙兩${t.things}${t.noun}的做法如表。比較它們，可以知道什麼會不會影響${t.effect}？`, a: t.names[k]!, w: r.mix(t.names.filter((_, i) => i !== k)), figure: setupTable(t, [a, b], 4), s: `兩${t.things}只有「${t.names[k]}」不同，其他三樣都相同，所以結果不同就是${t.names[k]}造成的。相同的那幾樣，比不出有沒有影響。` };
};
/** 四組裡只有一對剛好只差想研究的那一樣 */
const fairPair: Make = (r) => {
  const t = r.of(TOPICS), all = r.mix([0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1, (n >> 1) & 1, (n >> 2) & 1])).slice(0, 4), k = r.n(0, 2), two = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const;
  const at = single(two, ([i, j]) => { const d = differs(all[i]!, all[j]!); return d.length === 1 && d[0] === k; });
  if (at === null) return null;
  const say = ([i, j]: readonly [number, number]) => `${FOUR[i]}和${FOUR[j]}`, mixed = two.filter(([i, j]) => { const d = differs(all[i]!, all[j]!); return d.length > 1 && d.includes(k); }), bad = mixed[0];
  if (!bad) return null;
  const extra = differs(all[bad[0]]!, all[bad[1]]!).filter((x) => x !== k).map((x) => t.names[x]);
  return { q: `想知道「${t.names[k]}」會不會影響${t.effect}，應該比較哪兩${t.things}${t.noun}？`, a: say(two[at]!), w: others(r, two.map(say), say(two[at]!), r.mix(mixed.map(say)).slice(0, 2)), figure: setupTable(t, all, 3),
    s: `要只有「${t.names[k]}」不同，其他都相同，才是公平的比較，只有${say(two[at]!)}合格。${say(bad)}連${extra.join('、')}也不一樣，分不出是誰的影響。` };
};
const setUp: Make = (r) => {
  const t = r.of(TOPICS), a = [0, 1, 2].map(() => r.n(0, 1)), k = r.n(0, 2), [x, y] = [0, 1, 2].filter((i) => i !== k) as [number, number], flip = (...at: number[]) => rowOf(t, a.map((v, i) => (at.includes(i) ? 1 - v : v))).join('、');
  return { q: `甲的做法是「${rowOf(t, a).join('、')}」。想知道${t.names[k]}會不會影響${t.effect}，乙的做法要選哪一種？`, a: flip(k), w: r.mix([flip(k, x), flip(k, y), flip(x), flip(y), flip(x, y), flip(k, x, y)]),
    s: `只改${t.names[k]}，其他都和甲一樣，所以是「${flip(k)}」。一次改兩樣，就不知道是哪一樣造成的；沒有改到${t.names[k]}，也比不出來。` };
};
const unfair: Make = (r) => {
  const t = r.of(TOPICS), a = [0, 1, 2, 3].map(() => r.n(0, 1)), [k, x, ...rest] = r.mix([0, 1, 2, 3]) as [number, number, number, number], b = a.map((v, i) => (i === k || i === x ? 1 - v : v));
  return { q: `${r.who()}比較甲和乙，說：「${t.names[k]}會影響${t.effect}。」這個比較有什麼問題？`, a: `${t.names[x]}也不一樣`, w: r.mix([...rest.map((i) => `${t.names[i]}也不一樣`), `${t.names[k]}其實一樣`]), figure: setupTable(t, [a, b], 4),
    s: `甲和乙除了${t.names[k]}不同，${t.names[x]}也不同，所以分不出是哪一樣的影響。${rest.map((i) => t.names[i]).join('、')}兩邊相同，沒有問題。` };
};

// ── 磁鐵 ─────────────────────────────────

const POLES = ['NS', 'SN'] as const, flipPole = (p: string): string => (p === 'N' ? 'S' : 'N');
const oddPair: Make = (r) => {
  const push = r.n(0, 1) === 1, at = r.n(0, 3), list = [0, 1, 2, 3].map((i) => { const a = r.of(POLES), stick = (i === at) !== push; return [a, stick ? a : a === 'NS' ? 'SN' : 'NS'] as const; });
  const [a, b] = list[at]!;
  return { q: `把四組磁鐵${r.of(['慢慢靠近', '放在桌上靠近'])}。哪一組會${push ? '互相推開' : '吸在一起'}？`, a: `${FOUR[at]}組`, w: r.mix(FOUR.filter((_, i) => i !== at).map((n) => `${n}組`)), figure: pairs(list),
    s: `看中間靠在一起的兩端：${FOUR[at]}組是 ${a[1]} 極對 ${b[0]} 極，${push ? '同極會相斥' : '異極會相吸'}。其他三組中間都是${push ? '一個 N 極、一個 S 極，會吸在一起' : '相同的兩極，會互相推開'}。` };
};
const poleChoices = (r: Rng, names: string[], right: string): { a: string; w: string[] } => {
  const say = (p: string) => names.map((n, i) => `${n}${p[i]} 極`).join('、'), all = Array.from({ length: 2 ** names.length }, (_, n) => names.map((_, i) => ((n >> i) & 1 ? 'N' : 'S')).join(''));
  return { a: say(right), w: others(r, all, right, [[...right].map(flipPole).join('')]).map(say) };
};
const unmarked: Make = (r) => {
  const known = r.of(POLES), push = r.n(0, 1) === 1, right = r.n(0, 1) === 1, [first, last] = r.mix(['甲', '乙']) as [string, string], face = right ? known[1]! : known[0]!, touch = push ? face : flipPole(face);
  const plain = `${first}${last}`, near = right ? first : last, poles = ['甲', '乙'].map((n) => (n === near ? touch : flipPole(touch))).join('');
  return { q: `一根磁鐵沒有寫字。它的${near}端靠近另一根磁鐵時，${push ? '互相推開' : '吸在一起'}。甲端和乙端各是什麼極？`, ...poleChoices(r, ['甲端 ', '乙端 '], poles), figure: rowOfMagnets(right ? [known, plain] : [plain, known], [push]),
    s: `${near}端對著 ${face} 極，${push ? '互相推開是同極' : '吸在一起是異極'}，所以${near}端是 ${touch} 極，另一端就是 ${flipPole(touch)} 極。一根磁鐵的兩端不會是同一極。` };
};
const CIRCLED = ['①', '②', '③'];
/** 一排磁鐵只知道一端，推出其他端；apart 是哪些接縫互相推開 */
const chain = (count: number, hidden: number, split: boolean): Make => (r) => {
  const gaps = Array.from({ length: count - 1 }, () => split && r.n(0, 1) === 1), ends = [r.of(POLES) as string];
  if (split && !gaps.some(Boolean)) return null;
  for (let i = 1; i < count; i++) { const p = gaps[i - 1] ? ends[i - 1]![1]! : flipPole(ends[i - 1]![1]!); ends.push(p + flipPole(p)); }
  const flat = ends.join(''), spots = r.mix([...flat].map((_, i) => i)), known = spots[0]!, ask = spots.slice(1, 1 + hidden).sort((a, b) => a - b), shown = [...flat].map((p, i) => (i === known ? p : ask.includes(i) ? CIRCLED[ask.indexOf(i)]! : ' ')).join('');
  if (ask.some((i) => Math.floor(i / 2) === Math.floor(known / 2)) && hidden < 3) return null;
  return { q: `${count === 3 ? '三' : '四'}根磁鐵放在木槽裡，${split ? '碰在一起的是相吸，分開的是互相推開' : '全部吸成一排'}。${hidden === 3 ? '①②③ 依序是什麼極' : '① 和 ② 各是什麼極'}？`, ...poleChoices(r, CIRCLED.slice(0, hidden).map((c) => `${c} `), ask.map((i) => flat[i]).join('')), figure: rowOfMagnets(Array.from({ length: count }, (_, i) => shown.slice(i * 2, i * 2 + 2)), gaps),
    s: `從寫著 ${flat[known]} 的那一端推過去：同一根的兩端不同極；相吸的接縫是異極${split ? '，推開的接縫是同極' : ''}。整排從左到右是 ${[...flat].join(' ')}。` };
};

// ── 溶解 ─────────────────────────────────

const POWDERS = FOUR.map((n) => `${n}粉`);
const leftover: Make = (r) => {
  const cap = r.mix([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 4), n = r.n(3, 11), left = r.n(0, 1) === 1, at = single(cap, (c) => (left ? c < n : c > n));
  if (at === null || cap.includes(n)) return null;
  return { q: `四杯水一樣多，各加入 ${n} 匙不同的粉，攪拌很久。哪一種粉${left ? '在杯底有剩' : '會全部溶解'}？`, a: POWDERS[at]!, w: others(r, POWDERS, POWDERS[at]!, [POWDERS[only(cap, left)!]!]), figure: table([['', ...POWDERS], ['最多溶解', ...cap]], '一杯水最多能溶解幾匙'),
    s: `加了 ${n} 匙，${left ? `最多溶解的匙數比 ${n} 少才會有剩` : `最多溶解的匙數要比 ${n} 多才會全部溶解`}，只有${POWDERS[at]}（${cap[at]} 匙）。攪拌再久，超過的部分也不會溶解。` };
};
const howMuchLeft: Make = (r) => {
  const cap = r.mix([4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 4), i = r.n(0, 3), n = cap[i]! + r.n(2, 9), a = n - cap[i]!;
  return { q: `一杯水裡加入 ${n} 匙${POWDERS[i]}，攪拌很久。杯底還剩幾匙沒有溶解？`, a, w: [cap[i]!, ...r.mix(cap.map((c) => n - c).filter((x) => x > 0)), a + 1, a - 1], u: '匙', figure: table([['', ...POWDERS], ['最多溶解', ...cap]], '一杯水最多能溶解幾匙'), s: `${POWDERS[i]}最多溶解 ${cap[i]} 匙，${n} − ${cap[i]} = ${a}（匙）會留在杯底。要看對是哪一種粉。` };
};
const cupsNeeded: Make = (r) => {
  const cap = r.mix([3, 4, 5, 6, 7, 8, 9]).slice(0, 4), i = r.n(0, 3), n = r.n(cap[i]! * 2 + 1, cap[i]! * 6), a = Math.ceil(n / cap[i]!);
  return n % cap[i]! === 0 ? null : { q: `${n} 匙${POWDERS[i]}要全部溶解，至少要準備幾杯水？`, a, w: [a - 1, a + 1, n - cap[i]!, ...cap.map((c) => Math.ceil(n / c))], u: '杯', figure: table([['', ...POWDERS], ['最多溶解', ...cap]], '一杯水最多能溶解幾匙'), s: `一杯最多溶解 ${cap[i]} 匙，${n} ÷ ${cap[i]} = ${a - 1} 餘 ${n % cap[i]!}。剩下的 ${n % cap[i]!} 匙還要再一杯水，所以至少 ${a} 杯。` };
};
const HEAT = ['10 度', '40 度', '70 度'];
const heatTable = (r: Rng): { a: number[]; b: number[]; figure: string } => {
  const up = (from: number, lo: number, hi: number) => { const x = from + r.n(lo, hi); return [from, x, x + r.n(lo, hi)]; }, [a, b] = r.mix([up(r.n(3, 7), 2, 6), up(r.n(3, 9), 1, 2)]) as [number[], number[]];
  return { a, b, figure: table([['水溫', ...HEAT], ['甲粉', ...a], ['乙粉', ...b]], '一杯水最多能溶解幾匙') };
};
const heatUp: Make = (r) => {
  const t = heatTable(r), k = r.n(0, 1), v = [t.a, t.b][k]!, o = [t.a, t.b][1 - k]!, to = r.n(1, 2), n = v[to]! + r.n(1, 6), a = n - v[to]!;
  return { q: `一杯 10 度的水加了 ${n} 匙${POWDERS[k]}，杯底有剩。把水加熱到 ${HEAT[to]}再攪拌，還剩幾匙？`, a, w: [n - v[0]!, v[to]! - v[0]!, n - o[to]!, v[to]!, a + 1, a - 1], u: '匙', figure: t.figure, s: `${HEAT[to]}的水最多溶解 ${v[to]} 匙${POWDERS[k]}，${n} − ${v[to]} = ${a}（匙）。水變熱，能溶解的變多，不能再用 10 度的 ${v[0]} 匙來算。` };
};
const heatClaims: Make = (r) => {
  const t = heatTable(r), list: Claim[] = [], i = r.n(0, 2), k = r.n(0, 1), v = [t.a, t.b][k]!, up = (x: number[]) => x[2]! - x[0]!;
  if (t.a[i] === t.b[i] || up(t.a) === up(t.b)) return null;
  for (const [p, q, x, y] of [['甲粉', '乙粉', t.a, t.b], ['乙粉', '甲粉', t.b, t.a]] as const) {
    list.push({ t: `${HEAT[i]}的水，${p}能溶解的比${q}多`, ok: x[i]! > y[i]!, why: `${HEAT[i]}時${p}最多 ${x[i]} 匙，${q} ${y[i]} 匙` });
    list.push({ t: `水變熱時，${p}增加的匙數比${q}多`, ok: up(x) > up(y), why: `從 10 度到 70 度，${p}多溶解 ${up(x)} 匙，${q} ${up(y)} 匙` });
  }
  for (const n of [v[i]! - r.n(1, 2), v[i]! + r.n(1, 5)]) list.push({ t: `${HEAT[i]}的水，能把 ${n} 匙${POWDERS[k]}全部溶解`, ok: n < v[i]!, why: `${HEAT[i]}時${POWDERS[k]}最多溶解 ${v[i]} 匙` });
  return claims(r, '看溶解的紀錄，哪一個說法正確？', list, { figure: t.figure });
};

// ── 植物長高 ─────────────────────────────

const WEEKS = ['第 1 週', '第 2 週', '第 3 週', '第 4 週'], POTS = FOUR.map((n) => `${n}盆`);
const pots = (r: Rng): { h: number[][]; figure: string } => {
  const h = POTS.map(() => { let x = r.n(2, 12); return WEEKS.map((_, i) => (x += i ? r.n(1, 9) : 0)); });
  return { h, figure: table([['', ...WEEKS], ...h.map((v, i) => [POTS[i]!, ...v])], '豆苗的高度（公分）') };
};
const grew: Make = (r) => {
  const { h, figure } = pots(r), p = r.n(0, 3), i = r.n(0, 2), j = r.n(i + 1, 3), v = h[p]!, d = v[j]! - v[i]!;
  return { q: `${POTS[p]}從${WEEKS[i]}到${WEEKS[j]}，長高了幾公分？`, a: d, w: [v[j]!, v[j]! + v[i]!, ...r.mix(h.filter((x) => x !== v).map((x) => x[j]! - x[i]!)), d + 1, d - 1], u: '公分', figure, s: `${POTS[p]}從 ${v[i]} 公分長到 ${v[j]} 公分，${v[j]} − ${v[i]} = ${d}（公分）。${v[j]} 公分是後來的高度，不是長高的部分。` };
};
const grewMost: Make = (r) => {
  const { h, figure } = pots(r), d = h.map((v) => v[3]! - v[0]!), at = only(d, true), tall = only(h.map((v) => v[3]!), true);
  return at === null || tall === null || at === tall ? null : { q: '從第 1 週到第 4 週，哪一盆豆苗長高最多？', a: POTS[at]!, w: others(r, POTS, POTS[at]!, [POTS[tall]!]), figure, s: `用第 4 週減第 1 週，依序是 ${d.join('、')} 公分，${POTS[at]}長高最多。${POTS[tall]}最後最高，是因為它一開始就比較高。` };
};
const grewWhen: Make = (r) => {
  const n = 5, v = [r.n(2, 6)];
  while (v.length < n) v.push(v[v.length - 1]! + r.n(1, 9));
  const d = [0, 1, 2, 3].map((i) => v[i + 1]! - v[i]!), at = only(d, true), day = (i: number) => `第 ${i * 2 + 1} 天`, seg = (i: number) => `${day(i)}到${day(i + 1)}`;
  return at === null || at === 3 ? null : { q: '這棵豆苗在哪一段時間長得最快？', a: seg(at), w: others(r, [0, 1, 2, 3].map(seg), seg(at), [seg(3)]), figure: table([['', ...v.map((_, i) => day(i))], ['高度', ...v]], '豆苗的高度（公分）'), s: `每一段長高 ${d.join('、')} 公分，${seg(at)}長高 ${d[at]} 公分最多。最後一天最高，不代表那時候長得最快。` };
};
const potClaims: Make = (r) => {
  const { h, figure } = pots(r), list: Claim[] = [], [p, q] = r.mix([0, 1, 2, 3]) as [number, number], d = h.map((v) => v[3]! - v[0]!), gap = h[p]![3]! - h[q]![3]!;
  if (gap <= 0 || d[p] === d[q]) return null;
  for (const [a, b] of [[p, q], [q, p]] as const) {
    list.push({ t: `四週裡，${POTS[a]}長高的比${POTS[b]}多`, ok: d[a]! > d[b]!, why: `${POTS[a]}長高 ${d[a]} 公分，${POTS[b]} ${d[b]} 公分` });
    list.push({ t: `第 4 週時，${POTS[a]}比${POTS[b]}高 ${gap} 公分`, ok: a === p, why: `第 4 週${POTS[a]}是 ${h[a]![3]} 公分，${POTS[b]}是 ${h[b]![3]} 公分` });
    list.push({ t: `第 1 週時，${POTS[a]}比${POTS[b]}高`, ok: h[a]![0]! > h[b]![0]!, why: `第 1 週${POTS[a]}是 ${h[a]![0]} 公分，${POTS[b]}是 ${h[b]![0]} 公分` });
  }
  return claims(r, '看豆苗的紀錄，哪一個說法正確？', list, { figure });
};
/** 豆苗好好的就不會變矮；拿掉寫錯的那一次，其他都是越來越高 */
const slip: Make = (r) => {
  const v = [r.n(3, 7)];
  while (v.length < 5) v.push(v[v.length - 1]! + r.n(2, 6));
  const at = r.n(1, 3), low = at === 3 || (at === 2 && r.n(0, 1) === 1), // 第二次寫太低、第四次寫太高時，隔壁那一次也說得通，不出
    wrong = low ? r.n(1, v[0]! - 1) : v[4]! + r.n(3, 20), day = (i: number) => `第 ${i * 2 + 1} 天`, shown = v.map((x, i) => (i === at ? wrong : x));
  return { q: '這棵豆苗一直好好的，紀錄裡卻有一天寫錯了。最可能是哪一天？', a: day(at), w: others(r, [0, 1, 2, 3, 4].map(day), day(at), [day(at + 1), day(at - 1)]), figure: table([['', ...v.map((_, i) => day(i))], ['高度', ...shown]], '豆苗的高度（公分）'), s: `健康的豆苗會越長越高，不會忽然變矮。拿掉${day(at)}的 ${wrong} 公分，其他幾天就一天比一天高。` };
};

export const GRADE3: readonly Skill[] = [
  { id: 'thermo', unitId: 'science-II-air-weather', codes: ['INd-II-2', 'INd-II-7'], name: '讀溫度計', make: levels([readOne], [warmer, later], [twoScales, before]) },
  { id: 'weather', unitId: 'science-II-air-weather', codes: ['INd-II-7'], name: '天氣紀錄與風向', make: levels([topDay, topDay, wind(false)], [widest, rainyDays, wind(true)], [goodDay, weekClaims]) },
  { id: 'change', unitId: 'science-II-air-weather', codes: ['INa-II-5', 'INd-II-2'], name: '溫度的變化', make: levels([stepOf, apart], [steepest, widestTime], [runClaims(true), runClaims(false)]) },
  { id: 'fair', unitId: 'science-II-plants', codes: ['INc-II-1', 'INe-II-11'], name: '公平的比較', make: levels([which], [fairPair], [setUp, unfair]) },
  { id: 'magnet', unitId: 'science-II-force', codes: ['INe-II-7'], name: '磁鐵的兩極', make: levels([oddPair], [unmarked, chain(3, 2, false), chain(4, 2, false)], [chain(3, 2, true), chain(4, 2, true), chain(4, 3, true)]) },
  { id: 'dissolve', unitId: 'science-II-matter', codes: ['INe-II-2', 'INe-II-3'], name: '能溶解多少', make: levels([leftover], [howMuchLeft, cupsNeeded], [heatUp, heatClaims]) },
  { id: 'grow', unitId: 'science-II-plants', codes: ['INb-II-7', 'INd-II-2'], name: '植物生長紀錄', make: levels([grew], [grewMost, grewWhen], [potClaims, slip]) },
];
