/** 四年級社會的出題句型：作物與環境、長條圖、交通時間、老照片、族譜、地名、無障礙路線、大家都能接受的辦法。地名與資料都是編的 */
import { chart, network, table, timeline } from './gen-figures.ts';
import { family, type Person } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, VILLAGES, type Claim } from './gen-kit.ts';
import { versus, type Make, type Rng, type Skill } from './mathgen-core.ts';

// ── 作物與環境 ────────────────────────────

const CROPS = ['月光米', '霧茶', '銀麥', '星星果', '長藤豆', '紅心薯', '鐘花瓜'];
/** 四種編號的種子，各要多少雨、最冷能到幾度 */
const suits: Make = (r) => {
  const rain = r.n(8, 24) * 100, cold = r.n(4, 16), list = FOUR.map(() => ({ need: r.n(5, 26) * 100, low: r.n(2, 19) })), wet = (x: typeof list[number]) => rain >= x.need, warm = (x: typeof list[number]) => cold >= x.low, at = single(list, (x) => wet(x) && warm(x)), dry = list.findIndex((x) => !wet(x) && warm(x)), frost = list.findIndex((x) => wet(x) && !warm(x)), names = FOUR.map((n) => `${n}種子`);
  if (at === null || dry < 0 || frost < 0) return null;
  return { q: `${r.of(VILLAGES)}一年下雨 ${rain} 毫米，冬天最冷 ${cold} 度。四種種子要的環境如表，不另外引水，哪一種在這裡長得好？`, a: names[at]!, w: others(r, names, names[at]!, [names[dry]!, names[frost]!]), figure: table([['', '一年至少要下雨', '最冷不能低於'], ...list.map((x, i) => [names[i]!, `${x.need} 毫米`, `${x.low} 度`])]), s: `${names[at]}要 ${list[at]!.need} 毫米的雨、最冷不低於 ${list[at]!.low} 度，兩樣都合。${names[dry]}嫌雨太少，${names[frost]}會太冷。雨量和溫度都要看。` };
};
const farms = (r: Rng) => { const names = r.mix(VILLAGES).slice(0, 4), list = names.map(() => ({ rain: r.n(6, 26) * 100, cold: r.n(2, 18), flat: r.n(1, 9) * 10 })); return { names, list, figure: table([['', '一年雨量', '冬天最冷', '平地'], ...list.map((x, i) => [names[i]!, `${x.rain} 毫米`, `${x.cold} 度`, `${x.flat} 公頃`])]) }; };
const where: Make = (r) => {
  const f = farms(r), crop = r.of(CROPS), rain = r.n(8, 18) * 100, cold = r.n(5, 12), flat = r.n(2, 6) * 10, tests = [(x: typeof f.list[number]) => x.rain >= rain, (x: typeof f.list[number]) => x.cold >= cold, (x: typeof f.list[number]) => x.flat >= flat], at = single(f.list, (x) => tests.every((t) => t(x))), near = f.list.findIndex((x, i) => i !== at && tests.filter((t) => t(x)).length === 2);
  if (at === null || near < 0) return null;
  const miss = tests.findIndex((t) => !t(f.list[near]!)), n = f.list[near]!;
  return { q: `有一種作物叫${crop}，一年至少要 ${rain} 毫米的雨，最冷不能低於 ${cold} 度，還要 ${flat} 公頃以上的平地。哪個村子適合種？`, a: f.names[at]!, w: others(r, f.names, f.names[at]!, [f.names[near]!]), figure: f.figure, s: `${f.names[at]}雨量 ${f.list[at]!.rain} 毫米、最冷 ${f.list[at]!.cold} 度、平地 ${f.list[at]!.flat} 公頃，三樣都合。${f.names[near]}${[`雨量只有 ${n.rain} 毫米`, `最冷到 ${n.cold} 度`, `平地只有 ${n.flat} 公頃`][miss]}，少合一樣就不行。` };
};
const canal: Make = (r) => {
  const f = farms(r), rain = r.n(12, 22) * 100, more = r.n(3, 8) * 100, cold = r.n(5, 12), now = f.list.map((x) => x.rain >= rain && x.cold >= cold), later = f.list.map((x) => x.rain + more >= rain && x.cold >= cold), at = single(f.list, (_, i) => !now[i] && later[i]!), old = now.indexOf(true), never = later.indexOf(false);
  if (at === null || old < 0 || never < 0) return null;
  return { q: `有一種作物叫${r.of(CROPS)}，一年要 ${rain} 毫米的水，最冷不能低於 ${cold} 度。四個村子都挖了水圳，每年多出相當於 ${more} 毫米雨量的水。哪個村子本來不能種，現在可以了？`, a: f.names[at]!, w: others(r, f.names, f.names[at]!, [f.names[old]!, f.names[never]!]), figure: f.figure, s: `${f.names[at]}本來只有 ${f.list[at]!.rain} 毫米，加上水圳的 ${more} 是 ${f.list[at]!.rain + more} 毫米，就夠了。${f.names[old]}本來就能種；${f.names[never]}${f.list[never]!.cold < cold ? '太冷，水圳幫不上忙' : '加了水還是不夠'}。` };
};

