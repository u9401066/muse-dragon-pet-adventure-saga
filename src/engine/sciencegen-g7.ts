/** 國一自然的出題句型（一）：顯微鏡、水的進出、細胞的構造、酵素、血液流過器官、光合作用的實驗 */
import { chart, DIRS, keyTree, table, type Dir } from './gen-figures.ts';
import { field } from './gen-figures467.ts';
import { FOUR, levels, oneTrue, only, others, single, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const TWOS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const;
const duo = ([i, j]: readonly [number, number]): string => `${FOUR[i]}和${FOUR[j]}`;
const have = (b: boolean): string => (b ? '有' : '沒有');

// ── 顯微鏡 ───────────────────────────────

const zoom: Make = (r) => {
  const eye = r.of([5, 10, 15, 20]), lens = r.of([4, 10, 20, 40, 60]), a = eye * lens;
  return r.n(0, 1) ? { q: `目鏡上寫著 ${eye} 倍，物鏡上寫著 ${lens} 倍。用這一組鏡頭，看到的影像一共放大幾倍？`, a, w: [eye + lens, a * 2, a / 2, lens, a * 10], u: '倍', s: `先由物鏡放大 ${lens} 倍，再由目鏡放大 ${eye} 倍，一共是 ${lens} × ${eye} = ${a}（倍）。兩個倍率要相乘，不是相加。` }
    : { q: `目鏡上寫著 ${eye} 倍。想把細胞一共放大 ${a} 倍來看，應該換上幾倍的物鏡？`, a: lens, w: [a - eye, lens * 2, lens / 2, lens + 5, lens + 10], u: '倍', s: `總倍率是目鏡乘以物鏡，${a} ÷ ${eye} = ${lens}（倍）。不是用總倍率減掉目鏡的倍率。` };
};
const strongest: Make = (r) => {
  const who = r.people(4), eye = who.map(() => r.of([5, 10, 15, 20])), lens = who.map(() => r.of([4, 10, 20, 40, 60])), all = eye.map((e, i) => e * lens[i]!), most = r.n(0, 1) === 1, at = only(all, most), trap = only(lens, most) ?? only(eye, most);
  if (at === null || trap === null || trap === at) return null;
  return { q: `四個人用的鏡頭如表。誰看到的影像放大的倍數最${most ? '大' : '小'}？`, a: who[at]!, w: others(r, who, who[at]!, [who[trap]!]), figure: table([['', '目鏡', '物鏡'], ...who.map((n, i) => [n, `${eye[i]} 倍`, `${lens[i]} 倍`])]), s: `總倍率是目鏡乘以物鏡，依序是 ${all.join('、')} 倍，${who[at]}的最${most ? '大' : '小'}。只看其中一個鏡頭會選錯。` };
};
const SIDE: Readonly<Record<Dir, string>> = { 北: '上方', 東北: '右上方', 東: '右方', 東南: '右下方', 南: '下方', 西南: '左下方', 西: '左方', 西北: '左上方' };
const flip = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 4) % 8]!;
const centreIt: Make = (r) => {
  const d = r.of(DIRS), k = r.n(0, 2), a = SIDE[k === 1 ? flip(d) : d], mirror = SIDE[DIRS[(8 - DIRS.indexOf(d)) % 8]!], names = DIRS.map((x) => SIDE[x]), move = (s: string) => (k === 0 ? `往${s}移` : k === 1 ? `在${s}` : `往${s}移`);
  if (k === 2) { const to = r.of(DIRS.filter((x) => x !== d)), real = SIDE[flip(to)]; return { q: `用複式顯微鏡看，影像和實物上下顛倒、左右相反。視野裡的小蟲本來在圖上的位置，後來看起來往${SIDE[to]}游。牠實際上往哪裡游？`, a: `往${real}游`, w: others(r, names, real, [SIDE[to], SIDE[flip(d)], SIDE[d]]).map((s) => `往${s}游`), figure: field(d), s: `影像和實物上下、左右都相反，看起來往${SIDE[to]}，實際上是往${real}。跟牠本來在視野的哪裡沒有關係。` }; }
  return { q: `用複式顯微鏡看，影像和實物上下顛倒、左右相反。圖是看到的視野，${k ? '這個細胞在玻片上，其實在視野中心的哪一邊' : '想把細胞移到正中央，玻片應該往哪裡移'}？`, a: move(a), w: others(r, names, a, [SIDE[k === 1 ? d : flip(d)], mirror === a ? SIDE[DIRS[(DIRS.indexOf(d) + 2) % 8]!] : mirror]).map(move), figure: field(d), s: k ? `看到的細胞在${SIDE[d]}，上下和左右都要反過來，所以實際上在${a}。只反一個方向就會弄錯。` : `影像要往${SIDE[flip(d)]}移才會到中央。影像移動的方向和玻片相反，所以玻片要往${a}移。記法是影像偏哪邊，玻片就往哪邊推。` };
};
const fewer: Make = (r) => {
  const eye = r.of([10, 15]), [p, q] = r.of([[4, 10], [10, 20], [10, 40], [4, 40], [20, 40], [4, 20], [10, 60], [20, 60]] as const), k = q / p, area = k === Math.floor(k) && k <= 4 && r.n(0, 1) === 1, a = r.n(2, 12), n = area ? a * k * k : a * k;
  if (n !== Math.floor(n) || n > 200) return null;
  return { q: `用 ${eye} 倍的目鏡和 ${p} 倍的物鏡，${area ? `整個視野裡平均分布著 ${n} 個細胞` : `視野的直徑上剛好排了 ${n} 個細胞`}。目鏡不變，換成 ${q} 倍的物鏡，${area ? '視野裡' : '直徑上'}大約看得到幾個？`, a, w: [area ? n / k : a * k * k <= n ? n : a + 2, n * k, a * 2, n, area ? a * k * k * k : a + 1].filter((x) => x === Math.floor(x)), u: '個', s: `倍率變成 ${q} ÷ ${p} = ${k} 倍，看得到的直徑變成 ${k} 分之 1，${area ? `長和寬都變小，面積是 ${k} × ${k} = ${k * k} 分之 1，${n} ÷ ${k * k} = ${a}（個）` : `${n} ÷ ${k} = ${a}（個）`}。放得越大，看到的範圍越小，細胞數越少。`.replace(/(\d+\.?\d*) 分之 1/g, '原來的 1/$1') };
};

