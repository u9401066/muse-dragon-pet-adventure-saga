/** 五年級英語的出題句型：現在式、進行式、過去式、情境對話與表格閱讀。不出未來式、完成式與比較級 */
import { draft, G, grouping, misspell, other, rightSpelling, toChinese, toEnglish, unscramble } from './englishgen-core.ts';
import { LOST5 } from './englishgen-lost.ts';
import { NEXT5, NOTICE5, PASSAGE5 } from './englishgen-read.ts';
import { ACTS, ALL_WORDS, an, cap, COUNT3, COUNT5, DAYS, digits, MONTHS, names, nth, oclock, PEOPLE, plural, say, WORDS5, type Act, type Noun, type Subject } from './englishgen-words.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const taken = new Set(ALL_WORDS.map((w) => w.en)), zhOf = new Map(ALL_WORDS.map((w) => [w.en, w.zh]));
const zh = (en: string): string => zhOf.get(en)!;
const WEEK = '日一二三四五六';
/** 可以考拼字的字：縮寫與大寫開頭的不考 */
const LETTERS5 = WORDS5.filter((w) => !['PE', 'MRT', 'Chinese', 'English'].includes(w.en));
const pick = (pool: readonly Noun[], text: string): Noun[] => { const set = new Set(text.split(' ')); return pool.filter((n, i) => set.has(n.en) && pool.findIndex((x) => x.en === n.en) === i); };

// ── 猜猜看：線索、答案、三個不符合線索的字 ─────────────────

const CLUES: readonly (readonly [string, string, string])[] = [
  ['I help sick animals.', 'vet', 'baker,pilot,writer'], ['I take care of your teeth.', 'dentist', 'vet,waiter,reporter'], ['I put out fires.', 'firefighter', 'police officer,mail carrier,waiter'], ['I fly a plane.', 'pilot', 'driver,soldier,fisherman'],
  ['I bring food to your table in a restaurant.', 'waiter', 'dentist,baker,farmer'], ['I bring letters to your home.', 'mail carrier', 'police officer,writer,driver'], ['I make bread and cakes.', 'baker', 'farmer,waiter,fisherman'], ['I catch fish on the sea.', 'fisherman', 'farmer,pilot,soldier'],
  ['I write storybooks.', 'writer', 'singer,vet,dancer'], ['I catch bad people.', 'police officer', 'mail carrier,firefighter,dentist'], ['I grow rice and vegetables.', 'farmer', 'baker,driver,pilot'], ['I am in many movies.', 'actor', 'vet,farmer,dentist'],
  ['You can read books here and take them home for two weeks.', 'library', 'bookstore,bank,museum'], ['Sick people see a doctor here.', 'hospital', 'hotel,factory,post office'], ['You can send letters here.', 'post office', 'bank,library,bakery'], ['You can buy bread here.', 'bakery', 'bookstore,bank,flower shop'],
  ['You can buy storybooks here.', 'bookstore', 'library,bakery,bank'], ['You can see lions and monkeys here.', 'zoo', 'gym,bank,museum'], ['You can watch a movie here.', 'movie theater', 'museum,library,bakery'], ['Planes land here.', 'airport', 'train station,bus stop,factory'],
  ['Travelers sleep here at night.', 'hotel', 'library,bank,bakery'], ['Cows and chickens live here.', 'farm', 'airport,museum,bank'], ['You can swim and play in the sand here.', 'beach', 'swimming pool,library,gym'], ['You save your money here.', 'bank', 'zoo,library,temple'],
  ['It is very tall. It has a very long neck.', 'giraffe', 'hippo,koala,camel'], ['It is black and white. It eats bamboo.', 'panda', 'zebra,wolf,camel'], ['It is a bird, but it cannot fly. It swims well.', 'penguin', 'eagle,owl,dolphin'], ['It has eight legs. It makes a web.', 'spider', 'butterfly,snail,mosquito'],
  ['It jumps. It has a baby in its pocket.', 'kangaroo', 'squirrel,giraffe,deer'], ['It is a bird. It sleeps in the day and flies at night.', 'owl', 'eagle,goose,penguin'], ['It has a house on its back. It is small and very slow.', 'snail', 'butterfly,spider,squirrel'], ['It lives in the sea. It has eight arms.', 'octopus', 'whale,shark,penguin'],
  ['It has beautiful wings. It likes flowers.', 'butterfly', 'spider,snail,mosquito'], ['It walks in the desert. It can live without water for many days.', 'camel', 'hippo,deer,koala'], ['It is the biggest animal in the sea.', 'whale', 'dolphin,crab,octopus'], ['It has a big tail. It lives in trees and eats nuts.', 'squirrel', 'koala,hippo,snail'],
  ['You open it and use it in the rain.', 'umbrella', 'candle,mirror,wallet'], ['It keeps food cold.', 'refrigerator', 'basket,shelf,backpack'], ['You clean your teeth with it.', 'toothbrush', 'towel,soap,mirror'], ['You see your face in it.', 'mirror', 'map,towel,shelf'],
  ['You put your money in it.', 'wallet', 'candle,shelf,soap'], ['It shows you the way.', 'map', 'towel,wallet,ticket'], ['You take pictures with it.', 'camera', 'mirror,candle,bottle'], ['You carry your books to school in it.', 'backpack', 'bottle,wallet,refrigerator'],
  ['You dry your body with it after a bath.', 'towel', 'soap,ticket,mirror'], ['You put it on a birthday cake. It gives light.', 'candle', 'soap,mirror,bottle'], ['You wear it around your neck on cold days.', 'scarf', 'belt,ring,shorts'], ['You wear it on your finger.', 'ring', 'scarf,belt,watch'],
  ['You wear them to see better.', 'glasses', 'boots,jeans,pajamas'], ['You wear them in bed at night.', 'pajamas', 'boots,glasses,uniform'], ['You wear it on your arm. It tells you the time.', 'watch', 'ring,tie,belt'], ['You wear it on rainy days.', 'raincoat', 'pajamas,tie,ring'],
  ['It is the hot season after spring.', 'summer', 'winter,spring,fall'], ['It is the cold season after fall.', 'winter', 'summer,spring,fall'], ['You add numbers in this class.', 'math', 'music,art,PE'], ['You sing songs in this class.', 'music', 'math,science,social studies'],
  ['You draw and paint in this class.', 'art', 'math,PE,English'], ['You run and play ball in this class.', 'PE', 'art,math,science'], ['Bees make it. It is sweet.', 'honey', 'butter,salt,sausage'], ['It is white. We put it in soup, but it is not sweet.', 'salt', 'sugar,honey,chocolate'],
  ['It takes sick people to the hospital fast.', 'ambulance', 'taxi,scooter,truck'], ['It goes up into the sky, but it is not a plane.', 'helicopter', 'ship,truck,taxi'], ['It is a vegetable. It is long and orange. Rabbits like it.', 'carrot', 'onion,potato,cabbage'], ['Your body feels very hot. You are sick.', 'fever', 'toothache,backache,cough'],
  ['Players throw the ball through a ring.', 'basketball', 'soccer,tennis,badminton'], ['Players kick the ball. Most of them cannot use their hands.', 'soccer', 'volleyball,tennis,baseball'], ['You do it on snow in winter.', 'skiing', 'surfing,jogging,tennis'], ['You do it on big waves in the sea.', 'surfing', 'skiing,jogging,skating'],
];
const JOBS = new Set([...WORDS5.filter((w) => w.theme === 'job').map((w) => w.en), 'farmer']);
const clue: Make = (r) => {
  const [text, a, rest] = r.of(CLUES), w = rest.split(',');
  return draft(r, `${text}\n${JOBS.has(a) ? '我是誰？' : '說的是哪一個？'}`, a, w, `符合所有線索的是 ${a}（${zh(a)}）。${w.map((x) => `${x} 是「${zh(x)}」`).join('，')}，都和線索不合。`);
};

// ── 拼字與發音 ─────────────────────────

/** 少兩個相連的字母 */
const twoGaps: Make = (r) => {
  const w = r.of(LETTERS5.filter((x) => /^[a-z]{5,9}$/.test(x.en) && !/^(scared|quiet|pajamas|foggy)$/.test(x.en))), i = r.n(1, w.en.length - 2), a = w.en.slice(i, i + 2), head = w.en.slice(0, i), tail = w.en.slice(i + 2);
  if (!/[aeiou]/.test(a) || a[0] === a[1]) return null;
  const same = misspell(w.en, taken).filter((x) => x.length === w.en.length && x.startsWith(head) && x.endsWith(tail)).map((x) => x.slice(i, i + 2));
  const swap = (c: string) => ({ a: 'e', e: 'a', i: 'e', o: 'u', u: 'o' })[c] ?? c, slip = (c: string) => ({ a: 'o', e: 'i', i: 'a', o: 'a', u: 'a' })[c] ?? c;
  return draft(r, `「${w.zh}」的英文是 ${head}_ _${tail}。空格要依序填哪兩個字母？`, a, [...same, a[1]! + a[0]!, [...a].map(swap).join(''), [...a].map(slip).join('')], `「${w.zh}」要拼成 ${w.en}，空格是 ${a}。寫成 ${a[1]}${a[0]} 就把順序弄反了；相連的字母要照唸的順序記。`);
};
const ED: Record<string, string[]> = {
  t: 'washed helped jumped walked cooked watched kicked picked danced looked talked asked brushed worked liked baked dropped practiced fixed pushed missed finished laughed hoped'.split(' '),
  d: 'played cleaned opened listened lived loved called carried studied tried cried smiled showed climbed used closed rained answered moved enjoyed turned pulled learned traveled'.split(' '),
  id: 'wanted needed visited planted painted waited started ended counted shouted added landed invited tasted hated rested skated collected'.split(' '),
};
const SOUND: Record<string, string> = { t: '唸得像 t', d: '唸得像 d', id: '多唸一個音節' }, WHY: Record<string, string> = { t: '前面的音不振動喉嚨（像 p、k、s、sh、ch）', d: '前面的音會振動喉嚨', id: '前面的音是 t 或 d' };
const KINDS = Object.keys(ED);

// ── 主詞與動詞 ─────────────────────────

