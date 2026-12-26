/** 六年級社會的出題句型：地下的遺物、誰能投票、兩份說法的矛盾、政府預算、工程紀錄、土地利用、科技規範、國際表決、時差。地名與資料都是編的 */
import { pie, strata, table, type Pattern } from './gen-figures.ts';
import { lands } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, sum, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 地下的遺物 ────────────────────────────

const FINDS = ['貝殼', '陶罐', '石斧', '玉珠', '鐵刀', '魚骨', '銅錢', '炭粒', '石網墜'], FILLS: readonly Pattern[] = ['dots', 'slant', 'brick', 'cross', 'wave', 'plain'];
const STILL = '地層沒有被翻動過';
/** 由上到下的四、五層，每層一樣遺物 */
const whichOld: Make = (r) => {
  const n = r.n(4, 5), finds = r.mix(FINDS).slice(0, n), fills = r.mix(FILLS), [i, j] = r.mix(Array.from({ length: n }, (_, k) => k)) as [number, number], old = r.n(0, 1) === 1, two = [i, j].sort((a, b) => a - b) as [number, number], a = old ? two[1] : two[0];
  if (r.n(0, 1)) { const at = old ? n - 1 : 0; return { q: `考古隊挖開一處遺址，${STILL}，圖上寫的是每一層找到的東西。哪一樣最${old ? '早' : '晚'}埋進土裡？`, a: finds[at]!, w: others(r, finds, finds[at]!, [finds[n - 1 - at]!]), figure: strata([{ name: '挖開的地層', beds: finds.map((f, k) => ({ fill: fills[k]!, tag: f })) }]), s: `土是一層一層往上堆的，越下面的越早。${finds[at]}在最${old ? '下' : '上'}面一層，所以最${old ? '早' : '晚'}。` }; }
  const say = (x: number, y: number) => `${finds[x]}比${finds[y]}早埋進土裡`, rest = Array.from({ length: n }, (_, k) => k).filter((k) => k !== i && k !== j), [p, q] = [Math.min(rest[0]!, a), Math.max(rest[0]!, a)];
  return { q: `考古隊挖開一處遺址，${STILL}，圖上寫的是每一層找到的東西。哪一個說法正確？`, a: say(two[1], two[0]), w: [say(two[0], two[1]), say(p, q), say(Math.min(rest[0]!, rest[1]!), Math.max(rest[0]!, rest[1]!))], figure: strata([{ name: '挖開的地層', beds: finds.map((f, k) => ({ fill: fills[k]!, tag: f })) }]), s: `土是一層一層往上堆的，越下面的越早。${finds[two[1]]}在${finds[two[0]]}的下面，所以比較早。其他三句都把上下弄反了。` };
};
const AGE = [['只有打製的石器', '舊石器時代'], ['有陶器，沒有鐵器', '新石器時代'], ['有陶器，也有鐵器', '金屬器時代']] as const;
const threeAges: Make = (r) => {
  const names = r.mix(['石門', '貝丘', '月灣', '鐘坡', '霧谷', '長灘']).slice(0, 3).map((n) => `${n}遺址`), ks = r.mix([0, 1, 2]), order = [0, 1, 2].map((k) => names[ks.indexOf(k)]!), late = r.n(0, 1) === 1, right = late ? [...order].reverse() : order, say = (o: readonly string[]) => o.map((x) => x.slice(0, 2)).join('、');
  const has = (k: number, what: number) => (what === 0 ? '有' : k >= what ? '有' : '沒有');
  return { q: `人先會打製石器，後來才會做陶器，最後才會煉鐵。三處遺址找到的東西如表，照生活的年代由${late ? '晚到早' : '早到晚'}排，順序是哪一個？`, a: say(right), w: [[...right].reverse(), [right[1]!, right[0]!, right[2]!], [right[0]!, right[2]!, right[1]!]].map(say), figure: table([['', '石器', '陶器', '鐵器'], ...names.map((n, i) => [n, has(ks[i]!, 0), has(ks[i]!, 1), has(ks[i]!, 2)])]), s: `${ks.map((k, i) => `${names[i]!.slice(0, 2)}${AGE[k]![0]}，屬於${AGE[k]![1]}`).join('；')}。舊石器時代最早，金屬器時代最晚。每處都有石器，光看石器分不出早晚。` };
};
const wrongLayer: Make = (r) => {
  const finds = r.mix(FINDS).slice(0, 5), gaps = [0, 1, 2, 3].map(() => r.n(3, 9) * 100), v = gaps.reduce((l, g) => [...l, l[l.length - 1]! + g], [r.n(3, 8) * 100]), i = r.n(1, 3), bad = [...v], up = r.n(0, 1) === 1;
  bad[i] = up ? v[4]! + r.n(1, 5) * 100 : Math.max(100, v[0]! - r.n(1, 5) * 100);
  if (bad.some((x, k) => bad.indexOf(x) !== k)) return null;
  const ok = finds.map((_, k) => bad.filter((_x, m) => m !== k).every((x, m, l) => m === 0 || x > l[m - 1]!)), at = single(ok, (x) => x);
  if (at !== i) return null;
  return { q: `${STILL}，每層的遺物都送去測年代，由上到下記在表裡。其中有一筆數字抄錯了，最可能是哪一筆？`, a: finds[i]!, w: others(r, finds, finds[i]!, [finds[i + 1]!, finds[i - 1]!]), figure: table([['由上到下', '距今幾年'], ...finds.map((f, k) => [f, `${bad[k]} 年`])]), s: `越下面的越早，距今的年數應該一層比一層大。只有${finds[i]}的 ${bad[i]} 年${up ? '比下面幾層還大' : '比上面幾層還小'}；拿掉它，其他四筆就由小到大排好了。` };
};

