/** 六年級自然的出題句型（二）：能量轉換、等壓線、多次測量、食物網、共生與寄生 */
import { chart, table } from './gen-figures.ts';
import { amid, nested, onRing, rings, uneven, web } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, sum, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 能量轉換 ──────────────────────────────

const LAMPS = FOUR.map((n) => `${n}燈`);
const ASIDE = '能量不會憑空消失，只是換成別的樣子';
const lost: Make = (r) => {
  const [name, use, rest] = r.of([['一顆燈泡', '光', '熱'], ['一臺電風扇', '轉動的動能', '熱和聲音'], ['一列火車', '前進的動能', '熱和聲音'], ['一座水車', '轉動的動能', '熱和聲音'], ['一個電鍋', '煮飯用的熱', '散到空氣裡的熱']] as const), all = r.n(4, 20) * 10, good = r.n(1, 9) * all / 10, a = all - good, ask = r.n(0, 1) === 1;
  if (good === a) return null;
  return ask ? { q: `${name}用掉 ${all} 份能量，其中 ${good} 份變成${use}，其他都變成${rest}。變成${rest}的有幾份？`, a, w: [good, all + good, all, a + 10, a - 10], u: '份', s: `${ASIDE}，變出來的合起來還是 ${all} 份：${all} − ${good} = ${a}（份）。沒有變成${use}的部分並沒有不見。` }
    : { q: `${name}有 ${good} 份能量變成${use}，${a} 份變成${rest}，沒有變成別的。它一共用掉幾份能量？`, a: all, w: [Math.abs(good - a), good, a, all + 10, all - 10], u: '份', s: `${ASIDE}，用掉的就是變出來的合起來：${good} + ${a} = ${all}（份）。變成${rest}的也要算進去。` };
};
const lamps = (r: Rng) => { const use = FOUR.map(() => r.n(2, 12) * 5), pct = FOUR.map(() => r.n(1, 9) * 10), light = use.map((u, i) => (u * pct[i]!) / 100); return light.some((x) => x !== Math.floor(x)) ? null : { use, pct, light, heat: use.map((u, i) => u - light[i]!) }; };
const brightest: Make = (r) => {
  const l = lamps(r);
  if (!l) return null;
  const want = r.n(0, 1), v = want ? l.heat : l.light, at = only(v, true), big = only(l.use, true), pct = want ? only(l.pct, false) : only(l.pct, true);
  if (at === null || big === null || pct === null || (at === big && at === pct)) return null;
  return { q: `四種燈每分鐘用掉的能量，和其中變成光的百分率如表，其他都變成熱。哪一種燈每分鐘發出的${want ? '熱' : '光'}最多？`, a: LAMPS[at]!, w: others(r, LAMPS, LAMPS[at]!, [LAMPS[big]!, LAMPS[pct]!]), figure: table([['', '用掉的能量', '變成光'], ...LAMPS.map((n, i) => [n, `${l.use[i]} 份`, `${l.pct[i]}%`])]), s: `每種燈都用能量乘以百分率，變成${want ? '熱' : '光'}的依序是 ${v.join('、')} 份，${LAMPS[at]}最多。只看用掉的能量，或只看百分率，都會選錯。` };
};
const saver: Make = (r) => {
  const pct = r.mix([10, 20, 25, 40, 50, 80]).slice(0, 4), need = r.of([20, 40, 60, 80]), use = pct.map((p) => (need * 100) / p), a = r.n(0, 3), b = r.of([0, 1, 2, 3].filter((x) => x !== a)), [hi, lo] = use[a]! > use[b]! ? [a, b] : [b, a], d = use[hi]! - use[lo]!;
  if (use.some((u) => u !== Math.floor(u) || u > 800)) return null;
  return { q: `四種燈把能量變成光的百分率如表。房間裡需要 ${need} 份光，用${LAMPS[lo]}比用${LAMPS[hi]}可以少用幾份能量？`, a: d, w: [Math.abs(pct[a]! - pct[b]!), need, use[lo]!, use[hi]!, (need * Math.abs(pct[a]! - pct[b]!)) / 100], u: '份', figure: table([['', ...LAMPS], ['變成光', ...pct.map((p) => `${p}%`)]]), s: `要有 ${need} 份光，${LAMPS[hi]}得用 ${need} ÷ ${pct[hi]! / 100} = ${use[hi]}（份），${LAMPS[lo]}用 ${need} ÷ ${pct[lo]! / 100} = ${use[lo]}（份），少用 ${d} 份。百分率要換成能量再相減。` };
};

