/** 四、六年級與國一的國語和英語動手題。句型在這裡，字詞與句子來自各科出題的資料表 */
import { EXPLAIN6, IDIOM4, IDIOM6, IDIOM7, LINK6, OLD7, RELATE7, RHETORIC4, RHETORIC6, RHETORIC7, TIME7, TYPE7, WORDS4 as KINDS4 } from './chinesegen-lines467.ts';
import { TYPO4, TYPO6, TYPO7 } from './chinesegen-words467.ts';
import { HOLD, SMALL, zhAt } from './englishgen-g4.ts';
import { ADVICE, CAUSE } from './englishgen-g6.ts';
import { JOIN, LOVE, SAME_AS, SENSE, WANT } from './englishgen-g7.ts';
import { act, ASKABLE, BE, inside, low, ONE, WAS, yours } from './englishgen-mid.ts';
import { BIG_WORDS, WORDS4, WORDS6, WORDS7 } from './englishgen-words467.ts';
import { an, cap, PEOPLE, plural, say } from './englishgen-words.ts';
import { paired, ranked, type HandMake, type HandSkill } from './hands-core.ts';
import { STORY4, WORDS4 as LINES4, WORDS6 as LINES6, WORDS7 as LINES7 } from './hands-lines467.ts';
import { COUNTS, DO, HUE, idiom, lines, NOUNS, said, sentence, SKILL, spell, typo } from './hands-words.ts';

// ── 國語 ─────────────────────────────

/** 「謹慎的收藏」也有人寫「謹慎地收藏」；「帶著帽子、枴杖、老師叫我們種菜、記得燒水」本來就通。找得到第二種道理的句子不出 */
const LOOSE = /(專心|謹慎|分明|不倦)的|\[(戴\|帶|拐\|枴|教\|叫|澆\|燒|齣\|出)\]/;
const typos = (all: readonly string[]): string[] => all.filter((row) => !LOOSE.test(row) && !LOOSE.test(row.replace(/\[(.)\|.\]/g, '$1')));
const typoSkill = (rows: readonly string[], unitId: string): HandSkill => ({ id: 'typo', unitId, name: '點出錯字', make: { 1: [typo(typos(rows), 1, 1, true)], 2: [typo(typos(rows), 2, 2, true)], 3: [typo(typos(rows), 1, 4, false)] } });

type Kinds = Readonly<Record<string, readonly string[]>>;
/** 「類別—例子」配對：每一類挑一個例子，資料表裡同一個例子只屬於一類 */
const sorts = (table: Kinds, size: number, ask: string, note: string, unitId: string): HandMake => (r) => paired(r, ask, r.mix(Object.keys(table)).slice(0, size).map((k) => [k, r.of(table[k]!)] as const), note, unitId);
const story: HandMake = (r) => ranked(r, '這四件事，哪一件先發生？照先後排好。', r.of(STORY4).split('|'), '先找出最早發生的一件，再想：做完這件事，才會有哪一件？');
/** 故事不一定從頭說起：排的是事情真正發生的先後 */
const plot = (size: number): HandMake => (r) => { const all = r.of(TIME7).split('|'), from = r.n(0, all.length - size); return ranked(r, '不管故事從哪裡說起，把這些事照真正發生的先後排好。', all.slice(from, from + size), '先看表示時間的詞，例如「三年前、清晨、夜裡」，再想哪一件事會引起下一件。'); };

interface Old { text: string; word: string; mean: string }
const OLDS: readonly Old[] = OLD7.map((row) => { const [text, word, mean] = row.split('|') as [string, string, string]; return { text, word, mean }; });
/** 意思太像，不放在同一題 */
const NEAR = [['跑', '快步走', '急忙'], ['我', '本來'], ['加在別人身上', '學習、跟隨']];
const old: HandMake = (r) => {
  const four: Old[] = [];
  for (const x of r.mix(OLDS)) if (four.length < 4 && four.every((y) => y.word !== x.word && y.text !== x.text && y.mean !== x.mean && !NEAR.some((set) => set.includes(x.mean) && set.includes(y.mean)))) four.push(x);
  return paired(r, '每句文言文裡，引號標出的字是什麼意思？配配看。', four.map((x) => [x.text.includes(x.word) ? x.text.replace(x.word, `「${x.word}」`) : `${x.text}（${x.word}）`, x.mean] as const), '把意思放回句子裡讀一遍，讀得通才對。古文的字義常常和現在不同。', 'chinese-IV-classical');
};

