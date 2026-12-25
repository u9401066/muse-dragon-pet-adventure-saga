/** 五年級國語的出題句型：字詞、成語、連接詞與推論、標點、修辭、事實與看法，以及讀規定與資料表 */
import type { Draft, Make, Rng, Skill } from './mathgen-core.ts';
import { BLANK, G, cut, glyph, hint, joiner, joins, opposite, quote, some, sound, typo, vanish } from './chinesegen-core.ts';
import { FACT5, IDIOM5, JOIN5, LIKE5, MARK5, PICK5, QUANT5, RHETORIC5, RULE5, SPLIT5, VANISH5 } from './chinesegen-lines.ts';
import { GLYPH5, OPPOSITE5, SOUND5, TYPO5 } from './chinesegen-words.ts';

const [fill5, wrong5, right5, twin5] = glyph(GLYPH5), [read5, same5, odd5, pair5] = sound(SOUND5), [anti5, set5, like5] = opposite(OPPOSITE5), [spot5, mend5, count5] = typo(TYPO5);

// ── 成語 ─────────────────────────────

const idioms = IDIOM5.map((line) => { const [name, hole, mean, scene, no] = cut(line) as [string, string, string, string, string]; return { name, c: hole[0]!, slips: [...hole.slice(2)], mean, scene, no: no.split(',') }; });
const meaning = new Map(idioms.map((x) => [x.name, x.mean]));
const idiomChar: Make = (r) => { const x = r.of(idioms); return { q: `「${x.mean}」，可以用成語「${x.name.replace(x.c, BLANK)}」來說。括號裡是哪一個字？`, a: x.c, w: r.mix(x.slips), s: `成語寫作「${x.name}」，意思是${x.mean}。「${x.slips[0]}」和「${x.c}」容易混淆，不能互換。` }; };
const idiomMean: Make = (r) => {
  const x = r.of(idioms), ask = r.n(0, 1) === 0;
  return ask ? { q: `哪一個成語的意思是「${x.mean}」？`, a: x.name, w: r.mix(x.no), s: `「${x.name}」的意思就是${x.mean}。「${x.no[0]}」是${meaning.get(x.no[0]!)}，意思不同。` }
    : { q: `「${x.name}」是什麼意思？`, a: x.mean, w: r.mix(x.no).map((n) => meaning.get(n)!), s: `「${x.name}」是${x.mean}。「${meaning.get(x.no[0]!)}」說的是「${x.no[0]}」。` };
};
const idiomScene: Make = (r) => { const x = r.of(idioms); return { q: `${x.scene}。用哪一個成語形容這個情形最合適？`, a: x.name, w: r.mix(x.no), s: `「${x.name}」是${x.mean}，和這個情形相合。「${x.no[0]}」是${meaning.get(x.no[0]!)}，在這裡用不上。` }; };

// ── 條件句推論 ─────────────────────────────

const rules = RULE5.map(cut) as [string, string][];
const NEED = [(a: string, b: string) => `只有${a}，才能${b}`, (a: string, b: string) => `除非${a}，否則不能${b}`, (a: string, b: string) => `沒有${a}，就不能${b}`] as const, ENOUGH = [(a: string, b: string) => `只要${a}，就能${b}`, (a: string, b: string) => `${a}的人，都能${b}`] as const;
const says = (r: Rng, need: boolean, a: string, b: string) => r.of(need ? NEED : ENOUGH)(a, b);
const general: Make = (r) => {
  const [a, b] = r.of(rules), need = r.n(0, 1) === 0, out = `沒有${a}的人，一定不能${b}`, inn = `${a}的人，一定能${b}`, w = [need ? inn : out, `沒有${a}的人，反而能${b}`, `${a}的人，一定不能${b}`];
  const said = need ? r.of(NEED.slice(0, 2))(a, b) : ENOUGH[0](a, b);
  return { q: `告示寫著：「${said}。」根據這句話，哪一個說法一定對？`, a: need ? out : inn, w, s: need ? `這句話是說，少了「${a}」就不行；但是做到了，也許還有別的條件，不能說一定可以。` : `這句話是說，做到「${a}」就夠了；沒做到的人，也許還有別的辦法，不能說一定不行。` };
};
const single: Make = (r) => {
  const [a, b] = r.of(rules), who = r.who(), need = r.n(0, 1) === 0, k = r.n(0, 3), has = `${who}已經${a}`, not = `${who}沒有${a}`, can = `${who}能${b}`, cannot = `${who}不能${b}`, unsure = (x: string) => `不能確定${who}${x}`;
  const given = [has, not, can, cannot][k]!, about = k < 2 ? `能不能${b}` : `有沒有${a}`, yes = k < 2 ? `${who}一定能${b}` : `${who}一定已經${a}`, no = k < 2 ? `${who}一定不能${b}` : `${who}一定沒有${a}`;
  const a1 = need ? [unsure(about), no, yes, unsure(about)][k]! : [yes, unsure(about), unsure(about), no][k]!, all = [yes, no, unsure(about)];
  return { q: `規定：「${says(r, need, a, b)}。」現在知道${given}。哪一個說法正確？`, a: a1, w: [...all.filter((x) => x !== a1), `這條規定和${who}沒有關係`],
    s: need ? `「${a}」是少不了的條件：沒有它一定不能，但是有了它也不保證能。${a1.startsWith('不能確定') ? '所以這裡沒辦法確定。' : `所以${a1}。`}` : `做到「${a}」就一定能，可是規定沒說別的辦法行不行。${a1.startsWith('不能確定') ? '所以這裡沒辦法確定。' : `所以${a1}。`}` };
};

