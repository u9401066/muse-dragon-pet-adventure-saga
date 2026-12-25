/** 三年級英語的出題句型：字母、生活字詞、基本問答。不出過去式、進行式、第三人稱單數動詞 */
import { draft, G, grouping, other, rightSpelling, toChinese, toEnglish, unscramble, vowelGap } from './englishgen-core.ts';
import { LOST3 } from './englishgen-lost.ts';
import { NOTE3, SIGN3 } from './englishgen-read.ts';
import { ALL_WORDS, an, cap, COUNT3, DAYS, digits, names, oclock, odd, PEOPLE, plural, say, WORDS3, type Noun, type Subject, type Word } from './englishgen-words.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const taken = new Set(ALL_WORDS.map((w) => w.en));
const list = (names: readonly string[]): string => names.join('、');

// ── 認字 ─────────────────────────────

const COLORS = WORDS3.filter((w) => w.theme === 'color'), SIZES = WORDS3.filter((w) => ['big', 'small', 'new', 'old', 'clean', 'dirty'].includes(w.en)), THINGS = COUNT3.filter((n) => /[個本枝把頂件輛張]/.test(n.m) && !['boy', 'girl', 'baby', 'hamburger', 'sandwich'].includes(n.en));
/** 形容詞加名詞 */
const describe: Make = (r) => {
  const pool = r.of([COLORS, SIZES]), a = r.of(pool), n = r.of(THINGS), b = other(r, pool, a), m = other(r, THINGS.filter((x) => x.en !== n.en && !['desk', 'table'].includes(x.en)));
  return draft(r, `「一${n.m}${a.zh}${a.zh.endsWith('的') ? '' : '的'}${n.zh}」是哪一個？`, an(`${a.en} ${n.en}`), [an(`${n.en} ${a.en}`), an(`${b.en} ${n.en}`), an(`${a.en} ${m.en}`)],
    `英文和中文一樣，先說樣子再說東西：${a.en}（${a.zh}）放在 ${n.en}（${n.zh}）前面。${b.en} 是「${b.zh}」，${m.en} 是「${m.zh}」。`);
};

// ── 數字 ─────────────────────────────

const slips = (n: number): number[] => { const t = Math.floor(n / 10), o = n % 10; return [t === 1 && o > 2 ? o * 10 : -1, o === 0 && t > 2 ? 10 + t : -1, o > 1 && o !== t ? o * 10 + t : -1, n + 10, n - 10, n + 1].filter((x) => x > 0 && x < 100 && x !== n); };
const tenOrTeen = (n: number): string => n > 12 && n < 20 ? '字尾是 -teen 的是十幾' : n >= 20 && n % 10 === 0 ? '字尾是 -ty 的是幾十' : n > 20 ? `先說十位 ${say(n - n % 10)}，再說個位 ${say(n % 10)}` : `${n} 的拼法比較特別，要單獨記`;
const HAVE: [string, string][] = [['pens', '枝筆'], ['books', '本書'], ['balls', '顆球'], ['apples', '顆蘋果'], ['stars', '顆星星'], ['cards', '張卡片']];

// ── 字母 ─────────────────────────────

const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const around = (i: number): string[] => [-3, -2, -1, 1, 2, 3].map((d) => ABC[i + d]).filter((c) => c !== undefined);
const TWINS: Record<string, string> = { b: 'dpq', d: 'bqa', p: 'qbg', q: 'pgb', g: 'qjp', n: 'uhm', u: 'nvy', m: 'nwu', w: 'mvu', i: 'jlt', l: 'itj', j: 'igy', a: 'edo', e: 'aco', h: 'nbk', r: 'nft', t: 'fli', f: 'tjr', v: 'uwy', y: 'vjg', c: 'eos', o: 'ace', k: 'xhb', s: 'zce', x: 'kyz', z: 'sxn' };
/** 小寫時換成容易看錯的字母 */
const misread = (w: string): string[] => [...w].flatMap((c, i) => 'bdpqnumwil'.includes(c) ? [TWINS[c]![0]!, TWINS[c]![1]!].map((x) => w.slice(0, i) + x + w.slice(i + 1)) : []).filter((x) => !taken.has(x));

// ── 發音：只用短母音的三個字母單字 ─────────────────

const SHORT: Record<string, string> = {
  a: 'cat=貓,bag=袋子,hat=帽子,map=地圖,cap=鴨舌帽,bat=蝙蝠,fan=電風扇,dad=爸爸,man=男人,bad=壞的,van=廂型車,ham=火腿,sad=難過的,jam=果醬',
  e: 'bed=床,pen=原子筆,ten=十,red=紅色,leg=腿,net=網子,hen=母雞,pet=寵物,wet=溼的,web=蜘蛛網,jet=噴射機',
  i: 'pig=豬,six=六,big=大的,sit=坐,pin=別針,lip=嘴唇,dig=挖,hit=打,win=贏,zip=拉上拉鍊,fin=魚鰭',
  o: 'hot=熱的,box=箱子,fox=狐狸,top=頂端,pot=鍋子,mop=拖把,hop=單腳跳,job=工作',
  u: 'bus=公車,cup=杯子,sun=太陽,run=跑步,bug=小蟲,nut=堅果,cut=切,mug=馬克杯,hug=擁抱,tub=浴缸,fun=樂趣,gum=口香糖',
};
interface Sound { en: string; zh: string; v: string; end: string; head: string }
const SOUNDS: Sound[] = Object.entries(SHORT).flatMap(([v, t]) => t.split(',').map((s) => { const [en, zh] = s.split('='); return { en: en!, zh: zh!, v, end: en!.slice(1), head: en![0]! }; }));
const rhymes = (s: Sound): Sound[] => SOUNDS.filter((x) => x.end === s.end && x !== s);
const RHYMED = SOUNDS.filter((s) => rhymes(s).length > 0);

// ── 句子 ─────────────────────────────

const BE = { I: 'am', s: 'is', p: 'are' } as const;
const things = (text: string): Subject[] => text.split(',').map((s) => { const [en, zh, n] = s.split('/'); return { en: en!, zh: zh!, n: n as 's' | 'p', pro: n === 's' ? 'it' : 'they' }; });
const ITEMS = things('My cat/我的貓/s,My bag/我的袋子/s,The box/那個箱子/s,Your hat/你的帽子/s,The ball/那顆球/s,My dog/我的狗/s,The door/那扇門/s,My shoes/我的鞋子/p,The books/那些書/p,Your socks/你的襪子/p,The birds/那些鳥/p,My pens/我的筆/p,The cups/那些杯子/p');
const FOLK = [...PEOPLE.filter((p) => !['My uncle', 'My aunt'].includes(p.en)), { en: 'Ben and I', zh: 'Ben 和我', n: 'p', pro: 'we' }, { en: 'Ben and Nina', zh: 'Ben 和 Nina', n: 'p', pro: 'they' }] satisfies Subject[];
const FEEL = [['happy', '開心'], ['sad', '難過'], ['tired', '累'], ['hungry', '餓'], ['thirsty', '口渴'], ['angry', '生氣'], ['tall', '高']] as const;
const LOOK = [['black', '黑色的'], ['white', '白色的'], ['red', '紅色的'], ['blue', '藍色的'], ['big', '大的'], ['small', '小的'], ['new', '新的'], ['clean', '乾淨的'], ['dirty', '髒的']] as const;
const PET = /cat|dog|birds/;
/** 主詞和形容它的話：人說心情，東西說樣子。not 是否定時的中文 */
const state = (r: Rng): { s: Subject; en: string; yes: string; no: string } => {
  if (r.n(0, 1)) { const s = r.of(FOLK), [en, zh] = r.of(FEEL); return { s, en, yes: `${s.zh}很${zh}`, no: `${s.zh}不${zh}` }; }
  const s = r.of(ITEMS), [en, zh] = r.of(PET.test(s.en) ? LOOK.filter(([x]) => !['red', 'blue', 'new'].includes(x)) : LOOK); return { s, en, yes: `${s.zh}是${zh}`, no: `${s.zh}不是${zh}` };
};
const whyBe = (s: Subject): string => s.n === 'I' ? '主詞是 I，後面用 am' : s.en === 'You' ? '主詞是 You，後面用 are' : s.n === 's' ? `${s.en} 只有一個，後面用 is` : `${s.en} 不只一個，後面用 are`;
/** 把主詞放進問句，並換成回答時的說法 */
const asked = (s: Subject): { q: string; pro: string; be: string } => s.n === 'I' || s.en === 'You' ? { q: 'you', pro: 'I', be: 'am' } : { q: s.en.replace(/^(He|She|We|They|My|The|Your)\b/, (w) => w.toLowerCase()), pro: s.pro, be: BE[s.n] };
const isnt = (be: string): string => (be === 'am' ? "'m not" : ` ${be}n't`);

