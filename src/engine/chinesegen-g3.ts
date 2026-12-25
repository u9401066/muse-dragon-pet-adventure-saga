/** 三年級國語的出題句型：字詞、量詞、連接詞、標點、句型、順序，以及讀告示、時刻表與線索推論 */
import type { Draft, Make, Rng, Skill } from './mathgen-core.ts';
import { BLANK, G, cut, glyph, joiner, opposite, some, sound, typo, vanish } from './chinesegen-core.ts';
import { JOIN3, MARK3, NOASK3, ORDER3, SWAP3, TURN3, VANISH3 } from './chinesegen-lines.ts';
import { GLYPH3, LOOKALIKE3, MEASURE3, OPPOSITE3, RADICAL3, RESIDUE3, SOUND3, TYPO3 } from './chinesegen-words.ts';

const [fill3, wrong3, right3, twin3] = glyph(GLYPH3), [read3, same3, odd3, pair3] = sound(SOUND3), [anti3, set3, like3] = opposite(OPPOSITE3), [spot3, mend3, count3] = typo(TYPO3);

// ── 部首 ─────────────────────────────

const radicals = RADICAL3.map((row) => { const [text, nums] = row.split(':') as [string, string], [c, root, ...parts] = [...text] as [string, string, ...string[]], [rest, all, alt] = nums.split('/').map(Number) as [number, number, number]; return { c, root, parts, rest, all, alt }; });
const SHAPES: Readonly<Record<string, string>> = { 水: '氵', 艸: '艹', 衣: '衤', 示: '礻', 肉: '月' };
/** 部首寫進字裡會變形的，才在解析裡說明 */
const shaped = (c: string, root: string) => { const s = SHAPES[root] ?? (root === '手' && c !== '拿' ? '扌' : root === '心' && '慢快情悟'.includes(c) ? '忄' : root === '火' && c === '熱' ? '灬' : c === '獅' ? '犭' : ''); return s ? `，在這個字裡寫成「${s}」` : ''; };
const looks = LOOKALIKE3.map((row) => { const [part, rest] = row.split(':') as [string, string], [own, odd] = rest.split('/') as [string, string]; return { part, own: [...own], odd: odd.match(/../gu)!.map((x) => [...x] as [string, string]) }; });
const strokes = radicals.filter((x) => x.root !== '艸' && x.alt !== x.rest);

const root: Make = (r) => { const x = r.of(radicals); return { q: `查字典的時候，「${x.c}」要查哪一個部首？`, a: x.root, w: x.parts, s: `「${x.c}」的部首是「${x.root}」${shaped(x.c, x.root)}。「${x.parts[0]}」也是字的一部分，但不是部首。` }; };
const outsider: Make = (r) => {
  const x = r.of(looks), [c, real] = r.of(x.odd);
  return { q: `下面哪一個字的部首「不是」${x.part}？`, a: c, w: some(r, x.own, 3), s: `「${c}」裡面看得到「${x.part}」，部首卻是「${real}」。其他三個字都要查「${x.part}」部。` };
};
const lookup: Make = (r) => {
  const x = r.of(strokes), part = x.parts[0]!, say = (p: string, n: number) => `${p}部，${n} 畫`;
  return { q: `「${x.c}」的部首是哪一個？部首以外還有幾畫？`, a: say(x.root, x.rest), w: [say(part, x.alt), say(x.root, x.all), ...r.mix([say(x.root, x.rest + 1), say(x.root, x.rest - 1)])], s: `「${x.c}」要查「${x.root}」部，部首以外有 ${x.rest} 畫。不是把整個字的 ${x.all} 畫都算進去。` };
};

// ── 量詞 ─────────────────────────────