const LIVE = ACTS.filter((a) => !['go', 'get', 'visit', 'buy'].includes(a.v)), OBJECT = ACTS.filter((a) => !['go', 'get', 'listen', 'dance', 'swim', 'run', 'jump', 'visit'].includes(a.v));
const LED = PEOPLE.filter((p) => !['I', 'We'].includes(p.en));
const BE = { I: 'am', s: 'is', p: 'are' } as const, WAS = { I: 'was', s: 'was', p: 'were' } as const;
/** 放進問句裡的主詞；問的是「我」的家人時換成「你的」 */
const inside = (s: Subject): string => s.en.replace(/^My /, 'your ').replace(/^(You|He|She|They|The)\b/, (w) => w.toLowerCase());
const zhYou = (s: Subject): string => s.zh.replace(/^我/, '你');
/** 「正在」接「在公園跑步」時只留一個「在」 */
const busy = (a: Act): string => `正在${a.zh}`.replace('在在', '在');
const line = (...parts: string[]): string => `${parts.filter(Boolean).join(' ')}.`;
const does = (s: Subject): 'do' | 'does' => (s.n === 's' ? 'does' : 'do');
const form = (s: Subject, a: Act): string => (s.n === 's' ? a.s : a.v);
const why3 = (s: Subject): string => (s.n === 's' ? `主詞 ${s.en} 是第三人稱單數` : s.n === 'I' ? '主詞是 I，不是第三人稱單數' : `主詞 ${s.en} 不是第三人稱單數`);
const HABIT = [['every day', '每天'], ['every weekend', '每個週末'], ['every Sunday', '每個星期日'], ['every Saturday', '每個星期六']] as const;
const PAST = [['yesterday', '昨天'], ['last Sunday', '上個星期日'], ['last week', '上個星期'], ['two days ago', '兩天前'], ['last night', '昨天晚上']] as const;
/** 早上、白天或戶外才做的事不放在昨天晚上 */
const awake = (a: Act, t: string): boolean => t !== 'last night' || !/breakfast|early|kite|mountains|birds|flowers|pool/.test(a.rest);

/** 三種變化的常見錯誤 */
const badS = (a: Act): string[] => [a.v, `${a.v}s`, ...(a.v.endsWith('e') ? [] : [`${a.v}es`]), ...(a.v.endsWith('y') ? [`${a.v.slice(0, -1)}ies`] : []), `${a.v}'s`, a.ing].filter((x) => x !== a.s);
const badIng = (a: Act): string[] => [a.v, a.s, `${a.v}ing`, a.v.endsWith('y') ? `${a.v.slice(0, -1)}ing` : a.v.endsWith('e') ? a.ing : `${a.v}${a.v.at(-1)}ing`].filter((x) => x !== a.ing);
const badPast = (a: Act): string[] => [a.v, a.s, a.ing, a.v.endsWith('e') ? `${a.v}d` : `${a.v}ed`, a.v.endsWith('y') ? `${a.v.slice(0, -1)}ied` : a.v.endsWith('e') ? a.past : `${a.v}${a.v.at(-1)}ed`].filter((x) => x !== a.past);

// ── 時間、頻率與位置 ───────────────────────

const OFTEN = [['always', '總是'], ['usually', '通常'], ['sometimes', '有時候'], ['never', '從來不']] as const;
const SEASONS = ['spring', 'summer', 'fall', 'winter'], PREPS = ['in', 'on', 'at'] as const;
const WHEN: Record<(typeof PREPS)[number], (r: Rng) => string> = {
  on: (r) => r.of([r.of(DAYS), `${r.of(DAYS)} morning`, `${r.of(MONTHS)} ${r.n(1, 28)}`]), in: (r) => r.of(['the morning', 'the afternoon', 'the evening', r.of(SEASONS), r.of(MONTHS), r.of(MONTHS)]), at: (r) => r.of([oclock(r.n(6, 20) * 60 + r.of([0, 15, 30])), oclock(r.n(6, 20) * 60 + r.of([0, 10, 40])), 'night', 'noon']),
};
const rule = (p: string, t: string): string => p === 'at' ? `${t} ${/night|noon/.test(t) ? '是固定的說法' : '是幾點鐘'}，用 at` : p === 'on' ? `${t} 說的是某一天${/morning/.test(t) ? '的早上' : ''}，用 on` : `${t} 是${/the /.test(t) ? '一天裡的一段時間' : MONTHS.includes(t) ? '月份' : '季節'}，用 in`;
const FREE = ACTS.filter((a) => !['get', 'cook', 'swim'].includes(a.v) && a.rest !== 'breakfast'), WE = PEOPLE.filter((p) => ['I', 'We', 'They', 'My parents', 'My friends', 'The students', 'My brother', 'My sister'].includes(p.en));
const SHOPS = ['bank', 'library', 'park', 'zoo', 'school', 'museum', 'hospital', 'bakery', 'hotel', 'supermarket', 'restaurant', 'bookstore', 'temple', 'gym'];
/** the school 指某一間學校，「去上學」不這樣說，所以不收 */
const PLACES = SHOPS.filter((x) => x !== 'school');
const SPOT: Record<string, string> = { 'next to': '隔壁', 'across from': '對面', behind: '後面', 'in front of': '前面' };

// ── 代名詞 ────────────────────────────

const OWN: readonly (readonly [string, string, string[], string])[] = [
  ['my', '我的', ['I', 'me', 'mine'], 'I 和 me 是「我」，mine 後面不能再接東西'], ['your', '你的', ['you', 'yours', "you're"], "you 是「你」，you're 是「你是」，yours 後面不能再接東西"], ['his', '他的', ['he', 'him', 'her'], 'he 和 him 是「他」，her 是「她的」'],
  ['her', '她的', ['she', 'hers', 'his'], 'she 是「她」，his 是「他的」，hers 後面不能再接東西'], ['our', '我們的', ['we', 'us', 'ours'], 'we 和 us 是「我們」，ours 後面不能再接東西'], ['their', '他們的', ['they', 'them', 'theirs'], 'they 和 them 是「他們」，theirs 後面不能再接東西']];
const OBJ: Record<string, readonly [string, string[]]> = { he: ['him', ['he', "he's", 'her', 'them']], she: ['her', ['she', "she's", 'him', 'them']], they: ['them', ['they', 'their', 'him', 'it']], it: ['it', ['its', 'them', 'they', 'him']] };
const GOODS = pick([...COUNT3, ...COUNT5], 'book pen notebook bag cup key ball doll kite robot car bike hat dress umbrella watch backpack camera computer scarf towel sweater cat dog map letter desk chair');
const OBJECTS = GOODS.filter((n) => !/^(cat|dog)$/.test(n.en));
/** 教室與家裡可以放的東西，和放的地方 */
const ROOM = pick([...COUNT3, ...COUNT5], 'book pen pencil ruler notebook bag cup key ball doll kite robot apple orange egg mouse cat candle camera box knife umbrella towel map basket bottle glass backpack tomato dish scarf');
const INSIDE = [['in the classroom', '教室裡'], ['on the table', '桌子上'], ['in the kitchen', '廚房裡'], ['under the bed', '床底下'], ['on the sofa', '沙發上']] as const;
const REFER: readonly Subject[] = [...PEOPLE.filter((p) => /^(My|The)/.test(p.en)), ...OBJECTS.flatMap((n): Subject[] => [{ en: `The ${n.en}`, zh: n.zh, n: 's', pro: 'it' }, { en: `The ${plural(n.en)}`, zh: n.zh, n: 'p', pro: 'they' }])];
const OWNERS = [['my sister', '我妹妹'], ['my brother', '我哥哥'], ['my father', '我爸爸'], ['my mother', '我媽媽'], ['my uncle', '我叔叔'], ['my aunt', '我阿姨'], ['the girl', '那個女孩'], ['the boy', '那個男孩']] as const;
const count = (n: Noun, k: number): string => `${k === 1 ? '一' : k === 2 ? '兩' : ` ${k} `}${n.m}`;

// ── 疑問詞 ────────────────────────────

/** 疑問詞、問句其餘部分、中文、回答、另外不能當選項的疑問詞 */
const WH: readonly (readonly [string, string, string, string, string?])[] = [
  ['Who', 'is that girl', '那個女孩是誰？', "She's my sister."], ['Who', 'is your math teacher', '你的數學老師是誰？', "He's Mr. Hill."], ['Who', 'lives in that house', '誰住在那棟房子裡？', 'My aunt.'], ['Who', 'is singing in the park', '誰正在公園唱歌？', 'My uncle.'], ['Who', 'cooks dinner for you', '誰煮晚餐給你吃？', 'My father does.'], ['Who', 'wants some tea', '誰想喝茶？', 'I do.'],
  ['What', 'do you do after school', '你放學後做什麼？', 'I play soccer.'], ['What', 'is your favorite color', '你最喜歡什麼顏色？', "It's blue."], ['What', 'did you eat for lunch', '你午餐吃了什麼？', 'I ate noodles.'], ['What', 'are you doing', '你正在做什麼？', "I'm writing a letter.", 'How'], ['What', 'does your father do', '你爸爸做什麼工作？', "He's a baker."], ['What', 'is in the box', '箱子裡有什麼？', 'Some books.', 'Who'], ['What', 'does she want', '她想要什麼？', 'She wants a new bike.'],
  ['When', 'is your birthday', '你的生日是什麼時候？', "It's on May third.", 'What'], ['When', 'do you go to bed', '你什麼時候睡覺？', 'At nine thirty.'], ['When', 'does the party start', '派對什麼時候開始？', "At six o'clock."], ['When', 'did you see the movie', '你什麼時候看那部電影的？', 'Last night.'], ['When', 'is the baseball game', '棒球比賽是什麼時候？', "It's on Sunday."], ['When', 'did he buy the car', '他是什麼時候買那輛車的？', 'Two years ago.'],
  ['Where', 'do you live', '你住在哪裡？', 'I live near the park.'], ['Where', 'is the library', '圖書館在哪裡？', "It's next to the bank."], ['Where', 'did you go last Sunday', '你上個星期日去了哪裡？', 'I went to the zoo.'], ['Where', 'does your aunt work', '你阿姨在哪裡工作？', 'In a hospital.'], ['Where', 'is my umbrella', '我的雨傘在哪裡？', "It's by the door."], ['Where', 'are the children', '孩子們在哪裡？', "They're in the classroom."], ['Where', 'do you play basketball', '你在哪裡打籃球？', 'In the gym.'],
  ['How', 'do you go to school', '你怎麼去上學？', 'By bus.'], ['How', 'is the weather today', '今天天氣怎麼樣？', "It's cloudy.", 'What'], ['How', 'is your grandmother', '你奶奶好嗎？', "She's fine. Thank you."], ['How', 'does he go to the park', '他怎麼去公園？', 'He rides a bike.'], ['How', 'was your trip', '你的旅行怎麼樣？', 'It was great.', 'What'],
  ['Why', 'are you sad', '你為什麼難過？', 'Because I lost my bike.'], ['Why', 'are you late', '你為什麼遲到？', 'Because I got up late.'], ['Why', 'do you like summer', '你為什麼喜歡夏天？', 'Because I can swim.'], ['Why', 'is she happy', '她為什麼開心？', 'Because she got a gift.'], ['Why', 'did he go to the hospital', '他為什麼去醫院？', 'Because he had a fever.'],
  ['How old', 'is your brother', '你弟弟幾歲？', "He's nine."], ['How old', 'are the twins', '那對雙胞胎幾歲？', "They're six years old."], ['How many', 'apples do you have', '你有幾顆蘋果？', 'I have five.'], ['How many', 'students are there in your class', '你們班有幾個學生？', 'Twenty-six.'], ['How many', 'books did you read', '你讀了幾本書？', 'Three books.'], ['How much', 'is this hat', '這頂帽子多少錢？', "It's two hundred dollars."], ['How much', 'are these shoes', '這雙鞋子多少錢？', "They're six hundred dollars."],
  ['How often', 'do you swim', '你多久游泳一次？', 'Twice a week.', 'How much'], ['How often', 'does she visit you', '她多久來拜訪你一次？', 'Once a month.'], ['How tall', 'are you', '你多高？', "I'm 140 centimeters tall."], ['How tall', 'is that tree', '那棵樹多高？', "It's 10 meters tall."], ['How long', 'is the movie', '那部電影有多長？', 'Two hours.'],
  ['Whose', 'bag is this', '這是誰的袋子？', "It's Ben's."], ['Whose', 'shoes are those', '那是誰的鞋子？', "They're my father's."], ['Whose', 'turn is it', '輪到誰了？', "It's my turn."],
];
const ONE = ['Who', 'What', 'When', 'Where', 'Why', 'How'], TWO = ['How old', 'How many', 'How much', 'How tall', 'How often', 'How long'];
const wrongWh = (w: string, no = ''): string[] => (w === 'Whose' ? ['Who', "Who's", 'How'] : (TWO.includes(w) ? TWO : ONE).filter((x) => x !== w && x !== no));
const ASKED: Record<string, string> = { Who: '人', "Who's": '「誰是」', What: '事物', When: '時間', Where: '地點', Why: '原因', How: '方法或狀況', Whose: '東西是誰的', 'How old': '年紀', 'How many': '數量', 'How much': '價錢', 'How tall': '高度', 'How often': '多久一次', 'How long': '時間長短' };

