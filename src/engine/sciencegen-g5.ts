/**
 * 五年級自然的出題句型：快慢、控制變因、彈簧、影子、星星、音高、分類檢索、酸鹼、地層、溶解前後的重量。
 * 太陽與星星的位置用北緯 24 度的公式算；槓桿、食物鏈與電路在課綱裡是別的年級，不放這裡。
 */
import { altitude, bottles, chart, DIRS, keyTree, shadow, strata, strings, table, tracks, turn, type Dir, type Pattern } from './gen-figures.ts';
import { claims, FOUR, levels, only, others, single, type Claim } from './gen-kit.ts';
import { versus, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 快慢 ─────────────────────────────────

const RUNNERS = FOUR.map((n) => `${n}隊`);
const four = (r: Rng, lo: number, hi: number, step = 1): number[] => r.mix(Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step)).slice(0, 4);
const race: Make = (r) => {
  // 快慢都在每分鐘 40 到 95 公尺之間，是走路會有的速度
  const same = r.n(0, 1) === 1, fast = r.n(0, 2) > 0, fixed = same ? r.n(16, 24) * 100 : r.n(3, 15), v = same ? four(r, 26, 40) : four(r, 40, 95, 5).map((x) => x * fixed), at = only(v, same !== fast)!, back = only(v, same === fast)!;
  return { q: same ? `四隊都走 ${fixed} 公尺，花的時間如表。哪一隊走得最${fast ? '快' : '慢'}？` : `四隊都走了 ${fixed} 分鐘，走的距離如表。哪一隊走得最${fast ? '快' : '慢'}？`, a: RUNNERS[at]!, w: others(r, RUNNERS, RUNNERS[at]!, [RUNNERS[back]!]), figure: table([['', ...RUNNERS], [same ? '時間（分）' : '距離（公尺）', ...v]]),
    s: same ? `走一樣遠，時間越短越快。${RUNNERS[at]}用了 ${v[at]} 分鐘，${fast ? '最短，所以最快' : '最長，所以最慢'}。數字大不代表走得快。` : `時間一樣，走得越遠越快。${RUNNERS[at]}走了 ${v[at]} 公尺，${fast ? '最遠，所以最快' : '最近，所以最慢'}。` };
};
/** 每秒一個點：點距越大走得越快 */
const footprints: Make = (r) => {
  const run = (d: number[]) => d.reduce((v, x) => [...v, v[v.length - 1]! + x], [0]), a = r.n(8, 14), k = r.n(9, 13), up = [0, 1, 2, 3, 4].map((i) => a + i * k), even = r.n(30, 54);
  const kinds = [['越走越快', run(up)], ['越走越慢', run([...up].reverse())], ['快慢都一樣', run([even, even, even, even, even])], ['先慢後快再慢', run([14, 30, 62, 30, 14].map((x) => x + r.n(0, 4)))]] as const;
  const order = r.mix([0, 1, 2, 3]), pick = r.n(0, 2), at = order.indexOf(pick), pair = [1, 0, 3][pick]!;
  const why = ['點和點的距離越來越大', '點和點的距離越來越小', '點和點的距離都相等'][pick]!;
  return { q: `四隻甲蟲從左邊出發往右走，每 1 秒在走到的地方點一點。哪一隻從頭到尾${['越走越快', '越走越慢', '走得一樣快'][pick]}？`, a: `${FOUR[at]}蟲`, w: others(r, FOUR.map((n) => `${n}蟲`), `${FOUR[at]}蟲`, [`${FOUR[order.indexOf(pair)]}蟲`]), figure: tracks(order.map((i, n) => ({ name: FOUR[n]!, at: kinds[i]![1] }))),
    s: `每一段都是 1 秒，點距越大走得越快。${FOUR[at]}蟲${why}，所以${['越走越快', '越走越慢', '一直走得一樣快'][pick]}。要比點和點的距離，不是比最後走到哪裡。` };
};
/** 距離和時間都不同：先換成 1 分鐘走多遠 */
const perMinute: Make = (r) => {
  const speed = four(r, 40, 95, 5), time = four(r, 4, 12), far = speed.map((s, i) => s * time[i]!), at = only(speed, true)!, long = only(far, true), short = only(time, false)!;
  return long === null || long === at || short === at ? null : { q: '四隊走的距離和時間都不一樣。哪一隊走得最快？', a: RUNNERS[at]!, w: others(r, RUNNERS, RUNNERS[at]!, [RUNNERS[long]!, RUNNERS[short]!]), figure: table([['', ...RUNNERS], ['距離（公尺）', ...far], ['時間（分）', ...time]]),
    s: `用距離除以時間，1 分鐘依序走 ${speed.join('、')} 公尺，${RUNNERS[at]}最快。${RUNNERS[long]}走得最遠，但花的時間也多；只看距離或只看時間都不行。` };
};
const journey: Make = (r) => {
  const d = r.mix([0, r.n(1, 2), r.n(1, 2), 3]), v = d.reduce((s, x) => [...s, s[s.length - 1]! + x], [0]).map((x) => x * 100), list: Claim[] = [], t = [0, 5, 10, 15, 20], seg = (i: number) => `${t[i]} 到 ${t[i + 1]} 分`;
  const rest = d.indexOf(0), top = d.indexOf(3), i = r.n(0, 3), slow = d.indexOf(1);
  if (rest === 0) return null;
  for (const k of [rest, top]) list.push({ t: `${seg(k)}停在原地沒有前進`, ok: k === rest, why: `${seg(k)}的距離從 ${v[k]} 公尺到 ${v[k + 1]} 公尺${k === rest ? '，沒有增加' : ''}` });
  for (const k of [top, 3, slow]) if (k >= 0) list.push({ t: `${seg(k)}走得最快`, ok: k === top, why: `${seg(k)}走了 ${d[k]! * 100} 公尺，走最多的是${seg(top)}` });
  for (const x of [d[i]! * 100, v[i + 1]!]) if (x > 0) list.push({ t: `${seg(i)}走了 ${x} 公尺`, ok: x === d[i]! * 100, why: `${seg(i)}從 ${v[i]} 公尺到 ${v[i + 1]} 公尺，走了 ${d[i]! * 100} 公尺` });
  list.push({ t: `從頭到尾走得一樣快`, ok: false, why: `每一段走的距離是 ${d.map((x) => x * 100).join('、')} 公尺` });
  return claims(r, `圖是${r.who()}離開村子的距離紀錄。哪一個說法正確？`, list, { figure: chart('line', t, v, 100, '離村子的距離（公尺）', '時間（分）') });
};

// ── 控制變因 ─────────────────────────────

