/** 國一自然的出題句型（二）：遺傳方格、血型、能量塔、族群的估算 */
import { table } from './gen-figures.ts';
import { FOUR, levels, others, single, sum } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 遺傳方格 ──────────────────────────────

/** 豌豆的性狀：大寫是顯性 */
const TRAITS = [['T', '高莖', '矮莖'], ['P', '紫花', '白花'], ['R', '圓滑種子', '皺縮種子'], ['Y', '黃色種子', '綠色種子'], ['G', '綠色豆莢', '黃色豆莢']] as const;
type Trait = (typeof TRAITS)[number];
const low = (g: string): string => g.toLowerCase();
const pairUp = (a: string, b: string): string => [a, b].sort().join('');
const looks = ([g, big, small]: Trait, gene: string): string => (gene.includes(g) ? big : small);
const crosses = (a: string, b: string): string[] => [...a].flatMap((x) => [...b].map((y) => pairUp(x, y)));
const three = ([g]: Trait): string[] => [g + g, g + low(g), low(g) + low(g)];
const rule = ([g, big, small]: Trait): string => `豌豆的${big}（${g}）是顯性，${small}（${low(g)}）是隱性`;
const fillIn: Make = (r) => {
  const t = r.of(TRAITS), [a, b] = [r.of(three(t)), r.of(three(t))], [i, j] = [r.n(0, 1), r.n(0, 1)], gene = pairUp(a[i]!, b[j]!), say = (g: string, look: string) => `${g}，${look}`, all = three(t).flatMap((g) => [t[1], t[2]].map((look) => say(g, look))), right = say(gene, looks(t, gene));
  const grid = [0, 1].map((x) => [0, 1].map((y) => (x === i && y === j ? '？' : pairUp(a[x]!, b[y]!))));
  return { q: `${rule(t)}。棋盤方格的上面和左邊，是親代各傳下的基因。「？」應該是哪一種？`, a: right, w: others(r, all, right, [say(gene, looks(t, gene) === t[1] ? t[2] : t[1]), ...three(t).filter((g) => g !== gene).map((g) => say(g, looks(t, g)))]), figure: table([['', ...b], [a[0]!, ...grid[0]!], [a[1]!, ...grid[1]!]]), s: `左邊給 ${a[i]}，上面給 ${b[j]}，合起來是 ${gene}。${gene.includes(t[0]) ? `有顯性的 ${t[0]}，就表現${t[1]}` : `兩個都是隱性，才會表現${t[2]}`}。` };
};
const howMany: Make = (r) => {
  const t = r.of(TRAITS), [a, b] = r.of([[1, 1], [1, 2], [2, 1], [0, 1], [0, 2]] as const).map((k) => three(t)[k]!) as [string, string], n = r.n(5, 60) * 4, kids = crosses(a, b), hide = kids.filter((g) => !g.includes(t[0])).length, small = hide > 0 && r.n(0, 1) === 1, part = small ? hide : 4 - hide, x = (n * part) / 4;
  if (part === 4 && r.n(0, 2)) return null;
  return { q: `${rule(t)}。基因 ${a} 和 ${b} 的豌豆互相授粉，得到 ${n} 株子代。照機率算，${small ? t[2] : t[1]}的大約有幾株？`, a: x, w: [n - x, n / 2, n / 4, (n * 3) / 4, n].filter((v) => v > 0 && v !== x), u: '株', s: `畫出棋盤方格，四格是 ${kids.join('、')}，其中 ${part} 格表現${small ? t[2] : t[1]}。${n} ÷ 4 × ${part} = ${x}（株）。${part === 4 ? '只要有一個顯性基因，就表現顯性。' : '這是機率，實際的數目會有一點出入。'}` };
};
const parents: Make = (r) => {
  const t = r.of(TRAITS), [HH, Hh, hh] = three(t) as [string, string, string], k = r.n(0, 2), n = r.n(15, 60), near = (x: number) => x + r.n(-2, 2), [big, small] = k === 0 ? [near(n * 3), near(n)] : k === 1 ? [near(n), near(n)] : [n * 2, 0], pair = [[Hh, Hh], [Hh, hh], [HH, hh]][k]!, say = (p: readonly string[]) => p.join(' 和 '), look = pair.map((g) => looks(t, g));
  return { q: `${rule(t)}。${look[0] === look[1] ? `兩株都是${look[0]}的豌豆` : `一株${look[0]}和一株${look[1]}的豌豆`}互相授粉，子代有 ${big} 株${t[1]}${small ? `、${small} 株${t[2]}` : `，沒有${t[2]}`}。親代的基因最可能是哪一組？`, a: say(pair), w: r.mix([[HH, Hh], [Hh, Hh], [Hh, hh], [HH, hh], [HH, HH], [hh, hh]].map(say).filter((p) => p !== say(pair))), s: k === 0 ? `有${t[2]}（${hh}）的子代，兩個親代都要各給一個 ${low(t[0])}，而親代都是${t[1]}，所以都是 ${Hh}。${big} 比 ${small} 也接近 3 比 1。` : k === 1 ? `${t[2]}一定是 ${hh}。子代出現${t[2]}，表示${t[1]}的那一株也能給 ${low(t[0])}，是 ${Hh}。兩種各約一半也對得上。` : `${t[2]}一定是 ${hh}。如果${t[1]}的那一株是 ${Hh}，子代應該約有一半是${t[2]}；一株也沒有，所以是 ${HH}。` };
};