// ── 全部、有些、沒有 ─────────────────────────────

const quant = QUANT5.map(cut) as [string, string][], CREW = ['隊員', '村民', '同學', '客人', '船員'];
const twice: Make = (r) => {
  const [p, n] = r.of(quant), who = r.of(CREW), none = r.n(0, 1) === 0, [x, y] = none ? [n, p] : [p, n];
  return { q: `「沒有一個${who}${x}。」這句話的意思和哪一句相同？`, a: `每個${who}都${y}。`, w: [`每個${who}都${x}。`, `有些${who}${x}。`, `只有一個${who}${y}。`], s: `「沒有一個${x}」就是${x}的人一個也沒有，所以每個人都${y}。遇到兩個否定的詞，要一層一層想。` };
};
const notAll: Make = (r) => {
  const [p, n] = r.of(quant), who = r.of(CREW), all = r.n(0, 1) === 0;
  return all ? { q: `「不是每個${who}都${p}。」這句話的意思和哪一句相同？`, a: `至少有一個${who}${n}。`, w: [`每個${who}都${n}。`, `沒有一個${who}${p}。`, `每個${who}都${p}。`], s: `「不是每個都」只表示有人例外，不是全部都${n}。只要有一個人${n}，這句話就成立。` }
    : { q: `「並不是沒有${who}${p}。」這句話的意思和哪一句相同？`, a: `至少有一個${who}${p}。`, w: [`沒有一個${who}${p}。`, `每個${who}都${p}。`, `每個${who}都${n}。`], s: `「不是沒有」就是有，表示至少有一個人${p}；但是不能說成每個人都${p}。` };
};
const except: Make = (r) => {
  const [p, n] = r.of(quant), crew = r.of(CREW), me = r.who(), k = r.n(0, 2), flip = r.n(0, 1) === 0, [x, y] = flip ? [n, p] : [p, n];
  const said = [`除了${me}以外，每個${crew}都${x}。`, `只有${me}一個${crew}${y}。`, `除了${me}以外，沒有一個${crew}${y}。`][k]!, say = (mine: string, rest: string) => `${me}${mine}，其他${crew}都${rest}。`;
  return { q: `「${said}」根據這句話，哪一個說法正確？（${me}也是${crew}）`, a: say(y, x), w: r.mix([say(x, y), say(x, x), say(y, y)]), s: `${k === 1 ? '「只有」把一個人和其他人分開' : '「除了……以外」把一個人排除在外'}：${me}${y}，其他人都${x}。兩邊的情形正好相反。` };
};

// ── 標點 ─────────────────────────────