// ── 等壓線 ───────────────────────────────

/** 一圈一圈的等壓線；圈的中心往一邊偏，那一邊的線比較密 */
const isobars = (r: Rng) => { const high = r.n(0, 1) === 1, base = r.n(0, 3) * 4 + 1000, side = r.of([1, -1] as const); return { high, side, list: nested(side, (i) => base + (high ? i : -i) * 4) }; };
const readBar: Make = (r) => {
  const b = isobars(r), i = r.n(1, 3), p = onRing(b.list[i]!, r.of([-0.9, -1.57, -2.2, 0.9, 2.2])), a = b.list[i]!.h;
  return { q: '天氣圖上，同一條線上的氣壓都一樣，數字是氣壓的大小。甲地的氣壓是多少百帕？', a, w: b.list.filter((e) => e.h !== a).sort((x, y) => Math.abs(x.h - a) - Math.abs(y.h - a)).map((e) => e.h), u: '百帕', figure: rings(b.list, [{ name: '甲', ...p }], '百帕'), s: `甲地剛好在標著 ${a} 的線上，所以是 ${a} 百帕。沿著甲地所在的那條線繞一圈，就能找到數字。` };
};
const AROUND = [['北', -Math.PI / 2], ['東', 0], ['南', Math.PI / 2], ['西', Math.PI]] as const, BLOW = ['由北往南吹', '由東往西吹', '由南往北吹', '由西往東吹'];
const blowing: Make = (r) => {
  const b = isobars(r), k = r.n(0, 3), [where, angle] = AROUND[k]!, a = BLOW[b.high ? (k + 2) % 4 : k]!, p = amid(b.list, 1, angle);
  if ((k === 1 && b.side < 0) || (k === 3 && b.side > 0)) return null;
  return { q: '圖的上方是北方。風大致由氣壓高的地方，吹向氣壓低的地方。看這張天氣圖，甲地的風大致怎麼吹？', a, w: others(r, BLOW, a, [BLOW[b.high ? k : (k + 2) % 4]!]), figure: rings(b.list, [{ name: '甲', x: p.x, y: p.y }], '百帕'), s: `最裡面的線是 ${b.list[4]!.h}，外面的線是 ${b.list[0]!.h}，中間的氣壓比較${b.high ? '高' : '低'}，風${b.high ? '往外' : '往裡'}吹。甲地在中心的${where}邊，所以${a}。` };
};
/** 反過來問：四個方位各放一個地方，哪裡吹的是這種風 */
const blownAt: Make = (r) => {
  const b = isobars(r), loose = b.side > 0 ? 3 : 1, order = r.mix([0, 1, 2, 3]), at = r.n(0, 3), k = order[at]!, a = BLOW[b.high ? (k + 2) % 4 : k]!;
  // 數字寫在線比較疏的那一邊，那裡的點往上移一點，才不會疊在一起
  const spots = order.map((x) => amid(b.list, 1, AROUND[x]![1] + (x === loose ? b.side * 0.35 : 0)));
  return { q: `圖的上方是北方。風大致由氣壓高的地方，吹向氣壓低的地方。看這張天氣圖，哪一個地方的風大致${a}？`, a: `${FOUR[at]}地`, w: others(r, FOUR.map((n) => `${n}地`), `${FOUR[at]}地`, [`${FOUR[order.indexOf((k + 2) % 4)]}地`]), figure: rings(b.list, spots.map((s, i) => ({ name: FOUR[i]!, x: s.x, y: s.y })), '百帕'), s: `最裡面的線是 ${b.list[4]!.h}，外面的線是 ${b.list[0]!.h}，中間的氣壓比較${b.high ? '高' : '低'}，風${b.high ? '往外' : '往裡'}吹。${FOUR[at]}地在中心的${AROUND[k]![0]}邊，風大致${a}。` };
};
const windiest: Make = (r) => {
  const b = isobars(r), strong = r.n(0, 1) === 1, pick = uneven(r, b.list, strong);
  if (!pick) return null;
  const { spots, at } = pick;
  return { q: `天氣圖上的線越密，氣壓變化越快，風就越大。甲、乙、丙、丁四個地方，哪裡的風最${strong ? '大' : '小'}？`, a: `${FOUR[at]}地`, w: others(r, FOUR.map((n) => `${n}地`), `${FOUR[at]}地`), figure: rings(b.list, spots.map((s, i) => ({ name: FOUR[i]!, x: s.x, y: s.y })), '百帕'), s: `四個地方都在 ${b.list[1]!.h} 和 ${b.list[2]!.h} 兩條線中間，差別在線的疏密。${FOUR[at]}地旁邊的線最${strong ? '密' : '疏'}，所以風最${strong ? '大' : '小'}。離中心近不代表風一定大。` };
};