export const CHINESE4: readonly HandSkill[] = [
  typoSkill(TYPO4, 'chinese-II-words'),
  { id: 'words', unitId: 'chinese-II-reading', name: '把詞語排成句子', make: { 1: [sentence(lines(LINES4), 4, 5)], 2: [sentence(lines(LINES4), 6, 9)], 3: [] } },
  { id: 'idiom', unitId: 'chinese-II-words', name: '拼出成語', make: { 1: [], 2: [idiom(IDIOM4)], 3: [] } },
  { id: 'order', unitId: 'chinese-II-reading', name: '排出先後', make: { 1: [story], 2: [], 3: [] } },
  { id: 'match', unitId: 'chinese-II-reading', name: '兩欄配對', make: { 1: [sorts(KINDS4, 4, '這些詞語是哪一種詞？配配看。', '名詞是人、事、物的名稱，動詞表示動作，形容詞說明樣子，數量詞說有多少。', 'chinese-II-words')], 2: [sorts(RHETORIC4, 4, '這幾句話用了哪一種寫法？配配看。', '譬喻把一樣東西比作另一樣；擬人把東西寫得像人；誇飾說得比真的更誇張；設問先問再答。', 'chinese-II-reading')], 3: [] } },
];
export const CHINESE6: readonly HandSkill[] = [
  typoSkill(TYPO6, 'chinese-III-vocab'),
  { id: 'words', unitId: 'chinese-III-reading', name: '把詞語排成句子', make: { 1: [sentence(lines(LINES6), 4, 6)], 2: [sentence(lines(LINES6), 7, 9)], 3: [] } },
  { id: 'idiom', unitId: 'chinese-III-vocab', name: '拼出成語', make: { 1: [], 2: [idiom(IDIOM6)], 3: [] } },
  { id: 'match', unitId: 'chinese-III-rhetoric', name: '兩欄配對', make: { 1: [sorts(EXPLAIN6, 4, '這幾句話用哪一種方法說明？配配看。', '舉例會說「例如、像是」；數字說明有明確的數量；比較把兩樣東西放在一起說；分類把東西分成幾種。', 'chinese-III-reading')], 2: [sorts(LINK6, 4, '這幾句話的前半句和後半句是什麼關係？配配看。', '看連接詞，再想前後兩件事：是原因和結果，還是意思相反、一層比一層多，或是二選一。', 'chinese-III-rhetoric')], 3: [sorts(RHETORIC6, 4, '這幾句話主要用了哪一種修辭？配配看。', '排比是三句以上句型相似；層遞一層比一層大；映襯把相反的放在一起；反問用問句說出肯定的意思。', 'chinese-III-rhetoric')] } },
];
export const CHINESE7: readonly HandSkill[] = [
  typoSkill(TYPO7, 'chinese-IV-words'),
  { id: 'words', unitId: 'chinese-IV-reading', name: '把詞語排成句子', make: { 1: [sentence(lines(LINES7), 4, 6)], 2: [sentence(lines(LINES7), 7, 9)], 3: [] } },
  { id: 'idiom', unitId: 'chinese-IV-words', name: '拼出成語', make: { 1: [], 2: [idiom(IDIOM7)], 3: [] } },
  { id: 'order', unitId: 'chinese-IV-reading', name: '排出先後', make: { 1: [], 2: [plot(4)], 3: [plot(5)] } },
  { id: 'match', unitId: 'chinese-IV-classical', name: '兩欄配對', make: { 1: [sorts(RELATE7, 4, '每一組的兩個詞是什麼關係？配配看。', '把兩個詞放進句子裡想：後面的是前面的一部分、用前面的做成、使用前面的人，或是意思相同、相反。', 'chinese-IV-words'), sorts(TYPE7, 4, '這幾句話是哪一種句型？配配看。', '敘事句說誰做了什麼，有無句說有或沒有，表態句說怎麼樣，判斷句說是什麼。', 'chinese-IV-words')], 2: [old], 3: [sorts(RHETORIC7, 4, '這幾句話主要用了哪一種修辭？配配看。', '頂真用上一句的結尾開頭；對偶上下句字數相同；借代用相關的東西代替；倒反說的和想的相反。', 'chinese-IV-reading')] } },
];