const uses = MARK5.map((x) => { const [mark, use, text] = cut(x) as [string, string, string]; return { mark, use, text }; }), USE = [...new Set(uses.map((x) => x.use))];
const markUse: Make = (r) => {
  const x = r.of(uses), w = r.mix(USE.filter((u) => u !== x.use));
  return { q: `${x.text}句中的${x.mark}有什麼作用？`, a: x.use, w, s: `這裡的${x.mark}${x.use}。同一種標點可能有好幾種作用，要看前後的意思。` };
};
const WHYMARK: Readonly<Record<string, string>> = { '分號（；）': '前後兩個分句的句型相同、互相對照，中間用分號隔開', '冒號（：）': '後面要說明或列出前面提到的內容，用冒號引出來', '頓號（、）': '把同類的詞語並列在一起，中間用頓號隔開' };
const markPick: Make = (r) => { const [text, a, w] = cut(r.of(PICK5)) as [string, string, string]; return { q: `${quote(text.replace('_', BLANK))}括號裡應該用哪一個標點？`, a, w: r.mix(w.split(',')), s: `${WHYMARK[a]}。填上以後要整句讀一遍，看停頓對不對。` }; };
const markMatch: Make = (r) => {
  const x = r.of(uses), w = r.mix(uses.filter((y) => y.mark === x.mark && y.use !== x.use)).slice(0, 3), rest = x.mark === '引號' ? [] : w;
  return rest.length < 3 ? null : { q: `下面哪一句的${x.mark}，是${x.use}？`, a: x.text, w: rest.map((y) => y.text), s: `這一句的${x.mark}${x.use}。其他三句的${x.mark}，是${[...new Set(rest.map((y) => y.use))].join('，或')}。` };
};

// ── 修辭 ─────────────────────────────

const STYLE = Object.keys(RHETORIC5), TELL: Readonly<Record<string, string>> = { 譬喻: '把一樣東西比作另一樣相似的東西', 擬人: '把不是人的東西寫得像人一樣，會動作、有心情', 誇飾: '把事情說得超過實際，讓人印象深刻', 設問: '自己先提出問題，自己再回答', 排比: '連用三個以上句型相似的句子' };
const which: Make = (r) => { const a = r.of(STYLE), t = r.of(RHETORIC5[a]!); return { q: `「${t}」這句話主要用了哪一種修辭？`, a, w: some(r, STYLE.filter((x) => x !== a), 3), s: `這句話${TELL[a]}，這就是${a}。` }; };
const whose: Make = (r) => { const a = r.of(STYLE), t = r.of(RHETORIC5[a]!); return { q: `下面哪一句用了${a}？`, a: t, w: some(r, STYLE.filter((x) => x !== a), 3).map((x) => r.of(RHETORIC5[x]!)), s: `${a}是${TELL[a]}，「${t}」就是這樣寫的。其他三句用的是別的修辭。` }; };
const likeness: Make = (r) => {
  const yes = r.n(0, 1) === 0, t = r.of(LIKE5.no), [no, tell] = cut(t) as [string, string], good = r.of(LIKE5.yes);
  return yes ? { q: '下面四句都有「像」字，哪一句才是譬喻？', a: good, w: some(r, LIKE5.no, 3).map((x) => cut(x)[0]!), s: `「${good}」把一樣東西比作另一樣不同類的東西，才是譬喻。「像」也可以用來猜測、舉例或說長得相似。` }
    : { q: '下面四句都有「像」字，哪一句「不是」譬喻？', a: no, w: some(r, LIKE5.yes, 3), s: `「${no}」這一句裡，${tell}，沒有拿不同類的東西來比，所以不是譬喻。` };
};

// ── 事實與看法 ─────────────────────────────

const topics = FACT5.map((x) => { const [fact, view] = cut(x) as [string, string]; return { fact: fact.split(','), view: view.split(',') }; });
const factOne: Make = (r) => {
  const x = r.of(topics), ask = r.n(0, 1) === 0, [f, g] = ask ? [x.fact, x.view] : [x.view, x.fact], a = r.of(f);
  return { q: ask ? '下面哪一句說的是可以查證的事實？' : '下面哪一句說的是個人的看法？', a: `${a}。`, w: g.map((t) => `${t}。`), s: ask ? `「${a}」可以量、可以數或查得到。其他三句是感覺或主張，每個人的想法可能不同。` : `「${a}」是感覺或主張，別人可能不同意。其他三句都可以量、可以數或查得到。` };
};
const RING = ['①', '②', '③', '④'];
const factCount: Make = (r) => {
  const x = r.of(topics), k = r.n(1, 3), list = r.mix([...some(r, x.fact, k).map((t) => ({ t, ok: true })), ...some(r, x.view, 4 - k).map((t) => ({ t, ok: false }))]), say = (l: number[]) => l.map((i) => RING[i]).join(''), at = [0, 1, 2, 3], hit = at.filter((i) => list[i]!.ok);
  const near = r.mix([...at.map((i) => (hit.includes(i) ? hit.filter((h) => h !== i) : [...hit, i].sort())), at.filter((i) => !hit.includes(i))]).filter((l) => l.length > 0);
  return { q: `${list.map((y, i) => `${RING[i]}${y.t}。`).join('')}哪幾句是可以查證的事實？`, a: say(hit), w: [...new Set(near.map(say))].filter((t) => t !== say(hit)), s: `${say(hit)}可以量、可以數或查得到。${say(at.filter((i) => !hit.includes(i)))}有「最、應該」這類主張，或是個人的感覺，是看法。` };
};