// ── 多次測量 ──────────────────────────────

const THINGS = [['桌子的長度', '公分', 90, 160], ['紙船漂過木橋下的時間', '秒', 20, 60], ['一袋豆子的重量', '公克', 200, 400], ['一瓶藥水的體積', '毫升', 100, 300]] as const;
const meanOf: Make = (r) => {
  const [what, unit, lo, hi] = r.of(THINGS), n = r.of([3, 5]), a = r.n(lo, hi), off = Array.from({ length: n }, () => r.n(-3, 3)), v = off.map((d) => a + d), sorted = [...v].sort((x, y) => x - y);
  if (sum(off) !== 0 || new Set(v).size < 3) return null;
  return { q: `${r.who()}量${what}，一共量了 ${n} 次，得到 ${v.join('、')} ${unit}。用平均代表測量的結果，是幾${unit}？`, a, w: [a + 1, a - 1, sorted[0]!, sorted[n - 1]!, a + 2], u: unit, s: `${v.join(' + ')} = ${a * n}，${a * n} ÷ ${n} = ${a}（${unit}）。每次測量都會差一點點，多量幾次再平均，比只相信其中一次可靠。` };
};
const dropBad: Make = (r) => {
  const [what, unit, lo, hi] = r.of(THINGS), a = r.n(lo, hi), off = [0, 1, 2, 3].map(() => r.n(-2, 2)), slip = r.of([-1, 1]) * (r.n(2, 4) * 10), v = [...off.map((d) => a + d), a + slip], shown = r.mix(v), all = sum(v) / 5;
  if (a + slip < 5 || sum(off) !== 0 || new Set(off).size < 2 || all !== Math.floor(all)) return null;
  return { q: `${r.who()}量${what} 5 次，得到 ${shown.join('、')} ${unit}，後來發現有一次讀錯了數字。去掉那一次再平均，結果是幾${unit}？`, a, w: [all, a + slip, a + 1, a - 1, all + 1], u: unit, s: `${a + slip} 和其他四次差很多，是讀錯的那一次。去掉以後，${v.slice(0, 4).join(' + ')} = ${a * 4}，${a * 4} ÷ 4 = ${a}（${unit}）。把讀錯的也算進去，結果會偏${slip > 0 ? '大' : '小'}。` };
};
const steadiest: Make = (r) => {
  const real = r.n(150, 400), who = r.people(4), rows = who.map(() => { const off = r.n(-6, 6), wide = r.n(1, 8); return [0, 1, 2].map(() => real + off + r.n(-wide, wide)); }), span = rows.map((x) => Math.max(...x) - Math.min(...x)), mean = rows.map((x) => sum(x) / 3), far = mean.map((m) => Math.abs(m - real)), close = r.n(0, 1) === 1, at = only(close ? far : span, false), trap = only(close ? span : far, false);
  if (at === null || trap === null || at === trap || mean.some((m) => m !== Math.floor(m))) return null;
  return { q: `標準砝碼是 ${real} 公克。四個人各用自己的秤量三次，結果如表。誰的${close ? '平均最接近標準' : '三次結果最一致'}？`, a: who[at]!, w: others(r, who, who[at]!, [who[trap]!]), figure: table([['', '第一次', '第二次', '第三次'], ...rows.map((x, i) => [who[i]!, ...x])], '單位：公克'), s: close ? `平均依序是 ${mean.join('、')} 公克，和 ${real} 差最少的是${who[at]}。${who[trap]}的三次最一致，但都偏了，可能是秤沒有歸零。` : `最大減最小，依序差 ${span.join('、')} 公克，${who[at]}差得最少，三次最一致。平均最接近標準的是${who[trap]}，那是另一回事。` };
};

