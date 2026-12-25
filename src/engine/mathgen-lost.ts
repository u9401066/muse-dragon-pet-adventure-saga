/** 消失的知識（docs/vanished.md）：某個規則從世界上不見了，從留下的怪事推回去。三、五年級數學 */
import { addSlips, gcd, lowest, subSlips, tidy, type Frac, type Skill } from './mathgen-core.ts';

const bare = (list: number[]): number => list.at(-1)!;
const noZero = (n: number): number => Number(`${n}`.replaceAll('0', ''));
/** [完整寫法的單位, 標籤上消失的單位, 1 個前者等於幾個後者, 混淆的單位, 句子] */
type Label = readonly [string, string, number, readonly string[], (n: string, unit: string, left: string) => string];

export const LOST3: Skill = {
  id: 'lost', unitId: 'math-3-number', codes: ['N-3-2', 'N-3-5', 'N-3-7'], name: '消失的規則', make: {
    1: [
      (r) => { const a = r.n(1200, 6900), b = r.n(385, 9990 - a), slips = addSlips(a, b), x = bare(slips);
        return slips.length < 3 ? null : { q: `「進位」消失了。每一位滿 10，那個 10 就不見。${a} + ${b} 會算成多少？`, a: x, w: [a + b, ...slips.slice(0, -1), x + 10, x + 100], s: `每一位各自相加，滿 10 只留下個位，所以算成 ${x}。進位回來以後，${a} + ${b} = ${a + b}，一個也沒有少。` }; },
      (r) => { const [a, b] = [r.n(1, 9), r.n(1, 9)], n = r.of([a * 1000 + b * 10, a * 1000 + b, a * 1000 + b * 100, a * 100 + b, a * 1000 + b * 100 + r.n(1, 9)]), x = noZero(n), s = `${n}`, i = s.indexOf('0');
        return a === b || i < 0 ? null : { q: `「0」消失了，別的數字都還在。原來的 ${n} 會變成多少？`, a: x, w: [Number(s.slice(0, i) + s.slice(i + 1)), Number([...`${x}`].reverse().join('')), n, x * 10, x + 1], s: `把 0 都拿掉，剩下的數字靠在一起，變成 ${x}。0 看起來像「沒有」，卻替別的數字守著位置。它回來以後，${n} 又是原來的大小了。` }; },
    ],
    2: [
      (r) => { const a = r.n(1, 9), b = r.n(1, 9), k = r.n(0, 2), base = a * 1000, all = [base + b * 100, base + b * 10, base + b], [lo, hi] = ([[base + 99, base + 1000], [base + 9, base + 100], [base, base + 10]] as const)[k]!;
        return a === b ? null : { q: `「0」消失了，一個四位數只剩「${a} ${b}」。它比 ${lo} 大，比 ${hi} 小。原來是多少？`, a: all[k]!, w: [...all, b * 1000 + a * 10, b * 1000 + a], s: `四位數少了兩個 0，可能是 ${all.join('、')}。比 ${lo} 大又比 ${hi} 小的，只有 ${all[k]}。0 回到自己的位置，數字就站穩了。` }; },
      (r) => { const d: readonly Label[] = [
          ['公分', '毫米', 10, ['公尺', '公升'], (n, u, x) => `一條緞帶長 ${n} ${u}，標籤只寫 ${x}`],
          ['公斤', '公克', 1000, ['公分', '分鐘'], (n, u, x) => `一袋麵粉重 ${n} ${u}，標籤只寫 ${x}`],
          ['公升', '毫升', 1000, ['公尺', '毫米'], (n, u, x) => `一桶羊奶有 ${n} ${u}，標籤只寫 ${x}`],
          ['小時', '分鐘', 60, ['秒', '天'], (n, u, x) => `烤一爐麵包要 ${n} ${u}，標籤只寫 ${x}`]];
        const [big, small, rate, other, say] = r.of(d), n = rate === 10 ? r.n(11, 98) : r.n(2, 9), down = r.n(0, 1) === 0, [from, to] = down ? [big, small] : [small, big], [x, y] = down ? [n, n * rate] : [n * rate, n];
        return { q: `「單位」消失了。${say(`${x}`, from, `${y}`)}。標籤少了哪個單位？`, a: to, w: [from, ...other], s: `1 ${big} = ${rate} ${small}，所以 ${x} ${from}就是 ${y} ${to}。單位回來以後，光看標籤就不會弄錯了。` }; },
      (r) => { const a = r.n(3100, 9800), b = r.n(1050, a - 900), slips = subSlips(a, b), x = bare(slips);
        return slips.length < 3 || x === a - b ? null : { q: `「退位」消失了，每一位都用大的減小的。${a} − ${b} 會算成多少？`, a: x, w: [a - b, ...slips.slice(0, -1), x + 100, x + 10], s: `每一位都用大的減小的，會算成 ${x}。退位回來以後，不夠減就向前一位借 1，${a} − ${b} = ${a - b}。` }; },
    ],
    3: [
      (r) => { const k = r.n(4, 9), q = r.n(12, 38), m = r.n(1, k - 1), a = k * q + m;
        return { q: `「餘數」消失了。帳本只寫：${a} 顆果子，每 ${k} 顆裝一袋，裝滿 ${q} 袋。有幾顆被忘記了？`, a: m, u: '顆', w: [k - m, k, m + 1, m + 2, m + 3], s: `裝進袋子的有 ${k} × ${q} = ${k * q} 顆，${a} − ${k * q} = ${m}，有 ${m} 顆被忘記了。餘數回來以後，最後那幾顆也有人記得。` }; },
      (r) => { const a = r.n(1200, 6900), b = r.n(385, 9990 - a), slips = addSlips(a, b), x = a + b - bare(slips);
        return slips.length < 3 ? null : { q: `「進位」消失了。每一位滿 10，那個 10 就不見。${a} + ${b} 會比原來少多少？`, a: x, w: [1110, 1100, 1010, 110, 10, 100, 1000], s: `少掉的就是每一個沒進上去的 10、100 或 1000。正確是 ${a + b}，現在算成 ${bare(slips)}，${a + b} − ${bare(slips)} = ${x}。進位回來以後，帳本就對得上了。` }; },
      (r) => { const p = r.of([r.n(1, 9) * 100 + r.n(1, 9), r.n(11, 99) * 10]), x = noZero(p), k = r.n(3, 8);
        return { q: `「0」消失了，價牌上的 ${p} 元變成 ${x} 元。買 ${k} 個，一共會少付幾元？`, a: (p - x) * k, u: '元', w: [p - x, x * k, p * k, (p - x) * (k + 1)], s: `一個少付 ${p} − ${x} = ${p - x} 元，買 ${k} 個就少付 ${p - x} × ${k} = ${(p - x) * k} 元。0 回來以後，老闆才不會虧錢。` }; },
    ],
  },
};

