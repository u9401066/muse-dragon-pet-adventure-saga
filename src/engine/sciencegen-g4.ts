/** 四年級自然的出題句型：電路、導體、鏡子、水位、分離、月亮、土壤、昆蟲、棲地。答案都能由圖或表推出來 */
import { table } from './gen-figures.ts';
import { BOARD, circuit, mirrors, moonFace, tanks, tubes, type Mirror, type Part } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, type Claim } from './gen-kit.ts';
import { versus, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 電路 ─────────────────────────────────

const bulb = (name: string): Part => ({ kind: 'bulb', name });
/** 沒有斷開的那幾路，上面的燈才亮；main 是每一路都要經過的 */
const lit = (main: readonly Part[], branches: readonly (readonly Part[])[]): string[] => {
  const open = (p: readonly Part[]) => p.every((x) => x.kind !== 'off'), ways = open(main) ? branches.filter(open) : [];
  return ways.length ? [...main, ...ways.flat()].filter((p) => p.kind === 'bulb').map((p) => p.name).sort((a, b) => FOUR.indexOf(a as '甲') - FOUR.indexOf(b as '甲')) : [];
};
const shine = (on: readonly string[], all: number): string => (on.length === all ? `${all === 2 ? '兩' : '三'}盞燈都亮` : on.length ? `只有${on.join('和')}燈亮` : `${all === 2 ? '兩' : '三'}盞都不亮`);
const subsets = (all: number): string[] => Array.from({ length: 2 ** all }, (_, k) => shine(FOUR.slice(0, all).filter((_n, i) => (k >> i) & 1), all));
const LOOP = '電要能從電池的一端，沿著電線繞回另一端，路上的燈才會亮';
const KEYS = ['①', '②', '③'];
/** 兩路或三路並排，各有一盞燈；開關可能在共用的那一段，也可能在其中一路 */
const sideBySide: Make = (r) => {
  const n = r.n(2, 3), names = r.mix(FOUR.slice(0, n)), where = r.mix([0, 1, 2, 3].slice(0, n + 1)).slice(0, r.n(1, 3)).sort(), state = where.map(() => r.of(['on', 'off'] as const));
  if (!state.includes('off')) return null;
  const at = (k: number): Part[] => { const i = where.indexOf(k); return i < 0 ? [] : [{ kind: state[i]!, name: KEYS[i]! }]; }, main = at(0), branches = names.map((x, i) => [...at(i + 1), bulb(x)]), on = lit(main, branches), a = shine(on, n);
  if (!on.length && r.n(0, 2)) return null;
  return { q: '看電路圖，斜斜翹起來的開關是斷開的。現在哪些燈會亮？', a, w: others(r, subsets(n), a), figure: circuit(main, branches), s: `${LOOP}。${main.some((p) => p.kind === 'off') ? '斷開的開關在每一路都要經過的地方，所有的電都過不去' : on.length ? '斷開的開關只擋住自己那一路，沒有斷開的路照樣通電' : '每一路都有斷開的開關，電都過不去'}，所以${a}。` };
};
interface Wires { main: Part[]; branches: Part[][]; keys: number }
/** 三盞燈：有的串在同一路，有的在共用的那一段 */
const three = (r: Rng, shut: boolean): Wires => {
  const [a, b, c] = r.mix(['甲', '乙', '丙']).map(bulb) as [Part, Part, Part], kind = r.n(0, 2), keys = r.n(2, 3);
  const main = kind === 0 ? [a] : [], branches = kind === 0 ? [[b], [c]] : kind === 1 ? [[a, b], [c]] : [[a], [b], [c]], spots: Part[][] = [main, ...branches].filter((p) => p !== main || kind !== 0);
  r.mix(spots).slice(0, keys).forEach((p, i) => p.unshift({ kind: shut ? 'on' : 'off', name: KEYS[i]! }));
  return { main, branches, keys };
};
const press: Make = (r) => {
  const { main, branches, keys } = three(r, false), n = [main, ...branches].flat().filter((p) => p.kind === 'off').length, close = r.mix(KEYS.slice(0, n)).slice(0, r.n(1, Math.max(1, n - 1))).sort();
  const after = (list: Part[]): Part[] => list.map((p) => (close.includes(p.name) ? { ...p, kind: 'on' } : p)), on = lit(after(main), branches.map(after)), a = shine(on, 3);
  if (keys < 2 || n < 2) return null;
  return { q: `圖上的開關都斷開了。只把開關${close.join('和')}按下去接通，哪些燈會亮？`, a, w: others(r, subsets(3), a), figure: circuit(main, branches), s: `${LOOP}。按下${close.join('和')}以後，${on.length ? `電能繞一圈的路上有${on.join('、')}燈` : '每一路都還有斷開的地方'}，所以${a}。沒有按的開關仍然是斷路。` };
};
const burnt: Make = (r) => {
  const [a1, b, c] = r.mix(['甲', '乙', '丙']) as [string, string, string], kind = r.n(0, 2), main = kind === 0 ? [bulb(a1)] : [], branches = kind === 0 ? [[bulb(b)], [bulb(c)]] : kind === 1 ? [[bulb(a1), bulb(b)], [bulb(c)]] : r.mix([[bulb(a1)], [bulb(b), bulb(c)]]), bad = r.of(['甲', '乙', '丙']), cut = (l: Part[]): Part[] => l.map((p) => (p.name === bad ? { ...p, kind: 'off' } : p));
  const on = lit(cut(main), branches.map(cut)), a = shine(on, 3), mates = [main, ...branches].find((l) => l.some((p) => p.name === bad))!;
  return { q: `圖裡的三盞燈本來都亮。${bad}燈的燈絲燒斷了，電不能通過它。現在哪些燈還會亮？`, a, w: [shine(['甲', '乙', '丙'].filter((n) => n !== bad), 3), shine([], 3), ...others(r, subsets(3).slice(0, 7), a)].filter((x) => x !== a && x !== '三盞燈都亮'), figure: circuit(main, branches), s: `燈絲斷了，那個地方就變成斷路。${main.length && mates === main ? `${bad}燈在每一路都要經過的地方，其他燈也跟著不亮` : mates.length > 1 ? `和${bad}燈串在同一路的燈也沒有電，另一路不受影響` : `${bad}燈自己一路，別的路照樣通電`}，所以${a}。` };
};

// ── 導體 ─────────────────────────────────

const CARRY = ['鐵釘', '銅鑰匙', '鋁箔', '銀幣', '鐵湯匙', '銅線', '月光鐵', '鐘石'], BLOCK = ['木筷', '橡皮', '玻璃珠', '布條', '蠟燭', '麻繩', '霧石', '灰水晶'];
const glow = (on: boolean): string => (on ? '亮' : '不亮');
const tested = (r: Rng, yes: number, no: number) => { const list = r.mix([...r.mix(CARRY).slice(0, yes).map((n) => ({ n, on: true })), ...r.mix(BLOCK).slice(0, no).map((n) => ({ n, on: false }))]); return { list, figure: table([['夾上去的東西', '燈泡'], ...list.map(({ n, on }) => [n, glow(on)])]) }; };
const mend: Make = (r) => {
  const want = r.n(0, 1) === 1, { list, figure } = tested(r, want ? 1 : 3, want ? 3 : 1), a = list.find((x) => x.on === want)!.n;
  return { q: `${r.who()}把東西一樣一樣夾在電路的缺口，燈泡的樣子如表。${want ? '電線斷了一小段，用哪一樣補上去，燈會亮' : '想在兩條電線中間隔一樣東西，不讓電通過，應該用哪一樣'}？`, a, w: r.mix(list.filter((x) => x.on !== want).map((x) => x.n)), figure, s: `夾上去以後燈泡會亮，表示電能通過。${want ? `只有${a}能讓燈泡亮，才可以接在斷掉的地方` : `只有${a}讓燈泡不亮，電過不去，才可以隔在中間`}。` };
};
const chain: Make = (r) => {
  const { list, figure } = tested(r, 3, 2), pair = r.mix(list).slice(0, 5), all = pair.flatMap((x, i) => pair.slice(i + 1).map((y) => ({ x, y }))), side = r.n(0, 1) === 1, ok = ({ x, y }: { x: { on: boolean }; y: { on: boolean } }) => (side ? !x.on && !y.on : x.on && y.on), yes = r.of(all.filter(ok)), no = r.mix(all.filter((p) => !ok(p))).slice(0, 3), say = (p: typeof yes) => `${p.x.n}和${p.y.n}`;
  return { q: side ? '東西夾在電路缺口的結果如表。把兩樣東西「並排」一起夾在缺口，哪一組燈泡不會亮？' : '東西夾在電路缺口的結果如表。把兩樣東西「頭尾相接」再放進缺口，哪一組燈泡會亮？', a: say(yes), w: no.map(say), figure, s: side ? `並排的時候，只要有一樣能通電，電就過得去。${say(yes)}都不能通電，燈才不會亮。` : `頭尾相接時，電要一樣一樣通過，兩樣都要能通電。只有${say(yes)}都能讓燈泡亮；只要有一樣不通電，整條路就斷了。` };
};
/** 三次成對的測試：把合乎結果的可能全部列出來，只有一個盒子每次都不通電 */
const sealed: Make = (r) => {
  const real = [0, 1, 2, 3].map(() => r.n(0, 2) > 0), pairs = r.mix([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const).slice(0, 3), seen = pairs.map(([i, j]) => real[i]! && real[j]!), fits = Array.from({ length: 16 }, (_, k) => [0, 1, 2, 3].map((i) => ((k >> i) & 1) === 1)).filter((v) => pairs.every(([i, j], n) => (v[i]! && v[j]!) === seen[n])), at = single([0, 1, 2, 3], (i) => fits.every((v) => !v[i]));
  if (at === null || !seen.includes(true)) return null;
  const good = pairs[seen.indexOf(true)]!, key = pairs.find(([i, j]) => (i === at && fits.every((v) => v[j])) || (j === at && fits.every((v) => v[i])))!, mate = key[0] === at ? key[1] : key[0];
  return { q: '四個密封的盒子，有的能通電，有的不能。每次把兩個盒子頭尾相接，放進電路的缺口，結果如表。哪一個盒子一定不能通電？', a: `${FOUR[at]}盒`, w: others(r, FOUR.map((n) => `${n}盒`), `${FOUR[at]}盒`), figure: table([['接在一起的盒子', '燈泡'], ...pairs.map(([i, j], n) => [`${FOUR[i]}和${FOUR[j]}`, glow(seen[n]!)])]), s: `${good.map((i) => FOUR[i]).join('和')}接在一起會亮，兩個都能通電。${FOUR[mate]}能通電，和${FOUR[at]}接在一起卻不亮，問題就在${FOUR[at]}盒。其他盒子不是能通電，就是還不能確定。` };
};

// ── 鏡子 ─────────────────────────────────

/** 光從左邊第 from 列射進來，會從哪裡出去；hit 是照到的鏡子 */
const trace = (from: number, list: readonly Mirror[]): { c: number; r: number; hit: Mirror[] } => {
  let c = 0, r = from, dx = 1, dy = 0;
  const hit: Mirror[] = [];
  while (c >= 0 && c < BOARD.cols && r >= 0 && r < BOARD.rows && hit.length < 20) { const m = list.find((x) => x.c === c && x.r === r); if (m) { hit.push(m); [dx, dy] = [-dy * m.way, -dx * m.way]; } c += dx; r += dy; }
  return { c, r, hit };
};
const same = (a: { c: number; r: number }, b: { c: number; r: number }): boolean => a.c === b.c && a.r === b.r;
const LIGHT = '光直直前進，碰到斜 45 度的鏡子就轉一個直角';
/** 四個出口：真的出口、把一面鏡子轉過來或拿掉以後的出口 */
const beam = (count: number): Make => (r) => {
  const from = r.n(0, 3), spots = r.mix(Array.from({ length: 20 }, (_, i) => ({ c: 1 + (i % 5), r: Math.floor(i / 5) }))), list: Mirror[] = [{ c: r.n(1, 5), r: from, way: r.of([1, -1] as const) }];
  for (const s of spots) if (list.length < count && !list.some((m) => same(m, s))) list.push({ ...s, way: r.of([1, -1] as const) });
  const end = trace(from, list), alt = [...list.map((m) => trace(from, list.map((x) => (x === m ? { ...m, way: -m.way as 1 | -1 } : x)))), ...list.map((m) => trace(from, list.filter((x) => x !== m))), { c: 7, r: from }, { c: r.n(1, 5), r: r.of([-1, 4]) }, { c: 7, r: r.n(0, 3) }].filter((e, i, l) => !same(e, end) && e.c >= 0 && l.findIndex((x) => same(x, e)) === i).slice(0, 3);
  if (alt.length < 3 || end.c < 0 || end.hit.length < Math.min(count, 3) || new Set(end.hit).size !== end.hit.length) return null;
  const ends = r.mix([end, ...alt]), at = ends.indexOf(end);
  return { q: count === 1 ? '光從左邊射進來，照到斜斜的鏡子以後，會射到哪一個記號？' : `格子裡放了 ${count} 面斜斜的鏡子。光從左邊射進來，最後會射到哪一個記號？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!), figure: mirrors(from, list, ends.map((e, i) => ({ name: FOUR[i]!, c: e.c, r: e.r }))), s: `${LIGHT}。照這樣一格一格畫，光${end.hit.length === 1 ? '只轉一次' : `一共轉 ${end.hit.length} 次`}，最後射到${FOUR[at]}。要看鏡子往哪邊斜，才知道往上還是往下轉。` };
};
const NUM = ['1', '2', '3', '4'];
const takeOut: Make = (r) => {
  const from = r.n(0, 3), list: Mirror[] = [];
  for (const i of r.mix(Array.from({ length: 20 }, (_, n) => n))) if (list.length < 4) list.push({ c: 1 + (i % 5), r: Math.floor(i / 5), way: r.of([1, -1] as const), name: NUM[list.length]! });
  const now = trace(from, list), goal = trace(from, list.filter((m) => m !== list[0])), ok = list.filter((m) => same(trace(from, list.filter((x) => x !== m)), goal));
  if (same(now, goal) || ok.length !== 1 || goal.c < 0 || now.hit.length < 2) return null;
  const names = r.mix(NUM), shown = list.map((m, i) => ({ ...m, name: names[i]! })), say = (n: string) => `${n} 號鏡子`;
  return { q: '光從左邊射進來，格子裡有 4 面鏡子。只能拿走一面，要讓光射到「星」，應該拿走哪一面？', a: say(names[0]!), w: r.mix(names.slice(1)).map(say), figure: mirrors(from, shown, [{ name: '星', c: goal.c, r: goal.r }]), s: `${LIGHT}。拿走 ${names[0]} 號以後，光在那一格直直通過，接著${goal.hit.length ? `轉 ${goal.hit.length} 次` : '不再轉彎'}就射到星。一面一面試著拿掉，再把光的路重新畫一次就知道。` };
};

// ── 水位 ─────────────────────────────────

const joined: Make = (r) => {
  const h = r.n(3, 20) * 2, n = r.n(3, 4), w = [30, ...r.mix([14, 22, 46, 60]).slice(0, n - 1)], i = r.of([1, 2, 3].slice(0, n - 1)) as 1 | 2 | 3, wide = w[i]! > 30, k = r.n(2, 3);
  return { q: `${n === 3 ? '三' : '四'}根管子的底部相通，裡面的水已經不動了。${FOUR[i]}管比較${wide ? '粗' : '細'}。甲管的水面離桌面 ${h} 公分，${FOUR[i]}管的水面離桌面幾公分？`, a: h, w: [wide ? h / 2 : h * 2, wide ? h * 2 : h / 2, h + k * 2, h - k * 2, h + 1], u: '公分', figure: tubes(w, FOUR), s: `底部相通的管子，水不動以後，每一根的水面都一樣高，所以也是 ${h} 公分。管子${wide ? '粗，裝的水比較多，水面不會因此比較低' : '細，水面也不會因此比較高'}。` };
};
const siphon: Make = (r) => {
  const a = { name: '甲桶', base: r.n(0, 6) * 5, deep: r.n(4, 11) * 5 }, b = { name: '乙桶', base: r.n(0, 6) * 5, deep: r.n(4, 11) * 5 }, [x, y] = [a.base + a.deep, b.base + b.deep], d = Math.abs(x - y), slip = Math.abs(a.deep - b.deep), hi = x > y ? '甲桶' : '乙桶', lo = x > y ? '乙桶' : '甲桶', say = (f: string, t: string, n: number) => `從${f}流到${t}，水面差 ${n} 公分`;
  if (!d || !slip || d === slip || a.base === b.base || Math.max(a.base, b.base) + 66 > 100 || Math.sign(a.deep - b.deep) === Math.sign(x - y)) return null;
  return { q: '用裝滿水的管子連接兩個桶子，桶底離地的高度和水深如圖（單位：公分）。剛開始，水會怎麼流？兩邊的水面相差多少？', a: say(hi, lo, d), w: [say(lo, hi, slip), say(lo, hi, d), say(hi, lo, slip)], figure: tanks([a, b]), s: `水面離地的高度要把桶底的高度加進去：甲桶 ${a.base} + ${a.deep} = ${x}，乙桶 ${b.base} + ${b.deep} = ${y}（公分）。水由水面高的${hi}流到${lo}，相差 ${d} 公分。水比較深的，水面不一定比較高。` };
};
const settle: Make = (r) => {
  const x = r.n(12, 45), y = r.n(5, 40), a = (x + y) / 2;
  if (x - y < 6 || (x + y) % 2) return null;
  return { q: `兩個一樣大的桶子放在同一張桌子上，水深分別是 ${x} 公分和 ${y} 公分。用裝滿水的管子連起來，等水不再流動，兩桶的水深各是幾公分？`, a, w: [x - y, x, y, x + y, (x - y) / 2], u: '公分', s: `水會一直流到兩邊的水面一樣高才停。兩桶一樣大，把水深合起來平分：${x} + ${y} = ${x + y}，${x + y} ÷ 2 = ${a}（公分）。水不會全部流到另一桶。` };
};
const hose: Make = (r) => {
  const x = r.n(30, 150), y = r.n(30, 150), d = Math.abs(x - y), [p, q] = r.mix(['井邊', '門口', '牆角', '樹下', '涼亭', '馬廄']) as [string, string], hi = x < y ? p : q, lo = x < y ? q : p, slip = d + r.of([-10, 10]);
  if (d < 5 || slip < 3) return null;
  const say = (n: string, k: number) => `${n}的地面比較高，高 ${k} 公分`;
  return { q: `工匠把一條裝了水的透明軟管拉到兩個地方，等水不動再量。${p}的水面離地 ${x} 公分，${q}的水面離地 ${y} 公分。哪裡的地面比較高？高多少？`, a: say(hi, d), w: [say(lo, d), say(hi, slip), say(lo, slip)], s: `軟管兩頭的水面一樣高。水面離地越近，表示那裡的地面越高，所以是${hi}；${Math.max(x, y)} − ${Math.min(x, y)} = ${d}（公分）。離地的數字大，地面反而低。` };
};

// ── 分離 ─────────────────────────────────

const POWDERS = ['月砂', '星屑', '灰珠', '霧粉', '紅沙', '松果粒', '鐘石粉', '白晶'];
const HEADS = ['', '磁鐵', '水上', '水裡', '篩網'];
/** 四種性質：吸得起來、浮、溶、穿過篩網 */
type Trait = readonly [boolean, boolean, boolean, boolean];
const say4 = (t: Trait): string[] => [t[0] ? '會吸住' : '吸不住', t[1] ? '會浮' : '會沉', t[2] ? '會溶解' : '不溶解', t[3] ? '穿得過' : '穿不過'];
const WAYS = ['用磁鐵吸走', '加水撈走浮著的', '加水溶掉再過濾', '用篩網留住大粒的'], out = (t: Trait): boolean[] => [t[0], t[1], t[2], !t[3]];
const stuffs = (r: Rng, list: readonly Trait[]) => { const names = r.mix(POWDERS).slice(0, 4); return { names, figure: table([HEADS, ...list.map((t, i) => [names[i]!, ...say4(t)])]) }; };
/** 浮的東西不會溶掉 */
const trait = (r: Rng): Trait => { const f = r.n(0, 2) === 0, m = !f && r.n(0, 2) === 0; return [m, f, !f && !m && r.n(0, 1) === 1, r.n(0, 1) === 1]; };
const pickOut: Make = (r) => {
  const list = [trait(r), trait(r), trait(r), trait(r)], at = r.n(0, 3), ways = [0, 1, 2, 3].filter((k) => list.every((t, i) => i === at || out(t)[k] !== out(list[at]!)[k]));
  if (ways.length !== 1 || !out(list[at]!)[ways[0]!]) return null;
  const { names, figure } = stuffs(r, list), k = ways[0]!;
  return { q: `四種粉混在一起，每一種的性質如表。只用一個方法，要把${names[at]}和其他三種分開，用哪一個？`, a: WAYS[k]!, w: others(r, WAYS, WAYS[k]!), figure, s: `四種裡只有${names[at]}${['會被磁鐵吸住', '會浮在水面上', '會溶在水裡', '穿不過篩網'][k]}，所以${WAYS[k]}就能分開。其他方法不是分不出${names[at]}，就是把別的粉也一起拿走。` };
};
const leftOver: Make = (r) => {
  const kinds: Trait[] = r.mix([[true, false, false, r.n(0, 1) === 1], [false, false, false, false], [false, false, true, true], [false, false, false, true]]), { names, figure } = stuffs(r, kinds), fate: number[] = kinds.map((t) => (t[0] ? 0 : !t[3] ? 1 : t[2] ? 2 : 3)), k = r.n(0, 3), at = fate.indexOf(k), where = ['被磁鐵吸走的', '留在篩網上的', '跟水一起流過濾紙的', '最後留在濾紙上的'];
  return { q: `四種粉混在一起。先用磁鐵吸，再用篩網篩，最後把穿過篩網的加水攪拌、用濾紙過濾。${where[k]}是哪一種？`, a: names[at]!, w: others(r, names, names[at]!), figure, s: `照順序走一遍：${where.map((w, i) => `${w}是${names[fate.indexOf(i)]}`).join('，')}。前面已經拿走的，就不會走到後面的步驟。` };
};
const twoSteps: Make = (r) => {
  const list = [trait(r), trait(r), trait(r), trait(r)], at = r.n(0, 3), pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const, works = (p: readonly [number, number]) => list.every((t, i) => (out(t)[p[0]]! || out(t)[p[1]]!) !== (i === at)), k = single(pairs, works), one = [0, 1, 2, 3].some((w) => list.every((t, i) => out(t)[w] !== (i === at)));
  // 只用一個方法就能把它單獨拿出來的，也不能算
  if (k === null || one || [0, 1, 2, 3].some((w) => list.every((t, i) => out(t)[w] === (i === at)))) return null;
  const SHORT = ['磁鐵', '撈浮物', '溶解過濾', '篩網'], say = (p: readonly [number, number]) => `${SHORT[p[0]]}和${SHORT[p[1]]}`, { names, figure } = stuffs(r, list), [x, y] = pairs[k]!, gone = (w: number) => names.filter((_, i) => out(list[i]!)[w]).join('、');
  return { q: `四種粉混在一起，性質如表。想只留下${names[at]}，把其他三種都拿走，要用哪兩個方法（用篩網時，拿走穿不過的）？`, a: say(pairs[k]!), w: r.mix(pairs.filter((_, i) => i !== k)).slice(0, 3).map(say), figure, s: `${SHORT[x]}可以拿走${gone(x)}，${SHORT[y]}可以拿走${gone(y)}，剩下的就只有${names[at]}。換成別的兩個方法，不是漏掉一種，就是連${names[at]}也拿走了。` };
};

// ── 月亮 ─────────────────────────────────

const DIGIT = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
/** 農曆的日子 */
const lunar = (d: number): string => (d <= 10 ? `初${DIGIT[d]}` : d < 20 ? `十${DIGIT[d - 10]}` : d === 20 ? '二十' : d < 30 ? `二十${DIGIT[d - 20]}` : '三十');
const PHASES = [['新月', 1], ['上弦月', 8], ['滿月', 15], ['下弦月', 22]] as const;
const MONTH = table([['農曆', '月亮的樣子'], ['初一左右', '新月（看不見）'], ['初八左右', '上弦月（右半邊亮）'], ['十五左右', '滿月（圓圓的）'], ['二十二左右', '下弦月（左半邊亮）']]);
const waitFor: Make = (r) => {
  const d = r.n(1, 30), k = r.n(0, 3), [name, day] = PHASES[k]!, a = (day - d + 30) % 30;
  if (a < 3) return null;
  return { q: `月亮的樣子大約每 30 天重複一次。今天是農曆${lunar(d)}，大約再過幾天會看到${name === '新月' ? '下一次新月' : name}？`, a, w: [Math.abs(day - d), day, 30 - a, a + 7, a - 7], u: '天', figure: MONTH, s: day > d ? `${name}大約在${lunar(day)}，${day} − ${d} = ${a}（天）。要用今天的日子去減，不是直接回答${lunar(day)}。` : `這個月的${name}已經過了，要等下個月。先過 ${30 - d} 天到月底，再過 ${day} 天，一共 ${a} 天。` };
};
/** 每種樣子大約是哪幾天 */
const LOOKS = [[], [3, 4, 5], [7, 8], [11, 12], [15, 16], [18, 19], [22, 23], [26, 27]];
const dateOf: Make = (r) => {
  const p = r.n(1, 7), a = r.of(LOOKS[p]!), w = [p === 4 ? r.of([1, 30]) : r.of(LOOKS[8 - p]!), ...r.mix([1, 2, 3, 4, 5, 6, 7].filter((x) => x !== p && x !== 8 - p && Math.abs(x - p) > 1)).map((x) => r.of(LOOKS[x]!))];
  return { q: '從初一起，月亮由右邊開始亮，一天比一天圓；過了十五，又由右邊開始變暗。圖中的月亮，大約是農曆哪一天？', a: `農曆${lunar(a)}`, w: w.map((d) => `農曆${lunar(d)}`), figure: moonFace(p), s: p === 4 ? `月亮整個都亮，是滿月，大約在十五、十六，所以是${lunar(a)}。` : `亮的部分在${p < 4 ? '右' : '左'}邊，表示在十五${p < 4 ? '以前' : '以後'}；亮的部分${p % 4 === 2 ? '剛好一半' : p === 1 || p === 7 ? '只有細細一彎' : '超過一半'}，大約是${lunar(a)}。左右看反，日子就會差很多。` };
};
const SHAPE = ['看不見月亮', '右邊細細一彎亮', '右半邊亮', '只有左邊一點暗', '整個圓圓的亮', '只有右邊一點暗', '左半邊亮', '左邊細細一彎亮'];
const diary: Make = (r) => {
  const ps = r.mix([1, 2, 3, 4, 5, 6, 7]).slice(0, 4).sort((a, b) => a - b), days = ps.map((p) => r.of(LOOKS[p]!)), i = r.n(0, 3), p = ps[i]!, bad = p === 4 ? 0 : 8 - p, say = days.map((d) => lunar(d));
  return { q: `${r.who()}整個月看月亮，寫下四次紀錄，其中有一次寫錯了。哪一天的紀錄不對？`, a: say[i]!, w: others(r, say, say[i]!), figure: table([['農曆', '月亮的樣子'], ...ps.map((x, k) => [say[k]!, SHAPE[k === i ? bad : x]!])]), s: `十五以前亮的部分在右邊，越來越圓；十五以後亮的部分在左邊，越來越細。${say[i]}應該是「${SHAPE[p]}」，不會是「${SHAPE[bad]}」。` };
};

// ── 土壤 ─────────────────────────────────

const GRAIN = ['很細', '細', '粗', '很粗'];
/** 顆粒越粗，漏下去的水越多 */
const soils = (r: Rng) => { const pour = r.of([200, 250, 300, 400]), n = [0, 1, 2, 3].map((k) => Math.round((pour * (0.15 + k * 0.2)) / 10) * 10 + r.n(-1, 1) * 10), order = r.mix([0, 1, 2, 3]), leak = order.map((k) => n[k]!), names = FOUR.map((x) => `${x}土`); return { pour, order, leak, keep: leak.map((x) => pour - x), names, figure: table([['', '顆粒', '漏出的水'], ...order.map((k, i) => [names[i]!, GRAIN[k]!, `${leak[i]} 毫升`])]) }; };
const holdMost: Make = (r) => {
  const t = soils(r), most = r.n(0, 1) === 1, at = only(t.keep, most), back = only(t.keep, !most);
  return at === null || back === null ? null : { q: `四個花盆裝一樣多的土，各倒 ${t.pour} 毫升的水，等到不再滴水，漏出來的水如表。哪一種土留住的水最${most ? '多' : '少'}？`, a: t.names[at]!, w: others(r, t.names, t.names[at]!, [t.names[back]!]), figure: t.figure, s: `倒進去的水一樣多，漏出來的越${most ? '少' : '多'}，留在土裡的就越${most ? '多' : '少'}。${t.names[at]}漏出 ${t.leak[at]} 毫升，最${most ? '少' : '多'}。漏出來的水不是留住的水。` };
};
const holdHow: Make = (r) => {
  const t = soils(r), [i, j] = r.mix([0, 1, 2, 3]) as [number, number], two = r.n(0, 1) === 1;
  if (!two) return { q: `四種土一樣多，各倒 ${t.pour} 毫升的水，漏出來的水如表。${t.names[i]}留住了幾毫升的水？`, a: t.keep[i]!, w: [t.leak[i]!, t.keep[j]!, t.pour + t.leak[i]!, t.keep[i]! + 10, t.keep[i]! - 10], u: '毫升', figure: t.figure, s: `留住的水是倒進去的減掉漏出來的：${t.pour} − ${t.leak[i]} = ${t.keep[i]}（毫升）。表上寫的是漏出來的水，還要再減一次。` };
  const v = versus(t.names[i]!, t.names[j]!, t.keep[i]!, t.keep[j]!, Math.abs(t.leak[i]! - t.leak[j]!) + r.of([10, 20]), '留住比較多水，多', '毫升');
  return v && { q: `四種土一樣多，各倒 ${t.pour} 毫升的水，漏出來的水如表。${t.names[i]}和${t.names[j]}，哪一種留住比較多水？多幾毫升？`, a: v.a, w: v.w, figure: t.figure, s: `${t.names[i]}留住 ${t.pour} − ${t.leak[i]} = ${t.keep[i]}（毫升），${t.names[j]}留住 ${t.pour} − ${t.leak[j]} = ${t.keep[j]}（毫升），相差 ${v.d} 毫升。漏得比較多的，留住的反而少。` };
};
const soilClaims: Make = (r) => {
  const t = soils(r), [i, j, k] = r.mix([0, 1, 2, 3]) as [number, number, number], half = t.pour / 2, list: Claim[] = [];
  if (t.keep[k] === half) return null;
  for (const [x, y] of [[i, j], [j, i]] as const) list.push({ t: `${t.names[x]}比${t.names[y]}留住更多水`, ok: t.keep[x]! > t.keep[y]!, why: `${t.names[x]}留住 ${t.keep[x]} 毫升，${t.names[y]}留住 ${t.keep[y]} 毫升` });
  for (const more of [true, false]) list.push({ t: `${t.names[k]}留住的水${more ? '超過' : '不到'}倒進去的一半`, ok: t.keep[k]! > half === more, why: `倒進去的一半是 ${half} 毫升，${t.names[k]}留住 ${t.keep[k]} 毫升` });
  for (const coarse of [true, false]) list.push({ t: `這四種土，顆粒越${coarse ? '粗' : '細'}漏水越多`, ok: coarse, why: `最粗的漏 ${t.leak[t.order.indexOf(3)]} 毫升，最細的只漏 ${t.leak[t.order.indexOf(0)]} 毫升` });
  return oneTrue(r, `四種土一樣多，各倒 ${t.pour} 毫升的水，結果如表。哪一個說法正確？`, list, { figure: t.figure });
};

// ── 昆蟲 ─────────────────────────────────

const BUGS = ['霧翅', '石背', '長鬚', '銀點', '鐘腹', '草影', '紅角', '月足'], RULE = '昆蟲的身體分成頭、胸、腹三部分，有六隻腳';
const isInsect: Make = (r) => {
  const names = r.mix(BUGS).slice(0, 4), wrong = r.mix([[8, 2, '沒有'], [8, 2, '沒有'], [14, 3, '沒有'], [30, 2, '沒有'], [10, 2, '沒有'], [8, 2, '沒有']] as const).slice(0, 3), rows = r.mix([{ v: [6, 3, r.of(['有', '沒有'])] as const, ok: true }, ...wrong.map((v) => ({ v, ok: false }))]), at = rows.findIndex((x) => x.ok), bad = rows.findIndex((x) => !x.ok);
  return { q: `${RULE}。${r.who()}抓到四隻小動物，觀察以後記成表格。哪一隻是昆蟲？`, a: names[at]!, w: others(r, names, names[at]!), figure: table([['', '腳（隻）', '身體（部分）', '翅膀'], ...rows.map((x, i) => [names[i]!, ...x.v])]), s: `${names[at]}有 6 隻腳，身體分成 3 部分，兩個條件都合。${names[bad]}有 ${rows[bad]!.v[0]} 隻腳，身體分成 ${rows[bad]!.v[1]} 部分，不是昆蟲。有沒有翅膀不能用來判斷。` };
};
const STAGE = ['卵', '幼蟲', '蛹', '成蟲'];
const life = (r: Rng) => [r.n(3, 9), r.n(12, 30), r.n(6, 15)] as const;
const stageOn: Make = (r) => {
  const d = life(r), day = r.n(4, 60), ends = [d[0], d[0] + d[1], d[0] + d[1] + d[2]], at = ends.filter((e) => day > e).length;
  if (ends.some((e) => Math.abs(day - e) < 2)) return null;
  return { q: `一種蝴蝶每個時期的天數如表。今天早上剛產下卵，算第 1 天。到了第 ${day} 天，牠最可能是什麼樣子？`, a: STAGE[at]!, w: others(r, STAGE, STAGE[at]!), figure: table([['時期', ...STAGE.slice(0, 3)], ['天數', ...d]], '每個時期要幾天'), s: `卵到第 ${ends[0]} 天，幼蟲到第 ${ends[1]} 天，蛹到第 ${ends[2]} 天，之後才是成蟲。第 ${day} 天是${STAGE[at]}。要把前面時期的天數一直加上去。` };
};
const lifeClaims: Make = (r) => {
  const names = r.mix(BUGS).slice(0, 3), rows = names.map((_, i) => { const [a, b, c] = life(r); return [a, b, i === 0 ? 0 : c] as const; }), order = r.mix([0, 1, 2]), all = (i: number) => rows[i]!.reduce((s, x) => s + x, 0), fast = only([0, 1, 2].map(all), false), [i, j] = r.mix([1, 2]) as [number, number], list: Claim[] = [];
  if (fast === null) return null;
  for (const k of [0, i]) list.push({ t: `${names[k]}蟲會先變成蛹，再變成成蟲`, ok: k !== 0, why: `${names[k]}蟲${k ? `的蛹期有 ${rows[k]![2]} 天` : '沒有蛹這個時期，幼蟲直接變成成蟲'}` });
  for (const k of [fast, (fast + 1) % 3]) list.push({ t: `${names[k]}蟲最快變成成蟲`, ok: k === fast, why: `從卵到成蟲，三種依序要 ${order.map(all).join('、')} 天` });
  for (const n of [all(j), rows[j]![0] + rows[j]![1]]) list.push({ t: `${names[j]}蟲從卵到成蟲要 ${n} 天`, ok: n === all(j), why: `${names[j]}蟲是 ${rows[j]!.join(' + ')} = ${all(j)}（天）` });
  return oneTrue(r, '看三種昆蟲每個時期的天數，哪一個說法正確？', list, { figure: table([['', '卵', '幼蟲', '蛹'], ...order.map((k) => [`${names[k]}蟲`, rows[k]![0], rows[k]![1], rows[k]![2] || '沒有'])], '每個時期的天數') });
};

// ── 棲地 ─────────────────────────────────

const WATERS = ['石溪', '霧湖', '月潭', '柳塘', '鐘泉', '長灣'], FISH = ['銀鰭魚', '石斑蛙', '藍尾魚', '霧蝦', '鐘螺'], FLOW = ['快', '慢'];
interface Spring { t: number; deep: number; flow: string }
const places = (r: Rng) => { const names = r.mix(WATERS).slice(0, 4), list: Spring[] = names.map(() => ({ t: r.n(8, 30), deep: r.n(2, 20) * 10, flow: r.of(FLOW) })); return { names, list, figure: table([['', '水溫', '水深（公分）', '水流'], ...list.map((x, i) => [names[i]!, `${x.t} 度`, x.deep, x.flow])]) }; };
const homeOf = (hard: boolean): Make => (r) => {
  const p = places(r), fish = r.of(FISH), lo = r.n(8, 22), hi = lo + r.n(5, 9), flow = r.of(FLOW), deep = r.n(4, 14) * 10, warm = (x: Spring) => x.t >= lo && x.t <= hi, tests = hard ? [warm, (x: Spring) => x.flow === flow, (x: Spring) => x.deep >= deep] : [warm], at = single(p.list, (x) => tests.every((t) => t(x))), near = p.list.findIndex((x, i) => i !== at && tests.filter((t) => t(x)).length === tests.length - 1);
  if (at === null || near < 0 || p.list.some((x) => x.t === lo || x.t === hi)) return null;
  const miss = p.list[near]!, why = !warm(miss) ? `水溫 ${miss.t} 度` : miss.flow !== flow ? `水流${miss.flow}` : `水深只有 ${miss.deep} 公分`;
  return { q: `${fish}只能住在水溫 ${lo} 到 ${hi} 度${hard ? `、水流${flow}、水深至少 ${deep} 公分` : ''}的地方。四個地方的水如表，牠可能住在哪裡？`, a: p.names[at]!, w: others(r, p.names, p.names[at]!, [p.names[near]!]), figure: p.figure, s: `${p.names[at]}的水溫 ${p.list[at]!.t} 度${hard ? `、水流${p.list[at]!.flow}、水深 ${p.list[at]!.deep} 公分，三個條件都合` : '，在範圍裡面'}。${p.names[near]}${why}，不合。${hard ? '只要有一個條件不合，就住不下去。' : '太熱或太冷都不能住。'}` };
};
const warmUp: Make = (r) => {
  const p = places(r), fish = r.of(FISH), hi = r.n(16, 26), up = r.n(2, 5), now = p.list.map((x) => x.t <= hi), later = p.list.map((x) => x.t + up <= hi), at = single(now, (x, i) => x && !later[i]), safe = later.indexOf(true), never = now.indexOf(false);
  if (at === null || safe < 0 || never < 0) return null;
  return { q: `水溫超過 ${hi} 度，${fish}就活不了。樹被砍光以後，四個地方的水溫都上升 ${up} 度。表是砍樹以前的紀錄，哪裡的${fish}本來活得好好的，現在活不了？`, a: p.names[at]!, w: others(r, p.names, p.names[at]!, [p.names[never]!, p.names[safe]!]), figure: p.figure, s: `${p.names[at]}本來 ${p.list[at]!.t} 度，還可以住；${p.list[at]!.t} + ${up} = ${p.list[at]!.t + up}（度），就超過 ${hi} 度了。${p.names[never]}本來就太熱，${p.names[safe]}上升以後也還在 ${hi} 度以內。` };
};

export const GRADE4: readonly Skill[] = [
  { id: 'circuit', unitId: 'science-II-magnet-circuit', codes: ['INe-II-8', 'INe-II-9'], name: '燈會不會亮', make: levels([sideBySide], [press], [burnt]) },
  { id: 'conduct', unitId: 'science-II-magnet-circuit', codes: ['INe-II-8'], name: '電能不能通過', make: levels([mend], [chain], [sealed]) },
  { id: 'mirror', unitId: 'science-4-light', codes: ['INe-II-6'], name: '鏡子讓光轉彎', make: levels([beam(1)], [beam(3)], [takeOut]) },
  { id: 'levels', unitId: 'science-4-water', codes: ['INb-II-3'], name: '水位與連通管', make: levels([joined], [siphon], [settle, hose]) },
  { id: 'separate', unitId: 'science-4-water', codes: ['INb-II-2'], name: '分開混合的東西', make: levels([pickOut], [leftOver], [twoSteps]) },
  { id: 'moon', unitId: 'science-4-earth', codes: ['INc-II-10'], name: '月亮與農曆日期', make: levels([waitFor], [dateOf], [diary]) },
  { id: 'soil', unitId: 'science-4-earth', codes: ['INc-II-9'], name: '土壤留住的水', make: levels([holdMost], [holdHow], [soilClaims]) },
  { id: 'insect', unitId: 'science-II-animals', codes: ['INc-II-8'], name: '昆蟲的特徵與一生', make: levels([isInsect], [stageOn], [lifeClaims]) },
  { id: 'habitat', unitId: 'science-II-animals', codes: ['INc-II-8', 'INa-II-7'], name: '動物住得下去的地方', make: levels([homeOf(false)], [homeOf(true)], [warmUp]) },
];