// ── 食物網 ───────────────────────────────

/** 誰吃什麼：都是野外真的會有的關係 */
const EATS: Readonly<Record<string, readonly string[]>> = { 蚱蜢: ['青草', '麥子'], 毛蟲: ['樹葉'], 田鼠: ['麥子', '橡實'], 野兔: ['青草', '樹葉'], 麻雀: ['麥子', '蚱蜢', '毛蟲'], 青蛙: ['蚱蜢', '毛蟲'], 蛇: ['青蛙', '田鼠', '麻雀'], 狐狸: ['野兔', '田鼠', '麻雀'], 老鷹: ['蛇', '野兔', '田鼠'] };
const LEVEL = [['青草', '麥子', '橡實', '樹葉'], ['蚱蜢', '毛蟲', '田鼠', '野兔'], ['青蛙', '麻雀'], ['蛇', '狐狸', '老鷹']] as const;
interface Net { nodes: string[]; links: [string, string][]; food: (n: string) => string[]; figure: string }
/** 每一排由下往上：植物、吃植物的、吃蟲的、吃肉的 */
const net = (r: Rng): Net | null => {
  const animals: string[] = [...r.mix(LEVEL[1]).slice(0, 3), r.of(LEVEL[2]), ...r.mix(LEVEL[3]).slice(0, 2)], plants: string[] = r.mix(LEVEL[0]).filter((p) => animals.some((a) => EATS[a]!.includes(p))).slice(0, 3), rows = [plants, animals.slice(0, 3), animals.slice(3, 4), animals.slice(4)], nodes = [...plants, ...animals];
  const links = animals.flatMap((a) => EATS[a]!.filter((f) => nodes.includes(f)).map((f) => [f, a] as [string, string])), food = (n: string) => links.filter(([, a]) => a === n).map(([f]) => f);
  if (animals.some((a) => !food(a).length) || plants.length < 2) return null;
  const at = [rows[0]!.map((_, i) => 46 + (i * 180) / Math.max(1, rows[0]!.length - 1)), [50, 150, 250], [306], [100, 220]], y = [168, 114, 62, 20], spots = rows.flatMap((row, k) => row.map((name, i) => ({ name, x: at[k]![i]!, y: y[k]! })));
  // 箭頭不可以從別的生物上面穿過去
  for (const [f, a] of links) { const [p, q] = [f, a].map((n) => spots.find((s) => s.name === n)!) as [typeof spots[number], typeof spots[number]]; for (const s of spots) if (s !== p && s !== q) for (let t = 0; t <= 1; t += 0.02) if (Math.abs(p.x + (q.x - p.x) * t - s.x) < s.name.length * 8 + 9 && Math.abs(p.y + (q.y - p.y) * t - s.y) < 16) return null; }
  return { nodes, links, food, figure: web(spots, links) };
};
const ARROW = '箭頭由被吃的指向吃牠的';
const list2 = (names: readonly string[]): string => names.join('和');
const whatEats: Make = (r) => {
  const n = net(r);
  if (!n) return null;
  const up = r.n(0, 1) === 1, who = r.of(n.nodes), eater = (x: string) => n.links.filter(([f]) => f === x).map(([, a]) => a), get = up ? eater : n.food, a = get(who), back = up ? n.food(who) : eater(who);
  if (!a.length || a.length > 2) return null;
  const all = n.nodes.filter((x) => x !== who), fake = r.mix(all.filter((x) => !a.includes(x))).slice(0, 4), w = [back.slice(0, 2), a.length === 2 ? [a[0]!] : [a[0]!, fake[0]!], a.length === 2 ? [a[1]!, fake[1]!] : [fake[1]!], [fake[2]!]].filter((x) => x.length);
  return { q: `圖是一片草原的食物網，${ARROW}。在這張圖裡，${up ? `哪些動物會吃${who}` : `${who}會吃什麼`}？`, a: list2(a), w: w.map(list2), figure: n.figure, s: `${up ? `從${who}出發的箭頭，指到${list2(a)}` : `指到${who}的箭頭，是從${list2(a)}來的`}，所以${up ? `會吃${who}的是${list2(a)}` : `${who}吃${list2(a)}`}。箭頭的方向看反，就會變成誰被誰吃。` };
};
const chainOf: Make = (r) => {
  const n = net(r);
  if (!n) return null;
  const grow = (path: string[]): string[][] => { const next = n.links.filter(([f]) => f === path[path.length - 1]).map(([, a]) => [...path, a]); return next.length ? next.flatMap(grow) : [path]; }, chains = n.nodes.filter((x) => (LEVEL[0] as readonly string[]).includes(x)).flatMap((x) => grow([x])).filter((c) => c.length >= 3), pick = r.of(chains.length ? chains : [[]]);
  if (pick.length < 3) return null;
  const real = (c: readonly string[]) => c.slice(1).every((a, i) => n.links.some(([f, b]) => f === c[i] && b === a)), swap = (k: number, x: string) => pick.map((v, i) => (i === k ? x : v)), w = r.mix([[...pick].reverse(), ...pick.flatMap((_, k) => n.nodes.filter((x) => !pick.includes(x)).map((x) => swap(k, x))), [pick[1]!, pick[0]!, ...pick.slice(2)]]).filter((c) => !real(c)).slice(0, 3), say = (c: readonly string[]) => c.join('→');
  return { q: `圖是一片草原的食物網，${ARROW}。下面哪一條食物鏈，每一段都和圖相符？`, a: say(pick), w: w.map(say), figure: n.figure, s: `沿著箭頭走，${pick.slice(1).map((a, i) => `${pick[i]}被${a}吃`).join('，')}，每一段都有箭頭。其他三條都有一段在圖上沒有箭頭，或方向反了。` };
};
const vanish: Make = (r) => {
  const n = net(r);
  if (!n) return null;
  const gone = r.of(n.nodes), hungry = n.nodes.filter((x) => n.food(x).length === 1 && n.food(x)[0] === gone), partly = n.nodes.filter((x) => n.food(x).length > 1 && n.food(x).includes(gone));
  if (hungry.length !== 1 || !partly.length) return null;
  const a = hungry[0]!, p = partly[0]!;
  return { q: `圖是一片草原的食物網，${ARROW}。如果${gone}突然全部消失，圖裡哪一種動物馬上就沒有東西吃了？`, a, w: others(r, n.nodes.filter((x) => n.food(x).length > 0 && x !== gone), a, partly), figure: n.figure, s: `在圖裡，${a}只吃${gone}，${gone}一消失就沒有食物。${p}除了${gone}，還可以吃${n.food(p).filter((x) => x !== gone).join('、')}。要數每種動物有幾枝箭頭指進來。` };
};