// ── 英語。題目有中文，所以字序只有一種；不放可以前後移動的詞 ─────────────────

const TELL = '先說誰，再說做什麼。';
const spelling = (words: Parameters<typeof spell>[0], unitId: string, [a, b, c, d, e, f]: readonly [number, number, number, number, number, number]): HandSkill => ({ id: 'spell', unitId, name: '聽完拼字', make: { 1: [spell(words, a, b, 2, BIG_WORDS)], 2: [spell(words, c, d, 2, BIG_WORDS)], 3: [spell(words, e, f, 2, BIG_WORDS)] } });

// 四年級：there is、位置、these、have、進行式、作息
const there = (more: boolean): HandMake => (r) => {
  const [en, zh, spots] = r.of(HOLD), p = r.of(spots), [thing, name, m] = r.of(SMALL), n = r.n(0, 2) === 0 ? null : r.of(COUNTS.slice(0, 4)), be = n ? 'are' : 'is';
  return said(r, `${zh}${zhAt(p)}有${n ? n[1] : '一'}${m}${name}。`, `There ${be} ${n ? `${n[0]} ${plural(thing)}` : an(thing)} ${p} the ${en}.`, more ? [be === 'is' ? 'are' : 'is'] : [], `「哪裡有什麼」用 There ${be} 開頭${n ? '，兩個以上用 are' : '，只有一個用 is'}，地方放在最後：${p} the ${en}。`);
};
const lies: HandMake = (r) => { const [en, zh, spots] = r.of(HOLD), p = r.of(spots), [thing, name] = r.of(SMALL); return said(r, `${name}在${zh}${zhAt(p)}。`, `The ${thing} is ${p} the ${en}.`, [], `先說 The ${thing} is，再說在哪裡。${p} 是「${zhAt(p)}」，放在 the ${en} 前面。`); };
const these: HandMake = (r) => { const n = r.of(NOUNS.filter((x) => /[本枝把頂件輛張]/.test(x.m) || ['ball', 'cup', 'box', 'bag', 'doll', 'robot', 'kite'].includes(x.en))), c = r.of(HUE), far = r.n(0, 1) === 1; return said(r, `${far ? '那些' : '這些'}是${c.zh}的${n.zh}。`, `${far ? 'Those' : 'These'} are ${c.en} ${plural(n.en)}.`, [], `兩個以上用 ${far ? 'Those' : 'These'} are。顏色放在東西前面：${c.en} ${plural(n.en)}。`); };
const has = (more: boolean): HandMake => (r) => { const p = r.of(more ? PEOPLE : ONE), n = r.of(NOUNS), [en, zh] = r.of(COUNTS), v = p.n === 's' ? 'has' : 'have'; return said(r, `${p.zh}有${zh}${n.m}${n.zh}。`, `${p.en} ${v} ${en} ${plural(n.en)}.`, more ? [v === 'has' ? 'have' : 'has'] : [], `${p.en} 後面用 ${v}（有），再說幾個、什麼東西。`); };
const now: HandMake = (r) => {
  const a = r.of(DO), k = r.n(0, 2), p = r.of(k === 2 ? ASKABLE : PEOPLE), be = BE[p.n];
  if (k === 2) return said(r, `${yours(p)}正在${a.zh}嗎？`, `${cap(be)} ${inside(p)} ${act(a, 'ing')}?`, [], `問「正在做嗎」，把 ${cap(be)} 搬到最前面。`);
  return said(r, `${p.zh}${k ? '沒有在' : '正在'}${a.zh}。`, `${p.en} ${be} ${k ? 'not ' : ''}${act(a, 'ing')}.`, [], `正在做的事用 ${be} 加上 ${a.ing}${k ? '，not 放在 ' + be + ' 後面' : ''}。`);
};
/** 作息：英文、中文、合理的鐘點 */
const DAILY: readonly (readonly [string, string, readonly number[]])[] = [['gets up', '起床', [5, 6, 7]], ['eats breakfast', '吃早餐', [6, 7, 8]], ['goes to school', '上學', [7, 8]], ['eats lunch', '吃午餐', [11, 12, 1]], ['plays soccer', '踢足球', [3, 4, 5]], ['feeds the cat', '餵貓', [4, 5, 6]], ['eats dinner', '吃晚餐', [5, 6, 7]], ['takes a bath', '洗澡', [6, 7, 8]], ['goes to bed', '上床睡覺', [8, 9, 10]]];
const HOUR = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const daytime: HandMake = (r) => { const p = r.of(ONE), [en, zh, hours] = r.of(DAILY), h = r.of(hours); return said(r, `${p.zh}${HOUR[h]}點${zh}。`, `${p.en} ${en} at ${say(h)}.`, [], `${TELL}幾點放在最後，前面用 at：at ${say(h)}。`); };
const whereIs: HandMake = (r) => { const n = r.of(NOUNS), many = r.n(0, 1) === 1, [en, zh] = r.of(COUNTS), who = r.of([['my', '我的'], ['your', '你的'], ['his', '他的'], ['her', '她的']] as const), be = many ? 'are' : 'is'; return said(r, `${who[1]}${many ? `${zh}${n.m}` : ''}${n.zh}在哪裡？`, `Where ${be} ${who[0]} ${many ? `${en} ${plural(n.en)}` : n.en}?`, [many ? 'is' : 'are'], `問在哪裡，用 Where 開頭。${many ? '兩個以上用 are' : '只有一個用 is'}。`); };

