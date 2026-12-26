/** 國一社會的出題句型（一）：經緯度、等高線、雨溫圖、人口、世紀與紀年、史料。地名與資料都是編的 */
import { table } from './gen-figures.ts';
import { amid, climate, graticule, nested, onRing, rings, uneven } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, VILLAGES, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 經緯度 ───────────────────────────────

/** 經緯網：東經往右變大、西經往右變小；北緯往下變小、南緯往下變大 */
const net = (r: Rng, step: number) => { const east = r.n(0, 1) === 1, north = r.n(0, 1) === 1, x0 = r.n(1, Math.floor(150 / step) - 4), ys = r.of([5, 10, 15]), y0 = r.n(1, ys === 15 ? 1 : 3), lon = [0, 1, 2, 3, 4].map((i) => (x0 + (east ? i : 4 - i)) * step), lat = [0, 1, 2, 3].map((i) => (y0 + (north ? 3 - i : i)) * ys); return { east, north, lon, lat, ew: east ? '東經' : '西經', ns: north ? '北緯' : '南緯' }; };
const spots = (r: Rng, n: number) => { const cs = r.mix([0, 1, 2, 3, 4]), rs = r.mix([0, 1, 2, 3]); return Array.from({ length: n }, (_, i) => ({ name: FOUR[i]!, c: cs[i]!, r: rs[i]! })); };
const where = (ns: string, lat: number, ew: string, lon: number): string => `${ns} ${lat} 度，${ew} ${lon} 度`;
const readPoint: Make = (r) => {
  const g = net(r, r.of([5, 10, 15, 20])), p = spots(r, 1)[0]!, [x, y] = [g.lon[p.c]!, g.lat[p.r]!], anti = [g.ns === '北緯' ? '南緯' : '北緯', g.ew === '東經' ? '西經' : '東經'] as const;
  return { q: '圖是一小塊經緯線地圖，E 是東經，W 是西經，N 是北緯，S 是南緯。甲地的位置要怎麼寫？', a: where(g.ns, y, g.ew, x), w: r.mix([where(anti[0], y, g.ew, x), where(g.ns, y, anti[1], x), where(g.ns, g.lat[(p.r + 1) % 4]!, g.ew, x), where(g.ns, y, g.ew, g.lon[(p.c + 1) % 5]!)]), figure: graticule(g.lon.map((v) => `${v}°${g.east ? 'E' : 'W'}`), g.lat.map((v) => `${v}°${g.north ? 'N' : 'S'}`), [p]), s: `橫線是緯線，往左看是 ${y}°${g.north ? 'N' : 'S'}，讀作${g.ns} ${y} 度；直線是經線，往上看是 ${x}°${g.east ? 'E' : 'W'}，讀作${g.ew} ${x} 度。` };
};
const whichHalf: Make = (r) => {
  const g = net(r, r.of([5, 10, 15, 20])), p = spots(r, 1)[0]!, [x, y] = [g.lon[p.c]!, g.lat[p.r]!], all = ['北緯', '南緯'].flatMap((ns) => ['東經', '西經'].map((ew) => where(ns, y, ew, x)));
  return { q: '這張地圖的上方是北方，數字是經度和緯度，但漏寫了東經或西經、北緯或南緯。從數字變大的方向判斷，甲地在哪裡？', a: where(g.ns, y, g.ew, x), w: others(r, all, where(g.ns, y, g.ew, x)), figure: graticule(g.lon.map((v) => `${v}°`), g.lat.map((v) => `${v}°`), [p]), s: `經度往${g.east ? '東（右）變大，是東經' : '西（左）變大，是西經'}；緯度往${g.north ? '北（上）變大，是北緯' : '南（下）變大，是南緯'}。離 0 度線越遠，數字越大。` };
};
const localNoon: Make = (r) => {
  const g = net(r, 15), [p, q] = spots(r, 2) as [ReturnType<typeof spots>[number], ReturnType<typeof spots>[number]], h = q.c - p.c, now = r.n(6, 17), a = now + h, say = (t: number) => `${t} 時`;
  if (a < 1 || a > 23 || h === 0) return null;
  return { q: `地球每小時由西向東轉 15 度，越東邊的地方越早看到太陽。照太陽的位置算，甲地是 ${now} 時，同一刻乙地是幾時？`, a: say(a), w: r.mix([now - h, now, a + 1, a - 1, a + 2]).filter((t) => t !== a && t > 0 && t < 24).map(say), figure: graticule(g.lon.map((v) => `${v}°${g.east ? 'E' : 'W'}`), g.lat.map((v) => `${v}°${g.north ? 'N' : 'S'}`), [p, q]), s: `兩地的經度差 ${Math.abs(h) * 15} 度，是 ${Math.abs(h)} 小時。乙地在甲地的${h > 0 ? '東邊，時間比較晚，要加' : '西邊，時間比較早，要減'}，是 ${a} 時。緯度不影響時間。` };
};