// ── 水的進出 ──────────────────────────────

const OS = '水會穿過細胞膜，由濃度低的一邊往濃度高的一邊移動';
const FOODS = ['馬鈴薯', '白蘿蔔', '胡蘿蔔', '小黃瓜'];
const soak: Make = (r) => {
  const food = r.of(FOODS), [cell, cup] = r.mix([1, 2, 3, 4, 5, 6, 8, 10, 12]) as [number, number], up = cell > cup, say = (heavy: boolean, enter: boolean) => `變${heavy ? '重' : '輕'}，因為水${enter ? '進入' : '離開'}細胞`;
  return { q: `${OS}。${food}細胞裡的濃度大約是 ${cell}%，切成條泡進 ${cup}% 的糖水裡。半小時後${food}條會怎樣？`, a: say(up, up), w: [say(!up, !up), say(up, !up), say(!up, up)], s: `糖水 ${cup}%，細胞裡 ${cell}%，${up ? '外面比較淡，水由外往裡走' : '外面比較濃，水由裡往外走'}，所以${say(up, up)}。移動的是水，不是糖跑進細胞。` };
};
const thickest: Make = (r) => {
  const start = FOUR.map(() => r.n(16, 30)), d = r.mix([-5, -4, -3, -2, -1, 1, 2, 3, 4]).slice(0, 4), end = start.map((s, i) => s + d[i]!), high = r.n(0, 1) === 1, at = only(d, !high)!, trap = only(end, !high), rate = only(d.map((x, i) => x / start[i]!), !high), food = r.of(FOODS), names = FOUR.map((n) => `${n}杯`);
  if (trap === null || trap === at || rate !== at) return null;
  return { q: `${OS}。同一條${food}切成四段，分別泡進濃度不同的糖水，半小時後重量如表。哪一杯的糖水最${high ? '濃' : '淡'}？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!]), figure: table([['', '泡以前', '泡以後'], ...names.map((n, i) => [n, `${start[i]} 公克`, `${end[i]} 公克`])]), s: `糖水越${high ? '濃，跑出細胞的水越多，' : '淡，跑進細胞的水越多，'}${food}就變得越${high ? '輕' : '重'}。${names[at]}從 ${start[at]} 公克變成 ${end[at]} 公克，差最多。要看變了多少，不能只看最後多重。` };
};
const between: Make = (r) => {
  const step = r.of([2, 3, 4, 5]), from = r.of([0, 1, 2, 3]), conc = [0, 1, 2, 3, 4].map((i) => from + i * step), cut = r.n(0, 3), up = r.n(3, 6), d = conc.map((_, i) => (i <= cut ? (cut - i) * r.n(2, 3) + r.n(1, 2) : -((i - cut - 1) * r.n(2, 3) + r.n(1, 2)))), food = r.of(FOODS), say = (i: number) => `${conc[i]}% 到 ${conc[i + 1]}% 之間`;
  if (d.some((x, i) => i > 0 && x >= d[i - 1]!) || conc[0] === 0 && cut === 0 || up < 0) return null;
  const list = [0, 1, 2, 3].filter((i) => conc[i]! > 0 || i === cut);
  return { q: `${OS}。同一條${food}切成五段，泡進不同濃度的糖水，重量的變化如表。${food}細胞裡的濃度最可能是多少？`, a: say(cut), w: [...list.filter((i) => i !== cut).map(say), `比 ${conc[4]}% 還要濃`], figure: table([['糖水', ...conc.map((c) => `${c}%`)], ['重量', ...d.map((x) => `${x > 0 ? '多' : '少'} ${Math.abs(x)}`)]], '重量變化（公克）'), s: `泡 ${conc[cut]}% 會變重，表示糖水比細胞淡；泡 ${conc[cut + 1]}% 會變輕，表示糖水比細胞濃。所以細胞裡的濃度在兩者之間。變化最大的那一杯，反而和細胞差最多。` };
};

// ── 細胞的構造 ─────────────────────────────

interface Cell { name: string; kind: number; wall: boolean; green: boolean; core: boolean; why: string }
const CELLS: readonly Cell[] = [
  { name: '葉肉細胞', kind: 0, wall: true, green: true, core: true, why: '葉肉細胞是綠色的植物細胞，三樣都有' }, { name: '洋蔥鱗葉的表皮細胞', kind: 1, wall: true, green: false, core: true, why: '洋蔥鱗葉的表皮是植物細胞，有細胞壁和細胞核，但沒有葉綠體' },
  { name: '人的口腔皮膜細胞', kind: 2, wall: false, green: false, core: true, why: '口腔皮膜是動物細胞，沒有細胞壁和葉綠體，但有細胞核' }, { name: '細菌', kind: 3, wall: true, green: false, core: false, why: '細菌有細胞壁，卻沒有細胞核' },
  { name: '葉子的保衛細胞', kind: 0, wall: true, green: true, core: true, why: '保衛細胞是植物細胞，而且有葉綠體，三樣都有' }, { name: '根的表皮細胞', kind: 1, wall: true, green: false, core: true, why: '根的表皮是植物細胞，有細胞壁和細胞核，但在土裡照不到光，沒有葉綠體' },
  { name: '人的白血球', kind: 2, wall: false, green: false, core: true, why: '白血球是動物細胞，沒有細胞壁和葉綠體，但有細胞核' }, { name: '乳酸菌', kind: 3, wall: true, green: false, core: false, why: '乳酸菌是一種細菌，有細胞壁，卻沒有細胞核' }];
const cellTable = (list: readonly Cell[]): string => table([['', '細胞壁', '葉綠體', '細胞核'], ...list.map((c, i) => [FOUR[i]!, have(c.wall), have(c.green), have(c.core)])]);
const nameCell: Make = (r) => {
  const four = [0, 1, 2, 3].map((k) => r.of(CELLS.filter((c) => c.kind === k))), list = r.mix(four), at = r.n(0, 3), x = list[at]!, near = list.findIndex((c) => c !== x && [c.wall === x.wall, c.green === x.green, c.core === x.core].filter(Boolean).length === 2);
  return { q: `用顯微鏡看四種細胞，看到的構造記在表裡。它們是${four.slice(0, 3).map((c) => c.name).join('、')}和${four[3]!.name}，哪一個是${x.name}？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!, near < 0 ? [] : [FOUR[near]!]), figure: cellTable(list), s: `${x.why}，對到${FOUR[at]}。${near < 0 ? '' : `${FOUR[near]}和它只差一樣，是${list[near]!.name}。`}` };
};
const PARTS = ['細胞壁', '葉綠體', '鞭毛', '大液胞'];
const useKey: Make = (r) => {
  const parts = r.mix(PARTS), [p, q, s] = parts as [string, string, string], got = new Set(PARTS.filter(() => r.n(0, 1) === 1)), leaf = got.has(p) ? (got.has(q) ? 0 : 1) : got.has(s) ? 2 : 3, order = r.mix(PARTS), yes = order.filter((x) => got.has(x)), no = order.filter((x) => !got.has(x)), ask = got.has(p) ? q : s;
  if (!yes.length || !no.length) return null;
  return { q: `用檢索圖替單細胞生物分類。有一種生物有${yes.join('、')}，沒有${no.join('、')}。照著圖走，它是哪一種？`, a: FOUR[leaf]!, w: others(r, FOUR, FOUR[leaf]!, [FOUR[leaf ^ 1]!]), figure: keyTree(`有${p}嗎`, [`有${q}嗎`, `有${s}嗎`], FOUR), s: `從最上面開始：${have(got.has(p))}${p}，走「${got.has(p) ? '是' : '否'}」；再看${have(got.has(ask))}${ask}，走「${got.has(ask) ? '是' : '否'}」，到${FOUR[leaf]}。另一邊的問題不會遇到，不用管它。` };
};
const cellClaims: Make = (r) => {
  const list = [0, 1, 2, 3].map(() => r.of(CELLS)), all: Claim[] = list.flatMap((c, i) => {
    const n = FOUR[i]!;
    return [{ t: `${n}可能是動物的細胞`, ok: !c.wall && !c.green && c.core, why: c.wall ? `${n}有細胞壁，動物細胞沒有` : `${n}沒有細胞壁和葉綠體，但有細胞核` }, { t: `${n}能用葉綠體製造養分`, ok: c.green, why: c.green ? `${n}有葉綠體，能行光合作用` : `${n}沒有葉綠體` },
      { t: `${n}可能是植物的細胞`, ok: c.wall && c.core, why: c.wall && c.core ? `${n}有細胞壁，也有細胞核` : `${n}沒有${c.wall ? '細胞核' : '細胞壁'}` }, { t: `${n}最可能是一種細菌`, ok: !c.core, why: c.core ? `${n}有細胞核，細菌沒有` : `${n}有細胞壁，卻沒有細胞核` }];
  });
  if (new Set(list.map((c) => c.name)).size < 3) return null;
  return oneTrue(r, '用顯微鏡看四種細胞，看到的構造記在表裡。哪一個推論合理？', all, { figure: cellTable(list) });
};

