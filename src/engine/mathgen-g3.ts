/** 三年級數學的出題句型。範圍依領綱 N-3、S-3、R-3：不出周長、角度、四捨五入、公里、約分與兩位數除數 */
import { addSlips, divSlips, enough, gcd, mulSlips, subSlips, versus, type Draft, type Frac, type Level, type Make, type Rng, type Skill } from './mathgen-core.ts';

/** 兩階單位的寫法，例如 35 毫米寫成 3 公分 5 毫米 */
const pair = (big: string, small: string, rate: number) => (n: number): string =>
  [[Math.floor(n / rate), big], [n % rate, small]].filter(([v]) => v !== 0).map(([v, u]) => `${v} ${u}`).join(' ') || `0 ${small}`;
const cm = pair('公分', '毫米', 10), litre = pair('公升', '毫升', 1000), kilo = pair('公斤', '公克', 1000), span = pair('小時', '分鐘', 60);
/** 從午夜起算的分鐘數，寫成上午、中午、下午 */
const clock = (t: number): string => {
  const h = Math.floor(t / 60), m = t % 60;
  return `${h < 12 ? '上午' : h === 12 ? '中午' : '下午'} ${h > 12 ? h - 12 : h} 時${m ? ` ${m} 分` : ''}`;
};

/** 四樣東西比大小：有的寫複名數，有的只寫小單位，要先換成同一種 */
function longest(r: Rng, names: readonly string[], values: number[], show: (n: number) => string, unit: string, ask: readonly [string, string], lead: string): Draft | null {
  if (new Set(values).size < 4) return null;
  const top = r.n(0, 1) === 0, best = top ? Math.max(...values) : Math.min(...values), at = values.indexOf(best);
  const text = values.map((v, i) => `${names[i]} ${i % 2 === 0 ? show(v) : `${v} ${unit}`}`);
  return { q: `${lead}${text.join('、')}。哪${lead ? '個' : '一個'}${top ? ask[0] : ask[1]}？`, a: names[at]!, w: names.filter((_, i) => i !== at),
    s: `先換成同一種單位再比：${names.map((n, i) => `${n} ${values[i]} ${unit}`).join('、')}，所以${names[at]}${top ? ask[0] : ask[1]}。單位不同時不能直接比數字。` };
}

const G = (one: Make[], two: Make[], three: Make[]): Readonly<Record<Level, readonly Make[]>> => ({ 1: one, 2: two, 3: three });
const COLORS = ['紅', '黃', '藍', '綠', '白', '紫'];
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

const add = (q: (a: number, b: number, r: Rng) => string, u?: string): Make => (r) => {
  const a = r.n(1200, 6900), b = r.n(385, 9990 - a), slips = addSlips(a, b);
  if (slips.length < 3) return null;
  return { q: q(a, b, r), a: a + b, w: [...slips.reverse(), Math.abs(a - b)], ...(u ? { u } : {}), s: `從個位加起，滿 10 就向前一位進 1：${a} + ${b} = ${a + b}。每一位都忘了進位會算成 ${slips[0]}。` };
};
const sub = (q: (a: number, b: number, r: Rng) => string, u?: string): Make => (r) => {
  const a = r.n(2000, 9800), b = r.n(385, a - 300), slips = subSlips(a, b);
  if (slips.length < 3) return null;
  return { q: q(a, b, r), a: a - b, w: [...slips.reverse(), ...(a + b < 10000 ? [a + b] : [])], ...(u ? { u } : {}), s: `從個位減起，不夠減就向前一位借 1 當 10：${a} − ${b} = ${a - b}。每一位都拿大的減小的，會錯算成 ${slips[0]}。` };
};
const mul = (q: (a: number, k: number, r: Rng) => string, lo: number, hi: number, u?: string): Make => (r) => {
  const a = r.n(lo, hi), k = r.n(3, 9), [bare, ...rest] = mulSlips(a, k);
  if (a % 10 === 0 || bare === a * k) return null;
  return { q: q(a, k, r), a: a * k, w: [bare!, ...rest], ...(u ? { u } : {}), s: `每一位都乘以 ${k}，滿 10 要進位：${a} × ${k} = ${a * k}。忘了把進位加上去會算成 ${bare}。` };
};
const div = (q: (a: number, k: number, r: Rng) => string, lo: number, hi: number, u?: string): Make => (r) => {
  const k = r.n(3, 9), a = k * r.n(lo, hi), slips = divSlips(a, k);
  if (a > 999) return null;
  return { q: q(a, k, r), a: a / k, w: slips.filter((x) => x > 1), ...(u ? { u } : {}), s: `從最高位除起，剩下的要和下一位合起來再除：${a} ÷ ${k} = ${a / k}。用乘法檢查：${a / k} × ${k} = ${a}。` };
};
/** 有餘數的除法；q 是商、x 是餘數 */
const rem = (body: (a: number, k: number, q: number, x: number, r: Rng) => Draft | null, lo = 11, hi = 60): Make => (r) => {
  const k = r.n(4, 9), q = r.n(lo, hi), x = r.n(1, k - 1);
  return body(k * q + x, k, q, x, r);
};

/** 換成小單位、換成大單位 */
const conv = (big: string, small: string, rate: number, item: (r: Rng) => string, hi: number, step: number): Make[] => {
  const show = pair(big, small, rate);
  const pick = (r: Rng) => [r.n(2, hi), r.n(1, Math.min(rate, 1000) / step - 1) * step] as const;
  return [
    (r) => { const [a, b] = pick(r); return { q: `${item(r)} ${a} ${big} ${b} ${small}，等於幾${small}？`, a: a * rate + b, w: [a * (rate === 10 ? 100 : rate / 10) + b, a + b, Number(`${a}${b}`), a * rate, a * rate + b * 10], u: small, s: `1 ${big}是 ${rate} ${small}，${a} × ${rate} = ${a * rate}，再加上 ${b}，是 ${a * rate + b} ${small}。不能直接把 ${a} 和 ${b} 加起來或接在一起。` }; },
    (r) => { const [a, b] = pick(r), n = a * rate + b; return { q: `${item(r)} ${n} ${small}，是幾${big}幾${small}？`, a: show(n), w: [...(n >= 100 ? [`${Math.floor(n / 100)} ${big}${n % 100 ? ` ${n % 100} ${small}` : ''}`] : []), `${b} ${big} ${a} ${small}`, `${a} ${big} ${b * 10} ${small}`, `${a * 10} ${big} ${b} ${small}`, `${a + 1} ${big} ${b} ${small}`], s: `${rate} ${small}是 1 ${big}。${n} 裡有 ${a} 個 ${rate}，還多 ${b}，所以是 ${show(n)}。` }; },
  ];
};
/** 複名數相減要退位、相加要進位 */
const minus = (q: (x: string, y: string, r: Rng) => string, show: (n: number) => string, rate: number, step: number, hi: number, small: string, big: string): Make => (r) => {
  const a = r.n(3, hi), c = r.n(1, a - 2), d = r.n(2, rate / step - 1) * step, b = r.n(0, d / step - 1) * step, x = a * rate + b, y = c * rate + d;
  return { q: q(show(x), show(y), r), a: x - y, w: [x - y + rate, (a - c) * rate + (d - b), x + y, x - y - rate + step], f: show, s: `${show(x)}是 ${x} ${small}，${show(y)}是 ${y} ${small}，${x} − ${y} = ${x - y}，也就是${show(x - y)}。${b} 不夠減 ${d}，要先退 1 ${big}當 ${rate} ${small}，退位後不要忘了少 1 ${big}。` };
};
const plus = (q: (x: string, y: string, r: Rng) => string, show: (n: number) => string, rate: number, step: number, hi: number, small: string, big: string): Make => (r) => {
  const x = r.n(1, hi) * rate + r.n(1, rate / step - 1) * step, y = r.n(1, hi) * rate + r.n(1, rate / step - 1) * step;
  if ((x % rate) + (y % rate) < rate) return null;
  return { q: q(show(x), show(y), r), a: x + y, w: [x + y - rate, Math.abs(x - y), x + y + rate, x + y - (x + y) % rate], f: show, s: `${show(x)}是 ${x} ${small}，${show(y)}是 ${y} ${small}，${x} + ${y} = ${x + y}，也就是${show(x + y)}。滿 ${rate} ${small}要進 1 ${big}，忘了進位就會少算。` };
};

/** 同分母分數；三年級不約分，所以答案本身就要是最簡 */
const parts = (r: Rng, make: (d: number) => number[], result: (n: number[]) => number): { d: number; n: number[]; x: number } | null => {
  const d = r.n(5, 12), n = make(d), x = result(n);
  return x > 0 && n.every((v) => v > 0 && v < d) && (x === d || (gcd(x, d) === 1 && x < d)) ? { d, n, x } : null;
};
const fsum = (q: (a: string, b: string, r: Rng) => string, u?: string): Make => (r) => {
  const t = parts(r, (d) => [r.n(1, d - 2), r.n(1, d - 2)], ([a, b]) => a! + b!);
  if (!t) return null;
  const { d, n: [a, b], x } = t as { d: number; n: [number, number]; x: number };
  return { q: q(`${a}/${d}`, `${b}/${d}`, r), a: [x, d], w: [[x, 2 * d], [Math.abs(a - b) || a, d], [a * b, d], [x + 1, d], [x - 1, d]], ...(u ? { u } : {}), s: `分母相同，每一份一樣大，只要把份數相加：${a}/${d} + ${b}/${d} = ${x}/${d}${x === d ? '，剛好是 1' : ''}。分母不可以也加起來變成 ${2 * d}。` };
};
const fdiff = (q: (a: string, b: string, r: Rng) => string, u?: string): Make => (r) => {
  const t = parts(r, (d) => [r.n(3, d - 1), r.n(1, d - 2)], ([a, b]) => a! - b!);
  if (!t) return null;
  const { d, n: [a, b], x } = t as { d: number; n: [number, number]; x: number };
  return { q: q(`${a}/${d}`, `${b}/${d}`, r), a: [x, d], w: [[a + b, d], [x + 1, d], [x, 2 * d], [d - x, d], [b, d]], ...(u ? { u } : {}), s: `分母相同，把份數相減就好：${a}/${d} − ${b}/${d} = ${x}/${d}。分母表示平分成幾份，不會跟著變。` };
};

/** 一位小數，用 0.1 的個數來算 */
const t1 = (n: number): number => n / 10;
const dsum = (q: (a: number, b: number, r: Rng) => string, lo: number, hi: number, u?: string): Make => (r) => {
  const a = r.n(lo, hi), b = r.n(lo, hi);
  if (a % 10 === 0 || b % 10 === 0 || (a % 10) + (b % 10) <= 10) return null;
  return { q: q(t1(a), t1(b), r), a: t1(a + b), w: [t1(a + b - 10), t1(Math.abs(a - b)), a + b, t1(a + b + 10)], ...(u ? { u } : {}), s: `小數點對齊再相加：${t1(a)} + ${t1(b)} = ${t1(a + b)}。十分位滿 10 要進 1 到個位，忘了進位會算成 ${t1(a + b - 10)}。` };
};
const ddiff = (q: (a: number, b: number, r: Rng) => string, lo: number, hi: number, u?: string): Make => (r) => {
  const a = r.n(lo + 15, hi), b = r.n(lo, a - 6);
  if (b % 10 === 0 || a % 10 >= b % 10 || a - b <= 10) return null;
  return { q: q(t1(a), t1(b), r), a: t1(a - b), w: [t1(a - b + 10), t1(a + b), t1(Math.floor(a / 10) * 10 - Math.floor(b / 10) * 10 + (b % 10) - (a % 10)), a - b], ...(u ? { u } : {}), s: `小數點對齊再相減：${t1(a)} − ${t1(b)} = ${t1(a - b)}。十分位不夠減，要向個位借 1；忘了退位會算成 ${t1(a - b + 10)}。` };
};