const things = MEASURE3.map((row) => { const [name, rest] = row.split('=') as [string, string], [ok, no] = rest.split('/').map((x) => x.split(',')) as [string[], string[]]; return { name, ok, no, m: ok[0]! }; });
type Thing = (typeof things)[number];
const owner = (m: string) => things.find((t) => t.m === m)!.name;
const measure: Make = (r) => { const t = r.of(things), w = some(r, t.no, 3); return { q: `「一${BLANK}${t.name}」括號裡應該填哪一個量詞？`, a: t.m, w, s: `要說「一${t.m}${t.name}」。「${w[0]}」是用在別的東西上，例如「一${w[0]}${owner(w[0]!)}」。` }; };
const measures: Make = (r) => {
  const [t, ...rest] = some(r, things, 4) as [Thing, ...Thing[]], ask = r.n(0, 1) === 0, good = (x: Thing) => `一${x.m}${x.name}`, bad = (x: Thing) => `一${r.of(x.no)}${x.name}`;
  return ask ? { q: '下面哪一個詞語的量詞用錯了？', a: bad(t), w: rest.map(good), s: `正確的說法是「${good(t)}」。其他三個的量詞都用對了。` }
    : { q: '下面哪一個詞語的量詞用對了？', a: good(t), w: rest.map(bad), s: `「${good(t)}」正確。其他三個應該說${rest.map((x) => `「${good(x)}」`).join('、')}。` };
};
const twoMeasures: Make = (r) => {
  const [x, y] = some(r, things, 2) as [Thing, Thing], no = (t: Thing) => r.of(t.no);
  if (x.m === y.m || !(x.no.includes(y.m) || y.no.includes(x.m))) return null;
  return { q: `故事裡寫到一${BLANK}${x.name}和一${BLANK}${y.name}。兩個括號依序應該填哪一組量詞？`, a: `${x.m}、${y.m}`, w: [`${y.m}、${x.m}`, ...r.mix([`${x.m}、${no(y)}`, `${no(x)}、${y.m}`, `${no(x)}、${no(y)}`])], s: `要說「一${x.m}${x.name}」和「一${y.m}${y.name}」。順序也要對，填反了就不通。` };
};

// ── 連接詞 ─────────────────────────────

const turns = TURN3.map((row) => { const [when, so, but] = cut(row) as [string, string, string]; return { when, so: so.split(','), but: but.split(',') }; });
const turn: Make = (r) => {
  const x = r.of(turns), so = r.n(0, 1) === 0, end = r.of(so ? x.so : x.but);
  return { q: `「${BLANK}${x.when}，${BLANK}${end}。」兩個括號依序應該填哪一組？`, a: so ? '因為……所以' : '雖然……但是', w: so ? ['雖然……但是', ...some(r, ['即使……也', '與其……不如', '寧可……也不'], 2)] : ['因為……所以', '與其……不如', '寧可……也不'],
    s: so ? `「${x.when}」是原因，「${end}」是它帶來的結果，所以用「因為……所以」。「雖然……但是」要接想不到的結果。` : `照理說不會這樣，結果卻是「${end}」，前後相反，所以用「雖然……但是」。「因為……所以」要接合理的結果。` };
};
const follow: Make = (r) => {
  const x = r.of(turns), so = r.n(0, 1) === 0, a = r.of(so ? x.so : x.but);
  return { q: `「${so ? '因為' : '雖然'}${x.when}，${so ? '所以' : '但是'}${BLANK}。」括號裡接哪一句最合理？`, a, w: r.mix(so ? x.but : x.so), s: so ? `「所以」後面要接「${x.when}」帶來的結果。其他三句正好相反，要用「雖然……但是」才接得上。` : `「但是」後面要接和「${x.when}」相反、讓人想不到的事。其他三句是自然的結果，要用「因為……所以」才接得上。` };
};

// ── 把字句、被字句 ─────────────────────────────

