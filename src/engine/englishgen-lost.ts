/** 「少了什麼」：一個小東西從句子裡消失，看中文句意推回少了什麼、該補在哪裡。每一句只少一樣，其他都對 */
import { draft, G, other, type Makes } from './englishgen-core.ts';
import { ACTS, an, cap, COUNT3, DAYS, MONTHS, names, PEOPLE, plural, say, type Act, type Noun, type Subject } from './englishgen-words.ts';
import type { Make, Rng } from './mathgen-core.ts';

/** broken 是少了東西的句子，whole 是補回來的句子 */
interface Gap { broken: string; whole: string; zh: string; fix: string; bad: string[]; why: string }
type Loss = (r: Rng) => Gap;
interface Kind { label: string; loss: Loss; not?: string[] }

const after = (word: string, x: string): string => `${word} 後面補上 ${x}`;
const front = (x: string): string => `句子最前面補上 ${x}`;
const end = (x: string): string => `句子最後補上 ${x}`;
const upper = (word: string): string => `${word} 的開頭改成大寫`;

const BE = { I: 'am', s: 'is', p: 'are' } as const;
const last = (text: string): string => text.split(' ').at(-1)!;
const one = (text: string): string => PEOPLE.find((p) => p.en === text)!.zh;
const FEEL = [['happy', '開心'], ['sad', '難過'], ['tired', '累'], ['hungry', '餓'], ['thirsty', '口渴'], ['angry', '生氣']] as const;
const EASY: readonly Noun[] = COUNT3.filter((n) => plural(n.en) === `${n.en}s` && !['boy', 'door', 'girl', 'star', 'tree', 'bed', 'elephant', 'bear', 'monkey', 'ant'].includes(n.en));
/** 可以說「我的」「新的」「你的是什麼顏色」的東西 */
const OWN: readonly Noun[] = EASY.filter((n) => /^(book|pen|pencil|eraser|ruler|notebook|marker|bag|cup|key|chair|desk|ball|doll|kite|robot|car|bike|hat|umbrella)$/.test(n.en));
const PETS = [['dogs', '狗'], ['cats', '貓'], ['rabbits', '兔子'], ['apples', '蘋果'], ['bananas', '香蕉'], ['lemons', '檸檬'], ['birds', '鳥'], ['cookies', '餅乾']] as const;
const MANY = PEOPLE.filter((p) => ['I', 'You', 'We', 'They', 'My parents', 'The students'].includes(p.en));

// ── 三年級 ────────────────────────────