const CAN: [string, string][] = [['swim', '游泳'], ['sing', '唱歌'], ['dance', '跳舞'], ['cook', '煮飯'], ['draw', '畫畫'], ['fly a kite', '放風箏'], ['ride a bike', '騎腳踏車'], ['climb trees', '爬樹'], ['jump rope', '跳繩'], ['play chess', '下棋'], ['read English', '讀英文'], ['make a cake', '做蛋糕'], ['play the piano', '彈鋼琴'], ['wash the dishes', '洗碗']];
const tail = (v: string, end: (w: string) => string): string => v.replace(/^\w+/, end);
const ing = (w: string): string => (w === 'swim' ? 'swimming' : /e$/.test(w) ? `${w.slice(0, -1)}ing` : `${w}ing`);
const es = (w: string): string => (/sh$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);

const LIKED: Noun[] = COUNT3.filter((n) => ['顆', '隻', '根', '朵', '個', '片'].includes(n.m) && !['boy', 'girl', 'baby', 'box', 'bag', 'cup', 'eraser', 'ant', 'mouse', 'star', 'sheep'].includes(n.en));
const SHARE = [WORDS3.filter((w) => w.theme === 'animal' && !odd(w.en)), WORDS3.filter((w) => w.theme === 'fruit'), COLORS] as const;
const some = (w: Word): string => (w.theme === 'color' ? w.en : plural(w.en));

const PREP: Record<string, string> = { in: '裡面', on: '上面', under: '下面', by: '旁邊' };
const SPOTS: [string, string, string[]][] = [['box', '箱子', ['in', 'on', 'under', 'by']], ['bag', '袋子', ['in', 'on', 'under', 'by']], ['desk', '書桌', ['on', 'under', 'by']], ['chair', '椅子', ['on', 'under', 'by']], ['bed', '床', ['on', 'under', 'by']], ['hat', '帽子', ['in', 'on', 'under', 'by']], ['tree', '樹', ['under', 'by']], ['door', '門', ['by']], ['sofa', '沙發', ['on', 'under', 'by']]];
const SMALL: [string, string][] = [['ball', '球'], ['cat', '貓'], ['key', '鑰匙'], ['pen', '筆'], ['ruler', '尺'], ['doll', '洋娃娃'], ['frog', '青蛙'], ['eraser', '橡皮擦'], ['cup', '杯子'], ['robot', '機器人']];
const KIN: [string, string][] = [['cat', '貓'], ['dog', '狗'], ['bird', '鳥'], ['rabbit', '兔子'], ['frog', '青蛙'], ['duck', '鴨子'], ['pig', '豬'], ['monkey', '猴子'], ['turtle', '烏龜']];

// ── 問答：每一種問句只配一種回答 ────────────────────

interface Ask { id: string; about: string; q: (r: Rng) => string; a: (r: Rng) => string }
const HELD = COUNT3.filter((n) => ['本', '枝', '把', '個', '頂'].includes(n.m) && !['boy', 'girl', 'baby', 'sandwich', 'hamburger'].includes(n.en));
const ASKS: Ask[] = [
  { id: 'name', about: '名字', q: () => "What's your name?", a: (r) => r.of(["I'm ", 'My name is ']) + names(r.mix, 1)[0]! + '.' },
  { id: 'age', about: '年紀', q: () => 'How old are you?', a: (r) => `I'm ${say(r.n(7, 12))} years old.` },
  { id: 'feel', about: '近況', q: (r) => r.of(['How are you?', 'How are you today?']), a: (r) => r.of(["I'm fine, thank you.", "I'm great. Thanks.", "I'm OK. Thank you."]) },
  { id: 'what', about: '東西是什麼', q: (r) => r.of(["What's this?", "What's that?"]), a: (r) => `It's ${an(r.of(HELD).en)}.` },
  { id: 'color', about: '顏色', q: (r) => `What color is your ${r.of(['bag', 'hat', 'bike', 'pen', 'cup'])}?`, a: (r) => `It's ${r.of(COLORS).en}.` },
  { id: 'who', about: '人是誰', q: () => "Who's he?", a: (r) => `He's my ${r.of(['brother', 'father', 'teacher', 'friend', 'grandfather'])}.` },
  { id: 'count', about: '數量', q: (r) => `How many ${r.of(['pens', 'books', 'cats', 'balls', 'dogs'])} do you have?`, a: (r) => `I have ${say(r.n(2, 12))}.` },
  { id: 'where', about: '位置', q: (r) => `Where's my ${r.of(['ruler', 'bag', 'book', 'hat', 'key', 'cat'])}?`, a: (r) => `It's ${r.of(['on', 'under', 'by'])} the ${r.of(['desk', 'chair', 'bed', 'sofa'])}.` },
  { id: 'time', about: '幾點', q: () => 'What time is it?', a: (r) => `It's ${oclock(r.n(6, 21) * 60 + r.n(0, 5) * 10)}.` },
  { id: 'day', about: '星期幾', q: () => 'What day is today?', a: (r) => `It's ${r.of(DAYS)}.` },
  { id: 'sky', about: '天氣', q: () => "How's the weather?", a: (r) => `It's ${r.of(['sunny', 'rainy', 'cloudy', 'windy'])}.` },
  { id: 'can', about: '會不會', q: (r) => `Can you ${r.of(CAN)[0]}?`, a: (r) => r.of(['Yes, I can.', "No, I can't."]) },
  { id: 'like', about: '喜不喜歡', q: (r) => `Do you like ${plural(r.of(LIKED).en)}?`, a: (r) => r.of(['Yes, I do.', "No, I don't."]) },
];
const LOVED = COUNT3.filter((n) => ['book', 'doll', 'robot', 'kite', 'hat', 'cat', 'dog', 'rabbit', 'bird', 'ball', 'bike', 'umbrella', 'notebook', 'flower', 'car', 'dress'].includes(n.en));
/** 用同一樣東西造的問答，要看清楚問的是哪一件事 */
const SAME: [string, (n: Noun) => string, (n: Noun, r: Rng) => string][] = [
  ['有幾個', (n) => `How many ${plural(n.en)} do you have?`, (n, r) => `I have ${say(r.n(2, 9))} ${plural(n.en)}.`],
  ['是什麼', () => "What's this?", (n) => `It's ${an(n.en)}.`],
  ['什麼顏色', (n) => `What color is the ${n.en}?`, (n, r) => `The ${n.en} is ${r.of(['black', 'white', 'brown'])}.`],
  ['在哪裡', (n) => `Where is the ${n.en}?`, (n, r) => `The ${n.en} is ${r.of(['under', 'by'])} the ${r.of(['desk', 'chair', 'sofa'])}.`],
  ['喜不喜歡', (n) => `Do you like ${plural(n.en)}?`, (n, r) => r.of([`Yes, I like ${plural(n.en)}.`, `No, I don't like ${plural(n.en)}.`])],
];