const acts = SWAP3.map((row) => { const [who, verb, what] = cut(row) as [string, string, string]; return { who, verb, what }; });
type Act = (typeof acts)[number];
const FORMS = [(a: Act) => `${a.who}${a.verb}了${a.what}。`, (a: Act) => `${a.who}把${a.what}${a.verb}了。`, (a: Act) => `${a.what}被${a.who}${a.verb}了。`] as const;
const flip = (a: Act): Act => ({ who: a.what, verb: a.verb, what: a.who });
const why = (a: Act) => `${a.verb}的是${a.what}，動手的是${a.who}`;
const alike: Make = (r) => { const x = r.of(acts), [f, g] = some(r, FORMS, 2) as [(a: Act) => string, (a: Act) => string]; return { q: `「${f(x)}」下面哪一句的意思和它相同？`, a: g(x), w: r.mix(FORMS.map((h) => h(flip(x)))), s: `「${f(x)}」說的是：做這件事的是${x.who}，承受的是${x.what}。「把」的前面是做事的，「被」的前面是承受的。` }; };
const stray: Make = (r) => { const x = r.of(acts), y = r.n(0, 1) === 0 ? x : flip(x); return { q: '下面哪一句的意思和其他三句不同？', a: r.of(FORMS)(flip(y)), w: FORMS.map((h) => h(y)), s: `其他三句都是${y.who}做的，承受的是${y.what}；只有這一句反過來了。看清楚「把」和「被」的前面是誰。` }; };
const notYet: Make = (r) => {
  const x = r.of(acts), near = r.n(0, 1) === 0;
  return { q: near ? `「${x.who}差一點把${x.what}${x.verb}。」下面哪一句說得對？` : `「${x.who}沒有把${x.what}${x.verb}。」下面哪一句的意思和它相同？`, a: `${x.what}沒有被${x.who}${x.verb}。`,
    w: r.mix([`${x.what}被${x.who}${x.verb}了。`, near ? `${x.who}把${x.what}${x.verb}了。` : `${x.who}沒有被${x.what}${x.verb}。`, `${x.what}沒有把${x.who}${x.verb}。`]), s: `${near ? '「差一點」表示快要發生，最後並沒有發生' : '「沒有」表示這件事沒有發生'}。換成「被」的時候，承受的「${x.what}」要放在前面。` };
};

// ── 標點 ─────────────────────────────

const NAME: Readonly<Record<string, string>> = { '？': '問號', '！': '驚嘆號', '。': '句號', '、': '頓號', '：': '冒號', '；': '分號' };
const full = (m: string) => `${NAME[m]}（${m}）`;
const mark: Make = (r) => {
  const kind = r.of(['ask', 'shout', 'tell', 'list', 'colon'] as const);
  if (kind === 'list') { const t = r.of(MARK3.list); return { q: `「${t.replace('_', BLANK)}」括號裡應該用哪一個標點？`, a: full('、'), w: ['。', '：', '？'].map(full), s: '把同一類的東西一個一個列出來，中間用頓號（、）隔開。一句話還沒說完，不能用句號。' }; }
  if (kind === 'colon') { const [who, say] = cut(r.of(MARK3.askBy)) as [string, string]; return { q: `${who}${BLANK}「${say}？」括號裡應該用哪一個標點？`, a: full('：'), w: ['、', '。', '？'].map(full), s: '後面要引出別人說的話，先用冒號（：），再用引號把話框起來。' }; }
  const t = r.of(MARK3[kind]), m = kind === 'ask' ? '？' : kind === 'shout' ? '！' : '。';
  return { q: `「${t}${BLANK}」句子最後應該用哪一個標點？`, a: full(m), w: (kind === 'ask' ? ['。', '：', '、'] : kind === 'shout' ? ['？', '、', '：'] : ['、', '：', '；']).map(full),
    s: kind === 'ask' ? '這句話在問問題，等人回答，所以用問號（？）。只是說一件事才用句號。' : kind === 'shout' ? '這句話的語氣很強，表示驚訝、高興或著急，所以用驚嘆號（！）。它不是在問問題。' : '這句話把一件事說完了，用句號（。）。頓號、冒號和分號的後面，都還有話要說。' };
};
/** 說的話、列出來的東西：正確的兩個標點 */
function speech(r: Rng): { show: (a: string, b: string) => string; a: string; b: string; why: string } {
  const k = r.of(['ask', 'shout', 'list', 'listAsk'] as const);
  if (k === 'ask' || k === 'shout') { const [who, say] = cut(r.of(k === 'ask' ? MARK3.askBy : MARK3.shoutBy)) as [string, string]; return { show: (a, b) => `${who}${a}「${say}${b}」`, a: '：', b: k === 'ask' ? '？' : '！', why: `引出說的話要先用冒號；${k === 'ask' ? '話裡在問問題，最後用問號' : '話裡的語氣很強，最後用驚嘆號'}` }; }
  const t = k === 'list' ? r.of(MARK3.list).replace(/。$/, '_') : r.of(MARK3.listAsk), [x, y] = t.split('_') as [string, string];
  return { show: (a, b) => `${x}${a}${y}${b}`, a: '、', b: k === 'list' ? '。' : '？', why: `同一類的東西中間用頓號隔開；${k === 'list' ? '整句話說完了，最後用句號' : '這句話在問人，最後用問號'}` };
}
const slips = (r: Rng, a: string, b: string): [string, string][] => {
  const first = a === '：' ? ['、', '。'] : ['。', '：'], last = b === '？' ? ['。', '！'] : b === '！' ? ['？', '、'] : ['：', '、'];
  return [[a, r.of(last)], [r.of(first), b], [r.of(first), r.of(last)]];
};
/** 「農場養了牛、羊和雞？」也可能真的在問人，所以句號的題目不拿問號當錯誤選項 */
const twoMarks: Make = (r) => { const x = speech(r), say = (a: string, b: string) => `${NAME[a]}和${NAME[b]}`; return { q: `${x.show(BLANK, BLANK)}兩個括號依序應該用什麼標點？`, a: say(x.a, x.b), w: slips(r, x.a, x.b).map(([a, b]) => say(a, b)), s: `${x.why}。` }; };
const punctuated: Make = (r) => { const x = speech(r); return { q: '下面哪一句的標點完全正確？', a: x.show(x.a, x.b), w: slips(r, x.a, x.b).map(([a, b]) => x.show(a, b)), s: `${x.why}。兩個地方都要對才行。` }; };