const plurals: Loss = (r) => {
  const s = r.of(MANY), n = r.of(EASY), k = r.n(2, 10), whole = `${s.en} have ${say(k)} ${plural(n.en)}.`;
  return { whole, broken: `${s.en} have ${say(k)} ${n.en}.`, zh: `${s.zh}有${k === 2 ? '兩' : ` ${k} `}${n.m}${n.zh}。`, fix: after(n.en, 's'), bad: [after('have', 's'), after(say(k), 's'), after(n.en, 'a')], why: `${n.zh}不只一${n.m}，${n.en} 後面要有 s` };
};
const beVerb: Loss = (r) => {
  const s = r.of(PEOPLE), [en, zh] = r.of(FEEL), be = BE[s.n], [x, y] = ['am', 'is', 'are'].filter((b) => b !== be) as [string, string];
  return { whole: `${s.en} ${be} ${en}.`, broken: `${s.en} ${en}.`, zh: `${s.zh}很${zh}。`, fix: after(s.en, be), bad: [after(s.en, x), after(s.en, y), after(en, be)], why: `中文說「很${zh}」就夠了，英文還要有 ${be}；主詞是 ${s.en}，不能用 ${x} 或 ${y}` };
};
/** 把一句話裡該大寫的一個字改成小寫 */
const lower = (r: Rng, whole: string, zh: string, word: string, plain: string[], why: string): Gap => ({ whole, broken: whole.replace(new RegExp(`\\b${word}\\b`), word.toLowerCase()), zh, fix: upper(word.toLowerCase()), bad: r.mix(plain).slice(0, 3).map(upper), why });
const capital: Loss = (r) => {
  const [n] = names(r.mix, 1) as [string], i = r.n(0, 6), d = DAYS[i]!, g = r.of(OWN), day = `星期${'日一二三四五六'[i]}`;
  return r.of([
    () => lower(r, `This is my ${g.en}.`, `這是我的${g.zh}。`, 'This', ['is', 'my', g.en], '句子的第一個字母要大寫'),
    () => lower(r, `The ${g.en} is new.`, `那${g.m}${g.zh}是新的。`, 'The', [g.en, 'is', 'new'], '句子的第一個字母要大寫'),
    () => lower(r, `My new friend is ${n}.`, `我的新朋友是 ${n}。`, n, ['new', 'friend', 'is'], `${n} 是人名，要大寫`),
    () => lower(r, `This is my friend ${n}.`, `這是我的朋友 ${n}。`, n, ['is', 'my', 'friend'], `${n} 是人名，要大寫`),
    () => lower(r, `Today is a sunny ${d}.`, `今天是晴朗的${day}。`, d, ['is', 'a', 'sunny'], `${d} 是星期的名稱，要大寫`),
  ])();
};
const notBe: Loss = (r) => {
  if (r.n(0, 1)) { const s = r.of(PEOPLE), [en, zh] = r.of(FEEL), be = BE[s.n]; return { whole: `${s.en} ${be} not ${en}.`, broken: `${s.en} ${be} ${en}.`, zh: `${s.zh}不${zh}。`, fix: after(be, 'not'), bad: [after(s.en, 'not'), after(en, 'not'), after(s.en, "don't")], why: `少了 not，意思就相反了：句子說「很${zh}」，中文卻說「不${zh}」。not 要放在 ${be} 的後面` }; }
  const s = r.of(MANY), [en, zh] = r.of(PETS);
  return { whole: `${s.en} don't like ${en}.`, broken: `${s.en} like ${en}.`, zh: `${s.zh}不喜歡${zh}。`, fix: after(s.en, "don't"), bad: [after(s.en, 'not'), after('like', "don't"), after(en, "don't")], why: "少了 don't，意思就相反了：句子說「喜歡」，中文卻說「不喜歡」。don't 要放在 like 的前面" };
};
const article: Loss = (r) => {
  const n = r.of(COUNT3.filter((x) => !['sheep', 'door', 'star'].includes(x.en))), s = r.of(MANY), a = an(n.en).split(' ')[0]!, w = a === 'an' ? 'a' : 'an', what = r.n(0, 1) === 1 || /^(boy|girl|baby|bus|bear|elephant|tree|monkey)$/.test(n.en);
  const [head, zh, verb] = what ? [['This is', '這是', 'is'], ['That is', '那是', 'is']][r.n(0, 1)]! as [string, string, string] : [`${s.en} have`, `${s.zh}有`, 'have'];
  return { whole: `${head} ${a} ${n.en}.`, broken: `${head} ${n.en}.`, zh: `${zh}一${n.m}${n.zh}。`, fix: after(verb, a), bad: [after(verb, w), after(n.en, a), after(head.split(' ')[0]!, a)], why: `一${n.m}${n.zh}，${n.en} 前面要有 ${a}。${n.en} 的開頭${a === 'an' ? '是' : '不是'}母音，不用 ${w}` };
};
const mark: Loss = (r) => {
  const g = r.of(EASY), o = r.of(OWN), [n] = names(r.mix, 1) as [string], ask = r.n(0, 1) === 1;
  const [text, zh, mid] = ask ? r.of([[`Is this your ${o.en}`, `這是你的${o.zh}嗎？`, 'this'], [`Do you like ${plural(g.en)}`, `你喜歡${g.zh}嗎？`, 'like'], [`Where is my ${o.en}`, `我的${o.zh}在哪裡？`, 'is'], [`Can ${n} swim`, `${n} 會游泳嗎？`, n]] as const) : r.of([[`This is my ${o.en}`, `這是我的${o.zh}。`, 'is'], [`We like ${plural(g.en)}`, `我們喜歡${g.zh}。`, 'We'], [`${n} can swim`, `${n} 會游泳。`, 'can']] as const);
  const [x, w] = ask ? ['?', '.'] : ['.', '?'];
  return { whole: `${text}${x}`, broken: text, zh, fix: end(x), bad: [end(w), end(','), after(mid, x)], why: ask ? '這一句在問問題，最後要有問號' : '這一句在說一件事，說完要有句點' };
};
const asking: Loss = (r) => {
  const g = r.of(OWN), [w, rest, zh, bad] = r.of([
    ['What', `color is your ${g.en}?`, `你的${g.zh}是什麼顏色？`, 'Who Where How'], ['What', 'time is it?', '現在幾點？', 'Who Where How'], ['What', 'is your name?', '你叫什麼名字？', 'Where When How'], ['Where', `is my ${g.en}?`, `我的${g.zh}在哪裡？`, 'What Who How'], ['How', 'old are you?', '你幾歲？', 'What Where Who'],
    ['How', `many ${plural(g.en)} do you have?`, `你有幾${g.m}${g.zh}？`, 'What Where Who'], ['Who', `is that ${r.of(['girl', 'boy'])}?`, '', 'What Where How'], ['How', 'are you today?', '你今天好嗎？', 'What Where Who'],
  ] as const), text = zh || `那個${rest.includes('girl') ? '女孩' : '男孩'}是誰？`;
  return { whole: `${w} ${rest}`, broken: rest, zh: text, fix: front(w), bad: bad.split(' ').map(front), why: `從「${text}」知道要問什麼，句子開頭要有 ${w}` };
};

