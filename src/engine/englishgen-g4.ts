/** 四年級英語的出題句型：A1。this、these、there is、have、進行式、位置、作息、標示與節慶。不出過去式和未來式 */
import { draft, G, grouping, other, rightSpelling, toChinese, toEnglish, unscramble, vowelGap } from './englishgen-core.ts';
import { LOST4 } from './englishgen-lost.ts';
import { BE, chatting, DEEDS, folk, inside, ONE, THINGS, two, why, yours, type Talk } from './englishgen-mid.ts';
import { READ4 } from './englishgen-read467.ts';
import { POOL4, WORDS4 } from './englishgen-words467.ts';
import { ALL_WORDS, an, cap, COUNT3, digits, oclock, PEOPLE, plural, say, type Noun, type Subject } from './englishgen-words.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const taken = new Set(ALL_WORDS.map((w) => w.en)), LETTERS4 = WORDS4.filter((w) => !['Chinese', 'English'].includes(w.en));
const EASY: readonly Noun[] = COUNT3.filter((n) => !['door', 'tree', 'bed', 'star', 'baby', 'boy', 'girl', 'desk', 'bus', 'bear', 'elephant', 'sheep'].includes(n.en));
const S = (id: string, unit: 'words' | 'sentences' | 'reading', codes: string[], name: string, make: Skill['make']): Skill => ({ id, unitId: `english-II-${unit}`, codes, name, make });

// ── 猜動物：每一種動物符合哪些線索；括號裡是說不準的 ─────────────────

const HINT: Record<string, string> = { two: 'It has two legs.', four: 'It has four legs.', six: 'It has six legs.', none: 'It has no legs.', fly: 'It can fly.', water: 'It lives in the water.', shell: 'It has a hard shell.', bw: 'It is black and white.', milk: 'It gives us milk.', honey: 'It makes honey.', nose: 'It has a long nose.', neck: 'It has a long neck.', ears: 'It has long ears.', green: 'It is green and it can jump.', web: 'It makes a web.', wings: 'It has beautiful wings.', small: 'It is very small.', big: 'It is very big.', night: 'It sleeps in the day.' };
const BEASTS: readonly (readonly [string, string, string, string])[] = [
  ['rabbit', '兔子', 'four ears', 'bw small'], ['elephant', '大象', 'four nose big', 'ears'], ['giraffe', '長頸鹿', 'four neck big', 'nose'], ['zebra', '斑馬', 'four bw', 'big'], ['cow', '乳牛', 'four milk', 'bw big'], ['turtle', '烏龜', 'four shell', 'water small green'], ['frog', '青蛙', 'four green small', 'water night'], ['bird', '鳥', 'two fly', 'bw small wings water'],
  ['owl', '貓頭鷹', 'two fly night', 'wings small'], ['penguin', '企鵝', 'two bw', 'water'], ['bee', '蜜蜂', 'six fly honey small', 'wings'], ['butterfly', '蝴蝶', 'six fly wings small', 'bw'], ['ant', '螞蟻', 'six small', 'fly'], ['fish', '魚', 'none water', 'small big bw wings'], ['whale', '鯨魚', 'none water big', 'bw'], ['snail', '蝸牛', 'none shell small', 'water night'], ['snake', '蛇', 'none', 'water green night big small bw'], ['spider', '蜘蛛', 'web small', 'night'],
];
const riddle: Make = (r) => {
  const b = r.of(BEASTS.filter((x) => x[2].includes(' '))), keys = r.mix(b[2].split(' ')).slice(0, 2), no = BEASTS.filter((x) => keys.some((k) => !`${x[2]} ${x[3]}`.split(' ').includes(k)));
  const near = no.filter((x) => keys.some((k) => x[2].split(' ').includes(k))), w = [...r.mix(near).slice(0, 2), ...r.mix(no)].filter((x, i, l) => l.indexOf(x) === i).slice(0, 3);
  return draft(r, `猜猜看：\n${keys.map((k) => HINT[k]).join(' ')}\n${r.of(['What is it?', '說的是哪一種動物？'])}`, b[0], w.map((x) => x[0]), `兩個線索都符合的是 ${b[0]}（${b[1]}）。${w.map((x) => `${x[0]} 是「${x[1]}」`).join('，')}，都有一個線索不合。`);
};

// ── 音節與重音 ─────────────────────────

const BEATS: Record<number, string[]> = {
  1: 'cat book milk green bread school fish tree chair moon rain cake lamp spoon desk black'.split(' '),
  2: 'tiger apple monkey pencil rabbit window zebra lemon ruler teacher doctor farmer mother brother yellow purple orange cookie salad robot kitchen hungry happy giraffe hotel'.split(' '),
  3: 'banana elephant computer umbrella hamburger tomato potato strawberry butterfly eraser papaya pineapple grandmother octopus dinosaur basketball bakery hospital December September'.split(' '),
  4: 'watermelon supermarket helicopter caterpillar'.split(' '),
};
const SECOND = 'banana computer umbrella tomato potato eraser papaya September December giraffe hotel guitar balloon spaghetti'.split(' '), FIRST = 'elephant hamburger strawberry butterfly pineapple grandmother octopus dinosaur basketball bakery hospital tiger apple monkey pencil rabbit window zebra lemon ruler yellow purple orange cookie salad robot kitchen teacher doctor farmer mother brother hungry'.split(' ');
const beats = (w: string): number => Number(Object.keys(BEATS).find((k) => BEATS[Number(k)]!.includes(w)));