// ── 長條圖 ───────────────────────────────

const GOODS = [['稻米', '車', 10], ['鮮魚', '簍', 20], ['茶葉', '箱', 5], ['陶壺', '個', 100], ['木材', '根', 50], ['羊毛', '袋', 10]] as const;
/** 五個村子的產量，都落在格線上 */
const bars = (r: Rng) => { const [thing, unit, step] = r.of(GOODS), names = r.mix(VILLAGES).slice(0, 5), v = names.map(() => r.n(1, 8) * step); return { thing, unit, step, names, v, figure: chart('bar', names, v, step, `${thing}（${unit}）`) }; };
const barGap: Make = (r) => {
  const b = bars(r), hi = only(b.v, true), lo = only(b.v, false);
  if (hi === null || lo === null) return null;
  const a = b.v[hi]! - b.v[lo]!;
  return { q: `五個村子一年的${b.thing}產量如圖。最多的村子比最少的村子多幾${b.unit}？`, a, w: [a / b.step, a + b.step, a - b.step, b.v[hi]!, b.v[lo]!], u: b.unit, figure: b.figure, s: `最高的是${b.names[hi]} ${b.v[hi]} ${b.unit}，最矮的是${b.names[lo]} ${b.v[lo]} ${b.unit}，${b.v[hi]} − ${b.v[lo]} = ${a}（${b.unit}）。圖上一格是 ${b.step} ${b.unit}，不是 1 ${b.unit}。` };
};
const barTimes: Make = (r) => {
  const b = bars(r), i = r.n(0, 4), k = r.n(2, 3), hit = b.v.map((x) => x === b.v[i]! * k), at = single(b.v, (_, j) => hit[j]!), off = b.v.findIndex((x, j) => j !== i && x === b.v[i]! + k * b.step);
  if (at === null) return null;
  return { q: `看${b.thing}的產量圖。哪個村子的產量剛好是${b.names[i]}的 ${k} 倍？`, a: b.names[at]!, w: others(r, b.names.filter((_, j) => j !== i), b.names[at]!, off >= 0 && off !== at ? [b.names[off]!] : []), figure: b.figure, s: `${b.names[i]}是 ${b.v[i]} ${b.unit}，${b.v[i]} × ${k} = ${b.v[i]! * k}（${b.unit}），剛好是${b.names[at]}。幾倍要用乘的，不是多幾格。` };
};
const barClaims: Make = (r) => {
  const b = bars(r), hi = only(b.v, true), [i, j, k] = r.mix([0, 1, 2, 3, 4]) as [number, number, number], two = b.v[i]! + b.v[j]!, list: Claim[] = [];
  if (hi === null || two === b.v[k]) return null;
  for (const x of [hi, (hi + 1) % 5]) list.push({ t: `${b.names[x]}的產量最多`, ok: x === hi, why: `最多的是${b.names[hi]}，有 ${b.v[hi]} ${b.unit}` });
  for (const more of [true, false]) list.push({ t: `${b.names[i]}加${b.names[j]}比${b.names[k]}${more ? '多' : '少'}`, ok: two > b.v[k]! === more, why: `${b.names[i]}和${b.names[j]}合起來 ${two} ${b.unit}，${b.names[k]}是 ${b.v[k]} ${b.unit}` });
  for (const n of [b.v[j]!, b.v[j]! + b.step]) list.push({ t: `${b.names[j]}的產量是 ${n} ${b.unit}`, ok: n === b.v[j], why: `${b.names[j]}的長條對到 ${b.v[j]} ${b.unit}` });
  return oneTrue(r, `看五個村子的${b.thing}產量圖，哪一個說法正確？`, list, { figure: b.figure });
};

// ── 交通時間 ──────────────────────────────