interface Study { goal: string; result: string; names: [string, string, string]; values: [string, string][]; measure: (s: number[]) => number }
/** 數值照真實的物理關係編：接觸面積不影響摩擦力，其他變因都有影響 */
const STUDIES: Study[] = [
  { goal: '拉動木箱要多少力', result: '拉力（公斤重）', names: ['地面', '箱重', '放法'], values: [['砂地', '木板'], ['空箱', '裝滿'], ['平放', '側放']], measure: ([a, b]) => (a ? 1 : 2) * (b ? 3 : 1) * 4 },
  { goal: '熱湯涼掉的快慢', result: '10 分鐘降幾度', names: ['鍋子', '包布', '湯量'], values: [['鐵鍋', '陶鍋'], ['包布', '不包布'], ['半鍋', '滿鍋']], measure: ([a, b, c]) => 8 + (a ? 0 : 5) + (b ? 9 : 0) + (c ? 0 : 7) },
  { goal: '糖塊溶解的快慢', result: '溶完要幾秒', names: ['水溫', '攪拌', '糖塊'], values: [['熱水', '冷水'], ['攪拌', '不攪拌'], ['整塊', '敲碎']], measure: ([a, b, c]) => 15 * (a ? 3 : 1) * (b ? 2 : 1) + (c ? 0 : 20) },
  { goal: '溼布變乾的快慢', result: '幾分鐘變乾', names: ['地方', '風', '晾法'], values: [['太陽下', '樹蔭下'], ['有風', '沒有風'], ['攤開', '對摺']], measure: ([a, b, c]) => 25 + (a ? 30 : 0) + (b ? 18 : 0) + (c ? 22 : 0) },
];
const bits = (n: number): number[] => [n & 1, (n >> 1) & 1, (n >> 2) & 1];
const gapOf = (a: number[], b: number[]): number[] => a.flatMap((v, i) => (v === b[i] ? [] : [i]));
const TWOS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const;
const duo = ([i, j]: readonly [number, number]): string => `${FOUR[i]}和${FOUR[j]}`;
const studyTable = (t: Study, all: number[][], add: number, results = true): string => table([['', ...t.names, ...(results ? [t.result] : [])], ...all.map((s, i) => [FOUR[i]!, ...s.map((v, c) => t.values[c]![v]!), ...(results ? [t.measure(s) + add] : [])])]);
const pickPair: Make = (r) => {
  const t = r.of(STUDIES), all = r.mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4).map(bits), k = r.n(0, 2), at = single(TWOS, ([i, j]) => { const d = gapOf(all[i]!, all[j]!); return d.length === 1 && d[0] === k; });
  const mixed = r.mix(TWOS.filter(([i, j]) => { const d = gapOf(all[i]!, all[j]!); return d.length > 1 && d.includes(k); }));
  if (at === null || !mixed[0]) return null;
  const [p, q] = mixed[0], extra = gapOf(all[p]!, all[q]!).filter((x) => x !== k).map((x) => t.names[x]);
  return { q: `${r.who()}想研究「${t.names[k]}」會不會影響${t.goal}，做了四次實驗。應該拿哪兩次來比較？`, a: duo(TWOS[at]!), w: others(r, TWOS.map(duo), duo(TWOS[at]!), mixed.slice(0, 2).map(duo)), figure: studyTable(t, all, 0, false),
    s: `只有${duo(TWOS[at]!)}的${t.names[k]}不同，其他條件都相同。${duo(mixed[0])}連${extra.join('、')}也不同，結果不一樣時，說不出是誰造成的。` };
};
/** 每兩次實驗配一個結論：只差一樣的才下得了結論 */
const verdicts = (t: Study, all: number[][], add: number): Claim[] => TWOS.flatMap(([i, j]) => {
  const d = gapOf(all[i]!, all[j]!), [x, y] = [t.measure(all[i]!) + add, t.measure(all[j]!) + add];
  return d.map((k) => { const alone = d.length === 1, moved = x !== y; return { t: `比較${duo([i, j])}，知道${t.names[k]}${moved ? '會' : '不會'}影響結果`, ok: alone, why: alone ? `${duo([i, j])}只有${t.names[k]}不同，結果是 ${x} 和 ${y}` : `${duo([i, j])}的${d.map((n) => t.names[n]).join('和')}都不同，分不出是誰的影響` }; });
});
const conclude: Make = (r) => {
  const t = r.of(STUDIES), all = r.mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4).map(bits), add = r.n(0, 6);
  return claims(r, `四次實驗研究${t.goal}，結果如表。哪一個結論有根據？`, verdicts(t, all, add), { figure: studyTable(t, all, add) });
};
const baseless: Make = (r) => {
  const t = r.of(STUDIES), base = bits(r.n(0, 7)), all = r.mix([base, ...[0, 1, 2].map((k) => base.map((v, i) => (i === k ? 1 - v : v)))]), add = r.n(0, 6), list = verdicts(t, all, add), d = claims(r, `四次實驗研究${t.goal}，結果如表。哪一個結論「沒有」根據？`, list, { figure: studyTable(t, all, add) }, true);
  return d && { ...d, s: `「${d.a}」沒有根據：${list.find((c) => c.t === d.a)!.why}。其他三個都只改變一個條件，可以下結論。` };
};
const nextTrial: Make = (r) => {
  const t = r.of(STUDIES), a = bits(r.n(0, 7)), [k, x, y] = r.mix([0, 1, 2]) as [number, number, number], flip = (...at: number[]) => a.map((v, i) => t.values[i]![at.includes(i) ? 1 - v : v]!).join('、'), b = a.map((v, i) => (i === y ? v : 1 - v));
  return { q: `甲是「${flip()}」，乙是「${b.map((v, i) => t.values[i]![v]).join('、')}」，結果不同，但分不出原因。要知道${t.names[k]}有沒有影響${t.goal}，應該再做哪一次和甲比較？`, a: flip(k), w: r.mix([flip(x), flip(y), flip(k, y), flip(k, x, y), flip(x, y)]),
    s: `甲和乙的${t.names[k]}、${t.names[x]}都不同。再做一次「${flip(k)}」，和甲只差${t.names[k]}，才看得出它有沒有影響。` };
};

// ── 彈簧 ─────────────────────────────────