// ── 位置、作息、標示、節慶 ────────────────────

const AT: readonly (readonly [string, string])[] = [['in', '裡面'], ['on', '上面'], ['under', '下面'], ['behind', '後面'], ['in front of', '前面'], ['next to', '旁邊']];
export const HOLD: readonly (readonly [string, string, readonly string[]])[] = [['box', '箱子', ['in', 'on', 'under', 'behind', 'in front of', 'next to']], ['bag', '袋子', ['in', 'on', 'under', 'behind', 'next to']], ['chair', '椅子', ['on', 'under', 'behind', 'in front of', 'next to']], ['door', '門', ['behind', 'in front of', 'next to']], ['desk', '書桌', ['on', 'under', 'behind', 'in front of', 'next to']], ['sofa', '沙發', ['on', 'under', 'behind', 'in front of', 'next to']], ['tree', '樹', ['under', 'behind', 'in front of', 'next to']], ['bed', '床', ['on', 'under', 'next to']]];
export const SMALL: readonly (readonly [string, string, string])[] = [['cat', '貓', '隻'], ['dog', '狗', '隻'], ['ball', '球', '顆'], ['key', '鑰匙', '把'], ['book', '書', '本'], ['hat', '帽子', '頂'], ['robot', '機器人', '個'], ['doll', '洋娃娃', '個'], ['umbrella', '雨傘', '把'], ['rabbit', '兔子', '隻']];
export const zhAt = (p: string): string => AT.find(([en]) => en === p)![1];
/** 一天的作息：英文（第三人稱）、中文 */
const DAY: readonly (readonly [string, string])[] = [['gets up', '起床'], ['eats breakfast', '吃早餐'], ['goes to school', '上學'], ['feeds the cat', '餵貓'], ['plays soccer', '踢足球'], ['does his homework', '寫功課'], ['takes a bath', '洗澡'], ['eats dinner', '吃晚餐'], ['goes to bed', '上床睡覺']];
const BOYS = ['Ben', 'Gavin', 'Allen', 'Hans', 'Peter'];
const stamp = (t: number): string => `${digits(t)} ${t < 720 ? 'a.m.' : 'p.m.'}`;
/** 照順序挑幾件事，配上越來越晚的時刻 */
const routine = (r: Rng, n: number): { t: number; en: string; zh: string }[] => {
  let t = 360 + r.n(0, 5) * 10;
  const at = r.mix(DAY.map((_, i) => i)).slice(0, n).sort((a, b) => a - b);
  return at.map((i) => { t = Math.max(t, [360, 390, 440, 980, 1000, 1080, 1140, 1090, 1230][i]!) + r.n(1, 5) * 10; return { t, en: DAY[i]![0], zh: DAY[i]![1] }; });
};
const SIGNS: readonly (readonly [string, string, string, string])[] = [
  ['Exit', '從這裡出去', '想離開這棟房子', 'way'], ['Entrance', '從這裡進去', '想走進城堡參觀', 'way'], ['Push', '這扇門要用推的', '想知道門怎麼打開，手要往前用力', 'door'], ['Pull', '這扇門要用拉的', '想知道門怎麼打開，手要往自己這邊用力', 'door'], ['Restroom', '這裡是洗手間', '想上廁所', 'room'], ['No Parking', '這裡不可以停車', '', 'no'], ['No Photos', '這裡不可以拍照', '', 'no'], ['Keep Off the Grass', '不可以踩草地', '', 'grass'],
  ['Keep Right', '請靠右邊走', '', 'right'], ['Danger', '這裡有危險', '', 'danger'], ['Ticket Office', '這裡賣票', '想買今晚看戲的票', 'ticket'], ['Lost and Found', '撿到或弄丟東西，來這裡問', '帽子不見了，想問有沒有人撿到', 'lost'], ['Sold Out', '東西全部賣完了', '', 'sold'], ['Out of Order', '東西壞了，不能用', '', 'order'], ['Staff Only', '只有工作人員可以進去', '', 'staff'], ['Free', '不用付錢', '想找不用錢的東西', 'free'],
  ['Elevator', '這裡有電梯', '腳受傷，不想爬樓梯', 'lift'], ['Information', '有問題可以來這裡問', '不知道圖書館怎麼走，想找人問', 'ask'], ['Please Wait Here', '請在這裡等', '', 'wait'], ['Slow Down', '請慢一點', '', 'slow'], ['Do Not Enter', '不可以進去', '', 'enter staff'], ['Do Not Disturb', '不要打擾裡面的人', '', 'quiet'],
];
type Sign = (typeof SIGNS)[number];
const PLACES = ['市集', '城堡的走廊', '圖書館', '戲院', '旅店', '車站'];
const apartSigns = (r: Rng, s: Sign, pool: readonly Sign[]): Sign[] => { const out = [s]; for (const x of r.mix(pool)) if (out.length < 4 && out.every((y) => !y[3].split(' ').some((k) => x[3].split(' ').includes(k)))) out.push(x); return out.slice(1); };
const signs = (s: Sign, rest: readonly Sign[]): string => `「${s[0]}」的意思是「${s[1]}」。${rest.map((x) => `「${x[0]}」是「${x[1]}」`).join('，')}。`;
/** 節日：英文、中文、在幾月、特別的東西或做的事、祝福的話 */
const FEASTS: readonly (readonly [string, string, string | null, readonly (readonly [string, string])[], string | null])[] = [
  ['Chinese New Year', '農曆新年', null, [['red envelopes', '紅包'], ['a big family dinner on New Year\'s Eve', '年夜飯'], ['lucky money from my grandparents', '爺爺奶奶給的壓歲錢']], 'Happy Chinese New Year!'], ['the Lantern Festival', '元宵節', null, [['many beautiful lanterns in the streets', '街上許多漂亮的燈籠'], ['sweet rice balls in soup', '湯圓']], null], ['the Dragon Boat Festival', '端午節', null, [['dragon boat races', '划龍舟'], ['rice dumplings in leaves', '粽子']], null],
  ['the Moon Festival', '中秋節', null, [['moon cakes', '月餅'], ['pomelos', '柚子']], 'Happy Moon Festival!'], ['Halloween', '萬聖節', 'October', [['pumpkin lanterns', '南瓜燈'], ['"Trick or treat!"', '「不給糖就搗蛋」']], 'Happy Halloween!'], ['Christmas', '耶誕節', 'December', [['a tree with lights', '掛著燈的樹'], ['Santa Claus', '耶誕老人'], ['gifts under a green tree', '綠色大樹下的禮物']], 'Merry Christmas!'],
  ["Mother's Day", '母親節', 'May', [['a card for Mom', '送給媽媽的卡片']], "Happy Mother's Day!"], ["Teachers' Day", '教師節', 'September', [['a card for my teacher', '送給老師的卡片']], "Happy Teachers' Day!"], ["Children's Day", '兒童節', 'April', [['a holiday for boys and girls', '小朋友的節日']], "Happy Children's Day!"],
];
const FEAST_LINE: readonly (readonly [string, string])[] = [['We see', '看得到'], ['We think of', '會想到'], ['Many people like', '很多人喜歡']];

