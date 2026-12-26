/** 六年級自然的出題句型（一）：四季的晝夜、月相、槓桿、齒輪、電磁鐵。日出日落用北緯的公式算 */
import { table } from './gen-figures.ts';
import { gears, lever, orbit } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, sum, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 四季的晝夜 ────────────────────────────

const RAD = Math.PI / 180;
/** 某緯度的白天有幾分鐘；tilt 是太陽直射的緯度：夏至 23.4、春分秋分 0、冬至 −23.4 */
const daylight = (lat: number, tilt: number): number => Math.round((Math.acos(-Math.tan(lat * RAD) * Math.tan(tilt * RAD)) / RAD / 7.5) * 60);
const clock = (n: number): string => `${Math.floor(n / 60)}:${`${n % 60}`.padStart(2, '0')}`;
const hm = (n: number): string => `${Math.floor(n / 60)} 小時${n % 60 ? ` ${n % 60} 分` : ''}`;
const DATES = ['春分', '夏至', '秋分', '冬至'], TILT = [0, 23.4, 0, -23.4];
/** 四個節氣的日出日落；中午的時刻每一天差一點點 */
const year = (r: Rng) => { const lat = r.n(18, 46); return TILT.map((t) => { const long = daylight(lat, t), noon = 720 + r.n(-8, 8), rise = Math.round(noon - long / 2); return { rise, set: rise + long, long }; }); };
const dayLong: Make = (r) => {
  const y = year(r), k = r.n(0, 3), night = r.n(0, 1) === 1, { rise, set, long } = y[k]!, a = night ? 1440 - long : long;
  return { q: `這是一座山城某一天的紀錄：太陽 ${clock(rise)} 升起，${clock(set)} 落下。這一天的${night ? '夜晚' : '白天'}一共有多長？`, a, w: [night ? long : 1440 - long, set - 720, a + 60, a - 60, a + 40], f: hm, s: `從 ${clock(rise)} 到 ${clock(set)}，白天是${hm(long)}。${night ? `一天有 24 小時，減掉白天，夜晚是${hm(a)}。` : ''}借 1 小時要當成 60 分，不是 100 分。` };
};
const whichDate: Make = (r) => {
  const y = year(r), order = r.mix([0, 1, 2, 3]), want = r.of([1, 3]), at = order.indexOf(want), names = FOUR.map((n) => `${n}日`), shown = order.map((k) => y[k]!);
  return { q: `山城在北半球。表裡是春分、夏至、秋分、冬至四天的日出和日落，順序打亂了。哪一天是${DATES[want]}？`, a: names[at]!, w: others(r, names, names[at]!, [names[order.indexOf(4 - want)]!]), figure: table([['', '日出', '日落'], ...shown.map((x, i) => [names[i]!, clock(x.rise), clock(x.set)])]), s: `北半球的${DATES[want]}，白天是一年裡最${want === 1 ? '長' : '短'}的。${names[at]}從 ${clock(shown[at]!.rise)} 到 ${clock(shown[at]!.set)}，白天有${hm(shown[at]!.long)}，最${want === 1 ? '長' : '短'}。另外有兩天晝夜差不多長，是春分和秋分。` };
};
/** 六月的紀錄看得出誰在比較北邊，再推到十二月 */
const farNorth: Make = (r) => {
  const lats = r.mix([5, 11, 17, 23, 29, 35, 41, 47, 53].map((x) => x + r.n(0, 3))).slice(0, 4), names = r.mix(['石城', '霧港', '月鎮', '鐘堡', '白塔', '長橋']).slice(0, 4), june = lats.map((l) => daylight(l, 23.4)), most = r.n(0, 1) === 1, at = only(lats, !most)!, trap = only(lats, most)!, kind = r.n(0, 1);
  return { q: `四個地方都在赤道以北。越往北，夏天的白天越長，冬天的白天越短。表是 6 月某一天的白天有多長，${kind ? `哪一個地方最${most ? '靠近赤道' : '北邊'}` : `到了 12 月，哪裡的白天最${most ? '長' : '短'}`}？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!]), figure: table([['', ...names], ['白天', ...june.map((x) => clock(x))]], '6 月某一天的白天（時:分）'), s: `6 月時${names[at]}的白天最${most ? '短' : '長'}，表示它最${most ? '靠近赤道' : '北邊'}${kind ? '' : `，到了 12 月就反過來，白天最${most ? '長' : '短'}`}。${kind ? `白天越長，位置越北，不要看反` : `不能直接拿 6 月的長短當成 12 月的`}。` };
};

// ── 月相 ─────────────────────────────────

const PHASES = ['新月', '右邊細細一彎', '上弦月', '右邊亮了大半', '滿月', '左邊亮了大半', '下弦月', '左邊細細一彎'];
const SKY = '從北極上空往下看，月球逆時針繞著地球轉';
const HINT = ['新月時，亮的那一面背對地球', '', '上弦月時，看到右半邊亮', '', '滿月時，亮的那一面正對地球', '', '下弦月時，看到左半邊亮', ''];
const seeNow: Make = (r) => {
  const p = r.of([0, 2, 4, 6]), sun = r.of(['left', 'right'] as const), k = r.n(0, 1) ? r.of([0, 2, 4, 6].filter((x) => x !== p)) : -1, all = [p, ...(k < 0 ? [] : [k])], name = r.of(FOUR);
  return { q: `${SKY}（大小和遠近不照比例）。月球在${name}的位置時，在地球上看到的是什麼月相？`, a: PHASES[p]!, w: others(r, [PHASES[0]!, PHASES[2]!, PHASES[4]!, PHASES[6]!], PHASES[p]!, [PHASES[(p + 4) % 8]!]), figure: orbit(sun, all.map((x, i) => ({ at: x, name: i ? r.of(FOUR.filter((n) => n !== name)) : name }))), s: `月球永遠是向著太陽的那一半亮。在${name}的位置，${p === 0 ? '月球在太陽和地球的中間，亮的一面背對地球，是新月' : p === 4 ? '地球在太陽和月球的中間，看得到整個亮面，是滿月' : `從新月的位置逆時針轉了${p === 2 ? '四分之一圈' : '四分之三圈'}，只看得到亮面的一半，是${PHASES[p]}`}。` };
};
const weeksOn: Make = (r) => {
  const p = r.n(0, 7), n = r.n(1, 3), end = (p + n * 2) % 8, sun = r.of(['left', 'right'] as const), name = r.of(FOUR);
  return { q: `${SKY}，大約 4 個星期轉一圈。月球今天在${name}的位置，大約再過 ${n} 個星期，會看到什麼樣的月亮？`, a: PHASES[end]!, w: [PHASES[(p - n * 2 + 8) % 8]!, PHASES[p]!, ...r.mix([(p + 4) % 8, (end + 4) % 8, (end + 2) % 8]).map((x) => PHASES[x]!)], figure: orbit(sun, [{ at: p, name }]), s: `今天看到的是「${PHASES[p]}」。1 個星期大約轉四分之一圈，${n} 個星期${n === 1 ? '逆時針轉四分之一圈' : `逆時針轉${n === 2 ? '半圈' : '四分之三圈'}`}，就會看到「${PHASES[end]}」。轉錯方向，左右就會相反。` };
};
const LOOK = ['看不見月亮', '只有右邊細細一彎亮', '剛好右半邊亮', '只有左邊細細一點暗', '整個圓圓的都亮', '只有右邊細細一點暗', '剛好左半邊亮', '只有左邊細細一彎亮'];
const whereMoon: Make = (r) => {
  const p = r.n(0, 7), mirror = (8 - p) % 8, spots = r.mix([p, ...[...new Set([mirror, (p + 4) % 8, ...r.mix([0, 1, 2, 3, 4, 5, 6, 7])])].filter((x) => x !== p).slice(0, 3)]), at = spots.indexOf(p), sun = r.of(['left', 'right'] as const);
  return { q: `${SKY}。有一天在北半球抬頭看，月亮${LOOK[p]}。這時候月球在圖上的哪一個位置？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!), figure: orbit(sun, spots.map((x, i) => ({ at: x, name: FOUR[i]! }))), s: p === 0 || p === 4 ? `${HINT[p]}，所以月球在${FOUR[at]}。另一邊的位置剛好相反。` : `從新月的位置起，逆時針轉半圈以前，亮的部分在右邊；過了滿月，亮的部分在左邊。${LOOK[p]}，對到${FOUR[at]}。` };
};