const spring = (r: Rng): { base: number; k: number; n: number[]; len: number[] } => { const base = r.n(8, 20), k = r.n(2, 6), n = [0, 1, 2, 3, 4]; return { base, k, n, len: n.map((x) => base + x * k) }; };
const NOTE = '（都沒有超過彈簧能承受的重量）';
const springFigure = (len: number[], n: readonly number[] = [0, 1, 2, 3, 4]): string => table([['掛幾顆鐵球', ...n], ['彈簧長度', ...len]], '彈簧的長度（公分）');
const stretch: Make = (r) => {
  const { base, k, len } = spring(r), m = r.n(6, 10), a = base + m * k;
  return { q: `每顆鐵球一樣重。掛 ${m} 顆時，彈簧長幾公分？${NOTE}`, a, w: [m * k, a - k, (base + 4 * k) * 2, a + k, m * (base + k)], u: '公分', figure: springFigure(len), s: `每多掛 1 顆，彈簧多長 ${k} 公分。掛 ${m} 顆伸長 ${k} × ${m} = ${k * m}（公分），加上原來的 ${base} 公分，長 ${a} 公分。不要忘了加上原來的長度。` };
};
const pullOf: Make = (r) => {
  const { base, k, len } = spring(r), m = r.n(5, 12), total = base + m * k;
  return { q: `鐵球都一樣重。改掛一塊石頭，彈簧長 ${total} 公分。石頭和幾顆鐵球一樣重？${NOTE}`, a: m, w: [Math.round(total / k), m - 1, m + 1, m * k, Math.round((total / len[1]!))], u: '顆', figure: springFigure(len), s: `彈簧原來長 ${base} 公分，伸長了 ${total} − ${base} = ${m * k}（公分）。1 顆鐵球伸長 ${k} 公分，${m * k} ÷ ${k} = ${m}（顆）。要用伸長的長度來算，不是彈簧的全長。` };
};
const oddRecord: Make = (r) => {
  const base = r.n(8, 20), k = r.n(2, 6), n = [0, 1, 2, 3, 4, 5], at = r.n(1, 4), off = r.of([-1, 1]) * r.n(1, k - 1), len = n.map((x) => base + x * k + (x === at ? off : 0)), say = (i: number) => `掛 ${i} 顆時`;
  return { q: `${r.who()}量彈簧的長度，六次裡有一次讀錯了。鐵球都一樣重，最可能是哪一次？`, a: say(at), w: others(r, n.map(say), say(at), [say(at + 1), say(at - 1)]), figure: springFigure(len, n), s: `每多 1 顆應該多長一樣多，其他幾次都符合每顆 ${k} 公分，所以掛 ${at} 顆時應該是 ${base + at * k} 公分，不是 ${len[at]} 公分。` };
};
const softer: Make = (r) => {
  const a = r.n(8, 16), b = a + r.n(3, 9), n = r.n(2, 5), i = r.n(2, 6), j = r.n(2, 6), x = i * n, y = j * n, v = versus('甲', '乙', x, y, a + x - b - y, '伸長比較多，多', '公分');
  return v && { q: `兩條彈簧掛一樣重的鐵球，長度如表。哪一條伸長比較多？多幾公分？`, a: v.a, w: v.w, figure: table([['', '不掛', `掛 ${n} 顆`], ['甲', a, a + x], ['乙', b, b + y]], '彈簧的長度（公分）'), s: `甲伸長 ${a + x} − ${a} = ${x}（公分），乙伸長 ${b + y} − ${b} = ${y}（公分），相差 ${v.d} 公分。要減掉原來的長度，不能直接比掛上以後的長度。` };
};

// ── 太陽與星星的位置（北緯 24 度） ───────