// ── 句子順序 ─────────────────────────────

const orders = ORDER3.map(cut), NTH = ['第一件', '第二件', '第三件', '最後一件'], RING = ['①', '②', '③', '④'];
const nth = (which: readonly number[]): Make => (r) => { const x = r.of(orders), i = r.of(which); return { q: `把這四件事照先後排好，${NTH[i]}是哪一件？`, a: x[i]!, w: x.filter((_, k) => k !== i), s: `正確的先後是：${x.join('→')}。要有前一件，後一件才會發生。` }; };
const arrangeAll: Make = (r) => {
  const x = r.of(orders), at = r.mix([0, 1, 2, 3]), seq = [0, 1, 2, 3].map((i) => at.indexOf(i)), say = (list: number[]) => list.map((i) => RING[i]).join('');
  const swap = (i: number, k: number) => { const s = [...seq]; [s[i], s[k]] = [s[k]!, s[i]!]; return say(s); };
  if (at.every((v, i) => v === i)) return null;
  return { q: `${at.map((v, i) => `${RING[i]}${x[v]}`).join('')}。照先後應該怎麼排？`, a: say(seq), w: r.mix([swap(0, 1), swap(1, 2), swap(2, 3), swap(0, 3)]), s: `正確的先後是：${x.join('→')}。先找出最早發生的一件，再一件一件接下去。` };
};

// ── 讀告示 ─────────────────────────────