const hm = (n: number): string => (n % 60 ? (n < 60 ? `${n} 分鐘` : `${Math.floor(n / 60)} 小時 ${n % 60} 分鐘`) : `${n / 60} 小時`);
const trips = (r: Rng) => { const names = r.mix(VILLAGES).slice(0, 4), list = names.map(() => { const rail = r.n(3, 11) * 5; return { rail, cart: rail * r.n(2, 4) + r.n(0, 5) * 5 }; }); return { names, list, save: list.map((x) => x.cart - x.rail), figure: table([['從王都到', '坐馬車', '坐火車'], ...list.map((x, i) => [names[i]!, hm(x.cart), hm(x.rail)])]) }; };
const saveOne: Make = (r) => {
  const t = trips(r), i = r.n(0, 3), { cart, rail } = t.list[i]!, a = t.save[i]!, round = r.n(0, 1) === 1;
  if (cart < 60 || (round && a % 60 === 0)) return null;
  const k = round ? 2 : 1;
  return { q: `鐵路通車以後，從王都到各村的時間如表。${round ? `去${t.names[i]}再回到王都，來回` : `去${t.names[i]}，單程`}坐火車比坐馬車少花多久？`, a: a * k, w: [round ? a : a * 2, a * k + 10, cart + rail, a * k - 10, a * k + 40], f: hm, figure: t.figure, s: `${hm(cart)}是 ${cart} 分鐘，${cart} − ${rail} = ${a}（分鐘）${round ? `，來回要算兩次，${a} × 2 = ${a * 2}（分鐘）` : ''}，就是${hm(a * k)}。1 小時是 60 分鐘，要先換成分鐘再減。` };
};
const saveMost: Make = (r) => {
  const t = trips(r), at = only(t.save, true), near = only(t.list.map((x) => x.rail), false), far = only(t.list.map((x) => x.cart), true);
  return at === null || near === null || far === null || (at === near && at === far) ? null : { q: '鐵路通車以後，從王都到各村的時間如表。改坐火車，去哪個村子省下的時間最多？', a: t.names[at]!, w: others(r, t.names, t.names[at]!, [t.names[far]!, t.names[near]!]), figure: t.figure, s: `每一村都用馬車的時間減火車的時間，依序省下 ${t.save.join('、')} 分鐘，${t.names[at]}最多。火車最快到的村子，省下的時間不一定最多。` };
};
const clock = (n: number): string => `${Math.floor(n / 60)} 時${n % 60 ? ` ${n % 60} 分` : ''}`;
const doorToDoor: Make = (r) => {
  const go = 7 * 60 + r.n(0, 11) * 5, walk = r.n(2, 6) * 5, first = go + walk + r.n(1, 9) * 5, rail = r.n(4, 11) * 5, cart = r.n(12, 30) * 5, x = first + rail, y = go + cart, v = versus('坐火車', '坐馬車', -x, -y, Math.abs(rail - cart), '先到，早', '分鐘');
  return v && { q: `${r.who()}早上 ${clock(go)}出門。坐火車要先走 ${walk} 分鐘到車站，搭 ${clock(first)}的火車，坐 ${rail} 分鐘；坐馬車從門口出發，要 ${cart} 分鐘。哪一種先到？早幾分鐘？`, a: v.a, w: v.w, s: `坐火車 ${clock(x)}到，坐馬車 ${clock(y)}到，相差 ${v.d} 分鐘。只比車上的時間，會漏掉走路和等車。` };
};

// ── 老照片 ───────────────────────────────