// ── 等高線 ───────────────────────────────

const hill = (r: Rng) => { const step = r.of([20, 50, 100]), base = r.n(1, 4) * step; return { step, list: nested(r.of([1, -1] as const), (i) => base + i * step) }; };
const heightOf: Make = (r) => {
  const h = hill(r), i = r.n(0, 3), p = amid(h.list, i, r.of([1.3, 1.57, 1.8]) * (i > 0 ? -1 : 1)), say = (n: number) => `${n} 到 ${n + h.step} 公尺之間`, v = h.list.map((e) => e.h);
  return { q: '等高線地圖上，同一條線的高度都一樣，數字是離海平面幾公尺。甲地的高度在哪個範圍？', a: say(v[i]!), w: r.mix([v[i]! - h.step, v[i]! + h.step, v[i]! + 2 * h.step, v[i]! - 2 * h.step]).filter((n) => n > 0).map(say), figure: rings(h.list, [{ name: '甲', x: p.x, y: p.y }], '公尺'), s: `甲地夾在 ${v[i]} 公尺和 ${v[i + 1]} 公尺兩條線的中間，所以比 ${v[i]} 公尺高，又不到 ${v[i + 1]} 公尺。要找它裡面和外面最靠近的兩條線。` };
};
const steepest: Make = (r) => {
  const h = hill(r), steep = r.n(0, 1) === 1, pick = uneven(r, h.list, steep), names = FOUR.map((n) => `${n}處`), v = h.list.map((e) => e.h);
  if (!pick) return null;
  return { q: `等高線越密，坡就越陡。${steep ? '想找一處攀岩，坡越陡越好' : '想修一條步道，坡越緩越好'}，圖上哪一處最合適？`, a: names[pick.at]!, w: others(r, names, names[pick.at]!), figure: rings(h.list, pick.spots.map((s, i) => ({ name: FOUR[i]!, x: s.x, y: s.y })), '公尺'), s: `四處都在 ${v[1]} 和 ${v[2]} 公尺兩條線中間，要爬的高度一樣。${names[pick.at]}的線最${steep ? '密，走很短就升高，坡最陡' : '疏，走比較遠才升高，坡最緩'}。` };
};
const slope: Make = (r) => {
  const h = hill(r), [i, j] = r.mix([0, 1, 2, 3, 4]).slice(0, 2).sort((x, y) => x - y) as [number, number], rise = (j - i) * h.step, cm = r.n(2, 8), per = r.of([50, 100, 200, 250]), run = cm * per, a = (rise / run) * 100, p = onRing(h.list[i]!, 1.57), q = onRing(h.list[j]!, -1.57), say = (n: number) => `${n}%`;
  if (a !== Math.floor(a) || a > 60 || a < 4 || j === 4) return null;
  return { q: `坡度是高度差除以水平距離，再換成百分率。甲、乙兩地在圖上相距 ${cm} 公分，圖上 1 公分是實際 ${per} 公尺。兩地之間的平均坡度是多少？`, a: say(a), w: [Math.round((run / rise) * 10) / 10, a * 2, Math.round((h.list[j]!.h / run) * 100), a + 5, a - 2].filter((n) => n > 0 && n < 100 && n !== a && n === Math.floor(n)).map(say), figure: rings(h.list, [{ name: '甲', ...p }, { name: '乙', ...q }], '公尺'), s: `甲在 ${h.list[i]!.h} 公尺線上，乙在 ${h.list[j]!.h} 公尺線上，相差 ${rise} 公尺。水平距離 ${cm} × ${per} = ${run}（公尺），${rise} ÷ ${run} = ${a / 100}，就是 ${a}%。要用高度的差，不是乙地的高度。` };
};

// ── 雨溫圖 ───────────────────────────────