const WEEK = ['一', '二', '三', '四', '五', '六', '日'].map((d) => `星期${d}`);
const at = (h: number) => (h < 12 ? `上午 ${h} 時` : h === 12 ? '中午 12 時' : `下午 ${h - 12} 時`);
const STALLS: readonly [string, readonly string[]][] = [['水果攤', ['蘋果', '梨子', '葡萄', '桃子', '李子']], ['麵包店', ['圓麵包', '長麵包', '果醬派', '鹹餅', '肉派']], ['布店', ['手帕', '圍巾', '襪子', '頭巾', '手套']], ['雜貨攤', ['蠟燭', '繩子', '木碗', '梳子', '釦子']]];
const price: Make = (r) => {
  const [shop, goods] = r.of(STALLS), names = some(r, goods, 4), costs = some(r, [8, 12, 15, 18, 20, 24, 27, 30, 35, 42, 45], 4), k = r.n(0, 3), rank = [0, 1, 2, 3].sort((a, b) => costs[a]! - costs[b]!), by = (i: number) => names[rank[i]!]!, cost = (i: number) => costs[rank[i]!]!;
  const ask = [`哪一種最貴？`, `哪一種最便宜？`, `哪一種比${by(1)}貴，又比${by(3)}便宜？`, `只帶 ${r.n(cost(0) + 1, cost(1) - 1)} 元，買得起哪一種？`][k]!, a = by([3, 0, 2, 0][k]!);
  return { q: `${shop}價目表：${names.map((n, i) => `${n} ${costs[i]} 元`).join('、')}。${ask}`, a, w: names.filter((n) => n !== a), s: `照價錢從便宜到貴排：${rank.map((i) => `${names[i]} ${costs[i]} 元`).join('、')}，所以是${a}。要把四種都看完再比。` };
};
const PLACES = ['書庫', '澡堂', '麵包店', '花園', '鐘塔', '陶器店'];
const opening = (early: boolean): Make => (r) => {
  const place = r.of(PLACES), from = r.n(7, 10), to = r.n(15, 18), off = r.n(0, 6), days = some(r, WEEK.map((_, i) => i).filter((i) => i !== off), 5), short = days[0]!, till = to - r.n(2, 3), ask = r.n(0, 1) === 0, when = (d: number, h: number) => `${WEEK[d]}${at(h)}`;
  const last = (d: number) => (early && d === short ? till : to), inside = (d: number) => when(d, r.n(from + 1, last(d) - 1));
  const shut = [when(off, r.n(from + 1, to - 1)), early ? when(short, r.n(till, to - 1) === till ? till + 1 : to - 1) : when(days[1]!, from - 1), when(days[2]!, to + 1)], open = days.slice(1, 4).map(inside);
  if (early && till + 1 > to - 1) return null;
  return { q: `${place}告示：${at(from)}開門，${at(to)}關門，${early ? `${WEEK[short]}提早到${at(till)}關門，` : ''}${WEEK[off]}休息。什麼時候去，門是${ask ? '開' : '關'}著的？`,
    a: ask ? (early ? inside(short) : inside(days[0]!)) : r.of(shut.slice(0, early ? 2 : 3)), w: ask ? shut : open, s: `${WEEK[off]}整天休息，${early ? `${WEEK[short]}只開到${at(till)}，` : ''}其他日子從${at(from)}開到${at(to)}。要先看星期幾，再看時間。` };
};
/** 規定與守規定的人：每個錯的人只違反其中一條 */
const RULES: readonly { head: (n: number, d: number) => string; ok: (n: number, d: number, r: Rng) => string; no: (n: number, d: number, r: Rng) => string[]; why: (n: number, d: number) => string }[] = [
  { head: (n, d) => `借書規定：每人最多借 ${n} 本，${d} 天內要還，不能在書上寫字。`, ok: (n, d, r) => `借 ${r.n(1, n)} 本，第 ${r.n(2, d)} 天還，書很乾淨`, no: (n, d, r) => [`借 ${n + r.n(1, 3)} 本，第 ${r.n(2, d)} 天還，書很乾淨`, `借 ${r.n(1, n)} 本，第 ${d + r.n(1, 4)} 天還，書很乾淨`, `借 ${r.n(1, n)} 本，第 ${r.n(2, d)} 天還，書上寫了字`], why: (n, d) => `最多 ${n} 本、${d} 天內還、不能寫字` },
  { head: (n, d) => `划船比賽：${n + 5} 歲以上，會游泳，找到 ${d % 4 + 1} 個同伴才能報名。`, ok: (n, d, r) => `${n + 5 + r.n(0, 4)} 歲，會游泳，有 ${d % 4 + 1} 個同伴`, no: (n, d, r) => [`${n + 5 - r.n(1, 2)} 歲，會游泳，有 ${d % 4 + 1} 個同伴`, `${n + 5 + r.n(0, 4)} 歲，不會游泳，有 ${d % 4 + 1} 個同伴`, `${n + 5 + r.n(0, 4)} 歲，會游泳，沒有同伴`], why: (n, d) => `要滿 ${n + 5} 歲、會游泳、有 ${d % 4 + 1} 個同伴` },
  { head: (n, d) => `工坊規定：一次用 ${n} 樣工具，${d % 5 + 1} 小時內做完，離開前要掃地。`.replace('一次用', '一次最多用'), ok: (n, d, r) => `用 ${r.n(1, n)} 樣工具，做 ${r.n(1, d % 5 + 1)} 小時，掃好地`, no: (n, d, r) => [`用 ${n + r.n(1, 3)} 樣工具，做 ${r.n(1, d % 5 + 1)} 小時，掃好地`, `用 ${r.n(1, n)} 樣工具，做 ${d % 5 + 1 + r.n(1, 3)} 小時，掃好地`, `用 ${r.n(1, n)} 樣工具，做 ${r.n(1, d % 5 + 1)} 小時，沒掃地`], why: (n, d) => `最多 ${n} 樣工具、${d % 5 + 1} 小時內、要掃地` },
];
const follows: Make = (r) => { const x = r.of(RULES), n = r.n(2, 5), d = r.n(7, 20); return { q: `${x.head(n, d)}哪一個人完全符合規定？`, a: x.ok(n, d, r), w: x.no(n, d, r), s: `三個條件都要做到：${x.why(n, d)}。其他三個人各有一項不符合。` }; };