// ── 誰能投票 ──────────────────────────────

const HE = ['艾德', '羅蘭', '休伯', '雷蒙', '漢斯', '狄克', '羅賓', '蓋文', '亞倫', '班恩'], SHE = ['貝莎', '黛娜', '珂拉', '伊妲', '瑪歌', '妮娜', '艾瑪', '喬安', '莉絲', '席拉'];
interface Voter { name: string; man: boolean; age: number; tax: boolean }
/** 三次修法，資格一次比一次寬 */
const laws = (r: Rng) => {
  const y = [r.n(1880, 1900), r.n(1908, 1925), r.n(1932, 1950)], age = [r.of([25, 30]), r.of([21, 25]), 20], ladies = r.n(0, 1) === 1, rules = [{ man: true, tax: true }, ladies ? { man: false, tax: true } : { man: true, tax: false }, { man: false, tax: false }];
  const can = (k: number, v: Voter) => v.age >= age[k]! && (!rules[k]!.man || v.man) && (!rules[k]!.tax || v.tax);
  return { y, age, rules, can, figure: table([['從哪一年起', '性別', '年齡', '繳稅'], ...y.map((n, k) => [`${n} 年`, rules[k]!.man ? '只有男性' : '男女都可以', `滿 ${age[k]} 歲`, rules[k]!.tax ? '要繳稅' : '不限'])], '王國的投票資格') };
};
const voters = (r: Rng): Voter[] => { const him = r.mix(HE), her = r.mix(SHE); return [0, 1, 2, 3].map(() => { const man = r.n(0, 1) === 1; return { name: (man ? him : her).pop()!, man, age: r.n(18, 45), tax: r.n(0, 1) === 1 }; }); };
const about = (v: Voter): string => `${v.age} 歲的${v.man ? '男性' : '女性'}，${v.tax ? '有繳稅' : '沒有繳稅'}`;
const missing = (l: ReturnType<typeof laws>, k: number, v: Voter): string => (l.rules[k]!.man && !v.man ? '女性還不能投票' : l.rules[k]!.tax && !v.tax ? '沒有繳稅' : `還沒滿 ${l.age[k]} 歲`);
const whoVotes: Make = (r) => {
  const l = laws(r), k = r.n(0, 2), list = voters(r), year = k === 2 ? l.y[2]! + r.n(1, 12) : r.n(l.y[k]! + 1, l.y[k + 1]! - 1), can = r.n(0, 1) === 1, at = single(list, (v) => l.can(k, v) === can), say = list.map(about);
  if (at === null || new Set(say).size < 4) return null;
  const no = list[can ? list.findIndex((_, i) => i !== at) : at]!;
  return { q: `王國改過三次投票資格，如表。${year} 年投票的時候，哪一個人${can ? '可以' : '不可以'}投票？`, a: say[at]!, w: others(r, say, say[at]!), figure: l.figure, s: `${year} 年要照 ${l.y[k]} 年起的規定：${l.rules[k]!.man ? '只有男性' : '男女都可以'}，滿 ${l.age[k]} 歲${l.rules[k]!.tax ? '，還要繳稅' : ''}。例如 ${no.age} 歲、${no.tax ? '有' : '沒有'}繳稅的${no.man ? '男性' : '女性'}，${missing(l, k, no)}，所以不能投票。` };
};
const firstVote: Make = (r) => {
  const l = laws(r), v = voters(r)[0]!, born = r.n(l.y[0]! - 30, l.y[2]! - 18), year = Array.from({ length: 120 }, (_, i) => born + 18 + i).find((y) => { const k = l.y.filter((x) => y >= x).length - 1; return k >= 0 && l.can(k, { ...v, age: y - born }); }), k = year === undefined ? -1 : l.y.filter((x) => year >= x).length - 1;
  if (year === undefined || year - born > 70) return null;
  const w = [...l.y, ...l.age.map((a) => born + a), year + 1, year - 1].filter((y, i, a) => y !== year && y > born + 15 && a.indexOf(y) === i);
  return { q: `王國改過三次投票資格，如表。${v.name}是${v.man ? '男性' : '女性'}，${born} 年出生，長大以後一直${v.tax ? '有' : '沒有'}繳稅。從哪一年起，${v.name}才能投票（年齡用年份相減）？`, a: `${year} 年`, w: r.mix(w).map((y) => `${y} 年`), figure: l.figure, s: `性別、年齡、繳稅三樣都要合。${year} 年照的是 ${l.y[k]} 年起的規定，那年${v.name}${year - born} 歲，第一次三樣都合。${k > 0 && year === l.y[k] ? `前一年還不行，因為${missing(l, k - 1, { ...v, age: year - 1 - born })}。` : '早一年還沒滿規定的年齡。'}` };
};
const thanksTo: Make = (r) => {
  const l = laws(r), list = voters(r), k = r.n(1, 2), got = list.map((v) => !l.can(k - 1, v) && l.can(k, v)), at = single(got, (x) => x), had = list.findIndex((v) => l.can(k - 1, v)), never = list.findIndex((v) => !l.can(k, v)), say = list.map(about);
  if (at === null || had < 0 && never < 0 || new Set(say).size < 4) return null;
  return { q: `王國改過三次投票資格，如表。誰本來不能投票，因為 ${l.y[k]} 年修改規定，馬上就可以投票了（以那一年的年齡來看）？`, a: say[at]!, w: others(r, say, say[at]!), figure: l.figure, s: `${about(list[at]!)}：照 ${l.y[k - 1]} 年的規定，${missing(l, k - 1, list[at]!)}；照 ${l.y[k]} 年的規定就可以了。${had >= 0 ? `${about(list[had]!)}的人本來就能投票。` : `${about(list[never]!)}的人改了以後還是不能投票。`}` };
};