const TECH = [['電燈', '打開電燈寫功課'], ['自來水', '轉開水龍頭洗菜'], ['火車', '坐火車去看姑媽'], ['電話', '打電話給舅舅'], ['收音機', '圍著收音機聽歌'], ['電視', '坐在電視前看戲']] as const;
/** 四樣東西來到村子的年份，前後至少差 6 年；收音機要先有電，電視最晚 */
const arrivals = (r: Rng) => {
  const list = r.mix(TECH).slice(0, 4), at = (n: string) => list.findIndex((x) => x[0] === n), gaps = [0, 1, 2].map(() => r.n(6, 13)), start = at('電視') >= 0 ? r.n(1962, 1972) - gaps.reduce((a, b) => a + b, 0) : r.n(1912, 1930), years = gaps.reduce((v, g) => [...v, v[v.length - 1]! + g], [start]), span = years[3]! - start;
  if ((at('電視') >= 0 && at('電視') < 3) || (at('收音機') >= 0 && (years[at('收音機')]! < 1926 || at('電燈') > at('收音機')))) return null;
  return { list, years, village: r.of(VILLAGES), figure: timeline(list.map(([name], i) => ({ name, year: years[i]!, at: (years[i]! - start) / span }))) };
};
const inside = (r: Rng, years: number[], k: number): number => (k === 0 ? years[0]! - r.n(2, 9) : k === 4 ? years[3]! + r.n(2, 9) : years[k - 1]! + r.n(1, years[k]! - years[k - 1]! - 1));
const photo: Make = (r) => {
  const t = arrivals(r);
  if (!t) return null;
  const k = r.n(1, 3), a = inside(r, t.years, k), w = r.mix([0, 1, 2, 3, 4].filter((x) => x !== k)).slice(0, 3).map((x) => inside(r, t.years, x)), [yes, no] = [t.list[k - 1]![0], t.list[k]![0]];
  return { q: `圖是${t.village}各樣東西出現的年份。有一張老照片，拍得到${yes}，村裡的人卻說那時候還沒有${no}。照片最可能是哪一年拍的？`, a: `${a} 年`, w: w.map((y) => `${y} 年`), figure: t.figure, s: `拍得到${yes}，要在 ${t.years[k - 1]} 年以後；還沒有${no}，要在 ${t.years[k]} 年以前。只有 ${a} 年在這兩年中間。` };
};
const threePhotos: Make = (r) => {
  const t = arrivals(r);
  if (!t) return null;
  const ks = r.mix([1, 2, 3]), say = (k: number, i: number) => `${FOUR[i]}照片有${t.list[k - 1]![0]}，沒有${t.list[k]![0]}`, order = [1, 2, 3].map((k) => FOUR[ks.indexOf(k)]!), alt = [[...order].reverse(), [order[1]!, order[0]!, order[2]!], [order[0]!, order[2]!, order[1]!], [order[2]!, order[0]!, order[1]!]];
  return { q: `圖是${t.village}各樣東西出現的年份。${ks.map(say).join('；')}。三張照片由早到晚，順序是哪一個？`, a: order.join('、'), w: r.mix(alt).map((x) => x.join('、')), figure: t.figure, s: `${ks.map((k, i) => `${FOUR[i]}在 ${t.years[k - 1]} 到 ${t.years[k]} 年之間`).join('，')}，所以由早到晚是${order.join('、')}。先找出每張照片能落在哪一段，再排順序。` };
};
const diaryLine: Make = (r) => {
  const t = arrivals(r);
  if (!t) return null;
  const no = r.n(0, 1) === 1, k = no ? 3 : 1, y = inside(r, t.years, k), at = no ? 3 : 0;
  return { q: `圖是${t.village}各樣東西出現的年份。有一本日記寫於 ${y} 年，都在記村子裡的事。哪一句${no ? '不可能' : '才可能'}出現在這本日記裡？`, a: t.list[at]![1], w: r.mix(t.list.filter((_, i) => i !== at).map((x) => x[1])), figure: t.figure, s: no ? `${y} 年的時候，${t.list.slice(0, 3).map((x) => x[0]).join('、')}都有了，${t.list[3]![0]}要到 ${t.years[3]} 年才有，所以那一句不可能。` : `${y} 年的時候，村裡只有 ${t.years[0]} 年來的${t.list[0]![0]}，其他三樣都還沒有。` };
};

// ── 族譜 ─────────────────────────────────