// ── 時刻表與工作表 ─────────────────────────────

const RIDES = ['馬車發車時刻', '木偶戲開演時刻', '鐘塔參觀時刻', '小船遊湖時刻'], JOBS = ['洗衣', '烤麵包', '補漁網', '磨刀', '採果子', '掃院子', '餵馬', '修屋頂', '晒草'].map((x) => x.replace('晒', '晒'));
const times = (r: Rng): number[] | null => { const t = some(r, [8, 9, 10, 11, 13, 14, 15, 16, 17], 4).sort((a, b) => a - b); return t.some((h, i) => i > 0 && h - t[i - 1]! < 2) ? null : t; };
const nextOne: Make = (r) => {
  const t = times(r), who = r.who(), name = r.of(RIDES);
  if (!t) return null;
  const i = r.n(0, 3), now = i === 0 ? t[0]! - 1 : r.n(t[i - 1]! + 1, t[i]! - 1);
  return { q: `${name}：${t.map(at).join('、')}。${who}${at(now)}到，最早可以趕上哪一場？`.replace(/場？$/, name.includes('戲') || name.includes('塔') ? '場？' : '班？'), a: at(t[i]!), w: t.filter((_, k) => k !== i).map(at), s: `${at(now)}以後，最近的是${at(t[i]!)}。${i > 0 ? `${at(t[i - 1]!)}已經過了，趕不上。` : '不用等到後面幾班。'}` };
};
const jobs: Make = (r) => {
  const list = some(r, JOBS, 5), start = r.n(0, 2), day = (i: number) => WEEK[start + i]!, step = r.of([1, 2, -1, -2]), i = r.n(Math.max(0, -step), Math.min(4, 4 - step)), word = { 1: '隔天', 2: '兩天後', [-1]: '前一天', [-2]: '兩天前' }[step]!;
  const a = list[i + step]!, w = [list[i - step], list[i + Math.sign(step) * (Math.abs(step) === 1 ? 2 : 1)], ...r.mix(list)].filter((x): x is string => !!x && x !== a && x !== list[i]);
  return { q: `工作表：${list.map((x, k) => `${day(k)}${x}`).join('、')}。${list[i]}的${word}要做什麼？`, a, w, s: `${list[i]}是${day(i)}，${word}是${day(i + step)}，要${a}。先找到「${list[i]}」，再往${step > 0 ? '後' : '前'}數。` };
};
const latest: Make = (r) => {
  const t = times(r), go = r.n(1, 2), i = r.n(0, 2);
  if (!t) return null;
  const due = t[i]! + go + 1;
  if (due <= t[i]! + go || t[i + 1]! + go <= due || due > 18) return null;
  return { q: `馬車${t.map(at).join('、')}發車，車程 ${go} 小時。${at(due)}以前要到，最晚坐哪班？`, a: at(t[i]!), w: t.filter((_, k) => k !== i).map(at), s: `${at(t[i]!)}的車，${at(t[i]! + go)}到，來得及；下一班${at(t[i + 1]!)}，要${at(t[i + 1]! + go)}才到，太晚了。要加上路上的時間。` };
};