// ── 酵素 ─────────────────────────────────

/** 溫度 10 到 80 度，每 10 度量一次：慢慢變快，過了最適溫度很快就停 */
const curve = (r: Rng) => { const top = r.n(2, 5), peak = r.n(7, 11) * 10, up = Array.from({ length: top }, (_, i) => Math.round((peak * (i + 1)) / (top + 1) / 5) * 5), down: number[] = []; for (let x = peak; down.length < 7 - top;) down.push((x = Math.max(0, x - r.of([20, 30, 40, 50])))); const v = [...up, peak, ...down]; return { top, v, t: v.map((_, i) => (i + 1) * 10) }; };
const act = (v: readonly number[]): string => chart('line', v.map((_, i) => (i + 1) * 10), v, 20, '每分鐘分解幾毫克', '溫度（度）');
const best: Make = (r) => {
  const c = curve(r), half = r.n(0, 1) === 1, from = c.t[c.top]!;
  if (half) { const stop = c.v.findIndex((x, i) => i > c.top && x === 0); if (stop < 0) return null; return { q: '圖是一種酵素在不同溫度下分解澱粉的快慢。溫度從最適合的地方往上升，到幾度就完全不能分解了？', a: `${c.t[stop]} 度`, w: [from, c.t[0]!, ...others(r, c.t, c.t[stop]!)].filter((x, i, l) => x !== c.t[stop] && l.indexOf(x) === i).map((x) => `${x} 度`), figure: act(c.v), s: `${from} 度最快，再往上就變慢，到 ${c.t[stop]} 度降到底，一點也不能分解。左邊低溫的地方只是比較慢，沒有停下來。` }; }
  return { q: '圖是一種酵素在不同溫度下分解澱粉的快慢。這種酵素在幾度的時候作用最快？', a: `${from} 度`, w: [80, ...r.mix([from + 10, from - 10, from + 20, from - 20])].filter((x) => x > 0 && x <= 80 && x !== from).map((x) => `${x} 度`), figure: act(c.v), s: `線最高的地方在 ${from} 度，作用最快。溫度再高，反而變慢，不是越熱越好。` };
};
const tubes: Make = (r) => {
  const good = r.of([35, 37, 40]), names = FOUR.map((n) => `${n}管`), kinds = r.mix([[r.n(0, 6), good], [r.n(9, 10) * 10, good], [good, r.n(0, 6)], [r.n(0, 6), r.n(9, 10) * 10], [r.n(9, 10) * 10, r.n(0, 6)], [good, r.n(85, 99)]]).slice(0, 4), ok = kinds.map(([a, b]) => a! < 50 && b === good), at = single(ok, (x) => x), trap = kinds.findIndex(([a, b]) => a! > 80 && b === good);
  if (at === null || trap < 0) return null;
  return { q: `唾液裡的酵素在 ${good} 度作用最快；低溫只會讓它變慢，煮過就壞掉，不能恢復。四管唾液先放 10 分鐘，再換溫度並加入澱粉，如表。哪一管的澱粉分解最快？`, a: names[at]!, w: others(r, names, names[at]!, [names[trap]!]), figure: table([['', '先放在', '加澱粉後'], ...kinds.map(([a, b], i) => [names[i]!, `${a} 度`, `${b} 度`])]), s: `${names[at]}雖然先冰過，酵素沒有壞，回到 ${good} 度又能好好作用。${names[trap]}後來也是 ${good} 度，但先煮過，酵素已經壞了。` };
};
const enzymeClaims: Make = (r) => {
  const c = curve(r), [i, j] = r.mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 2).sort((a, b) => a - b) as [number, number], list: Claim[] = [], hot = c.t[c.top]!;
  if (c.v[i] === c.v[j]) return null;
  const say = (n: number, m: number) => list.push({ t: `${c.t[n]} 度時分解得比 ${c.t[m]} 度快`, ok: c.v[n]! > c.v[m]!, why: `${c.t[n]} 度約是 ${c.v[n]} 毫克，${c.t[m]} 度約是 ${c.v[m]} 毫克` }); say(i, j); say(j, i);
  list.push({ t: `10 到 ${hot} 度，溫度越高分解越快`, ok: true, why: `從 10 度到 ${hot} 度，線一路往上` }, { t: `${hot} 到 80 度，溫度越高分解越快`, ok: false, why: `過了 ${hot} 度，線就往下掉` }, { t: '溫度只要夠高，分解就會越來越快', ok: false, why: `超過 ${hot} 度反而變慢` }, { t: `超過 ${hot} 度以後，分解快慢不再改變`, ok: false, why: `超過 ${hot} 度，線往下掉，不是平的` });
  return oneTrue(r, '圖是一種酵素在不同溫度下分解澱粉的快慢。哪一個說法正確？', list, { figure: act(c.v) });
};