// ── 五年級 ────────────────────────────

const ONE = PEOPLE.filter((p) => p.n === 's'), SOME = ACTS.filter((a) => !['go', 'get', 'visit', 'buy', 'watch', 'use'].includes(a.v)), LED = PEOPLE.filter((p) => !['I', 'We'].includes(p.en));
const inside = (s: Subject): string => s.en.replace(/^My /, 'your ').replace(/^(You|He|She|They|The)\b/, (w) => w.toLowerCase());
const you = (s: Subject): string => s.zh.replace(/^我/, '你');
const thirdS: Loss = (r) => {
  const s = r.of(ONE), a = r.of(ACTS.filter((x) => x.s === `${x.v}s`));
  return { whole: `${s.en} ${a.s} ${a.rest} every day.`, broken: `${s.en} ${a.v} ${a.rest} every day.`, zh: `${s.zh}每天${a.zh}。`, fix: after(a.v, 's'), bad: [after(a.v, 'ing'), after(s.en, 'is'), after(s.en, 'not')], why: `每天做的事用現在式，主詞 ${s.en} 是第三人稱單數，${a.v} 後面要有 s` };
};
const owner: Loss = (r) => {
  const w = r.of(['sister', 'brother', 'father', 'mother', 'uncle', 'aunt']), g = r.of(OWN), z = one(`My ${w}`);
  return r.n(0, 1) ? { whole: `This is my ${w}'s ${g.en}.`, broken: `This is my ${w} ${g.en}.`, zh: `這是${z}的${g.zh}。`, fix: after(w, "'s"), bad: [after('my', "'s"), after(g.en, "'s"), after(w, 'is')], why: `「${z}的」要在 ${w} 後面有 's` }
    : { whole: `My ${w}'s ${g.en} is new.`, broken: `My ${w} ${g.en} is new.`, zh: `${z}的${g.zh}是新的。`, fix: after(w, "'s"), bad: [after('My', "'s"), after(g.en, "'s"), after(w, 'is')], why: `「${z}的」要在 ${w} 後面有 's` };
};
const capital5: Loss = (r) => {
  const [n] = names(r.mix, 1) as [string], i = r.n(0, 6), m = r.n(0, 11), a = r.of(ACTS.filter((x) => !/English|TV/.test(x.rest))), sub = r.of([['music', '音樂'], ['art', '美術'], ['math', '數學'], ['science', '自然']] as const);
  return r.of([
    () => lower(r, `We have ${sub[0]} class on ${DAYS[i]}.`, `我們星期${'日一二三四五六'[i]}有${sub[1]}課。`, DAYS[i]!, ['have', sub[0], 'class', 'on'], `${DAYS[i]} 是星期的名稱，不管在哪個位置都要大寫`),
    () => lower(r, `My birthday is in ${MONTHS[m]}.`, `我的生日在 ${m + 1} 月。`, MONTHS[m]!, ['birthday', 'is', 'in'], `${MONTHS[m]} 是月份，不管在哪個位置都要大寫`),
    () => lower(r, `I ${a.past} ${a.rest} with ${n}.`, `我和 ${n} 一起${a.zh}。`, n, [a.past, 'with', last(a.rest)], `${n} 是人名，要大寫`),
    () => lower(r, `We speak English with ${n} at school.`, `我們在學校和 ${n} 說英語。`, 'English', ['speak', 'with', 'at', 'school'], 'English 是語言的名稱，要大寫'),
  ])();
};
const not5: Loss = (r) => {
  const a = r.of(SOME), k = r.n(0, 2), s = r.of(k === 1 ? PEOPLE : ONE), be = BE[s.n], [x, v, t, tz] = ([['does', a.v, 'every day', '不是每天都'], ['did', a.v, 'yesterday', '昨天沒有'], [be, a.ing, 'now', '現在沒有在']] as const)[k]!;
  return { whole: `${s.en} ${x} not ${v} ${a.rest} ${t}.`, broken: `${s.en} ${x} ${v} ${a.rest} ${t}.`, zh: `${s.zh}${tz}${a.zh}。`.replace('在在', '在'), fix: after(x, 'not'), bad: [after(s.en, 'not'), after(v, 'not'), after(x, 'no')], why: `少了 not，「沒有做」就變成「有做」，意思和中文相反。not 要放在 ${x} 的後面` };
};
const being: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME), be = BE[s.n];
  return { whole: `${s.en} ${be} ${a.ing} ${a.rest} now.`, broken: `${s.en} ${a.ing} ${a.rest} now.`, zh: `${s.zh}${`現在正在${a.zh}`.replace('在在', '在')}。`, fix: after(s.en, be), bad: [after(s.en, other(r, ['am', 'is', 'are'], be)), after(s.en, s.n === 's' ? 'does' : 'do'), after(a.ing, be)], why: `正在做的事，-ing 前面一定要有 be 動詞，主詞 ${s.en} 用 ${be}` };
};
const helper: Loss = (r) => {
  const s = r.of(LED), a = r.of(SOME), past = r.n(0, 1) === 1, d = past ? 'Did' : s.n === 's' ? 'Does' : 'Do', rest = `${inside(s)} ${a.v} ${a.rest} ${past ? 'yesterday' : 'every day'}?`;
  return { whole: `${d} ${rest}`, broken: rest, zh: `${you(s)}${past ? '昨天有' : '每天都'}${a.zh}嗎？`, fix: front(d), bad: (past ? ['Does', 'Is', 'Are'] : [d === 'Do' ? 'Does' : 'Do', 'Is', 'Are']).map(front), why: `句子裡有動詞原形 ${a.v}，${past ? '時間是昨天，問句開頭要有 Did' : `說的是平常的習慣，問句開頭要有 ${d}`}` };
};
const comma: Loss = (r) => {
  const g = r.of(OWN), [n] = names(r.mix, 1) as [string], a: Act = r.of(SOME), c = r.of(SOME.filter((x) => /^(play|sing|draw|cook|make|bake|ride|swim|fly|speak|fix|paint|jump)$/.test(x.v))), [whole, zh, w, bad] = r.of([
    [`No, it isn't my ${g.en}.`, `不，那不是我的${g.zh}。`, 'No', ['it', "isn't", 'my']], [`Yes, this is my ${g.en}.`, `對，這是我的${g.zh}。`, 'Yes', ['this', 'is', 'my']], [`Thank you, ${n}.`, `謝謝你，${n}。`, 'you', ['Thank', n, '']],
    [`No, I didn't ${a.v} ${a.rest}.`, `不，我沒有${a.zh}。`, 'No', ['I', "didn't", a.v]], [`Yes, I can ${c.v} ${c.rest}.`, `對，我會${c.zh}。`, 'Yes', ['I', 'can', c.v]],
  ] as [string, string, string, string[]][]);
  return { whole, broken: whole.replace(',', ''), zh, fix: after(w, ','), bad: bad.map((x) => (x ? after(x, ',') : end('?'))), why: `${w === 'you' ? '叫人的名字以前' : `${w} 說完`}要停一下，用逗號隔開` };
};
const asking5: Loss = (r) => {
  const [w, rest, zh, bad] = r.of([
    ['Where', 'do you live?', '你住在哪裡？', 'Who,What,Why'], ['Where', 'does your aunt work?', '你阿姨在哪裡工作？', 'Who,When,Why'], ['Where', 'did you go last Sunday?', '你上個星期日去了哪裡？', 'Who,What,Why'], ['When', 'do you go to bed?', '你什麼時候睡覺？', 'Who,What,Where'], ['When', 'is your birthday?', '你的生日是什麼時候？', 'Who,Where,Why'], ['Why', 'are you sad?', '你為什麼難過？', 'Who,What,Where'], ['Why', 'do you like summer?', '你為什麼喜歡夏天？', 'Who,Where,What'],
    ['How', 'do you go to school?', '你怎麼去上學？', 'Where,When,Why'], ['What', 'did you eat for lunch?', '你午餐吃了什麼？', 'Who,Where,Why'], ['What', 'are you doing?', '你正在做什麼？', 'Who,Where,Why'], ['Whose', 'bag is this?', '這是誰的袋子？', 'Who,How,Where'], ['Whose', 'shoes are those?', '那是誰的鞋子？', 'Who,How,Where'], ['How', 'much is this hat?', '這頂帽子多少錢？', 'What,Where,Who'], ['How', 'often do you swim?', '你多久游泳一次？', 'What,Where,Who'],
  ] as const);
  return { whole: `${w} ${rest}`, broken: rest, zh, fix: front(w), bad: bad.split(',').map(front), why: `從「${zh}」知道要問什麼，句子開頭要有 ${w}` };
};