// ── 一問一答 ─────────────────────────

const RIDES: readonly string[] = ['By bus.', 'By bike.', 'By train.', 'By car.', 'I walk to school.'], SPOTS = ['park', 'library', 'zoo', 'market', 'farm', 'museum'];
const TALKS: readonly Talk[] = [
  ['想要什麼', () => 'What do you want?', (r) => `I want some ${r.of(['milk', 'bread', 'noodles', 'soup', 'cookies'])}.`], ['正在做什麼', () => 'What are you doing?', (r) => { const a = r.of(DEEDS); return `I'm ${a.ing} ${a.rest}.`; }], ['最喜歡什麼顏色', () => "What's your favorite color?", (r) => `My favorite color is ${r.of(['blue', 'green', 'red', 'yellow', 'purple'])}.`],
  ['要去哪裡', () => 'Where are you going?', (r) => `I'm going to the ${r.of(SPOTS)}.`], ['怎麼上學', () => 'How do you go to school?', (r) => r.of(RIDES)], ['幾點起床', () => 'What time do you get up?', (r) => `At ${oclock(360 + r.n(0, 6) * 10)}.`], ['多少錢', (r) => `How much is the ${r.of(['hat', 'bag', 'book', 'cup'])}?`, (r) => `It's ${say(r.n(11, 99))} dollars.`],
  ['是誰的', (r) => `Whose ${r.of(['bag', 'hat', 'pen', 'book'])} is this?`, (r) => `It's ${folk(r, 1)[0]}'s.`], ['哪裡不舒服', () => "What's wrong?", (r) => `I have a ${r.of(['headache', 'fever', 'toothache', 'stomachache', 'cough'])}.`], ['可不可以進來', () => 'May I come in?', () => 'Yes, please come in.'], ['要不要喝', (r) => `Do you want some ${r.of(['juice', 'milk', 'water', 'tea'])}?`, (r) => r.of(["Yes, please. I'm thirsty.", "No, thanks. I'm full."])],
  ['哥哥幾歲', (r) => `How old is your ${r.of(['brother', 'uncle'])}?`, (r) => `He's ${say(r.n(12, 40))} years old.`], ['媽媽的工作', () => 'What does your mother do?', (r) => `She's a ${r.of(['nurse', 'teacher', 'doctor', 'singer', 'farmer'])}.`], ['那個女孩是誰', () => "Who's that girl?", (r) => `She's my ${r.of(['sister', 'friend'])}.`], ['電話號碼', () => "What's your phone number?", (r) => `It's ${r.n(2100, 8999)}-${r.n(1000, 9999)}.`],
];
/** 答案換過來也說得通的兩種問句，不放在同一題 */
const MIX = new Set(['正在做什麼/要去哪裡', '想要什麼/哪裡不舒服', '正在做什麼/哪裡不舒服', '要去哪裡/哪裡不舒服', '想要什麼/要不要喝', '哪裡不舒服/要不要喝', '正在做什麼/要不要喝', '媽媽的工作/那個女孩是誰', '想要什麼/要去哪裡', '想要什麼/正在做什麼', '可不可以進來/要不要喝']);
const CHAT = chatting(TALKS, MIX);