const RAD = Math.PI / 180, LAT = 24 * RAD;
/** 天體的高度角與方位；hours 是離最高點幾小時，還沒到最高點是負的 */
const sky = (dec: number, hours: number): { up: number; az: number; dir: Dir } => {
  const d = dec * RAD, h = hours * 15 * RAD, up = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(h));
  const az = ((Math.atan2(-Math.cos(d) * Math.sin(h), Math.cos(LAT) * Math.sin(d) - Math.sin(LAT) * Math.cos(d) * Math.cos(h)) / RAD) + 360) % 360;
  return { up: Math.round(up / RAD), az, dir: DIRS[Math.round(az / 45) % 8]! };
};
/** 離兩個方位的交界太近時不出，免得和實際觀察不合 */
const clear = (az: number): boolean => Math.abs((((az % 45) + 45) % 45) - 22.5) > 3;
const SUNS: readonly Dir[] = ['東', '東南', '南', '西南', '西', '東北', '西北'];
const sunFrom = (turned: boolean): Make => (r) => {
  const sun = r.of(SUNS), to = turn(sun, 4), up: Dir = turned ? r.of(['東', '南', '西'] as const) : '北';
  return { q: `從上往下看，地上的竿子和影子如圖。這時候太陽在竿子的哪一個方位？${turned ? '（先看指北箭頭）' : ''}`, a: `${sun}方`, w: [`${to}方`, `${turn(sun, 2)}方`, `${turn(sun, -2)}方`], figure: shadow(to, up), s: `影子指向${to}方，太陽在影子的相反方向，就是${sun}方。${turned ? '這張圖的上方不是北方，要先找出北邊。' : `影子指的方向不是太陽的方向。`}` };
};
const TIMES = FOUR.map((n) => `${n}時刻`);
const lengthTell: Make = (r) => {
  const v = four(r, 35, 260, 5), high = r.n(0, 1) === 1, at = only(v, !high)!, back = only(v, high)!;
  return { q: `同一根竿子，在四個時刻量影子的長度。哪一個時刻太陽的高度角最${high ? '大' : '小'}？`, a: TIMES[at]!, w: others(r, TIMES, TIMES[at]!, [TIMES[back]!]), figure: table([['', ...FOUR], ['影長（公分）', ...v]]), s: `太陽越高，影子越短。${TIMES[at]}的影子 ${v[at]} 公分，${high ? '最短，太陽最高' : '最長，太陽最低'}。影子長不代表太陽高。` };
};
const lengthOrder: Make = (r) => {
  const v = four(r, 15, 80), long = r.n(0, 1) === 1, rank = [0, 1, 2, 3].sort((a, b) => (long ? v[a]! - v[b]! : v[b]! - v[a]!)), say = (l: number[]) => l.map((i) => FOUR[i]).join('、'), [a, b, c, d] = rank as [number, number, number, number];
  if (rank.some((x, i) => i > 0 && Math.abs(v[x]! - v[rank[i - 1]!]!) < 4)) return null;
  return { q: `同一根竿子，四個時刻太陽的高度角如表。竿影的長度，由${long ? '長到短' : '短到長'}怎麼排？`, a: say(rank), w: [say([d, c, b, a]), say([b, a, c, d]), say([a, b, d, c]), say([a, c, b, d])], figure: table([['', ...FOUR], ['高度角（度）', ...v]]), s: `太陽越低影子越長。高度角${long ? '由小到大' : '由大到小'}是 ${rank.map((i) => v[i]).join('、')} 度，所以竿影由${long ? '長到短' : '短到長'}是${say(rank)}。順序和高度角的大小相反。` };
};
interface Day { month: number; rise: string; noon: number; at: number }
const seasons: Make = (r) => {
  const days: Day[] = [{ month: 3, rise: '接近正東', noon: r.n(63, 66), at: r.n(355, 362) }, { month: 6, rise: '東方偏北', noon: r.n(86, 88), at: r.n(303, 307) }, { month: 9, rise: '接近正東', noon: r.n(64, 67), at: r.n(342, 346) }, { month: 12, rise: '東方偏南', noon: r.n(42, 44), at: r.n(389, 395) }];
  const list = r.mix(days), want = r.of([6, 12]), at = list.findIndex((d) => d.month === want), hide = r.n(0, 2), clock = (t: number) => `${Math.floor(t / 60)}:${`${t % 60}`.padStart(2, '0')}`, cols = [['日出方位', (d: Day) => d.rise], ['正午高度角', (d: Day) => `${d.noon} 度`], ['日出時刻', (d: Day) => clock(d.at)]] as const;
  const shown = cols.filter((_, i) => i !== hide), back = list.findIndex((d) => d.month === 18 - want), me = list[at]!;
  return { q: `在臺灣北部，3 月、6 月、9 月、12 月各選一天看太陽。哪一列是 ${want} 月？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!, [FOUR[back]!]), figure: table([['', ...shown.map((c) => c[0])], ...list.map((d, i) => [FOUR[i]!, ...shown.map((c) => c[1](d))])]), s: want === 6 ? `6 月的太陽從東方偏北升起，日出早，正午也升得最高，是${FOUR[at]}。日出最晚、正午最低的是 12 月。` : `12 月的太陽從東方偏南升起，日出晚，正午的高度角也最小，只有 ${me.noon} 度左右，是${FOUR[at]}。日出最早、正午最高的是 6 月。` };
};
const hourName = (h: number): string => (h < 12 ? `上午 ${h} 時` : h === 12 ? '中午 12 時' : `下午 ${h - 12} 時`);
const sunDay: Make = (r) => {
  const dec = -r.n(12, 23), hours = [...r.mix([8, 9, 10, 11]).slice(0, 2), 12, ...r.mix([13, 14, 15, 16]).slice(0, 2)].sort((a, b) => a - b), s = hours.map((h) => sky(dec, h - 12)), list: Claim[] = [], [i, j] = r.mix([0, 1, 2, 3, 4]) as [number, number];
  if (s.some((x) => !clear(x.az)) || s[i]!.up === s[j]!.up) return null;
  const t = hours.map(hourName), figure = table([['', ...hours.map((h) => `${h > 12 ? h - 12 : h} 時`)], ['方位', ...s.map((x) => x.dir)], ['高度角', ...s.map((x) => x.up)]], '某個冬日，上午到下午的太陽');
  for (const d of [turn(s[i]!.dir, 4), s[i]!.dir]) list.push({ t: `${t[i]}，竿影指向${d}方`, ok: d !== s[i]!.dir, why: `${t[i]}太陽在${s[i]!.dir}方，竿影指向相反的${turn(s[i]!.dir, 4)}方` });
  for (const [p, q] of [[i, j], [j, i]] as const) list.push({ t: `${t[p]}的竿影比${t[q]}長`, ok: s[p]!.up < s[q]!.up, why: `${t[p]}高度角 ${s[p]!.up} 度，${t[q]} ${s[q]!.up} 度，太陽越低影子越長` });
  for (const w of ['短', '長']) list.push({ t: `從${t[0]}到${t[2]}，竿影越來越${w}`, ok: w === '短', why: `這段時間高度角從 ${s[0]!.up} 度升到 ${s[2]!.up} 度，竿影越來越短` });
  return claims(r, '看太陽的觀測紀錄，哪一個關於竿影的說法正確？', list, { figure });
};
const VIEWS: readonly Dir[] = DIRS;
const readAltitude: Make = (r) => {
  const deg = r.n(2, 16) * 5, view = r.of(VIEWS), side = r.of(['left', 'right'] as const);
  if (Math.abs(deg - 45) < 5) return null;
  const say = (d: Dir, a: number) => `${d}方，${a} 度`, back = turn(view, 4);
  return r.n(0, 1) ? { q: `從地平線往上量，圖中的星星高度角是幾度？`, a: deg, w: [90 - deg, 180 - deg, deg + 10, deg - 10], u: '度', figure: altitude(deg, side, `面向${view}方`), s: `高度角從地平線的 0 度開始，往上量到星星，是 ${deg} 度。${90 - deg} 度是從頭頂往下量，量反了。` }
    : { q: `${r.who()}照圖上的方向看星星。這顆星的方位和高度角是多少？`, a: say(view, deg), w: [say(view, 90 - deg), say(back, deg), say(back, 90 - deg)], figure: altitude(deg, side, `面向${view}方`), s: `面向哪裡看到星星，方位就是哪裡，所以是${view}方；高度角從地平線往上量，是 ${deg} 度。從頭頂往下量會變成 ${90 - deg} 度。` };
};
const fists: Make = (r) => {
  const n = r.n(2, 6), half = r.n(0, 1), m = r.of([5, 10, 15, 20, 25]), up = r.n(0, 1) === 1, x = n * 10 + half * 5, a = up ? x + m : x - m;
  if (a < 10 || a > 85 || a === 90 - x) return null;
  return { q: `伸直手臂，一個拳頭大約是 10 度。從地平線往上疊 ${n} 個${half ? '半' : ''}拳頭，剛好到甲星；乙星比甲星${up ? '高' : '低'} ${m} 度。乙星的高度角大約是幾度？`, a, w: [up ? x - m : x + m, x, 90 - a, a + 10, a - 10], u: '度', s: `甲星大約是 ${x} 度，乙星${up ? '比較高，要加' : '比較低，要減'} ${m} 度，所以大約是 ${a} 度。高度角都從地平線開始算。` };
};
const STARS = FOUR.map((n) => `${n}星`);
const findStar: Make = (r) => {
  const dir = r.of(DIRS), n = r.n(1, 7), half = r.n(0, 1), up = n * 10 + half * 5, far = 90 - up;
  if (Math.abs(up - far) < 10) return null;
  const list = r.mix([[dir, up], [dir, far], [turn(dir, 4), up], [r.of([turn(dir, 2), turn(dir, -2)]), r.of([up, far])]] as const), at = list.findIndex(([d, u]) => d === dir && u === up), low = list.findIndex(([d, u]) => d === dir && u === far), back = list.findIndex(([d, u]) => d === turn(dir, 4) && u === up);
  return { q: `面向${dir}方，伸直手臂從地平線往上疊 ${n} 個${half ? '半' : ''}拳頭（一個約 10 度），會看到哪一顆星？`, a: STARS[at]!, w: others(r, STARS, STARS[at]!, [STARS[low]!, STARS[back]!]), figure: table([['', '方位', '高度角（度）'], ...list.map(([d, u], i) => [STARS[i]!, d, u])]), s: `要同時符合${dir}方和大約 ${up} 度，只有${STARS[at]}。${STARS[low]}方位對，但高度角不對；${STARS[back]}高度角對，方位卻相反。` };
};
const night: Make = (r) => {
  const dec = r.n(-22, 8), start = -r.n(1, 9) / 2, hours = [7, 8, 9, 10, 11], s = hours.map((_, i) => sky(dec, start + i)), up = s.map((x) => x.up), at = only(up, true), list: Claim[] = [], t = hours.map((h) => `${h} 時`), i = r.n(0, 3), j = r.n(i + 1, 4);
  if (at === null || s.some((x) => !clear(x.az) || x.up < 8) || up[i] === up[j]) return null;
  const low = only(up, false), rise = up[j]! > up[i]!, d = Math.abs(up[j]! - up[i]!);
  for (const k of [at, low]) if (k !== null) list.push({ t: `${t[k]}的時候，這顆星最高`, ok: k === at, why: `五次裡高度角最大的是${t[at]}的 ${up[at]} 度` });
  for (const y of [rise, !rise]) list.push({ t: `從 ${t[i]}到 ${t[j]}，它的高度角${y ? '增加' : '減少'} ${d} 度`, ok: y === rise, why: `高度角從 ${up[i]} 度變成 ${up[j]} 度，${rise ? '增加' : '減少'} ${d} 度` });
  for (const y of [`從${s[0]!.dir}方移到${s[4]!.dir}方`, `從${s[4]!.dir}方移到${s[0]!.dir}方`]) if (s[0]!.dir !== s[4]!.dir) list.push({ t: `這四個小時，它${y}`, ok: y.startsWith(`從${s[0]!.dir}`), why: `${t[0]}在${s[0]!.dir}方，${t[4]}在${s[4]!.dir}方` });
  list.push({ t: '它整晚都停在同一個位置', ok: false, why: '方位和高度角都有改變' });
  return claims(r, '記錄同一顆星晚上的位置，哪一個說法正確？', list, { figure: table([['', ...t], ['方位', ...s.map((x) => x.dir)], ['高度角', ...up]], '晚上 7 時到 11 時的同一顆星') });
};

// ── 聲音的高低 ───────────────────────────

const pluck: Make = (r) => {
  const v = four(r, 90, 260, 1), high = r.n(0, 1) === 1, at = only(v, !high)!, back = only(v, high)!;
  if ([...v].sort((a, b) => a - b).some((x, i, l) => i > 0 && x - l[i - 1]! < 24)) return null;
  return { q: `四條弦的粗細、材料和鬆緊都一樣，只有長短不同。用一樣的力撥，哪一條的聲音最${high ? '高' : '低'}？`, a: `${FOUR[at]}弦`, w: others(r, FOUR.map((n) => `${n}弦`), `${FOUR[at]}弦`, [`${FOUR[back]}弦`]), figure: strings(v), s: `其他條件相同時，弦越短，振動越快，聲音越高。${FOUR[at]}弦最${high ? '短，聲音最高' : '長，聲音最低'}。長的弦聲音比較低，不是比較高。` };
};
/** 吹瓶口是空氣在振動，敲瓶子是瓶子和水在振動，高低剛好相反 */
const jars: Make = (r) => {
  const v = four(r, 12, 88, 1), blow = r.n(0, 1) === 1, high = r.n(0, 1) === 1, at = only(v, blow === high)!, back = only(v, blow !== high)!;
  if ([...v].sort((a, b) => a - b).some((x, i, l) => i > 0 && x - l[i - 1]! < 12)) return null;
  return { q: `四個一樣的瓶子裝了不同高度的水。${blow ? '對著瓶口吹氣' : '用小木棒輕敲瓶身'}，哪一瓶的聲音最${high ? '高' : '低'}？`, a: `${FOUR[at]}瓶`, w: others(r, FOUR.map((n) => `${n}瓶`), `${FOUR[at]}瓶`, [`${FOUR[back]}瓶`]), figure: bottles(v.map((x) => x / 100)),
    s: blow ? `吹瓶口時，振動的是瓶裡的空氣。水越多，空氣柱越短，聲音越高，所以最${high ? '高' : '低'}的是${FOUR[at]}瓶。如果改成敲瓶子，高低就會相反。` : `敲瓶子時，瓶身和水一起振動。水越多，振動越慢，聲音越低，所以最${high ? '高' : '低'}的是${FOUR[at]}瓶。如果改成對瓶口吹氣，高低就會相反。` };
};
const bestString: Make = (r) => {
  const high = r.n(0, 1) === 1, good = high ? 0 : 1, rest = r.mix([1, 2, 3, 4, 5, 6, 7]).slice(0, 3).map((n) => bits(n).map((b) => (b ? 1 - good : good))), all = r.mix([[good, good, good], ...rest]), at = all.findIndex((s) => s.every((v) => v === good)), hit = all.map(() => r.n(0, 1)), words = [['短', '長'], ['細', '粗'], ['緊', '鬆']];
  const trap = all.findIndex((_, i) => i !== at && hit[i] === 1);
  if (trap < 0 || hit[at] === 1) return null;
  return { q: `四條弦的材料一樣，其他條件如表。哪一條弦的聲音最${high ? '高' : '低'}？`, a: `${FOUR[at]}弦`, w: others(r, FOUR.map((n) => `${n}弦`), `${FOUR[at]}弦`, [`${FOUR[trap]}弦`]), figure: table([['', '長短', '粗細', '鬆緊', '撥的力'], ...all.map((s, i) => [`${FOUR[i]}弦`, ...s.map((v, c) => words[c]![v]!), hit[i] ? '用力' : '輕輕'])]),
    s: `弦越短、越細、越緊，聲音越高；越長、越粗、越鬆，聲音越低。${FOUR[at]}弦三樣都是${all[at]!.map((v, c) => words[c]![v]).join('、')}。用力撥只會讓聲音變大，不會變${high ? '高' : '低'}。` };
};
const highLoud: Make = (r) => {
  const ups = ['把弦按短一點', '把弦調緊一點', '換細一點的弦'], downs = ['把弦放長一點', '把弦調鬆一點', '換粗一點的弦'], hits = ['用力撥', '輕輕撥'], high = r.n(0, 1), loud = r.n(0, 1), say = (h: number, l: number) => `${r.of(h ? ups : downs)}，${hits[l ? 0 : 1]}`;
  return { q: `${r.of(['豎琴', '魯特琴', '小提琴'])}的聲音原來不高不低、不大不小。想讓聲音變${high ? '高' : '低'}又變${loud ? '大' : '小'}，應該怎麼做？`, a: say(high, loud), w: [say(high, 1 - loud), say(1 - high, loud), say(1 - high, 1 - loud)], s: `弦越短、越細、越緊聲音越高，反過來就越低；撥的力越大，聲音越大。高低和大小是兩件事，要分開調整。` };
};

// ── 分類檢索 ─────────────────────────────

const TRAITS: readonly (readonly [string, string, string])[] = [['有翅膀嗎？', '有翅膀', '沒有翅膀'], ['有鱗片嗎？', '有鱗片', '沒有鱗片'], ['有角嗎？', '有角', '沒有角'], ['有尾巴嗎？', '有尾巴', '沒有尾巴'], ['有六隻腳嗎？', '有六隻腳', '有四隻腳'], ['會發光嗎？', '會發光', '不會發光'], ['住在水裡嗎？', '住在水裡', '住在地上'], ['有長毛嗎？', '有長毛', '沒有長毛']];
const KINDS = FOUR.map((n) => `${n}類`);
const tree = (r: Rng) => { const [a, b, c, d] = r.mix(TRAITS) as [typeof TRAITS[number], typeof TRAITS[number], typeof TRAITS[number], typeof TRAITS[number]]; return { a, b, c, d, figure: keyTree(a[0], [b[0], c[0]], KINDS) }; };
/** 第一問、左邊第二問、右邊第二問的答案（0 是、1 否）會走到哪一類 */
const walk = (x: number, y: number, z: number): number => (x === 0 ? y : 2 + z);
const LANDS = ['石林', '霧湖', '月光谷', '蘑菇林', '鹽沼'];
const sortOne: Make = (r) => {
  const t = tree(r), [x, y, z, k] = [r.n(0, 1), r.n(0, 1), r.n(0, 1), r.n(0, 1)], at = walk(x, y, z), text = r.mix([t.a[1 + x], t.b[1 + y], t.c[1 + z], t.d[1 + k]]).join('、');
  const used = x === 0 ? t.b : t.c, idle = x === 0 ? t.c : t.b;
  return { q: `用圖裡的問題替${r.of(LANDS)}的生物分類。有一種生物${text}，牠屬於哪一類？`, a: KINDS[at]!, w: others(r, KINDS, KINDS[at]!, [KINDS[at ^ 1]!, KINDS[walk(1 - x, y, z)]!]), figure: t.figure, s: `從最上面開始：牠${t.a[1 + x]}，走「${x === 0 ? '是' : '否'}」；再看牠${used[1 + (x === 0 ? y : z)]}，就到${KINDS[at]}。走到這一邊，就不必回答「${idle[0]}」。` };
};
const traitsOf: Make = (r) => {
  const t = tree(r), at = r.n(0, 3), x = at < 2 ? 0 : 1, y = at % 2, second = x === 0 ? t.b : t.c, other = x === 0 ? t.c : t.b, say = (i: number, j: number, s = second) => `${t.a[1 + i]}，${s[1 + j]}`;
  return { q: `照圖裡的問題分類，被分到${KINDS[at]}的生物，一定有哪些特徵？`, a: say(x, y), w: [say(x, 1 - y), say(1 - x, y), r.of([say(1 - x, y, other), say(1 - x, 1 - y, other)]), say(1 - x, 1 - y)], figure: t.figure, s: `從${KINDS[at]}往上找：第二個問題的答案是「${y === 0 ? '是' : '否'}」，第一個問題的答案是「${x === 0 ? '是' : '否'}」，所以${say(x, y)}。只走錯一個「是」或「否」，就會到別類。` };
};
const sameKind: Make = (r) => {
  const t = tree(r), made = (v: readonly number[]) => [t.a, t.b, t.c].map((s, i) => s[1 + v[i]!]!).join('、'), me = [r.n(0, 1), r.n(0, 1), r.n(0, 1)] as const, [x, y, z] = me, at = walk(x, y, z);
  const right = x === 0 ? [x, y, 1 - z] : [x, 1 - y, z], w = x === 0 ? [[x, 1 - y, z], [1 - x, y, z], [1 - x, y, 1 - z], [x, 1 - y, 1 - z]] : [[x, y, 1 - z], [1 - x, y, z], [1 - x, 1 - y, z], [x, 1 - y, 1 - z]];
  return { q: `照圖裡的問題分類。一種生物${made(me)}。下面哪一種會和牠分在同一類？`, a: made(right), w: w.map(made), figure: t.figure, s: `牠走到${KINDS[at]}，只用到「${t.a[0]}」和「${(x === 0 ? t.b : t.c)[0]}」兩個問題。這兩個答案相同就同一類；「${(x === 0 ? t.c : t.b)[0]}」在這一邊用不到，不同也沒關係。` };
};

// ── 酸鹼 ─────────────────────────────────

const LIQUIDS: readonly (readonly string[])[] = [['白醋', '檸檬汁'], ['糖水', '食鹽水'], ['石灰水', '小蘇打水', '肥皂水']], NATURE = ['酸性', '中性', '鹼性'], CUPS = FOUR.map((n) => `${n}杯`);
/** 紅色與藍色石蕊試紙碰到酸、中、鹼以後的顏色 */
const LITMUS = [['紅', '紅'], ['紅', '藍'], ['藍', '藍']] as const;
const RULE = '酸性讓藍色試紙變紅，鹼性讓紅色試紙變藍，中性都不變色';
const litmus: Make = (r) => {
  const want = r.n(0, 2), kinds = r.mix([want, ...Array.from({ length: 3 }, () => r.of([0, 1, 2].filter((k) => k !== want)))]), at = kinds.indexOf(want), wrong = kinds.findIndex((k) => k === (want === 1 ? 0 : 2 - want));
  return { q: `四杯液體各用紅色、藍色石蕊試紙測試，試紙後來的顏色如表。哪一杯是${NATURE[want]}？`, a: CUPS[at]!, w: others(r, CUPS, CUPS[at]!, wrong < 0 ? [] : [CUPS[wrong]!]), figure: table([['', '紅色試紙', '藍色試紙'], ...kinds.map((k, i) => [CUPS[i]!, ...LITMUS[k]!.map((c) => `${c}色`)])], '碰到液體以後的顏色'), s: `${RULE}。${CUPS[at]}的紅色試紙是${LITMUS[want]![0]}色，藍色試紙是${LITMUS[want]![1]}色，所以是${NATURE[want]}。` };
};
interface Mix { kinds: number[]; names: string[]; say: (k: readonly number[]) => string }
const three = (r: Rng): Mix => { const kinds = r.mix([0, 1, 2]), drink = LIQUIDS.map((l) => r.of(l)); return { kinds, names: r.mix(drink), say: (k) => k.map((x, i) => `${FOUR[i]}${drink[x]}`).join('、') }; };
const swaps = (k: number[]): number[][] => { const at = [0, 1, 2].map((x) => k.indexOf(x)), sw = (a: number, b: number) => k.map((v) => (v === a ? b : v === b ? a : v)); return at.length ? [sw(0, 2), sw(1, 2), sw(0, 1), k.map((v) => (v + 1) % 3), k.map((v) => (v + 2) % 3)] : []; };
const nameThem: Make = (r) => {
  const m = three(r);
  return { q: `甲、乙、丙是${m.names.join('、')}，順序不明。用兩種石蕊試紙測試，後來的顏色如表。哪一個判斷正確？`, a: m.say(m.kinds), w: swaps(m.kinds).map(m.say), figure: table([['', '紅色試紙', '藍色試紙'], ...m.kinds.map((k, i) => [`${FOUR[i]}杯`, ...LITMUS[k]!.map((c) => `${c}色`)])], '碰到液體以後的顏色'), s: `${RULE}。所以${m.kinds.map((k, i) => `${FOUR[i]}是${NATURE[k]}`).join('、')}，也就是${m.say(m.kinds)}。` };
};
const twoTests: Make = (r) => {
  const m = three(r), red = r.n(0, 1) === 1, hit = red ? 2 : 0, first = m.kinds.indexOf(hit), left = [0, 1, 2].filter((i) => i !== first), y = r.of(left), kind = m.kinds[y]!, second = red ? (kind === 0 ? '變紅' : '沒有變色') : kind === 2 ? '變藍' : '沒有變色', last = left.find((i) => i !== y)!;
  return { q: `甲、乙、丙是${m.names.join('、')}，順序不明。${red ? '紅' : '藍'}色石蕊試紙只有碰到${FOUR[first]}才變${red ? '藍' : '紅'}；再用${red ? '藍' : '紅'}色試紙測${FOUR[y]}，${second}。哪一個判斷正確？`, a: m.say(m.kinds), w: swaps(m.kinds).map(m.say),
    s: `${red ? '紅色試紙變藍的是鹼性' : '藍色試紙變紅的是酸性'}，所以${FOUR[first]}是${NATURE[hit]}；${FOUR[y]}${second}，是${NATURE[kind]}，剩下的${FOUR[last]}就是${NATURE[m.kinds[last]!]}。也就是${m.say(m.kinds)}。` };
};
const cabbage: Make = (r) => {
  const order = ['紅色', '粉紅色', '紫色', '藍色', '黃綠色'], kind = [0, 0, 1, 2, 2], shown = r.mix([0, 1, 2, 3, 4]).slice(0, 4), want = r.n(0, 2), at = single(shown, (i) => kind[i] === want);
  if (at === null) return null;
  return { q: `紫色高麗菜汁遇到酸性變紅或粉紅，遇到中性還是紫色，遇到鹼性變藍、綠或黃。四杯液體滴入後的顏色如表，哪一杯是${NATURE[want]}？`, a: CUPS[at]!, w: others(r, CUPS, CUPS[at]!), figure: table([['', ...CUPS], ['顏色', ...shown.map((i) => order[i]!)]]), s: `${CUPS[at]}變成${order[shown[at]!]}，照題目說的規則是${NATURE[want]}。另外三杯依序是${shown.filter((_, i) => i !== at).map((i) => NATURE[kind[i]!]).join('、')}。` };
};

// ── 地層 ─────────────────────────────────

const FILLS: readonly Pattern[] = ['plain', 'dots', 'slant', 'brick', 'cross', 'wave'];
const BEDS = [...FOUR, '戊', '己'].map((n) => `${n}層`);
const layers = (r: Rng, n: number) => ({ fill: r.mix(FILLS).slice(0, n), tag: r.mix(BEDS.slice(0, n)) });
const oneSite: Make = (r) => {
  const { fill, tag } = layers(r, 5), old = r.n(0, 1) === 1, a = old ? tag[4]! : tag[0]!;
  return { q: `這處地層沒有翻轉過。哪一層最${old ? '早' : '晚'}形成？`, a, w: [old ? tag[0]! : tag[4]!, old ? tag[3]! : tag[1]!, tag[2]!, old ? tag[1]! : tag[3]!], figure: strata([{ name: '山崖的地層', beds: fill.map((f, i) => ({ fill: f, tag: tag[i]! })) }]), s: `泥沙一層一層往上堆，沒有翻轉的地層，越下面的越早形成。最${old ? '下面' : '上面'}的是${a}，所以最${old ? '早' : '晚'}。` };
};
const middle: Make = (r) => {
  const { fill, tag } = layers(r, 5), [i, j] = r.mix([0, 1, 2, 3, 4]) as [number, number], figure = strata([{ name: '山崖的地層', beds: fill.map((f, k) => ({ fill: f, tag: tag[k]! })) }]), old = i > j, say = (l: string[]) => l.join('、'), up = [...tag].reverse(), pickThree = r.mix(up).slice(0, 3).sort((a, b) => up.indexOf(a) - up.indexOf(b)), [a, b, c] = pickThree as [string, string, string];
  return { q: `這處地層沒有翻轉過。${say(r.mix(pickThree))}，由${old ? '早到晚' : '晚到早'}的形成順序是什麼？`, a: old ? say([a, b, c]) : say([c, b, a]), w: old ? [say([c, b, a]), say([b, a, c]), say([a, c, b])] : [say([a, b, c]), say([b, c, a]), say([c, a, b])], figure, s: `越下面的越早形成。這三層由下往上是${say([a, b, c])}，這就是由早到晚的順序${old ? '' : '，由晚到早要反過來'}。` };
};
/** 兩處山崖用相同的花樣對起來 */
const twoSites: Make = (r) => {
  const over = r.n(1, 2), n = 6 - over, { fill } = layers(r, n), names = r.mix(BEDS), top = fill.slice(0, 3), low = fill.slice(n - 3), site = (f: Pattern[], from: number) => f.map((x, i) => ({ fill: x, tag: names[from + i]! })), upper = site(top, 0), lower = site(low, 3), leftUp = r.n(0, 1) === 1, old = r.n(0, 1) === 1;
  const a = old ? names[5]! : names[0]!, trap = old ? names[2]! : names[3]!, sites = [{ name: '東崖', beds: leftUp ? upper : lower }, { name: '西崖', beds: leftUp ? lower : upper }];
  return { q: `兩處地層都沒有翻轉過，花樣相同的是同一層。兩處合起來看，哪一層最${old ? '早' : '晚'}形成？`, a, w: [trap, old ? names[0]! : names[5]!, ...r.mix(names.filter((x) => x !== a && x !== trap))], figure: strata(sites), s: `花樣相同的那${over === 1 ? '一層' : '兩層'}把兩處接起來：${leftUp === old ? '西崖' : '東崖'}還有更${old ? '下面' : '上面'}的層，所以最${old ? '早' : '晚'}的是${a}。${trap}只是另一處最${old ? '下面' : '上面'}的一層。` };
};
const fault: Make = (r) => {
  const { fill, tag } = layers(r, 5), up = [...tag].reverse(), k = r.n(1, 4), [thing, verb] = r.of([['斷層', '錯動'], ['岩漿', '侵入']] as const), say = (i: number) => `${up[i - 1]}之後，${up[i]}之前`;
  return { q: `這處地層沒有翻轉過。粗紅線是${thing}，切過了下面幾層。${thing}是在什麼時候${verb}的？`, a: say(k), w: r.mix([1, 2, 3, 4].filter((i) => i !== k)).map(say), figure: strata([{ name: '山崖的地層', beds: fill.map((f, i) => ({ fill: f, tag: tag[i]! })), cut: k }]), s: `被切過的層，在${verb}以前就有了；沒有被切過的，是後來才堆上去的。最上面被切過的是${up[k - 1]}，它上面的${up[k]}沒有被切過，所以在兩層之間。` };
};

// ── 溶解前後的重量 ───────────────────────

const G = '公克';
const together: Make = (r) => {
  const cup = r.n(12, 40) * 5, water = r.n(4, 12) * 50, salt = r.n(2, 12) * 5, k = r.n(0, 1), thing = r.of(['食鹽', '砂糖']), a = k ? cup + water + salt : water + salt;
  if (salt > water * 0.3) return null;
  return k ? { q: `杯子重 ${cup} 公克，裝了 ${water} 公克的水，再加入 ${salt} 公克的${thing}，全部溶解。現在連杯子一共重幾公克？`, a, w: [cup + water, water + salt, cup + water - salt, a + salt], u: G, s: `${thing}溶解後看不見，但是還在水裡，重量不會不見：${cup} + ${water} + ${salt} = ${a}（公克）。` }
    : { q: `在 ${water} 公克的水裡加入 ${salt} 公克的${thing}，攪拌到全部溶解。這杯${thing === '食鹽' ? '鹽' : '糖'}水重幾公克？（不算杯子）`, a, w: [water, water - salt, a + salt, a - 10, salt], u: G, s: `溶解以後，${thing}還在水裡，重量不會不見：${water} + ${salt} = ${a}（公克）。水看起來沒有變多，不代表重量沒變。` };
};
const undissolved: Make = (r) => {
  const water = r.of([50, 100, 150, 200, 250]), most = water * 0.36, extra = r.n(2, 14), salt = most + extra, a = water + most;
  return { q: `${water} 公克的水加入 ${salt} 公克的食鹽，攪拌很久，杯底還有 ${extra} 公克沒有溶解。把沉在杯底的鹽拿掉，鹽水重幾公克？`, a, w: [water + salt, water, water + extra, water - extra, a + 10], u: G, s: `溶解的食鹽有 ${salt} − ${extra} = ${most}（公克），鹽水重 ${water} + ${most} = ${a}（公克）。沒有溶解的 ${extra} 公克不在鹽水裡，不能算進去。` };
};
const howMuch: Make = (r) => {
  const cup = r.n(12, 40) * 5, water = r.n(4, 12) * 50, salt = r.n(12, 60), total = cup + water + salt, thing = r.of(['食鹽', '砂糖']);
  if (salt > water * 0.3) return null;
  return { q: `杯子重 ${cup} 公克，裝了 ${water} 公克的水。加入一些${thing}全部溶解後，連杯子共重 ${total} 公克。加了多少${thing}？`, a: salt, w: [total - cup, total - water, salt + 10, salt - 10, water - salt], u: G, s: `溶解前後的總重量不變，多出來的就是${thing}：${total} − ${cup} − ${water} = ${salt}（公克）。杯子和水的重量都要減掉。` };
};
const dryOut: Make = (r) => {
  const water = r.n(4, 10) * 50, salt = r.n(3, 9) * 5, gone = r.n(1, 5) * 20;
  if (salt > (water - gone) * 0.3) return null;
  const a = water + salt - gone;
  return { q: `${water} 公克的水溶解了 ${salt} 公克的食鹽。晒了幾天，水蒸發掉 ${gone} 公克，沒有鹽跑出來。剩下的鹽水重幾公克？`, a, w: [water - gone, a - salt, a + salt, water + salt, gone + salt], u: G, s: `蒸發掉的只有水，食鹽還留在裡面：${water} + ${salt} − ${gone} = ${a}（公克）。鹽不會跟著水一起蒸發。` };
};
const halfCup: Make = (r) => {
  const parts = r.of([2, 4, 5]), salt = parts * r.n(4, 12), water = parts * r.n(3, 9) * 20;
  if (salt > water * 0.3) return null;
  const a = salt / parts, each = (water + salt) / parts;
  return { q: `${water} 公克的水溶解了 ${salt} 公克的食鹽，攪拌均勻後平均倒成 ${parts} 杯。把其中一杯的水全部晒乾，會剩下幾公克的鹽？`, a, w: [salt, each, water / parts, salt - a, a * 2], u: G, s: `均勻的鹽水每一部分含的鹽一樣多，一杯有 ${salt} ÷ ${parts} = ${a}（公克）。水蒸發以後，鹽會留下來。${each} 公克是一杯鹽水的重量。` };
};

export const GRADE5: readonly Skill[] = [
  { id: 'speed', unitId: 'science-III-force-heat', codes: ['INc-III-6'], name: '比較快慢', make: levels([race], [footprints], [perMinute, journey]) },
  { id: 'control', unitId: 'science-III-force-heat', codes: ['INd-III-2'], name: '控制變因', make: levels([pickPair], [conclude], [baseless, nextTrial]) },
  { id: 'spring', unitId: 'science-III-force-heat', codes: ['INc-III-5'], name: '力與彈簧', make: levels([stretch], [pullOf], [oddRecord, softer]) },
  { id: 'shadow', unitId: 'science-III-sky', codes: ['INc-III-13'], name: '太陽與影子', make: levels([sunFrom(false), lengthTell, lengthTell], [sunFrom(true), lengthOrder, lengthOrder], [seasons, sunDay]) },
  { id: 'star', unitId: 'science-III-sky', codes: ['INc-III-14'], name: '星星的方位與高度', make: levels([readAltitude], [fists, findStar], [night]) },
  { id: 'pitch', unitId: 'science-III-force-heat', codes: ['INe-III-6'], name: '聲音的高低', make: levels([pluck], [jars], [bestString, highLoud]) },
  { id: 'sorting', unitId: 'science-III-life', codes: ['INb-III-8'], name: '生物分類檢索', make: levels([sortOne], [traitsOf], [sameKind]) },
  { id: 'acid', unitId: 'science-III-solution', codes: ['INe-III-5'], name: '酸性與鹼性', make: levels([litmus, cabbage], [nameThem], [twoTests]) },
  { id: 'strata', unitId: 'science-III-ground', codes: ['INd-III-8'], name: '地層的先後', make: levels([oneSite], [middle], [twoSites, fault]) },
  { id: 'mass', unitId: 'science-III-solution', codes: ['INe-III-4', 'INa-III-3'], name: '溶解前後的重量', make: levels([together], [undissolved, howMuch], [dryOut, halfCup]) },
];