// ── 線索推論 ─────────────────────────────

const SCALES: readonly { more: string; less: string; top: string; low: string; rank: (n: string) => string }[] = [
  { more: '早到', less: '晚到', top: '最早到', low: '最晚到', rank: (n) => `第${n}個到` }, { more: '高', less: '矮', top: '最高', low: '最矮', rank: (n) => `第${n}高` },
  { more: '重', less: '輕', top: '最重', low: '最輕', rank: (n) => `第${n}重` }, { more: '跑得快', less: '跑得慢', top: '跑得最快', low: '跑得最慢', rank: (n) => `跑第${n}名` },
];
const chain = (mixed: boolean, middle: boolean): Make => (r) => {
  const p = r.people(4), x = r.of(SCALES), one = r.n(0, 1), clues = r.mix([0, 1, 2]).map((i) => ((mixed ? r.n(0, 1) : one) ? `${p[i]}比${p[i + 1]}${x.more}` : `${p[i + 1]}比${p[i]}${x.less}`)), i = middle ? r.n(1, 2) : r.of([0, 3]);
  return { q: `${clues.join('，')}。誰${i === 0 ? x.top : i === 3 ? x.low : x.rank(['一', '二', '三'][i]!)}？`, a: p[i]!, w: p.filter((_, k) => k !== i), s: `把線索接起來，從「${x.top}」排到「${x.low}」是：${p.join('、')}，所以是${p[i]}。先說到的人不一定排在前面。` };
};
const PERMS = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].flatMap((c) => [0, 1, 2, 3].map((d) => [a, b, c, d])))).filter((x) => new Set(x).size === 4);
/** 排成一排：線索剛好只留下一種排法才出題。seat[人] = 從左數的位置 */
const row: Make = (r) => {
  const p = r.people(4), seat = r.of(PERMS), all: { say: string; ok: (s: number[]) => boolean }[] = [];
  for (const i of [0, 1, 2, 3]) {
    const me = seat[i]!;
    if (me === 0 || me === 3) all.push({ say: `${p[i]}在最${me ? '右' : '左'}邊`, ok: (s) => s[i] === me });
    else all.push({ say: `${p[i]}不在兩端`, ok: (s) => s[i] === 1 || s[i] === 2 });
    for (const k of [0, 1, 2, 3]) if (seat[k] === me + 1) { all.push({ say: `${p[i]}緊靠在${p[k]}的左邊`, ok: (s) => s[k] === s[i]! + 1 }); all.push({ say: `${p[k]}緊靠在${p[i]}的右邊`, ok: (s) => s[k] === s[i]! + 1 }); }
  }
  const three = some(r, all, 3), left = (list: typeof all) => PERMS.filter((s) => list.every((c) => c.ok(s))).length;
  if (left(three) !== 1 || three.some((c) => left(three.filter((x) => x !== c)) === 1)) return null;
  const ask = r.n(0, 3), a = p[seat.indexOf(ask)]!;
  return { q: `四個人排成一排：${three.map((c) => c.say).join('，')}。從左邊數來第${'一二三四'[ask]}個是誰？`, a, w: p.filter((x) => x !== a), s: `從左到右是：${[0, 1, 2, 3].map((n) => p[seat.indexOf(n)]).join('、')}。先放位置最確定的人，再放和他相鄰的人。` };
};

// ── 少了什麼 ─────────────────────────────

