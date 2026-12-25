/** 三年級社會的出題句型：方位、方格座標、走路線、渡船時刻、買東西的選擇、投票、村子大事。地名與數字都是編的 */
import { COLS, DIRS, heading, places, squares, streets, table, tally, timeline, turn, type Dir } from './gen-figures.ts';
import { levels, only, others, single, sum, VILLAGES } from './gen-kit.ts';
import { subSlips, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 地圖上的方位 ─────────────────────────

const SITES = ['水井', '磨坊', '旅店', '市集', '學舍', '馬廄', '木橋', '菜園', '果園', '渡口', '鐘樓', '麵包坊', '鐵匠鋪'];
const MAIN: readonly Dir[] = ['北', '東', '南', '西'];
/** 中間一個地方，四周各有一個；corner 時四個角也有 */
const around = (r: Rng, up: Dir, corner: boolean): { mid: string; at: (d: Dir) => string; figure: string } => {
  const names = r.mix(SITES), mid = names[8]!, at = (d: Dir) => names[DIRS.indexOf(d)]!, cells: (string | null)[] = Array.from({ length: 9 }, () => null);
  cells[4] = mid;
  for (const d of DIRS) { const [x, y] = heading(d, up), diag = DIRS.indexOf(d) % 2 === 1; if (corner || !diag) cells[4 + Math.sign(Math.round(x * 2)) + 3 * Math.sign(Math.round(y * 2))] = at(d); }
  return { mid, at, figure: places(cells, up) };
};
const TIP = '（先看指北箭頭）';
const sideOf = (turned: boolean): Make => (r) => {
  const up: Dir = turned ? r.of(['東', '南', '西'] as const) : '北', m = around(r, up, false), d = r.of(MAIN), back = turn(d, 4), out = r.n(0, 1) === 1, [x, y] = out ? [m.at(d), m.mid] : [m.mid, m.at(back)];
  return { q: `${x}在${y}的哪一邊？${turned ? TIP : ''}`, a: `${d}邊`, w: [`${back}邊`, `${turn(d, 2)}邊`, `${turn(d, -2)}邊`], figure: m.figure, s: `${turned ? '這張圖的上方不是北方，先照箭頭找出北邊。' : '這張圖上方是北，右邊是東，下面是南，左邊是西。'}站在${y}看，${x}在${d}邊。如果站在${x}看${y}，方向就會相反，是${back}邊。` };
};
const whatIs = (turned: boolean): Make => (r) => {
  const up: Dir = turned ? r.of(['東', '南', '西'] as const) : '北', m = around(r, up, false), d = r.of(MAIN), a = m.at(d);
  return { q: `${m.mid}的${d}邊是什麼地方？${turned ? TIP : ''}`, a, w: [m.at(turn(d, 4)), m.at(turn(d, 2)), m.at(turn(d, -2))], figure: m.figure, s: `${turned ? '先照指北箭頭找出北邊，再推出其他方向。' : '地圖上方是北，右邊是東。'}${m.mid}的${d}邊是${a}，${m.at(turn(d, 4))}在相反的${turn(d, 4)}邊。` };
};
const eight: Make = (r) => {
  const up: Dir = r.of(['北', '東', '南', '西'] as const), m = around(r, up, true), d = r.of(DIRS.filter((_, i) => i % 2 === 1)), x = m.at(d);
  return { q: `${x}在${m.mid}的哪一個方向？${up === '北' ? '' : TIP}`, a: `${d}方`, w: [`${turn(d, 4)}方`, `${turn(d, 2)}方`, `${turn(d, -2)}方`], figure: m.figure, s: `從${m.mid}看，${x}在${d.slice(-1)}邊和${d[0]}邊的中間，所以是${d}方。先找出北邊，再看它夾在哪兩個方向中間。` };
};
const facing: Make = (r) => {
  const m = around(r, '北', false), d = r.of(MAIN), [hand, step] = r.of([['右手邊', 2], ['左手邊', -2], ['背後', 4]] as const), at = turn(d, step), who = r.who();
  return { q: `${who}站在${m.mid}，面向${d}方。${who}的${hand}是什麼地方？`, a: m.at(at), w: [m.at(turn(at, 4)), m.at(d), ...MAIN.map((x) => m.at(x)).filter((x) => x !== m.at(at))], figure: m.figure, s: `面向${d}方時，${hand}是${at}方，那裡是${m.at(at)}。人轉了方向，左右也會跟著變，不能只看紙的左邊和右邊。` };
};

// ── 方格座標 ─────────────────────────────

const SPOTS = ['水井', '磨坊', '旅店', '市集', '學舍', '馬廄', '木橋', '菜園', '果園', '渡口', '鐘樓'];
interface Spot { name: string; c: number; r: number }
const cell = (c: number, r: number): string => `${COLS[c]}${r + 1}`;
const inside = (c: number, r: number, cols = 6, rows = 5): boolean => c >= 0 && c < cols && r >= 0 && r < rows;
/** 先放指定的格子，再隨意補到 n 個地方 */
const spread = (r: Rng, n: number, fixed: readonly (readonly [number, number])[], cols = 6, rows = 5): Spot[] => {
  const seen = new Set<number>(), out: Spot[] = [], names = r.mix(SPOTS), free = r.mix(Array.from({ length: cols * rows }, (_, i) => i));
  for (const [c, w] of fixed) if (inside(c, w, cols, rows) && !seen.has(w * cols + c)) { seen.add(w * cols + c); out.push({ name: names[out.length]!, c, r: w }); }
  for (const i of free) if (out.length < n && !seen.has(i)) { seen.add(i); out.push({ name: names[out.length]!, c: i % cols, r: Math.floor(i / cols) }); }
  return out;
};
const wherePlace: Make = (r) => {
  const list = spread(r, 6, []), p = list[0]!;
  return { q: `先看下面的英文字母，再看左邊的數字。${p.name}在哪一格？`, a: cell(p.c, p.r), w: [...(p.r !== p.c && p.c < 5 ? [cell(p.r, p.c)] : []), cell(p.c, 4 - p.r), ...r.mix([[p.c + 1, p.r], [p.c - 1, p.r], [p.c, p.r + 1], [p.c, p.r - 1]] as const).filter(([c, w]) => inside(c, w)).map(([c, w]) => cell(c, w))], figure: squares(list), s: `從${p.name}往下對到 ${COLS[p.c]}，往左對到 ${p.r + 1}，所以是 ${cell(p.c, p.r)}。數字是從下面往上數，字母和數字也不能調換。` };
};
const whatPlace: Make = (r) => {
  const c = r.n(0, 5), w = r.n(0, 4), list = spread(r, 6, [[c, w], ...(w !== c && c < 5 ? [[w, c] as const] : []), [c, 4 - w], [c + 1, w], [c - 1, w]]), [p, ...rest] = list as [Spot, ...Spot[]];
  return { q: `先看下面的英文字母，再看左邊的數字。${cell(c, w)} 這一格是什麼地方？`, a: p.name, w: rest.map((x) => x.name), figure: squares(list), s: `先找到 ${COLS[c]} 這一行，再往上數到 ${w + 1}，是${p.name}。${rest[0]!.name}在 ${cell(rest[0]!.c, rest[0]!.r)}，位置不一樣。` };
};
const moves = (r: Rng): { dc: number; dr: number; say: (dc: number, dr: number) => string } => ({ dc: r.of([-3, -2, -1, 1, 2, 3]), dr: r.of([-3, -2, -1, 1, 2, 3]), say: (dc, dr) => `往${dc > 0 ? '東' : '西'} ${Math.abs(dc)} 格、往${dr > 0 ? '北' : '南'} ${Math.abs(dr)} 格` });
const walkTo: Make = (r) => {
  const p = [r.n(0, 5), r.n(0, 4)] as const, { dc, dr, say } = moves(r), [c, w] = [p[0] + dc, p[1] + dr];
  if (!inside(c, w)) return null;
  const list = spread(r, 5, [p]).filter((x) => x.c !== c || x.r !== w), near = [[p[0] - dc, p[1] + dr], [p[0] + dc, p[1] - dr], [p[0] - dc, p[1] - dr], [p[0] + dr, p[1] + dc], [c - Math.sign(dc), w], [c, w - Math.sign(dr)]] as const;
  return { q: `${r.who()}從${list[0]!.name}出發，${say(dc, dr)}，會走到哪一格？`, a: cell(c, w), w: near.filter(([x, y]) => inside(x, y)).map(([x, y]) => cell(x, y)), figure: squares(list), s: `${list[0]!.name}在 ${cell(p[0], p[1])}。東邊在右，北邊在上，${say(dc, dr)}，就到 ${cell(c, w)}。出發的那一格不算在裡面。` };
};
const howToGo: Make = (r) => {
  const p = [r.n(0, 5), r.n(0, 4)] as const, { dc, dr, say } = moves(r), [c, w] = [p[0] + dc, p[1] + dr];
  if (!inside(c, w)) return null;
  const list = spread(r, 5, [p, [c, w]]), [x, y] = list as [Spot, Spot];
  return { q: `從${x.name}走到${y.name}，要怎麼走？`, a: say(dc, dr), w: r.mix([say(-dc, dr), say(dc, -dr), say(-dc, -dr)]), figure: squares(list), s: `${x.name}在 ${cell(x.c, x.r)}，${y.name}在 ${cell(y.c, y.r)}。從${x.name}看，${y.name}在${dc > 0 ? '東' : '西'}邊 ${Math.abs(dc)} 格、${dr > 0 ? '北' : '南'}邊 ${Math.abs(dr)} 格。要從出發的地方開始看。` };
};
const nearest: Make = (r) => {
  const list = spread(r, 5, []), p = list[0]!, rest = list.slice(1), far = rest.map((x) => Math.abs(x.c - p.c) + Math.abs(x.r - p.r)), at = only(far, false), look = only(rest.map((x) => Math.max(Math.abs(x.c - p.c), Math.abs(x.r - p.r))), false);
  if (at === null || look === at) return null;
  return { q: `一次走一格，只能往東、西、南、北走，不能斜著走。離${p.name}最近的是哪裡？`, a: rest[at]!.name, w: others(r, rest.map((x) => x.name), rest[at]!.name), figure: squares(list), s: `從${p.name}數格子：${rest.map((x, i) => `${x.name} ${far[i]} 格`).join('、')}，最近的是${rest[at]!.name}。不能斜走，所以橫的和直的格數要加起來。` };
};
const backward: Make = (r) => {
  const { dc, dr } = moves(r), [x, y] = r.mix(SPOTS) as [string, string], say = (a: number, b: number) => `${b > 0 ? '北' : '南'}邊 ${Math.abs(b)} 格、${a > 0 ? '東' : '西'}邊 ${Math.abs(a)} 格`;
  if (Math.abs(dc) === Math.abs(dr)) return null;
  return { q: `${x}在${y}的${say(dc, dr)}。那麼，${y}在${x}的什麼位置？`, a: say(-dc, -dr), w: [say(dc, dr), say(-dc, dr), say(dc, -dr)], s: `反過來看，方向都會相反，格數不變。北變南、東變西，所以${y}在${x}的${say(-dc, -dr)}。兩個方向都要反過來。` };
};

// ── 走路線 ───────────────────────────────

const STEP: Record<string, readonly [number, number]> = { 北: [0, 1], 東: [1, 0], 南: [0, -1], 西: [-1, 0] };
const go = (at: readonly [number, number], d: Dir, n: number): [number, number] => [at[0] + STEP[d]![0] * n, at[1] + STEP[d]![1] * n];
/** 把走錯會到的路口也放上地名，選項才都在圖上 */
const trip = (r: Rng, start: readonly [number, number], end: readonly [number, number], slips: readonly (readonly [number, number])[]): { a: Spot; from: Spot; w: string[]; figure: string } | null => {
  if (!inside(...start, 5, 4) || !inside(...end, 5, 4)) return null;
  const same = (p: readonly [number, number], q: readonly [number, number]) => p[0] === q[0] && p[1] === q[1], bad = slips.filter((p) => inside(...p, 5, 4) && !same(p, end) && !same(p, start)), list = spread(r, 6, [start, end, ...bad.slice(0, 4)], 5, 4);
  if (bad.length < 2 || same(start, end)) return null;
  return { from: list[0]!, a: list[1]!, w: list.slice(2).map((x) => x.name), figure: streets(list) };
};
const follow: Make = (r) => {
  const start = [r.n(0, 4), r.n(0, 3)] as const, [d, e] = r.n(0, 1) ? [r.of(['北', '南'] as const), r.of(['東', '西'] as const)] : [r.of(['東', '西'] as const), r.of(['北', '南'] as const)], n = r.n(1, 3), m = r.n(1, 3), run = (a: Dir, b: Dir) => go(go(start, a, n), b, m), t = trip(r, start, run(d, e), [run(d, turn(e, 4)), run(turn(d, 4), e), run(turn(d, 4), turn(e, 4)), go(go(start, d, m), e, n)]);
  return t && { q: `從${t.from.name}往${d}走 ${n} 個路口，再往${e}走 ${m} 個路口，會到哪裡？`, a: t.a.name, w: t.w, figure: t.figure, s: `圖的上方是北，右邊是東。從${t.from.name}往${d}數 ${n} 個路口，再往${e}數 ${m} 個路口，就到${t.a.name}。出發的路口不算第 1 個。` };
};
const turns = (twice: boolean): Make => (r) => {
  const start = [r.n(0, 4), r.n(0, 3)] as const, d = r.of(MAIN), way = [r.of([2, -2]), r.of([2, -2])], n = [r.n(1, 3), r.n(1, 3), r.n(1, 2)], say = (x: number) => (x > 0 ? '右轉' : '左轉');
  const run = (a: number, b: number) => { const e = turn(d, a), f = turn(e, b), mid = go(go(start, d, n[0]!), e, n[1]!); return twice ? go(mid, f, n[2]!) : mid; }, [a, b] = way as [number, number];
  const t = trip(r, start, run(a, b), twice ? [run(-a, b), run(a, -b), run(-a, -b), go(go(start, d, n[0]!), turn(d, a), n[1]!)] : [run(-a, b), go(go(start, turn(d, 4), n[0]!), turn(d, a), n[1]!), go(start, d, n[0]!), go(go(start, d, n[1]!), turn(d, a), n[0]!)]);
  return t && { q: `從${t.from.name}往${d}走 ${n[0]} 個路口，${say(a)}走 ${n[1]} 個路口${twice ? `，再${say(b)}走 ${n[2]} 個路口` : ''}，會到哪裡？`, a: t.a.name, w: t.w, figure: t.figure, s: `面向${d}方時，${say(a)}會變成往${turn(d, a)}走${twice ? `；再${say(b)}，就往${turn(turn(d, a), b)}走` : ''}，最後到${t.a.name}。左右要照走路的人面向的方向來看，不是看圖的左右。` };
};
const wayBack: Make = (r) => {
  const [d, e] = r.n(0, 1) ? [r.of(['北', '南'] as const), r.of(['東', '西'] as const)] : [r.of(['東', '西'] as const), r.of(['北', '南'] as const)], [n, m] = r.mix([1, 2, 3, 4, 5]) as [number, number], [x, y] = r.mix(SPOTS) as [string, string], say = (a: Dir, i: number, b: Dir, j: number) => `先往${a} ${i} 個路口，再往${b} ${j} 個`, [f, g] = [turn(d, 4), turn(e, 4)];
  return { q: `${r.who()}從${x}往${d}走 ${n} 個路口，再往${e}走 ${m} 個路口，到了${y}。照原路走回${x}，要怎麼走？`, a: say(g, m, f, n), w: [say(f, n, g, m), say(e, m, d, n), say(d, n, e, m)], s: `走回去要從最後一段開始，而且方向相反：先往${g}走 ${m} 個路口，再往${f}走 ${n} 個路口。只把方向反過來、順序沒有反，走的就不是原來的路。` };
};

// ── 渡船時刻 ─────────────────────────────

const short = (t: number): string => `${Math.floor(t / 60)}:${`${t % 60}`.padStart(2, '0')}`;
const clock = (t: number): string => `上午 ${Math.floor(t / 60)} 時${t % 60 ? ` ${t % 60} 分` : ''}`;
const ferry = (r: Rng): { out: number[]; trip: number; figure: string } => {
  const out = [r.n(84, 92) * 5];
  while (out.length < 5) out.push(out[out.length - 1]! + r.n(5, 10) * 5);
  const trip = r.n(5, 14) * 5;
  return { out, trip, figure: table([['', '開船', '到對岸'], ...out.map((t, i) => [`第 ${i + 1} 班`, short(t), short(t + trip)])], '上午的渡船') };
};
const BOATS = ['第 1 班', '第 2 班', '第 3 班', '第 4 班', '第 5 班'];
const catchBoat: Make = (r) => {
  const f = ferry(r), i = r.n(1, 4), now = f.out[i]! - r.n(1, Math.floor((f.out[i]! - f.out[i - 1]!) / 5) - 1) * 5 + r.of([0, 0, 2, -2]);
  if (now <= f.out[i - 1]! + 1 || now >= f.out[i]!) return null;
  return { q: `${r.who()}${clock(now)}到渡口，最早可以搭哪一班船？`, a: BOATS[i]!, w: others(r, BOATS, BOATS[i]!, [BOATS[i - 1]!, ...(i < 4 ? [BOATS[i + 1]!] : [])]), figure: f.figure, s: `${BOATS[i - 1]} ${short(f.out[i - 1]!)} 已經開走了，下一班是 ${short(f.out[i]!)} 開的${BOATS[i]}。要看「開船」的時刻，不是「到對岸」的時刻。` };
};
const latestBoat: Make = (r) => {
  const f = ferry(r), i = r.n(0, 3), due = f.out[i]! + f.trip + r.n(0, Math.floor((f.out[i + 1]! - f.out[i]!) / 5) - 1) * 5;
  return { q: `${r.who()}要在${clock(due)}以前到對岸（剛好到也可以）。最晚要搭哪一班船？`, a: BOATS[i]!, w: others(r, BOATS, BOATS[i]!, [BOATS[i + 1]!, ...(i ? [BOATS[i - 1]!] : [])]), figure: f.figure, s: `要看「到對岸」的時刻。${BOATS[i]} ${short(f.out[i]! + f.trip)} 到，來得及；${BOATS[i + 1]} ${short(f.out[i + 1]! + f.trip)} 才到，太晚了。開船的時刻趕得上，不代表到得了。` };
};
const waiting: Make = (r) => {
  const f = ferry(r), i = r.n(1, 4), now = f.out[i]! - r.n(1, 9) * 5, wait = f.out[i]! - now;
  if (now <= f.out[i - 1]! || Math.floor(now / 60) === Math.floor(f.out[i]! / 60)) return null;
  return { q: `${r.who()}${clock(now)}到渡口，搭最早的一班船。要等幾分鐘才開船？`, a: wait, w: [wait + 40, wait + 60, wait + f.trip, f.out[i]! % 60 + (now % 60), wait + 5, wait - 5], u: '分鐘', figure: f.figure, s: `最早的是 ${short(f.out[i]!)} 的${BOATS[i]}。從 ${short(now)} 到整點有 ${60 - (now % 60)} 分鐘，再過 ${f.out[i]! % 60} 分鐘，一共 ${wait} 分鐘。1 小時是 60 分鐘，不是 100 分鐘。` };
};
const leaveHome: Make = (r) => {
  const f = ferry(r), home = f.out[0]! - r.n(2, 8) * 5, walk = r.n(4, 14) * 5, at = home + walk, i = f.out.findIndex((t) => t >= at), bare = f.out.findIndex((t) => t >= home);
  if (i < 1 || i === bare || f.out[i] === at) return null;
  return { q: `${r.who()}${clock(home)}出門，走 ${walk} 分鐘到渡口，搭最早的一班船。什麼時候會到對岸？`, a: clock(f.out[i]! + f.trip), w: [clock(f.out[bare]! + f.trip), clock(at + f.trip), clock(f.out[i]!), clock(f.out[i - 1]! + f.trip), ...(i < 4 ? [clock(f.out[i + 1]! + f.trip)] : [])], figure: f.figure, s: `到渡口是 ${short(at)}，最早能搭 ${short(f.out[i]!)} 的${BOATS[i]}，${short(f.out[i]! + f.trip)} 到對岸。要先算走路的時間，也要等船開。` };
};

// ── 買東西的選擇 ─────────────────────────

const GOODS = ['一包鹽', '一條繩子', '一頂草帽', '一把木梳', '一塊肥皂', '一雙手套', '一個陶碗', '一條圍巾', '一盒蠟燭', '一罐蜂蜜', '一把剪刀', '一籃蘋果'];
const stall = (r: Rng): { goods: string[]; price: number[]; figure: string } => {
  const goods = r.mix(GOODS).slice(0, 5), price = r.mix(Array.from({ length: 24 }, (_, i) => 15 + i * 5)).slice(0, 5);
  return { goods, price, figure: table([['東西', '價錢'], ...goods.map((g, i) => [g, `${price[i]} 元`])]) };
};
const nextBuy: Make = (r) => {
  const { goods, price, figure } = stall(r), money = r.n(8, 24) * 10, left = money - price[0]!, rest = [1, 2, 3, 4], ok = rest.filter((i) => price[i]! <= left);
  if (ok.length !== 1 || left === price[ok[0]!]) return null;
  const at = ok[0]!, tease = rest.filter((i) => i !== at && price[i]! <= money);
  return !tease.length ? null : { q: `${r.who()}帶了 ${money} 元，先買了${goods[0]}。剩下的錢還買得起哪一樣？`, a: goods[at]!, w: others(r, rest.map((i) => goods[i]!), goods[at]!, tease.map((i) => goods[i]!)), figure, s: `買了${goods[0]}以後，剩下 ${money} − ${price[0]} = ${left}（元），只買得起 ${price[at]} 元的${goods[at]}。${goods[tease[0]!]}要 ${price[tease[0]!]} 元，要用剩下的錢來比，不是用原來的錢。` };
};
const mustHave: Make = (r) => {
  const { goods, price, figure } = stall(r), money = r.n(12, 30) * 10, need = price[0]! + price[1]!, left = money - need, rest = [2, 3, 4], ok = rest.filter((i) => price[i]! <= left);
  if (left <= 0 || ok.length !== 1 || price[ok[0]!] === left) return null;
  const at = ok[0]!, tease = rest.find((i) => i !== at)!;
  return { q: `${r.who()}有 ${money} 元，一定要先買${goods[0]}和${goods[1]}。剩下的錢還能買什麼？`, a: `只能買${goods[at]}`, w: [...rest.filter((i) => i !== at).map((i) => `只能買${goods[i]}`), '什麼都不能買'], figure, s: `需要的東西先買：${price[0]} + ${price[1]} = ${need}（元），剩下 ${money} − ${need} = ${left}（元），只夠買 ${price[at]} 元的${goods[at]}。${goods[tease]}要 ${price[tease]} 元，錢不夠。` };
};
const pickOne: Make = (r) => {
  const thing = r.of(['斗篷', '背袋', '帳篷', '皮靴']), cap = r.n(8, 20) * 10, heavy = r.n(6, 14) * 100, make = (bad: number) => ({ cost: cap + (bad === 0 ? r.n(1, 6) : -r.n(0, 5)) * 10, dry: bad !== 1, w: heavy + (bad === 2 ? r.n(1, 5) : -r.n(1, 4)) * 100 }), kinds = r.mix([-1, 0, 1, 2]), list = kinds.map(make), at = kinds.indexOf(-1), names = ['甲', '乙', '丙', '丁'], why = (i: number) => [`${names[i]}太貴`, `${names[i]}不能防水`, `${names[i]}太重`][kinds[i]!]!;
  if (list.some((x) => x.cost <= 0 || x.w <= 0)) return null;
  return { q: `${r.who()}要買${thing}：不超過 ${cap} 元、要能防水、比 ${heavy} 公克輕。應該選哪一個？`, a: names[at]!, w: r.mix(names.filter((_, i) => i !== at)), figure: table([['', '價錢（元）', '防水', '重量（公克）'], ...list.map((x, i) => [names[i]!, x.cost, x.dry ? '可以' : '不行', x.w])]), s: `三個條件都合的只有${names[at]}。${[0, 1, 2, 3].filter((i) => i !== at).map(why).join('，')}。要一個一個條件檢查，不能只看便宜或輕。` };
};
const saving: Make = (r) => {
  const get = r.n(4, 12) * 10, use = r.n(1, 5) * 10, keep = get - use, have = r.n(2, 9) * 10, price = have + r.n(1, 24) * 10, need = price - have, a = Math.ceil(need / keep);
  if (keep <= 0 || keep % 10 || need % keep === 0 || a < 2 || a > 9) return null;
  return { q: `${r.who()}每星期有 ${get} 元，花掉 ${use} 元，其他存起來。現在存了 ${have} 元，想買 ${price} 元的${r.of(['斗篷', '木劍', '笛子', '皮箱'])}，至少還要存幾星期？`, a, w: [Math.ceil(price / keep), a - 1, Math.ceil(need / get), a + 1, a + 2], u: '個星期', s: `一星期存 ${get} − ${use} = ${keep}（元），還差 ${price} − ${have} = ${need}（元）。存 ${a - 1} 個星期只有 ${keep * (a - 1)} 元，不夠，所以要 ${a} 個星期。` };
};

// ── 投票 ─────────────────────────────────

const PLANS = ['唱歌', '射箭', '烤麵包', '划船', '爬山', '演戲', '摘蘋果', '放風箏', '說故事'];
const votes = (r: Rng, count: number, lo: number, hi: number): { names: string[]; n: number[]; figure: string } => { const names = r.mix(PLANS).slice(0, count), n = names.map(() => r.n(lo, hi)); return { names, n, figure: tally(names.map((name, i) => ({ name, n: n[i]! }))) }; };
const readTally: Make = (r) => {
  const v = votes(r, 4, 6, 24), i = r.n(0, 3), n = v.n[i]!, five = Math.floor(n / 5);
  return n % 5 === 0 ? null : { q: `班上用「正」字記票，一筆是一票。${v.names[i]}得到幾票？`, a: n, w: [five * 4 + (n % 5), five * 5, (five + 1) * 5, n + 1, n - 1], u: '票', figure: v.figure, s: `一個「正」有 5 筆，是 5 票。${v.names[i]}有 ${five} 個正，再多 ${n % 5} 筆，5 × ${five} + ${n % 5} = ${n}（票）。最後沒寫完的字也要算。` };
};
const gapVotes: Make = (r) => {
  const v = votes(r, 4, 4, 24), top = only(v.n, true), low = only(v.n, false);
  if (top === null || low === null) return null;
  const d = v.n[top]! - v.n[low]!;
  return { q: `最多票的活動，比最少票的活動多幾票？`, a: d, w: [...v.n.filter((x, i) => i !== top).map((x) => v.n[top]! - x), v.n[top]!, d + 1, d - 1, d + 5], u: '票', figure: v.figure, s: `最多的是${v.names[top]} ${v.n[top]} 票，最少的是${v.names[low]} ${v.n[low]} 票，${v.n[top]} − ${v.n[low]} = ${d}（票）。一個「正」是 5 票。` };
};
const again: Make = (r) => {
  const v = votes(r, 4, 3, 13), rank = [0, 1, 2, 3].sort((a, b) => v.n[b]! - v.n[a]!), n = rank.map((i) => v.n[i]!), pair = (i: number, j: number) => [rank[i]!, rank[j]!].sort((a, b) => a - b).map((x) => v.names[x]).join('和');
  if (n[1] === n[2] || n[0]! * 2 > sum(n)) return null;
  return { q: '沒有一個活動超過一半的票，所以票最多的兩個要再投一次。是哪兩個？', a: pair(0, 1), w: [pair(0, 2), pair(1, 2), pair(0, 3), pair(2, 3)], figure: v.figure, s: `票數從多到少是${rank.map((i) => `${v.names[i]} ${v.n[i]} 票`).join('、')}，最多的兩個是${pair(0, 1)}。每個都要數清楚再比。` };
};
const absent: Make = (r) => {
  const v = votes(r, 3, 3, 12), a = r.n(1, 6), all = sum(v.n) + a;
  return { q: `全班 ${all} 人，每人最多投一票。有幾個人沒有投票？`, a, w: [all - v.n[0]! - v.n[1]!, sum(v.n), a + 5, a + 1, a - 1, a + 3], u: '人', figure: v.figure, s: `一共投了 ${v.n.join(' + ')} = ${sum(v.n)}（票），${all} − ${sum(v.n)} = ${a}（人）沒有投票。三個活動的票都要加起來。` };
};
const halfRule: Make = (r) => {
  const all = r.n(10, 17) * 2, half = all / 2, kinds = r.mix([0, 1, 2, 3]), rows = kinds.map((k) => { const yes = k === 0 ? half + r.n(1, 5) : k === 1 ? half : half - r.n(1, 5), no = k === 0 ? r.n(1, all - yes) : k === 3 ? r.n(yes + 1, all - yes) : r.n(1, Math.max(1, Math.min(yes - 1, all - yes))); return [yes, no] as const; }), at = kinds.indexOf(0), plans = r.mix(PLANS).slice(0, 4), tie = kinds.indexOf(1), fake = kinds.indexOf(2);
  if (rows.some(([y, n]) => y + n > all || y < 1)) return null;
  return { q: `全班 ${all} 人，贊成的人要超過全班的一半才算通過。哪一個活動通過了？`, a: plans[at]!, w: [plans[fake]!, plans[tie]!, plans[kinds.indexOf(3)]!], figure: table([['', '贊成', '反對'], ...rows.map(([y, n], i) => [plans[i]!, `${y} 人`, `${n} 人`])]), s: `一半是 ${half} 人，贊成要有 ${half + 1} 人以上，只有${plans[at]}（${rows[at]![0]} 人）通過。${plans[fake]}雖然贊成比反對多，但沒有超過一半；${plans[tie]}剛好一半，也不算超過。` };
};

// ── 村子的大事 ───────────────────────────

const DEEDS = ['蓋石橋', '挖水井', '建鐘樓', '開市集', '修磨坊', '種果園', '造渡船', '開學舍', '鋪大路'];
const history = (r: Rng, n: number, lo: number, hi: number, gap: number): { name: string; year: number }[] | null => {
  const years = Array.from({ length: n }, () => r.n(lo, hi)).sort((a, b) => a - b), names = r.mix(DEEDS);
  return years.some((y, i) => i > 0 && y - years[i - 1]! < gap) ? null : years.map((year, i) => ({ name: names[i]!, year }));
};
const yearTable = (r: Rng, list: { name: string; year: number }[], title: string): string => table([['大事', '年份'], ...r.mix(list).map((e) => [e.name, `${e.year} 年`])], title);
const between: Make = (r) => {
  const list = history(r, 5, 1620, 1960, 30), first = list?.[0]?.year ?? 0, span = (list?.[4]?.year ?? 0) - first;
  if (!list || list.some((e, i) => i > 1 && (e.year - list[i - 2]!.year) / span < 0.24)) return null;
  const i = r.n(1, 3);
  return { q: `年代線由左到右，越右邊越晚。哪一件事在${list[i - 1]!.name}以後、${list[i + 1]!.name}以前發生？`, a: list[i]!.name, w: [...list.filter((_, k) => Math.abs(k - i) > 1).map((e) => e.name), list[i + 1]!.name, list[i - 1]!.name], figure: timeline(list.map((e) => ({ name: e.name, year: e.year, at: (e.year - first) / span }))), s: `${list[i - 1]!.name}是 ${list[i - 1]!.year} 年，${list[i + 1]!.name}是 ${list[i + 1]!.year} 年，中間的是 ${list[i]!.year} 年的${list[i]!.name}。年份的數字越大，發生得越晚。` };
};
const earliest: Make = (r) => {
  const list = history(r, 5, 1605, 1995, 3), k = r.n(0, 3);
  if (!list) return null;
  const at = [0, 4, 1, 3][k]!, ask = ['最早', '最晚', '第二早', '第二晚'][k]!, a = list[at]!;
  return { q: `表裡的大事沒有照順序排。哪一件事${ask}發生？`, a: a.name, w: others(r, list.map((e) => e.name), a.name, [list[4 - at]!.name, list[at === 0 ? 1 : at === 4 ? 3 : at === 1 ? 0 : 4]!.name]), figure: yearTable(r, list, `${r.of(VILLAGES)}的大事`), s: `年份越小，發生得越早。由早到晚是${list.map((e) => `${e.name} ${e.year}`).join('、')}，${ask}的是${a.name}。` };
};
const yearsApart: Make = (r) => {
  const list = history(r, 4, 1605, 1995, 6), [i, j] = r.mix([0, 1, 2, 3]).slice(0, 2).sort((a, b) => a - b) as [number, number];
  if (!list) return null;
  const a = list[j]!.year - list[i]!.year, slips = subSlips(list[j]!.year, list[i]!.year);
  return { q: `${list[i]!.name}以後，過了幾年才${list[j]!.name}？`, a, w: [...slips.reverse(), ...r.mix(list).map((e) => Math.abs(e.year - list[i]!.year)), a + 10, a - 10, a + 1], u: '年', figure: yearTable(r, list, `${r.of(VILLAGES)}的大事`), s: `${list[j]!.name}是 ${list[j]!.year} 年，${list[i]!.name}是 ${list[i]!.year} 年，${list[j]!.year} − ${list[i]!.year} = ${a}（年）。用晚的年份減早的年份，就是相隔幾年。` };
};
const chainOrder: Make = (r) => {
  const [a, b, c] = r.mix(DEEDS) as [string, string, string], x = r.n(-40, 40), y = r.n(-40, 40), year = [0, x, x + y], names = [a, b, c], rank = [0, 1, 2].sort((p, q) => year[p]! - year[q]!), say = (l: number[]) => l.map((i) => names[i]).join('、'), [p, q, s] = rank as [number, number, number];
  if (Math.abs(x) < 3 || Math.abs(y) < 3 || Math.abs(x + y) < 3 || Math.sign(x) === Math.sign(y)) return null;
  const word = (n: number) => `${n > 0 ? '晚' : '早'} ${Math.abs(n)} 年`;
  return { q: `「${b}」比「${a}」${word(x)}，「${c}」比「${b}」${word(y)}。三件事由早到晚怎麼排？`, a: say(rank), w: r.mix([[s, q, p], [q, p, s], [p, s, q], [0, 1, 2]].map(say)), s: `先排${a}和${b}：${b}比較${x > 0 ? '晚' : '早'}。再放${c}：和${a}比，${Math.abs(x)} 和 ${Math.abs(y)} 相差 ${Math.abs(x + y)} 年，${c}比${a}${x + y > 0 ? '晚' : '早'}。由早到晚是${say(rank)}。` };
};
const whichYear: Make = (r) => {
  const [a, b, c] = r.mix(DEEDS) as [string, string, string], base = r.n(1650, 1950), x = r.of([-1, 1]) * r.n(6, 60), y = r.of([-1, 1]) * r.n(6, 60), word = (n: number) => `${n > 0 ? '晚' : '早'} ${Math.abs(n)} 年`, ans = base + x + y;
  if (x + y === 0) return null;
  return { q: `${r.of(VILLAGES)}在 ${base} 年${a}。${b}比${a}${word(x)}，${c}又比${b}${word(y)}。${c}是哪一年？`, a: `${ans} 年`, w: [base + x - y, base - x + y, base + y, base - x - y, base + x].map((n) => `${n} 年`), s: `${b}是 ${base} ${x > 0 ? '+' : '−'} ${Math.abs(x)} = ${base + x}（年），${c}是 ${base + x} ${y > 0 ? '+' : '−'} ${Math.abs(y)} = ${ans}（年）。晚就往後加，早就往前減。` };
};

export const GRADE3: readonly Skill[] = [
  { id: 'compass', unitId: 'social-II-community', codes: ['Ab-II-1'], name: '地圖上的方位', make: levels([sideOf(false), whatIs(false)], [sideOf(true), whatIs(true)], [eight, facing]) },
  { id: 'grid', unitId: 'social-II-community', codes: ['Ab-II-1'], name: '方格地圖', make: levels([wherePlace, whatPlace], [walkTo, howToGo], [nearest, backward]) },
  { id: 'route', unitId: 'social-II-community', codes: ['Ab-II-1'], name: '照著路線走', make: levels([follow], [turns(false)], [turns(true), wayBack]) },
  { id: 'ferry', unitId: 'social-II-community', codes: ['Da-II-1'], name: '渡船時刻表', make: levels([catchBoat], [latestBoat, waiting], [leaveHome]) },
  { id: 'budget', unitId: 'social-II-economy', codes: ['Da-II-1', 'Db-II-1', 'Ad-II-2'], name: '買東西的選擇', make: levels([nextBuy], [pickOne], [mustHave, saving]) },
  { id: 'vote', unitId: 'social-II-school', codes: ['Dc-II-1'], name: '投票與計票', make: levels([readTally, gapVotes], [again, absent], [halfRule]) },
  { id: 'timeline', unitId: 'social-II-community', codes: ['Cc-II-1'], name: '村子的大事', make: levels([between, earliest], [yearsApart], [chainOrder, whichYear]) },
];