export const GRADE3: readonly Skill[] = [
  { id: 'add', unitId: 'math-3-number', codes: ['N-3-2'], name: '四位數加法', make: G([
    add((a, b) => `${a} + ${b} = ？`),
    add((a, b) => `${a} 和 ${b} 合起來是多少？`),
    add((a, b) => `比 ${a} 多 ${b} 的數是多少？`),
  ], [
    add((a, b) => `糧倉原有 ${a} 袋麥子，秋收後又送進 ${b} 袋，現在一共有幾袋？`, '袋'),
    add((a, b, r) => `${r.of(['海港', '漁村', '小島'])}去年醃了 ${a} 條魚，今年比去年多醃 ${b} 條。今年醃了幾條？`, '條'),
    add((a, b, r) => `石匠修${r.of(['橋', '城牆', '水井'])}，第一個月用了 ${a} 塊石磚，第二個月用了 ${b} 塊，兩個月一共用了幾塊？`, '塊'),
    add((a, b, r) => `${r.who()}爬山，上午走了 ${a} 步，下午走了 ${b} 步，這一天一共走了幾步？`, '步'),
  ], [
    (r) => { const a = r.n(450, 3200), b = r.n(450, 3200), c = r.n(450, 3200); return { q: `磨坊賣出 ${a} 袋麵粉，送走 ${b} 袋，最後剩下 ${c} 袋。磨坊原來有幾袋？`, a: a + b + c, w: [a + b, b + c, a + c, a + b + c - 100], u: '袋', s: `倒過來想，把賣出和送走的都加回去：${a} + ${b} + ${c} = ${a + b + c}。少加一項就不是原來的數量。` }; },
    (r) => { const a = r.n(1200, 3900), b = r.n(385, 1900); return { q: `東倉有 ${a} 根木柴，西倉比東倉多 ${b} 根。兩個倉庫一共有幾根？`, a: 2 * a + b, w: [a + b, 2 * a - b, 2 * a, a + 2 * b], u: '根', s: `先算西倉：${a} + ${b} = ${a + b}，再加上東倉：${a + b} + ${a} = ${2 * a + b}。${a + b} 只是西倉的數量。` }; },
    (r) => {
      const a = r.n(1200, 5900), b = r.n(1200, 9900 - a), slips = addSlips(a, b);
      if (slips.length < 4) return null;
      const said = ['個位滿 10，忘了進到十位', '十位滿 10，忘了進到百位', '百位滿 10，忘了進到千位'], i = r.n(0, 2);
      return { q: `${r.who()}算 ${a} + ${b}，寫成 ${slips[i]}。最可能錯在哪裡？`, a: said[i]!, w: [...said, '把加法看成減法'], s: `正確答案是 ${a} + ${b} = ${a + b}，${a + b} − ${slips[i]} = ${10 ** (i + 1)}，少的正好是${['個位', '十位', '百位'][i]}進上去的那個 1。` };
    },
  ]) },
  { id: 'sub', unitId: 'math-3-number', codes: ['N-3-2'], name: '四位數減法', make: G([
    sub((a, b) => `${a} − ${b} = ？`),
    sub((a, b) => `比 ${a} 少 ${b} 的數是多少？`),
    sub((a, b) => `${a} 和 ${b} 相差多少？`),
  ], [
    sub((a, b, r) => `港口倉庫有 ${a} 桶${r.of(['鹽', '魚乾', '燈油'])}，裝船運走 ${b} 桶，還剩幾桶？`, '桶'),
    sub((a, b, r) => `上山的石階有 ${a} 級，${r.who()}已經走了 ${b} 級，還要走幾級才到山頂？`, '級'),
    sub((a, b, r) => `東村收了 ${a} 顆${r.of(['南瓜', '高麗菜', '蘋果'])}，西村收了 ${b} 顆，東村比西村多收幾顆？`, '顆'),
    sub((a, b) => `修橋要 ${a} 塊石磚，已經運來 ${b} 塊，還差幾塊？`, '塊'),
  ], [
    (r) => { const b = r.n(185, 890), n = r.n(1300, 6000), x = n + b; return { q: `${r.who()}把「減 ${b}」看成「加 ${b}」，算出 ${x}。正確的答案應該是多少？`, a: n - b, w: [n, x + b, n - b + 100, n - b + 10], s: `先還原題目裡的數：${x} − ${b} = ${n}，再照題目減一次：${n} − ${b} = ${n - b}。只減一次得到的 ${n}，是還沒開始算的那個數。` }; },
    (r) => { const a = r.n(3200, 7800), b = r.n(600, 2600), c = r.n(300, 1900); return { q: `糧倉有 ${a} 袋麥子，運走 ${b} 袋後，又送進 ${c} 袋。現在有幾袋？`, a: a - b + c, w: [a - b, a - b - c, a + b + c, a + b - c], u: '袋', s: `運走用減的：${a} − ${b} = ${a - b}；送進來用加的：${a - b} + ${c} = ${a - b + c}。把送進的也減掉就錯了。` }; },
    (r) => { const a = r.n(1100, 3800), b = r.n(1100, 3800), t = a + b + r.n(320, 2300); return { q: `城牆要用 ${t} 塊石磚，北村送來 ${a} 塊，南村送來 ${b} 塊，還差幾塊？`, a: t - a - b, w: [t - a, t - b, a + b, t - a - b + 100], u: '塊', s: `先算兩村一共送來 ${a} + ${b} = ${a + b}，再算還差 ${t} − ${a + b} = ${t - a - b}。兩村送來的都要扣掉。` }; },
  ]) },
  { id: 'mul', unitId: 'math-3-muldiv', codes: ['N-3-3'], name: '二、三位數乘以一位數', make: G([
    mul((a, k) => `${a} × ${k} = ？`, 102, 989),
    mul((a, k) => `${k} 個 ${a} 合起來是多少？`, 23, 499),
    mul((a, k) => `${a} 的 ${k} 倍是多少？`, 23, 499),
  ], [
    mul((a, k, r) => `一袋${r.of(['麵粉', '燕麥', '豆子'])}重 ${a} 公斤，驢車載了 ${k} 袋，一共重幾公斤？`, 12, 48, '公斤'),
    mul((a, k, r) => `海港有 ${k} 艘漁船，每艘都捕到 ${a} 條${r.of(['鯡魚', '鱈魚', '沙丁魚'])}，一共捕到幾條？`, 112, 798, '條'),
    mul((a, k, r) => `${r.who()}每天走 ${a} 步到水井打水，${k} 天一共走了幾步？`, 124, 988, '步'),
    mul((a, k, r) => `一個${r.of(['陶碗', '木盤', '陶壺'])}賣 ${a} 元，買 ${k} 個要付幾元？`, 26, 189, '元'),
  ], [
    (r) => {
      const a = r.n(24, 68), b = r.n(24, 68), k = r.n(3, 9), m = r.n(3, 9), v = k === m ? null : versus('藍船', '紅船', a * k, b * m, a + k - (b + m), '多載', '人');
      return v && { q: `藍船每趟載 ${a} 人，跑了 ${k} 趟；紅船每趟載 ${b} 人，跑了 ${m} 趟。哪一艘載得多？多幾人？`, a: v.a, w: v.w, s: `藍船 ${a} × ${k} = ${a * k}，紅船 ${b} × ${m} = ${b * m}，相差 ${v.d}，${v.hi}比較多。要先各自算出總人數再比。` };
    },
    (r) => { const n = r.n(24, 189), k = r.n(3, 9); return { q: `${r.who()}把「乘以 ${k}」看成「加 ${k}」，算出 ${n + k}。正確的答案應該是多少？`, a: n * k, w: [(n + k) * k, n, mulSlips(n, k)[0]!, n * k - k], s: `先還原題目裡的數：${n + k} − ${k} = ${n}，再照題目乘：${n} × ${k} = ${n * k}。直接拿 ${n + k} 去乘就錯了。` }; },
    (r) => { const n = r.n(12, 48), m = r.n(3, 9), k = r.n(3, 9); return n * m > 400 ? null : { q: `一盒有 ${n} 根鐵釘，一箱裝 ${m} 盒。木匠買了 ${k} 箱，一共有幾根鐵釘？`, a: n * m * k, w: [n * m, n * k, n * (m + k), m * k], u: '根', s: `先算一箱：${n} × ${m} = ${n * m}，再算 ${k} 箱：${n * m} × ${k} = ${n * m * k}。${n * m} 根只是一箱的數量。` }; },
  ]) },
  { id: 'div', unitId: 'math-3-muldiv', codes: ['N-3-4', 'N-3-5'], name: '除以一位數', make: G([
    div((a, k) => `${a} ÷ ${k} = ？`, 21, 240),
    div((a, k) => `把 ${a} 平分成 ${k} 份，每份是多少？`, 21, 240),
    div((a, k) => `${a} 裡面有幾個 ${k}？`, 21, 240),
  ], [
    div((a, k, r) => `漁夫把 ${a} 條${r.of(['鯡魚', '沙丁魚', '小鱈魚'])}平分給 ${k} 戶人家，每戶分到幾條？`, 12, 130, '條'),
    div((a, k, r) => `${r.who()}有 ${a} 根蠟燭，每 ${k} 根裝成一盒，全部剛好裝完，可以裝成幾盒？`, 12, 130, '盒'),
    div((a, k) => `磨坊 ${k} 天磨了 ${a} 袋麵粉，每天磨得一樣多。一天磨幾袋？`, 12, 110, '袋'),
    div((a, k, r) => `買 ${k} 條一樣的${r.of(['麻繩', '毛毯', '頭巾'])}要付 ${a} 元，一條是幾元？`, 14, 160, '元'),
  ], [
    (r) => { const k = r.n(3, 6), j = r.n(4, 27), n = k * j; return n * k > 999 ? null : { q: `${r.who()}把「除以 ${k}」看成「乘以 ${k}」，算出 ${n * k}。正確的答案應該是多少？`, a: j, w: [n, n - k, j + k, j + 1, n * k - k], s: `先用除法還原題目裡的數：${n * k} ÷ ${k} = ${n}，再照題目除一次：${n} ÷ ${k} = ${j}。只除一次得到的 ${n}，是還沒開始算的那個數。` }; },
    (r) => {
      const k = r.n(3, 9), m = r.n(3, 9), p = r.n(12, 48), t = r.n(12, 48), a = k * p, b = m * t, v = k === m ? null : versus('甲攤', '乙攤', t, p, a - b, '每顆便宜', '元');
      return v && { q: `甲攤 ${k} 顆甜瓜賣 ${a} 元，乙攤 ${m} 顆賣 ${b} 元。哪一攤每顆比較便宜？便宜幾元？`, a: v.a, w: v.w, s: `先算一顆的價錢：甲攤 ${a} ÷ ${k} = ${p}（元），乙攤 ${b} ÷ ${m} = ${t}（元），所以${v.hi}每顆便宜 ${v.d} 元。顆數不同，不能直接比總價。` };
    },
    (r) => { const k = r.n(3, 9), j = r.n(12, 96), b = k * r.n(3, 9) + r.n(0, 1) * k, a = k * j + b; return a > 999 ? null : { q: `${r.who()}撿了 ${a} 顆栗子，先留下 ${b} 顆，其餘平分給 ${k} 個孩子。每個孩子分到幾顆？`, a: j, w: [a / k, (a + b) / k, a - b, j + 1], u: '顆', s: `先扣掉留下的：${a} − ${b} = ${a - b}，再平分：${a - b} ÷ ${k} = ${j}。直接用 ${a} 去除，就把留下的也分掉了。` }; },
  ]) },
  { id: 'rem', unitId: 'math-3-muldiv', codes: ['N-3-5'], name: '餘數的判讀', make: G([
    rem((a, k, q, x) => ({ q: `${a} ÷ ${k} 的商和餘數各是多少？`, a: `商 ${q}，餘數 ${x}`, w: [`商 ${q - 1}，餘數 ${x + k}`, `商 ${q + 1}，餘數 ${k - x}`, `商 ${x}，餘數 ${q}`, `商 ${q}，餘數 ${x + 1}`], s: `${k} × ${q} = ${k * q}，${a} − ${k * q} = ${x}，所以商是 ${q}，餘數是 ${x}。餘數一定要比除數 ${k} 小。` })),
    rem((a, k, q, x, r) => { const t = r.of(['栗子', '核桃', '雞蛋', '李子']); return { q: `有 ${a} 顆${t}，每 ${k} 顆裝一籃，最多裝滿幾籃？還剩幾顆？`, a: `${q} 籃，剩 ${x} 顆`, w: [`${q - 1} 籃，剩 ${x + k} 顆`, `${q + 1} 籃，剩 ${k - x} 顆`, `${x} 籃，剩 ${q} 顆`, `${q} 籃，剩 ${x + 1} 顆`], s: `${k} × ${q} = ${k * q}，${a} − ${k * q} = ${x}，裝滿 ${q} 籃，剩 ${x} 顆。剩下的如果比 ${k} 多，就還能再裝一籃。` }; }),
  ], [
    rem((a, k, q, x, r) => ({ q: `${a} 個${r.of(['旅人', '村民', '士兵'])}要過河，每艘小船最多坐 ${k} 人。至少要幾艘船，才能一次全部過河？`, a: q + 1, w: [q, q + 2, q - 1, q + x], u: '艘', s: `${k} × ${q} = ${k * q}，坐滿 ${q} 艘後還有 ${x} 人，也要再一艘，${q} + 1 = ${q + 1}。只算 ${q} 艘，那 ${x} 個人就過不了河。` })),
    rem((a, k, q, x, r) => ({ q: `木匠有 ${a} 塊木板，每 ${k} 塊可以做一張${r.of(['長椅', '桌子', '木床'])}。最多能做成幾張？`, a: q, w: [q + 1, q - 1, q + x, x], u: '張', s: `${k} × ${q} = ${k * q}，還剩 ${x} 塊，不夠再做一張，所以最多 ${q} 張。這裡的餘數不能進成一張。` })),
    rem((a, k, q, x, r) => ({ q: `把 ${a} 顆${r.of(['蘋果', '梨子', '洋蔥', '馬鈴薯'])}平分給 ${k} 戶人家，每戶盡量多分。最後剩下幾顆？`, a: x, w: [k - x, q, x + k, x + 1], u: '顆', s: `每戶 ${q} 顆，共分掉 ${k} × ${q} = ${k * q}（顆），剩下 ${a} − ${k * q} = ${x}（顆）。${q} 是每戶分到的，不是剩下的。` })),
  ], [
    rem((a, k, q, x, r) => { const t = r.n(3, 9); return { q: `${a} 個旅人排隊進城，每 ${k} 人查驗一次，每次要 ${t} 分鐘。全部查完要幾分鐘？`, a: (q + 1) * t, w: [q * t, q + 1, (q + 1) * t + t, q * t + x], u: '分鐘', s: `${k} × ${q} = ${k * q}，查 ${q} 次後還有 ${x} 人，要再查一次，共 ${q + 1} 次。${q + 1} × ${t} = ${(q + 1) * t}。不要漏掉最後那幾個人。` }; }, 11, 30),
    rem((a, k, q, x, r) => ({ q: `${r.who()}有 ${a} 顆${r.of(['雞蛋', '鴨蛋', '橘子'])}，每 ${k} 顆裝一籃，最後一籃沒裝滿。至少再補幾顆，最後一籃才會滿？`, a: k - x, w: [x, k + x, q, k - x + 1, k], u: '顆', s: `${k} × ${q} = ${k * q}，還剩 ${x} 顆放在最後一籃。裝滿要 ${k} 顆，${k} − ${x} = ${k - x}。餘數 ${x} 是已經有的，不是要補的。` })),
    rem((a, k, q, x, r) => { const m = r.n(4, 9), y = a % m; return m === k || y === 0 ? null : { q: `一個數除以 ${k}，商是 ${q}，餘數是 ${x}。這個數改成除以 ${m}，餘數是多少？`, a: y, w: [x, (k * q) % m, m - y, Math.floor(a / m), y + m], s: `先還原這個數：${k} × ${q} = ${k * q}，${k * q} + ${x} = ${a}。再算 ${m} × ${Math.floor(a / m)} = ${a - y}，${a} − ${a - y} = ${y}。還原時不要忘了加餘數 ${x}。` }; }),
  ]) },
  { id: 'two', unitId: 'math-3-muldiv', codes: ['N-3-7'], name: '兩步驟問題', make: G([
    (r) => { const n = r.n(12, 48), k = r.n(3, 9), b = r.n(5, n * 2); return n * k - b < 5 ? null : { q: `${r.who()}有 ${k} 袋${r.of(['栗子', '核桃', '杏仁'])}，每袋 ${n} 顆，吃掉 ${b} 顆後還剩幾顆？`, a: n * k - b, w: [n * k, n * k + b, Math.abs(n - b) * k, n * k - b + 10], u: '顆', s: `先算原來有幾顆：${n} × ${k} = ${n * k}，再減掉吃的：${n * k} − ${b} = ${n * k - b}。只算到 ${n * k} 是還沒吃之前的數量。` }; },
    (r) => { const k = r.n(3, 9), q = r.n(12, 58), a = r.n(20, k * q - 10), b = k * q - a, [x, y] = r.people(2); return b < 10 ? null : { q: `${x}摘了 ${a} 顆李子，${y}摘了 ${b} 顆。合起來平分成 ${k} 籃，每籃幾顆？`, a: q, w: [a + b, Math.floor(a / k), Math.floor(b / k), q + 1, q - 1], u: '顆', s: `先合起來：${a} + ${b} = ${a + b}，再平分：${a + b} ÷ ${k} = ${q}。要兩個人的都算進去再分。` }; },
  ], [
    (r) => { const p = r.n(28, 145), k = r.n(3, 8), c = r.n(35, 290); return { q: `一張羊皮 ${p} 元，${r.who()}買了 ${k} 張，又買一把 ${c} 元的剪刀。一共要付幾元？`, a: p * k + c, w: [p + c, p * k, (p + c) * k, p * k - c], u: '元', s: `羊皮：${p} × ${k} = ${p * k}，再加剪刀：${p * k} + ${c} = ${p * k + c}。剪刀只買一把，不能也乘以 ${k}。` }; },
    (r) => { const n = r.n(4, 9), m = r.n(12, 48), a = n * m + r.n(18, 180); return { q: `木匠有 ${a} 根木條，做一張椅子要用 ${n} 根。做了 ${m} 張後，還剩幾根？`, a: a - n * m, w: [n * m, a - n - m, a - n * m + 10, a - n * (m - 1)], u: '根', s: `先算用掉的：${m} × ${n} = ${n * m}，再算剩下的：${a} − ${n * m} = ${a - n * m}。${n * m} 是用掉的，不是剩下的。` }; },
    (r) => { const m = r.n(3, 9), k = r.n(4, 9), a = r.n(12, 48), t = a * k; return t % m !== 0 || m === k ? null : { q: `${r.who()}每天撿 ${a} 根木柴，撿了 ${k} 天，再平分給 ${m} 戶鄰居。每戶分到幾根？`, a: t / m, w: [t, Math.floor(a / m), t / m + 1, t / m - 1, t - m], u: '根', s: `先算一共撿了 ${a} × ${k} = ${t}（根），再平分：${t} ÷ ${m} = ${t / m}（根）。要用全部的木柴去分。` }; },
  ], [
    (r) => { const x = r.n(18, 145), k = r.n(3, 8), [a, b] = r.people(2); return { q: `${a}存了 ${x} 元，${b}存的錢是${a}的 ${k} 倍。兩個人一共存了幾元？`, a: x * (k + 1), w: [x * k, x + k, x * k - x, x * k + k], u: '元', s: `先算${b}有 ${x} × ${k} = ${x * k}（元），再加上${a}的：${x * k} + ${x} = ${x * (k + 1)}（元）。${x * k} 元只是${b}一個人的。` }; },
    (r) => { const k = r.n(3, 9), p = r.n(24, 158), pay = r.of([200, 500, 1000]), c = pay - k * p; return c < 5 || k * p > 999 || c > k * p ? null : { q: `${r.who()}買了 ${k} 個一樣的陶碗，付 ${pay} 元，找回 ${c} 元。一個陶碗幾元？`, a: p, w: [k * p, (pay + c) / k, pay / k, c / k, p + 1, p - 1], u: '元', s: `先算陶碗一共花了 ${pay} − ${c} = ${k * p}（元），再平分：${k * p} ÷ ${k} = ${p}（元）。要先扣掉找回的錢再除。` }; },
    (r) => {
      const a = r.n(25, 180), b = r.n(12, 65), k = r.n(4, 9), have = a + b * k, need = Math.round((have + r.n(-90, 90)) / 5) * 5, v = enough(have, need, b * k - need, '元');
      return v && { q: `${r.who()}已經有 ${a} 元，以後每天再存 ${b} 元。${k} 天後，買得起 ${need} 元的斗篷嗎？`, a: v.a, w: v.w, s: `${k} 天存了 ${b} × ${k} = ${b * k}（元），加上原有的：${a} + ${b * k} = ${have}（元），和 ${need} 元比，${v.ok ? '夠買' : '還不夠'}。不要忘了原來就有的 ${a} 元。` };
    },
  ]) },
  { id: 'length', unitId: 'math-3-measure', codes: ['N-3-12'], name: '公分與毫米', make: G(
    conv('公分', '毫米', 10, (r) => `一${r.of(['根蠟燭長', '根鐵釘長', '枝羽毛筆長', '片橡葉寬', '條皮繩長', '把小刀長'])}`, 29, 1),
  [
    minus((x, y, r) => `一條${r.of(['麻繩', '緞帶', '皮帶'])}長 ${x}，剪掉 ${y} 後，還剩多長？`, cm, 10, 1, 48, '毫米', '公分'),
    plus((x, y, r) => `${r.who()}把長 ${x} 和 ${y} 的兩根木條接成一根，沒有重疊，接好後多長？`, cm, 10, 1, 32, '毫米', '公分'),
    (r) => { const t = r.n(12, 78), k = r.n(3, 9); return { q: `一塊${r.of(['木板', '石板', '磚頭'])}厚 ${t} 毫米，${k} 塊疊起來有多高？`, a: t * k, w: [t * k * 10, t * (k - 1), t + k, t * (k + 1)], f: cm, s: `${t} × ${k} = ${t * k}（毫米），10 毫米是 1 公分，所以是${cm(t * k)}。${t * k} 是毫米數，不能直接當成公分。` }; },
  ], [
    (r) => { const from = r.n(1, 6) * 10 + r.n(1, 9), to = from + r.n(25, 118); return { q: `尺的前端斷了。${r.of(['鐵釘', '鑰匙', '羽毛'])}的一端對齊 ${cm(from)}，另一端對齊 ${cm(to)}，它長多少？`, a: to - from, w: [to, to + from, to - from + 10, to - Math.floor(from / 10) * 10], f: cm, s: `沒有從 0 量起，要用後面的刻度減前面的刻度：${to} − ${from} = ${to - from}（毫米），是${cm(to - from)}。直接讀 ${cm(to)} 就多算了前面那一段。` }; },
    (r) => { const m = r.n(3, 9), len = r.n(8, 80); return (len * 10) % m !== 0 || len % m === 0 ? null : { q: `木匠把長 ${len} 公分的木條，鋸成每片厚 ${m} 毫米的木片，剛好鋸完。可以鋸成幾片？`, a: len * 10 / m, w: [Math.floor(len / m), len * 10, len * 10 / m - 1, len * 10 / m + 10], u: '片', s: `先換成一樣的單位：${len} 公分是 ${len * 10} 毫米，${len * 10} ÷ ${m} = ${len * 10 / m}（片）。公分不能直接除以毫米。` }; },
    (r) => { const base = r.n(8, 24) * 10; return longest(r, r.mix(['紅燭', '白燭', '黃燭', '黑燭']), [0, 0, 0, 0].map(() => base + r.n(1, 19)), cm, '毫米', ['最長', '最短'], '蠟燭長：'); },
  ]) },
  { id: 'liquid', unitId: 'math-3-measure', codes: ['N-3-15'], name: '公升與毫升', make: G(
    conv('公升', '毫升', 1000, (r) => `一桶${r.of(['羊奶', '蜂蜜', '燈油', '蘋果汁', '井水'])}有`, 9, 25),
  [
    minus((x, y, r) => `桶裡有 ${x} 的${r.of(['羊奶', '蘋果汁', '燈油'])}，倒出 ${y}，桶裡還剩多少？`, litre, 1000, 50, 9, '毫升', '公升'),
    plus((x, y, r) => `早上擠了 ${x} 的羊奶，傍晚又擠了 ${y}。${r.who()}這一天一共擠了多少？`, litre, 1000, 25, 6, '毫升', '公升'),
    (r) => { const v = r.n(5, 19) * 25, k = r.n(4, 9); return v * k < 1000 ? null : { q: `一碗${r.of(['熱湯', '麥粥', '蘋果汁'])}是 ${v} 毫升，盛滿 ${k} 碗，一共用了多少？`, a: v * k, w: [v * (k - 1), v * k + 1000, Math.floor(v * k / 1000) * 100 + v * k % 1000, v * (k + 1)], f: litre, s: `${v} × ${k} = ${v * k}（毫升），1000 毫升是 1 公升，所以是${litre(v * k)}。` }; },
  ], [
    (r) => { const v = r.n(3, 12) * 50, k = r.n(4, 8), a = v * k + r.n(3, 40) * 50; return { q: `一桶蜂蜜有 ${litre(a)}，每天用掉 ${v} 毫升，用了 ${k} 天後還剩多少？`, a: a - v * k, w: [a - v, v * k, a - v * (k - 1), a - v * k + 1000], f: litre, s: `先算用掉 ${v} × ${k} = ${v * k}（毫升），再用 ${a} − ${v * k} = ${a - v * k}（毫升），是${litre(a - v * k)}。只減一天的份就算錯了。` }; },
    (r) => { const v = r.n(3, 9) * 50, k = r.n(4, 9), x = r.n(2, 25) * 50; return { q: `${r.who()}的水袋倒滿 ${k} 個杯子後還剩 ${x} 毫升，每杯是 ${v} 毫升。水袋裡原來有多少水？`, a: v * k + x, w: [v * k, Math.abs(v * k - x), v + x, (v + x) * k], f: litre, s: `倒出去的有 ${v} × ${k} = ${v * k}（毫升），再加回剩下的：${v * k} + ${x} = ${v * k + x}（毫升）${v * k + x < 1000 ? '' : `，是${litre(v * k + x)}`}。` }; },
    (r) => { const base = r.n(1, 6) * 1000; return longest(r, r.mix(['木桶', '陶壺', '皮袋', '銅鍋']), [5, 50, 100, 25].map((s) => base + s * r.n(1, 9)), litre, '毫升', ['最多', '最少'], '水量：'); },
  ]) },
  { id: 'weight', unitId: 'math-3-measure', codes: ['N-3-16'], name: '公斤與公克', make: G(
    conv('公斤', '公克', 1000, (r) => `一${r.of(['袋麵粉重', '塊乳酪重', '籃蘋果重', '捆羊毛重', '塊鐵重'])}`, 9, 25),
  [
    minus((x, y, r) => `一袋${r.of(['麵粉', '鹽', '豆子'])}重 ${x}，${r.of(['做飯用掉', '分給鄰居', '賣掉'])} ${y}，還剩多重？`, kilo, 1000, 50, 9, '公克', '公斤'),
    plus((x, y, r) => `市集上，${r.who()}買了 ${x} 的馬鈴薯和 ${y} 的洋蔥，一共有多重？`, kilo, 1000, 25, 6, '公克', '公斤'),
    (r) => { const v = r.n(5, 19) * 25, k = r.n(4, 9); return v * k < 1000 ? null : { q: `一條${r.of(['黑麥麵包', '魚乾', '香腸'])}重 ${v} 公克，${k} 條一共有多重？`, a: v * k, w: [v * (k - 1), v * k + 1000, Math.floor(v * k / 1000) * 100 + v * k % 1000, v * (k + 1)], f: kilo, s: `${v} × ${k} = ${v * k}（公克），1000 公克是 1 公斤，所以是${kilo(v * k)}。` }; },
  ], [
    (r) => { const k = r.n(3, 9), v = r.n(16, 60) * 5, g = r.n(3, 9) * 50, t = v * k + g; return v * k > 999 || t <= 1000 ? null : { q: `籃子裝了 ${k} 顆一樣重的梨，連籃重 ${kilo(t)}，空籃重 ${g} 公克。一顆梨重幾公克？`, a: v, w: [Math.floor(t / k), v * k, Math.floor((t + g) / k), v + 10], u: '公克', s: `先扣掉籃子：${t} − ${g} = ${v * k}（公克），再平分：${v * k} ÷ ${k} = ${v}（公克）。沒扣掉籃子，就把籃子也當成梨了。` }; },
    (r) => { const have = r.n(2, 5) * 1000, v = r.n(5, 18) * 50, k = r.n(3, 8), left = have - v * k, over = enough(have, v * k, have - v, '公克'); return !over || Math.abs(left) > 1500 ? null : { q: `麵包師有 ${have / 1000} 公斤麵粉，烤一爐麵包要 ${v} 公克。想烤 ${k} 爐，麵粉夠嗎？`, a: over.a, w: [...over.w, `不夠，還差 ${v * k} 公克`], s: `${k} 爐要 ${v} × ${k} = ${v * k}（公克），${have / 1000} 公斤是 ${have} 公克，兩個相差 ${Math.abs(left)} 公克，所以${left > 0 ? '夠用' : '不夠'}。要先換成一樣的單位再比。` }; },
    (r) => { const base = r.n(1, 6) * 1000; return longest(r, r.mix(['乳酪', '火腿', '南瓜', '鐵鎚']), [5, 50, 100, 25].map((s) => base + s * r.n(1, 9)), kilo, '公克', ['最重', '最輕'], '秤重：'); },
  ]) },
  { id: 'time', unitId: 'math-3-measure', codes: ['N-3-17'], name: '時間與經過多久', make: G([
    (r) => { const a = r.n(2, 9), b = r.n(3, 57), t = r.of(['繞湖跑一圈', '跑到山下', '磨一把刀', '划船過河']); return { q: `${r.who()}${t}用了 ${a} 分 ${b} 秒，是幾秒？`, a: a * 60 + b, w: [a * 100 + b, a * 10 + b, a + b, a * 60], u: '秒', s: `1 分是 60 秒，${a} × 60 = ${a * 60}，再加 ${b}，是 ${a * 60 + b} 秒。1 分不是 100 秒，所以不是 ${a * 100 + b} 秒。` }; },
    (r) => { const a = r.n(2, 9), b = r.n(3, 57), t = r.of(['走一趟山路要', '燒一窯陶器要', '補一張漁網要', '划船到燈塔要']); return { q: `${r.who()}${t} ${a} 小時 ${b} 分鐘，是幾分鐘？`, a: a * 60 + b, w: [a * 100 + b, a * 10 + b, a + b, a * 60], u: '分鐘', s: `1 小時是 60 分鐘，${a} × 60 = ${a * 60}，再加 ${b}，是 ${a * 60 + b} 分鐘。1 小時不是 100 分鐘，所以不是 ${a * 100 + b} 分鐘。` }; },
    (r) => { const a = r.n(2, 6), b = r.n(2, 22), t = r.of(['商船出海', '信使趕路', '馬車趕路', '山羊走失']); return { q: `${t}${t === '山羊走失' ? '了' : '一共'} ${a} 日 ${b} 小時，是幾小時？`, a: a * 24 + b, w: [a * 12 + b, a * 10 + b, a + b, a * 60 + b], u: '小時', s: `1 日是 24 小時，${a} × 24 = ${a * 24}，再加 ${b}，是 ${a * 24 + b} 小時。1 日不是 12 小時，白天和晚上都要算。` }; },
  ], [
    (r) => { const from = r.n(6 * 12, 9 * 12) * 5 + r.n(0, 4), go = r.n(13, 32) * 5, to = from + go; return (from % 60) + (go % 60) <= 60 || to >= 720 ? null : { q: `${r.who()}${clock(from)}從磨坊出發，走了 ${span(go)}到市集。到達時是幾時幾分？`, a: to, w: [to - 60, to + 60, to + 20 < 720 ? to + 20 : to - 20, from - go > 0 ? from - go : to + 40], f: clock, s: `${from % 60} + ${go % 60} = ${from % 60 + go % 60}（分），滿 60 分要進 1 小時，所以是${clock(to)}。忘了進位會早 1 小時。` }; },
    (r) => { const from = r.n(6 * 60, 10 * 60), go = r.n(65, 220), to = from + go; return from % 60 <= to % 60 || to >= 720 || to % 60 === 0 ? null : { q: `${r.of(['陶壺', '陶碗', '磚塊', '陶盤'])}${clock(from)}放進窯裡，${clock(to)}拿出來，一共燒了多久？`, a: go, w: [go + 40, go + 60, (Math.floor(to / 60) - Math.floor(from / 60)) * 60 + (from % 60) - (to % 60), go - 60], f: span, s: `${to % 60} 分不夠減 ${from % 60} 分，要退 1 小時當 60 分：60 + ${to % 60} − ${from % 60} = ${60 + to % 60 - from % 60}，一共${span(go)}。退 1 小時是 60 分，不是 100 分。` }; },
    (r) => { const from = r.n(9 * 12, 11 * 12 + 9) * 5, to = r.n(13 * 12 + 1, 16 * 12) * 5, wrong = Math.abs(to - 720 - from); return { q: `${r.of(['一艘漁船', '一艘商船', '渡船'])}${clock(from)}離開海港，${clock(to)}靠岸，一共航行多久？`, a: to - from, w: [wrong, to - from - 60, to - from + 60, to - 720], f: span, s: `分成兩段算：到中午 12 時是${span(720 - from)}，中午到靠岸是${span(to - 720)}，合起來是${span(to - from)}。只拿時鐘上的數字相減，會忘了跨過中午。` }; },
  ], [
    (r) => { const to = r.n(13 * 12 + 1, 16 * 12) * 5, go = r.n(17, 50) * 5, from = to - go; return from >= 720 || go % 60 === 0 ? null : { q: `${r.who()}走了 ${span(go)}，${clock(to)}到達山頂。是什麼時候出發的？`, a: from, w: [from + 60, from - 60, from + 40, to + go], f: clock, s: `往回推：從${clock(to)}退回中午 12 時是${span(to - 720)}，還要再退${span(go - (to - 720))}，所以是${clock(from)}。要往前推，不是往後加。` }; },
    (r) => { const off = r.n(2, 11), now = r.n(13 * 60, 16 * 60), wait = r.n(3, 9) * 5, a = now - off + wait; return Math.floor(a / 60) === Math.floor((now + wait) / 60) && a % 60 > 0 && (now % 60) > 0 ? { q: `旅店的鐘快了 ${off} 分鐘，現在鐘面是${clock(now)}。船再過 ${wait} 分鐘開，開船時正確的時間是？`, a, w: [now + off + wait, now + wait, now - off, now + off], f: clock, s: `鐘快了 ${off} 分，正確時間要減回去，是${clock(now - off)}；再過 ${wait} 分鐘，就是${clock(a)}。鐘「快」要減，不是加。` } : null; },
    (r) => { const m = r.n(2, 6), s = r.n(4, 56), x = m * 60 + s, y = x + r.n(-45, 45), [a, b] = r.people(2), v = versus(a!, b!, y, x, m * 100 + s - y, '快', '秒'); return v && { q: `繞湖跑一圈，${a}用了 ${m} 分 ${s} 秒，${b}用了 ${y} 秒。誰比較快？快幾秒？`, a: v.a, w: v.w, s: `${m} 分 ${s} 秒是 ${m} × 60 + ${s} = ${x} 秒，和 ${y} 秒相差 ${v.d} 秒。用的時間少才是快，所以是${v.hi}。` }; },
  ]) },
  { id: 'part', unitId: 'math-3-fraction', codes: ['N-3-9'], name: '分數的意義與比較', make: G([
    (r) => { const d = r.n(5, 12), n = r.n(2, d - 1), t = r.of(['乳酪', '蘋果派', '麥餅', '蜂蜜糕']); return n * 2 === d ? null : { q: `一塊${t}平分成 ${d} 份，${r.who()}拿走 ${n} 份，是幾塊${t}？`, a: [n, d], w: [[d - n, d], [1, n], [1, d], [d, n]], u: '塊', s: `平分成 ${d} 份，每份是 1/${d} 塊，${n} 份就是 ${n}/${d} 塊。分母是全部平分的份數，分子是拿走的份數。` }; },
    (r) => { const d = r.n(4, 12), n = r.n(2, d - 1); return { q: `${n} 個 1/${d} 合起來${r.of(['是多少', '是幾分之幾', '等於哪個分數'])}？`, a: [n, d], w: [[1, n * d], [d, n], [n, n * d], [n + 1, d], [n - 1, d]], s: `${n} 個 1/${d} 就是 ${n}/${d}。每一份的大小沒有變，所以分母還是 ${d}。` }; },
    (r) => { const d = r.mix([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 4), big = r.n(0, 1) === 0, best = big ? Math.min(...d) : Math.max(...d), t = r.of(['麥餅', '南瓜派', '乳酪', '蜂蜜糕']); return { q: `同樣大的${t}，${r.who()}只能拿 1/${d[0]}、1/${d[1]}、1/${d[2]}、1/${d[3]} 塊的其中一種。哪一種最${big ? '大' : '小'}？`, a: [1, best], w: d.filter((x) => x !== best).map((x): Frac => [1, x]), u: '塊', s: `同樣大的東西，平分的份數越多，每一份越小。所以最${big ? '大' : '小'}的是 1/${best} 塊，分母大的反而比較小。` }; },
  ], [
    (r) => { const d = r.n(3, 9), k = r.n(3, 12); return { q: `一盒${r.of(['雞蛋', '李子', '核桃', '梅子'])}有 ${d * k} 顆，${r.who()}拿了 1/${d} 盒，是幾顆？`, a: k, w: [d, d * k - d, d * k - k, k + 1], u: '顆', s: `1/${d} 盒是把一盒平分成 ${d} 份，拿其中 1 份：${d * k} ÷ ${d} = ${k}。${d} 是分成的份數，不是拿到的數量。` }; },
    (r) => { const d = r.n(6, 12), a = r.n(1, d - 1), b = r.n(1, d - 1), [x, y] = r.people(2); return Math.abs(a - b) < 1 || gcd(Math.abs(a - b), d) > 1 || a + b === d ? null : { q: `一樣大的水桶，${x}裝了 ${a}/${d} 桶，${y}裝了 ${b}/${d} 桶。誰裝得多？多幾桶？`, a: `${a > b ? x : y}多 ${Math.abs(a - b)}/${d} 桶`, w: [`${a > b ? y : x}多 ${Math.abs(a - b)}/${d} 桶`, `${a > b ? x : y}多 ${a + b}/${d} 桶`, `${a > b ? y : x}多 ${a + b}/${d} 桶`], s: `分母一樣，份數多的就多。${Math.max(a, b)}/${d} − ${Math.min(a, b)}/${d} = ${Math.abs(a - b)}/${d}，所以${a > b ? x : y}多。` }; },
    (r) => { const d = r.mix([3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4), who = r.people(4), big = r.n(0, 1) === 0, at = d.indexOf(big ? Math.min(...d) : Math.max(...d)); return { q: `同樣長的麵包，${who.map((w, i) => `${w}吃 1/${d[i]} 條`).join('，')}。誰吃得最${big ? '多' : '少'}？`, a: who[at]!, w: who.filter((_, i) => i !== at), s: `同樣長的麵包，分成越多份，每份越小。1/${d[at]} 是其中最${big ? '大' : '小'}的，所以是${who[at]}。不能看分母大就以為比較多。` }; },
  ], [
    (r) => { const d = r.n(3, 9), k = r.n(4, 15); return { q: `${r.who()}吃了 1/${d} 籃的${r.of(['櫻桃', '栗子', '核桃'])}，剛好是 ${k} 顆。整籃原來有幾顆？`, a: d * k, w: [d + k, d * k - k, d * k + k, k * 10], u: '顆', s: `1/${d} 籃是平分成 ${d} 份裡的 1 份，每份 ${k} 顆，${k} × ${d} = ${d * k}（顆）。整籃有 ${d} 份，不能只加 ${d}。` }; },
    (r) => { const d = r.n(4, 9), k = r.n(3, 12), n = r.n(2, d - 1); return n * 2 === d ? null : { q: `一箱有 ${d * k} 根蠟燭，用掉了 ${n}/${d} 箱，還剩幾根？`, a: (d - n) * k, w: [n * k, k, d * k - n, (d - n) * k + k], u: '根', s: `1/${d} 箱是 ${d * k} ÷ ${d} = ${k}（根）。用掉 ${n} 份，還剩 ${d - n} 份，${k} × ${d - n} = ${(d - n) * k}（根）。${n * k} 根是用掉的。` }; },
    (r) => { const d = r.n(7, 12), n = r.mix(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 4), who = r.people(4), top = r.n(0, 1) === 0, at = n.indexOf(top ? Math.min(...n) : Math.max(...n)); return { q: `四人的繩子一樣長，${who.map((w, i) => `${w}用掉 ${n[i]}/${d}`).join('，')}。誰剩下的最${top ? '長' : '短'}？`, a: who[at]!, w: who.filter((_, i) => i !== at), s: `繩子一樣長，用掉越${top ? '少，剩下越長' : '多，剩下越短'}。用掉最${top ? '少' : '多'}的是 ${n[at]}/${d}，所以是${who[at]}。題目問的是剩下，不是用掉。` }; },
  ]) },
  { id: 'fracadd', unitId: 'math-3-fraction', codes: ['N-3-9'], name: '同分母分數加減', make: G([
    fsum((a, b, r) => r.of([`${a} + ${b} = ？`, `${a} 和 ${b} 合起來是多少？`, `比 ${a} 多 ${b} 的數是多少？`])),
    fdiff((a, b, r) => r.of([`${a} − ${b} = ？`, `${a} 比 ${b} 多多少？`, `比 ${a} 少 ${b} 的數是多少？`])),
    (r) => { const d = r.n(4, 12), n = r.n(1, d - 1); return gcd(n, d) > 1 || n * 2 === d ? null : { q: r.of([`1 − ${n}/${d} = ？`, `${n}/${d} 再加多少，剛好是 1？`]), a: [d - n, d], w: [[n, d], [d - n + 1, d], [1, d], [d + n, d]], s: `1 就是 ${d}/${d}，${d}/${d} − ${n}/${d} = ${d - n}/${d}。先把 1 換成同樣分母的分數再減。` }; },
  ], [
    fsum((a, b, r) => { const [x, y] = r.people(2); return `一條${r.of(['緞帶', '麻繩', '皮繩'])}，${x}用了 ${a} 條，${y}用了 ${b} 條，兩人一共用了幾條？`; }, '條'),
    fdiff((a, b, r) => `木桶裡有 ${a} 桶${r.of(['羊奶', '蘋果汁', '燈油'])}，${r.who()}倒出 ${b} 桶，還剩幾桶？`, '桶'),
    fsum((a, b, r) => `${r.who()}上午犁了 ${a} 塊田，下午犁了 ${b} 塊田，一天一共犁了幾塊田？`, '塊'),
    fdiff((a, b, r) => `通往${r.of(['磨坊', '市集', '海港'])}的路，昨天鋪好全長的 ${b}，今天鋪完後是全長的 ${a}。今天鋪了全長的幾分之幾？`),
  ], [
    (r) => { const d = r.n(6, 12), a = r.n(1, d - 3), b = r.n(1, d - a - 1), x = d - a - b, [p, q] = r.people(2); return x < 1 || gcd(x, d) > 1 ? null : { q: `一塊${r.of(['蘋果派', '乳酪', '麥餅'])}，${p}吃了 ${a}/${d} 塊，${q}吃了 ${b}/${d} 塊，還剩幾塊？`, a: [x, d], w: [[a + b, d], [d - a, d], [d - b, d], [x + 1, d]], u: '塊', s: `一整塊是 ${d}/${d}。先算吃掉的：${a}/${d} + ${b}/${d} = ${a + b}/${d}，再算剩下的：${d}/${d} − ${a + b}/${d} = ${x}/${d}。${a + b}/${d} 是吃掉的，不是剩下的。` }; },
    (r) => { const d = r.n(7, 12), a = r.n(1, d - 3), b = r.n(1, d - 3), c = r.n(1, d - 3), x = a + b - c; return x < 1 || x >= d || gcd(x, d) > 1 || a + b > d || c === a || c === b ? null : { q: `桶裡有 ${a}/${d} 桶水，又倒進 ${b}/${d} 桶，再用掉 ${c}/${d} 桶。現在有幾桶水？`, a: [x, d], w: [[a + b, d], [a + b + c, d], [Math.abs(a - b) + c, d], [x + 1, d], [x, 3 * d]], u: '桶', s: `倒進用加的：${a}/${d} + ${b}/${d} = ${a + b}/${d}；用掉用減的：${a + b}/${d} − ${c}/${d} = ${x}/${d}。分母一直是 ${d}。` }; },
    (r) => { const d = r.n(7, 12), left = r.n(1, d - 3), a = r.n(1, d - 3), b = r.n(1, d - 3), x = left + a + b; return x > d || (x < d && gcd(x, d) > 1) || x === d ? null : { q: `${r.who()}的水袋喝掉 ${a}/${d} 袋，又灑掉 ${b}/${d} 袋，還剩 ${left}/${d} 袋。原來有幾袋水？`, a: [x, d], w: [[a + b, d], [left + a, d], [left + b, d], [x, 3 * d], [x - 1, d]], u: '袋', s: `倒過來把喝掉和灑掉的都加回去：${left}/${d} + ${a}/${d} + ${b}/${d} = ${x}/${d}。少加一項，或把分母也加起來，都不對。` }; },
  ]) },
  { id: 'decimal', unitId: 'math-3-decimal', codes: ['N-3-10'], name: '一位小數', make: G([
    dsum((a, b) => `${a} + ${b} = ？`, 12, 89),
    ddiff((a, b) => `${a} − ${b} = ？`, 12, 98),
    (r) => { const n = r.n(12, 98); return n % 10 === 0 ? null : { q: r.of([`${n} 個 0.1 合起來是多少？`, `一條繩子平分成 10 小段，每小段是 0.1 條。${n} 個這樣的小段是幾條？`]), a: n / 10, w: [n, n / 100, n + 0.1, Number([...`${n}`].reverse().join('')) / 10], s: `10 個 0.1 是 1，${n} 個 0.1 就是 ${Math.floor(n / 10)} 個 1 和 ${n % 10} 個 0.1，合起來是 ${n / 10}。` }; },
  ], [
    dsum((a, b, r) => `${r.who()}早上打了 ${a} 公升的井水，傍晚又打了 ${b} 公升，一共打了幾公升？`, 12, 86, '公升'),
    ddiff((a, b, r) => `一根${r.of(['蠟燭', '木炭條', '柳枝'])}長 ${a} 公分，用過後剩 ${b} 公分，短了幾公分？`, 21, 198, '公分'),
    ddiff((a, b, r) => `${r.of(['上個月', '半個月前'])}麥苗高 ${b} 公分，現在高 ${a} 公分，長高了幾公分？`, 21, 198, '公分'),
    (r) => { const a = r.n(3, 29), b = r.n(1, 9); return { q: `一${r.of(['枝羽毛筆', '把鑰匙', '根鐵釘'])}長 ${a} 公分 ${b} 毫米，用公分表示是幾公分？`, a: a + b / 10, w: [a + b, a * 10 + b, Number(`${b}.${a % 10}`), a + b / 100], u: '公分', s: `1 毫米是 0.1 公分，${b} 毫米是 ${b / 10} 公分，合起來是 ${a + b / 10} 公分。1 公分是 10 毫米，所以寫在小數點後第一位。` }; },
  ], [
    (r) => { const a = r.n(24, 96), b = r.n(11, a - 6), x = a - b; return a % 10 === 0 || b % 10 === 0 || (2 * a - b) % 10 === 0 ? null : { q: `紅緞帶長 ${a / 10} 公分，藍緞帶比紅緞帶短 ${b / 10} 公分。兩條接起來，一共長幾公分？`, a: (a + x) / 10, w: [x / 10, (a + b) / 10, (2 * a + b) / 10, (a + x) / 10 - 1], u: '公分', s: `先算藍緞帶：${a / 10} − ${b / 10} = ${x / 10}，再加紅緞帶：${x / 10} + ${a / 10} = ${(a + x) / 10}。${x / 10} 公分只是藍緞帶的長度。` }; },
    (r) => { const t = r.n(5, 12), a = r.n(11, 39), b = r.n(11, 39), x = t * 10 - a - b; return x < 6 || a % 10 === 0 || b % 10 === 0 || (a + b) % 10 === 0 ? null : { q: `一桶 ${t} 公升的蘋果汁，上午賣出 ${a / 10} 公升，下午賣出 ${b / 10} 公升，還剩幾公升？`, a: x / 10, w: [(a + b) / 10, x / 10 + 1, (t * 10 - a) / 10, (t * 10 - b) / 10], u: '公升', s: `先算賣出 ${a / 10} + ${b / 10} = ${(a + b) / 10}，再算剩下 ${t} − ${(a + b) / 10} = ${x / 10}。${t} 要看成 ${t}.0 再減，忘了退位會多 1。` }; },
    (r) => { const b = r.n(11, 39), n = r.n(b + 12, 95), x = n + b; return n % 10 === 0 || b % 10 === 0 || (n - b) % 10 === 0 ? null : { q: `${r.who()}把「減 ${b / 10}」看成「加 ${b / 10}」，算出 ${x / 10}。正確的答案應該是多少？`, a: (n - b) / 10, w: [n / 10, (x + b) / 10, (n - b) / 10 + 1, n - b], s: `先還原題目裡的數：${x / 10} − ${b / 10} = ${n / 10}，再照題目減一次：${n / 10} − ${b / 10} = ${(n - b) / 10}。只減一次還不是答案。` }; },
  ]) },
  { id: 'pattern', unitId: 'math-3-pattern', codes: ['R-3-2'], name: '找規律', make: G([
    (r) => { const a = r.n(3, 60), d = r.n(3, 12); return { q: `照規律填填看：${[0, 1, 2, 3].map((i) => a + i * d).join('、')}、□。□ 是多少？`, a: a + 4 * d, w: [a + 5 * d, a + 4 * d + 1, a + 4 * d - 1, a + 3 * d + 1], s: `相鄰兩個數都差 ${d}，${a + 3 * d} + ${d} = ${a + 4 * d}。先算出每次多多少，再往下加一次。` }; },
    (r) => { const d = r.n(3, 12), a = 5 * d + r.n(5, 60); return { q: `照規律填填看：${[0, 1, 2, 3].map((i) => a - i * d).join('、')}、□。□ 是多少？`, a: a - 4 * d, w: [a - 5 * d, a - 4 * d + 1, a - 4 * d - 1, a - 2 * d], s: `每次都少 ${d}，${a - 3 * d} − ${d} = ${a - 4 * d}。數字越來越小，要用減的。` }; },
    (r) => { const a = r.n(3, 60), d = r.n(3, 12); return { q: `照規律填填看：${a}、${a + d}、□、${a + 3 * d}、${a + 4 * d}。□ 是多少？`, a: a + 2 * d, w: [a + 2 * d + 1, a + 2 * d - 1, a + d + 1, 2 * d], s: `前兩個數差 ${d}，後兩個數也差 ${d}，所以 ${a + d} + ${d} = ${a + 2 * d}。填好後再加 ${d}，剛好是 ${a + 3 * d}。` }; },
  ], [
    (r) => { const c = r.mix(COLORS).slice(0, 4), i = r.n(0, 3), k = r.n(4, 14), n = k * 4 + i + 1; return { q: `城牆上的旗子照「${c.join('')}」四種顏色一直重複，第 ${n} 面是什麼顏色？`, a: `${c[i]}色`, w: c.map((x) => `${x}色`), s: `每 4 面重複一次，${n} 裡有 ${Math.floor(n / 4)} 組 4 面，${n % 4 === 0 ? '剛好數完，所以是一組裡的最後一面' : `還多 ${n % 4} 面，所以是一組裡的第 ${n % 4} 面`}，是${c[i]}色。` }; },
    (r) => { const who = r.people(5), i = r.n(0, 4), k = r.n(2, 9), n = k * 5 + i + 1; return { q: `${who.join('、')}五人照順序輪流守夜，每人一晚。第 ${n} 晚輪到誰？`, a: who[i]!, w: r.mix(who.filter((_, j) => j !== i && j !== (i + 1) % 5)).concat(who[(i + 1) % 5]!), s: `每 5 晚重新輪一次，5 × ${Math.floor(n / 5)} = ${5 * Math.floor(n / 5)}，${n % 5 === 0 ? '剛好輪完，所以是最後一個人' : `還多 ${n % 5} 晚，要數到第 ${n % 5} 個人`}，是${who[i]}。` }; },
    (r) => { const from = r.n(0, 6), n = r.n(8, 60), to = (from + n) % 7; return n % 7 === 0 ? null : { q: `今天是星期${WEEK[from]}，${r.of(['商船', '商隊', '信使', '劇團'])} ${n} 天後會到。那天是星期幾？`, a: `星期${WEEK[to]}`, w: [to + 1, to + 6, (from * 2 + 7 - to) % 7, to + 2, to + 5, to + 3].map((d) => `星期${WEEK[d % 7]}`), s: `7 天一個星期，7 × ${Math.floor(n / 7)} = ${7 * Math.floor(n / 7)}，過 ${Math.floor(n / 7)} 個星期還是星期${WEEK[from]}，再多 ${n % 7} 天就是星期${WEEK[to]}。從明天開始數，不要把今天也算進去。` }; },
  ], [
    (r) => { const [x, y, z] = r.mix(COLORS), k = r.n(5, 14), extra = r.n(0, 3), n = k * 4 + extra, a = 2 * k + Math.min(2, extra); return { q: `珠子照「${x}${x}${y}${z}」一直重複串，一共串了 ${n} 顆。${x}色的珠子有幾顆？`, a, w: extra > 0 ? [2 * k, k, a + 1, n - a] : [k, a + 1, n - k, a + 2], u: '顆', s: `每 4 顆一組，每組有 2 顆${x}色。${n} 顆有 ${k} 組，${k} × 2 = ${2 * k}${extra > 0 ? `；還多 ${extra} 顆，裡面有 ${Math.min(2, extra)} 顆${x}色，${2 * k} + ${Math.min(2, extra)} = ${a}。多出來的也要數` : '，剛好排完，沒有多出來的'}。` }; },
    (r) => { const a = r.n(4, 30), d = r.n(2, 6), n = r.n(6, 15), t = r.of(['木桶', '陶罐', '籃子']); return { q: `市集裡堆著${t}，第 1 排 ${a} 個，每往下一排就多 ${d} 個。第 ${n} 排有幾個？`, a: a + (n - 1) * d, w: [a + n * d, a + (n - 2) * d, n * d, a + (n - 1)], u: '個', s: `從第 1 排到第 ${n} 排，只多了 ${n - 1} 次：${n - 1} × ${d} = ${(n - 1) * d}，${a} + ${(n - 1) * d} = ${a + (n - 1) * d}。第 1 排沒有多，所以不是加 ${n} 次。` }; },
    (r) => { const a = r.n(2, 30), d = r.n(2, 6), s = [0, 1, 2, 3, 4].map((i) => a + d * i + (i * (i - 1)) / 2), last = d + 3; return { q: `照規律填填看：${s.slice(0, 4).join('、')}、□。□ 是多少？`, a: s[4]!, w: [s[3]! + last - 1, s[4]! + 1, s[3]! + d, s[4]! + 2], s: `看相鄰兩數的差：依序是 ${d}、${d + 1}、${d + 2}，每次多 1，下一個差是 ${last}，${s[3]} + ${last} = ${s[4]}。差不是一直一樣，不能還是加 ${d + 2}。` }; },
  ]) },
  { id: 'area', unitId: 'math-3-shape', codes: ['N-3-14'], name: '數格子算面積', make: G([
    (r) => { const w = r.n(6, 60), h = r.n(2, 12) * 2; return { q: `在 1 平方公分的方格紙上，${r.who()}畫的${r.of(['葉子', '小船', '盾牌', '城堡', '魚'])}佔了 ${w} 個整格和 ${h} 個半格，面積是多少？`, a: w + h / 2, w: [w + h, w, h / 2 + h, w + h / 2 + 1], u: '平方公分', s: `2 個半格合成 1 格，${h} ÷ 2 = ${h / 2}，${w} + ${h / 2} = ${w + h / 2}（平方公分）。半格不能當成整格來數。` }; },
    (r) => { const c = r.n(4, 25), n = r.n(3, 9); return { q: `${r.who()}用 1 平方公分的小方格排成長方形，每排 ${c} 個，共 ${n} 排，沒有空隙。面積是多少？`, a: c * n, w: [c + n, c * (n - 1), 2 * (c + n), c * n + c], u: '平方公分', s: `每排 ${c} 格，有 ${n} 排，${c} × ${n} = ${c * n}（格），每格 1 平方公分，所以是 ${c * n} 平方公分。不是把 ${c} 和 ${n} 加起來。` }; },
  ], [
    (r) => { const c = r.n(6, 16), n = r.n(4, 9), k = r.n(3, 15); return { q: `方格紙每格 1 平方公分。${r.who()}剪下每排 ${c} 格、共 ${n} 排的長方形，再剪掉 ${k} 格。剩下的面積是多少？`, a: c * n - k, w: [c * n, c * n + k, c * n - k + 10, 2 * (c + n) - k], u: '平方公分', s: `長方形有 ${c} × ${n} = ${c * n}（格），剪掉 ${k} 格，${c * n} − ${k} = ${c * n - k}（平方公分）。` }; },
    (r) => { const c = r.n(6, 12), n = r.n(2, 6), e = r.n(3, 5), m = r.n(2, 6); return { q: `方格紙每格 1 平方公分。一個圖形上面 ${m} 排，每排 ${e} 格；下面 ${n} 排，每排 ${c} 格。面積是多少？`, a: c * n + e * m, w: [c * n, (c + e) * (n + m), c + n + e + m, c * n + e * m - e, c * (n + m)], u: '平方公分', s: `分成兩塊來數：上面 ${e} × ${m} = ${e * m}，下面 ${c} × ${n} = ${c * n}，${e * m} + ${c * n} = ${c * n + e * m}（平方公分）。上面每排比較短，不能都當成 ${c} 格。` }; },
    (r) => { const w1 = r.n(10, 30), h1 = r.n(2, 9) * 2, w2 = r.n(10, 30), h2 = r.n(2, 9) * 2, [x, y] = r.people(2), v = versus(x!, y!, w1 + h1 / 2, w2 + h2 / 2, w1 + h1 - w2 - h2, '的大', '平方公分'); return v && { q: `方格每格 1 平方公分。${x}的圖有 ${w1} 整格、${h1} 半格；${y}的有 ${w2} 整格、${h2} 半格。誰的大？大多少？`, a: v.a, w: v.w, s: `2 個半格是 1 格。${x}：${w1} + ${h1 / 2} = ${w1 + h1 / 2}；${y}：${w2} + ${h2 / 2} = ${w2 + h2 / 2}。相差 ${v.d} 平方公分，${v.hi}的比較大。` }; },
  ], [
    (r) => { const a = r.n(18, 60), b = r.n(18, 60), o = r.n(3, 15); return { q: `兩塊布的面積是 ${a} 和 ${b} 平方公分，縫在一起時重疊了 ${o} 平方公分。縫好後，蓋住的面積是多少？`, a: a + b - o, w: [a + b, a + b + o, a + b - 2 * o, Math.abs(a - b) + o], u: '平方公分', s: `${a} + ${b} = ${a + b}，重疊的地方被算了兩次，要減掉一次：${a + b} − ${o} = ${a + b - o}（平方公分）。` }; },
    (r) => { const w = r.n(8, 40), h = r.n(3, 12); return { q: `${r.who()}在 1 平方公分的方格紙上畫圖，面積是 ${w + h} 平方公分。圖裡有 ${w} 個整格，其他都是半格，半格有幾個？`, a: h * 2, w: [h, w * 2, h * 2 + 1, h * 2 - 2], u: '個', s: `半格合起來的面積是 ${w + h} − ${w} = ${h}（平方公分），每 1 平方公分要 2 個半格，${h} × 2 = ${h * 2}（個）。` }; },
    (r) => { const c = r.n(5, 12), n = r.n(3, 8), k = r.of([2, 3, 4]); return { q: `一片小瓷片的面積是 ${k} 平方公分。${r.who()}要貼滿每排 ${c * k} 格、共 ${n} 排的方格，每格 1 平方公分，要幾片？`, a: c * n, w: [c * k * n, c * k + n, c * k * n - k, c * (n - 1)], u: '片', s: `方格一共有 ${c * k} × ${n} = ${c * k * n}（平方公分），每片蓋住 ${k} 平方公分，${c * k * n} ÷ ${k} = ${c * n}（片）。` }; },
  ]) },
  { id: 'circle', unitId: 'math-3-shape', codes: ['S-3-3'], name: '半徑與直徑', make: G([
    (r) => { const x = r.n(12, 95); return { q: `一個圓形的${r.of(['木盾', '磨盤', '桌面', '井口', '銅盤', '車輪'])}，半徑是 ${x} 公分，直徑是幾公分？`, a: x * 2, w: [x, x + 2, x * 3, x * 4], u: '公分', s: `直徑是半徑的 2 倍，${x} × 2 = ${x * 2}（公分）。是乘以 2，不是加 2。` }; },
    (r) => { const x = r.n(12, 95); return { q: `一個圓形的${r.of(['木盾', '磨盤', '桌面', '井口', '銅盤', '車輪'])}，直徑是 ${x * 2} 公分，半徑是幾公分？`, a: x, w: [x * 4, x * 2, x * 2 - 2, x + 2], u: '公分', s: `半徑是直徑的一半，${x * 2} ÷ 2 = ${x}（公分）。乘以 2 就變成把直徑當半徑了。` }; },
  ], [
    (r) => { const x = r.n(4, 38), k = r.n(3, 8); return { q: `${k} 個一樣大的木桶緊靠著排成一直排，每個桶面的半徑是 ${x} 公分。這一排長幾公分？`, a: 2 * x * k, w: [x * k, 2 * x + k, 2 * x * (k - 1), 2 * x * k + x], u: '公分', s: `一個桶佔的長度是直徑：${x} × 2 = ${2 * x}（公分），${k} 個是 ${2 * x} × ${k} = ${2 * x * k}（公分）。用半徑去乘會少算一半。` }; },
    (r) => { const x = r.n(12, 90); return { q: `${r.who()}把繩子一端釘在地上，拉直 ${x} 公分，繞一圈畫出圓。這個圓的直徑是幾公分？`, a: 2 * x, w: [x, 3 * x, 4 * x, x + 2], u: '公分', s: `從圓心拉到圓上的繩子是半徑，直徑是它的 2 倍，${x} × 2 = ${2 * x}（公分）。` }; },
    (r) => { const x = r.n(4, 45); return { q: `一個${r.of(['圓鏡', '圓盤', '圓形乳酪'])}剛好放進邊長 ${2 * x} 公分的正方形盒子，四邊都碰到。它的半徑是幾公分？`, a: x, w: [2 * x, 4 * x, x + 2, 2 * x - 2], u: '公分', s: `圓碰到盒子的四邊，直徑就和邊長一樣是 ${2 * x} 公分，半徑是 ${2 * x} ÷ 2 = ${x}（公分）。邊長是直徑，不是半徑。` }; },
  ], [
    (r) => { const x = r.n(3, 24), k = r.n(3, 8), t = r.of(['圓餅', '銅盤', '圓木片', '陶盤']); return { q: `${k} 個一樣大的${t}排成一直排，剛好放進長 ${2 * x * k} 公分的盒子。每個${t}的半徑是幾公分？`, a: x, w: [2 * x, x * k, 4 * x, x + 1], u: '公分', s: `${k} 個直徑合起來是 ${2 * x * k} 公分，一個直徑是 ${2 * x * k} ÷ ${k} = ${2 * x}（公分），半徑是 ${2 * x} ÷ 2 = ${x}（公分）。不要停在直徑就回答。` }; },
    (r) => { const a = r.n(8, 45), b = r.n(4, a - 2); return { q: `兩個圓形${r.of(['磨盤', '木盾', '銅盤'])}靠在一起，剛好碰到。大的直徑 ${2 * a} 公分，小的直徑 ${2 * b} 公分。兩個圓心相距幾公分？`, a: a + b, w: [2 * a + 2 * b, 2 * a + b, a - b, a + 2 * b], u: '公分', s: `從一個圓心到另一個圓心，是兩個半徑合起來：${2 * a} ÷ 2 = ${a}，${2 * b} ÷ 2 = ${b}，${a} + ${b} = ${a + b}（公分）。用直徑相加會多算一倍。` }; },
    (r) => { const x = r.n(3, 40); return { q: `${r.who()}在大圓盤的直徑上，剛好並排放了兩個一樣大的小圓盤。大圓盤的半徑是 ${2 * x} 公分，小圓盤的半徑是幾公分？`, a: x, w: [2 * x, 4 * x, x + 2, 2 * x - 2], u: '公分', s: `大圓盤的直徑是 ${2 * x} × 2 = ${4 * x}（公分），放得下 2 個小圓的直徑，一個小直徑是 ${4 * x} ÷ 2 = ${2 * x}（公分），半徑是 ${2 * x} ÷ 2 = ${x}（公分）。` }; },
  ]) },
  { id: 'money', unitId: 'math-3-muldiv', codes: ['N-3-7'], name: '買東西與找零', make: G([
    (r) => { const pay = r.of([500, 1000, 2000]), p = r.n(pay / 5, pay - 30), slips = subSlips(pay, p); return p % 10 === 0 ? null : { q: `一${r.of(['頂羊毛帽', '雙皮靴', '盞油燈', '把小刀', '條圍巾'])}賣 ${p} 元，${r.who()}付了 ${pay} 元，可以找回幾元？`, a: pay - p, w: [...slips.filter((x) => x < pay), pay - p + 100, pay - p + 10, p], u: '元', s: `付的錢減掉價錢：${pay} − ${p} = ${pay - p}（元）。${pay} 有好幾個 0，要一位一位退位，檢查：${pay - p} + ${p} = ${pay}。` }; },
    (r) => { const a = r.n(65, 480), b = r.n(65, 480); return addSlips(a, b).length < 3 ? null : { q: `${r.of(['一籃雞蛋', '一塊乳酪', '一罐蜂蜜'])} ${a} 元，${r.of(['一雙手套', '一個陶壺', '一把梳子'])} ${b} 元。兩樣都買，要付幾元？`, a: a + b, w: [...addSlips(a, b).reverse(), Math.abs(a - b)], u: '元', s: `把兩樣的價錢加起來：${a} + ${b} = ${a + b}（元）。滿 10 要進位，忘了進位會算少。` }; },
  ], [
    (r) => { const p = r.n(18, 145), k = r.n(3, 9), pay = r.of([200, 500, 1000]), x = pay - p * k; return x < 5 || p * k < pay / 4 ? null : { q: `一個${r.of(['肉派', '木碗', '陶杯', '麵包'])} ${p} 元，${r.who()}買 ${k} 個，付 ${pay} 元，可以找回幾元？`, a: x, w: [p * k, pay - p, x + 10, x + 100, x - 10], u: '元', s: `先算要付多少：${p} × ${k} = ${p * k}（元），再算找回：${pay} − ${p * k} = ${x}（元）。${p * k} 元是花掉的錢，不是找回的錢。` }; },
    (r) => { const a = r.n(45, 380), b = r.n(45, 380), pay = r.of([500, 1000]), x = pay - a - b; return x < 5 || a === b ? null : { q: `${r.who()}買了 ${a} 元的${r.of(['油燈', '草帽', '毛毯'])}和 ${b} 元的${r.of(['水壺', '皮袋', '麻繩'])}，付 ${pay} 元，可以找回幾元？`, a: x, w: [a + b, pay - a, pay - b, x + 100, x + 10], u: '元', s: `兩樣一共 ${a} + ${b} = ${a + b}（元），找回 ${pay} − ${a + b} = ${x}（元）。只減一樣，就少算了另一樣的錢。` }; },
    (r) => { const p = r.n(18, 145), k = r.n(3, 9), x = r.n(5, 95); return { q: `${r.who()}買了 ${k} 尾${r.of(['鱒魚', '鯡魚', '鱈魚'])}，每尾 ${p} 元，老闆找回 ${x} 元。原來付了幾元？`, a: p * k + x, w: [p * k, p * k - x, p + x, p * k + x + 10], u: '元', s: `魚一共 ${p} × ${k} = ${p * k}（元），付的錢是花掉的加上找回的：${p * k} + ${x} = ${p * k + x}（元）。` }; },
  ], [
    (r) => { const k = r.n(4, 9), q = r.n(12, 80), x = r.n(1, k - 1), t = k * q + x; return { q: `一枝羽毛筆 ${k} 元，${r.who()}有 ${t} 元。盡量多買，最多買幾枝？還剩幾元？`, a: `${q} 枝，剩 ${x} 元`, w: [`${q + 1} 枝，剩 ${k - x} 元`, `${q - 1} 枝，剩 ${x + k} 元`, `${x} 枝，剩 ${q} 元`, `${q} 枝，剩 ${x + 1} 元`], s: `${k} × ${q} = ${k * q}，${t} − ${k * q} = ${x}，所以買 ${q} 枝，剩 ${x} 元。剩下的錢要比 ${k} 元少，不然還能再買。` }; },
    (r) => { const p = r.n(24, 95), k = r.n(4, 9), cut = r.n(8, 60), b = r.n(p * k - 90, p * k + 60), d = versus('單買', '買整籃', b, p * k, b - (p + k) - cut, '便宜', '元'); return b <= 0 || !d ? null : { q: `甜瓜一顆 ${p} 元，一整籃 ${k} 顆賣 ${b} 元。要買 ${k} 顆，怎麼買比較便宜？便宜幾元？`, a: d.a, w: d.w, s: `單買要 ${p} × ${k} = ${p * k}（元），整籃是 ${b} 元，相差 ${d.d} 元，所以${d.hi}比較便宜。整籃不一定比較便宜，要算過才知道。` }; },
    (r) => { const p = r.n(24, 145), k = r.n(3, 8), pay = r.of([500, 1000]), x = pay - p * k, off = r.n(3, 40) * (r.n(0, 1) ? 1 : -1), back = x + off, d = Math.abs(off); return x < 45 || back < 5 ? null : { q: `麵包一條 ${p} 元，${r.who()}買 ${k} 條，付 ${pay} 元，老闆找回 ${back} 元。老闆找對了嗎？`, a: off > 0 ? `多找了 ${d} 元` : `少找了 ${d} 元`, w: [off > 0 ? `少找了 ${d} 元` : `多找了 ${d} 元`, '找對了', `${off > 0 ? '多' : '少'}找了 ${d + 10} 元`], s: `應該付 ${p} × ${k} = ${p * k}（元），應該找回 ${pay} − ${p * k} = ${x}（元）。老闆找 ${back} 元，${off > 0 ? '多' : '少'}了 ${d} 元。` }; },
  ]) },
  { id: 'estimate', unitId: 'math-3-number', codes: ['N-3-8'], name: '用整十、整百估算', make: G([
    (r) => { const n = r.n(1120, 9880), a = Math.round(n / 100) * 100; return n % 100 === 50 || n % 100 === 0 ? null : { q: `${r.of(['糧倉有', '商隊運來', '磨坊磨了', '碼頭堆著'])} ${n} 袋麥子。${n} 最接近哪一個整百？`, a, w: [a > n ? a - 100 : a + 100, Math.round(n / 1000) * 1000, Math.round(n / 10) * 10, a + 200], s: `${n} 在 ${Math.floor(n / 100) * 100} 和 ${Math.ceil(n / 100) * 100} 之間，分別差 ${n % 100} 和 ${100 - (n % 100)}，比較接近 ${a}。` }; },
    (r) => { const n = r.n(1120, 9380), a = Math.round(n / 1000) * 1000; return n % 1000 === 500 || n % 1000 === 0 || a === 0 ? null : { q: `${r.of(['山路', '海邊的棧道', '城牆'])}長 ${n} 步。${n} 最接近哪一個整千？`, a, w: [a > n ? a - 1000 : a + 1000, Math.round(n / 100) * 100, Math.floor(n / 100) * 100, a + 2000], s: `${n} 在 ${Math.floor(n / 1000) * 1000} 和 ${Math.ceil(n / 1000) * 1000} 之間，分別差 ${n % 1000} 和 ${1000 - (n % 1000)}，比較接近 ${a}。` }; },
  ], [
    (r) => { const a = r.n(1120, 4900), b = r.n(420, 3900), x = Math.round(a / 100) * 100, y = Math.round(b / 100) * 100; return [a, b].some((n) => Math.abs(n % 100 - 50) < 4 || n % 100 === 0) ? null : { q: `糧倉有 ${a} 袋麥子，又送進 ${b} 袋。兩個數都看成最接近的整百，大約有幾袋？`, a: x + y, w: [x + y + 100, x + y - 100, a + b, Math.abs(x - y)], u: '袋', s: `${a} 大約 ${x}，${b} 大約 ${y}，${x} + ${y} = ${x + y}。要先看成整百再加，不是把正確答案算出來。` }; },
    (r) => { const a = r.n(3120, 9400), b = r.n(620, 2900), x = Math.round(a / 100) * 100, y = Math.round(b / 100) * 100; return [a, b].some((n) => Math.abs(n % 100 - 50) < 4 || n % 100 === 0) ? null : { q: `海港有 ${a} 條魚乾，賣掉 ${b} 條。兩個數都看成最接近的整百，大約還剩幾條？`, a: x - y, w: [x - y + 100, x - y - 100, a - b, x + y], u: '條', s: `${a} 大約 ${x}，${b} 大約 ${y}，${x} − ${y} = ${x - y}。兩個數都要先看離哪個整百近，再相減。` }; },
    (r) => { const p = r.n(21, 98), k = r.n(3, 9), x = Math.round(p / 10) * 10; return p % 10 === 5 || p % 10 === 0 ? null : { q: `一個${r.of(['陶碗', '木勺', '籃子', '肉派'])} ${p} 元，把價錢看成最接近的整十，${k} 個大約要幾元？`, a: x * k, w: [p * k, (p > x ? x + 10 : x - 10) * k, x + k * 10, x * k + 10], u: '元', s: `${p} 比較接近 ${x}，${x} × ${k} = ${x * k}（元）。先估再乘，不用算出精確的 ${p * k} 元。` }; },
  ], [
    (r) => {
      const a = r.n(1120, 3900), b = r.n(1120, 3900), x = Math.round(a / 100) * 100, y = Math.round(b / 100) * 100;
      if (a + b === x + y || [a, b].some((n) => Math.abs(n % 100 - 50) < 5 || n % 100 === 0)) return null;
      const t = x + y, up = a + b > t;
      return { q: `兩村送來 ${a} 塊和 ${b} 塊石磚。都看成最接近的整百來估，估出來的比實際多還是少？差幾塊？`, a: `${up ? '少' : '多'} ${Math.abs(a + b - t)} 塊`, w: [`${up ? '多' : '少'} ${Math.abs(a + b - t)} 塊`, `${up ? '少' : '多'} ${Math.abs(a - x) + Math.abs(b - y)} 塊`, `${up ? '多' : '少'} ${Math.abs(a - x) + Math.abs(b - y)} 塊`, `少 ${Math.abs(a - x)} 塊`, `多 ${Math.abs(b - y)} 塊`, `少 ${Math.abs(b - y)} 塊`, `多 ${Math.abs(a - x)} 塊`], s: `估算：${x} + ${y} = ${t}；實際：${a} + ${b} = ${a + b}。估出來的比實際${up ? '少' : '多'} ${Math.abs(a + b - t)}。把每個數多看或少看的部分合起來想，就能檢查。` };
    },
    (r) => { const p = r.n(21, 98), k = r.n(4, 9), x = Math.round(p / 10) * 10, pay = r.n(2, 9) * 100; return p % 10 === 5 || p % 10 === 0 || Math.abs(pay - x * k) < 10 || Math.abs(pay - x * k) > 150 || (pay > x * k) !== (pay > p * k) ? null : { q: `${r.who()}有 ${pay} 元，想買 ${k} 頂 ${p} 元的草帽。把價錢看成最接近的整十來估，錢夠嗎？`, a: `${pay > x * k ? '夠' : '不夠'}，大約要 ${x * k} 元`, w: [`${pay > x * k ? '不夠' : '夠'}，大約要 ${x * k} 元`, `${pay > (p > x ? x + 10 : x - 10) * k ? '夠' : '不夠'}，大約要 ${(p > x ? x + 10 : x - 10) * k} 元`, `${pay > x + k * 10 ? '夠' : '不夠'}，大約要 ${x + k * 10} 元`], s: `${p} 大約是 ${x}，${x} × ${k} = ${x * k}（元），和 ${pay} 元比，${pay > x * k ? '夠買' : '不夠買'}。` }; },
    (r) => { const p = r.mix([r.n(112, 188), r.n(212, 288), r.n(312, 388), r.n(412, 488)]), x = p.map((n) => Math.round(n / 100) * 100), pay = x[0]! + x[1]!; return p.some((n) => Math.abs(n % 100 - 50) < 5) || new Set(x).size < 4 || x[2]! + x[3]! === pay ? null : { q: `斗篷 ${p[0]} 元、皮靴 ${p[1]} 元、油燈 ${p[2]} 元。都看成最接近的整百，三樣大約要幾元？`, a: x[0]! + x[1]! + x[2]!, w: [x[0]! + x[1]! + x[2]! + 100, x[0]! + x[1]! + x[2]! - 100, p[0]! + p[1]! + p[2]!, x[0]! + x[1]!], u: '元', s: `三個價錢大約是 ${x[0]}、${x[1]}、${x[2]}，${x[0]} + ${x[1]} + ${x[2]} = ${x[0]! + x[1]! + x[2]!}（元）。每一個都要先看離哪個整百近，不能一律捨去。` }; },
  ]) },
];