// ── 日期、時刻、價錢 ─────────────────────────

const LAST = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const th = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
/** 看錯或聽錯的兩位數：13 和 30、25 和 52 */
const flip = (n: number): number => { const t = Math.floor(n / 10), o = n % 10; return t === 1 && o > 1 ? o * 10 : o === 0 && t > 1 ? 10 + t : o * 10 + t; };
const span = (m: number): string => { const h = Math.floor(m / 60), x = m % 60; return [h ? `${say(h)} hour${h > 1 ? 's' : ''}` : '', x ? `${say(x)} minutes` : ''].filter(Boolean).join(' and '); };
const PRICED = [['pen', 'pens', 2, 6], ['notebook', 'notebooks', 4, 9], ['book', 'books', 20, 50], ['ruler', 'rulers', 3, 8], ['cup', 'cups', 12, 30], ['hat', 'hats', 30, 60], ['kite', 'kites', 24, 48], ['ball', 'balls', 16, 40], ['marker', 'markers', 5, 9]] as const;
const TEMP = [['hot', '熱'], ['warm', '溫暖'], ['cool', '涼爽'], ['cold', '冷']] as const, SKY = [['sunny', '晴朗'], ['cloudy', '多雲'], ['rainy', '下雨'], ['windy', '有風']] as const;
const SKY_SAID: Record<string, string> = { sunny: '出太陽', cloudy: '雲很多', rainy: '下雨', windy: '風很大' };
const skyZh = (en: string): string => SKY.find(([x]) => x === en)![1];
const CLASSES = ['Chinese', 'English', 'math', 'science', 'art', 'music', 'PE', 'social studies'];
const TRIPS = [['The class starts', 'it ends', 'How long is the class?'], ['The game starts', 'it ends', 'How long is the game?'], ['I get to the bus stop', 'the bus comes', 'How long do I wait?'], ['I leave home', 'I get to school', 'How long does it take?']] as const;
const PLANS = [['fly a kite', '放風箏', 'windy', 0], ['swim in the sea', '到海邊游泳', 'sunny', 1], ['climb a mountain', '爬山', 'sunny', -1], ['ride a bike', '騎腳踏車', 'cloudy', -1], ['play in the park', '到公園玩', 'sunny', -1], ['go jogging', '去慢跑', 'cloudy', -1]] as const;

// ── 問答：not 是放在一起會說得通的其他問答 ────────────────

interface Ask { id: string; about: string; not?: string[]; q: (r: Rng) => string; a: (r: Rng) => string }
const ASKS: readonly Ask[] = [
  { id: 'job', about: '職業', q: () => 'What does your father do?', a: (r) => `He's ${an(r.of(['police officer', 'vet', 'dentist', 'writer', 'engineer', 'pilot', 'baker', 'reporter']))}.` },
  { id: 'subject', about: '最喜歡的科目', not: ['doing'], q: () => "What's your favorite subject?", a: (r) => r.of([`It's ${r.of(CLASSES)}.`, `I like ${r.of(CLASSES)} the most.`]) },
  { id: 'ill', about: '哪裡不舒服', not: ['why', 'did', 'going', 'doing', 'offer', 'want'], q: () => "What's wrong?", a: (r) => `I have a ${r.of(['fever', 'headache', 'toothache', 'stomachache', 'cough', 'sore throat', 'runny nose'])}.` },
  { id: 'travel', about: '交通方式', q: () => 'How do you go to school?', a: (r) => r.of(['By bus.', 'By bike.', 'I walk to school.', 'By MRT.']) },
  { id: 'price', about: '價錢', q: (r) => `How much is this ${r.of(['hat', 'watch', 'kite', 'camera', 'umbrella'])}?`, a: (r) => `It's ${say(r.n(2, 18) * 50)} dollars.` },
  { id: 'birthday', about: '生日的日期', q: () => 'When is your birthday?', a: (r) => `It's on ${r.of(MONTHS)} ${th(r.n(1, 28))}.` },
  { id: 'going', about: '要去的地方', not: ['doing', 'where', 'ill', 'why', 'want', 'travel'], q: () => 'Where are you going?', a: (r) => `I'm going to the ${r.of(PLACES)}.` },
  { id: 'doing', about: '現在正在做的事', not: ['going', 'why', 'ill', 'subject'], q: () => 'What are you doing?', a: (r) => { const a = r.of(LIVE); return `I'm ${a.ing} ${a.rest}.`; } },
  { id: 'did', about: '昨天做的事', not: ['ill', 'why'], q: () => 'What did you do yesterday?', a: (r) => { const a = r.of(LIVE); return `I ${a.past} ${a.rest}.`; } },
  { id: 'getup', about: '起床的時刻', q: () => 'What time do you get up?', a: (r) => `At ${oclock(r.n(5, 7) * 60 + r.n(0, 5) * 10)}.` },
  { id: 'whose', about: '東西是誰的', q: (r) => `Whose ${r.of(GOODS).en} is this?`, a: (r) => `It's my ${r.of(['sister', 'brother', 'father', 'mother', 'uncle', 'aunt'])}'s.` },
  { id: 'offer', about: '要不要', not: ['want', 'may', 'did', 'ill'], q: (r) => `Would you like some ${r.of(['juice', 'tea', 'bread', 'soup', 'noodles'])}?`, a: (r) => r.of(['Yes, please.', "No, thanks. I'm full."]) },
  { id: 'may', about: '能不能借用', not: ['offer', 'whose', 'doing', 'going'], q: (r) => `May I use your ${r.of(['pen', 'ruler', 'camera', 'computer', 'umbrella'])}?`, a: () => 'Sure. Here you are.' },
  { id: 'often', about: '多久一次', q: (r) => { const a = r.of(LIVE); return `How often do you ${a.v} ${a.rest}?`; }, a: (r) => r.of(['Once a week.', 'Twice a week.', 'Three times a month.', 'Every day.']) },
  { id: 'where', about: '地點在哪裡', not: ['going'], q: (r) => `Where is the ${r.of(SHOPS)}?`, a: (r) => `It's ${r.of(['next to', 'across from', 'behind'])} the ${r.of(['post office', 'police station', 'train station'])}.` },
  { id: 'sky', about: '昨天的天氣', q: () => 'How was the weather yesterday?', a: (r) => `It was ${r.of(TEMP)[0]} and ${r.of(SKY)[0]}.` },
  { id: 'look', about: '長相', q: () => 'What does your sister look like?', a: (r) => `She's ${r.of(['tall', 'thin', 'short'])}. She has ${r.of(['long', 'short', 'black', 'brown'])} hair.` },
  { id: 'why', about: '遲到的原因', not: ['ill', 'did', 'doing', 'going', 'travel', 'sky'], q: () => 'Why are you late?', a: (r) => r.of(['Because I got up late.', 'Because the bus was late.', 'Because I lost my way.']) },
  { id: 'want', about: '午餐想吃什麼', not: ['offer'], q: () => 'What do you want for lunch?', a: (r) => `I want some ${r.of(['noodles', 'dumplings', 'rice', 'soup', 'bread', 'salad'])}.` },
];
const four = (r: Rng): [Ask, ...Ask[]] => { const x = r.of(ASKS); return [x, ...r.mix(ASKS.filter((y) => y !== x && !x.not?.includes(y.id) && !y.not?.includes(x.id))).slice(0, 3)]; };

const S = (id: string, unit: 'words' | 'tense' | 'dialogue' | 'phonics', codes: string[], name: string, make: Skill['make']): Skill => ({ id, unitId: `english-III-${unit}`, codes, name, make });