const RAINS = ['夏天多雨，冬天乾燥', '冬天多雨，夏天乾燥', '每個月都多雨', '每個月都很乾燥'];
/** 氣溫照四季起伏，south 是南半球；kind 是雨下在什麼時候 */
const weather = (r: Rng, kind: number, south: boolean) => { const mid = r.n(16, 24), swing = r.n(5, 11), t = Array.from({ length: 12 }, (_, m) => Math.round(mid - swing * Math.cos((m * Math.PI) / 6)) + (m === 6 ? 2 : m === 0 ? -2 : 0)), wave = Array.from({ length: 12 }, (_, m) => (1 - Math.cos((m * Math.PI) / 6)) / 2), rain = wave.map((w) => Math.round([20 + w * 300, 20 + (1 - w) * 260, 200 + r.n(-3, 5) * 10, 10 + r.n(0, 3) * 5][kind]! / 10) * 10 + (kind < 2 ? r.n(0, 2) * 10 : 0)), turn = <T>(l: T[]) => (south ? [...l.slice(6), ...l.slice(0, 6)] : l); return { rain: turn(rain), temp: turn(t) }; };
/** 往後移 n 個月 */
const later = <T>(l: readonly T[], n: number): T[] => l.map((_, i) => l[(i - n + 12) % 12]!);
const readClimate: Make = (r) => {
  // 最高的月份不要每次都是 1 月或 7 月
  const w = weather(r, r.n(0, 1), r.n(0, 1) === 1), c = { rain: later(w.rain, r.n(-2, 2)), temp: later(w.temp, r.n(0, 1)) }, k = r.n(0, 2), v = k ? c.temp : c.rain, most = k !== 2, at = only(v, most), other = only(k ? c.rain : c.temp, most), word = ['雨量最多', '氣溫最高', '氣溫最低'][k]!, ok = at !== null && [...v].sort((a, b) => (most ? b - a : a - b))[1]!;
  if (at === null || ok === false || Math.abs(ok - v[at]!) < (k ? 2 : 20)) return null;
  const say = (m: number) => `${m + 1} 月`;
  return { q: `這是某地的雨溫圖，長條是每月雨量，折線是每月平均氣溫。這裡哪一個月${word}？`, a: say(at), w: others(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], at, [(at + 6) % 12, ...(other === null ? [] : [other])]).map(say), figure: climate(c.rain, c.temp), s: `${k ? '氣溫要看折線' : '雨量要看長條'}，${most ? '最高' : '最低'}的地方在 ${at + 1} 月。${k ? '長條是雨量，刻度在左邊' : '折線是氣溫，刻度在右邊'}，不要看錯。` };
};
const rainy: Make = (r) => {
  const kind = r.n(0, 3), c = weather(r, kind, false);
  return { q: '這是北半球某地的雨溫圖，長條是每月雨量，折線是每月平均氣溫。這裡下雨的情形是哪一種？', a: RAINS[kind]!, w: others(r, RAINS, RAINS[kind]!, [RAINS[kind ^ 1]!]), figure: climate(c.rain, c.temp), s: `折線高的 6 到 8 月是夏天，12 到 2 月是冬天。${['夏天的長條高，冬天的長條很矮', '冬天的長條高，夏天的長條很矮', '每個月的長條都不低，沒有明顯的乾季', '十二個月的長條都很矮'][kind]}，所以是${RAINS[kind]}。` };
};
const climateClaims: Make = (r) => {
  const south = r.n(0, 1) === 1, kind = r.n(0, 1), c = weather(r, kind, south), hot = only(c.temp, true), cold = only(c.temp, false), gap = Math.max(...c.temp) - Math.min(...c.temp), list: Claim[] = [], summer = [5, 6, 7].map((m) => (south ? (m + 6) % 12 : m));
  if (hot === null || cold === null || Math.abs(gap - 15) < 3) return null;
  for (const s of [true, false]) list.push({ t: `這裡在${s ? '南' : '北'}半球，${hot + 1} 月是夏天`, ok: s === south, why: `最熱的是 ${hot + 1} 月，最冷的是 ${cold + 1} 月，${south ? '季節和北半球相反，是南半球' : '是北半球的季節'}` });
  for (const w of [0, 1]) list.push({ t: `雨集中在比較${w ? '冷' : '熱'}的那幾個月`, ok: w === kind, why: `最${kind ? '冷' : '熱'}的 ${(kind ? [11, 0, 1].map((m) => (south ? (m + 6) % 12 : m)) : summer).map((m) => m + 1).join('、')} 月，長條比較高` });
  for (const b of [true, false]) list.push({ t: `最熱和最冷的月份相差${b ? '超過' : '不到'} 15 度`, ok: gap > 15 === b, why: `最熱約 ${c.temp[hot]} 度，最冷約 ${c.temp[cold]} 度，相差約 ${gap} 度` });
  return oneTrue(r, '這是某地的雨溫圖，長條是每月雨量，折線是每月平均氣溫。哪一個說法正確？', list, { figure: climate(c.rain, c.temp) });
};