const HE = ['艾德', '羅蘭', '休伯', '雷蒙', '漢斯', '狄克', '羅賓', '蓋文', '亞倫', '班恩'], SHE = ['貝莎', '黛娜', '珂拉', '伊妲', '瑪歌', '妮娜', '艾瑪', '喬安', '莉絲', '席拉'];
/** 三代：左邊是爸爸家、右邊是媽媽家。由左到右從大到小 */
const kin = (r: Rng) => {
  const him = r.mix(HE), her = r.mix(SHE), man = () => r.n(0, 1) === 1, name = (m: boolean) => (m ? him : her).pop()!, me = man(), sib = man(), meOld = r.n(0, 1) === 1;
  // 爸爸和媽媽相鄰；手足在外側，所以爸爸的手足一定比爸爸大、媽媽的手足一定比媽媽小
  const auMan = man(), buMan = man(), caMan = man(), cbMan = man(), gf = name(true), gm = name(false), hf = name(true), hm2 = name(false), dad = name(true), mom = name(false), au = name(auMan), bu = name(buMan), I = name(me), sb = name(sib), ca = name(caMan), cb = name(cbMan), people: Person[] = [
    { name: gf, man: true, x: 56, row: 0 }, { name: gm, man: false, x: 120, row: 0 }, { name: hf, man: true, x: 220, row: 0 }, { name: hm2, man: false, x: 284, row: 0 },
    { name: au, man: auMan, x: 40, row: 1 }, { name: dad, man: true, x: 136, row: 1 }, { name: mom, man: false, x: 204, row: 1 }, { name: bu, man: buMan, x: 300, row: 1 },
    { name: ca, man: caMan, x: 40, row: 2 }, { name: meOld ? I : sb, man: meOld ? me : sib, x: 138, row: 2 }, { name: meOld ? sb : I, man: meOld ? sib : me, x: 202, row: 2 }, { name: cb, man: cbMan, x: 300, row: 2 }];
  return { gf, gm, hf, hm: hm2, dad, mom, au, bu, I, sb, ca, cb, auMan, buMan, caMan, cbMan, me, sib, meOld, people, figure: family(people, [[gf, gm], [hf, hm2], [dad, mom]], [{ of: [gf, gm], kids: [au, dad] }, { of: [hf, hm2], kids: [mom, bu] }, { of: [dad, mom], kids: [meOld ? I : sb, meOld ? sb : I] }, { of: [au], kids: [ca] }, { of: [bu], kids: [cb] }]) };
};
const KEY = '方框是男生，圓框是女生；兄弟姊妹由左到右，從大到小。';
const whoIs: Make = (r) => {
  const k = kin(r), kids = [[k.I, k.dad, k.mom], [k.ca, null, null], [k.cb, null, null], [k.dad, k.gf, k.gm], [k.mom, k.hf, k.hm], [k.au, k.gf, k.gm], [k.bu, k.hf, k.hm]].filter((x) => x[1]) as [string, string, string][], [kid, pa, ma] = r.of(kids), kind = r.n(0, 2), child = kind === 2 ? r.of([[k.gf, k.au, k.dad], [k.hf, k.mom, k.bu]] as const) : null;
  if (child) { const son = r.n(0, 1) === 1, c = [child[1], child[2]].filter((n) => k.people.find((p) => p.name === n)!.man === son); if (c.length !== 1) return null; return { q: `看族譜。${KEY}${child[0]}的${son ? '兒子' : '女兒'}是誰？`, a: c[0]!, w: r.mix([child[1], child[2], k.I, k.sb, child[0] === k.gf ? k.mom : k.dad].filter((n) => n !== c[0])), figure: k.figure, s: `從${child[0]}夫妻往下的線，連著${child[1]}和${child[2]}，其中${son ? '方框' : '圓框'}的是${c[0]}。再往下一層就是孫子和孫女了。` }; }
  const a = kind ? pa : ma;
  return { q: `看族譜。${KEY}${kid}的${kind ? '爸爸' : '媽媽'}是誰？`, a, w: [kind ? ma : pa, ...r.mix(k.people.map((p) => p.name).filter((n) => n !== a && n !== kid && n !== ma && n !== pa))].slice(0, 3), figure: k.figure, s: `從${kid}往上找，線連到${pa}和${ma}這對夫妻，${kind ? '方框' : '圓框'}的${a}是${kind ? '爸爸' : '媽媽'}。橫線連的是夫妻，往下的線連的是孩子。` };
};
const callHer: Make = (r) => {
  const k = kin(r), dadSide = r.n(0, 1) === 1, who = r.of([k.I, k.sb]), a = dadSide ? (k.auMan ? '伯父' : '姑姑') : k.buMan ? '舅舅' : '阿姨', x = dadSide ? k.au : k.bu, pa = dadSide ? k.dad : k.mom;
  return { q: `看族譜。${KEY}${who}應該叫${x}什麼？`, a, w: others(r, ['伯父', '姑姑', '舅舅', '阿姨'], a), figure: k.figure, s: `${x}和${pa}是${dadSide ? k.gf : k.hf}的孩子，${pa}是${who}的${dadSide ? '爸爸' : '媽媽'}，所以${x}是${dadSide ? '爸爸' : '媽媽'}的${dadSide ? (k.auMan ? '哥哥' : '姊姊') : k.buMan ? '弟弟' : '妹妹'}，要叫${a}。爸爸的手足是伯、叔、姑，媽媽的手足是舅、姨。` };
};
const cousin: Make = (r) => {
  const k = kin(r), dadSide = r.n(0, 1) === 1, x = dadSide ? k.ca : k.cb, man = dadSide ? k.caMan : k.cbMan, pa = dadSide ? k.au : k.bu, line = dadSide && k.auMan ? '堂' : '表', who = r.of([k.I, k.sb]), old = r.n(0, 1) === 1, say = (l: string, m: boolean, o: boolean) => `${l}${m ? (o ? '哥' : '弟') : o ? '姊' : '妹'}`;
  return { q: `看族譜。${KEY}${x}比${who}${old ? '大' : '小'}兩歲，${who}應該叫${x}什麼？`, a: say(line, man, old), w: [say(line === '堂' ? '表' : '堂', man, old), say(line, man, !old), say(line, !man, old)], figure: k.figure, s: `${x}是${pa}的孩子，${pa}是${who}${dadSide ? `爸爸的${k.auMan ? '哥哥' : '姊姊'}` : `媽媽的${k.buMan ? '弟弟' : '妹妹'}`}。爸爸兄弟的孩子叫「堂」，其他都叫「表」；再看男女和大小，就是${say(line, man, old)}。` };
};

// ── 地名 ─────────────────────────────────