const plus = ([a, b]: Frac, [c, d]: Frac): Frac => [a * d + c * b, b * d];
const minus = ([a, b]: Frac, [c, d]: Frac): Frac => [a * d - c * b, b * d];

export const LOST5: Skill = {
  id: 'lost', unitId: 'math-5-operations', codes: ['R-5-1', 'N-5-4', 'N-5-8', 'N-5-13'], name: '消失的規則', make: {
    1: [
      (r) => { const a = r.n(11, 60), b = r.n(4, 40), c = r.n(3, 9), x = a + b * c;
        return { q: `「括號」消失了。(${a} + ${b}) × ${c} 變成 ${a} + ${b} × ${c}，會算成多少？`, a: x, w: [(a + b) * c, a * c + b, a + b + c, x + c], s: `沒有括號，就要先乘再加：${b} × ${c} = ${b * c}，${a} + ${b * c} = ${x}。括號回來以後，先算 ${a} + ${b} = ${a + b}，再乘以 ${c}，才是 ${(a + b) * c}。` }; },
      (r) => { const p = r.n(1, 2), q = r.n(0, 1), a = r.n(101, 989), b = r.n(12, 98), x = 10 ** (p + q);
        return a % 10 === 0 || b % 10 === 0 ? null : { q: `「小數點」消失了。${tidy(a / 10 ** p)} × ${tidy(b / 10 ** q)} 被寫成 ${a} × ${b}，算出來的積是原來的幾倍？`, a: x, u: '倍', w: [10, 100, 1000, (p + q) * 10], s: `小數點往右移一位就是 10 倍。這裡兩個數一共少了 ${p + q} 位小數，所以是 ${x} 倍。小數點回來以後，積也跟著回到原來的大小。` }; },
    ],
    2: [
      (r) => { const p = r.n(1, 2), q = r.n(0, 1), a = r.n(12, 98), b = r.n(12, 98), x = a * b, t = tidy(x / 10 ** (p + q));
        return a % 10 === 0 || b % 10 === 0 || x % 10 === 0 ? null : { q: `「小數點」消失了，帳本上寫著 ${a} × ${b} = ${x}。原來的算式是 ${tidy(a / 10 ** p)} × ${tidy(b / 10 ** q)}，原來的積是多少？`, a: t, w: [1, 2, 3].map((n) => tidy(x / 10 ** n)).concat(x), s: `原來兩個數一共有 ${p + q} 位小數，積也要有 ${p + q} 位小數，所以是 ${t}。小數點回來以後，帳本就不會大得嚇人了。` }; },
      (r) => { const b = r.n(21, 90), c = r.n(12, 60), a = b + c + r.n(15, 200);
        return b === c || b === 2 * c ? null : { q: `「括號」消失了。${a} − (${b} + ${c}) 變成 ${a} − ${b} + ${c}，答案會比原來多多少？`, a: 2 * c, w: [c, b, b + c, 2 * b], s: `原來是 ${a} − ${b + c} = ${a - b - c}，現在是 ${a - b} + ${c} = ${a - b + c}。該減的 ${c} 反而加了回來，一來一回多了 ${c} × 2 = ${2 * c}。括號回來以後，兩樣才會一起減掉。` }; },
      (r) => { const [from, to, rate, other, thing] = r.of([['公頃', '公畝', 100, ['平方公尺', '平方公里'], '一塊田的面積'], ['公畝', '平方公尺', 100, ['公頃', '平方公里'], '一片菜園的面積'], ['公頃', '平方公尺', 10000, ['公畝', '平方公里'], '一座果園的面積'], ['平方公里', '公頃', 100, ['公畝', '平方公尺'], '一座森林的面積'], ['公噸', '公斤', 1000, ['公克', '公升'], '一車石材的重量']] as const), n = r.n(12, 98) / 10;
        return Number.isInteger(n) ? null : { q: `「單位」消失了。${thing}是 ${n} ${from}，石碑上卻只刻著 ${tidy(n * rate)}。石碑上少了哪個單位？`, a: to, w: [from, ...other], s: `1 ${from} = ${rate} ${to}，${n} × ${rate} = ${tidy(n * rate)}，所以少的是「${to}」。單位回來以後，大家才知道這個數字在說多大。` }; },
    ],
    3: [
      (r) => { const d = r.n(2, 7), e = r.n(2, 7), x: Frac = [r.n(1, d - 1), d], y: Frac = [r.n(1, e - 1), e], sum = plus(x, y), odd: Frac = [x[0] + y[0], d + e], a = minus(sum, odd), t = (v: Frac) => `${v[0]}/${v[1]}`;
        return d === e || gcd(...x) > 1 || gcd(...y) > 1 || a[1] / gcd(...a) > 90 ? null : { q: `「通分」消失了，大家只好分子加分子、分母加分母。${t(x)} + ${t(y)} 這樣算，會比正確答案少多少？`, a, w: [odd, sum, plus(sum, odd), [Math.abs(x[0] * e - y[0] * d), d * e], [1, d + e]], s: `正確答案是 ${lowest(sum)}，亂加會變成 ${lowest(odd)}，少了 ${lowest(sum)} − ${lowest(odd)} = ${lowest(a)}。通分回來以後，兩份切得一樣大，才能放在一起數。` }; },
      (r) => { const a = r.n(12, 98), k = r.n(3, 9), v = tidy(a / 10), x = tidy((a - v) * k);
        return a % 10 === 0 ? null : { q: `「小數點」消失了，一袋麥子 ${v} 公斤，帳本寫成 ${a} 公斤。搬了 ${k} 袋，帳本一共會多記幾公斤？`, a: x, u: '公斤', w: [a * k, tidy(v * k), tidy(a - v), (a - Math.floor(v)) * k, (a - Math.ceil(v)) * k], s: `一袋多記 ${a} − ${v} = ${tidy(a - v)} 公斤，${k} 袋就多記 ${tidy(a - v)} × ${k} = ${x} 公斤。小數點回來以後，牛車才不會白跑一趟。` }; },
      (r) => { const a = r.n(3, 15), b = r.n(2, 9), c = r.n(6, 12), d = r.n(2, c - 2);
        const all: [string, number, string][] = [
          [`(${a} + ${b}) × ${c} − ${d}`, (a + b) * c - d, `先算 ${a} + ${b} = ${a + b}`],
          [`${a} + ${b} × (${c} − ${d})`, a + b * (c - d), `先算 ${c} − ${d} = ${c - d}`],
          [`(${a} + ${b}) × (${c} − ${d})`, (a + b) * (c - d), `先算 ${a} + ${b} = ${a + b} 和 ${c} − ${d} = ${c - d}`],
          [`(${a} + ${b} × ${c}) − ${d}`, a + b * c - d, `先算 ${b} × ${c} = ${b * c}`]];
        const [text, x, why] = all[r.n(0, 2)]!;
        return new Set(all.map((v) => v[1])).size < 4 ? null : { q: `「括號」消失了，算式只剩 ${a} + ${b} × ${c} − ${d}，但原來的答案是 ${x}。括號原來在哪裡？`, a: text, w: all.filter((v) => v[0] !== text).map((v) => v[0]), s: `把四種寫法都算一遍，只有這一種會得到 ${x}：${why}，再往下算，${text} = ${x}。括號回來以後，誰先誰後就清楚了。` }; },
    ],
  },
};