// ── 人口 ─────────────────────────────────

const natural: Make = (r) => {
  const names = r.mix(VILLAGES).slice(0, 4), born = names.map(() => r.n(8, 60)), dead = names.map(() => r.n(8, 60)), v = born.map((b, i) => b - dead[i]!), most = r.n(0, 1) === 1, at = only(v, most), trap = only(most ? born : dead, true);
  if (at === null || trap === null || at === trap || (most ? v[at]! <= 0 : v[at]! >= 0)) return null;
  return { q: `四個村去年出生和死亡的人數如表，沒有人搬進搬出。哪一個村的人口${most ? '增加' : '減少'}最多？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!]), figure: table([['', '出生', '死亡'], ...names.map((n, i) => [n, `${born[i]} 人`, `${dead[i]} 人`])]), s: `人口的自然增加是出生減死亡。${names[at]}出生 ${born[at]} 人、死亡 ${dead[at]} 人，${most ? '多' : '少'}了 ${Math.abs(v[at]!)} 人，最多。${names[trap]}${most ? '出生' : '死亡'}的人最多，但${most ? '死亡' : '出生'}的也不少。` };
};
const total: Make = (r) => {
  const n = r.n(20, 90) * 100, born = r.n(20, 150), dead = r.n(20, 150), into = r.n(10, 200), out = r.n(10, 200), a = n + born - dead + into - out;
  if (born === dead || into === out) return null;
  return { q: `某鎮年初有 ${n} 人，這一年出生 ${born} 人、死亡 ${dead} 人，搬進來 ${into} 人、搬出去 ${out} 人。年底有幾人？`, a, w: [n + born - dead, n + into - out, n - born + dead + into - out, n + born - dead - into + out, n + born + into], u: '人', s: `自然增加要算 ${n} + ${born} − ${dead} = ${n + born - dead}；再算搬進搬出，${n + born - dead} + ${into} − ${out} = ${a}（人）。只算出生和死亡，會漏掉搬家的人。` };
};
const dependents: Make = (r) => {
  const work = r.of([200, 250, 400, 500, 800, 1000]), young = r.n(4, 40) * (work / 100), old = r.n(4, 40) * (work / 100), a = ((young + old) / work) * 100;
  if ([young, old, a].some((x) => x !== Math.floor(x)) || a === (young / work) * 100) return null;
  return { q: `扶養比是每 100 個 15 到 64 歲的人，要扶養幾個 14 歲以下和 65 歲以上的人。某鎮 14 歲以下有 ${young} 人，15 到 64 歲有 ${work} 人，65 歲以上有 ${old} 人，扶養比是多少？`, a, w: [Math.round((young / work) * 100), Math.round((old / work) * 100), Math.round(((young + old) / (young + old + work)) * 100), a + 10, a * 2].filter((x) => x !== a), s: `要扶養的有 ${young} + ${old} = ${young + old}（人），${young + old} ÷ ${work} × 100 = ${a}。除的是 15 到 64 歲的人數，不是全鎮的人數；老人和小孩兩邊都要算。` };
};

// ── 世紀與紀年 ─────────────────────────────

const cent = (y: number): number => Math.ceil(y / 100);
const century: Make = (r) => {
  const y = r.of([r.n(1101, 1999), r.n(11, 19) * 100]), c = cent(y), say = (n: number) => `${n} 世紀`;
  return r.n(0, 1) ? { q: `西元 1 年到 100 年是 1 世紀，101 年到 200 年是 2 世紀。西元 ${y} 年是哪一個世紀？`, a: say(c), w: [c - 1, c + 1, c - 2, c + 2].map(say), s: y % 100 ? `${y} 年已經過了 ${(c - 1) * 100} 年，在 ${(c - 1) * 100 + 1} 到 ${c * 100} 年之間，是 ${c} 世紀。不能只看前兩位數，要再加 1。` : `${c} 世紀是 ${(c - 1) * 100 + 1} 到 ${c * 100} 年，${y} 年剛好是最後一年，還是 ${c} 世紀。整百的年份不用再加 1。` }
    : { q: `西元 1 年到 100 年是 1 世紀，101 年到 200 年是 2 世紀。下面哪一年在 ${c} 世紀？`, a: `${y} 年`, w: r.mix([c * 100 + r.n(1, 99), (c + 1) * 100, (c - 1) * 100, (c - 2) * 100 + r.n(1, 99), c * 100 + 1]).filter((n) => cent(n) !== c).map((n) => `${n} 年`), s: `${c} 世紀從 ${(c - 1) * 100 + 1} 年到 ${c * 100} 年，只有 ${y} 年在裡面。${c * 100 + 1} 年以後已經是 ${c + 1} 世紀，不能用開頭的 ${c} 來找。` };
};
const acrossZero: Make = (r) => {
  const bc = r.n(5, 300), ad = r.n(5, 300), a = bc + ad - 1, k = r.n(0, 1);
  if (k) { const early = Math.max(bc, ad), late = Math.min(bc, ad); if (early - late < 5) return null; return { q: `一座石城在西元前 ${early} 年建好，西元前 ${late} 年被水淹沒。從建好到淹沒，一共過了幾年？`, a: early - late, w: [early + late, early + late - 1, early - late - 1, early - late + 1], u: '年', s: `西元前的數字越大，年代越早。兩個都在西元前，直接相減，${early} − ${late} = ${early - late}（年）。相加是跨過西元元年時才用的。` }; }
  return { q: `一座石城在西元前 ${bc} 年建好，西元 ${ad} 年被水淹沒。西元前 1 年的下一年就是西元 1 年，沒有 0 年。從建好到淹沒過了幾年？`, a, w: [bc + ad, Math.abs(bc - ad), bc + ad + 1, a - 1], u: '年', s: `從西元前 ${bc} 年到西元前 1 年是 ${bc - 1} 年，到西元 1 年再 1 年，到西元 ${ad} 年再 ${ad - 1} 年，合起來 ${bc} + ${ad} − 1 = ${a}（年）。沒有 0 年，所以要少算 1 年。` };
};
const eras: Make = (r) => {
  const base = r.n(12, 17) * 100 + r.n(1, 60), gap = r.n(15, 60), [e1, e2] = ['開河', '安瀾'], items = r.mix(['建石橋', '設渡口', '立鐘樓', '開學舍', '修河堤', '鑿水井']).slice(0, 4), y = items.map(() => base + r.n(2, 95)), form = r.mix([0, 1, 2, r.n(0, 2)]), old = r.n(0, 1) === 1, at = only(y, !old), text = y.map((v, i) => (form[i] === 0 ? `西元 ${v} 年` : form[i] === 1 ? `${e1} ${v - base + 1} 年` : `${e2} ${v - base - gap + 1} 年`)), shown = y.map((v, i) => (form[i] === 0 ? v : form[i] === 1 ? v - base + 1 : v - base - gap + 1)), trap = only(shown, !old);
  if (at === null || new Set(y).size < 4 || trap === null || trap === at || y.some((v, i) => (form[i] === 2 && v <= base + gap) || (form[i] === 1 && v >= base + gap))) return null;
  return { q: `河港有兩種舊紀年：西元 ${base} 年是${e1} 1 年，西元 ${base + gap} 年改稱${e2} 1 年。四件事的年代如表，哪一件最${old ? '早' : '晚'}？`, a: items[at]!, w: others(r, items, items[at]!, [items[trap]!]), figure: table([['', '年代'], ...items.map((n, i) => [n, text[i]!])]), s: `全部換成西元再比：${items.map((n, i) => `${n} ${y[i]} 年`).join('、')}，最${old ? '早' : '晚'}的是${items[at]}。第 1 年就是起頭那一年，所以換算時要減 1；不同的紀年不能直接比數字。` };
};

// ── 史料 ─────────────────────────────────

const PAPERS = ['船長的日記', '學校的課本', '港口的稅單', '後人的家史', '後人演的戲', '守兵的家書', '學者的論文', '官府的公告', '旅人的遊記', '水手的名冊'];
/** 當時的人自己寫下的 */
const THEN = ['船長的日記', '港口的稅單', '守兵的家書', '官府的公告', '旅人的遊記', '水手的名冊'];
const firstHand: Make = (r) => {
  const year = r.n(1610, 1780), list = r.mix(PAPERS).slice(0, 4), live = r.n(0, 1) === 1, at = r.n(0, 3), hot = (i: number) => (i === at) === live, made = list.map((_, i) => (hot(i) ? year + r.n(0, 2) : year + r.n(60, 230))), who = list.map((_, i) => (hot(i) ? '人在現場' : '沒看過'));
  if (list.some((n, i) => THEN.includes(n) !== hot(i))) return null;
  return { q: `要研究 ${year} 年的港口大火，找到四份資料，如表。當時的人留下的叫一手史料，後人整理的叫二手史料。哪一份是${live ? '一手' : '二手'}史料？`, a: list[at]!, w: others(r, list, list[at]!), figure: table([['', '寫成的年份', '寫的人'], ...list.map((n, i) => [n, `${made[i]} 年`, who[i]!])]), s: `${list[at]}寫成於 ${made[at]} 年，${live ? '寫的人就在現場，是一手史料。其他三份都是幾十年以後的人寫的。' : `離大火已經 ${made[at]! - year} 年，寫的人沒有看過，是二手史料。其他三份都是當時的人留下的。`}` };
};
const support: Make = (r) => {
  const names = r.mix(THEN).slice(0, 4), n = r.n(20, 60), k = r.mix([0, 1, 2, 3]), odd = n + r.of([-1, 1]) * r.n(8, 15), say = (a: number, b: number) => [a, b].sort((x, y) => x - y).map((i) => FOUR[i]).join('和'), [src, copy, free, off] = k as [number, number, number, number];
  const from = FOUR.map((_, i) => (i === copy ? `抄${FOUR[src]}的` : '自己數的')), count = FOUR.map((_, i) => (i === off ? odd : n)), right = say(src, free);
  return { q: '四份資料都記了某年沉船的數目，如表。兩份資料要各自寫成、說法又相同，才能互相證明。哪兩份最能互相證明？', a: right, w: [say(src, copy), say(src, off), say(copy, off), say(free, off)], figure: table([['', '資料', '數目的來源', '沉船'], ...FOUR.map((f, i) => [f, names[i]!, from[i]!, `${count[i]} 艘`])]), s: `${right}都說 ${n} 艘，又是各自數的，可以互相證明。${FOUR[copy]}是抄${FOUR[src]}的，兩份其實只算一份；${FOUR[off]}說 ${odd} 艘，和別人不合。` };
};
const fake: Make = (r) => {
  const things = r.mix(['石橋', '鐘樓', '燈塔', '學舍', '碼頭', '水車']).slice(0, 4), built = things.map(() => r.n(1610, 1760)), at = r.n(0, 3), wrote = built.map((b, i) => (i === at ? b - r.n(5, 30) : b + r.n(3, 50))), names = FOUR.map((n) => `${n}信`), old = only(wrote, false);
  if (new Set(built).size < 4 || new Set(wrote).size < 4 || old === null) return null;
  const list = things.map((t, i) => [t, built[i]!] as const).sort((a, b) => a[1] - b[1]);
  return { q: `鎮上確定的年代是：${list.map(([t, y]) => `${t} ${y} 年`).join('、')}建好。四封舊信寫的年份和信裡說「看到」的東西如表，哪一封最可能是後人假造的？`, a: names[at]!, w: others(r, names, names[at]!, [names[old]!]), figure: table([['', '信上的年份', '看到什麼'], ...names.map((n, i) => [n, `${wrote[i]} 年`, things[i]!])]), s: `${names[at]}寫著 ${wrote[at]} 年，${things[at]}卻到 ${built[at]} 年才建好，那時不可能看到。其他三封提到的東西都已經建好了。年份最早的信，不一定就是假的。` };
};

export const GRADE7A: readonly Skill[] = [
  { id: 'latlon', unitId: 'social-IV-geography', codes: ['地Aa-IV-1'], name: '經緯度的位置', make: levels([readPoint], [whichHalf], [localNoon]) },
  { id: 'contour', unitId: 'social-IV-geography', codes: ['地Ab-IV-1'], name: '等高線地圖', make: levels([heightOf], [steepest], [slope]) },
  { id: 'climate', unitId: 'social-IV-geography', codes: ['地Ac-IV-1'], name: '讀雨溫圖', make: levels([readClimate], [rainy], [climateClaims]) },
  { id: 'people', unitId: 'social-IV-geography', codes: ['地Ad-IV-1'], name: '人口的增減', make: levels([natural], [total], [dependents]) },
  { id: 'century', unitId: 'social-IV-history', codes: ['歷A-IV-1'], name: '世紀與紀年', make: levels([century], [acrossZero], [eras]) },
  { id: 'sources', unitId: 'social-IV-history', codes: ['歷Bb-IV-1'], name: '判斷史料', make: levels([firstHand], [support], [fake]) },
];