const LAND = [['坑', '山谷'], ['墩', '小山丘'], ['埔', '平坦的草地'], ['埤', '蓄水的池塘'], ['圳', '引水的水路'], ['寮', '簡單的小屋'], ['崁', '很陡的坡']] as const;
const HEAD = [['竹', '竹子'], ['柳', '柳樹'], ['楓', '楓樹'], ['石', '石頭'], ['茶', '茶樹'], ['松', '松樹']] as const;
type Pair = readonly [string, string];
const namesKey = (list: readonly Pair[]): string => table([['地名裡的字', '意思'], ...list.map(([c, t]) => [c, t])]);
const meaning: Make = (r) => {
  const [a, b, c] = r.mix(LAND) as [Pair, Pair, Pair], d = r.of(LAND.filter((x) => x !== a && x !== b && x !== c)), [h, g] = r.mix(HEAD) as [Pair, Pair], say = (x: Pair, y: Pair) => `${x[1]}多的${y[1].replace('的', '')}`;
  return { q: `老地名常常記下以前的樣子。照表裡的意思，「${h[0]}${a[0]}」這個地名說的是什麼地方？`, a: say(h, a), w: [say(h, b), say(g, a), say(g, b)], figure: namesKey(r.mix([a, b, c, d])), s: `「${h[0]}」是${h[1]}，「${a[0]}」是${a[1]}，合起來就是${say(h, a)}。兩個字的意思都要對上，只對一個不行。` };
};
const naming: Make = (r) => {
  const [a, b, c, d] = r.mix(LAND) as [Pair, Pair, Pair, Pair], [h, g] = r.mix(HEAD) as [Pair, Pair], up = r.of([['頂', '上面'], ['下', '下面']] as const), other = up[0] === '頂' ? '下' : '頂';
  return { q: `老爺爺說：「以前那裡有${a[1]}，長了很多${h[1]}。村子分成兩半，我家在${up[1]}那一半。」照表裡的意思，他家最可能在哪裡？`.replace('長了很多石頭', '到處是石頭'), a: `${up[0]}${h[0]}${a[0]}`, w: [`${other}${h[0]}${a[0]}`, `${up[0]}${h[0]}${b[0]}`, `${up[0]}${g[0]}${a[0]}`], figure: namesKey([...r.mix([a, b, c, d]), ['頂', '上面的'], ['下', '下面的']]), s: `${a[1]}是「${a[0]}」，${h[1]}是「${h[0]}」，在${up[1]}用「${up[0]}」，合起來是「${up[0]}${h[0]}${a[0]}」。三個線索要一個一個對。` };
};
const route: Make = (r) => {
  const list = r.mix(LAND).slice(0, 4) as Pair[], heads = r.mix(HEAD).slice(0, 4), names = list.map((x, i) => `${heads[i]![0]}${x[0]}`), [i, j, k] = [0, 1, 2], say = (o: readonly number[]) => o.map((n) => names[n]).join('、');
  return { q: `一封舊信寫著：「我先經過${list[i]![1]}，再走過${list[j]![1]}，最後到了${list[k]![1]}。」照地名的意思，他依序經過哪些地方？`, a: say([i, j, k]), w: r.mix([[j, i, k], [i, k, j], [i, j, 3], [3, j, k], [k, j, i]]).map(say), figure: namesKey(r.mix(list)), s: `${[i, j, k].map((n) => `${list[n]![1]}是「${list[n]![0]}」，對到${names[n]}`).join('；')}。照信裡的先後排，就是${say([i, j, k])}。` };
};

// ── 無障礙 ───────────────────────────────