// ── 兩份說法的矛盾 ─────────────────────────

/** 每一項有兩組說法：同一組說的是同一件事，不同組互相矛盾 */
const FACTS = [['時間', [['天剛亮', '清晨時分'], ['太陽下山後', '夜裡點著燈']]], ['天氣', [['下著大雨', '大家都淋溼了'], ['一滴雨也沒下', '天上沒有雲']]], ['人數', [['三十五人', '三十多人'], ['不到十人', '只有八個人']]], ['地點', [['石橋旁', '河邊的橋頭'], ['山頂上', '最高的山頭']]], ['結果', [['順利談成', '雙方握手同意'], ['不歡而散', '吵完就走了']]]] as const;
const WIT = ['船夫', '商人', '牧羊人', '書記'];
const clash: Make = (r) => {
  const items = r.mix(FACTS).slice(0, 4), at = r.n(0, 3), [a, b] = r.mix(WIT) as [string, string], rows = items.map(([, sides], i) => { const s = r.n(0, 1), [x, y] = r.mix([0, 1]) as [0 | 1, 0 | 1]; return [sides[s]![x], sides[i === at ? 1 - s : s]![y]] as const; }), other = (at + 1) % 4;
  return { q: `兩個人都說自己看到了同一場談判，各說各的，記在表裡。他們的說法在哪一項互相矛盾？`, a: items[at]![0], w: others(r, items.map((x) => x[0]), items[at]![0]), figure: table([['', a, b], ...items.map((x, i) => [x[0], ...rows[i]!])]), s: `「${rows[at]![0]}」和「${rows[at]![1]}」不可能同時是真的，所以${items[at]![0]}互相矛盾。「${rows[other]![0]}」和「${rows[other]![1]}」用的字不同，說的卻是同一件事。` };
};
const oddWitness: Make = (r) => {
  const items = r.mix(FACTS).slice(0, 3), truth = items.map(() => r.n(0, 1)), who = r.mix(WIT), odd = r.n(0, 3), k = r.n(0, 2), text = who.map((_, i) => items.map(([, sides], j) => sides[i === odd && j === k ? 1 - truth[j]! : truth[j]!]![r.n(0, 1)]!));
  return { q: '四個人回想同一場談判，說法如表。用字不同，不一定是矛盾。誰的說法和另外三個人合不起來？', a: who[odd]!, w: others(r, who, who[odd]!), figure: table([['', ...items.map((x) => x[0])], ...who.map((w, i) => [w, ...text[i]!])]), s: `看「${items[k]![0]}」這一欄：${who[odd]}說「${text[odd]![k]}」，和其他三個人說的不能同時成立。其他兩欄只是換了說法，意思相同。` };
};
const settleIt: Make = (r) => {
  const items = r.mix(FACTS).slice(0, 3), truth = items.map(() => r.n(0, 1)), who = r.mix(WIT), good = r.n(0, 3), miss = r.mix([[0], [1], [2], [0, 1], [1, 2], [0, 2]]), proof = [['時間', ['日出時的鐘聲記在帳上', '帳上記著點燈用的油錢']], ['天氣', ['書記的紙被雨水打溼', '日記說那天沒有一片雲']], ['人數', ['簽名簿上有三十五個名字', '簽名簿上只有八個名字']], ['地點', ['會後修了河邊的橋頭', '會後到山頂收椅子']], ['結果', ['約定上有雙方的印章', '約定上沒有人蓋章']]] as const;
  const text = who.map((_, i) => items.map(([, sides], j) => sides[i !== good && miss[(i + 4 - good) % 4]!.includes(j) ? 1 - truth[j]! : truth[j]!]![r.n(0, 1)]!)), say = items.map(([n], j) => proof.find((p) => p[0] === n)![1][truth[j]!]), bad = (good + 1) % 4, off = miss[1]![0]!;
  return { q: `四個人對一場談判的說法如表。後來找到三樣證據：${say.join('；')}。誰的說法和三樣證據都相符？`, a: who[good]!, w: others(r, who, who[good]!), figure: table([['', ...items.map((x) => x[0])], ...who.map((w, i) => [w, ...text[i]!])]), s: `用證據一項一項核對，只有${who[good]}三項都相符。${who[bad]}說「${text[bad]![off]}」，和「${say[off]}」不合。說得比較詳細，不代表比較正確。` };
};