/** 問句開頭與簡答：主詞、後面的話、開頭的字、中文 */
const LIKES: readonly (readonly [string, string])[] = [['dogs', '狗'], ['cats', '貓'], ['apples', '蘋果'], ['noodles', '麵'], ['music', '音樂']], FEEL: readonly (readonly [string, string])[] = [['happy', '開心'], ['tired', '累'], ['hungry', '餓'], ['thirsty', '口渴'], ['busy', '忙']], SKILLS: readonly (readonly [string, string])[] = [['swim', '游泳'], ['sing', '唱歌'], ['cook', '煮飯'], ['dance', '跳舞']];
const ASKED = PEOPLE.filter((p) => !['I', 'We', 'The students', 'My friends'].includes(p.en));
interface Query { s: Subject; aux: string; rest: string; zh: string; kind: 'be' | 'do' | 'can' }
const query = (r: Rng, kind = r.of(['be', 'do', 'can'] as const), s = r.of(ASKED)): Query => {
  const z = yours(s), aux = kind === 'be' ? cap(BE[s.n]) : kind === 'can' ? 'Can' : s.n === 's' ? 'Does' : 'Do', [w, zh] = r.of(kind === 'be' ? FEEL : kind === 'do' ? LIKES : SKILLS);
  return { s, aux, rest: `${inside(s)} ${kind === 'do' ? `like ${w}` : w}?`, zh: kind === 'be' ? `${z}很${zh}嗎？` : kind === 'do' ? `${z}喜歡${zh}嗎？` : `${z}會${zh}嗎？`, kind };
};
const short = (q: Query, yes: boolean): string => {
  const who = q.s.en === 'You' ? 'I' : q.s.pro, v = q.s.en === 'You' && q.kind === 'be' ? 'am' : q.aux.toLowerCase();
  return yes ? `Yes, ${who} ${v}.` : v === 'am' ? "No, I'm not." : `No, ${who} ${v === 'can' ? "can't" : `${v}n't`}.`;
};