const door: Make = (r) => {
  const wide = r.n(62, 78), list = FOUR.map(() => ({ w: r.n(11, 20) * 5, step: r.n(0, 5), ramp: r.n(0, 1) === 1 })), roomy = (x: typeof list[number]) => x.w >= wide + 5, flat = (x: typeof list[number]) => x.step === 0 || x.ramp, at = single(list, (x) => roomy(x) && flat(x)), stairs = list.findIndex((x) => roomy(x) && !flat(x)), tight = list.findIndex((x) => x.w < wide && flat(x)), names = FOUR.map((n) => `${n}門`);
  if (at === null || stairs < 0 || tight < 0 || list.some((x) => x.w > wide - 3 && x.w < wide + 5)) return null;
  return { q: `${r.who()}坐輪椅，輪椅寬 ${wide} 公分，沒有斜坡就上不了階梯。會館的四個門如表，走哪一個門才進得去？`, a: names[at]!, w: others(r, names, names[at]!, [names[stairs]!, names[tight]!]), figure: table([['', '門寬', '階梯', '斜坡'], ...list.map((x, i) => [names[i]!, `${x.w} 公分`, x.step ? `${x.step} 階` : '沒有', x.ramp ? '有' : '沒有'])]), s: `${names[at]}寬 ${list[at]!.w} 公分，${list[at]!.step ? '雖然有階梯，但有斜坡' : '也沒有階梯'}，所以進得去。${names[stairs]}有 ${list[stairs]!.step} 階又沒有斜坡，${names[tight]}太窄。` };
};
const NODES = { 甲: [34, 93], 乙: [122, 32], 丙: [122, 154], 丁: [220, 93], 戊: [308, 93] } as const;
const PATHS = [['甲', '乙', '丁', '戊'], ['甲', '丙', '丁', '戊'], ['甲', '乙', '戊'], ['甲', '丙', '戊'], ['甲', '乙', '丁', '丙', '戊'], ['甲', '丙', '丁', '乙', '戊']] as const;
const noStairs: Make = (r) => {
  const links = ([['甲', '乙'], ['甲', '丙'], ['乙', '丁'], ['丙', '丁'], ['丁', '戊'], ['乙', '戊'], ['丙', '戊']] as const).map(([a, b]) => ({ a, b, t: r.n(3, 15), step: false })), steps = r.mix(links).slice(0, 2);
  steps.forEach((l) => { l.step = true; });
  const seg = (p: readonly string[]) => p.slice(1).map((b, i) => links.find((l) => (l.a === p[i] && l.b === b) || (l.b === p[i] && l.a === b))!), time = PATHS.map((p) => seg(p).reduce((s, l) => s + l.t, 0)), ok = PATHS.map((p) => seg(p).every((l) => !l.step)), at = only(time.map((t, i) => (ok[i] ? t : 999)), false), fast = only(time, false);
  if (at === null || fast === null || !ok[at] || at === fast || at > 3 || fast > 3) return null; // 繞遠路的兩條不放進選項
  const say = (i: number) => PATHS[i]!.join('→');
  return { q: '圖上的數字是走路的分鐘數，寫著「階」的那一段有階梯。推著娃娃車從甲到戊，不能走階梯，哪一條路最快？', a: say(at), w: others(r, [0, 1, 2, 3].map(say), say(at), [say(fast)]), figure: network(NODES, links.map(({ a, b, t, step }) => ({ a, b, text: step ? `階${t}` : `${t}` }))), s: `${say(fast)}只要 ${time[fast]} 分鐘，可是中間有階梯，娃娃車過不去。沒有階梯的路裡，${say(at)}要 ${time[at]} 分鐘，最快。` };
};
const NEEDS = [['坐輪椅的人要有斜坡', '斜坡'], ['看不見的人要有點字牌', '點字牌'], ['聽不見的人要有手語翻譯', '手語翻譯'], ['帶嬰兒的人要有哺乳室', '哺乳室']] as const;
const oneMore: Make = (r) => {
  const need = r.mix([0, 1, 2, 3]).slice(0, 3), idle = [0, 1, 2, 3].find((n) => !need.includes(n))!, halls = FOUR.map(() => [0, 1, 2, 3].map(() => r.n(0, 1) === 1)), miss = halls.map((h) => need.filter((n) => !h[n]).length), at = single(miss, (m) => m === 1), trap = halls.findIndex((h, i) => i !== at && h[idle]);
  if (at === null || miss.includes(0) || trap < 0) return null;
  const add = need.find((n) => !halls[at]![n])!, names = FOUR.map((n) => `${n}會館`), say = (i: number, n: number) => `${names[i]}，加上${NEEDS[n]![1]}`;
  return { q: `聚會有三種客人：${need.map((n) => NEEDS[n]![0]).join('、')}。只能加一樣設備，選哪個會館、加什麼，大家才都方便？`, a: say(at, add), w: r.mix([say(at, need.find((n) => n !== add)!), say(trap, add), ...need.map((n) => say((at + 1) % 4, n)), say((at + 2) % 4, add)]).filter((x) => x !== say(at, add)), figure: table([['', ...NEEDS.map((n) => n[1])], ...halls.map((h, i) => [names[i]!, ...h.map((x) => (x ? '有' : '沒有'))])]), s: `${names[at]}只少${NEEDS[add]![1]}，補上就三樣都有。其他會館都少兩樣以上，只加一樣還是有人不方便。${NEEDS[idle]![1]}這次用不到，有沒有都不影響。` };
};

// ── 大家都能接受 ──────────────────────────