// ── 共生與寄生 ────────────────────────────

const LIFE = ['霧苔', '鐘菇', '月螺', '銀藤', '石蝦', '羽蟲', '灰藻', '燈魚'], BOND = ['互利共生', '片利共生', '寄生', '競爭'], MEAN = ['兩種都長得更好', '一種長得更好，另一種沒有差別', '一種長得更好，另一種變差', '兩種都變差'];
/** 分開養與一起養，長大多少 */
const pair = (r: Rng, k: number) => { const alone = [r.n(4, 12) * 5, r.n(4, 12) * 5], up = () => r.n(2, 5) * 5, move = r.mix([[1, 1], [1, 0], [1, -1], [-1, -1]][k]!), both = alone.map((x, i) => x + move[i]! * Math.min(up(), x - 5)); return { alone, both }; };
const bond: Make = (r) => {
  const k = r.n(0, 3), { alone, both } = pair(r, k), [x, y] = r.mix(LIFE) as [string, string], say = (i: number) => `${[x, y][i]}一起養時${both[i]! > alone[i]! ? '長得更多' : both[i]! < alone[i]! ? '長得更少' : '沒有差別'}`;
  return { q: `把${x}和${y}分開養，再放在一起養，一個月後各長大多少如表。照這個結果，牠們最可能是哪一種關係？`, a: BOND[k]!, w: others(r, BOND, BOND[k]!), figure: table([['', '分開養', '一起養'], [x, `${alone[0]} 公克`, `${both[0]} 公克`], [y, `${alone[1]} 公克`, `${both[1]} 公克`]]), s: `${say(0)}，${say(1)}。${MEAN[k]}，叫做${BOND[k]}。要把兩種生物都和自己分開養的時候比。` };
};
/** 寄生的那一組，讓大的受害、小的得到好處，才像真的寄生 */
const hosted = (p: ReturnType<typeof pair>, k: number): ReturnType<typeof pair> => (k === 2 && p.both[0]! > p.alone[0]! ? { alone: [...p.alone].reverse(), both: [...p.both].reverse() } : p);
const whichBond: Make = (r) => {
  const ks = r.mix([0, 1, 2, 3]), at = r.n(0, 3), k = ks[at]!, sets = ks.map((x) => hosted(pair(r, x), x)), names = FOUR.map((n) => `${n}組`);
  return { q: `四組生物各有大小兩隻，表裡是一起養比分開養多長或少長幾公克。哪一組的關係最像${BOND[k]}？`, a: names[at]!, w: others(r, names, names[at]!), figure: table([['', '大的', '小的'], ...sets.map(({ alone, both }, i) => [names[i]!, ...both.map((b, j) => { const d = b - alone[j]!; return d ? `${d > 0 ? '多' : '少'} ${Math.abs(d)} 公克` : '一樣'; })])]), s: `${BOND[k]}是${MEAN[k]}，只有${names[at]}符合。${names[(at + 1) % 4]}是${BOND[ks[(at + 1) % 4]!]}，因為${MEAN[ks[(at + 1) % 4]!]}。` };
};
const apart: Make = (r) => {
  const k = r.of([0, 2, 3]), { alone, both } = pair(r, k), [x, y] = r.mix(LIFE) as [string, string], d = alone.map((a, i) => a - both[i]!), list: Claim[] = [];
  [x, y].forEach((n, i) => { for (const more of [true, false]) list.push({ t: `把${[x, y][1 - i]}移走，${n}會長得比較${more ? '多' : '少'}`, ok: d[i]! > 0 === more, why: `${n}一起養長 ${both[i]} 公克，分開養長 ${alone[i]} 公克` }); });
  for (const n of [0, 2, 3]) list.push({ t: `${x}和${y}的關係像${BOND[n]}`, ok: n === k, why: `一起養的時候，${MEAN[k]}，是${BOND[k]}` });
  return oneTrue(r, `${x}和${y}一直養在一起。圖是牠們分開養和一起養時，各長大多少。哪一個推論正確？`, list, { figure: chart('bar', [`${x}單獨`, `${x}一起`, `${y}單獨`, `${y}一起`], [alone[0]!, both[0]!, alone[1]!, both[1]!], 10, '長大多少（公克）') });
};

export const GRADE6B: readonly Skill[] = [
  { id: 'energy', unitId: 'science-6-magnet', codes: ['INa-III-5'], name: '能量變成什麼', make: levels([lost], [brightest], [saver]) },
  { id: 'isobar', unitId: 'science-6-weather', codes: ['INd-III-7'], name: '天氣圖上的線', make: levels([readBar], [blowing, blownAt], [windiest]) },
  { id: 'measure', unitId: 'science-6-weather', codes: ['INc-III-1', 'INc-III-4'], name: '多量幾次', make: levels([meanOf], [dropBad], [steadiest]) },
  { id: 'foodweb', unitId: 'science-6-life', codes: ['INa-III-10'], name: '食物網少一種', make: levels([whatEats], [chainOf], [vanish]) },
  { id: 'partner', unitId: 'science-6-life', codes: ['INe-III-13'], name: '共生、寄生與競爭', make: levels([bond], [whichBond], [apart]) },
];