// ── 槓桿 ─────────────────────────────────

const RULE = '左邊和右邊的「重量 × 格數」一樣大，桿子才會平';
const unknown: Make = (r) => {
  const a = r.n(1, 6), b = r.n(1, 6), w = r.n(2, 12) * 5, x = (w * a) / b, left = r.n(0, 1) === 1;
  if (a === b || x !== Math.floor(x) || x > 120) return null;
  const known = { side: (left ? -1 : 1) as 1 | -1, at: a, text: `${w}` }, ask = { side: (left ? 1 : -1) as 1 | -1, at: b, text: '？' };
  return { q: `桿子現在是平的，圖上的數字是重量（公克），桿子本身的重量不計。「？」是幾公克？`, a: x, w: [w, w * b / a, w + (a - b) * 5, x + 5, x - 5].filter((v) => v > 0), u: '公克', figure: lever([known, ask]), s: `${RULE}。${left ? '左' : '右'}邊是 ${w} × ${a} = ${w * a}，另一邊離支點 ${b} 格，${w * a} ÷ ${b} = ${x}（公克）。離支點越遠，用的重量越輕。` };
};
const whichWay: Make = (r) => {
  const make = () => ({ w: r.n(2, 9) * 10, a: r.n(1, 6), v: r.n(2, 9) * 10, b: r.n(1, 6) }), list = [make(), make(), make(), make()], turn = list.map((x) => Math.sign(x.w * x.a - x.v * x.b)), want = r.of([-1, 0, 1]), at = single(turn, (t) => t === want), names = FOUR.map((n) => `${n}組`), trap = list.findIndex((x, i) => i !== at && Math.sign(x.w - x.v) === want);
  if (at === null || trap < 0 || list.some((x) => x.a === x.b)) return null;
  const x = list[at]!, t = list[trap]!;
  return { q: `用同一支桿子做四次實驗，兩邊各掛一個重物，重量和離支點的格數如表。哪一組的桿子會${want === 0 ? '保持水平' : `往${want > 0 ? '左' : '右'}邊沉下去`}？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!]), figure: table([['', '左邊重量', '左邊格數', '右邊重量', '右邊格數'], ...list.map((y, i) => [names[i]!, y.w, y.a, y.v, y.b])], '重量的單位是公克'), s: `比「重量 × 格數」。${names[at]}左邊 ${x.w} × ${x.a} = ${x.w * x.a}，右邊 ${x.v} × ${x.b} = ${x.v * x.b}，${want === 0 ? '一樣大，所以平衡' : `${want > 0 ? '左' : '右'}邊比較大`}。${names[trap]}是 ${t.w * t.a} 和 ${t.v * t.b}，只比重量會選錯。` };
};
const twoLoads: Make = (r) => {
  const [a, b] = r.mix([1, 2, 3, 4, 5, 6]) as [number, number], u = r.of([10, 20, 30, 40]), v = r.of([10, 20, 30, 40]), all = u * a + v * b, c = r.n(1, 6), w = r.of([10, 20, 30, 40, 50, 60]), side = r.of([-1, 1] as const);
  if (Math.abs(a - b) < 2 || all !== w * c) return null;
  const say = (n: number) => `第 ${n} 格`, no = [a, b, Math.round((a + b) / 2), c + 1, c - 1, c + 2, c - 2].filter((n) => n !== c && n > 0 && n < 7);
  return { q: `桿子的${side === -1 ? '左' : '右'}邊掛了兩個重物，數字是重量（公克）。要讓桿子平衡，${w} 公克的重物應該掛在另一邊的第幾格？`, a: say(c), w: no.map(say), figure: lever([{ side, at: a, text: `${u}` }, { side, at: b, text: `${v}` }]), s: `同一邊的兩個要分開算再相加：${u} × ${a} + ${v} × ${b} = ${all}。另一邊也要是 ${all}，${all} ÷ ${w} = ${c}，所以掛在第 ${c} 格。不能把兩個重物的格數直接相加或平均。` };
};

// ── 齒輪 ─────────────────────────────────

const way = (clockwise: boolean): string => (clockwise ? '順時針' : '逆時針');
const spin: Make = (r) => {
  const n = r.n(2, 4), teeth = Array.from({ length: n }, () => r.n(2, 6) * 6), cw = r.n(0, 1) === 1, i = r.n(1, n - 1), same = i % 2 === 0, fast = teeth[i]! < teeth[0]!, say = (c: boolean, f: boolean) => `${way(c)}，轉得比甲${f ? '快' : '慢'}`;
  const k = Math.min(150 / sum(teeth), 62 / Math.max(...teeth));
  if (teeth[i] === teeth[0] || teeth.some((t, j) => j > 0 && (t + teeth[j - 1]!) * k < 44)) return null;
  return { q: `幾個齒輪咬在一起，甲照箭頭的方向轉動。${FOUR[i]}齒輪會怎麼轉？`, a: say(same === cw, fast), w: [say(same !== cw, fast), say(same === cw, !fast), say(same !== cw, !fast)], figure: gears(teeth, FOUR, cw), s: `咬在一起的兩個齒輪，轉的方向相反，一個接一個數過去，${FOUR[i]}是${way(same === cw)}。${FOUR[i]}有 ${teeth[i]} 齒，比甲的 ${teeth[0]} 齒${fast ? '少，一圈比較快轉完' : '多，要比較久才轉完一圈'}。` };
};
const turns: Make = (r) => {
  const a = r.n(2, 8) * 6, b = r.n(2, 8) * 6, n = r.n(2, 12), x = (a * n) / b;
  if (a === b || x !== Math.floor(x)) return null;
  return { q: `甲齒輪和乙齒輪咬在一起，齒數如圖。甲轉 ${n} 圈的時候，乙會轉幾圈？`, a: x, w: [(b * n) / a, n, x + 1, n + Math.abs(a - b) / 6, x * 2], u: '圈', figure: gears([a, b], FOUR, r.n(0, 1) === 1), s: `甲轉 ${n} 圈，一共撥過 ${a} × ${n} = ${a * n}（齒）。乙也要撥過一樣多的齒，${a * n} ÷ ${b} = ${x}（圈）。齒數${a > b ? '少' : '多'}的乙轉得比較${a > b ? '快' : '慢'}。` };
};
const swapGear: Make = (r) => {
  const a = r.n(3, 10) * 6, k = r.of([2, 3, 4]), up = r.n(0, 1) === 1, b = up ? a / k : a * k, m = r.n(2, 5);
  if (b % 2 || b < 8 || b > 120) return null;
  const [p, q] = up ? [m, m * k] : [m * k, m];
  return { q: `工匠轉動 ${a} 齒的甲齒輪，帶動和它咬在一起的乙齒輪。他希望甲轉 ${p} 圈時，乙剛好轉 ${q} 圈。乙應該用幾齒的？`, a: b, w: [up ? a * k : a / k, a, a + k * 6, b + 6, a - k * 6], u: '齒', s: `甲轉 ${p} 圈撥過 ${a} × ${p} = ${a * p}（齒），乙要用 ${q} 圈撥完，${a * p} ÷ ${q} = ${b}（齒）。想轉得${up ? '快，齒數要少' : '慢，齒數要多'}，不要弄反。` };
};

// ── 電磁鐵 ───────────────────────────────

interface Coil { turns: number; cells: number; core: string }
const CORES = ['鐵釘', '木棒'];
/** 照規律編的數字：圈數和電池變成幾倍，吸起的迴紋針就變成幾倍；木棒幾乎吸不起來 */
const lift = (c: Coil, k: number): number => (c.core === '鐵釘' ? (c.turns / 20) * c.cells * k : 1);
const coilTable = (list: readonly Coil[], result?: readonly number[]): string => table([['', '圈數', '電池', '中間放', ...(result ? ['吸起幾個'] : [])], ...list.map((c, i) => [FOUR[i]!, `${c.turns} 圈`, `${c.cells} 個`, c.core, ...(result ? [result[i]!] : [])])]);
const diff = (a: Coil, b: Coil): string[] => [a.turns === b.turns ? '' : '圈數', a.cells === b.cells ? '' : '電池', a.core === b.core ? '' : '中間放的東西'].filter(Boolean);
const TWOS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const;
const duo = ([i, j]: readonly [number, number]): string => `${FOUR[i]}和${FOUR[j]}`;
const coils = (r: Rng): Coil[] | null => { const t = r.mix([20, 40, 60, 80, 100]).slice(0, 2), c = r.mix([1, 2, 3]).slice(0, 2), list = [0, 1, 2, 3].map(() => ({ turns: r.of(t), cells: r.of(c), core: r.of([...CORES, '鐵釘']) })); return new Set(list.map((x) => JSON.stringify(x))).size === 4 ? list : null; };
const fairCoil: Make = (r) => {
  const list = coils(r), want = r.of(['圈數', '電池', '中間放的東西']);
  if (!list) return null;
  const at = single(TWOS, ([i, j]) => diff(list[i]!, list[j]!).join() === want), trap = r.mix(TWOS.filter(([i, j]) => { const d = diff(list[i]!, list[j]!); return d.length > 1 && d.includes(want); }))[0];
  if (at === null || !trap) return null;
  return { q: `四個電磁鐵的做法如表。想知道「${want}」會不會影響磁力，應該比較哪兩個？`, a: duo(TWOS[at]!), w: others(r, TWOS.map(duo), duo(TWOS[at]!), [duo(trap)]), figure: coilTable(list), s: `只有${duo(TWOS[at]!)}除了${want}以外都相同。${duo(trap)}連${diff(list[trap[0]]!, list[trap[1]]!).filter((x) => x !== want).join('和')}也不一樣，就算結果不同，也說不出是哪一個造成的。` };
};
const guess: Make = (r) => {
  const k = r.n(1, 5), t = r.of([20, 40]), c = r.n(1, 2), base = { turns: t, cells: c, core: '鐵釘' }, list: Coil[] = [base, { ...base, turns: t * 2 }, { ...base, cells: c * 2 }], n = r.of([3, 4]), more = r.n(0, 1) === 1, goal: Coil = more ? { ...base, turns: t * n, cells: c } : { ...base, turns: t * 2, cells: c * 2 }, a = lift(goal, k);
  if (a > 60) return null;
  return { q: `三個電磁鐵中間都放鐵釘，結果如表。照這個規律，改成 ${goal.turns} 圈、${goal.cells} 個電池，大約能吸起幾個迴紋針？`, a, w: [lift(list[1]!, k), lift(base, k) + (more ? n : 4), a + k, a - k, a * 2], u: '個', figure: coilTable(list, list.map((x) => lift(x, k))), s: `圈數變 2 倍，吸起的也變 2 倍；電池變 2 倍也是。和甲比，${more ? `圈數是 ${n} 倍，${lift(base, k)} × ${n} = ${a}（個）` : `圈數和電池都變 2 倍，${lift(base, k)} × 2 × 2 = ${a}（個）`}。` };
};
const coilClaims: Make = (r) => {
  const list = coils(r), k = r.n(2, 4);
  if (!list || !list.some((c) => c.core === '木棒')) return null;
  const got = list.map((c) => lift(c, k)), all: Claim[] = TWOS.flatMap(([i, j]) => { const d = diff(list[i]!, list[j]!), alone = d.length === 1; return d.map((x) => ({ t: `比較${duo([i, j])}，知道${x === '中間放的東西' ? '鐵釘' : x}會影響磁力`, ok: alone && got[i] !== got[j], why: alone ? got[i] === got[j] ? `${duo([i, j])}都放木棒，吸起的一樣少` : `${duo([i, j])}只有${x}不同，吸起 ${got[i]} 個和 ${got[j]} 個` : `${duo([i, j])}的${d.join('、')}都不同，分不出原因` })); });
  return oneTrue(r, '四個電磁鐵吸迴紋針的結果如表。哪一個結論有根據？', all, { figure: coilTable(list, got) });
};

export const GRADE6A: readonly Skill[] = [
  { id: 'season', unitId: 'science-III-earth', codes: ['INc-III-1'], name: '四季的晝夜長短', make: levels([dayLong], [whichDate], [farNorth]) },
  { id: 'phase', unitId: 'science-III-earth', codes: ['INd-III-1'], name: '月相與月球的位置', make: levels([seeNow], [weeksOn], [whereMoon]) },
  { id: 'lever', unitId: 'science-6-machine', codes: ['INb-III-4'], name: '槓桿的平衡', make: levels([unknown], [whichWay], [twoLoads]) },
  { id: 'gear', unitId: 'science-6-machine', codes: ['INb-III-4'], name: '齒輪怎麼轉', make: levels([spin], [turns], [swapGear]) },
  { id: 'coil', unitId: 'science-6-magnet', codes: ['INe-III-10'], name: '電磁鐵的磁力', make: levels([fairCoil], [guess], [coilClaims]) },
];