const KINDS3 = { 標: '標點（像「，」「。」）', m: '量詞（像「個」「隻」）', v: '動詞（像「跑」「看」）', c: '顏色（像「粉紅」「橘」）' };
const residues = RESIDUE3.map((line) => { const [part, words] = line.split('=') as [string, string]; return { part, words: words.split(',').map((w) => ({ full: w.replace(/\[(.)\|.\]/g, '$1'), left: w.replace(/\[.\|(.)\]/g, '$1') })) }; });
const lostRoot: Make = (r): Draft => {
  const x = r.of(residues), three = some(r, x.words, 3);
  return { q: `有一個部首不見了，留下這些怪詞：${three.map((w) => `「${w.left}」`).join('')}補回哪個部首，三個詞都會恢復？`, a: x.part, w: some(r, residues.filter((y) => y !== x), 3).map((y) => y.part), s: `補上「${x.part}」，就變回${three.map((w) => `「${w.full}」`).join('、')}。換成別的部首，沒辦法讓三個詞都恢復。` };
};
const lostAsk: Make = (r) => {
  const ask = r.n(0, 1) === 0, [x, y] = ask ? [NOASK3.bare, NOASK3.asked] : [NOASK3.asked, NOASK3.bare], a = r.of(x);
  return { q: ask ? '問號全都不見了。下面哪一句，會分不清是在問人，還是在說一件事？' : '問號全都不見了。下面哪一句，還是看得出是在問人？', a, w: some(r, y, 3),
    s: ask ? `「${a}」沒有「誰、嗎、哪裡」這類問人的字，少了問號就分不清了。問號一回來，寫成「${a}？」，就知道是在問人。` : `「${a}」裡面有問人的字，少了問號也看得出來。其他三句要等問號回來，才知道是在問人。` };
};

export const GRADE3: readonly Skill[] = [
  { id: 'glyph', unitId: 'chinese-II-words', codes: ['Ab-II-1'], name: '形近字與同音字', make: G([fill3], [wrong3, right3], [twin3]) },
  { id: 'sound', unitId: 'chinese-II-words', codes: ['Ab-II-4'], name: '多音字', make: G([read3], [same3, odd3], [pair3]) },
  { id: 'radical', unitId: 'chinese-II-words', codes: ['Ab-II-1'], name: '部首與查字典', make: G([root], [outsider], [lookup]) },
  { id: 'measure', unitId: 'chinese-II-measure', codes: ['Ab-II-9'], name: '量詞', make: G([measure], [measures], [twoMeasures]) },
  { id: 'opposite', unitId: 'chinese-II-words', codes: ['Ab-II-5'], name: '相反詞與相近詞', make: G([anti3], [set3], [like3]) },
  { id: 'typo', unitId: 'chinese-II-words', codes: ['Ab-II-1'], name: '找錯別字', make: G([spot3], [mend3], [count3]) },
  { id: 'joiner', unitId: 'chinese-II-measure', codes: ['Ac-II-2'], name: '連接詞', make: G([turn], [follow], [joiner(JOIN3)]) },
  { id: 'swap', unitId: 'chinese-II-measure', codes: ['Ac-II-2'], name: '把字句與被字句', make: G([alike], [stray], [notYet]) },
  { id: 'mark', unitId: 'chinese-II-measure', codes: ['Ac-II-1'], name: '標點符號', make: G([mark], [twoMarks], [punctuated]) },
  { id: 'order', unitId: 'chinese-II-reading', codes: ['Ba-II-1'], name: '事情的先後', make: G([nth([0, 3])], [nth([1, 2])], [arrangeAll]) },
  { id: 'notice', unitId: 'chinese-II-reading', codes: ['Be-II-4'], name: '讀懂告示', make: G([price], [opening(false)], [opening(true), follows]) },
  { id: 'timetable', unitId: 'chinese-II-reading', codes: ['Bc-II-3'], name: '讀懂時刻表', make: G([nextOne], [jobs], [latest]) },
  { id: 'clue', unitId: 'chinese-II-reading', codes: ['Ad-II-2'], name: '接起線索', make: G([chain(false, false)], [chain(true, true)], [row]) },
  { id: 'lost', unitId: 'chinese-II-measure', codes: ['Ac-II-1', 'Ac-II-2', 'Ab-II-1'], name: '少了什麼', make: G([vanish(VANISH3, KINDS3, '有一種東西從這段話裡全部消失了')], [lostRoot], [lostAsk]) },
];