// ── 血液流過器官 ─────────────────────────

const STUFF = ['氧', '二氧化碳', '養分', '尿素'];
/** 流過以後各變多還是變少 */
const ORGANS = [['肺', [1, -1, 0, 0], '在肺裡得到氧，放出二氧化碳'], ['小腸', [-1, 1, 1, 0], '小腸吸收養分，血液裡的養分變多'], ['腎臟', [-1, 1, 0, -1], '腎臟把尿素濾出去，血液裡的尿素變少'], ['腿的肌肉', [-1, 1, -1, 0], '肌肉用掉氧和養分，放出二氧化碳']] as const;
const ASK = '剛吃飽的人，血液流過肺、小腸、腎臟、腿的肌肉';
const flow = (r: Rng, move: readonly number[]) => { const into = STUFF.map(() => r.n(4, 9) * 10); return [into, into.map((x, i) => x + move[i]! * r.n(1, 3) * 10)] as const; };
const whichOrgan: Make = (r) => {
  const k = r.n(0, 3), [name, move, why] = ORGANS[k]!, [into, out] = flow(r, move), all = ORGANS.map((o) => o[0]);
  return { q: '剛吃飽的人，血液流進和流出某個器官時，四種物質的多少如表。這個器官最可能是哪一個？', a: name, w: others(r, all, name), figure: table([['', ...STUFF], ['流進', ...into], ['流出', ...out]], '每一份血液裡有多少'), s: `${why}，其他物質${k === 0 ? '沒有改變' : '的變化也對得上'}。${k === 0 ? '其他三個器官都要用掉氧，流出的氧會變少' : '除了肺，每個器官都會用掉氧、放出二氧化碳，所以要看養分和尿素'}。` };
};
const fourOrgans: Make = (r) => {
  const list = r.mix(ORGANS), at = r.n(0, 3), rows = list.map((o) => flow(r, o[1])), word = (d: number) => (d ? `${d > 0 ? '多' : '少'} ${Math.abs(d)}` : '不變');
  return { q: `${ASK}之後，每一份血液裡的物質多了或少了多少，如表。哪一個是${list[at]![0]}？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!), figure: table([['', ...STUFF], ...rows.map(([a, b], i) => [FOUR[i]!, ...a.map((x, j) => word(b[j]! - x))])]), s: `${list[at]![2]}，對到${FOUR[at]}。${FOUR[(at + 1) % 4]}是${list[(at + 1) % 4]![0]}，因為${list[(at + 1) % 4]![2]}。` };
};
const pump: Make = (r) => {
  const beat = r.n(12, 16) * 5, each = r.n(6, 8) * 10, fast = r.n(22, 32) * 5, big = each + r.n(1, 4) * 10, a = fast * big - beat * each;
  return { q: `${r.who()}休息時每分鐘心跳 ${beat} 下，每下送出 ${each} 毫升的血；跑步時每分鐘 ${fast} 下，每下送出 ${big} 毫升。跑步時每分鐘多送出幾毫升的血？`, a, w: [(fast - beat) * (big - each), (fast - beat) * each, fast * big, beat * (big - each), a + 1000], u: '毫升', s: `休息時是 ${beat} × ${each} = ${beat * each}，跑步時是 ${fast} × ${big} = ${fast * big}，多了 ${fast * big} − ${beat * each} = ${a}（毫升）。兩個差直接相乘會少算很多。` };
};

// ── 光合作用的實驗 ─────────────────────────

interface Leaf { light: boolean; air: boolean; green: boolean }
const NEED = ['光', '二氧化碳', '葉綠素'] as const, DARK = '四片葉子先放在暗處，用光原有的澱粉';
const ofLeaf = (x: Leaf): boolean[] => [x.light, x.air, x.green];
const leaves = (r: Rng): Leaf[] | null => { const list = FOUR.map(() => ({ light: r.n(0, 2) > 0, air: r.n(0, 2) > 0, green: r.n(0, 2) > 0 })); return new Set(list.map((x) => ofLeaf(x).join())).size === 4 ? list : null; };
const leafTable = (list: readonly Leaf[], result = false): string => table([['', '光', '二氧化碳', '葉子顏色', ...(result ? ['加碘液'] : [])], ...list.map((x, i) => [FOUR[i]!, have(x.light), have(x.air), x.green ? '綠色' : '白色', ...(result ? [ofLeaf(x).every(Boolean) ? '藍黑色' : '黃褐色'] : [])])]);
const makes: Make = (r) => {
  const list = leaves(r), at = list && single(list, (x) => ofLeaf(x).every(Boolean));
  if (!list || at === null) return null;
  const bad = r.of([0, 1, 2, 3].filter((i) => i !== at)), lack = NEED.filter((_, i) => !ofLeaf(list[bad]!)[i]);
  return { q: `光合作用需要光、二氧化碳和綠色部分的葉綠素。${DARK}，再照表放 6 小時。哪一片葉子加碘液會變成藍黑色？`, a: FOUR[at]!, w: others(r, FOUR, FOUR[at]!), figure: leafTable(list), s: `碘液遇到澱粉會變成藍黑色，所以要找能做出澱粉的葉子。只有${FOUR[at]}三樣都有。${FOUR[bad]}少了${lack.join('和')}，不能行光合作用。` };
};
const fairLeaf: Make = (r) => {
  const list = leaves(r), k = r.n(0, 2);
  if (!list) return null;
  const gap = ([i, j]: readonly [number, number]) => [0, 1, 2].filter((x) => ofLeaf(list[i]!)[x] !== ofLeaf(list[j]!)[x]), at = single(TWOS, (t) => { const g = gap(t); return g.length === 1 && g[0] === k && [0, 1, 2].every((x) => x === k || ofLeaf(list[t[0]]!)[x]); }), traps = r.mix(TWOS.filter((t, i) => i !== at && gap(t).includes(k)));
  if (at === null || !traps.length || TWOS.some((t, i) => i !== at && gap(t).length === 1 && gap(t)[0] === k)) return null;
  return { q: `${DARK}，再照表放 6 小時，用碘液檢查澱粉。想證明光合作用需要${NEED[k]}，應該比較哪兩片？`, a: duo(TWOS[at]!), w: others(r, TWOS.map(duo), duo(TWOS[at]!), [duo(traps[0]!)]), figure: leafTable(list), s: `${duo(TWOS[at]!)}只有${NEED[k]}不一樣，其他條件都相同。${duo(traps[0]!)}除了${NEED[k]}，${gap(traps[0]!).filter((x) => x !== k).map((x) => NEED[x]).join('和')}也不同，結果不同時說不出原因。` };
};
const leafClaims: Make = (r) => {
  const list = leaves(r);
  if (!list) return null;
  const good = list.map((x) => ofLeaf(x).every(Boolean)), all: Claim[] = TWOS.flatMap((t) => { const [i, j] = t, g = [0, 1, 2].filter((x) => ofLeaf(list[i]!)[x] !== ofLeaf(list[j]!)[x]), ok = g.length === 1 && good[i] !== good[j]; return g.map((k) => ({ t: `比較${duo(t)}，知道需要${NEED[k]}`, ok, why: ok ? `${duo(t)}只有${NEED[k]}不同，一片變藍黑色，一片沒有` : g.length > 1 ? `${duo(t)}的${g.map((x) => NEED[x]).join('、')}都不同，分不出原因` : `${duo(t)}加碘液的結果一樣，看不出差別` })); });
  return oneTrue(r, `${DARK}，再照表放 6 小時，最後加碘液。哪一個結論有根據？`, all, { figure: leafTable(list, true) });
};

export const GRADE7A: readonly Skill[] = [
  { id: 'scope', unitId: 'science-IV-cell', codes: ['Da-IV-1'], name: '顯微鏡的視野', make: levels([zoom, strongest], [centreIt], [fewer]) },
  { id: 'osmosis', unitId: 'science-IV-cell', codes: ['Da-IV-2'], name: '水進出細胞', make: levels([soak], [thickest], [between]) },
  { id: 'cellid', unitId: 'science-IV-cell', codes: ['Da-IV-1', 'Da-IV-2'], name: '由構造認細胞', make: levels([nameCell], [useKey], [cellClaims]) },
  { id: 'enzyme', unitId: 'science-IV-body', codes: ['Db-IV-1'], name: '酵素與溫度', make: levels([best], [tubes], [enzymeClaims]) },
  { id: 'vessel', unitId: 'science-IV-body', codes: ['Db-IV-2'], name: '血液流過器官', make: levels([whichOrgan], [fourOrgans], [pump]) },
  { id: 'starch', unitId: 'science-IV-body', codes: ['Bc-IV-3'], name: '光合作用的實驗', make: levels([makes], [fairLeaf], [leafClaims]) },
];