// ── 血型 ─────────────────────────────────

const GENES = ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'], TYPES = ['A', 'B', 'AB', 'O'];
const typeOf = (g: string): string => (g === 'AB' ? 'AB' : g === 'OO' ? 'O' : g[0]!);
const blend = (a: string, b: string): string[] => crosses(a, b).map((g) => (g === 'BA' ? 'AB' : g));
const typesOf = (a: string, b: string): string[] => TYPES.filter((t) => blend(a, b).some((g) => typeOf(g) === t));
const genesFor = (t: string): string[] => GENES.filter((g) => typeOf(g) === t);
const BLOOD = '血型基因裡，A 和 B 是顯性，O 是隱性';
const say = (list: readonly string[]): string => (list.length === 4 ? '四種血型都有可能' : `只可能是 ${list.join('、')} 型`);
const kidTypes: Make = (r) => {
  const [a, b] = [r.of(GENES), r.of(GENES)], right = typesOf(a, b), all = [['A'], ['B'], ['O'], ['AB'], ['A', 'O'], ['B', 'O'], ['A', 'B'], ['A', 'AB'], ['B', 'AB'], ['A', 'B', 'AB'], TYPES], union = TYPES.filter((t) => t === typeOf(a) || t === typeOf(b));
  return { q: `${BLOOD}。爸爸的基因是 ${a}，媽媽的基因是 ${b}，孩子可能是哪些血型？`, a: say(right), w: others(r, all.map(say), say(right), [say(union)]), s: `爸爸給 ${[...new Set(a)].join(' 或 ')}，媽媽給 ${[...new Set(b)].join(' 或 ')}，配出來有 ${[...new Set(blend(a, b))].join('、')}，所以${say(right)}。不是只看爸媽自己是什麼血型。` };
};
const couple: Make = (r) => {
  const t = r.of(TYPES), can = ([a, b]: readonly [string, string]) => genesFor(a).some((x) => genesFor(b).some((y) => typesOf(x, y).includes(t))), list = FOUR.map(() => [r.of(TYPES), r.of(TYPES)] as const), yes = r.n(0, 1) === 1, at = single(list, (p) => can(p) === yes), text = list.map((p) => `${p[0]} 型和 ${p[1]} 型`);
  if (at === null || new Set(list.map((p) => [...p].sort().join())).size < 4) return null;
  const need = t === 'O' ? '兩個 O，爸媽各要給一個 O' : t === 'AB' ? '一個 A 和一個 B，爸媽要各給一個' : `至少一個 ${t}，而且另一個不能是 ${t === 'A' ? 'B' : 'A'}`;
  return { q: `${BLOOD}。下面四對爸媽，哪一對${yes ? '有可能' : '不可能'}生出 ${t} 型的孩子？`, a: text[at]!, w: others(r, text, text[at]!), s: `${t} 型的孩子要有${need}。${yes ? `只有 ${text[at]}的爸媽做得到，其他三對都給不出需要的基因` : `${text[at]}的爸媽給不出來，其他三對都有可能`}。` };
};
const PART = ['不可能', '四分之一', '二分之一', '四分之三', '一定是'];
const nextKid: Make = (r) => {
  const [pa, ma, kid, want] = [r.of(TYPES), r.of(TYPES), r.of(TYPES), r.of(TYPES)] as [string, string, string, string], sets = genesFor(pa).flatMap((x) => genesFor(ma).filter((y) => typesOf(x, y).includes(kid)).map((y) => [x, y] as const));
  if (sets.length !== 1 || genesFor(pa).length + genesFor(ma).length < 3) return null;
  const [x, y] = sets[0]!, all = blend(x, y), n = all.filter((g) => typeOf(g) === want).length;
  return { q: `${BLOOD}。爸爸是 ${pa} 型，媽媽是 ${ma} 型，第一個孩子是 ${kid} 型。下一個孩子是 ${want} 型的機率是多少？`, a: PART[n]!, w: others(r, PART, PART[n]!, [PART[Math.min(4, n + 1)]!, PART[Math.max(0, n - 1)]!]), s: `生得出 ${kid} 型，爸爸的基因只能是 ${x}，媽媽只能是 ${y}。棋盤方格的四格是 ${all.join('、')}，${n ? `有 ${n} 格是 ${want} 型` : `沒有 ${want} 型`}。每一次生育都重新配對，不受前一個孩子影響。` };
};