// ── 讀規定 ─────────────────────────────

const EVENTS = ['夜遊森林', '划船遊湖', '登塔看星', '騎馬越野', '洞穴探險', '山谷健行'];
const entry: Make = (r) => {
  const ev = r.of(EVENTS), low = r.n(7, 9), mid = low + r.n(3, 4), kg = r.n(3, 6), ask = r.n(0, 1) === 0, bag = (over = false) => `背包 ${over ? kg + r.n(1, 3) : r.n(1, kg)} 公斤`, kid = () => r.n(low, mid - 1), old = () => r.n(mid, mid + 6);
  const ok = r.mix([`${kid()} 歲，和爸爸一起來，${bag()}`, `${old()} 歲，自己一個人來，${bag()}`, `${old()} 歲，和爸爸一起來，${bag()}`]), no = r.mix([`${kid()} 歲，自己一個人來，${bag()}`, `${low - r.n(1, 2)} 歲，和爸爸一起來，${bag()}`, `${old()} 歲，自己一個人來，${bag(true)}`]);
  return { q: `${ev}：滿 ${low} 歲才能參加，未滿 ${mid} 歲要有大人陪同，背包不能超過 ${kg} 公斤。下面哪一個人${ask ? '可以' : '不可以'}參加？`, a: ask ? ok[0]! : no[0]!, w: ask ? no : ok, s: `先看有沒有滿 ${low} 歲；${low} 歲到 ${mid - 1} 歲還要有大人陪；最後看背包有沒有超過 ${kg} 公斤。三項都要符合才行。` };
};
const refund: Make = (r) => {
  const ev = r.of(EVENTS), fee = r.n(3, 9) * 20, full = r.n(5, 8), half = r.n(2, 3), n = r.n(2, 4), out = r.n(1, n - 1), k = r.n(0, 2), day = [r.n(full, full + 5), r.n(half, full - 1), r.n(1, half - 1)][k]!, back = [fee, fee / 2, 0][k]! * out, who = r.who();
  return { q: `${ev}每人 ${fee} 元。活動前 ${full} 天以上取消，全部退費；前 ${half} 到 ${full - 1} 天取消，退一半；更晚不退。${who}報名 ${n} 人，活動前 ${day} 天取消其中 ${out} 人，可以退多少元？`, a: `${back} 元`, w: [...new Set([[fee, fee / 2, 0][k]! * n, fee * out, (fee / 2) * out, 0, fee * n, (fee / 2) * n])].filter((x) => x !== back).map((x) => `${x} 元`),
    s: k === 2 ? `活動前 ${day} 天才取消，已經超過期限，不能退費，所以是 0 元。要先看日期，再算錢。` : `活動前 ${day} 天取消，${k ? '可以退一半' : '可以全部退費'}；取消的是 ${out} 人，不是全部 ${n} 人，所以退 ${back} 元。` };
};
const lend: Make = (r) => {
  const base = r.n(10, 15), more = r.n(4, 8), fresh = r.n(5, 8), d = r.n(1, 5), k = r.n(0, 3), who = r.who(), ends = [base + more, base, fresh, fresh][k]!, book = k < 2 ? '一般書' : '新書', wait = k === 1 || k === 3;
  return { q: `書庫規定：一般書借 ${base} 天，可以續借一次，多 ${more} 天；有人預約就不能續借。新書借 ${fresh} 天，不能續借。${who} ${d} 日借了一本${book}，${wait ? '這本書有人預約' : '沒有人預約'}，最晚可以到幾日才還？（借書日的隔天算第 1 天）`, a: `${d + ends} 日`, w: [...new Set([base + more, base, fresh, fresh + more, base + more + 1, base - 1])].filter((x) => x !== ends).map((x) => `${d + x} 日`),
    s: `${k === 0 ? `一般書沒有人預約，可以續借，一共 ${base + more} 天` : k === 1 ? `一般書有人預約，不能續借，只有 ${base} 天` : `新書只能借 ${fresh} 天，不能續借`}，${d} 日加 ${ends} 天是 ${d + ends} 日。` };
};