const DAYS = ['星期一', '星期二', '星期三', '星期四', '星期五'];
/** 四個人的意見表：o 是可以 */
const opinions = (r: Rng, cols: readonly string[], chance: number) => { const who = r.people(4), yes = who.map(() => cols.map(() => r.n(1, 10) <= chance)), count = cols.map((_, c) => yes.filter((row) => row[c]).length); return { who, yes, count, figure: table([['', ...cols], ...yes.map((row, i) => [who[i]!, ...row.map((x) => (x ? '可以' : '不行'))])]) }; };
const commonDay: Make = (r) => {
  const t = opinions(r, DAYS, 7), at = single(t.count, (n) => n === 4), near = t.count.indexOf(3);
  if (at === null || near < 0) return null;
  const no = t.who[t.yes.findIndex((row) => !row[near])]!;
  return { q: '四個人要一起討論事情，每個人有空的日子如表。選哪一天，大家都能來？', a: DAYS[at]!, w: others(r, DAYS, DAYS[at]!, [DAYS[near]!]), figure: t.figure, s: `${DAYS[at]}那一欄四個人都寫「可以」。${DAYS[near]}雖然有三個人可以，但是${no}不行，不能只看人多。` };
};
const PLAY = ['釣魚', '爬山', '唱歌', '下棋', '畫圖', '划船'];
const affordable: Make = (r) => {
  const cols = r.mix(PLAY).slice(0, 4), t = opinions(r, cols, 8), cost = cols.map(() => r.n(2, 12) * 5), money = t.who.map(() => r.n(6, 14) * 5), low = Math.min(...money), at = single(cols, (_, c) => t.count[c] === 4 && cost[c]! <= low), rich = cols.findIndex((_, c) => t.count[c] === 4 && cost[c]! > low), sad = cols.findIndex((_, c) => t.count[c]! < 4 && cost[c]! <= low);
  if (at === null || rich < 0 || sad < 0) return null;
  return { q: '四個人要選一個活動一起去：要每個人都願意，而且每個人帶的錢都夠付自己的費用。哪一個活動合適？', a: cols[at]!, w: others(r, cols, cols[at]!, [cols[rich]!, cols[sad]!]), figure: table([['', ...cols, '帶的錢'], ...t.yes.map((row, i) => [t.who[i]!, ...row.map((x) => (x ? '願意' : '不要')), money[i]!]), ['每人費用', ...cost, '']]), s: `${cols[at]}四個人都願意，費用 ${cost[at]} 元，錢最少的人有 ${low} 元也付得起。${cols[rich]}大家都願意，但要 ${cost[rich]} 元，有人付不起；${cols[sad]}有人不要。` };
};
const askOne: Make = (r) => {
  const t = opinions(r, DAYS, 5), at = single(t.count, (n) => n === 3);
  if (at === null || t.count.includes(4)) return null;
  const no = t.yes.findIndex((row) => !row[at]), say = (i: number, d: number) => `請${t.who[i]}空出${DAYS[d]}`, near = t.count.map((n, d) => (n === 2 ? d : -1)).filter((d) => d >= 0);
  if (!near.length) return null;
  const d2 = r.of(near), out = t.yes.flatMap((row, i) => (row[d2] ? [] : [i]));
  return { q: '四個人要一起討論事情，可是沒有一天大家都有空。只能請一個人改時間，應該怎麼做？', a: say(no, at), w: r.mix([say(out[0]!, d2), say(out[1]!, d2), say((no + 1) % 4, at), say((no + 2) % 4, at)]), figure: t.figure, s: `${DAYS[at]}已經有三個人可以，只有${t.who[no]}不行，請這個人空出來就好。${DAYS[d2]}有兩個人不行，只請一個人改還是湊不齊。` };
};

export const GRADE4: readonly Skill[] = [
  { id: 'harvest', unitId: 'social-II-hometown', codes: ['Ab-II-2'], name: '環境適合種什麼', make: levels([suits], [where], [canal]) },
  { id: 'bars', unitId: 'social-II-hometown', codes: ['Ab-II-2'], name: '家鄉產業長條圖', make: levels([barGap], [barTimes], [barClaims]) },
  { id: 'travel', unitId: 'social-4-life', codes: ['Ae-II-1'], name: '交通省下的時間', make: levels([saveOne], [saveMost], [doorToDoor]) },
  { id: 'dating', unitId: 'social-4-life', codes: ['Ae-II-1'], name: '老照片是哪一年', make: levels([photo], [threePhotos], [diaryLine]) },
  { id: 'kin', unitId: 'social-4-culture', codes: ['Bc-II-1'], name: '讀族譜', make: levels([whoIs], [callHer], [cousin]) },
  { id: 'placename', unitId: 'social-4-culture', codes: ['Cb-II-1'], name: '地名裡的線索', make: levels([meaning], [naming], [route]) },
  { id: 'access', unitId: 'social-4-rights', codes: ['Ac-II-2'], name: '每個人都走得到', make: levels([door], [noStairs], [oneMore]) },
  { id: 'agree', unitId: 'social-4-rights', codes: ['Ba-II-1'], name: '大家都能接受的辦法', make: levels([commonDay], [affordable], [askOne]) },
];