// ── 四年級 ────────────────────────────

const ingLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME.filter((x) => x.ing === `${x.v}ing`)), be = BE[s.n];
  return { whole: `${s.en} ${be} ${a.ing} ${a.rest} now.`, broken: `${s.en} ${be} ${a.v} ${a.rest} now.`, zh: `${s.zh}${`現在正在${a.zh}`.replace('在在', '在')}。`, fix: after(a.v, 'ing'), bad: [after(a.v, 's'), after(s.en, 'is'), after(be, 'not')], why: `${be} 和 now 都在，說的是現在正在做的事，${a.v} 後面要有 ing` };
};
const ROOMS = [['in the classroom', '教室裡'], ['on the table', '桌子上'], ['in the kitchen', '廚房裡'], ['under the bed', '床底下'], ['on the sofa', '沙發上']] as const;
const STUFF = EASY.filter((n) => !['fox', 'pig', 'duck'].includes(n.en));
const thereBe: Loss = (r) => {
  const n = r.of(STUFF), k = r.n(3, 9), [en, zh] = r.of(ROOMS), whole = `There are ${say(k)} ${plural(n.en)} ${en}.`;
  return { whole, broken: whole.replace(' are', ''), zh: `${zh}有 ${k} ${n.m}${n.zh}。`, fix: after('There', 'are'), bad: [after('There', 'have'), after('There', 'is'), after(plural(n.en), 'are')], why: `「哪裡有什麼」要說 There are，${n.zh}有 ${k} ${n.m}，不能用 is，也不能用 have` };
};
const thereMany: Loss = (r) => {
  const n = r.of(STUFF), k = r.n(3, 9), [en, zh] = r.of(ROOMS), whole = `There are ${say(k)} ${plural(n.en)} ${en}.`;
  return { whole, broken: whole.replace(plural(n.en), n.en), zh: `${zh}有 ${k} ${n.m}${n.zh}。`, fix: after(n.en, 's'), bad: [after(say(k), 's'), after(last(en), 's'), after('are', 'a')], why: `前面說了 ${say(k)}，不只一${n.m}，${n.en} 後面要有 s` };
};