// ── 讀資料表 ─────────────────────────────

const PLACES = ['東村', '西村', '南村', '北村'], DATA: readonly { x: string; y: string; u: string; v: string; big: string; ask: string }[] = [
  { x: '人口', y: '羊群', u: '人', v: '隻', big: '最多', ask: '更多' }, { x: '水井', y: '果樹', u: '口', v: '棵', big: '最多', ask: '更多' }, { x: '學生', y: '藏書', u: '人', v: '本', big: '最多', ask: '更多' }, { x: '馬車', y: '商店', u: '輛', v: '家', big: '最多', ask: '更多' }, { x: '農夫', y: '工匠', u: '位', v: '位', big: '最多', ask: '更多' },
];
interface Table { d: (typeof DATA)[number]; a: number[]; b: number[]; text: string }
const table = (r: Rng): Table => { const d = r.of(DATA), a = some(r, [12, 15, 18, 24, 27, 30, 36, 42], 4), b = some(r, [14, 20, 26, 32, 38, 45, 50, 56], 4); return { d, a, b, text: `${PLACES.map((p, i) => `${p}：${d.x} ${a[i]} ${d.u}、${d.y} ${b[i]} ${d.v}`).join('；')}。` }; };
const top = (v: readonly number[], n = 0) => v.indexOf([...v].sort((p, q) => q - p)[n]!);
const lookupMost: Make = (r) => {
  const t = table(r), k = r.n(0, 1), v = k ? t.b : t.a, name = k ? t.d.y : t.d.x, n = r.of([0, 1, 3]), i = top(v, n);
  if (top(k ? t.a : t.b, n) === i) return null;
  return { q: `${t.text}哪一村的${name}${['最多', '第二多', '', '最少'][n]}？`, a: PLACES[i]!, w: PLACES.filter((_, j) => j !== i), s: `只比較${name}：${PLACES.map((p, j) => `${p} ${v[j]}`).join('、')}，所以是${PLACES[i]}。不要看成${k ? t.d.x : t.d.y}那一項。` };
};
const lookupSay: Make = (r) => {
  const t = table(r), { d, a, b } = t, all: { say: string; ok: boolean }[] = [], fits = (say: string, ok: boolean) => all.push({ say: `${say}。`, ok });
  for (const [v, name] of [[a, d.x], [b, d.y]] as const) for (const i of [0, 1, 2, 3]) {
    fits(`${PLACES[i]}的${name}最多`, top(v) === i); fits(`${PLACES[i]}的${name}最少`, top(v, 3) === i);
    for (const j of [0, 1, 2, 3]) if (i !== j) fits(`${PLACES[i]}的${name}比${PLACES[j]}多`, v[i]! > v[j]!);
  }
  const want = r.n(0, 1) === 0, x = r.of(all.filter((y) => y.ok === want));
  return { q: `${t.text}下面哪一個說法${want ? '正確' : '錯誤'}？`, a: x.say, w: some(r, all.filter((y) => y.ok !== want), 3).map((y) => y.say), s: `${d.x}從多到少是${[0, 1, 2, 3].map((n) => PLACES[top(a, n)]).join('、')}；${d.y}從多到少是${[0, 1, 2, 3].map((n) => PLACES[top(b, n)]).join('、')}。照這個順序核對就知道了。` };
};
const beyond: Make = (r) => {
  const t = table(r), { d, a, b } = t, i = r.n(0, 3), v = r.n(0, 1) ? { v: b, name: d.y } : { v: a, name: d.x }, m = top(v.v), low = top(v.v, 3), [p, q] = some(r, [0, 1, 2, 3], 2) as [number, number], [hi, lo] = a[p]! > a[q]! ? [p, q] : [q, p];
  const unknown = r.of([`${PLACES[i]}明年的${v.name}會變多`, `${PLACES[m]}的${v.name}最多，是因為土地最大`, `${PLACES[i]}的人覺得${v.name}太少`, `${PLACES[low]}的${v.name}去年比較多`, `${PLACES[i]}的人過得最快樂`]);
  return { q: `${t.text}下面哪一個說法，光看這些資料「不能」確定？`, a: `${unknown}。`, w: [`${PLACES[m]}的${v.name}最多。`, `${PLACES[low]}的${v.name}最少。`, `${PLACES[hi]}的${d.x}比${PLACES[lo]}多。`], s: `資料只寫了現在的數量，沒有說原因、心情，也沒有去年和明年的情形。其他三個說法，比一比數字就能確定。` };
};