// ── 生活用語：情境、該說的話、不合適的三句 ──────────────

const POLITE: [string, string, string, string, string][] = [
  ['早上到學校，看見老師', 'Good morning!', 'Good night!', 'Goodbye!', "You're welcome."], ['下午在路上遇見鄰居', 'Good afternoon!', 'Good night!', 'Good morning!', "I'm sorry."],
  ['晚上要上床睡覺，對家人說', 'Good night!', 'Good morning!', 'Good afternoon!', 'Nice to meet you!'], ['放學了，要和同學分開', 'Goodbye!', 'Hello!', 'Good morning!', "You're welcome."],
  ['第一次見到新同學', 'Nice to meet you!', 'Good night!', 'Goodbye!', "You're welcome."], ['朋友送你一枝筆', 'Thank you!', "You're welcome.", "I'm sorry.", 'Goodbye!'],
  ['朋友對你說 Thank you!', "You're welcome.", 'Thank you!', "I'm sorry.", 'Good morning!'], ['不小心踩到別人的腳', "I'm sorry.", "You're welcome.", 'Good job!', 'Thank you!'],
  ['別人對你說 I\'m sorry.，你不怪他', "That's OK.", "I'm sorry, too.", 'Good job!', 'Happy birthday!'], ['今天是朋友的生日', 'Happy birthday!', "I'm sorry.", 'Good night!', "You're welcome."],
  ['新年第一天見到朋友', 'Happy New Year!', 'Happy birthday!', 'Good night!', "I'm sorry."], ['朋友的畫得獎了', 'Good job!', "I'm sorry.", 'Good night!', "You're welcome."],
  ['媽媽問你要不要喝果汁，你想喝', 'Yes, please.', 'No, thank you.', "You're welcome.", 'Good job!'], ['有人請你吃餅乾，你吃不下了', 'No, thank you.', 'Yes, please.', "You're welcome.", 'Good job!'],
  ['想請老師再說一次', 'Say it again, please.', 'Be quiet, please.', 'Sit down, please.', 'Good job!'], ['想請弟弟不要吵', 'Be quiet, please.', 'Say it again, please.', 'Sing a song, please.', 'Stand up, please.'],
  ['想請客人進門', 'Come in, please.', 'Go home, please.', 'Be quiet, please.', 'Goodbye!'], ['請大家站起來', 'Stand up, please.', 'Sit down, please.', 'Be quiet, please.', 'Come in, please.'],
  ['請大家坐下', 'Sit down, please.', 'Stand up, please.', 'Come in, please.', 'Line up, please.'], ['請大家排隊', 'Line up, please.', 'Sit down, please.', 'Be quiet, please.', 'Open your books, please.'],
  ['想知道對方叫什麼名字', "What's your name?", 'How are you?', 'How old are you?', "What's this?"], ['想知道對方幾歲', 'How old are you?', 'How are you?', "What's your name?", 'What time is it?'],
  ['想知道對方今天好不好', 'How are you?', 'How old are you?', "What's your name?", 'What day is today?'], ['想知道現在幾點', 'What time is it?', 'What day is today?', 'How old are you?', "What's this?"],
  ['想知道今天星期幾', 'What day is today?', 'What time is it?', "How's the weather?", 'How are you?'], ['想知道外面天氣怎麼樣', "How's the weather?", 'How are you?', 'What time is it?', 'Where is it?'],
  ['看到不認識的東西，想問那是什麼', "What's that?", "Who's that?", 'How are you?', "Where's that?"], ['看到不認識的人，想問那是誰', "Who's that?", "What's that?", "Where's that?", 'How are you?'],
  ['想邀請朋友一起玩', "Let's play!", "Don't play!", 'Go home!', 'Good night!'], ['看到弟弟在走廊奔跑，要提醒他', "Don't run!", "Let's run!", 'Run fast!', 'Good job!'],
  ['看到妹妹要摸很燙的鍋子', "Don't touch it!", 'Touch it, please.', "Let's eat!", 'Good job!'], ['朋友生病了，希望他快點好', 'Get well soon!', 'Happy birthday!', 'Good job!', "You're welcome."],
  ['想向朋友介紹自己的妹妹', 'This is my sister.', "I'm your sister.", 'Where is my sister?', 'Is this my sister?'], ['東西太重，想請人幫忙', 'Help me, please.', 'Thank you!', "You're welcome.", 'Be quiet, please.'],
  ['晚餐做好了，叫大家來吃', "Let's eat!", 'Good night!', "Don't eat!", 'Sit down and write.'], ['想請同學把窗戶打開', 'Open the window, please.', 'Close the window, please.', 'Open the book, please.', 'Clean the window, please.'],
  ['覺得風太大，想請同學關窗', 'Close the window, please.', 'Open the window, please.', 'Close the book, please.', 'Clean the window, please.'], ['比賽前幫朋友加油', 'Good luck!', 'Good night!', "I'm sorry.", "You're welcome."],
  ['想請老師看看你畫的圖', 'Look at my picture.', 'Listen to me.', 'Close your book.', 'Look at the clock.'], ['想請大家聽你說', 'Listen to me, please.', 'Look at the board, please.', 'Go home, please.', 'Sit down, please.'],
  ['要開始上英語課，請大家打開書', 'Open your books, please.', 'Close your books, please.', 'Open the door, please.', 'Line up, please.'], ['剛睡醒，看見爸爸', 'Good morning!', 'Good night!', 'Good afternoon!', 'Goodbye!'],
];
/** 指令：同一樣東西有兩種做法 */
const DO: [string, string, string, string][] = [['open', '打開', 'close', '關上'], ['touch', '摸', 'look at', '看'], ['draw', '畫', 'find', '找'], ['wash', '洗', 'use', '用']];
const DO_TO: [string, string][][] = [[['the door', '門'], ['the window', '窗戶'], ['the box', '箱子'], ['the bag', '袋子']], [['the cat', '貓'], ['the bird', '鳥'], ['the flower', '花'], ['the tree', '樹']], [['a tree', '一棵樹'], ['a dog', '一隻狗'], ['a star', '一顆星星'], ['a flower', '一朵花']], [['the cup', '杯子'], ['the bowl', '碗'], ['the spoon', '湯匙'], ['the plate', '盤子']]];
const order = (r: Rng): { i: number; k: 0 | 1; o: [string, string]; p: [string, string] } => { const i = r.n(0, DO.length - 1), [o, p] = r.mix(DO_TO[i]!); return { i, k: r.n(0, 1) as 0 | 1, o: o!, p: p! }; };
const en1 = (i: number, k: 0 | 1, o: [string, string]): string => `${DO[i]![k * 2]} ${o[0]}`, zh1 = (i: number, k: 0 | 1, o: [string, string]): string => `${DO[i]![k * 2 + 1]}${o[1]}`;

// ── 時刻與星期 ───────────────────────────

const clockSlips = (t: number): number[] => { const m = t % 60; return [t + 60, t - 60, ...(m === 0 ? [t + 30] : [t - m]), ...(m === 15 ? [t + 35] : m === 50 ? [t - 35] : m === 30 || m === 40 ? [t - (m - (10 + m / 10))] : []), ...(m === 10 ? [t + 10] : m === 20 ? [t - 10] : [])]; };
const shift = [['明天', 1], ['後天', 2], ['昨天', -1], ['前天', -2], ['再過三天', 3], ['再過四天', 4]] as const;