// ── 能量塔 ───────────────────────────────

const CHAINS = [['水稻', '蝗蟲', '青蛙', '蛇', '老鷹'], ['青草', '蚱蜢', '麻雀', '蛇', '老鷹'], ['藻類', '水蚤', '小魚', '大魚', '魚鷹'], ['玉米', '田鼠', '蛇', '老鷹'], ['樹葉', '毛蟲', '小鳥', '老鷹']];
const TENTH = '食物鏈每往上一層，大約只有十分之一的能量傳上去';
const climb: Make = (r) => {
  const chain = r.of(CHAINS), k = r.n(1, 3), base = r.n(2, 40) * 1000, a = base / 10 ** k, up = r.n(0, 1) === 1;
  return up ? { q: `${TENTH}。在「${chain.join('→')}」裡，${chain[0]}有 ${base} 份能量，傳到${chain[k]}大約剩幾份？`, a, w: [a * 10, a / 10, base / (k + 1), base * 0.9, a * 100, a * 2, a * 5].filter((v) => v === Math.floor(v) && v > 0), u: '份', s: `從${chain[0]}到${chain[k]}要往上 ${k} 層，每層除以 10，${base} ÷ ${10 ** k} = ${a}（份）。大部分能量在呼吸作用時變成熱散掉了。` }
    : { q: `${TENTH}。在「${chain.join('→')}」裡，${chain[k]}要得到 ${a} 份能量，大約需要${chain[0]}有幾份？`, a: base, w: [base / 10, base * 10, a, a * k * 10, a * 10 * (k + 1), base * 2], u: '份', s: `從${chain[k]}往下到${chain[0]}有 ${k} 層，每往下一層乘以 10，${a} × ${10 ** k} = ${base}（份）。越上層的生物，越需要很多底層的生物來養。` };
};
const orderIt: Make = (r) => {
  const n = r.mix(FOUR), top = r.n(2, 9), v = [0, 1, 2, 3].map((i) => top * 10 ** (4 - i) + r.n(0, 9) * 10 ** (3 - i)), figure = table([['', '能量'], ...FOUR.map((x) => [x, `${v[n.indexOf(x)]} 份`])]), chain = (l: readonly string[]) => l.join('→');
  if (r.n(0, 1)) return { q: `${TENTH}。同一條食物鏈上四種生物的總能量如表。照「被吃的→吃牠的」排，順序是哪一個？`, a: chain(n), w: [[...n].reverse(), [n[1]!, n[0]!, n[2]!, n[3]!], [n[0]!, n[2]!, n[1]!, n[3]!], [n[0]!, n[1]!, n[3]!, n[2]!]].map(chain), figure, s: `能量最多的${n[0]}是最底層的生產者，每往上一層約剩十分之一，所以依序是${chain(n)}。能量最少的在最上層。` };
  const k = r.n(0, 3), role = ['自己製造養分的生產者', '只吃生產者的動物', '吃植食動物的動物', '最上層的消費者'][k]!;
  return { q: `${TENTH}。同一條食物鏈上四種生物的總能量如表。哪一種最可能是${role}？`, a: n[k]!, w: others(r, FOUR, n[k]!, [n[3 - k]!]), figure, s: `能量由多到少是 ${n.join('、')}，也就是食物鏈由下往上的順序。${role}在第 ${k + 1} 層，是${n[k]}。`.replace(/是 (?=[甲乙丙丁])/, '是') };
};
const shortCut: Make = (r) => {
  const n = r.n(2, 60) * 1000, [crop, meat] = r.of([['玉米', '雞'], ['牧草', '羊'], ['大豆', '豬'], ['小麥', '牛']] as const), eat = r.of(['人', '村民']), direct = n / 10, a = direct - n / 100, fish = r.n(0, 1) === 1;
  if (fish) { const need = r.n(2, 30) * 10, gap = need * 100 - need * 10; return { q: `${TENTH}。${r.who()}要得到 ${need} 份能量，可以直接吃${crop}，或吃用${crop}養大的${meat}。吃${meat}要多用掉幾份${crop}的能量？`, a: gap, w: [need * 100, need * 10, need * 90 / 10, need * 1000 - need * 10, need * 110], u: '份', s: `直接吃，要 ${need} × 10 = ${need * 10}（份）；多隔一層${meat}，要 ${need} × 100 = ${need * 100}（份），多了 ${gap} 份。中間多一層，就多散失一次能量。` }; }
  return { q: `${TENTH}。同樣是 ${n} 份能量的${crop}，${eat}直接吃，會比先拿去餵${meat}、再吃${meat}多得到幾份能量？`, a, w: [direct, n / 100, n * 0.9, a / 10, direct + n / 100], u: '份', s: `直接吃得到 ${n} ÷ 10 = ${direct}（份）；先餵${meat}再吃，多隔一層，只有 ${n} ÷ 100 = ${n / 100}（份），差 ${a} 份。每多一層，能量就再少九成。` };
};