// ── 六年級與國一：時態、比較、不定詞。whole 去掉一個字或字尾 ──────────────

const TALL = [['tall', 'taller', 'tallest', '高'], ['strong', 'stronger', 'strongest', '強壯'], ['fast', 'faster', 'fastest', '快'], ['young', 'younger', 'youngest', '年輕'], ['old', 'older', 'oldest', '年長']] as const, LONG = [['careful', '小心'], ['famous', '有名'], ['polite', '有禮貌'], ['popular', '受歡迎']] as const;
const NEXT = [['tomorrow', '明天'], ['next week', '下個星期'], ['next Sunday', '下個星期日']] as const, AGO = [['yesterday', '昨天'], ['last night', '昨天晚上'], ['last week', '上個星期'], ['two days ago', '兩天前']] as const;
const willLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME), [t, z] = r.of(NEXT);
  return { whole: `${s.en} will ${a.v} ${a.rest} ${t}.`, broken: `${s.en} ${a.v} ${a.rest} ${t}.`, zh: `${s.zh}${z}會${a.zh}。`, fix: after(s.en, 'will'), bad: [after(s.en, 'did'), after(a.v, 'ing'), after(s.en, BE[s.n])], why: `${t} 是還沒到的時間，動詞 ${a.v} 前面要有 will` };
};
const goingLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME), [t, z] = r.of(NEXT), be = BE[s.n];
  return { whole: `${s.en} ${be} going to ${a.v} ${a.rest} ${t}.`, broken: `${s.en} ${be} going ${a.v} ${a.rest} ${t}.`, zh: `${s.zh}${z}要${a.zh}。`, fix: after('going', 'to'), bad: [after(be, 'to'), after(a.v, 'to'), after(a.v, 'ing')], why: `「打算要做」是 ${be} going to 加動詞原形，going 後面不能少了 to` };
};
const edLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME.filter((x) => x.past === `${x.v}ed`)), [t, z] = r.of(AGO);
  return { whole: `${s.en} ${a.past} ${a.rest} ${t}.`, broken: `${s.en} ${a.v} ${a.rest} ${t}.`, zh: `${s.zh}${z}${a.zh}了。`, fix: after(a.v, 'ed'), bad: [after(a.v, 's'), after(a.v, 'ing'), after(s.en, 'will')], why: `${t} 是過去的時間，${a.v} 後面要有 ed` };
};
const thanLoss: Loss = (r) => {
  const [x, y] = names(r.mix, 2) as [string, string], [, er, , z] = r.of(TALL);
  return { whole: `${x} is ${er} than ${y}.`, broken: `${x} is ${er} ${y}.`, zh: `${x} 比 ${y} ${z}。`, fix: after(er, 'than'), bad: [after('is', 'than'), after(er, 'as'), after(y, 'than')], why: `兩個人相比，${er} 後面要用 than 接另一個人` };
};
const moreLoss: Loss = (r) => {
  const [x, y] = names(r.mix, 2) as [string, string], [w, z] = r.of(LONG);
  return { whole: `${x} is more ${w} than ${y}.`, broken: `${x} is ${w} than ${y}.`, zh: `${x} 比 ${y} ${z}。`, fix: after('is', 'more'), bad: [after('is', 'most'), after(w, 'er'), after('than', 'more')], why: `${w} 比較長，「更${z}」要在前面加 more，不加 er` };
};
const theLoss: Loss = (r) => {
  const [x] = names(r.mix, 1) as [string], [, , est, z] = r.of(TALL), [g, gz] = r.of([['in the class', '班上'], ['in the village', '村子裡'], ['of the five', '五個人裡']] as const);
  return { whole: `${x} is the ${est} ${g}.`, broken: `${x} is ${est} ${g}.`, zh: `${x} 是${gz}最${z}的。`, fix: after('is', 'the'), bad: [after('is', 'a'), after('is', 'more'), after(est, 'than')], why: `「最${z}的」只有一個，${est} 前面要有 the` };
};
const didLoss: Loss = (r) => {
  const s = r.of(LED), a = r.of(SOME), [t, z] = r.of(AGO), rest = `${inside(s)} ${a.v} ${a.rest} ${t}?`;
  return { whole: `Did ${rest}`, broken: rest, zh: `${you(s)}${z}有${a.zh}嗎？`, fix: front('Did'), bad: ['Does', 'Will', 'Is'].map(front), why: `問過去有沒有做，句子開頭要有 Did，後面的動詞用原形 ${a.v}` };
};
const WANT = [['want', 'wants', '想要'], ['need', 'needs', '需要'], ['hope', 'hopes', '希望能'], ['plan', 'plans', '打算']] as const, LOVE = [['enjoy', 'enjoys', '很喜歡'], ['practice', 'practices', '在練習']] as const;
const toLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME), [p, t, z] = r.of(WANT), v = s.n === 's' ? t : p;
  return { whole: `${s.en} ${v} to ${a.v} ${a.rest}.`, broken: `${s.en} ${v} ${a.v} ${a.rest}.`, zh: `${s.zh}${z}${a.zh}。`, fix: after(v, 'to'), bad: [after(s.en, 'to'), after(a.v, 'to'), after(a.v, 'ing')], why: `一句話有兩個動詞，${v} 後面要用 to 接 ${a.v}` };
};
const enjoyLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME.filter((x) => x.ing === `${x.v}ing`)), [p, t, z] = r.of(LOVE), v = s.n === 's' ? t : p;
  return { whole: `${s.en} ${v} ${a.ing} ${a.rest}.`, broken: `${s.en} ${v} ${a.v} ${a.rest}.`, zh: `${s.zh}${z}${a.zh}。`, fix: after(a.v, 'ing'), bad: [after(v, 'to'), after(a.v, 'ed'), after(a.v, 's')], why: `${p} 後面的動詞要用 -ing 的樣子，不能用 to 加原形` };
};
const asLoss: Loss = (r) => {
  const [x, y] = names(r.mix, 2) as [string, string], [w, z] = r.of([...TALL.map((t) => [t[0], t[3]] as const), ...LONG]);
  return { whole: `${x} is as ${w} as ${y}.`, broken: `${x} is as ${w} ${y}.`, zh: `${x} 和 ${y} 一樣${z}。`, fix: after(w, 'as'), bad: [after(w, 'than'), after('is', 'more'), after(y, 'as')], why: `「一樣${z}」是 as ${w} as，兩個 as 要成對，不能只有前面那一個` };
};
const wasLoss: Loss = (r) => {
  const s = r.of(PEOPLE), a = r.of(SOME), be = s.n === 'p' ? 'were' : 'was';
  return { whole: `${s.en} ${be} ${a.ing} ${a.rest} at nine last night.`, broken: `${s.en} ${a.ing} ${a.rest} at nine last night.`, zh: `${s.zh}${`昨天晚上九點正在${a.zh}`.replace('在在', '在')}。`, fix: after(s.en, be), bad: [after(s.en, BE[s.n]), after(s.en, 'did'), after(s.en, 'will')], why: `昨天晚上九點正在做的事，-ing 前面要有過去的 be 動詞 ${be}` };
};