// 六年級：過去、未來、比較、建議、因為所以
const MOOD = [['happy', '開心'], ['sad', '難過'], ['tired', '累'], ['hungry', '餓'], ['thirsty', '口渴'], ['angry', '生氣'], ['busy', '忙'], ['nervous', '緊張'], ['sick', '不舒服']] as const;
const was: HandMake = (r) => { const p = r.of(PEOPLE), [en, zh] = r.of(MOOD), no = r.n(0, 1) === 1, be = WAS[p.n]; return said(r, `${p.zh}昨天${no ? (en === 'sick' ? '沒有' : '不') : '很'}${zh}。`, `${p.en} ${be} ${no ? 'not ' : ''}${en} yesterday.`, [], `昨天的事用過去式：${BE[p.n]} 要換成 ${be}${no ? '，not 放在它後面' : ''}。`); };
const will: HandMake = (r) => { const p = r.of(PEOPLE), a = r.of(DO), k = r.n(0, 1) === 1; return said(r, `${p.zh}明天${k ? '不' : ''}會${a.zh}。`, `${p.en} will ${k ? 'not ' : ''}${act(a, 'v')} tomorrow.`, [], `還沒發生的事用 will${k ? ' not' : ''}，後面的動作用原來的樣子 ${a.v}。`); };
const THAN = [['taller', '高'], ['stronger', '強壯'], ['busier', '忙'], ['younger', '年輕'], ['thinner', '瘦'], ['kinder', '親切'], ['braver', '勇敢'], ['funnier', '好笑']] as const, KIN = ONE.filter((p) => /^(My|The)/.test(p.en));
const than: HandMake = (r) => { const [a, b] = r.mix(KIN), [en, zh] = r.of(THAN); return said(r, `${a!.zh}比${b!.zh}${zh}。`, `${a!.en} is ${en} than ${low(b!)}.`, [], `比較兩個人，用 ${en}（更${zh}）加上 than（比）。先說的是比較${zh}的那一個。`); };
/** put on a coat、put a coat on 兩種都通，這種句子不出 */
const MOVES = /\b(put on|turn(ed)? (on|off)|take .+ out)\b/i, HELP = ADVICE.filter((x) => !MOVES.test(x[2]));
const should: HandMake = (r) => { const [, , en, zh] = r.of(HELP), [who, name] = r.of([['You', '你'], ['We', '我們'], ['They', '他們'], ['The students', '那些學生']] as const); return said(r, `${name}應該${zh}。`, `${who} should ${en}.`, [], `should 是「應該」，放在動作前面，動作用原來的樣子 ${en.split(' ')[0]}。`); };
const WHEN = [['yesterday', '昨天', true], ['last week', '上個星期', true], ['last Sunday', '上個星期日', true], ['tomorrow', '明天', false], ['next week', '下個星期', false], ['next Sunday', '下個星期日', false]] as const;
const tense: HandMake = (r) => {
  const p = r.of(PEOPLE), a = r.of(DO.filter((x) => x.past !== x.v)), [en, zh, over] = r.of(WHEN);
  return over ? said(r, `${p.zh}${zh}${a.zh}了。`, `${p.en} ${act(a, 'past')} ${en}.`, r.mix([a.v, a.ing, 'will']).slice(0, 2), `${en} 已經過去了，動作用過去式 ${a.past}。`) : said(r, `${p.zh}${zh}會${a.zh}。`, `${p.en} will ${act(a, 'v')} ${en}.`, r.mix([a.past, a.ing, 'did']).slice(0, 2), `${en} 還沒到，用 will 加上原來的樣子 ${a.v}。`);
};
const cause: HandMake = (r) => {
  const [why, whyZh, then, thenZh] = r.of(CAUSE.filter((x) => !MOVES.test(x[2]))), so = r.n(0, 1) === 1, en = so ? `${cap(why)}, so ${then}.` : `${cap(then)} because ${why}.`;
  return en.split(' ').length > 11 ? null : said(r, so ? `${whyZh}，所以${thenZh}。` : `${thenZh}，因為${whyZh}。`, en, [], so ? '先說原因，再用 so（所以）接結果。看看哪一個字後面有逗號。' : '先說結果，再用 because（因為）接原因。');
};