export const GRADE4: readonly Skill[] = [
  S('word', 'words', ['D-II-1'], '生活單字', G([toEnglish(WORDS4)], [toChinese(LETTERS4, ALL_WORDS)], [riddle])),
  S('group', 'words', ['D-II-1'], '單字分類', grouping(POOL4)),
  S('spell', 'words', ['Ab-II-2'], '拼字', G([vowelGap(LETTERS4)], [rightSpelling(LETTERS4, taken, 4)], [unscramble(LETTERS4, 4, 7)])),
  S('beat', 'words', ['Ab-II-2', 'Ab-II-3'], '音節與重音', G([(r) => {
    const w = r.of(r.n(0, 4) ? [...BEATS[1]!, ...BEATS[2]!, ...BEATS[3]!] : BEATS[4]!), n = beats(w);
    return draft(r, `${w} 有幾個音節？（慢慢唸，拍手數一數）`, `${n} 個`, ['1 個', '2 個', '3 個', '4 個'], `${w} 要拍 ${n} 下，有 ${n} 個音節。數的是聽得到的母音，不是字母的數量。`);
  }], [(r) => {
    const n = r.n(1, 4), a = r.of(BEATS[n]!), w = r.mix([1, 2, 3, 4, r.n(1, 3)].filter((k) => k !== n)).slice(0, 3).map((k) => r.of(BEATS[k]!));
    return draft(r, `哪一個字有 ${n} 個音節？`, a, w, `${a} 有 ${n} 個音節。${w.map((x) => `${x} 有 ${beats(x)} 個`).join('，')}。唸一唸，拍手數數看。`);
  }], [(r) => {
    const back = r.n(0, 1) === 1, a = r.of(back ? SECOND : FIRST), w = r.mix(back ? FIRST : SECOND).slice(0, 3);
    return draft(r, `哪一個字的重音在第${back ? '二' : '一'}個音節？`, a, w, `${a} 唸的時候，第${back ? '二' : '一'}個音節最重。${w.join('、')} 的重音都在第${back ? '一' : '二'}個音節。`);
  }])),
  S('these', 'sentences', ['Ab-II-3'], 'this、that、these、those', G([(r) => {
    const n = r.of(THINGS), k = r.n(0, 3), w = ['This', 'That', 'These', 'Those'][k]!, many = k > 1, near = k % 2 === 0;
    return draft(r, `___ ${many ? 'are' : 'is'} my ${many ? plural(n.en) : n.en}.（${near ? '這' : '那'}${many ? '些' : n.m}是我的${n.zh}。）`, w, ['This', 'That', 'These', 'Those'], `東西離自己${near ? '近' : '遠'}，而且${many ? '不只一個' : '只有一個'}，用 ${w}。近的用 this、these，遠的用 that、those；these 和 those 說的是兩個以上。`);
  }], [(r) => {
    const n = r.of(EASY), many = r.n(0, 1) === 1, near = r.n(0, 1) === 1, q = many ? `What are ${near ? 'these' : 'those'}?` : `What is ${near ? 'this' : 'that'}?`, a = many ? `They're ${plural(n.en)}.` : `It's ${an(n.en)}.`;
    return draft(r, `A: ${q}\nB: ___`, a, [`They're ${plural(n.en)}.`, `It's ${an(n.en)}.`, `It's ${plural(n.en)}.`, `They're ${an(n.en)}.`], `問句用 ${many ? 'are，說的是很多個，回答用 They\'re，名詞要用很多個的樣子' : 'is，說的是一個，回答用 It\'s，名詞前面要有 a 或 an'}：${a}`);
  }], [(r) => {
    const n = r.of(EASY), near = r.n(0, 1) === 1, [x, y] = near ? ['This', 'These'] : ['That', 'Those'], one = `${x} is ${an(n.en)}.`, all = `${y} are ${plural(n.en)}.`, up = r.n(0, 2) > 0;
    const bad = up ? [`${x} are ${plural(n.en)}.`, `${y} is ${plural(n.en)}.`, `${y} are ${an(n.en)}.`] : [`${y} is ${an(n.en)}.`, `${x} is ${plural(n.en)}.`, `${x} are ${an(n.en)}.`];
    return draft(r, `${up ? one : all}\n把這一句的${n.zh}改成${up ? '很多' : '一'}${n.m}，哪一句對？`, up ? all : one, bad, `${up ? `很多${n.m}要用 ${y}、are，${n.en} 也要變成 ${plural(n.en)}` : `一${n.m}要用 ${x}、is，名詞前面加 ${an(n.en).split(' ')[0]}`}。三個地方要一起換。`);
  }])),
  S('have', 'sentences', ['Ab-II-3'], 'have 和 has', G([(r) => {
    const s = r.of(PEOPLE), n = r.of(EASY), k = r.n(2, 9), v = s.n === 's' ? 'has' : 'have';
    return draft(r, `${s.en} ___ ${say(k)} ${plural(n.en)}.（${s.zh}有 ${k} ${n.m}${n.zh}。）`, v, ['have', 'has', BE[s.n], s.n === 's' ? 'are' : 'is'], `「有」是 have 或 has。${why(s)}，用 ${v}。${BE[s.n]} 的意思是「是」，不是「有」。`);
  }], [(r) => {
    const s = r.of(ONE), n = r.of(THINGS), big = r.of([['big', '大'], ['small', '小']] as const), c = r.of([['red', '紅色'], ['blue', '藍色'], ['black', '黑色'], ['white', '白色'], ['yellow', '黃色']] as const);
    return draft(r, `「${s.zh}有一${n.m}很${big[1]}的${c[1]}${n.zh}。」英文怎麼說？`, `${s.en} has a ${big[0]} ${c[0]} ${n.en}.`, [`${s.en} have a ${big[0]} ${c[0]} ${n.en}.`, `${s.en} has a ${n.en} ${big[0]} ${c[0]}.`, `${s.en} is a ${big[0]} ${c[0]} ${n.en}.`], `${why(s)}，用 has。先說大小 ${big[0]}，再說顏色 ${c[0]}，最後才是 ${n.en}。`);
  }], [(r) => {
    const who = folk(r, 4), [c, d] = r.mix(['red', 'blue', 'green', 'yellow', 'black', 'white']) as [string, string], [n, m] = r.mix(THINGS.map((x) => x.en)) as [string, string];
    const rows = r.mix([[c, d], [d, c], [c, c], [d, d]] as [string, string][]).map(([x, y], i) => ({ w: who[i]!, x, y })), hit = rows.find((x) => x.x === c && x.y === d)!;
    return draft(r, `${rows.map((x) => `${x.w} has a ${x.x} ${n} and a ${x.y} ${m}.`).join('\n')}\nWho has a ${c} ${n} and a ${d} ${m}?`, hit.w, who, `要同時有 ${c} ${n} 和 ${d} ${m}，只有 ${hit.w}。別人的東西一樣，但有一個顏色不對。`);
  }])),
  S('there', 'sentences', ['Ab-II-3'], 'There is、There are', G([(r) => {
    const n = r.of(EASY.filter((x) => x.en !== 'box')), k = r.n(0, 2) ? r.n(2, 9) : 1, [en, zh] = r.of([['in the box', '箱子裡'], ['on the table', '桌子上'], ['under the tree', '樹下'], ['behind the door', '門後面']] as const), v = k === 1 ? 'is' : 'are';
    return draft(r, `There ___ ${k === 1 ? an(n.en) : `${say(k)} ${plural(n.en)}`} ${en}.（${zh}有 ${k} ${n.m}${n.zh}。）`, v, ['is', 'are', 'have', 'has'], `「某個地方有什麼」用 There ${v}，不能用 have 或 has。後面說的是 ${k} ${n.m}，所以用 ${v}。`);
  }], [(r) => {
    const n = r.of(EASY.filter((x) => !['key', 'sheep'].includes(x.en))), k = r.n(2, 9), [en, zh] = r.of([['in the classroom', '教室裡'], ['on the table', '桌子上'], ['in the kitchen', '廚房裡'], ['under the bed', '床底下'], ['on the sofa', '沙發上']] as const);
    return draft(r, `「${zh}有${k === 2 ? '兩' : ` ${k} `}${n.m}${n.zh}。」英文怎麼說？`, `There are ${say(k)} ${plural(n.en)} ${en}.`, [`There have ${say(k)} ${plural(n.en)} ${en}.`, `There is ${say(k)} ${plural(n.en)} ${en}.`, `There are ${say(k)} ${n.en} ${en}.`], `${k} ${n.m}要用 There are，${n.en} 變成 ${plural(n.en)}。中文的「有」在這裡不是 have。`);
  }], [(r) => {
    const n = r.of(EASY.filter((x) => /[顆本枝]/.test(x.m))), [c, d] = r.mix(['red', 'blue', 'green', 'yellow', 'white', 'black']) as [string, string], a = r.n(3, 12), b = r.n(3, 12), k = r.n(1, a - 1), [p] = folk(r, 1), t = a + b - k;
    if (a === b) return null;
    const ns = plural(n.en);
    return draft(r, `There are ${say(a)} ${c} ${ns} and ${say(b)} ${d} ${ns} in the box. ${p} takes ${say(k)} ${c} ${k === 1 ? n.en : ns}.\nHow many ${ns} are there in the box now?`, `There ${t === 1 ? 'is' : 'are'} ${say(t)}.`, [a + b, a - k, a + b + k, t + 1, t - 1].filter((x) => x > 1).map((x) => `There are ${say(x)}.`), `先算全部：${a} + ${b} = ${a + b}。${p} 拿走 ${k} ${n.m}，${a + b} − ${k} = ${t}。問的是箱子裡全部，不是只有 ${c} 的。`);
  }])),
  S('start', 'sentences', ['Ab-II-3'], '問句的開頭與簡答', G([(r) => {
    const q = query(r);
    return draft(r, `___ ${q.rest}（${q.zh}）`, q.aux, q.kind === 'can' ? ['Is', 'Are', 'Am', 'Can'] : q.kind === 'do' ? ['Do', 'Does', 'Is', 'Are'] : ['Is', 'Are', 'Do', 'Does', 'Can'], `${q.kind === 'be' ? `後面是形容心情或身體的字，要用 be 動詞；主詞 ${inside(q.s)} 用 ${q.aux}` : q.kind === 'can' ? '問「會不會」，開頭用 Can' : `後面有動詞 like，開頭用 Do 或 Does；主詞 ${inside(q.s)} 用 ${q.aux}`}。`);
  }], [(r) => {
    const q = query(r), yes = r.n(0, 1) === 1, a = short(q, yes), alt = (['be', 'do', 'can'] as const).filter((k) => k !== q.kind).map((k) => short(query(r, k, q.s), yes));
    const pro = a.replace(/ (I'm|I|he|she|they) ?/, (_, x: string) => ({ "I'm": " you aren't ", I: ' you ', he: ' she ', she: ' he ', they: ' we ' })[x]!).replace(/ not\./, '.').replace(/ am\./, ' are.').replace(/ \./, '.');
    return draft(r, `A: ${q.aux} ${q.rest}\nB: ___（${yes ? '是，回答 Yes' : '不是，回答 No'}）`, a, [...alt, pro], `問句用 ${q.aux} 開頭，回答也用同一類的字。${q.s.en === 'You' ? '問「你」，回答要說「我」I' : `再提到 ${inside(q.s)}，用 ${q.s.pro}`}：${a}`);
  }], [(r) => {
    const q = query(r, undefined, r.of(ONE.filter((p) => !['He', 'She'].includes(p.en)))), yes = r.n(0, 1) === 1, sex = ONE.filter((p) => !['He', 'She'].includes(p.en) && p.pro !== q.s.pro), ask = (x: Query) => `${x.aux} ${x.rest}`;
    return draft(r, `A: ___\nB: ${short(q, yes)}`, ask(q), [ask(query(r, q.kind, r.of(sex))), ...(['be', 'do', 'can'] as const).filter((k) => k !== q.kind).map((k) => ask(query(r, k, q.s)))], `回答裡有 ${q.s.pro} 和 ${/ (\S+)\.$/.exec(short(q, yes))![1]}，問的一定是${q.s.pro === 'he' ? '男生' : '女生'}，而且用 ${q.aux} 開頭。`);
  }])),
  S('where', 'sentences', ['Ab-II-3'], '東西在哪裡', G([(r) => {
    const a = r.of(SMALL), [b, zh, ps] = r.of(HOLD.filter((x) => x[0] !== a[0])), p = r.of(ps);
    return draft(r, `The ${a[0]} is ___ the ${b}.（那${a[2]}${a[1]}在${zh}${zhAt(p)}。）`, p, AT.map(([x]) => x), `「${zhAt(p)}」用 ${p}。${AT.filter(([x]) => x !== p).slice(0, 3).map(([en, z]) => `${en} 是「${z}」`).join('，')}。`);
  }], [(r) => {
    const four = r.mix(SMALL).slice(0, 4), [b, zh, ps] = r.of(HOLD.filter((x) => x[2].length > 3)), at = r.mix(ps).slice(0, 4), k = r.n(0, 3);
    return draft(r, `${four.map((x, i) => `The ${x[0]} is ${at[i]} the ${b}.`).join(' ')}\n在${zh}${zhAt(at[k]!)}的是什麼？`, four[k]![1], four.map((x) => x[1]), `「${zh}${zhAt(at[k]!)}」是 ${at[k]} the ${b}，那一句說的是 ${four[k]![0]}（${four[k]![1]}）。`);
  }], [(r) => {
    const row = r.mix(SMALL).slice(0, 5).map((x) => x[0]), k = r.n(1, 3), right = `The ${row[k]} is between the ${row[k - 1]} and the ${row[k + 1]}.`;
    return draft(r, `桌上由左到右：${row.join('、')}。\n哪一句說對了？`, right, [`The ${row[k - 1]} is between the ${row[k]} and the ${row[k + 1]}.`, `The ${row[k + 1]} is between the ${row[k]} and the ${row[k - 1]}.`, `The ${row[0]} is next to the ${row[4]}.`, `The ${row[0]} is next to the ${row[3]}.`], `between A and B 是「在 A 和 B 的中間」。${row[k]} 的左邊是 ${row[k - 1]}，右邊是 ${row[k + 1]}。next to 是「在旁邊」，要緊緊相鄰才對。`);
  }])),
  S('day', 'reading', ['Ab-II-3'], '一天的作息', G([(r) => {
    const [en, zh] = r.of([['get up', '起床'], ['eat breakfast', '吃早餐'], ['read a book', '看書'], ['play the piano', '彈鋼琴'], ['feed the birds', '餵鳥'], ['walk the dog', '遛狗']] as const), pm = r.n(0, 1) === 1, t = (r.n(5, 9) * 60) + r.of([10, 15, 20, 30, 40, 45, 50]), swap: Record<number, number> = { 15: 50, 50: 15, 10: 20, 20: 10, 30: 40, 40: 30, 45: 15 }, u = t - (t % 60) + swap[t % 60]!, z = (p: boolean, x: number) => `${p ? '晚上' : '早上'} ${digits(x)}`;
    return pm === (en === 'get up' || en === 'eat breakfast') ? null : draft(r, `I ${en} at ${oclock(t)} in the ${pm ? 'evening' : 'morning'}.\n這個人什麼時候${zh}？`, z(pm, t), [z(!pm, t), z(pm, u), z(!pm, u)], `${oclock(t)} 是 ${digits(t)}，in the ${pm ? 'evening 是晚上' : 'morning 是早上'}。時刻和早晚都要看。`);
  }], [(r) => {
    const w = r.of(BOYS), day = routine(r, 5), k = r.n(1, 4), back = r.n(0, 1) === 1, i = back ? k - 1 : k, ask = back ? k : k - 1;
    return draft(r, `${w} 的一天：\n${day.map((x) => `${stamp(x.t)}: ${x.en}`).join('\n')}\nWhat does ${w} do right ${back ? 'before' : 'after'} he ${day[ask]!.en}?`, `He ${day[i]!.en}.`, day.filter((_, j) => j !== i && j !== ask).map((x) => `He ${x.en}.`), `right ${back ? 'before 是「緊接在前」' : 'after 是「緊接在後」'}。${day[ask]!.zh}的${back ? '前' : '後'}一件事是${day[i]!.zh}：He ${day[i]!.en}.`);
  }], [(r) => {
    const w = r.of(BOYS), day = routine(r, 4), say2 = (a: number, k: string, b: number) => `${w} ${day[a]!.en} ${k} he ${day[b]!.en}.`, [a, b] = r.mix([0, 1, 2, 3]) as [number, number], [c, d] = r.mix([0, 1, 2, 3]) as [number, number], [e, f] = r.mix([0, 1, 2, 3]) as [number, number], ok = (x: number, y: number) => (x < y ? 'before' : 'after'), no = (x: number, y: number) => (x < y ? 'after' : 'before');
    const p = Math.min(a, b), q = Math.max(a, b);
    return draft(r, `${w} 的一天：\n${r.mix(day).map((x) => `${stamp(x.t)}: ${x.en}`).join('\n')}\n哪一句說對了？`, say2(a, ok(a, b), b), [say2(a, no(a, b), b), say2(c, no(c, d), d), say2(e, no(e, f), f)], `${day[p]!.zh}是 ${stamp(day[p]!.t)}，${day[q]!.zh}是 ${stamp(day[q]!.t)}，${day[p]!.zh}比較早。before 是「在……以前」，after 是「在……以後」。a.m. 是上午，p.m. 是下午和晚上。`);
  }])),
  S('count', 'words', ['Ab-II-2'], '一百以上的數', G([(r) => {
    const n = r.n(1, 9) * 100 + r.n(1, 99), t = Math.floor(n / 10) % 10, o = n % 10, h = Math.floor(n / 100);
    return draft(r, `「${n}」的英文是哪一個？`, say(n), [h * 100 + o * 10 + t, t * 100 + h * 10 + o, h * 100 + t * 10, h * 100 + o, n + 10, n + 1].filter((x) => x >= 101 && x < 1000 && x !== n).slice(0, 4).map(say), `先說百位 ${say(h * 100)}，再用 and 接 ${say(n % 100)}：${say(n)}。`);
  }], [(r) => {
    const [p] = folk(r, 1), n = r.of(THINGS), a = r.n(21, 79), b = r.n(12, 19), ns = plural(n.en), up = r.n(0, 1) === 1, t = up ? a + b : a - b;
    return draft(r, `${p} has ${say(a)} ${ns}. Now ${p} ${up ? `gets ${say(b)} more` : `gives away ${say(b)}`}. How many ${ns} does ${p} have now?`, say(t), [t + 10, t - 10, up ? a - b : a + b, t + 1, t - 1].filter((x) => x > 0).map(say), `${say(a)} 是 ${a}，${say(b)} 是 ${b}。${up ? `gets more 是再得到，${a} + ${b}` : `gives away 是送出去，${a} − ${b}`} = ${t}，英文是 ${say(t)}。`);
  }], [(r) => {
    const n = r.of(THINGS), k = r.n(2, 5), p = r.n(12, 45), h = k * p + r.n(5, 60), t = h - k * p, ns = plural(n.en);
    return h > 260 ? null : draft(r, `${cap(an(n.en))} is ${p} dollars. I have ${say(h)} dollars. I buy ${say(k)} ${ns}. How much money do I have now?`, `${t} dollars`, [k * p, h - p, t + 10, t - 10, h + k * p].filter((x) => x > 0 && x !== t).map((x) => `${x} dollars`), `${say(h)} 是 ${h}。買 ${k} ${n.m}要 ${p} × ${k} = ${k * p} 元，${h} − ${k * p} = ${t}，剩下 ${t} 元。`);
  }])),
  S('doing', 'sentences', ['Ab-II-3'], '現在正在做什麼', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), be = BE[s.n];
    return draft(r, `${s.en} ${be} ___ ${a.rest} now.（${s.zh}現在正在${a.zh}。）`, a.ing, [a.v, a.s, a.past], `前面有 ${be}，後面有 now，是現在正在做的事，動詞用 -ing：${a.ing}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [a, b] = two(r), be = BE[s.n];
    return draft(r, `「${s.zh}現在正在${a.zh}。」英文怎麼說？`, `${s.en} ${be} ${a.ing} ${a.rest} now.`, [`${s.en} ${a.ing} ${a.rest} now.`, `${s.en} ${be} ${a.v} ${a.rest} now.`, `${s.en} ${be} ${b.ing} ${b.rest} now.`], `正在做的事要有 be 動詞，動詞還要加 -ing，兩個都不能少。主詞 ${s.en} 用 ${be}。${b.ing} ${b.rest} 是「${b.zh}」。`);
  }], [(r) => {
    const [p, q] = r.mix(PEOPLE) as [Subject, Subject], [a, b] = two(r), c = r.of(DEEDS), d = r.of(DEEDS), pb = other(r, ['am', 'is', 'are'], BE[p.n]);
    return draft(r, '哪一句說「現在正在做的事」，而且完全正確？', `${p.en} ${BE[p.n]} ${a.ing} ${a.rest} now.`, [`${p.en} ${pb} ${b.ing} ${b.rest} now.`, `${q.en} ${c.ing} ${c.rest} now.`, `${q.en} ${BE[q.n]} ${d.v} ${d.rest} now.`], `要有對的 be 動詞，再加動詞 -ing。主詞 ${p.en} 用 ${BE[p.n]}。其他三句，一句 be 動詞和主詞不合，一句少了 be 動詞，一句動詞沒有加 -ing。`);
  }])),
  S('sign', 'reading', ['Ac-II-1'], '看懂標示', G([(r) => {
    const s = r.of(SIGNS), rest = apartSigns(r, s, SIGNS);
    return draft(r, `${r.of(PLACES)}有一塊牌子，寫著：\n${s[0]}\n這塊牌子是什麼意思？`, s[1], rest.map((x) => x[1]), signs(s, rest));
  }], [(r) => {
    const s = r.of(SIGNS), rest = apartSigns(r, s, SIGNS);
    return draft(r, `${r.of(PLACES)}要掛一塊牌子，告訴大家「${s[1]}」。要掛哪一塊？`, s[0], rest.map((x) => x[0]), signs(s, rest));
  }], [(r) => {
    const pool = SIGNS.filter((x) => x[2]), s = r.of(pool), rest = apartSigns(r, s, SIGNS.filter((x) => x[3] !== 'no')), [p] = folk(r, 1);
    return draft(r, `${p} 在${r.of(PLACES)}，${s[2]}。要找哪一塊牌子？`, s[0], rest.map((x) => x[0]), signs(s, rest));
  }])),
  S('feast', 'reading', ['C-II-2'], '節日', G([(r) => {
    const f = r.of(FEASTS), rest = r.mix(FEASTS.filter((x) => x !== f)).slice(0, 3), [p] = folk(r, 1);
    return r.n(0, 1) ? draft(r, `「${f[1]}」的英文是哪一個？`, f[0], rest.map((x) => x[0]), `「${f[1]}」是 ${f[0]}。${rest.map((x) => `${x[0]} 是「${x[1]}」`).join('，')}。`) : draft(r, `${p}: "I like ${f[0]}."\n${p} 喜歡哪一個節日？`, f[1], rest.map((x) => x[1]), `${f[0]} 是「${f[1]}」。${rest.map((x) => `${x[0]} 是「${x[1]}」`).join('，')}。`);
  }], [(r) => {
    const f = r.of(FEASTS), rest = r.mix(FEASTS.filter((x) => x !== f)).slice(0, 3), [t, z] = r.of(f[3]), [en] = r.of(FEAST_LINE);
    return draft(r, `${en} ${t}.\n說的是哪一個節日？`, f[0], rest.map((x) => x[0]), `${t} 說的是「${z}」，和${f[1]}有關，英文是 ${f[0]}。`);
  }], [(r) => {
    if (r.n(0, 2)) {
      const f = r.of(FEASTS), t = r.of(f[3]), no = r.mix(FEASTS.filter((x) => x !== f)), g = r.of(no[0]![3]), h = r.of(no[1]![3]), i = r.of(no[2]![3]);
      return draft(r, `哪一樣東西或事情，和 ${f[0]} 最有關係？`, t[0], [g[0], h[0], i[0]], `${f[0]} 是${f[1]}，會想到${t[1]}。${[g, h, i].map((x, k) => `${x[0]} 是${no[k]![1]}的`).join('，')}。`);
    }
    const f = r.of(FEASTS.filter((x) => x[2])), rest = r.mix(FEASTS.filter((x) => x !== f && x[2] !== f[2])).slice(0, 3), [p, q] = folk(r, 2);
    return draft(r, `${p}: It's ${f[2]} now. ${q}: Yes! ${cap(r.of(f[3])[0]).replace(/^"(.+)!"$/, '$1')}!\n他們說的是哪一個節日？`, f[0], rest.map((x) => x[0]), `在臺灣，${f[1]}在 ${f[2]}，英文是 ${f[0]}。月份和東西都符合的只有它。`);
  }])),
  S('ask', 'reading', ['Ab-II-3'], '一問一答', CHAT),
  S('read', 'reading', ['Ab-II-3'], '讀一段短文', READ4),
  S('lost', 'sentences', ['Ab-II-3'], '少了什麼', LOST4),
];