// ── 政府預算 ──────────────────────────────

const SPEND = ['教育', '道路', '醫療', '治安', '水利', '救助'];
const budget = (r: Rng) => { const n = r.of([4, 5]), names = r.mix(SPEND).slice(0, n), cut = r.mix([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n), all = sum(cut); return all !== 20 ? null : { names, pct: cut.map((x) => x * 5), total: r.n(2, 12) * 100, figure: pie(names.map((name, i) => ({ name, pct: cut[i]! * 5 }))) }; };
const slice: Make = (r) => {
  const b = budget(r);
  if (!b) return null;
  const [i, j] = r.mix(b.names.map((_, k) => k)) as [number, number], a = (b.total * b.pct[i]!) / 100, two = r.n(0, 1) === 1, sumUp = (b.total * (b.pct[i]! + b.pct[j]!)) / 100;
  return { q: `王國今年的預算是 ${b.total} 萬元，圓形圖是各項占的比率。${two ? `${b.names[i]}和${b.names[j]}一共` : b.names[i]}花多少萬元？`, a: two ? sumUp : a, w: [two ? a : b.pct[i]!, two ? b.pct[i]! + b.pct[j]! : (b.total * b.pct[j]!) / 100, b.total - (two ? sumUp : a), (two ? sumUp : a) + b.total / 20, (two ? sumUp : a) - b.total / 20], u: '萬元', figure: b.figure, s: two ? `兩項合起來占 ${b.pct[i]! + b.pct[j]!}%，${b.total} × ${(b.pct[i]! + b.pct[j]!) / 100} = ${sumUp}（萬元）。圖上寫的是比率，不是錢數。` : `${b.names[i]}占 ${b.pct[i]}%，${b.total} × ${b.pct[i]! / 100} = ${a}（萬元）。圖上寫的是比率，不是錢數。` };
};
const TWO_YEARS = ['去年', '今年'];
/** 總數變了，比率和錢數不一定一起變 */
const shares = (r: Rng) => { const names = r.mix(SPEND).slice(0, 4), cut = () => { const c = r.mix([2, 3, 4, 5, 6, 7, 8]).slice(0, 4); return sum(c) === 20 ? c : null; }, [p, q] = [cut(), cut()]; if (!p || !q) return null; const total = [r.n(3, 6) * 100, r.n(7, 12) * 100], money = [p, q].map((c, y) => c.map((x) => (x * 5 * total[y]!) / 100)); return { names, pct: [p, q].map((c) => c.map((x) => x * 5)), total, money, figure: table([['', ...names, '總數'], ...TWO_YEARS.map((y, k) => [y, ...[p, q][k]!.map((x) => `${x * 5}%`), `${total[k]} 萬元`])], '各項占預算的比率') }; };
const grewMost: Make = (r) => {
  const s = shares(r);
  if (!s) return null;
  const more = s.names.map((_, i) => s.money[1]![i]! - s.money[0]![i]!), at = only(more, true), rate = only(s.names.map((_, i) => s.pct[1]![i]! - s.pct[0]![i]!), true), big = only(s.pct[1]!, true);
  if (at === null || rate === null || big === null || (at === rate && at === big)) return null;
  return { q: '表是王國兩年的預算比率和總數。哪一項的「錢數」增加最多？', a: s.names[at]!, w: others(r, s.names, s.names[at]!, [s.names[rate]!, s.names[big]!]), figure: s.figure, s: `要用總數乘以比率，換成錢再相減。${s.names[at]}從 ${s.money[0]![at]} 萬元變成 ${s.money[1]![at]} 萬元，多了 ${more[at]} 萬元，增加最多。比率增加最多或占最多的，錢數不一定增加最多。` };
};
const shareClaims: Make = (r) => {
  const s = shares(r);
  if (!s) return null;
  const [i, j] = r.mix([0, 1, 2, 3]) as [number, number], dp = s.pct[1]![i]! - s.pct[0]![i]!, dm = s.money[1]![i]! - s.money[0]![i]!, em = s.money[1]![j]! - s.money[0]![j]!, list: Claim[] = [], word = (n: number) => (n > 0 ? '增加' : '減少');
  if (!(dp < 0 && dm > 0) || em === 0) return null;
  for (const [a, b] of [[dp, dm], [dp, -dm], [-dp, dm], [-dp, -dm]] as const) list.push({ t: `${s.names[i]}的比率${word(a)}，錢數${word(b)}`, ok: a === dp && b === dm, why: `${s.names[i]}從 ${s.pct[0]![i]}% 變 ${s.pct[1]![i]}%，錢從 ${s.money[0]![i]} 萬元變 ${s.money[1]![i]} 萬元` });
  for (const n of [em, -em]) list.push({ t: `${s.names[j]}的錢數${word(n)}了 ${Math.abs(n)} 萬元`, ok: n === em, why: `${s.names[j]}從 ${s.money[0]![j]} 萬元變成 ${s.money[1]![j]} 萬元` });
  return oneTrue(r, '表是王國兩年的預算比率和總數。哪一個說法正確？', list, { figure: s.figure });
};

// ── 工程紀錄 ──────────────────────────────

const WORKS = ['修橋', '挖井', '蓋學舍', '鋪路', '建渡口', '修鐘樓'];
interface Work { ask: number; pass: number; start: number; plan: number; spent: number }
const day = (n: number): string => `${Math.floor(n / 30) + 1} 月 ${(n % 30) + 1} 日`;
const works = (r: Rng, kinds: readonly number[]) => { const names = r.mix(WORKS).slice(0, 4), list: Work[] = kinds.map((k) => { const pass = r.n(60, 200), plan = r.n(5, 40) * 10; return { ask: pass - r.n(10, 40), pass, start: k & 1 ? pass - r.n(5, 9) : pass + r.n(3, 40), plan, spent: k & 2 ? plan + r.n(1, 6) * 10 : plan - r.n(0, 4) * 10 }; }); return { names, list, figure: table([['', '議會通過', '開工', '通過金額', '花掉'], ...list.map((x, i) => [names[i]!, day(x.pass), day(x.start), `${x.plan} 萬`, `${x.spent} 萬`])]) }; };
const LAW = '工程要等議會通過才能開工，花的錢也不能超過議會通過的金額';
const early: Make = (r) => {
  const over = r.n(0, 1) === 1, w = works(r, r.mix([over ? 2 : 1, 0, 0, 0])), at = single(w.list, (x) => (over ? x.spent > x.plan : x.start < x.pass))!;
  const x = w.list[at]!;
  return { q: `規定說：${LAW}。監察人查四項工程的紀錄，哪一項不合規定？`, a: w.names[at]!, w: others(r, w.names, w.names[at]!), figure: w.figure, s: over ? `${w.names[at]}通過 ${x.plan} 萬，卻花了 ${x.spent} 萬，超過了。其他三項都是通過以後才開工，錢也沒有花超過。` : `${w.names[at]}在 ${day(x.start)}就開工，議會 ${day(x.pass)}才通過，太早動工了。其他三項的日期和金額都合規定。` };
};
const BREAK = ['都合規定', '只有開工的日期不合', '只有花的錢不合', '日期和錢都不合'];
const which4: Make = (r) => {
  const w = works(r, r.mix([0, 1, 2, 3])), i = r.n(0, 3), x = w.list[i]!, k = (x.start < x.pass ? 1 : 0) + (x.spent > x.plan ? 2 : 0);
  return { q: `規定說：${LAW}。查一查「${w.names[i]}」這項工程，結果是哪一個？`, a: BREAK[k]!, w: others(r, BREAK, BREAK[k]!), figure: w.figure, s: `${w.names[i]}在 ${day(x.pass)}通過、${day(x.start)}開工，${k & 1 ? '太早開工' : '日期沒問題'}；通過 ${x.plan} 萬、花掉 ${x.spent} 萬，${k & 2 ? '超過了' : '沒有超過'}。所以${BREAK[k]}。兩樣都要查，才不會漏掉。` };
};
const auditClaims: Make = (r) => {
  const w = works(r, r.mix([0, 1, 2, 3, 0, 1, 2]).slice(0, 4)), soon = w.list.filter((x) => x.start < x.pass).length, over = w.list.filter((x) => x.spent > x.plan).length, fine = w.list.filter((x) => x.start >= x.pass && x.spent <= x.plan).length, list: Claim[] = [];
  const say = (n: number, real: number, text: string, why: string) => { if (n > 0 && n <= 4) list.push({ t: `有 ${n} 項工程${text}`, ok: n === real, why: why.replace('有 0 項', '一項也沒有') }); };
  const many = (real: number, text: string, why: string) => { say(real, real, text, why); say(real + 1, real, text, why); };
  many(soon, '太早開工', `開工比議會通過還早的有 ${soon} 項`); many(over, '花的錢超過', `花掉的比通過的多，這樣的有 ${over} 項`); many(fine, '完全合規定', `日期和金額都合規定的有 ${fine} 項`);
  return oneTrue(r, `規定說：${LAW}。看四項工程的紀錄，哪一個說法正確？`, list, { figure: w.figure });
};

// ── 土地利用 ──────────────────────────────

const USE = ['田', '林', '屋', '廠', '塘'], CALL: Record<string, string> = { 田: '農田', 林: '樹林', 屋: '房屋', 廠: '工廠', 塘: '池塘' };
/** 兩張一樣大的地圖，一格是固定的面積 */
const plot = (r: Rng) => { const next = r.of([['屋', '屋', '廠', '廠'], ['屋', '屋', '屋', '廠', '塘'], ['廠', '廠', '廠', '屋', '塘'], ['塘', '塘', '塘', '屋', '廠']]), old = Array.from({ length: 20 }, () => r.of(['田', '田', '田', '林', '林', '塘', '屋'])), now = old.map((c) => (c === '屋' ? c : r.n(1, 5) <= 3 ? r.of([...next, c]) : c)), n = (m: string[], u: string) => m.filter((c) => c === u).length, y = r.n(1950, 1975), later = y + r.n(25, 45); return { old, now, n, y, later, figure: lands([{ name: `${y} 年`, cells: old }, { name: `${later} 年`, cells: now }]) }; };
const landGap: Make = (r) => {
  const p = plot(r), k = r.of([1, 2, 5, 10]), u = r.of(USE), [x, y] = [p.n(p.old, u), p.n(p.now, u)], d = Math.abs(x - y);
  if (d < 2 || !x && u !== '廠') return null;
  return { q: `兩張圖是同一個地方，每一格是 ${k} 公頃。從 ${p.y} 年到 ${p.later} 年，${CALL[u]}${y > x ? '增加' : '減少'}了幾公頃？`, a: d * k, w: [d, y * k, x * k, (d + 1) * k, (d - 1) * k].filter((v) => v > 0), u: '公頃', figure: p.figure, s: `「${u}」從 ${x} 格變成 ${y} 格，差 ${d} 格，${k} × ${d} = ${d * k}（公頃）。數出來的是格數，還要換成公頃。` };
};
const becameWhat: Make = (r) => {
  const p = plot(r), from = r.of(['田', '林']), to = USE.filter((u) => u !== from).map((u) => p.old.filter((c, i) => c === from && p.now[i] === u).length), names = USE.filter((u) => u !== from), at = only(to, true), most = only(names.map((u) => p.n(p.now, u)), true);
  if (at === null || most === null || to[at]! < 2) return null;
  return { q: `兩張圖是同一個地方，每一格的位置都沒有變。${p.y} 年的${CALL[from]}，到了 ${p.later} 年，改變用途的部分最多變成什麼？`, a: CALL[names[at]!]!, w: others(r, names, names[at]!, [names[most]!]).map((u) => CALL[u]!), figure: p.figure, s: `把左圖寫「${from}」的格子一格一格對到右圖同樣的位置：${names.map((u, i) => `變成${CALL[u]} ${to[i]} 格`).join('、')}，所以最多的是${CALL[names[at]!]}。不能只數右圖哪一種最多。` };
};
const landClaims: Make = (r) => {
  const p = plot(r), list: Claim[] = [], changed = p.old.filter((c, i) => c !== p.now[i]).length, [u, v] = r.mix(['田', '林', '屋', '廠']) as [string, string], d = p.n(p.now, u) - p.n(p.old, u), top = only(USE.map((x) => p.n(p.now, x)), true);
  if (!d || top === null || changed === 10) return null;
  for (const up of [true, false]) list.push({ t: `${CALL[u]}的面積${up ? '增加' : '減少'}了`, ok: d > 0 === up, why: `「${u}」從 ${p.n(p.old, u)} 格變成 ${p.n(p.now, u)} 格` });
  for (const x of [USE[top]!, v]) if (list.every((c) => c.t !== `${p.later} 年面積最大的是${CALL[x]}`)) list.push({ t: `${p.later} 年面積最大的是${CALL[x]}`, ok: x === USE[top], why: `右圖最多的是「${USE[top]}」，有 ${p.n(p.now, USE[top]!)} 格` });
  for (const more of [true, false]) list.push({ t: `${more ? '超過' : '不到'}一半的土地改了用途`, ok: changed > 10 === more, why: `20 格裡有 ${changed} 格改了用途` });
  return oneTrue(r, `兩張圖是同一個地方，每一格一樣大。比較 ${p.y} 年和 ${p.later} 年，哪一個說法正確？`, list, { figure: p.figure });
};

// ── 科技規範 ──────────────────────────────

interface Flight { high: number; far: number; hour: number }
/** 飛行機器的規定：高度、離學舍的距離、時刻 */
const sky = (r: Rng) => { const high = r.n(5, 12) * 10, far = r.n(5, 20) * 10, end = r.n(17, 20), ok = [(f: Flight) => f.high <= high, (f: Flight) => f.far >= far, (f: Flight) => f.hour < end]; return { high, far, end, ok, rule: `飛行機器不能高過 ${high} 公尺，要離學舍 ${far} 公尺以上，${end} 時以後不准飛` }; };
const flight = (r: Rng): Flight => ({ high: r.n(3, 15) * 10, far: r.n(3, 26) * 10, hour: r.n(8, 21) });
const say = (f: Flight): string[] => [`${f.high} 公尺`, `${f.far} 公尺`, `${f.hour} 時`];
const flights = (list: readonly Flight[]): string => table([['', '飛多高', '離學舍', '什麼時候'], ...list.map((f, i) => [`${FOUR[i]}案`, ...say(f)])]), CASES = FOUR.map((n) => `${n}案`), PART = ['飛得太高', '離學舍太近', '飛得太晚'];
const allowed: Make = (r) => {
  const s = sky(r), list = [flight(r), flight(r), flight(r), flight(r)], hits = list.map((f) => s.ok.filter((t) => t(f)).length), at = single(hits, (n) => n === 3), near = hits.indexOf(2);
  if (at === null || near < 0 || list.some((f) => f.hour === s.end)) return null;
  return { q: `村裡規定：${s.rule}。四個人提出飛行的申請，如表。哪一案可以通過？`, a: CASES[at]!, w: others(r, CASES, CASES[at]!, [CASES[near]!]), figure: flights(list), s: `${CASES[at]}的高度、距離、時刻都合規定。${CASES[near]}${PART[s.ok.findIndex((t) => !t(list[near]!))]}，只要有一項不合就不能通過。` };
};
const whyNot: Make = (r) => {
  const s = sky(r), f = flight(r), bad = [0, 1, 2].filter((k) => !s.ok[k]!(f)), all = [...PART, `${PART[0]}，也${PART[1]}`, `${PART[1]}，也${PART[2]}`, `${PART[0]}，也${PART[2]}`];
  if (!bad.length || bad.length > 2 || f.hour === s.end) return null;
  const a = bad.map((k) => PART[k]).join('，也');
  return { q: `村裡規定：${s.rule}。${r.who()}想在 ${f.hour} 時飛到 ${f.high} 公尺高，離學舍 ${f.far} 公尺，申請沒有通過。原因是什麼？`, a, w: others(r, all, a, bad.length === 2 ? bad.map((k) => PART[k]!) : [all[3 + bad[0]!]!]), s: `一項一項對：${f.high} 公尺${bad.includes(0) ? '高過' : '沒有高過'} ${s.high} 公尺；離學舍 ${f.far} 公尺${bad.includes(1) ? '，不到' : '，已經有'} ${s.far} 公尺；${f.hour} 時${bad.includes(2) ? '已經過了' : '還沒到'} ${s.end} 時。所以是${a}。` };
};
const newRule: Make = (r) => {
  const s = sky(r), k = r.n(0, 1), t = k ? { ...s, far: s.far + r.n(2, 6) * 10 } : { ...s, high: s.high - r.n(1, 4) * 10 }, list = [flight(r), flight(r), flight(r), flight(r)], old = list.map((f) => s.ok.every((x) => x(f))), now = list.map((f, i) => old[i]! && f.high <= t.high && f.far >= t.far), at = single(old, (x, i) => x && !now[i]), safe = now.indexOf(true), never = old.indexOf(false);
  if (at === null || safe < 0 || never < 0 || list.some((f) => f.hour === s.end)) return null;
  return { q: `村裡規定：${s.rule}。後來居民開會，把${k ? `距離改成 ${t.far} 公尺以上` : `高度改成不能高過 ${t.high} 公尺`}。哪一案本來可以飛，改了以後不行？`, a: CASES[at]!, w: others(r, CASES, CASES[at]!, [CASES[never]!, CASES[safe]!]), figure: flights(list), s: `${CASES[at]}${k ? `離學舍 ${list[at]!.far} 公尺，合舊規定，卻不到新的 ${t.far} 公尺` : `飛 ${list[at]!.high} 公尺高，合舊規定，卻高過新的 ${t.high} 公尺`}。${CASES[never]}本來就不行，${CASES[safe]}改了以後還是可以。` };
};

export const GRADE6A: readonly Skill[] = [
  { id: 'dig', unitId: 'social-III-history', codes: ['Cb-III-2'], name: '地下的遺物', make: levels([whichOld], [threeAges], [wrongLayer]) },
  { id: 'suffrage', unitId: 'social-III-history', codes: ['Cd-III-1', 'Cd-III-2'], name: '誰能投票', make: levels([whoVotes], [thanksTo], [firstVote]) },
  { id: 'witness', unitId: 'social-III-history', codes: ['Cb-III-2'], name: '說法合不合', make: levels([clash], [oddWitness], [settleIt]) },
  { id: 'spending', unitId: 'social-III-civic', codes: ['Ac-III-3'], name: '政府的預算', make: levels([slice], [grewMost], [shareClaims]) },
  { id: 'audit', unitId: 'social-III-civic', codes: ['Ac-III-4'], name: '監督公共工程', make: levels([early], [which4], [auditClaims]) },
  { id: 'landuse', unitId: 'social-6-society', codes: ['Ca-III-2'], name: '土地利用的變化', make: levels([landGap], [becameWhat], [landClaims]) },
  { id: 'permit', unitId: 'social-6-society', codes: ['Ae-III-3'], name: '科技要守的規定', make: levels([allowed], [whyNot], [newRule]) },
];