// ── 出題 ─────────────────────────────

const single = (...losses: Loss[]): Make => (r) => {
  const g = r.of(losses)(r);
  return draft(r, `有一樣東西從句子裡消失了：\n${g.broken}（${g.zh}）\n少了什麼，該補在哪裡？`, g.fix, g.bad, `${g.why}。補回來以後，句子就恢復成 ${g.whole}`);
};
/** 兩句都少了同一樣東西，找出消失的是什麼 */
const shared = (kinds: readonly Kind[]): Make => (r) => {
  const k = r.of(kinds), a = k.loss(r), b = k.loss(r), rest = r.mix(kinds.filter((x) => x !== k && !k.not?.includes(x.label) && !x.not?.includes(k.label))).slice(0, 3);
  return a.broken === b.broken || a.broken.length + b.broken.length > 80 ? null : draft(r, `有一樣東西消失了，兩句英文都怪怪的：\n${a.broken}（${a.zh}）\n${b.broken}（${b.zh}）\n消失的是什麼？`, k.label, rest.map((x) => x.label), `少的是「${k.label.replace('「', '『').replace('」', '』')}」：第一句${a.why.replace(/。.*/, '')}，第二句也一樣。另外三樣在這兩句裡都還在，或本來就用不到。補回來以後，句子恢復成 ${cap(a.whole)} ${cap(b.whole)}`);
};
/** 少了開頭的字，第一個字母自然是小寫，不和「大寫」放在一起 */
const BIG = '該大寫的字母';
export const LOST3: Makes = G([single(plurals, beVerb, capital)], [single(notBe, article, mark, asking)], [shared([
  { label: '表示很多個的 s', loss: plurals }, { label: 'am、is、are', loss: beVerb }, { label: BIG, loss: capital }, { label: '表示「不」的字', loss: notBe }, { label: 'a 和 an', loss: article }, { label: '句子最後的標點', loss: mark }, { label: 'What、Where 這類疑問詞', loss: asking, not: [BIG] },
])]);
export const LOST5: Makes = G([single(thirdS, owner, capital5)], [single(not5, being, helper, comma, asking5)], [shared([
  { label: '動詞後面的 s', loss: thirdS }, { label: "表示「誰的」的 's", loss: owner }, { label: BIG, loss: capital5 }, { label: 'not', loss: not5 }, { label: 'am、is、are', loss: being }, { label: '問句開頭的 Do、Does、Did', loss: helper, not: [BIG, '動詞後面的 s'] }, { label: '逗號', loss: comma }, { label: 'What、Where 這類疑問詞', loss: asking5, not: [BIG] },
])]);
export const LOST4: Makes = G([single(ingLoss, being, article)], [single(thereBe, thereMany, owner, asking)], [shared([
  { label: '動詞後面的 ing', loss: ingLoss }, { label: '表示很多個的 s', loss: thereMany }, { label: 'am、is、are', loss: being }, { label: 'a 和 an', loss: article }, { label: "表示「誰的」的 's", loss: owner }, { label: '句子最後的標點', loss: mark }, { label: 'What、Where 這類疑問詞', loss: asking },
])]);
export const LOST6: Makes = G([single(willLoss, edLoss, thanLoss)], [single(goingLoss, moreLoss, theLoss, didLoss)], [shared([
  { label: 'will', loss: willLoss, not: ['動詞後面的 ed'] }, { label: 'going 後面的 to', loss: goingLoss }, { label: '動詞後面的 ed', loss: edLoss, not: ['will'] }, { label: 'than', loss: thanLoss }, { label: 'more', loss: moreLoss }, { label: '最高級前面的 the', loss: theLoss }, { label: '問句開頭的 Did', loss: didLoss },
])]);
export const LOST7: Makes = G([single(toLoss, asLoss, didLoss)], [single(enjoyLoss, wasLoss, theLoss, moreLoss)], [shared([
  { label: '兩個動詞中間的 to', loss: toLoss }, { label: '動詞後面的 ing', loss: enjoyLoss }, { label: '第二個 as', loss: asLoss }, { label: 'was、were', loss: wasLoss }, { label: 'will', loss: willLoss }, { label: 'more', loss: moreLoss }, { label: '最高級前面的 the', loss: theLoss },
])]);