const S = (id: string, unit: 'letters' | 'words' | 'basics', codes: string[], name: string, make: Skill['make']): Skill => ({ id, unitId: `english-II-${unit}`, codes, name, make });
const beFill: Make = (r) => { const { s, en, yes } = state(r); return draft(r, `${s.en} ___ ${en}.（${yes}。）`, BE[s.n], ['am', 'is', 'are', 'be'], `${whyBe(s)}：${s.en} ${BE[s.n]} ${en}.${s.n === 'p' && s.en.includes(' and ') ? ' and 連起來的是兩個人，不能用 is。' : ' be 要跟著主詞換樣子，不能直接用。'}`); };

export const GRADE3: readonly Skill[] = [
  S('word', 'words', ['Ac-II-3'], '生活單字', G([toEnglish(WORDS3)], [toChinese(WORDS3, WORDS3)], [describe])),
  S('group', 'words', ['Ac-II-3'], '單字分類', grouping(WORDS3)),
  S('number', 'words', ['Ac-II-3'], '英文數字', G([
    (r) => { const n = r.n(11, 99); return draft(r, `「${n}」的英文是哪一個？`, say(n), slips(n).slice(0, 4).map(say), `${n} 是 ${say(n)}，${tenOrTeen(n)}。-teen 和 -ty 很像，要看清楚字尾。`); },
    (r) => { const n = r.n(11, 99); return draft(r, `${say(n)} 是哪一個數？`, `${n}`, slips(n).slice(0, 4).map(String), `${say(n)} 是 ${n}，${tenOrTeen(n)}。-teen 和 -ty 很像，要看清楚字尾。`); },
  ], [
    (r) => { const n = r.n(13, 98), k = r.n(0, 1) ? 1 : -1; return draft(r, `數數的時候，${say(n)} 的${k > 0 ? '下' : '前'}一個數是哪一個？`, say(n + k), [n - k, n + k + 10, n + k - 10, n + 10].filter((x) => x > 0 && x < 100).map(say), `${say(n)} 是 ${n}，${k > 0 ? '下' : '前'}一個數是 ${n + k}，也就是 ${say(n + k)}。${n - k} 是另一邊的數。`); },
    (r) => { const d = r.of([2, 5, 10]), a = d === 2 ? r.n(1, 30) * 2 : d === 5 ? r.n(1, 14) * 5 : r.n(1, 6) * 10 + r.n(0, 9), x = a + 3 * d; return draft(r, `找規律：${[0, 1, 2].map((i) => say(a + i * d)).join(', ')}, ___`, say(x), [x + d, x - 1, x + 1, x + 10, x - 10].filter((y) => y > a + 2 * d && y < 100).map(say), `這些數是 ${a}、${a + d}、${a + 2 * d}，每次多 ${d}，下一個是 ${x}，也就是 ${say(x)}。`); },
  ], [
    (r) => { const [a, b] = names(r.mix, 2), x = r.n(8, 30), y = r.n(3, 19), [en, m] = r.of(HAVE), t = x + y; return draft(r, `${a} has ${say(x)} ${en}. ${b} has ${say(y)} ${en}. 兩人一共有幾${m}？`, say(t), [t + 10, t - 10, Math.abs(x - y), t + 1, t - 1].filter((n) => n > 1).map(say), `${say(x)} 是 ${x}，${say(y)} 是 ${y}，${x} + ${y} = ${t}，英文是 ${say(t)}。先把英文換成數字再算。`); },
    (r) => { const x = r.n(15, 40), y = r.n(3, 12), [en, m] = r.of(HAVE), [a] = names(r.mix, 1), t = x - y; return draft(r, `${a} has ${say(x)} ${en}. 送給朋友 ${say(y)} ${m[0]}以後，還剩幾${m}？`, say(t), [x + y, t + 10, t - 10, t + 1, t - 1].filter((n) => n > 1).map(say), `${say(x)} 是 ${x}，${say(y)} 是 ${y}，${x} − ${y} = ${t}，英文是 ${say(t)}。送出去要用減的。`); },
  ])),
  S('letter', 'letters', ['Aa-II-1'], '字母順序', G([
    (r) => { const i = r.n(0, 24); return draft(r, `字母順序裡，${ABC[i]} 的下一個字母是哪一個？`, ABC[i + 1]!, around(i), `順序是 ${ABC.slice(Math.max(0, i - 1), i + 3).join('、')}，${ABC[i]} 的下一個是 ${ABC[i + 1]}。${i > 0 ? `${ABC[i - 1]} 在它的前面。` : '再下一個才是 C。'}`); },
    (r) => { const i = r.n(1, 25); return draft(r, `字母順序裡，${ABC[i]} 的前一個字母是哪一個？`, ABC[i - 1]!, around(i), `順序是 ${ABC.slice(Math.max(0, i - 2), i + 2).join('、')}，${ABC[i]} 的前一個是 ${ABC[i - 1]}。${i < 25 ? `${ABC[i + 1]} 在它的後面。` : 'X 還要再前面一個。'}`); },
    (r) => { const i = r.n(1, 24); return draft(r, `哪一個字母排在 ${ABC[i - 1]} 和 ${ABC[i + 1]} 的中間？`, ABC[i]!, around(i).filter((c) => c !== ABC[i - 1] && c !== ABC[i + 1]).concat(ABC[(i + 13) % 26]!, ABC[(i + 9) % 26]!).filter((c) => c !== ABC[i - 1] && c !== ABC[i + 1]), `順序是 ${ABC.slice(i - 1, i + 2).join('、')}，中間是 ${ABC[i]}。從前面幾個字母唱下來，就能找到位置。`); },
  ], [(r) => {
    const four = r.mix(ABC).slice(0, 4), sorted = [...four].sort(), k = r.n(0, 3);
    return draft(r, `把 ${list(four)} 照字母順序排好，第${'一二三四'[k]}個是哪一個？`, sorted[k]!, four, `照順序排是 ${list(sorted)}，第${'一二三四'[k]}個是 ${sorted[k]}。題目裡的先後不是字母順序。`);
  }], [(r) => {
    const w = r.of(WORDS3.filter((x) => /^[a-z]+$/.test(x.en))), mate = r.of(WORDS3.filter((x) => /^[a-z]+$/.test(x.en) && x.en !== w.en && x.en[0] === w.en[0] && x.en[1] !== w.en[1]).concat(w));
    if (mate === w) return null;
    const rest = r.mix(WORDS3.filter((x) => /^[a-z]+$/.test(x.en) && x.en[0] !== w.en[0])).slice(0, 2);
    if (rest[0]!.en[0] === rest[1]!.en[0]) return null;
    const four = r.mix([w.en, mate.en, ...rest.map((x) => x.en)]), sorted = [...four].sort(), last = r.n(0, 1) === 1, a = sorted[last ? 3 : 0]!;
    if (a !== w.en && a !== mate.en) return null;
    return draft(r, `照字典的順序排，${list(four)} 哪一個排在最${last ? '後' : '前'}面？`, a, four, `先比第一個字母，一樣就比第二個。順序是 ${list(sorted)}。${w.en} 和 ${mate.en} 都是 ${w.en[0]} 開頭，要比第二個字母。`);
  }])),
  S('cases', 'letters', ['Aa-II-2'], '大小寫', G([
    (r) => { const c = r.of(Object.keys(TWINS)), up = r.n(0, 1) === 1, show = (x: string) => (up ? x.toUpperCase() : x); return draft(r, `${up ? '小' : '大'}寫字母 ${up ? c : c.toUpperCase()} 的${up ? '大' : '小'}寫是哪一個？`, show(c), [...TWINS[c]!].map(show), `大寫 ${c.toUpperCase()} 的小寫是 ${c}。${show(TWINS[c]![0]!)} 的${up ? '小' : '大'}寫是 ${up ? TWINS[c]![0] : TWINS[c]![0]!.toUpperCase()}，形狀有點像，要分清楚。`); },
  ], [
    (r) => { const w = r.of(WORDS3.filter((x) => /^[a-z]{3,8}$/.test(x.en))), bad = misread(w.en); return bad.length < 3 ? null : draft(r, `把 ${w.en.toUpperCase()} 全部改成小寫，是哪一個？`, w.en, bad, `一個一個對：${[...w.en.toUpperCase()].join('、')} 的小寫是 ${[...w.en].join('、')}，合起來是 ${w.en}（${w.zh}）。b 和 d、p 和 q、n 和 u 最容易看反。`); },
  ], [
    (r) => {
      const [a, b] = names(r.mix, 2) as [string, string], n = r.of(HELD).en, c = r.of(COLORS).en, d = r.of(DAYS), up = (s: string, w: string) => s.replace(new RegExp(`\\b${w}\\b`), cap(w));
      const [good, wrong, why] = r.of<[string, string[], string]>([
        [`${a} is my friend.`, [`${a.toLowerCase()} is my friend.`, `${a} is my Friend.`, `${a} Is my friend.`], `${a} 是名字`],
        [`My name is ${a}.`, [`My name is ${a.toLowerCase()}.`, `my name is ${a}.`, `My Name is ${a}.`], `${a} 是名字`],
        [`${a} and I have ${an(n)}.`, [`${a} and i have ${an(n)}.`, up(`${a} and I have ${an(n)}.`, n), `${a.toLowerCase()} and I have ${an(n)}.`], `${a} 是名字，I（我）永遠大寫`],
        [`This is my ${n}.`, [`this is my ${n}.`, `This is my ${cap(n)}.`, `This Is my ${n}.`], '句子的第一個字母要大寫'],
        [`I like ${b}'s ${n}.`, [`i like ${b}'s ${n}.`, `I like ${b.toLowerCase()}'s ${n}.`, `I like ${b}'s ${cap(n)}.`], `${b} 是名字，I（我）永遠大寫`],
        [`Today is ${d}.`, [`Today is ${d.toLowerCase()}.`, `today is ${d}.`, `Today Is ${d}.`], `${d} 是星期的名稱`],
        [`The ${n} is ${c}.`, [`The ${n} is ${cap(c)}.`, `The ${cap(n)} is ${c}.`, `the ${n} is ${c}.`], '顏色和東西都用小寫'],
      ]);
      return draft(r, '哪一句的大小寫完全正確？', good, wrong, `句子開頭、人名、星期和 I 要大寫，其他用小寫。這一句裡，${why}。`);
    },
  ])),
  S('spell', 'letters', ['Ab-II-4'], '拼字', G([vowelGap(WORDS3)], [rightSpelling(WORDS3, taken, 4)], [unscramble(WORDS3, 3, 6)])),
  S('phonics', 'letters', ['Ab-II-1', 'Ab-II-4'], '短母音與押韻', G([(r) => {
    const s = r.of(SOUNDS), a = other(r, SOUNDS.filter((x) => x.v === s.v && x.end !== s.end), s), w = r.mix(Object.keys(SHORT).filter((v) => v !== s.v)).slice(0, 3).map((v) => r.of(SOUNDS.filter((x) => x.v === v)));
    return draft(r, `哪一個字中間的母音，和 ${s.en} 的一樣？`, a.en, w.map((x) => x.en), `${s.en} 和 ${a.en} 中間都是短母音 ${s.v}。${w.map((x) => `${x.en} 中間是 ${x.v}`).join('，')}，唸起來不同。`);
  }], [(r) => {
    const s = r.of(RHYMED), a = r.of(rhymes(s)), no = SOUNDS.filter((x) => x.end !== s.end), w = [r.of(no.filter((x) => x.head === s.head).concat(no)), r.of(no.filter((x) => x.v === s.v)), r.of(no.filter((x) => x.end[1] === s.end[1]).concat(no)), r.of(no)];
    return draft(r, `哪一個字和 ${s.en} 押韻（後面的音都一樣）？`, a.en, w.map((x) => x.en), `${s.en} 和 ${a.en} 後面都是 -${s.end}，只有開頭不同，所以押韻。${w[0]!.en} 的後面是 -${w[0]!.end}，不一樣。`);
  }], [(r) => {
    const a = r.of(RHYMED), hint = r.of(rhymes(a)), h = r.of(SOUNDS.filter((x) => x.head === a.head && x !== a).concat(a));
    const same = rhymes(a).filter((x) => x !== hint), w = [...r.mix(same).slice(0, 1), ...r.mix(SOUNDS.filter((x) => x.head === a.head && x.end !== a.end && x !== h)).slice(0, 2), hint, h];
    return h === a || h === hint ? null : draft(r, `我和 ${hint.en} 押韻，開頭的音和 ${h.en} 一樣。我是哪一個字？`, a.en, w.map((x) => x.en), `和 ${hint.en} 押韻，後面是 -${a.end}；開頭和 ${h.en} 一樣是 ${a.head}，合起來是 ${a.en}（${a.zh}）。兩個條件都要符合。`);
  }, (r) => {
    const s = r.of(RHYMED), a = r.of(rhymes(s)), w = [s, ...r.mix([...rhymes(s).filter((x) => x !== a), ...SOUNDS.filter((x) => x.head === a.head && x !== a)]).slice(0, 2)];
    return draft(r, `把 ${s.en} 的第一個字母換成 ${a.head}，變成的字是什麼意思？`, a.zh, w.map((x) => x.zh), `${s.en} 換成 ${a.head} 開頭是 ${a.en}，意思是「${a.zh}」。${s.en} 本來是「${s.zh}」。`);
  }])),
  S('be', 'basics', ['B-II-1'], 'am、is、are', G([beFill], [(r) => {
    const { s, en, no } = state(r), be = BE[s.n], bad = other(r, ['am', 'is', 'are'], be);
    return draft(r, `「${no}。」英文怎麼說？`, `${s.en} ${be} not ${en}.`, [`${s.en} ${bad} not ${en}.`, `${s.en} not ${be} ${en}.`, `${s.en} not ${en}.`], `${whyBe(s)}，not 放在 ${be} 的後面。中文可以只說「不」，英文不能漏掉 ${be}。`);
  }], [(r) => {
    const { s, en, yes, no } = state(r);
    if (s.en === 'We' || s.en === 'Ben and I' || /^Your/.test(s.en)) return null;
    const { q, pro, be } = asked(s), P = pro === 'I' ? 'I' : cap(pro), ok = r.n(0, 1) === 1, zh = (ok ? yes : no).replace(s.zh, pro === 'I' ? '我' : { he: '他', she: '她', it: PET.test(s.en) ? '牠' : '它', they: PET.test(s.en) ? '牠們' : ITEMS.includes(s) ? '它們' : '他們' }[pro]!), wrong = pro === 'he' ? 'she' : pro === 'she' ? 'he' : pro === 'it' ? 'they' : pro === 'they' ? 'it' : 'you';
    const line = (yep: boolean, p: string, b: string) => (yep ? `Yes, ${p} ${b}.` : `No, ${p}${isnt(b)}.`), helper = pro === 'I' || pro === 'they' ? 'do' : 'does', A = P === 'I' ? 'I' : pro;
    return draft(r, `A: ${cap(be === 'am' ? 'are' : be)} ${q} ${en}?\nB: ___（${ok ? '對' : '不'}，${zh}。）`, line(ok, A, be), [line(!ok, A, be), ok ? `Yes, ${A} ${helper}.` : `No, ${A} ${helper}n't.`, line(ok, wrong, wrong === 'you' || wrong === 'they' ? 'are' : 'is')], `問句用 ${cap(be === 'am' ? 'are' : be)} 開頭，回答也用 be 動詞，不用 ${helper}。${pro === 'I' ? 'you 問的是「你」，回答要換成 I' : `${s.en} 回答時換成 ${pro}`}。`);
  }])),
  S('plural', 'basics', ['Ac-II-3', 'B-II-1'], '一個和很多個', G([
    (r) => { const n = r.of(COUNT3), one = an(n.en), wrong = one.startsWith('an ') ? 'a' : 'an'; return n.en === 'sheep' ? null : draft(r, `「一${n.m}${n.zh}」是哪一個？`, one, [`${wrong} ${n.en}`, `${one.split(' ')[0]} ${plural(n.en)}`, `${wrong} ${plural(n.en)}`], `${n.en} 的開頭${one.startsWith('an ') ? '是母音，前面用 an' : '不是母音，前面用 a'}。只有一${n.m}，不用變成 ${plural(n.en)}。`); },
    (r) => { const n = r.of(COUNT3), [en, zh] = r.of([['old', '舊的'], ['orange', '橘色的'], ['big', '大的'], ['new', '新的'], ['red', '紅色的'], ['small', '小的']] as const), one = an(`${en} ${n.en}`), [a, b] = one.startsWith('an ') ? ['an', 'a'] : ['a', 'an']; return n.en === 'sheep' || /^(orange|baby|boy|girl)$/.test(n.en) || (en === 'old' && !THINGS.includes(n)) || (en === 'new' && !THINGS.includes(n)) ? null : draft(r, `「一${n.m}${zh}${n.zh}」是哪一個？`, one, [`${b} ${en} ${n.en}`, `${a} ${en} ${plural(n.en)}`, `${a} ${n.en} ${en}`], `a 和 an 要看後面第一個字的開頭：${en} 的開頭${a === 'an' ? '是母音，用 an' : '不是母音，用 a'}。形容的字要放在 ${n.en} 前面。`); },
  ], [
    (r) => { const n = r.of(COUNT3.filter((x) => x.en !== 'mango')), k = r.n(2, 12), p = plural(n.en), w = n.en, y = /[^aeiou]y$/.test(w), all = [w, `${w}s`, ...(w.endsWith('e') ? [] : [`${w}es`]), `${w}'s`, `a ${w}`].filter((x) => x !== p); return draft(r, `「${k === 2 ? '兩' : k} ${n.m}${n.zh}」是哪一個？`.replace('兩 ', '兩'), `${say(k)} ${p}`, all.slice(0, 3).map((x) => `${say(k)} ${x}`), `${k === 2 ? '兩' : k} ${n.m}超過一${n.m}，要用複數 ${p}${odd(w) ? '，這個字的複數比較特別，要單獨記' : /es$/.test(p) && !/e$/.test(w) ? (y ? '，字尾是子音加 y，把 y 改成 ies' : '，字尾是 s、x、ch、sh 或 o，要加 es') : '，字尾加 s'}。`.replace('兩 ', '兩')); },
  ], [
    (r) => { const [n, m] = r.mix(COUNT3.filter((x) => !['sheep', 'boy', 'girl', 'baby', 'door', 'star', 'elephant', 'bus', 'tree', 'bear'].includes(x.en))) as [Noun, Noun], k = r.n(2, 9), one = an(n.en), bad = (one.startsWith('an ') ? 'a ' : 'an ') + n.en, say2 = (a: string, b: string) => `I have ${a} and ${say(k)} ${b}.`; return draft(r, `「我有一${n.m}${n.zh}和${k === 2 ? '兩' : ` ${k} `}${m.m}${m.zh}。」英文怎麼說？`, say2(one, plural(m.en)), [say2(bad, plural(m.en)), say2(one, m.en), say2(`${one.split(' ')[0]} ${plural(n.en)}`, m.en)], `一${n.m}用 ${one}，${k === 2 ? '兩' : `${k} `}${m.m}要用複數 ${plural(m.en)}。前後兩個地方都要看。`); },
  ])),
  S('can', 'basics', ['B-II-1'], '會不會：can', G([(r) => {
    const s = r.of(FOLK), [v, zh] = r.of(CAN), yes = r.n(0, 2) > 0, c = yes ? 'can' : "can't";
    return draft(r, `「${s.zh}${yes ? '' : '不'}會${zh}。」英文怎麼說？`, `${s.en} ${c} ${v}.`, [`${s.en} ${c} ${tail(v, es)}.`, `${s.en} ${c} ${tail(v, ing)}.`, yes ? `${s.en} cans ${v}.` : `${s.en} not can ${v}.`, `${s.en} ${BE[s.n]} ${c} ${v}.`], `can 後面的動詞用原來的樣子：${v}。不管主詞是誰，can 都不加 s，前面也不加 ${BE[s.n]}。`);
  }], [(r) => {
    const s = r.of(FOLK.filter((x) => !['We', 'Ben and I'].includes(x.en))), [v] = r.of(CAN), { q, pro } = asked(s), ok = r.n(0, 1) === 1, zh = pro === 'I' ? '我' : { he: '他', she: '她', they: '他們' }[pro]!, h = pro === 'I' || pro === 'they' ? 'do' : 'does', be = pro === 'I' ? 'am' : pro === 'they' ? 'are' : 'is';
    return draft(r, `A: Can ${q} ${v}?\nB: ___（${ok ? '會' : `不，${zh}不會`}。）`, ok ? `Yes, ${pro} can.` : `No, ${pro} can't.`, ok ? [`No, ${pro} can't.`, `Yes, ${pro} ${h}.`, `Yes, ${pro} ${be}.`] : [`Yes, ${pro} can.`, `No, ${pro} ${h}n't.`, `No, ${pro}${isnt(be)}.`], `問句用 Can 開頭，回答也用 can 或 can't，不用 ${h} 或 ${be}。${pro === 'I' ? '問 you，回答時換成 I。' : `${s.en} 回答時換成 ${pro}。`}`);
  }], [(r) => {
    const [a, b] = names(r.mix, 2) as [string, string], vs = r.mix(CAN).slice(0, 3).map(([v]) => v), one = r.n(0, 2), skills: Record<string, boolean[]> = { [a]: vs.map((_, i) => i !== one), [b]: vs.map((_, i) => i === one) };
    const say1 = (who: string, i: number, yes: boolean) => `${who} ${yes ? 'can' : "can't"} ${vs[i]}.`, facts = [a, b].flatMap((w) => vs.map((_, i) => [w, i] as const)), [t, ...rest] = r.mix(facts), good = say1(t![0], t![1], skills[t![0]]![t![1]]!);
    const zh = vs.map((v) => CAN.find(([x]) => x === v)![1]), show = (w: string) => `${w} 會${zh.filter((_, i) => skills[w]![i]).join('、')}，不會${zh.filter((_, i) => !skills[w]![i]).join('、')}。`;
    return draft(r, `${show(a)}\n${show(b)}\n哪一句是對的？`, good, rest.slice(0, 3).map(([w, i]) => say1(w, i, !skills[w]![i])), `can 是會，can't 是不會。${t![0]} ${skills[t![0]]![t![1]] ? '會' : '不會'}${zh[t![1]]}，所以這一句對；其他三句都把會和不會說反了。`);
  }])),
  S('like', 'basics', ['B-II-1'], '喜歡什麼：like', G([(r) => {
    const s = r.of(FOLK.filter((x) => x.n !== 's')), n = r.of(LIKED), p = plural(n.en), yes = r.n(0, 1) === 1;
    return yes ? draft(r, `「${s.zh}喜歡${n.zh}。」英文怎麼說？`, `${s.en} like ${p}.`, [`${s.en} likes ${p}.`, `${s.en} like a ${p}.`, `${s.en} liking ${p}.`, `${s.en} ${BE[s.n]} liking ${p}.`].slice(0, 3), `主詞 ${s.en} 後面的 like 不加 s。說喜歡一種東西，要用複數 ${p}，前面不加 a。`)
      : draft(r, `「${s.zh}不喜歡${n.zh}。」英文怎麼說？`, `${s.en} don't like ${p}.`, [`${s.en} not like ${p}.`, `${s.en} no like ${p}.`, `${s.en} don't likes ${p}.`, `${s.en} like not ${p}.`], `一般動詞的「不」要用 don't，後面接 like 原來的樣子。不能像中文那樣，只在 like 前面放 not 或 no。`);
  }], [(r) => {
    const n = r.of(LIKED), m = other(r, LIKED.filter((x) => x.en !== n.en)), p = plural(n.en), yes = r.n(0, 1) === 1;
    return draft(r, `A: ___\nB: ${yes ? `Yes, I do. I like ${p} very much.` : `No, I don't. I don't like ${p}.`}`, `Do you like ${p}?`, [`Are you like ${p}?`, `Do you like ${plural(m.en)}?`, `What do you like?`], `回答用 do，問句就用 Do you like …? 開頭。回答說的是 ${p}（${n.zh}），不是 ${plural(m.en)}（${m.zh}）。`);
  }, (r) => {
    const s = r.of(FOLK.filter((x) => x.pro === 'they' || x.en === 'You')), n = r.of(LIKED), { q, pro } = asked(s), yes = r.n(0, 1) === 1, be = pro === 'I' ? 'am' : 'are', zh = pro === 'I' ? '我' : '他們';
    return draft(r, `A: Do ${q} like ${plural(n.en)}?\nB: ___（${yes ? '對' : '不'}，${zh}${yes ? '' : '不'}喜歡。）`, yes ? `Yes, ${pro} do.` : `No, ${pro} don't.`, yes ? [`No, ${pro} don't.`, `Yes, ${pro} ${be}.`, `Yes, ${pro} can.`] : [`Yes, ${pro} do.`, `No, ${pro}${isnt(be)}.`, `No, ${pro} can't.`], `問句用 Do 開頭，回答也用 do 或 don't。用 ${be} 回答的是 Are …? 的問句。`);
  }], [(r) => {
    const [a, b] = names(r.mix, 2) as [string, string], [x, y, z, o] = r.mix(r.of(SHARE)) as [Word, Word, Word, Word], pair = r.mix([x, y]), pair2 = r.mix([x, z]), k = r.n(0, 2), ans = [x, y, z][k]!;
    const ask = ['兩個人都喜歡什麼？', `只有 ${a} 喜歡什麼？`, `只有 ${b} 喜歡什麼？`][k]!, L = (w: Word[]) => `I like ${some(w[0]!)} and ${some(w[1]!)}.`;
    return draft(r, `${a}: ${L(pair)}\n${b}: ${L(pair2)}\n${ask}`, ans.zh, [x, y, z, o].map((w) => w.zh), `兩個人都說到 ${some(x)}（${x.zh}）。${some(y)}（${y.zh}）只有 ${a} 說，${some(z)}（${z.zh}）只有 ${b} 說。`);
  }])),
  S('place', 'basics', ['B-II-1'], '東西在哪裡', G([(r) => {
    const [en, zh, ps] = r.of(SPOTS), [o, oz] = r.of(SMALL), p = r.of(ps);
    return o === en ? null : draft(r, `The ${o} is ___ the ${en}.（${oz}在${zh}${PREP[p]}。）`, p, ['in', 'on', 'under', 'by'], `${p} 是「在……${PREP[p]}」。${Object.entries(PREP).filter(([k]) => k !== p).map(([k, v]) => `${k} 是${v}`).join('，')}。`);
  }], [(r) => {
    const [en, zh, ps] = r.of(SPOTS.filter(([s]) => s !== 'door' && s !== 'tree')), [o, oz] = r.of(SMALL), p = r.of(ps), bad = other(r, Object.keys(PREP), p), Q = r.n(0, 2) === 0;
    if (o === en) return null;
    return Q ? draft(r, `「${oz}在${zh}${PREP[p]}嗎？」英文怎麼問？`, `Is the ${o} ${p} the ${en}?`, [`Is the ${o} ${bad} the ${en}?`, `Is the ${en} ${p} the ${o}?`, `Does the ${o} ${p} the ${en}?`], `問「在不在」把 Is 放到最前面，${p} 是「${PREP[p]}」。先說 ${o}（${oz}），再說它在哪裡。`)
      : draft(r, `「${oz}在${zh}${PREP[p]}。」英文怎麼說？`, `The ${o} is ${p} the ${en}.`, [`The ${o} is ${bad} the ${en}.`, `The ${en} is ${p} the ${o}.`, `The ${o} is the ${en} ${p}.`, `The ${o} ${p} is the ${en}.`], `先說 ${o}（${oz}），再說 is ${p} the ${en}。${p} 要放在 the ${en} 前面，和中文的順序不同；兩樣東西對調，意思就反了。`);
  }], [(r) => {
    const [en, zh, ps] = r.of(SPOTS.filter(([, , p]) => p.length >= 3 && !p.includes('in'))), three = r.mix(ps).slice(0, 3), an3 = r.mix(KIN).slice(0, 4), k = r.n(0, 2);
    return draft(r, `${three.map((p, i) => `The ${an3[i]![0]} is ${p} the ${en}.`).join(' ')}\n在${zh}${PREP[three[k]!]}的是誰？`, an3[k]![1], an3.map(([, z]) => z), `${PREP[three[k]!]}是 ${three[k]}，那一句說的是 ${an3[k]![0]}（${an3[k]![1]}）。${three.map((p, i) => `${an3[i]![1]}在${PREP[p]}`).join('，')}。`);
  }, (r) => {
    const [o, oz] = r.of(SMALL), [box, bz] = r.of([['box', '箱子'], ['bag', '袋子'], ['hat', '帽子']] as const), [en, zh, ps] = r.of(SPOTS.filter(([, , p]) => !p.includes('in'))), p = r.of(ps), p2 = other(r, Object.keys(PREP).filter((x) => x !== 'in'), p);
    return draft(r, `The ${o} is in the ${box}. The ${box} is ${p} the ${en}.\n${oz}在哪裡？`, `${zh}${PREP[p]}的${bz}裡`, [`${zh}${PREP[p2]}的${bz}裡`, `${bz}${PREP[p]}的${zh}上`, `${zh}${PREP[p]}，${bz}外面`], `in the ${box} 是在${bz}裡，而${bz}在${zh}${PREP[p]}（${p}）。兩句合起來，才知道${oz}在哪裡。`);
  }])),
  S('ask', 'basics', ['B-II-1', 'Ac-II-2'], '問和答', G([(r) => {
    const [x, ...w] = r.mix(ASKS).slice(0, 4) as [Ask, ...Ask[]], q = x.q(r);
    return draft(r, `A: ${q}\nB: ___`, x.a(r), w.map((y) => y.a(r)), `${q} 問的是${x.about}。其他三句回答的是${w.map((y) => y.about).join('、')}，答非所問。`);
  }], [(r) => {
    const [x, ...w] = r.mix(ASKS).slice(0, 4) as [Ask, ...Ask[]], a = x.a(r);
    return draft(r, `A: ___\nB: ${a}`, x.q(r), w.map((y) => y.q(r)), `${a} 說的是${x.about}，所以 A 問的也是${x.about}。其他三句問的是${w.map((y) => y.about).join('、')}。`);
  }], [(r) => {
    const n = r.of(LOVED), [x, ...w] = r.mix(SAME).slice(0, 4) as [(typeof SAME)[number], ...(typeof SAME)[number][]], q = x[1](n);
    return draft(r, `A: ${q}\nB: ___`, x[2](n, r), w.map((y) => y[2](n, r)), `${q} 問的是「${x[0]}」。每一句都說到 ${n.en}（${n.zh}），但其他三句回答的是「${w.map((y) => y[0]).join('」「')}」。`);
  }])),
  S('say', 'basics', ['Ac-II-2', 'C-II-1'], '生活用語', G([(r) => {
    const [when, a, ...w] = r.of(POLITE);
    return draft(r, `${when}，可以說什麼？`, a, w, `這時候說 ${a} 最合適。${w[0]} 要用在別的時候，在這裡說不合適。`);
  }], [(r) => {
    const { i, k, o, p } = order(r), no = r.n(0, 1) === 1, d = (1 - k) as 0 | 1, t = no ? '不要' : '';
    return draft(r, `老師說：${no ? `Don't ${en1(i, k, o)}.` : `${cap(en1(i, k, o))}, please.`}\n這句話是什麼意思？`, `${t}${zh1(i, k, o)}`, [`${no ? '' : '不要'}${zh1(i, k, o)}`, `${t}${zh1(i, d, o)}`, `${t}${zh1(i, k, p)}`], `${DO[i]![k * 2]} 是「${DO[i]![k * 2 + 1]}」，${o[0]} 是${o[1]}。${no ? "前面有 Don't，表示「不要」。" : "句子前面沒有 Don't，所以是要做，不是不要做。"}`);
  }], [(r) => {
    const x = order(r), y = order(r), dx = (1 - x.k) as 0 | 1, dy = (1 - y.k) as 0 | 1;
    if (x.i === y.i) return null;
    const show = (a: string, b: string) => `先${a}，再${b}`, A = zh1(x.i, x.k, x.o), B = zh1(y.i, y.k, y.o);
    return draft(r, `老師說：${cap(en1(x.i, x.k, x.o))}. Then ${en1(y.i, y.k, y.o)}.\n應該怎麼做？`, show(A, B), [show(B, A), show(zh1(x.i, dx, x.o), B), show(A, zh1(y.i, dy, y.o))], `第一句是${A}，then 是「然後」，接著才${B}。順序和動作都要對。`);
  }])),
  S('time', 'words', ['Ac-II-3', 'B-II-1'], '時刻與星期', G([
    (r) => { const t = r.n(1, 12) * 60 + r.of([0, 10, 15, 20, 30, 40, 50]); return draft(r, `時鐘是 ${digits(t)}，英文怎麼說？`, `It's ${oclock(t)}.`, clockSlips(t).slice(0, 5).map((x) => `It's ${oclock(x + 720)}.`), `先說幾點，再說幾分：${digits(t)} 是 ${oclock(t)}。${t % 60 === 0 ? "整點才用 o'clock。" : '要分清楚 -teen 和 -ty。'}`); },
    (r) => { const t = r.n(1, 12) * 60 + r.of([0, 10, 15, 20, 30, 40, 50]); return draft(r, `It's ${oclock(t)}. 現在是幾點？`, digits(t), clockSlips(t).slice(0, 5).map((x) => digits(x + 720)), `${oclock(t)} 先說幾點，再說幾分，是 ${digits(t)}。${t % 60 === 0 ? "o'clock 用在整點。" : '要分清楚 -teen 和 -ty。'}`); },
  ], [
    (r) => { const i = r.n(0, 6), [zh, d] = r.of(shift), at = (n: number) => DAYS[(i + n + 7) % 7]!; return draft(r, `今天是 ${at(0)}，${zh}是星期幾？`, at(d), [-2, -1, 1, 2, 3, 4].map(at), `${at(0)} 是星期${'日一二三四五六'[i]}，${zh}是星期${'日一二三四五六'[(i + d + 7) % 7]}，英文是 ${at(d)}。Tuesday 和 Thursday 很像，要看清楚。`); },
    (r) => { const i = r.n(0, 6), at = (n: number) => DAYS[(i + n + 7) % 7]!; return draft(r, `星期${'日一二三四五六'[i]}的英文是哪一個？`, at(0), [-2, -1, 1, 2, 3].map(at), `星期${'日一二三四五六'[i]}是 ${at(0)}，前一天是 ${at(-1)}，後一天是 ${at(1)}。Tuesday 和 Thursday 很像，要看清楚。`); },
    (r) => { const i = r.n(0, 6), at = (n: number) => DAYS[(i + n + 7) % 7]!; return draft(r, `哪一天在 ${at(-1)} 和 ${at(1)} 的中間？`, at(0), [-3, -2, 2, 3].map(at), `順序是 ${at(-1)}、${at(0)}、${at(1)}，中間是 ${at(0)}（星期${'日一二三四五六'[i]}）。`); },
  ], [
    (r) => {
      const ppl = names(r.mix, 4), h = r.n(6, 7) * 60, ts = r.mix([10, 13, 14, 15, 20, 30, 40, 50, 0]).slice(0, 3).map((m) => h + m).concat(h + r.of([-10, 70])), order4 = r.mix([0, 1, 2, 3]), first = r.n(0, 1) === 1, t = order4.map((i) => ts[i]!), best = t.indexOf(first ? Math.min(...t) : Math.max(...t));
      return draft(r, `早上起床的時間：\n${ppl.map((p, i) => `${p}: ${oclock(t[i]!)}`).join('\n')}\n誰最${first ? '早' : '晚'}起床？`, ppl[best]!, ppl, `換成數字再比：${ppl.map((p, i) => `${p} ${digits(t[i]!)}`).join('、')}。最${first ? '早' : '晚'}的是 ${ppl[best]}。`);
    },
    (r) => { const t = r.n(8, 11) * 60 + r.of([0, 10, 20, 30]), d = r.of([10, 20, 30, 40, 50]), [zh] = r.of([['上課'], ['吃點心'], ['開始比賽'], ['出發']] as const), e = t + d; return draft(r, `現在是 ${oclock(t)}，再過 ${d} 分鐘要${zh}。那時是幾點？`, `It's ${oclock(e)}.`, [e + 60, e - 60, t - d, e + 10, e - 10].map((x) => `It's ${oclock(x + 720)}.`), `${oclock(t)} 是 ${digits(t)}，再過 ${d} 分鐘是 ${digits(e)}，英文是 ${oclock(e)}。滿 60 分鐘就進成 1 小時。`); },
  ])),
  S('sign', 'basics', ['Ac-II-3', 'B-II-1'], '招牌與標示', SIGN3),
  S('note', 'basics', ['Ac-II-3', 'B-II-1'], '看懂短便條', NOTE3),
  S('lost', 'basics', ['Aa-II-2', 'B-II-1'], '少了什麼', LOST3),
];