// ── 族群的估算 ─────────────────────────────

const PLANTS = ['蒲公英', '車前草', '紫花草', '咸豐草'], BEASTS = ['田鼠', '蝸牛', '甲蟲', '青蛙', '螃蟹'];
const plots = (r: Rng, mean: number, n: number): number[] | null => { const d = Array.from({ length: n }, () => r.n(-3, 3)); return sum(d) === 0 && mean > 3 ? d.map((x) => mean + x) : null; };
const quadrat: Make = (r) => {
  const n = r.of([4, 5]), mean = r.n(4, 12), v = plots(r, mean, n), area = r.n(5, 40) * 10, what = r.of(PLANTS);
  if (!v) return null;
  return { q: `草地有 ${area} 平方公尺，任意選 ${n} 個 1 平方公尺的樣區，數到的${what}是 ${v.join('、')} 株。估計整片草地大約有幾株${what}？`, a: mean * area, w: [sum(v) * area, sum(v), v[0]! * area, (mean + 1) * area, (mean - 1) * area].filter((x) => x !== mean * area), u: '株', s: `平均每平方公尺有 ${sum(v)} ÷ ${n} = ${mean}（株），整片約有 ${mean} × ${area} = ${mean * area}（株）。要先平均再乘面積，不能把總和直接乘上去。` };
};
const recapture: Make = (r) => {
  const back = r.n(3, 12), k = r.n(3, 12), again = back * k, mark = r.n(4, 20) * 5, a = mark * k, what = r.of(BEASTS);
  return { q: `想知道林子裡有幾隻${what}，先捉 ${mark} 隻做記號放走；幾天後再捉 ${again} 隻，其中 ${back} 隻有記號。估計全部大約有幾隻？`, a, w: [mark + again, mark + again - back, again * back, mark * back, a + mark, a - mark], u: '隻', s: `第二次捉到的，每 ${again} 隻有 ${back} 隻帶記號，也就是每 ${k} 隻有 1 隻。做過記號的共 ${mark} 隻，全部約有 ${mark} × ${k} = ${a}（隻）。兩次的數目相加，只是捉過的隻數。` };
};
const lostMark: Make = (r) => {
  const back = r.n(2, 8), off = r.n(1, 6), all = back + off, k = r.n(3, 10), again = all * k, mark = r.n(4, 20) * 5, wrong = (mark * again) / back, a = mark * k, what = r.of(BEASTS);
  if (wrong !== Math.floor(wrong)) return null;
  return { q: `先捉 ${mark} 隻${what}做記號放走，幾天後再捉 ${again} 隻，看得到記號的有 ${back} 隻，仔細看才發現另有 ${off} 隻的記號磨掉了。估計全部大約有幾隻？`, a, w: [wrong, (mark * again) / off, mark + again, a + mark, a - mark].filter((x) => x === Math.floor(x)), u: '隻', s: `第二次捉到的，做過記號的有 ${back} + ${off} = ${all}（隻），占 ${again} 隻的 1/${k}，全部約 ${mark} × ${k} = ${a}（隻）。如果只算 ${back} 隻，會估成 ${wrong} 隻，太多了。` };
};

export const GRADE7B: readonly Skill[] = [
  { id: 'punnett', unitId: 'science-IV-heredity', codes: ['Ga-IV-3'], name: '遺傳方格', make: levels([fillIn], [howMany], [parents]) },
  { id: 'blood', unitId: 'science-IV-heredity', codes: ['Ga-IV-3'], name: '血型的遺傳', make: levels([kidTypes], [couple], [nextKid]) },
  { id: 'pyramid', unitId: 'science-IV-heredity', codes: ['Bd-IV-1'], name: '能量往上傳', make: levels([climb], [orderIt], [shortCut]) },
  { id: 'capture', unitId: 'science-IV-heredity', codes: ['Fc-IV-1'], name: '估計有幾隻', make: levels([quadrat], [recapture], [lostMark]) },
];