export const GRADE5: readonly Skill[] = [
  S('word', 'words', ['Ac-III-4', 'D-III-3'], '主題單字', G([toEnglish(WORDS5)], [toChinese(LETTERS5, ALL_WORDS)], [clue])),
  S('group', 'words', ['D-III-1'], '單字分類', grouping(WORDS5)),
  S('spell', 'phonics', ['Ab-III-5'], '拼字', G([rightSpelling(LETTERS5, taken, 5)], [twoGaps], [unscramble(LETTERS5, 5, 8)])),
  S('ed', 'phonics', ['Ab-III-1', 'Ab-III-5'], '-ed 的三種唸法', G([(r) => {
    const k = r.of(KINDS), [m, a] = r.mix(ED[k]!) as [string, string], w = r.mix(KINDS.filter((x) => x !== k).flatMap((x) => r.mix(ED[x]!).slice(0, 2))).slice(0, 3), kind = (x: string) => KINDS.find((y) => ED[y]!.includes(x))!;
    return draft(r, `哪一個字字尾的 -ed，和 ${m} 的 -ed 唸法一樣？`, a, w, `${m} 和 ${a} 的 -ed 都${SOUND[k]}，因為${WHY[k]}。${w.map((x) => `${x} 的${SOUND[kind(x)]}`).join('，')}。`);
  }], [(r) => {
    const [k, j] = r.mix(KINDS) as [string, string], three = r.mix(ED[k]!).slice(0, 3), a = r.of(ED[j]!);
    return draft(r, '哪一個字字尾的 -ed，唸法和另外三個不同？', a, three, `${three.join('、')} 的 -ed 都${SOUND[k]}，因為${WHY[k]}；${a} 的 -ed ${SOUND[j]}。不能只看拼法都是 -ed。`);
  }], [(r) => {
    const k = r.of(KINDS), good = r.mix(ED[k]!).slice(0, 3), mixed = KINDS.map((x, i) => { const [a, b] = r.mix(ED[x]!.filter((y) => !good.includes(y))); return r.mix([a!, b!, r.of(ED[KINDS[(i + r.n(1, 2)) % 3]!]!)]); });
    return draft(r, '哪一組三個字的 -ed，唸法都一樣？', good.join('、'), mixed.map((g) => g.join('、')), `${good.join('、')} 的 -ed 都${SOUND[k]}，因為${WHY[k]}。其他三組都有一個字的唸法不同，要一個一個唸。`);
  }])),
  S('verb', 'tense', ['Ad-III-2'], '現在式與第三人稱單數', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), [t, tz] = r.of(HABIT), right = form(s, a);
    return draft(r, `${s.en} ___ ${a.rest} ${t}.（${s.zh}${tz}${a.zh}。）`, right, [s.n === 's' ? a.v : a.s, a.ing, `${BE[s.n]} ${a.v}`], `${t} 說的是平常的習慣，用現在式。${why3(s)}，動詞用 ${right}${s.n === 's' ? '，不能用原形' : '，不加 s'}；前面也不能再加 ${BE[s.n]}。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => p.n === 's')), a = r.of(ACTS), [t, tz] = r.of(HABIT);
    return draft(r, `${s.en} ___ ${a.rest} ${t}.（${s.zh}${tz}${a.zh}。）\n哪一個寫法正確？`, a.s, badS(a), `${why3(s)}，${a.v} 要寫成 ${a.s}：${a.s.endsWith('ies') ? '字尾是子音加 y，把 y 改成 ies' : a.s === `${a.v}es` ? '字尾是 sh、ch、x 或 o，要加 es' : a.v.endsWith('y') ? 'y 前面是母音，直接加 s' : '直接加 s'}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), i = r.n(0, 6), t = `on ${DAYS[i]}s`, no = `${does(s)}n't`, un = does(s) === 'do' ? "doesn't" : "don't";
    return draft(r, `「${s.zh}星期${WEEK[i]}不${a.zh}。」英文怎麼說？`, line(s.en, no, a.v, a.rest, t), [line(s.en, un, a.v, a.rest, t), line(s.en, no, a.s, a.rest, t), line(s.en, BE[s.n], 'not', a.v, a.rest, t), line(s.en, 'not', form(s, a), a.rest, t)], `${why3(s)}，「不」用 ${no}，後面的動詞用原形 ${a.v}。${s.n === 's' ? "s 已經在 doesn't 裡，動詞不再加 s" : '動詞也不加 s'}。`);
  }, (r) => {
    const s = r.of(LED), a = r.of(ACTS), i = r.n(0, 6), t = `on ${DAYS[i]}s`, h = cap(does(s)), q = (x: string, v: string) => `${x} ${inside(s)} ${v} ${a.rest} ${t}?`;
    return draft(r, `「${zhYou(s)}星期${WEEK[i]}${a.zh}嗎？」英文怎麼問？`, q(h, a.v), [q(h === 'Do' ? 'Does' : 'Do', a.v), q(h, a.s), q(cap(BE[s.n]), a.v)], `問平常的習慣，主詞${s.n === 's' ? '是第三人稱單數，用 Does 開頭' : '不是第三人稱單數，用 Do 開頭'}，後面的動詞用原形 ${a.v}。${cap(BE[s.n])} 不能和原形動詞放在一起。`);
  }])),
  S('now', 'tense', ['Ad-III-2'], '現在進行式', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(LIVE), be = BE[s.n], bad = other(r, ['am', 'is', 'are'], be);
    return draft(r, `${r.n(0, 1) ? `Look! ${s.en} ___ ${a.rest}.` : `${s.en} ___ ${a.rest} now.`}（${s.zh}${busy(a)}。）`, `${be} ${a.ing}`, [`${bad} ${a.ing}`, a.ing, `${be} ${a.v}`], `「正在」做的事，用 be 動詞加上動詞 -ing。主詞是 ${s.en}，用 ${be} ${a.ing}。只寫 ${a.ing} 少了 be 動詞，${be} ${a.v} 少了 -ing。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(LIVE);
    return draft(r, `${s.en} ${BE[s.n]} ___ ${a.rest} now.（${s.zh}${busy(a)}。）\n哪一個寫法正確？`, a.ing, badIng(a), `${a.v} 要寫成 ${a.ing}：${a.v.endsWith('e') ? '字尾是不發音的 e，先去掉 e 再加 ing' : a.ing === `${a.v}ing` ? '直接加 ing' : '字尾是短母音加一個子音，要多寫一次最後的字母，再加 ing'}。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => /^(My|The)/.test(p.en))), [a, b] = r.mix(LIVE) as [Act, Act], [t, tz] = r.of(HABIT), be = BE[s.n], pair = (x: string, y: string) => `${x} / ${y}`;
    return a.v === b.v ? null : draft(r, `${s.en} ___ ${a.rest} ${t}, but now ${s.pro} ___ ${b.rest}.（${s.zh}${tz}${a.zh}，現在${busy(b)}。）`, pair(form(s, a), `${be} ${b.ing}`), [pair(`${be} ${a.ing}`, form(s, b)), pair(form(s, a), b.ing), pair(s.n === 's' ? a.v : a.s, `${be} ${b.ing}`), pair(`${be} ${a.v}`, `${be} ${b.ing}`)], `${t} 是習慣，用現在式 ${form(s, a)}；now 是正在做，用 ${be} ${b.ing}。兩個空格的時間不同，要分開想。`);
  }])),
  S('past', 'tense', ['Ad-III-2'], '過去式', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), [t, tz] = r.of(PAST);
    return !awake(a, t) ? null : draft(r, `${s.en} ___ ${a.rest} ${t}.（${s.zh}${tz}${a.zh}。）`, a.past, [a.v, a.s, a.ing, `${BE[s.n]} ${a.v}`], `${t} 是過去的時間，動詞要用過去式 ${a.past}。${a.v} 和 ${a.s} 都是現在式；過去式不管主詞是誰，都是同一個樣子。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), [t, tz] = r.of(PAST);
    return !awake(a, t) ? null : draft(r, `${s.en} ___ ${a.rest} ${t}.（${s.zh}${tz}${a.zh}。）\n哪一個寫法正確？`, a.past, badPast(a), `${a.v} 的過去式是 ${a.past}，${!a.past.endsWith('ed') || a.v === 'feed' ? '變化不規則，不能直接加 ed，要單獨記' : a.past.endsWith('ied') ? '字尾是子音加 y，把 y 改成 ied' : a.v.endsWith('e') ? '字尾已經有 e，只加 d' : a.past === `${a.v}ed` ? '直接加 ed' : '要多寫一次最後的字母，再加 ed'}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), [t, tz] = r.of(PAST.slice(0, 4));
    return draft(r, `「${s.zh}${tz}沒有${a.zh}。」英文怎麼說？`, line(s.en, "didn't", a.v, a.rest, t), [line(s.en, "didn't", a.past, a.rest, t), line(s.en, `${does(s)}n't`, a.v, a.rest, t), line(s.en, `${WAS[s.n]}n't`, a.v, a.rest, t), line(s.en, 'not', a.past, a.rest, t)], `過去的「沒有」用 didn't，後面的動詞用原形 ${a.v}。過去的意思已經在 did 裡，不能再寫 ${a.past}。`);
  }, (r) => {
    const s = r.of(LED), a = r.of(ACTS), [t, tz] = r.of(PAST.slice(0, 4)), q = (x: string, v: string) => `${x} ${inside(s)} ${v} ${a.rest} ${t}?`;
    return draft(r, `「${zhYou(s)}${tz}有${a.zh}嗎？」英文怎麼問？`, q('Did', a.v), [q('Did', a.past), q(cap(does(s)), a.v), q(cap(WAS[s.n]), a.v)], `${t} 是過去，問句用 Did 開頭，後面的動詞用原形 ${a.v}。${cap(does(s))} 問的是平常的習慣。`);
  }, (r) => {
    const s = r.of(PEOPLE), a = r.of(LIVE), k = r.n(0, 2), ago = ['yesterday', 'last Sunday', 'two days ago', 'last month'], v = [a.past, form(s, a), `${BE[s.n]} ${a.ing}`][k]!;
    const x = r.of([ago, ['every day', 'every weekend', 'every Friday'], ['now', 'right now']][k]!), wrong = k ? ago : ['tomorrow', 'now', 'next week', 'next Sunday'];
    return draft(r, `${s.en} ${v} ${a.rest} ___.\n空格填哪一個時間才對？`, x, wrong, `先看動詞：${v} ${['是過去式，要配過去的時間', '是現在式，說的是習慣', '說的是正在做的事'][k]}，所以填 ${x}。其他三個時間都和動詞的樣子不合。`);
  }])),
  S('helper', 'tense', ['Ad-III-2', 'B-III-2'], '問句的開頭與簡答', G([(r) => {
    const s = r.of(LED), all = ['Is', 'Are', 'Do', 'Does'];
    if (r.n(0, 2) === 0) { const en = r.of(['busy', 'happy', 'tired', 'hungry', 'sick', 'tall', 'excited', 'bored', 'worried']); return draft(r, `___ ${inside(s)} ${en}?`, cap(BE[s.n]), all, `${en} 是形容詞，不是動詞，問句用 be 動詞開頭。主詞是 ${inside(s)}，用 ${cap(BE[s.n])}。`); }
    const a = r.of(ACTS);
    return draft(r, `___ ${inside(s)} ${a.v} ${a.rest} every day?`, cap(does(s)), all, `句子裡有動詞原形 ${a.v}，問句用 Do 或 Does 開頭，不用 be 動詞。主詞是 ${inside(s)}，用 ${cap(does(s))}。`);
  }], [(r) => {
    const s = r.of(LED), a = r.of(LIVE), ok = r.n(0, 1) === 1, k = r.n(0, 2), you = s.en === 'You', p = you ? 'I' : s.pro, h = does(s), be = you ? 'am' : BE[s.n], was = you ? 'was' : WAS[s.n], not = (x: string) => (x === 'am' ? `${p}'m not` : `${p} ${x}n't`);
    const q = [`Did ${inside(s)} ${a.v} ${a.rest} yesterday?`, `${cap(h)} ${inside(s)} ${a.v} ${a.rest} every day?`, `${cap(BE[s.n])} ${inside(s)} ${a.ing} ${a.rest} now?`][k]!, right = ['did', h, be][k]!, wrong = [[h, was], [be, 'did'], [h, 'did']][k]!;
    const reply = (yes: boolean, x: string) => (yes ? `Yes, ${p} ${x}.` : `No, ${not(x)}.`);
    return draft(r, `A: ${q}\nB: ___（${ok ? '對' : ['沒有', '不是', '沒有'][k]}。）`, reply(ok, right), [reply(!ok, right), ...wrong.map((x) => reply(ok, x))], `問句用 ${q.split(' ')[0]} 開頭，簡答是「${reply(ok, right)}」。${wrong.join(' 和 ')} 配的是別種問句。`);
  }], [(r) => {
    const s = r.of(LED), k = r.n(0, 3), a = r.of(LIVE), adj = r.of(['busy', 'tired', 'sick', 'hungry', 'happy', 'excited']), t = r.of(['yesterday', 'last night', 'last Sunday']), D = cap(does(s)), B = cap(BE[s.n]), W = cap(WAS[s.n]), me = inside(s);
    const [q, x, w, hint] = ([[`___ ${me} ${a.v} ${a.rest} ${t}?`, 'Did', [D, B, W], `${t} 是過去，又有動詞原形 ${a.v}`], [`___ ${me} ${a.v} ${a.rest} every day?`, D, [B, W, D === 'Do' ? 'Does' : 'Do'], `every day 是習慣，又有動詞原形 ${a.v}`], [`___ ${me} ${a.ing} ${a.rest} now?`, B, ['Did', D, W], `now 是現在，${a.ing} 要配 be 動詞`], [`___ ${me} ${adj} ${t}?`, W, ['Did', B, D], `${t} 是過去，${adj} 是形容詞，要配過去的 be 動詞`]] as [string, string, string[], string][])[k]!;
    return awake(a, t) ? draft(r, q, x, w, `${hint}，所以用 ${x} 開頭。先看時間，再看後面是動詞原形、-ing，還是形容詞。`) : null;
  }])),
  S('often', 'tense', ['Ad-III-2'], '多常做：頻率', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS), [en, z] = r.of(OFTEN);
    return draft(r, `${s.en} ___ ${form(s, a)} ${a.rest}.（${s.zh}${z}${a.zh}。）`, en, OFTEN.map(([x]) => x), `「${z}」是 ${en}。${OFTEN.filter(([x]) => x !== en).map(([x, y]) => `${x} 是「${y}」`).join('，')}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(OBJECT), [en, z] = r.of(OFTEN), v = form(s, a);
    return draft(r, `「${s.zh}${z}${a.zh}。」英文怎麼說？`, line(s.en, en, v, a.rest), [line(s.en, v, en, a.rest), line(s.en, en, s.n === 's' ? a.v : a.s, a.rest), line(s.en, BE[s.n], en, v, a.rest)], `${en} 放在主詞和動詞中間，不能插在 ${v} 和 ${a.rest} 之間。${why3(s)}，動詞還是要用 ${v}，也不用加 ${BE[s.n]}。`);
  }], [(r) => {
    const [who] = names(r.mix, 1) as [string], [a, b, c] = r.mix(LIVE) as [Act, Act, Act], n = r.of([2, 3]), rows = r.mix([[a, 7], [b, n], [c, 0]] as [Act, number][]), st = (w: string, x: Act) => line(who, w, x.s, x.rest);
    if (new Set([a.v, b.v, c.v]).size < 3) return null;
    const [good, fact, bad] = r.of<[string, string, string[]]>([[st('always', a), `${a.zh} 7 天，每天都做，用 always`, [st('always', b), st('never', b), st('always', c), st('sometimes', c)]], [st('sometimes', b), `${b.zh} ${n} 天，有時候做，用 sometimes`, [st('never', a), st('always', c), st('sometimes', c)]], [st('never', c), `${c.zh} 0 天，從來不做，用 never`, [st('never', a), st('never', b), st('always', b)]]]);
    return draft(r, `${who} 每個星期都這樣：\n${rows.map(([x, d]) => `${x.zh} ${d} 天`).join('、')}\n哪一句是對的？`, good, bad, `一個星期有 7 天。${fact}。其他三句的次數都和紀錄不合。`);
  }])),
  S('when', 'words', ['Ad-III-2'], '時間前面的 in、on、at', G([(r) => {
    const p = r.of(PREPS), t = WHEN[p](r), s = r.of(WE), a = r.of(FREE);
    return draft(r, `${s.en} ${form(s, a)} ${a.rest} ___ ${t}.`, p, ['in', 'on', 'at', 'of'], `${rule(p, t)}。月份、季節和一天裡的一段時間用 in，某一天用 on，幾點鐘用 at。`);
  }], [(r) => {
    const [p, u, x, y] = r.of([['at', 'on', oclock(r.n(6, 20) * 60 + r.of([0, 15, 30])), r.of(DAYS)], ['at', 'in', oclock(r.n(6, 10) * 60 + r.of([0, 10, 20, 30, 40])), 'the morning'], ['on', 'in', `${r.of(DAYS)}s`, r.of(MONTHS)], ['at', 'in', 'night', r.of(SEASONS)]] as const), s = r.of(WE), a = r.of(FREE);
    return draft(r, `${s.en} ${form(s, a)} ${a.rest} ___ ${x} ___ ${y}.\n兩個空格依序填哪一組？`, `${p} / ${u}`, [`${u} / ${p}`, `${p} / ${p}`, `${u} / ${u}`], `${rule(p, x)}；${rule(u, y)}。兩個時間各看各的。`);
  }], [(r) => {
    const p = r.of(PREPS), make = (right: (typeof PREPS)[number], use: string): [string, string] => { const s = r.of(WE), a = r.of(FREE), t = WHEN[right](r); return [line(s.en, form(s, a), a.rest, use, t), t]; };
    const good = make(p, p), bad = PREPS.map((q) => make(q, other(r, PREPS, q)));
    return draft(r, '哪一句的時間說法正確？', good[0], bad.map(([x]) => x), `${rule(p, good[1])}。另外三句，${bad.map(([, t], i) => `${t} 要用 ${PREPS[i]}`).join('，')}。`);
  }])),
  S('map', 'words', ['Ac-III-4', 'B-III-2'], '街上的位置', G([(r) => {
    const [a, b] = r.mix(SHOPS) as [string, string], p = r.of(Object.keys(SPOT));
    return draft(r, `The ${a} is ___ the ${b}.（${zh(a)}在${zh(b)}${SPOT[p]}。）`, p, Object.keys(SPOT), `${p} 是「在……${SPOT[p]}」。${Object.entries(SPOT).filter(([k]) => k !== p).map(([k, v]) => `${k} 是${v}`).join('，')}。`);
  }], [(r) => {
    const row = r.mix(SHOPS).slice(0, 5), i = r.n(1, 3), L = row[i - 1]!, R = row[i + 1]!, bt = (x: string, y: string) => `It's between the ${x} and the ${y}.`;
    // 只收「不在這兩個之間」的組合，隔著幾棟的中間也不算錯
    const no = row.flatMap((x, a) => row.slice(a + 1).map((y, b) => [x, y, a, a + 1 + b] as const)).filter(([, , a, b]) => i < a || i > b).map(([x, y]) => bt(x, y)), far = row.filter((_, j) => Math.abs(j - i) > 1);
    return draft(r, `街上由左到右是：${row.join('、')}。\nWhere is the ${row[i]}?`, bt(L, R), [...no, ...far.map((x) => `It's next to the ${x}.`)], `${row[i]}（${zh(row[i]!)}）的左邊是 ${L}，右邊是 ${R}，所以在這兩個的中間（between）。next to 是「在隔壁」，中間不能隔著別的房子。`);
  }], [(r) => {
    const six = r.mix(SHOPS).slice(0, 6), top = six.slice(0, 3), low = six.slice(3), [mine, them] = r.mix([top, low]) as [string[], string[]], i = r.n(0, 2), nx = i === 1 ? r.of([0, 2]) : 1;
    return draft(r, `路的這邊由左到右：${top.join('、')}\n正對面由左到右：${low.join('、')}\nIt's next to the ${mine[nx]}. It's across from the ${them[i]}. 是哪裡？`, mine[i]!, six.filter((x) => x !== mine[nx] && x !== them[i]), `next to 是隔壁，across from 是正對面。${them[i]} 的正對面是 ${mine[i]}，它也在 ${mine[nx]} 隔壁，兩個條件都符合。`);
  }])),
  S('whose', 'words', ['Ad-III-2', 'B-III-1'], '代名詞與所有格', G([(r) => {
    const [p, z, w, why] = r.of(OWN), n = r.of(GOODS), [q, c] = r.of([[`This is ___ ${n.en}.`, `這是${z}${n.zh}。`], [`These are ___ ${plural(n.en)}.`, `這些是${z}${n.zh}。`], [`Where is ___ ${n.en}?`, `${z}${n.zh}在哪裡？`]] as const);
    return draft(r, `${q}（${c}）`, p, w, `「${z}」後面接東西時用 ${p}。${why}。`);
  }], [(r) => {
    const s = r.of(REFER), [o, w] = OBJ[s.pro]!, thing = !PEOPLE.includes(s), adj = r.of(thing ? ['new', 'old', 'big', 'small'] : ['nice', 'kind', 'busy', 'tired', 'happy']), f = r.of(thing ? ['I like ___.', 'I want ___.', 'Look at ___.', 'I see ___ every day.'] : ['I like ___.', 'I know ___.', 'Look at ___.', 'I play with ___.', 'I talk to ___ every day.']);
    return draft(r, `${s.en} ${BE[s.n]} ${adj}. ${f}`, o, w, `空格說的是前面的 ${s.en}，又放在動詞或介系詞的後面，所以用 ${o}。${w[0]} 不能放在這個位置。`);
  }], [(r) => {
    const [o, z] = r.of(OWNERS), n = r.of(OBJECTS), [adj, az] = r.of([['new', '新的'], ['old', '舊的'], ['big', '大的'], ['small', '小的']] as const), O = cap(o), [first, noun] = o.split(' ') as [string, string];
    return draft(r, `「${z}的${n.zh}是${az}。」英文怎麼說？`, `${O}'s ${n.en} is ${adj}.`, [`${O} ${n.en} is ${adj}.`, `${O}s ${n.en} is ${adj}.`, `${O} is ${n.en} ${adj}.`, `${cap(first)} ${n.en}'s ${noun} is ${adj}.`], `「誰的」要在那個人後面加上 's：${o}'s ${n.en}。不能像中文一樣直接連在一起，也不能漏掉那一撇。`);
  }, (r) => {
    const [o] = r.of(OWNERS), n = r.of(OBJECTS), she = /sister|mother|aunt|girl/.test(o) ? 'She' : 'He';
    return draft(r, `A: Whose ${n.en} is this?\nB: ___`, `It's ${o}'s.`, [`It's ${o}.`, `${she}'s ${o}.`, `Its ${o} ${n.en}.`, `It's ${o}s.`], `Whose 問的是「誰的」，要回答 ${o}'s，後面的 ${n.en} 可以省略。It's ${o}. 的意思變成「它是那個人」，不通。`);
  }])),
  S('wh', 'dialogue', ['Ad-III-2', 'B-III-2'], '疑問詞', G([(r) => {
    const [w, rest, z, , no] = r.of(WH), bad = r.mix(wrongWh(w, no)).slice(0, 3);
    return draft(r, `___ ${rest}?（${z}）`, w, bad, `這一句問的是${ASKED[w]}，用 ${w}。${bad.map((x) => `${x} 問的是${ASKED[x]}`).join('，')}。`);
  }], [(r) => {
    const [w, rest, , a, no] = r.of(WH);
    return draft(r, `A: ___ ${rest}?\nB: ${a}`, w, wrongWh(w, no), `B 回答的是${ASKED[w]}，所以 A 要用 ${w} 來問。先看回答說的是什麼，再選疑問詞。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => p.n === 's' && /^My/.test(p.en))), place = r.of(PLACES), by = r.of(['bus', 'bike', 'taxi', 'scooter', 'car']), day = `on ${r.of(DAYS)}s`, k = r.n(0, 3);
    const qs = ['Who goes there?', `Where does ${s.pro} go?`, `How does ${s.pro} go there?`, `When does ${s.pro} go there?`], as = [`${s.en}.`, `To the ${place}.`, `By ${by}.`, `${cap(day)}.`];
    return draft(r, `${s.en} goes to the ${place} by ${by} ${day}.\nA: ___\nB: ${as[k]}`, qs[k]!, qs, `B 只回答「${as[k]}」，說的是${['人，要用 Who', '地點，要用 Where', '交通方式，要用 How', '時間，要用 When'][k]} 問。四句都能問這件事，但只有一句問的是這個部分。`);
  }])),
  S('date', 'words', ['Ac-III-4'], '月份、序數與日期', G([(r) => {
    const i = r.n(0, 11), m = (d: number) => MONTHS[(i + d + 12) % 12]!, n = i + 1, near = [-2, -1, 1, 2, 5, 7].map(m);
    return r.of([
      () => draft(r, `${n} 月的英文是哪一個？`, m(0), near, `${n} 月是 ${m(0)}。前一個月是 ${m(-1)}，後一個月是 ${m(1)}。`),
      () => draft(r, `The ${nth(n)} month of the year is ___.`, m(0), near, `${nth(n)} 是「第 ${n}」，一年的第 ${n} 個月是 ${m(0)}。${m(1)} 是下一個月。`),
      () => draft(r, `Which month comes right after ${m(0)}?`, m(1), [-1, 2, 3, 6].map(m), `right after 是「緊接在後面」。${m(0)} 是 ${n} 月，下一個月是 ${m(1)}。${m(-1)} 是前一個月。`),
      () => draft(r, `Which month comes right before ${m(0)}?`, m(-1), [-2, 1, 2, 5].map(m), `right before 是「緊接在前面」。${m(0)} 是 ${n} 月，前一個月是 ${m(-1)}。${m(1)} 是下一個月。`),
    ])();
  }], [(r) => {
    const i = r.n(0, 11), d = r.n(1, LAST[i]!), m = MONTHS[i]!, f = flip(d);
    return draft(r, `「${i + 1} 月 ${d} 日」的英文是哪一個？`, `${m} ${nth(d)}`, [...(f > 0 && f <= LAST[i]! ? [`${m} ${nth(f)}`] : []), `${MONTHS[(i + 1) % 12]} ${nth(d)}`, `${MONTHS[(i + 11) % 12]} ${nth(d)}`, `${m} ${nth(d < 28 ? d + 1 : d - 1)}`], `${i + 1} 月是 ${m}，${d} 日用序數 ${nth(d)}（${th(d)}）。月份和日期都要核對。`);
  }, (r) => {
    const d = r.n(1, 31), base = say(d), f = flip(d), bad = [base, `${base}th`, base.replace(/y$/, 'yth'), base.replace(/ve$/, 'veth'), base.replace(/e$/, 'th'), nth(f > 0 && f <= 31 ? f : d), nth(d < 31 ? d + 1 : d - 1), nth(d > 1 ? d - 1 : 3)].filter((x) => x !== nth(d));
    return draft(r, `「第 ${d} 天」的 ${th(d)}，英文怎麼寫？`, nth(d), [...new Set(bad)].slice(0, 3), `${th(d)} 要寫成 ${nth(d)}。${base} 是數量 ${d}；${/(first|second|third)$/.test(nth(d)) ? '個位是 1、2、3 的寫法比較特別' : nth(d) === `${base}th` ? '這個字直接加 th' : '這個字加 th 時，拼法會改變'}。`);
  }], [(r) => {
    const i = r.of([0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), len = LAST[i]!, d = r.n(len - 8, len - 1), n = r.n(len - d + 1, 10), at = (m: number, x: number) => `${MONTHS[m % 12]} ${th(x)}`, x = d + n - len;
    return draft(r, `Today is ${at(i, d)}. My birthday is ${say(n)} days from today. When is my birthday?`, at(i + 1, x), [at(i + 1, x + 1), ...(x > 1 ? [at(i + 1, x - 1)] : []), at(i, x), at(i + 2, x), at(i + 1, n)], `${MONTHS[i]} 有 ${len} 天，到月底還有 ${len} − ${d} = ${len - d} 天，再過 ${n} − ${len - d} = ${x} 天，是 ${at(i + 1, x)}。要先知道這個月有幾天。`);
  }])),
  S('clock', 'dialogue', ['Ac-III-4', 'D-III-3'], '時刻與時間長短', G([(r) => {
    const pm = r.n(0, 1) === 1, h = pm ? r.n(1, 5) : r.n(6, 11), m = r.n(11, 59), t = h * 60 + m, part = pm ? 'in the afternoon' : 'in the morning', f = flip(m), time = (x: number, p = part) => `${oclock(x)} ${p}`;
    return draft(r, `「${pm ? '下午' : '早上'} ${digits(t)}」的英文是哪一個？`, time(t), [time(t, pm ? 'in the morning' : 'in the afternoon'), time(t + 60), ...(f < 60 && f > 9 ? [time(h * 60 + f)] : []), time(m > 49 ? t - 10 : t + 10)], `先說幾點，再說幾分：${digits(t)} 是 ${oclock(t)}。${pm ? '下午是 in the afternoon' : '早上是 in the morning'}，放在時刻的後面。`);
  }], [(r) => {
    const what = r.of(['movie', 'game', 'show', 'class', 'party']), t = r.n(8, 18) * 60 + r.n(1, 5) * 10, d = what === 'class' ? r.of([40, 50, 80]) : r.of([70, 80, 90, 100, 110, 130, 140, 150]), e = t + d;
    return (t % 60) + (d % 60) <= 60 ? null : draft(r, `The ${what} starts at ${oclock(t)}. It is ${span(d)} long. What time does it end?`, `At ${oclock(e)}.`, [e - 60, e + 60, e + 10, e - 10].map((x) => `At ${oclock(x)}.`), `${digits(t)} 再過 ${span(d)}（${d} 分鐘）是 ${digits(e)}，也就是 ${oclock(e)}。分鐘滿 60 要進 1 小時，忘了進位就會少 1 小時。`);
  }], [(r) => {
    const [a, b, ask] = r.of(TRIPS), t = r.n(7, 15) * 60 + r.n(3, 11) * 5, d = r.n(3, 11) * 5, e = t + d;
    if (Math.floor(t / 60) === Math.floor(e / 60) || e % 60 === 5) return null;
    return draft(r, `${a} at ${oclock(t)}, and ${b} at ${oclock(e)}. ${ask}`, `${say(d)} minutes`, [d + 40, d + 10, d > 10 ? d - 10 : d + 5, d + 5].filter((x) => x < 100).map((x) => `${say(x)} minutes`), e % 60 ? `從 ${digits(t)} 到 ${digits(e)}：先到整點 ${60 - (t % 60)} 分鐘，再過 ${e % 60} 分鐘，一共 ${d} 分鐘。1 小時是 60 分鐘，不能當成 100 來減。` : `從 ${digits(t)} 到 ${digits(e)}：再 ${d} 分鐘就到整點。1 小時是 60 分鐘，不能當成 100 來減。`);
  }])),
  S('money', 'dialogue', ['Ac-III-4', 'B-III-2'], '價錢', G([(r) => {
    const n = r.n(11, 99) * 10 + r.of([0, 0, 5, r.n(1, 9)]), h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10, big = h * 1000 + (n % 100), up = r.n(0, 1) === 1, show = (x: number) => (up ? `${say(x)} dollars` : `${x} 元`);
    const w = [h * 100 + flip(n % 100), h * 100 + o * 10 + t, t * 100 + h * 10 + o, n + 10, n + 100].filter((x) => x > 99 && x < 1000 && x !== n);
    return draft(r, up ? `「${n} 元」的英文是哪一個？` : `It's ${say(n)} dollars. 這是多少錢？`, show(n), [...w, big].map(show), `${h * 100} 是 ${say(h * 100)}${n % 100 ? `，${n % 100} 是 ${say(n % 100)}，中間加 and` : ''}。hundred 是百，thousand 是千；-teen 和 -ty 也要看清楚。`);
  }], [(r) => {
    const [x, y] = r.mix(PRICED) as [(typeof PRICED)[number], (typeof PRICED)[number]], p = r.n(x[2], x[3]) * 5, q = r.n(y[2], y[3]) * 5, k = r.n(2, 4), t = k * p + q;
    return draft(r, `A ${x[0]} is ${say(p)} dollars. A ${y[0]} is ${say(q)} dollars. I buy ${say(k)} ${x[1]} and a ${y[0]}. How much are they?`, `${t} dollars`, [p + q, k * (p + q), p + k * q, t + 10, t - 10].filter((v) => v !== t).map((v) => `${v} dollars`), `${x[0]} 一個 ${p} 元，買 ${k} 個是 ${p} × ${k} = ${k * p}（元）；再加上 ${y[0]} 的 ${q} 元，一共 ${t} 元。不能忘了數量。`);
  }], [(r) => {
    const [x, y] = r.mix(PRICED) as [(typeof PRICED)[number], (typeof PRICED)[number]], p = r.n(x[2], x[3]) * 5, q = r.n(y[2], y[3]) * 5, have = r.of([100, 200, 500, 1000].filter((v) => v > p + q)), left = have - p - q;
    return draft(r, `I have ${say(have)} dollars. I buy a ${x[0]} for ${say(p)} dollars and a ${y[0]} for ${say(q)} dollars. How much do I have now?`, `${left} dollars`, [p + q, have - p, have - q, left + 10, left - 10].filter((v) => v > 0 && v !== left).map((v) => `${v} dollars`), `一共花了 ${p} + ${q} = ${p + q}（元），剩下 ${have} − ${p + q} = ${left}（元）。題目問的是還有多少，不是花了多少。`);
  }, (r) => {
    const items = r.mix(PRICED.filter((x) => !['pen', 'ruler', 'notebook', 'marker'].includes(x[0]))).slice(0, 4).map((x) => x[0]), have = r.of([60, 80, 90, 100, 110, 120, 150]), ps = items.map((_, i) => (i === 0 ? r.n(Math.max(4, have / 5 - 6), have / 5) * 5 : r.n(have / 5 + 1, have / 5 + 16) * 5)), rows = r.mix(items.map((x, i) => [x, ps[i]!] as const));
    return new Set(ps).size < 4 ? null : draft(r, `I have ${say(have)} dollars.\n${rows.map(([x, p]) => `${x}: ${say(p)} dollars`).join('\n')}\nWhat can I buy?`, `The ${items[0]}.`, items.map((x) => `The ${x}.`), `${say(have)} 是 ${have} 元。${rows.map(([x, p]) => `${x} ${p} 元`).join('，')}，只有 ${items[0]} 沒有超過 ${have} 元。`);
  }])),
  S('weather', 'dialogue', ['Ac-III-4', 'D-III-3'], '天氣', G([(r) => {
    const [t, tz] = r.of(TEMP), [k, kz] = r.of(SKY), past = r.n(0, 1) === 1, [d, dz] = r.of<readonly [string, string]>(past ? [['yesterday', '昨天'], ['last Sunday', '上個星期日'], ['last Friday', '上個星期五']] : [['now', '現在']]), be = past ? 'was' : 'is', it = (b: string, x: string, y: string) => `It ${b} ${x} and ${y} ${d}.`;
    return draft(r, `「${dz}很${tz}，而且${SKY_SAID[k]}。」英文怎麼說？`, it(be, t, k), [it(be, other(r, TEMP.map(([x]) => x), t), k), it(be, t, other(r, SKY.map(([x]) => x), k)), it(past ? 'is' : 'was', t, k)], `${t} 是${tz}，${k} 是${kz}。${dz}${past ? '已經過去，用 was' : '說的是目前，用 is'}。`);
  }], [(r) => {
    const i = r.n(0, 3), rows = [0, 1, 2, 3].map((j) => ({ day: DAYS[(i + j) % 7]!, sky: r.of(SKY)[0], deg: r.n(12, 34) })), it = r.of(rows), table = rows.map((x) => `${x.day}: ${x.sky}, ${x.deg}°C`).join('\n'), top = r.n(0, 1) === 1, best = [...rows].sort((a, b) => (top ? b.deg - a.deg : a.deg - b.deg))[0]!;
    if (new Set(rows.map((x) => x.deg)).size < 4) return null;
    return r.n(0, 1) ? draft(r, `${table}\n哪一天最${top ? '熱' : '冷'}？`, best.day, rows.map((x) => x.day), `比溫度：${rows.map((x) => x.deg).join('、')}，最${top ? '高' : '低'}的是 ${best.deg} 度，那一天是 ${best.day}。`)
      : draft(r, `${table}\nHow's the weather on ${it.day}?`, `It's ${it.sky}.`, SKY.map(([x]) => `It's ${x}.`), `找到 ${it.day} 那一行，寫的是 ${it.sky}（${skyZh(it.sky)}）。不要看到上下兩行去。`);
  }], [(r) => {
    const i = r.n(0, 6), [plan, z, sky, hot] = r.of(PLANS), rows = [0, 1, 2, 3].map((j) => ({ day: DAYS[(i + j) % 7]!, sky: r.of(SKY)[0], deg: r.of([14, 17, 19, 21, 23, 30, 31, 33, 34]) })), near = rows.filter((x) => x.sky === sky), ok = near.filter((x) => hot === 0 || (hot > 0 ? x.deg > 28 : x.deg < 25));
    if (ok.length !== 1 || (hot !== 0 && near.length < 2)) return null;
    return draft(r, `${rows.map((x) => `${x.day}: ${x.sky}, ${x.deg}°C`).join('\n')}\nI want to ${plan} on a ${sky} day.${hot > 0 ? ' It must be over 28°C.' : hot < 0 ? ' It must be under 25°C.' : ''}\n哪一天合適？`, ok[0]!.day, rows.map((x) => x.day), `想${z}，要 ${sky}（${skyZh(sky)}）的日子${hot > 0 ? '，而且超過（over）28 度' : hot < 0 ? '，而且低於（under）25 度' : ''}。符合的只有 ${ok[0]!.day}。`);
  }])),
  S('plan', 'dialogue', ['Ac-III-4', 'D-III-3'], '課表', G([(r) => {
    const i = r.n(1, 4), two = [r.mix(CLASSES).slice(0, 4), r.mix(CLASSES).slice(0, 4)], d = r.n(0, 1), n = r.n(0, 3), row = two[d]!, off = two[1 - d]!;
    return row[n] === off[n] ? null : draft(r, `${DAYS[i]}: ${two[0]!.join(', ')}\n${DAYS[i + 1]}: ${two[1]!.join(', ')}\nWhat is the ${nth(n + 1)} class on ${DAYS[i + d]}?`, row[n]!, [off[n]!, ...row], `先找 ${DAYS[i + d]} 那一行，再數到第 ${n + 1} 節（${nth(n + 1)}），是 ${row[n]}（${zh(row[n]!)}）。看錯行就會變成 ${off[n]}。`);
  }], [(r) => {
    const days = DAYS.slice(1, 5), rows = days.map(() => r.mix(CLASSES).slice(0, 3)), [x, y] = r.mix(CLASSES) as [string, string], ok = days.filter((_, j) => rows[j]!.includes(x) && rows[j]!.includes(y));
    if (ok.length !== 1 || rows.filter((w) => w.includes(x) || w.includes(y)).length < 3) return null;
    return draft(r, `${days.map((d, j) => `${d}: ${rows[j]!.join(', ')}`).join('\n')}\n哪一天有 ${x}，也有 ${y}？`, ok[0]!, days, `${x} 是${zh(x)}，${y} 是${zh(y)}。兩個都要在同一行，只有 ${ok[0]} 符合；只看到其中一個還不夠。`);
  }], [(r) => {
    const k = r.mix(CLASSES).slice(0, 4), start = r.of([480, 520, 530, 540]), n = r.n(0, 3), now = start + n * 50 + r.n(2, 6) * 5;
    return now % 60 === 5 ? null : draft(r, `${DAYS[r.n(1, 5)]}: ${k.join(', ')}\n第一節從 ${digits(start)} 開始，每節 40 分鐘，下課 10 分鐘。\nIt's ${oclock(now)} now. What class is it?`, k[n]!, k, `四節開始的時刻是 ${[0, 1, 2, 3].map((j) => digits(start + j * 50)).join('、')}。現在是 ${digits(now)}，在第 ${n + 1} 節，上的是 ${k[n]}（${zh(k[n]!)}）。不要忘了算下課的時間。`);
  }])),
  S('reply', 'dialogue', ['B-III-2', 'Ac-III-3'], '對話的應答', G([(r) => {
    const [x, ...w] = four(r), q = x.q(r);
    return draft(r, `A: ${q}\nB: ___`, x.a(r), w.map((y) => y.a(r)), `${q} 問的是${x.about}。其他三句回答的是${w.map((y) => y.about).join('、')}，答非所問。`);
  }], [(r) => {
    const [x, ...w] = four(r), a = x.a(r);
    return draft(r, `A: ___\nB: ${a}`, x.q(r), w.map((y) => y.q(r)), `${a} 說的是${x.about}，所以 A 問的也是${x.about}。其他三句問的是${w.map((y) => y.about).join('、')}。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => /^My/.test(p.en))), a = r.of(LIVE), k = r.n(0, 2), P = cap(s.pro), Q = other(r, ['He', 'She', 'They'], P);
    const q = [`What did ${inside(s)} do yesterday?`, `What ${does(s)} ${inside(s)} do every weekend?`, `What ${BE[s.n]} ${inside(s)} doing now?`][k]!, all = (p: string) => [`${p} ${a.past} ${a.rest}.`, `${p} ${p === 'They' ? a.v : a.s} ${a.rest}.`, `${p} ${p === 'They' ? 'are' : 'is'} ${a.ing} ${a.rest}.`];
    return draft(r, `A: ${q}\nB: ___`, all(P)[k]!, [...all(P), all(Q)[k]!], `${['yesterday 是過去，回答用過去式', 'every weekend 是習慣，回答用現在式', 'now 是正在做，回答用進行式'][k]}。${inside(s)} 要換成 ${P}，不是 ${Q}。時間和人都要對。`);
  }])),
  S('fix', 'dialogue', ['Ad-III-1'], '大小寫與標點', G([(r) => {
    const [n] = names(r.mix, 1) as [string], d = r.of(DAYS), m = r.of(MONTHS), g = r.of(GOODS).en, a = r.of(ACTS), sub = r.of(['English', 'Chinese']);
    const [good, big, small] = r.of<[string, string[], string]>([[`My birthday is in ${m}.`, [m], 'birthday'], [`${n} and I ${a.past} ${a.rest} last ${d}.`, [n, 'I', d], 'last'], [`We have ${sub} class on ${d}.`, [sub, d], 'class'], [`${n} has ${an(g)}.`, [n], g], [`Is ${n} your friend?`, [n], 'friend'], [`I speak ${sub} with ${n}.`, ['I', sub, n], 'with'], [`Today is ${m} ${th(r.n(1, 28))}.`, [m], 'is']]);
    const wrong = [...big.map((w) => good.replace(new RegExp(`\\b${w}\\b`), w.toLowerCase())), good[0]!.toLowerCase() + good.slice(1), good.replace(new RegExp(` ${small}\\b`), ` ${cap(small)}`), good.replace(/ (is|in|have|has|your|and) /, (x) => ` ${cap(x.trim())} `)];
    return draft(r, '哪一句的大小寫完全正確？', good, wrong, `句子開頭、人名、星期、月份、語言和 I 都要大寫，其他用小寫。這一句裡要大寫的是 ${[...new Set([good.split(' ')[0]!, ...big])].join('、')}。`);
  }], [(r) => {
    const g = r.of(GOODS), [n] = names(r.mix, 1) as [string], a = r.of(ACTS), pl = r.of(['carrots', 'onions', 'tomatoes', 'mangoes', 'cookies', 'snakes', 'spiders', 'dogs']), place = r.of(PLACES);
    const [good, wrong, hint] = r.of<[string, string[], string]>([
      [`Where's my ${g.en}?`, [`Wheres my ${g.en}?`, `Where's my ${g.en}.`, `Where,s my ${g.en}?`], "Where's 是 Where is 的縮寫，要有一撇；問句用問號"],
      [`I don't like ${pl}.`, [`I dont like ${pl}.`, `I dont' like ${pl}.`, `I don,t like ${pl}.`], "don't 是 do not 的縮寫，一撇代替省略的 o，放在 n 和 t 中間"],
      [`Is this ${n}'s ${g.en}?`, [`Is this ${n}s ${g.en}?`, `Is this ${n}'s ${g.en}.`, `Is this ${n},s ${g.en}?`], '「誰的」要用一撇加 s；問句用問號'],
      [`Let's go to the ${place}.`, [`Lets go to the ${place}.`, `Let's go to the ${place},`, `Lets' go to the ${place}.`], "Let's 是 Let us 的縮寫，要有一撇；句子最後用句點"],
      [`Does ${n} ${a.v} ${a.rest}?`, [`Does ${n} ${a.v} ${a.rest}.`, `Does ${n} ${a.v} ${a.rest},`, `Does ${n}, ${a.v} ${a.rest}.`], '用 Does 開頭的是問句，最後用問號，中間不用逗號'],
      [`${n} isn't at the ${place}.`, [`${n} isnt at the ${place}.`, `${n} is'nt at the ${place}.`, `${n} isn't at the ${place},`], "isn't 是 is not 的縮寫，一撇放在 n 和 t 中間"],
    ]);
    return draft(r, '哪一句的標點符號完全正確？', good, wrong, `${hint}。`);
  }], [(r) => {
    const [n] = names(r.mix, 1) as [string], d = r.of(DAYS), m = r.of(MONTHS), [x, y, z] = r.mix(['apples', 'bananas', 'lemons', 'pears', 'peaches', 'grapes', 'carrots', 'onions', 'potatoes']) as [string, string, string], a = r.of(LIVE), low = n.toLowerCase();
    const [good, wrong, hint] = r.of<[string, string[], string]>([
      [`${n} likes ${x}, ${y}, and ${z}.`, [`${n} likes, ${x} ${y} and ${z}.`, `${n} likes ${x} ${y}, and, ${z}.`, `${low} likes ${x}, ${y}, and ${z}.`], '三樣東西並列，用逗號隔開，逗號不放在動詞後面；人名要大寫'],
      [`Is ${n} ${a.ing} ${a.rest} now?`, [`Is ${n} ${a.ing} ${a.rest} now.`, `is ${n} ${a.ing} ${a.rest} now?`, `Is ${low} ${a.ing} ${a.rest} now?`], '句子開頭和人名要大寫，問句用問號'],
      [`No, it isn't ${n}'s birthday.`, [`No it, isn't ${n}'s birthday.`, `No, it isnt ${n}'s birthday.`, `No, it isn't ${low}'s birthday.`], 'No 後面要用逗號隔開，縮寫要有一撇，人名要大寫'],
      [`When's ${n}'s birthday?`, [`Whens ${n}'s birthday?`, `When's ${n}s birthday?`, `When's ${n}'s birthday.`], "When's 和「誰的」都要有一撇，問句用問號"],
      [`We went to the zoo on ${d}.`, [`We went to the zoo on ${d.toLowerCase()}.`, `We went to the zoo on ${d},`, `we went to the zoo on ${d}.`], '星期和句子開頭要大寫，句子最後用句點'],
      [`Yes, my birthday is in ${m}.`, [`Yes, my birthday is in ${m.toLowerCase()}.`, `Yes my, birthday is in ${m}.`, `yes, my birthday is in ${m}.`], 'Yes 後面用逗號，月份和句子開頭要大寫'],
    ]);
    return draft(r, '哪一句的大小寫和標點都正確？', good, wrong, `${hint}。`);
  }])),
  S('build', 'dialogue', ['Ad-III-2', 'B-III-1'], '排出正確的句子', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(OBJECT), [t, z] = r.of(HABIT), v = form(s, a), low = s.en === 'I' ? 'I' : s.en[0]!.toLowerCase() + s.en.slice(1);
    return draft(r, `把 ${r.mix([low, v, a.rest, t]).join(' / ')} 排成句子（${s.zh}${z}${a.zh}），哪一個正確？`, line(s.en, v, a.rest, t), [line(s.en, a.rest, v, t), line(cap(v), low, a.rest, t), line(s.en, v, t, a.rest), line(cap(v), a.rest, low, t)], `英文的順序是「誰＋做＋什麼＋什麼時候」：${s.en}＋${v}＋${a.rest}＋${t}。時間放在最後，不能插在 ${v} 和 ${a.rest} 中間。`);
  }], [(r) => {
    const s = r.of(LED), a = r.of(OBJECT), k = r.n(0, 1), h = ['Did', cap(does(s))][k]!, [t, tz] = k ? r.of(HABIT) : r.of(PAST.slice(0, 4)), i = inside(s);
    return draft(r, `「${zhYou(s)}${tz}${k ? '' : '有'}${a.zh}嗎？」哪一句的順序正確？`, `${h} ${i} ${a.v} ${a.rest} ${t}?`, [`${h} ${a.v} ${i} ${a.rest} ${t}?`, `${h} ${i} ${a.rest} ${a.v} ${t}?`, `${cap(i)} ${a.v} ${h.toLowerCase()} ${a.rest} ${t}?`, `${cap(a.v)} ${h.toLowerCase()} ${i} ${a.rest} ${t}?`], `問句的順序是「${h}＋誰＋做＋什麼＋什麼時候」。${h} 後面先說人，再說動詞 ${a.v}。`);
  }, (r) => {
    const s = r.of(LED), a = r.of(OBJECT), k = r.n(0, 1), i = inside(s), h = ['did', does(s)][k]!, [w, wz] = r.of([['Where', '在哪裡'], ['When', '什麼時候'], ['Why', '為什麼']] as const), end = k ? '' : ' yesterday';
    return w === 'When' && !k ? null : draft(r, `「${zhYou(s)}${k ? '平常' : '昨天'}${wz}${a.zh}？」哪一句的順序正確？`, `${w} ${h} ${i} ${a.v} ${a.rest}${end}?`, [`${w} ${i} ${h} ${a.v} ${a.rest}${end}?`, `${cap(h)} ${w.toLowerCase()} ${i} ${a.v} ${a.rest}${end}?`, `${w} ${h} ${a.v} ${i} ${a.rest}${end}?`, `${w} ${i} ${a.v} ${h} ${a.rest}${end}?`], `疑問詞 ${w} 放最前面，接著是 ${h}，再來才是人和動詞。中文把「${wz}」放在中間，英文不行。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(ACTS.filter((x) => ['play', 'draw', 'eat', 'drink', 'sing', 'tell', 'take', 'study'].includes(x.v) && !/bus|breakfast|piano/.test(x.rest))), i = r.n(0, 6), [p, pz] = r.of([['in the park', '在公園'], ['at school', '在學校'], ['at home', '在家'], ['in the garden', '在花園']] as const), past = r.n(0, 1) === 1, t = past ? `last ${DAYS[i]}` : `on ${DAYS[i]}s`, v = past ? a.past : form(s, a);
    if (/ball|soccer/.test(a.rest) && /home|garden/.test(p)) return null;
    return draft(r, `「${s.zh}${past ? '上個' : ''}星期${WEEK[i]}${pz}${a.zh}。」${past ? '' : '（平常的習慣）'}英文怎麼說？`, line(s.en, v, a.rest, p, t), [line(s.en, past ? form(s, a) : s.n === 's' ? a.v : a.s, a.rest, p, t), line(s.en, v, p, a.rest, t), line(s.en, BE[s.n], a.v, a.rest, p, t), line(s.en, a.rest, v, p, t)], `順序是「誰＋做＋什麼＋在哪裡＋什麼時候」。${past ? `${t} 是過去` : why3(s)}，動詞用 ${v}。地點要放在 ${a.rest} 的後面。`);
  }])),
  S('there', 'words', ['Ad-III-2'], '哪裡有什麼：There is、There are', G([(r) => {
    const n = r.of(ROOM), k = r.n(0, 2) ? r.n(2, 9) : 1, [w, z] = r.of(INSIDE), be = k === 1 ? 'is' : 'are';
    return draft(r, `There ___ ${k === 1 ? an(n.en) : `${say(k)} ${plural(n.en)}`} ${w}.（${z}有${count(n, k)}${n.zh}。）`, be, ['is', 'are', 'has', 'have'], `「哪裡有什麼」用 There ${be}，因為後面是${count(n, k)}。has 和 have 是「某個人擁有」，不能放在 There 後面。`);
  }], [(r) => {
    const n = r.of(ROOM), k = r.n(0, 2) ? r.n(2, 9) : 1, [w, z] = r.of(INSIDE), one = k === 1, what = one ? an(n.en) : `${say(k)} ${plural(n.en)}`, be = one ? 'is' : 'are', p = plural(n.en);
    return r.n(0, 2) === 0 ? draft(r, `「${z}有${n.zh}嗎？」（可能不只一${n.m}）英文怎麼問？`, `Are there any ${p} ${w}?`, [`Is there any ${p} ${w}?`, `Do there any ${p} ${w}?`, `Have there any ${p} ${w}?`, `Are there any ${n.en} ${w}?`], `問「有沒有」時，把 are 放到 there 前面，${p} 用複數。中文的「有」在這裡不是 have。`)
      : draft(r, `「${z}有${count(n, k)}${n.zh}。」英文怎麼說？`, `There ${be} ${what} ${w}.`, [`There ${one ? 'are' : 'is'} ${what} ${w}.`, `There ${one ? 'has' : 'have'} ${what} ${w}.`, `There ${be} ${one ? `a ${p}` : `${say(k)} ${n.en}`} ${w}.`, `There ${what} ${w}.`], `「哪裡有什麼」用 There ${be} 開頭，${one ? `一${n.m}用單數 ${n.en}` : `超過一${n.m}要用複數 ${p}`}。中文的「有」在這裡不是 have。`);
  }], [(r) => {
    const [a, b, c, d] = r.mix(ROOM) as [Noun, Noun, Noun, Noun], [w, z] = r.of(INSIDE), has = [`${say(r.n(2, 6))} ${plural(a.en)}`, an(b.en), `${say(r.n(2, 6))} ${plural(c.en)}`], many = r.n(0, 1) === 1, x = r.n(0, 1) ? d : many ? r.of([a, c]) : b, yes = x !== d, be = many ? 'are' : 'is';
    return draft(r, `${z}有：${has.join(', ')}\nA: ${many ? `Are there any ${plural(x.en)}` : `Is there ${an(x.en)}`} ${w}?\nB: ___`, yes ? `Yes, there ${be}.` : `No, there ${be}n't.`, ['Yes, there is.', 'Yes, there are.', "No, there isn't.", "No, there aren't."], `先看有沒有 ${x.en}（${x.zh}）：${yes ? '有' : '沒有'}。問句用 ${cap(be)} there，回答也用 ${yes ? be : `${be}n't`}。`);
  }])),
  S('passage', 'dialogue', ['Ac-III-4', 'D-III-3'], '讀一段短文', PASSAGE5),
  S('notice', 'dialogue', ['Ac-III-1', 'D-III-3'], '告示與時刻表', NOTICE5),
  S('next', 'dialogue', ['B-III-2', 'Ac-III-3'], '接下一句話', NEXT5),
  S('lost', 'tense', ['Ad-III-1', 'Ad-III-2'], '少了什麼', LOST5),
];