// 國一：不定詞、動名詞、連接詞、感官動詞、授與動詞、too 與 enough
const wantTo: HandMake = (r) => { const p = r.of(PEOPLE), w = r.of(WANT), a = r.of(w[0] === 'learn' ? SKILL : DO), v = w[r.n(0, 1) ? 2 : p.n === 's' ? 1 : 0]!; return said(r, `${p.zh}${w[3]}${a.zh}。`, `${p.en} ${v} to ${act(a, 'v')}.`, [], `${w[0]} 後面接 to，再接原來的樣子 ${a.v}。`); };
const sense: HandMake = (r) => { if (r.n(0, 2) === 0) { const [en, zh, v, how, like, name] = r.of(SAME_AS); return said(r, `${zh}${how}像${name}。`, `${en} ${v} like ${like}.`, [], `${v} like 是「${how}像」，後面接東西。`); } const [en, zh, v, how, adj, , name] = r.of(SENSE); return said(r, `${zh}${how}很${name}。`, `${en} ${v} ${adj}.`, [], `${v}（${how}）後面直接接形容詞 ${adj}。`); };
const ING = LOVE.filter((w) => ['enjoy', 'practice', 'keep'].includes(w[0]));
const loves: HandMake = (r) => { const p = r.of(PEOPLE), w = r.of(ING), a = r.of((w[0] === 'practice' ? SKILL : DO).filter((x) => x.v !== 'practice')), v = w[0] === 'keep' ? w[2] : p.n === 's' ? w[1] : w[0]; return said(r, `${p.zh}${w[3]}${a.zh}。`, `${p.en} ${v} ${act(a, 'ing')}.`, [r.of([a.v, 'to'])], `${w[0]} 後面的動作要加 ing，不加 to：${v} ${a.ing}。`); };
const joins: HandMake = (r) => { const [one, how, two, zh] = r.of(JOIN.filter((x) => !MOVES.test(x[0]))); return said(r, `${zh}。`, `${one} ${how} ${two}.`, [], `${how} 把兩件事接起來。英文先說 ${one}，再用 ${how} 接後面那件事。`); };
const TO = [['my sister', '我妹妹'], ['my uncle', '我叔叔'], ['my friends', '我的朋友們'], ['the boy', '那個男孩'], ['the girl', '那個女孩'], ['the students', '那些學生']] as const;
const GIFTS = NOUNS.filter((n) => /^(book|pen|pencil|eraser|ruler|notebook|bag|cup|ball|doll|kite|robot|hat|umbrella|cookie)$/.test(n.en));
/** 磚上不放 to：放了就能排成 gave two bags to my friends，也是對的 */
const gives: HandMake = (r) => {
  const p = r.of(PEOPLE), to = r.of(TO.filter(([en]) => en !== low(p))), n = r.of(GIFTS), [en, zh] = r.of(COUNTS.slice(0, 6)), v = r.of([['gave', '給了', 'give', 'giving'], ['sent', '寄給', 'send', 'sending']] as const);
  return said(r, `${p.zh}${v[1]}${to[1]}${zh}${n.m}${n.zh}。`, `${p.en} ${v[0]} ${to[0]} ${en} ${plural(n.en)}.`, [r.of([v[2], v[3]])], `${v[0]} 後面先說給誰（${to[0]}），再說東西（${en} ${plural(n.en)}），中間不用 to。`);
};
/** 主詞、be 動詞、形容詞、後面的動作；中文前半句、後半句 */
const TOO: readonly (readonly [string, string, string, string, string])[] = [
  ['The box is', 'heavy', 'carry', '箱子太重了', '搬不動'], ['The soup is', 'hot', 'drink', '湯太燙了', '不能喝'], ['The coat is', 'small', 'wear', '大衣太小了', '不能穿'], ['The river is', 'wide', 'swim across', '這條河太寬了', '游不過去'], ['The question is', 'difficult', 'answer', '這個問題太難了', '沒辦法回答'], ['The ladder is', 'short', 'reach the roof', '梯子太短了', '搆不到屋頂'],
  ['The shoes are', 'expensive', 'buy', '這雙鞋太貴了', '買不起'], ['My brother is', 'young', 'drive', '我弟弟年紀太小了', '不能開車'], ['The dog is', 'tired', 'run', '狗太累了', '跑不動'], ['The horse is', 'weak', 'pull the cart', '這匹馬太虛弱了', '拉不動車'], ['I am', 'busy', 'help you', '我太忙了', '沒辦法幫你'], ['The hole is', 'small', 'climb through', '洞太小了', '爬不過去'],
];
const ENOUGH: typeof TOO = [
  ['The ladder is', 'long', 'reach the roof', '梯子夠長', '搆得到屋頂'], ['My sister is', 'old', 'drive', '我姊姊年紀夠大', '可以開車'], ['The box is', 'light', 'carry', '箱子夠輕', '搬得動'], ['The room is', 'bright', 'read in', '房間夠亮', '可以在裡面看書'], ['The boat is', 'big', 'carry ten people', '這艘船夠大', '載得下十個人'], ['The horse is', 'strong', 'pull the cart', '這匹馬夠強壯', '拉得動車'],
];
const reach: HandMake = (r) => {
  const much = r.n(0, 2) > 0, [who, adj, verbs, zh, then] = r.of(much ? TOO : ENOUGH);
  return said(r, `${zh}，${then}。`, much ? `${who} too ${adj} to ${verbs}.` : `${who} ${adj} enough to ${verbs}.`, [r.of(much ? ['enough', 'very', 'not'] : ['too', 'very', 'so'])], much ? `too ${adj} to 是「太……所以不能」，不用再加 not。` : `enough 是「夠」，放在 ${adj} 後面，再用 to 接做得到的事。`);
};

export const ENGLISH4: readonly HandSkill[] = [
  spelling(WORDS4, 'english-II-words', [3, 4, 5, 6, 6, 10]),
  { id: 'words', unitId: 'english-II-sentences', name: '把英文字排成句子', make: { 1: [lies, these, has(false)], 2: [there(false), now, daytime], 3: [there(true), has(true), whereIs] } },
];
export const ENGLISH6: readonly HandSkill[] = [
  spelling(WORDS6, 'english-III-reading', [4, 5, 6, 6, 7, 10]),
  { id: 'words', unitId: 'english-III-tense', name: '把英文字排成句子', make: { 1: [was, will], 2: [than, should], 3: [tense, cause] } },
];
export const ENGLISH7: readonly HandSkill[] = [
  spelling(WORDS7, 'english-IV-reading', [4, 6, 7, 7, 8, 10]),
  { id: 'words', unitId: 'english-IV-grammar', name: '把英文字排成句子', make: { 1: [wantTo, sense], 2: [loves, joins], 3: [gives, reach] } },
];