// ── 少了什麼 ─────────────────────────────

const KINDS5 = { 標: '標點（像「，」「。」）', m: '量詞（像「頭」「輛」）', n: '否定的字（像「沒」「別」）', p: '表示位置的字（像「前」「後」）' };
const same = joins(JOIN5);
const lostJoin: Make = (r) => {
  const a = r.of([...new Set(same.map((x) => x.a))]), [x, y] = some(r, same.filter((z) => z.a === a), 2) as [(typeof same)[number], (typeof same)[number]], open = (t: string) => t.replaceAll('_', BLANK);
  const [one, two] = a.split('……') as [string, string];
  return { q: `有一組連接詞從兩句話裡不見了：①${open(x.text)}②${open(y.text)}把哪一組補回空格，兩句都說得通？`, a, w: r.mix(x.w), s: `「${a}」表示${hint(a)}。補回來，第一句就是「${x.text.replace('_', one).replace('_', two)}」，前後的關係又清楚了。` };
};
/** 清單的頓號不見了：兩個可以拆開也可以合起來的詞，靠兩條線索決定怎麼斷 */
const splits = SPLIT5.map(cut) as [string, string][];
const lostList: Make = (r): Draft | null => {
  const [x, y] = some(r, splits, 2) as [[string, string], [string, string]], plain = r.of(['蠟燭', '雞蛋', '繩子', '鹽巴', '雨傘']);
  if (new Set([...x, ...y]).size < 4) return null;
  const list = (p: boolean, q: boolean) => [...(p ? [x.join('')] : x), plain, ...(q ? [y.join('')] : y)], first = r.n(0, 1) === 0, a = first ? list(true, false) : list(false, true), whole = first ? x.join('') : y.join('');
  return { q: `頓號全都不見了，購物單變成「${[...x, plain, ...y].join('')}」。已知一共要買 4 樣東西，其中一樣是${whole}。頓號應該怎麼補？`, a: a.join('、'), w: r.mix([list(!first, first), list(true, true), list(false, false)]).map((l) => l.join('、')),
    s: `${whole}是一樣東西，中間不能斷開；一共要有 4 樣，所以另一個詞要分成兩樣。頓號回來以後，買什麼就清楚了：${a.join('、')}。` };
};

export const GRADE5: readonly Skill[] = [
  { id: 'glyph', unitId: 'chinese-III-vocab', codes: ['Ab-III-1'], name: '形近字與同音字', make: G([fill5], [wrong5, right5], [twin5]) },
  { id: 'sound', unitId: 'chinese-III-vocab', codes: ['Ab-III-4'], name: '多音字', make: G([read5], [same5, odd5], [pair5]) },
  { id: 'opposite', unitId: 'chinese-III-vocab', codes: ['Ab-III-5'], name: '相反詞與相近詞', make: G([anti5], [set5], [like5]) },
  { id: 'idiom', unitId: 'chinese-III-vocab', codes: ['Ab-III-5', 'Ab-III-6'], name: '成語', make: G([idiomChar], [idiomMean], [idiomScene]) },
  { id: 'typo', unitId: 'chinese-III-vocab', codes: ['Ab-III-1'], name: '找錯別字', make: G([spot5], [mend5], [count5]) },
  { id: 'joiner', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-2'], name: '連接詞與推論', make: G([joiner(JOIN5)], [general], [single]) },
  { id: 'logic', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-2'], name: '全部、有些、沒有', make: G([twice], [notAll], [except]) },
  { id: 'mark', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-1'], name: '標點符號', make: G([markPick], [markUse], [markMatch]) },
  { id: 'rhetoric', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-4'], name: '修辭', make: G([which], [whose], [likeness]) },
  { id: 'fact', unitId: 'chinese-III-reading', codes: ['Bc-III-1'], name: '事實與看法', make: G([factOne], [factCount], []) },
  { id: 'notice', unitId: 'chinese-III-reading', codes: ['Be-III-2'], name: '讀懂規定', make: G([entry], [refund], [lend]) },
  { id: 'table', unitId: 'chinese-III-reading', codes: ['Bc-III-3'], name: '讀懂資料', make: G([lookupMost], [lookupSay], [beyond]) },
  { id: 'lost', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-1', 'Ac-III-2'], name: '少了什麼', make: G([vanish(VANISH5, KINDS5, '有一種字或標點從這段話裡全部消失了')], [lostJoin], [lostList]) },
];
