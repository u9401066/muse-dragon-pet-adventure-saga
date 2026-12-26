/** 六年級英語的出題句型：A2。過去式、未來式、比較級與最高級、建議、因果、問路與時刻。不出完成式和被動 */
import { draft, G, grouping, other, rightSpelling, toChinese, toEnglish, unscramble, vowelGap } from './englishgen-core.ts';
import { LOST6 } from './englishgen-lost.ts';
import { act, ASKABLE, BE, chatting, DEEDS, folk, inside, IRREGULAR, low, some, WAS, yours, type Talk } from './englishgen-mid.ts';
import { READ6 } from './englishgen-read467.ts';
import { BIG_WORDS, REAL, WORDS6 } from './englishgen-words467.ts';
import { cap, digits, oclock, PEOPLE, say, type Act } from './englishgen-words.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const S = (id: string, unit: 'dialogue' | 'tense' | 'reading', codes: string[], name: string, make: Skill['make']): Skill => ({ id, unitId: `english-III-${unit}`, codes, name, make });

// ── 反義字 ───────────────────────────

const OPPOSITE: readonly (readonly [string, string, string, string])[] = [
  ['dangerous', '危險的', 'safe', '安全的'], ['wide', '寬的', 'narrow', '窄的'], ['bright', '明亮的', 'dark', '黑暗的'], ['modern', '現代的', 'ancient', '古老的'], ['rich', '有錢的', 'poor', '貧窮的'], ['soft', '柔軟的', 'hard', '堅硬的'], ['same', '相同的', 'different', '不同的'], ['loud', '大聲的', 'quiet', '安靜的'], ['arrive', '到達', 'leave', '離開'], ['begin', '開始', 'finish', '完成'],
  ['borrow', '向人借', 'lend', '借給人'], ['wonderful', '美好的', 'terrible', '糟糕的'], ['heavy', '重的', 'light', '輕的'], ['cheap', '便宜的', 'expensive', '昂貴的'], ['empty', '空的', 'full', '滿的'], ['strong', '強壯的', 'weak', '虛弱的'], ['remember', '記得', 'forget', '忘記'], ['buy', '買', 'sell', '賣'], ['push', '推', 'pull', '拉'], ['find', '找到', 'lose', '弄丟'], ['ask', '發問', 'answer', '回答'],
  ['easy', '簡單的', 'difficult', '困難的'], ['wet', '溼的', 'dry', '乾燥的'],
];
const opposite: Make = (r) => {
  const all = OPPOSITE.flatMap(([a, x, b, y]) => [[a, x, b, y], [b, y, a, x]] as const), [en, zh, a, z] = r.of(all), rest = r.mix(all.filter((x) => x[0] !== en && x[0] !== a)).filter((x, i, l) => l.findIndex((y) => y[0] === x[2]) < 0 || l.findIndex((y) => y[0] === x[2]) > i).slice(0, 3);
  return draft(r, `哪一個字和 ${en} 的意思相反？`, a, rest.map((x) => x[0]), `${en} 是「${zh}」，相反的是 ${a}（${z}）。${rest.map((x) => `${x[0]} 是「${x[1]}」`).join('，')}。`);
};

// ── 時間 ─────────────────────────────

const AGO = [['yesterday', '昨天'], ['last night', '昨天晚上'], ['last week', '上個星期'], ['last Sunday', '上個星期日'], ['two days ago', '兩天前']] as const, SOON = [['tomorrow', '明天'], ['next week', '下個星期'], ['next Sunday', '下個星期日']] as const;
const FEEL = [['happy', '開心'], ['sad', '難過'], ['tired', '累'], ['hungry', '餓'], ['busy', '忙'], ['excited', '興奮'], ['worried', '擔心'], ['bored', '無聊']] as const;

// ── 比較 ─────────────────────────────

/** 原級、比較級、最高級、中文、孩子常寫錯的比較級 */
const DEGREE: readonly (readonly [string, string, string, string, string])[] = [
  ['tall', 'taller', 'tallest', '高', 'more tall'], ['fast', 'faster', 'fastest', '快', 'more fast'], ['strong', 'stronger', 'strongest', '強壯', 'more strong'], ['young', 'younger', 'youngest', '年輕', 'more young'], ['big', 'bigger', 'biggest', '大', 'biger'], ['thin', 'thinner', 'thinnest', '瘦', 'thiner'], ['heavy', 'heavier', 'heaviest', '重', 'heavyer'], ['happy', 'happier', 'happiest', '開心', 'happyer'], ['busy', 'busier', 'busiest', '忙', 'busyer'],
  ['good', 'better', 'best', '好', 'gooder'], ['bad', 'worse', 'worst', '糟', 'badder'], ['beautiful', 'more beautiful', 'most beautiful', '漂亮', 'beautifuler'], ['expensive', 'more expensive', 'most expensive', '貴', 'expensiver'], ['popular', 'more popular', 'most popular', '受歡迎', 'popularer'], ['famous', 'more famous', 'most famous', '有名', 'famouser'], ['careful', 'more careful', 'most careful', '小心', 'carefuler'],
];
const kind = ([w, er]: readonly [string, string, ...unknown[]] | (typeof DEGREE)[number]): string => (er.startsWith('more') ? `${w} 比較長，前面加 more，不加 er` : /^(good|bad)$/.test(w) ? `${w} 的變化很特別，要單獨記` : /y$/.test(w) ? `${w} 是子音加 y 結尾，去 y 改成 ier` : /gg|nn/.test(er) ? `${w} 要重複最後一個字母再加 er` : `${w} 直接加 er，不必再加 more`);
const OF_FOLK = DEGREE.filter((d) => !/^(big|good|bad|beautiful|expensive)$/.test(d[0])), OF_THING = DEGREE.filter((d) => /^(big|good|bad|beautiful|expensive|heavy|popular|famous)$/.test(d[0]));
const GOODS = [['bag', '袋子', '個'], ['castle', '城堡', '座'], ['picture', '畫', '幅'], ['bike', '腳踏車', '輛'], ['book', '書', '本']] as const;
/** 比較誰高、誰重、誰大的資料 */
const SCALE = [['taller', 'shorter', 'tallest', 'shortest', 'centimeters', 130, 175, '高', '矮'], ['heavier', 'lighter', 'heaviest', 'lightest', 'kilograms', 28, 70, '重', '輕'], ['older', 'younger', 'oldest', 'youngest', 'years old', 9, 60, '老（年紀大）', '年輕（年紀小）']] as const;
const people = (r: Rng, n: number, lo: number, hi: number): { w: string; v: number }[] => { const vs = new Set<number>(); while (vs.size < n) vs.add(r.n(lo, hi)); return folk(r, n).map((w, i) => ({ w, v: [...vs][i]! })); };

// ── 建議 ─────────────────────────────

/** 煩惱、中文、建議、中文、意思太近不放在同一題的代號 */
export const ADVICE: readonly (readonly [string, string, string, string, string])[] = [
  ['I have a bad toothache.', '牙齒很痛', 'see a dentist', '去看牙醫', 'a'], ['I am always sleepy in the morning.', '早上總是想睡', 'go to bed earlier', '早一點睡', 'b'], ['I forgot my umbrella, and it is raining hard.', '沒帶傘，雨又很大', 'wait until the rain stops', '等雨停', 'c'], ['My room is a mess.', '房間很亂', 'clean it today', '今天打掃', 'd'],
  ["I lost the book from the library.", '弄丟圖書館的書', 'tell the library about it', '告訴圖書館', 'e'], ['I want to speak better English.', '想把英語說得更好', 'practice it every day', '每天練習', 'f'], ['My hands are dirty, and dinner is ready.', '手很髒，要吃晚餐了', 'wash them first', '先洗手', 'g'], ['This soup is too hot.', '湯太燙', 'wait for a few minutes', '等幾分鐘', 'c'],
  ["I broke my sister's favorite cup.", '打破妹妹最喜歡的杯子', 'say sorry to her', '跟她道歉', 'h'], ["I can't see the words on the board.", '看不清楚黑板上的字', 'sit closer to it', '坐近一點', 'i'], ["I don't know the way to the castle.", '不知道去城堡的路', 'look at a map', '看地圖', 'j'], ["It's very cold outside.", '外面很冷', 'put on a coat', '穿大衣', 'k'],
  ['I spend all my money every week.', '每個星期都把錢花光', 'save some of it', '存一點', 'l'], ['The dog looks very thirsty.', '狗看起來很渴', 'give it some water', '給牠喝水', 'm'], ['I have a big test tomorrow.', '明天有重要的考試', 'study tonight', '今晚讀書', 'b f'], ['My bag is too heavy.', '袋子太重', 'take some books out', '拿一些書出來', 'n'],
];
const adviceFor = (r: Rng, pool: readonly (typeof ADVICE)[number][]) => { const out: (typeof ADVICE)[number][] = []; for (const x of r.mix(pool)) if (out.length < 4 && out.every((y) => !y[4].split(' ').some((k) => x[4].split(' ').includes(k)))) out.push(x); return out; };
/** 情況、動作原形、-ing、後面的話、該不該 */
const RULE: readonly (readonly [string, string, string, string, string, boolean, string])[] = [
  ['You have a fever.', 'stay', 'staying', 'stayed', 'at home', true, '你發燒了，應該待在家裡'], ['You have a fever.', 'swim', 'swimming', 'swam', 'today', false, '你發燒了，今天不應該游泳'], ['The road is icy.', 'walk', 'walking', 'walked', 'slowly', true, '路面結冰，應該慢慢走'], ['The road is icy.', 'run', 'running', 'ran', 'here', false, '路面結冰，不應該在這裡跑'],
  ['The baby is sleeping.', 'shout', 'shouting', 'shouted', 'in the room', false, '寶寶在睡覺，不應該在房間裡大叫'], ['The baby is sleeping.', 'close', 'closing', 'closed', 'the door quietly', true, '寶寶在睡覺，應該輕輕關門'], ["It's going to rain.", 'take', 'taking', 'took', 'an umbrella', true, '快下雨了，應該帶傘'], ["It's going to rain.", 'leave', 'leaving', 'left', 'the windows open', false, '快下雨了，不應該讓窗戶開著'],
  ['This water is dirty.', 'drink', 'drinking', 'drank', 'it', false, '這水很髒，不應該喝'], ['This water is dirty.', 'find', 'finding', 'found', 'clean water', true, '這水很髒，應該找乾淨的水'], ['The bridge is broken.', 'use', 'using', 'used', 'it now', false, '橋壞了，現在不應該走'], ['The bridge is broken.', 'take', 'taking', 'took', 'another road', true, '橋壞了，應該走別的路'],
  ['The horse is tired.', 'let', 'letting', 'lets', 'it rest', true, '馬累了，應該讓牠休息'], ['The horse is tired.', 'ride', 'riding', 'rode', 'it now', false, '馬累了，現在不應該騎'],
];

// ── 因為、所以、可是 ────────────────────────

/** 原因、結果、意外的發展：英文與中文 */
export const CAUSE: readonly (readonly [string, string, string, string, string, string, string])[] = [
  ['I was very tired', '我很累', 'I went to bed early', '我很早就睡了', 'I finished all my homework', '我還是把功課寫完', 'home'], ['it was raining hard', '雨下得很大', 'we stayed at home', '我們待在家裡', 'we went out to play', '我們還是出去玩', 'home coat'], ['the bus was late', '公車晚到', 'I walked to school', '我走路去上學', 'I got to school on time', '我還是準時到學校', 'home'], ['the soup was too salty', '湯太鹹', 'I drank a lot of water', '我喝了很多水', 'my father ate it all', '爸爸還是全部喝完', 'drink'],
  ['my shoes were too small', '我的鞋子太小', 'I bought new ones', '我買了新的', 'I wore them all day', '我還是穿了一整天', 'buy'], ['the door was open', '門開著', 'the cat ran out', '貓跑出去了', 'the cat stayed inside', '貓還是待在裡面', 'door'], ['it was very cold', '天氣很冷', 'I put on a coat', '我穿上大衣', 'he was wearing shorts', '他卻穿著短褲', 'home coat'], ['the box was very heavy', '箱子很重', 'I asked my brother to carry it', '我請哥哥搬', 'she carried it alone', '她還是自己搬', 'box'],
  ['the story was funny', '故事很好笑', 'everyone laughed', '大家都笑了', 'nobody laughed', '卻沒有人笑', 'laugh'], ['I lost my key', '我弄丟鑰匙', 'I could not open the door', '我打不開門', 'I got into the house', '我還是進了屋子', 'door'], ['the room was dark', '房間很暗', 'I turned on the light', '我打開燈', 'I was not afraid', '我不害怕', 'light home'], ['she practiced every day', '她每天練習', 'she won the race', '她贏了賽跑', 'she lost the race', '她還是輸了賽跑', 'race'],
  ['the apples were cheap', '蘋果很便宜', 'we bought a big bag of them', '我們買了一大袋', 'they did not taste good', '蘋果不好吃', 'apple'], ['his watch was broken', '他的手錶壞了', 'he did not know the time', '他不知道時間', 'he came on time', '他還是準時到', 'time'], ['the road was closed', '路封起來了', 'we took another way', '我們走別條路', 'some people still used it', '還是有人走', 'road'], ['the horse was hungry', '馬餓了', 'I gave it some grass', '我給牠一些草', 'it did not eat anything', '牠什麼都不吃', 'horse'],
  ['the cake looked delicious', '蛋糕看起來很好吃', 'everyone wanted a piece', '大家都想要一塊', 'it tasted terrible', '吃起來很糟糕', 'cake'], ['my sister had a fever', '我妹妹發燒', 'she did not go to school', '她沒有去上學', 'she still did her homework', '她還是寫了功課', 'ill'], ['the baby was sleeping', '寶寶在睡覺', 'we talked quietly', '我們小聲說話', 'my uncle sang loudly', '叔叔卻大聲唱歌', 'baby'], ['I forgot my lunch', '我忘記帶午餐', 'my friend shared his with me', '朋友分我一起吃', 'I was not hungry', '我不覺得餓', 'lunch'],
  ['the window was broken', '窗戶破了', 'the rain came in', '雨打進來了', 'nobody fixed it', '卻沒有人修', 'window'], ['the test was easy', '考試很簡單', 'everyone finished early', '大家很早就寫完', 'I made three mistakes', '我還是錯了三題', 'test'],
];
/** 原因或結果換過來也說得通的，不放在同一題 */
const unlike = (r: Rng, t: (typeof CAUSE)[number], n: number) => r.mix(CAUSE.filter((x) => !x[6].split(' ').some((k) => t[6].split(' ').includes(k)))).slice(0, n);

// ── 問路與方向 ─────────────────────────

const WAY: readonly (readonly [string, string])[] = [['go straight', '直走'], ['go straight for one block', '直走一個街區'], ['go straight for two blocks', '直走兩個街區'], ['cross the street', '過馬路'], ['go over the bridge', '走過橋'], ['go past the bakery', '走過麵包店'], ['walk along the river', '沿著河走'], ['walk up the hill', '走上山坡']];
const TURN: readonly (readonly [string, string])[] = [['turn left', '左轉'], ['turn right', '右轉'], ['turn left at the corner', '在轉角左轉'], ['turn right at the corner', '在轉角右轉'], ['turn left at the temple', '在寺廟那裡左轉'], ['turn right at the temple', '在寺廟那裡右轉']];
const swapSide = (t: string): string => t.replace(/左|右/, (x) => (x === '左' ? '右' : '左'));
const WIND = ['north', 'east', 'south', 'west'], WIND_ZH = ['北', '東', '南', '西'];
const SITES = ['bank', 'school', 'castle', 'library', 'bakery', 'temple', 'market', 'hospital'];

// ── 一問一答 ─────────────────────────

const TALKS: readonly Talk[] = [
  ['昨天做了什麼', () => 'What did you do yesterday?', (r) => `I ${act(r.of(DEEDS), 'past')}.`], ['明天要做什麼', () => 'What are you going to do tomorrow?', (r) => `I'm going to ${act(r.of(DEEDS), 'v')}.`], ['上個星期日去了哪裡', () => 'Where did you go last Sunday?', (r) => `I went to the ${r.of(['museum', 'zoo', 'beach', 'market', 'castle'])}.`], ['什麼時候回來', () => 'When will you come back?', (r) => `I'll be back at ${oclock(r.n(6, 47) * 10 + 720)}.`],
  ['誰比較高', (r) => `Who is taller, you or your ${r.of(['brother', 'sister'])}?`, () => 'I am. But not by much.'], ['為什麼遲到', () => 'Why were you late today?', (r) => `Because I ${r.of(['missed the bus', 'got up late', 'lost my way', 'forgot the time'])}.`], ['想借東西', (r) => `Can I borrow your ${r.of(['ruler', 'pen', 'umbrella', 'eraser'])}?`, () => 'Sure. Here you are.'],
  ['在餐廳點餐', () => 'Are you ready to order?', (r) => `Yes. I'd like ${r.of(['some noodles', 'a sandwich', 'some soup', 'a salad'])}, please.`], ['打電話找人', (r) => `Hello. May I speak to ${folk(r, 1)[0]}, please?`, (r) => `Sorry, ${r.of(['he', 'she'])} is not at home now.`], ['邀請朋友', (r) => `Would you like to come to my ${r.of(['party', 'birthday party'])}?`, () => "I'd love to. What time does it start?"], ['弄壞東西道歉', (r) => `I'm sorry I broke your ${r.of(['cup', 'ruler', 'kite'])}.`, () => "That's OK. It was an old one."],
  ['昨天的天氣', () => 'What was the weather like yesterday?', (r) => `It was ${r.of(['sunny', 'windy', 'cloudy', 'rainy'])} and ${r.of(['warm', 'cold', 'hot', 'cool'])}.`], ['要花多少時間', (r) => `How long does it take to walk to the ${r.of(SITES)}?`, (r) => `About ${say(r.n(2, 9) * 5)} minutes.`], ['比賽贏了', (r) => `I won the ${r.of(['race', 'game', 'contest'])}!`, () => "Congratulations! I'm happy for you."],
  ['兩樣選一樣', () => 'Which do you like better, tea or milk?', (r) => `I like ${r.of(['tea', 'milk'])} better.`], ['多久做一次', (r) => `How often do you ${act(r.of(DEEDS), 'v')}?`, (r) => r.of(['Twice a week.', 'Once a month.', 'Three times a week.'])], ['哪裡不舒服', () => "What's the matter?", (r) => `I have a ${r.of(['fever', 'headache', 'stomachache', 'bad cough'])}.`],
];

export const GRADE6: readonly Skill[] = [
  S('word', 'reading', ['Ac-III-2', 'Ab-III-2'], '主題單字', G([toEnglish(WORDS6)], [toChinese(WORDS6, BIG_WORDS)], [opposite])),
  S('group', 'reading', ['Ab-III-2'], '單字分類', grouping([...BIG_WORDS.filter((w) => !['idea', 'how', 'people'].includes(w.theme))])),
  S('spell', 'reading', ['Ab-III-2'], '拼字', G([vowelGap(WORDS6)], [rightSpelling(WORDS6, REAL, 5)], [unscramble([...WORDS6.filter((w) => ['act'].includes(w.theme)), ...BIG_WORDS.filter((w) => ['job', 'sport', 'animal', 'wear'].includes(w.theme))], 5, 8)])),
  S('past', 'tense', ['Ae-III-1'], '過去式', G([(r) => {
    const s = r.of(PEOPLE), a = r.of([...IRREGULAR, ...DEEDS]), [t, z] = r.of(AGO);
    return draft(r, `${s.en} ___ ${a.rest} ${t}.（${s.zh}${z}${a.zh}。）`, a.past, [a.v, a.s, a.ing], `${t} 是過去的時間，要用過去式。${a.v} 的過去式是 ${a.past}${a.past.endsWith('ed') ? '' : '，不是加 ed，要單獨記'}。`);
  }], [(r) => {
    const s = r.of(ASKABLE), a = r.of([...IRREGULAR, ...DEEDS]), [t, z] = r.of(AGO), ask = r.n(0, 1) === 1;
    return ask ? draft(r, `Did ${inside(s)} ___ ${a.rest} ${t}?（${yours(s)}${z}有${a.zh}嗎？）`, a.v, [a.past, a.s, a.ing], `前面已經有 Did，過去的意思由 Did 表示，後面的動詞要用原形 ${a.v}，不能再用 ${a.past}。`)
      : draft(r, `「${s.zh}${z}沒有${a.zh}。」英文怎麼說？`, `${s.en} didn't ${a.v} ${a.rest} ${t}.`, [`${s.en} didn't ${a.past} ${a.rest} ${t}.`, `${s.en} doesn't ${a.v} ${a.rest} ${t}.`, `${s.en} not ${a.past} ${a.rest} ${t}.`], `過去沒有做，用 didn't 加動詞原形 ${a.v}。didn't 已經是過去的意思，後面不能再用 ${a.past}。`);
  }], [(r) => {
    const [p, q] = r.mix(PEOPLE) as [(typeof PEOPLE)[number], (typeof PEOPLE)[number]], [a, b, c, d] = some(r, [...IRREGULAR, ...DEEDS], 4) as [Act, Act, Act, Act], t = () => r.of(AGO)[0];
    return draft(r, '四句都在說過去的事，哪一句完全正確？', `${p.en} ${act(a, 'past')} ${t()}.`, [`${q.en} didn't ${act(b, 'past')} ${t()}.`, `${p.en} ${p.n === 's' ? act(c, 's') : act(c, 'v')} ${t()}.`, `${q.en} ${WAS[q.n]} ${act(d, 'v')} ${t()}.`], `說過去的事，動詞用過去式：${a.v} 變成 ${a.past}。didn't 後面要用原形 ${b.v}；${c.v} 沒有變成過去式；was、were 後面不能直接接原形 ${d.v}。`);
  }])),
  S('was', 'tense', ['Ae-III-1'], 'was 和 were', G([(r) => {
    const s = r.of(PEOPLE), [en, zh] = r.of(FEEL), [t, z] = r.of(AGO.slice(0, 2));
    return draft(r, `${s.en} ___ ${en} ${t}.（${s.zh}${z}很${zh}。）`, WAS[s.n], ['was', 'were', BE[s.n], 'did'], `${t} 是過去的時間，be 動詞也要換成過去的樣子：am、is 變成 was，are 變成 were。主詞 ${s.en} 用 ${WAS[s.n]}。`);
  }], [(r) => {
    const n = r.n(0, 2) ? r.n(2, 12) : 1, [one, many, zh, m] = r.of([['tree', 'trees', '樹', '棵'], ['horse', 'horses', '馬', '匹'], ['shop', 'shops', '商店', '家'], ['boat', 'boats', '船', '艘'], ['knight', 'knights', '騎士', '個']] as const), [at, az] = r.of([['by the lake', '湖邊'], ['in the village', '村子裡'], ['near the castle', '城堡附近']] as const), v = n === 1 ? 'was' : 'were';
    return draft(r, `There ___ ${n === 1 ? `a ${one}` : `${say(n)} ${many}`} ${at} last year, but now there are none.（去年${az}有 ${n} ${m}${zh}，現在都沒有了。）`, v, ['was', 'were', 'is', 'are'], `last year 是去年，「有」要用 There was 或 There were。這裡說的是 ${n} ${m}，用 ${v}。後半句 now 才是現在。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [[a, x], [b, y]] = r.mix(FEEL) as unknown as [readonly [string, string], readonly [string, string]], back = r.n(0, 1) === 1, w = WAS[s.n], be = BE[s.n];
    return draft(r, back ? `${s.en} ___ ${a} now, but ${s.n === 'I' ? 'I' : s.pro} ___ ${b} yesterday.（${s.zh}現在很${x}，可是昨天很${y}。）` : `${s.en} ___ ${a} yesterday, but ${s.n === 'I' ? 'I' : s.pro} ___ ${b} now.（${s.zh}昨天很${x}，可是現在很${y}。）`, back ? `${be} / ${w}` : `${w} / ${be}`, [`${be} / ${w}`, `${w} / ${be}`, `${w} / ${w}`, `${be} / ${be}`], `yesterday 是過去，用 ${w}；now 是現在，用 ${be}。兩個空格的時間不同，要分開看。`);
  }])),
  S('will', 'tense', ['Ae-III-1'], '未來的事：will 和 be going to', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), [t, z] = r.of(SOON), k = r.n(0, 1) === 1;
    return k ? draft(r, `${s.en} will ___ ${a.rest} ${t}.（${s.zh}${z}會${a.zh}。）`, a.v, [a.s, a.past, a.ing], `will 後面的動詞永遠用原形 ${a.v}，主詞是誰都一樣。`) : draft(r, `${s.en} ${BE[s.n]} going to ___ ${a.rest} ${t}.（${s.zh}${z}要${a.zh}。）`, a.v, [a.s, a.past, a.ing], `be going to 後面的動詞用原形 ${a.v}，主詞是誰都一樣。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), [t, z] = r.of(SOON), be = BE[s.n], bad = other(r, ['am', 'is', 'are'], be), will = r.n(0, 1) === 1;
    return will ? draft(r, `「${s.zh}${z}會${a.zh}。」英文怎麼說？`, `${s.en} will ${act(a, 'v')} ${t}.`, [`${s.en} will ${act(a, 's')} ${t}.`, `${s.en} will to ${act(a, 'v')} ${t}.`, `${s.en} ${act(a, 'past')} ${t}.`, `${s.en} ${be} will ${act(a, 'v')} ${t}.`], `還沒發生的事用 will 加動詞原形 ${a.v}。will 後面不加 to，也不和 be 動詞一起用。`)
      : draft(r, `「${s.zh}${z}要${a.zh}。」英文怎麼說？`, `${s.en} ${be} going to ${act(a, 'v')} ${t}.`, [`${s.en} ${bad} going to ${act(a, 'v')} ${t}.`, `${s.en} going to ${act(a, 'v')} ${t}.`, `${s.en} ${be} going to ${act(a, 'ing')} ${t}.`], `打算要做的事用 be going to 加動詞原形。主詞 ${s.en} 用 ${be}，不能漏掉。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), k = r.n(0, 2), now = `${BE[s.n]} ${a.ing}`, forms = [a.past, `will ${a.v}`, now], [t] = r.of([AGO.map((x) => x[0]), SOON.map((x) => x[0]), ['now', 'right now']][k]!.map((x) => [x] as const));
    return draft(r, `${s.en} ___ ${a.rest} ${t}.`, forms[k]!, [...forms, a.ing], `先找時間：${t} 說的是${['過去', '還沒到的時間', '現在'][k]}，所以用 ${forms[k]}。${a.ing} 前面沒有 be 動詞，不能單獨用。`);
  }])),
  S('more', 'reading', ['Ab-III-2'], '兩個相比：比較級', G([(r) => {
    const thing = r.n(0, 1) === 1, d = r.of(thing ? OF_THING : OF_FOLK), [x, y] = folk(r, 2), [g, gz, m] = r.of(GOODS);
    return draft(r, thing ? `This ${g} is ___ than that one.（這${m}${gz}比那${m}更${d[3]}。）` : `${x} is ___ than ${y}.（${x} 比 ${y} 更${d[3]}。）`, d[1], [d[0], d[2], d[4]], `有 than 就是兩個相比，要用比較級 ${d[1]}。${kind(d)}。${d[2]} 是「最${d[3]}」，三個以上才用。`);
  }], [(r) => {
    const [up, down, , , unit, lo, hi] = r.of(SCALE), [a, b] = people(r, 2, lo, hi), [x, y] = a!.v > b!.v ? [a!, b!] : [b!, a!], k = r.n(0, 1) === 1;
    return draft(r, `${a!.w} is ${a!.v} ${unit === 'centimeters' ? 'centimeters tall' : unit}. ${b!.w} is ${b!.v} ${unit === 'centimeters' ? 'centimeters tall' : unit}.\n哪一句說對了？`, k ? `${x.w} is ${up} than ${y.w}.` : `${y.w} is ${down} than ${x.w}.`, [`${y.w} is ${up} than ${x.w}.`, `${x.w} is ${down} than ${y.w}.`, `${x.w} is as ${{ taller: 'tall', heavier: 'heavy', older: 'old' }[up]} as ${y.w}.`], `${x.v} 比 ${y.v} 大，所以 ${x.w} is ${up} than ${y.w}，反過來說就是 ${y.w} is ${down} than ${x.w}。than 前面和後面不能弄反。`);
  }], [(r) => {
    const [up, down, most, least, , , , z, w] = r.of(SCALE), l = folk(r, 4), top = r.n(0, 1) === 1, say3 = r.mix([0, 1, 2].map((i) => (r.n(0, 1) ? `${l[i]} is ${up} than ${l[i + 1]}.` : `${l[i + 1]} is ${down} than ${l[i]}.`)));
    return draft(r, `${say3.join(' ')}\nWho is the ${top ? most : least}?`, top ? l[0]! : l[3]!, l, `把每一句排成順序：${l.join(' > ')}。${most} 是「最${z}」，${least} 是「最${w}」，所以答案是 ${top ? l[0] : l[3]}。`);
  }])),
  S('most', 'reading', ['Ab-III-2'], '三個以上相比：最高級', G([(r) => {
    const thing = r.n(0, 1) === 1, d = r.of(thing ? OF_THING : OF_FOLK), [x] = folk(r, 1), [g, z] = r.of([['in the class', '班上'], ['in the village', '村子裡'], ['of the four', '四個人裡']] as const), [t, tz, m] = r.of(GOODS);
    return draft(r, thing ? `This is the ___ ${t} in the country.（這是全國最${d[3]}的那${m}${tz}。）` : `${x} is the ___ ${g}.（${x} 是${z}最${d[3]}的。）`, d[2], [d[0], d[1], d[2].startsWith('most') ? `${d[0]}est` : `most ${d[0]}`], `前面有 the，後面說的是一整群，要用最高級 ${d[2]}。${d[1]} 是兩個相比才用。${d[2].startsWith('most') ? `${d[0]} 比較長，用 most，不加 est` : `${d[0]} 不必再加 most`}。`);
  }], [(r) => {
    const [, , most, least, unit, lo, hi] = r.of(SCALE), l = people(r, 4, lo, hi), sorted = [...l].sort((a, b) => b.v - a.v), top = r.n(0, 1) === 1;
    return draft(r, `${l.map((x) => `${x.w}: ${x.v} ${unit}`).join('\n')}\n哪一句說對了？`, top ? `${sorted[0]!.w} is the ${most}.` : `${sorted[3]!.w} is the ${least}.`, [`${sorted[1]!.w} is the ${most}.`, `${sorted[3]!.w} is the ${most}.`, `${sorted[0]!.w} is the ${least}.`, `${sorted[2]!.w} is the ${least}.`], `由大到小排：${sorted.map((x) => `${x.w}（${x.v}）`).join('、')}。最前面的是 the ${most}，最後面的是 the ${least}。`);
  }], [(r) => {
    const l = people(r, 4, 130, 175).map((x) => ({ ...x, a: 0 })), ages = people(r, 4, 9, 40);
    l.forEach((x, i) => { x.a = ages[i]!.v; });
    const [p, q] = r.mix(l) as [(typeof l)[number], (typeof l)[number]], hit = l.filter((x) => x.a < p.a && x.v > q.v);
    return hit.length !== 1 ? null : draft(r, `${l.map((x) => `${x.w}: ${x.a} years old, ${x.v} centimeters`).join('\n')}\nWho is younger than ${p.w} and taller than ${q.w}?`, hit[0]!.w, l.map((x) => x.w), `比 ${p.w}（${p.a} 歲）年輕，又比 ${q.w}（${q.v} 公分）高，兩個條件都符合的只有 ${hit[0]!.w}：${hit[0]!.a} 歲、${hit[0]!.v} 公分。`);
  }])),
  S('should', 'dialogue', ['Ac-III-2'], '建議：should', G([(r) => {
    const [a, ...rest] = adviceFor(r, ADVICE), [p, q] = folk(r, 2);
    return draft(r, `${p}: ${a![0]}\n${q}: You should ___.`, a![2], rest.map((x) => x[2]), `${p} 說的是「${a![1]}」，最合適的建議是${a![3]}：${a![2]}。其他的建議是${rest.map((x) => x[3]).join('、')}，和這個煩惱沒有關係。`);
  }], [(r) => {
    const [t, v, ing, past, rest, ok, zh] = r.of(RULE), good = ok ? 'should' : "shouldn't", bad = ok ? "shouldn't" : 'should', who = r.of(['You', 'We', 'They']), z = zh.replace(/^你/, '你');
    return draft(r, `${t} ${who} ___ ${rest}.（${z}。）`, `${good} ${v}`, [`${bad} ${v}`, `${good} ${ing}`, `${good} to ${v}`, `${good} ${past}`], `${zh}，用 ${good}。should 和 shouldn't 後面都接動詞原形 ${v}，不加 to。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [a, b, c] = some(r, DEEDS, 3) as [Act, Act, Act], no = r.n(0, 1) === 1, m = no ? "shouldn't" : 'should';
    return draft(r, '哪一句的寫法完全正確？', `${s.en} ${m} ${act(a, 'v')}.`, [`${s.en} ${m} to ${act(b, 'v')}.`, `${s.en} ${m} ${act(c, 'ing')}.`, `${s.en} ${no ? "doesn't should" : 'is should'} ${act(b, 'v')}.`, `${s.en} ${m} ${act(c, 's')}.`], `should 是助動詞，後面直接接動詞原形 ${a.v}，主詞是 ${s.en} 也一樣，不加 s、不加 to，也不和別的助動詞一起用。`);
  }])),
  S('because', 'reading', ['Ae-III-2'], 'because、so 和 but', G([(r) => {
    const [a, x, b, y, c, z] = r.of(CAUSE), k = r.n(0, 2), w = ['so', 'but', 'because'][k]!, q = k === 0 ? `${cap(a)}, ___ ${b}.（${x}，所以${y}。）` : k === 1 ? `${cap(a)}, ___ ${c}.（${x}，可是${z}。）` : `${cap(b)} ___ ${a}.（因為${x}，所以${y}。）`;
    return draft(r, q, w, ['so', 'but', 'because', 'or'], `${['前面是原因，後面是結果，用 so（所以）', '後面和想像的不一樣，用 but（可是）', '後面才是原因，用 because（因為）'][k]}。so 後面接結果，because 後面接原因。`);
  }], [(r) => {
    const t = r.of(CAUSE), [a, x, b, y, c, z] = t, k = r.n(0, 1) === 1;
    return k ? draft(r, `${cap(a)}, so ___.\n哪一個接起來最合理？`, b, [c, ...unlike(r, t, 2).map((u) => u[2])], `${cap(a)} 是「${x}」，so 後面要接結果：${y}。「${z}」要用 but 來接。`)
      : draft(r, `${cap(b)} because ___.\n哪一個接起來最合理？`, a, unlike(r, t, 3).map((u) => u[0]), `${cap(b)} 是「${y}」，because 後面要接原因：${x}（${a}）。其他三個說的是別件事的原因。`);
  }], [(r) => {
    const [a, x, b, y] = r.of(CAUSE), k = r.n(0, 1) === 1, one = `${cap(a)}, so ${b}.`, two2 = `${cap(b)} because ${a}.`;
    return draft(r, `${k ? one : two2}\n哪一句的意思一樣？`, k ? two2 : one, k ? [`${cap(a)} because ${b}.`, `${cap(b)}, so ${a}.`, `${cap(b)}, but ${a}.`] : [`${cap(b)}, so ${a}.`, `${cap(a)} because ${b}.`, `${cap(a)}, but ${b}.`], `原因是「${x}」，結果是「${y}」。so 接在結果前面，because 接在原因前面，換說法的時候，原因和結果不能弄反。`);
  }])),
  S('way', 'dialogue', ['Ac-III-2'], '問路與方向', G([(r) => {
    const [a, x] = r.of(WAY), [b, y] = r.of(TURN), u = r.of(WAY.filter((w) => w[0] !== a)), sites = r.of(SITES);
    return draft(r, `A: How do I get to the ${sites}?\nB: ${cap(a)} and ${b}.\nB 說要怎麼走？`, `先${x}，再${y}`, [`先${x}，再${swapSide(y)}`, `先${u[1]}，再${y}`, `先${y}，再${x}`, `先${u[1]}，再${swapSide(y)}`], `${a} 是「${x}」，${b} 是「${y}」。left 是左，right 是右；and 前面的先做。`);
  }], [(r) => {
    const from = r.n(0, 3), ts = Array.from({ length: r.n(2, 3) }, () => r.n(0, 1)), end = ts.reduce((a, t) => (a + (t ? 1 : 3)) % 4, from), steps: string[] = [];
    let at = from;
    for (const t of ts) { at = (at + (t ? 1 : 3)) % 4; steps.push(`${t ? '右' : '左'}轉變成向${WIND_ZH[at]}`); }
    return draft(r, `You are walking ${WIND[from]}. You ${ts.map((t) => `turn ${t ? 'right' : 'left'}`).join(', and then you ')}.\nWhich way are you walking now?`, cap(WIND[end]!), WIND.map(cap), `一開始向${WIND_ZH[from]}走。${steps.join('，')}，所以最後是 ${WIND[end]}。向北走的時候，右手邊是東邊。`);
  }], [(r) => {
    const sites = r.mix(SITES).slice(0, 4), spots = new Set<string>();
    while (spots.size < 4) spots.add(`${r.of([-3, -2, -1, 1, 2, 3])},${r.of([-3, -2, -1, 1, 2, 3])}`);
    const at = [...spots].map((x) => x.split(',').map(Number) as [number, number]), told = (x: number, y: number) => `往${x > 0 ? '東' : '西'} ${Math.abs(x)} 個、往${y > 0 ? '北' : '南'} ${Math.abs(y)} 個街區`, k = r.n(0, 3), [x, y] = at[k]!, east = `${say(Math.abs(x))} block${Math.abs(x) > 1 ? 's' : ''} ${x > 0 ? 'east' : 'west'}`, north = `${say(Math.abs(y))} block${Math.abs(y) > 1 ? 's' : ''} ${y > 0 ? 'north' : 'south'}`;
    return draft(r, `從廣場出發：\n${sites.map((s, i) => `${s}：${told(...at[i]!)}`).join('\n')}\nYou start at the square. Walk ${r.n(0, 1) ? `${east} and ${north}` : `${north} and ${east}`}. Where are you now?`, `At the ${sites[k]}.`, sites.map((s) => `At the ${s}.`), `${east} 是${told(x, y).split('、')[0]}街區，${north} 是${told(x, y).split('、')[1]}，走到的是 ${sites[k]}。east 是東，west 是西，north 是北，south 是南。`);
  }])),
  S('order', 'reading', ['Ae-III-1'], '事情的先後', G([(r) => {
    const s = r.of(PEOPLE.filter((p) => p.n === 's')), [a, b, c, d] = some(r, DEEDS, 4) as [Act, Act, Act, Act], before = r.n(0, 1) === 1;
    return draft(r, `${s.en} ${act(a, 'past')} ${before ? 'before' : 'after'} ${s.pro} ${act(b, 'past')}.\n${s.zh}先做了什麼？`, before ? a.zh : b.zh, [before ? b.zh : a.zh, c.zh, d.zh], `${before ? 'before 是「在……以前」' : 'after 是「在……以後」'}，所以先${before ? a.zh : b.zh}，再${before ? b.zh : a.zh}。不是先寫到的就先做。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => p.n === 's')), l = some(r, DEEDS, 4), k = r.n(1, 3), w = ['First,', 'Then', 'After that,', 'Finally,'];
    return draft(r, `${s.en} had a busy day. ${l.map((a, i) => `${w[i]} ${s.pro} ${act(a, 'past')}.`).join(' ')}\n${s.zh}做的第${'一二三四'[k]}件事是什麼？`, l[k]!.zh, l.map((a) => a.zh), `順序是 First（首先）${l[0]!.zh}，Then（接著）${l[1]!.zh}，After that（然後）${l[2]!.zh}，Finally（最後）${l[3]!.zh}。第${'一二三四'[k]}件是${l[k]!.zh}。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => p.n === 's')), [a, b, c, d] = some(r, DEEDS, 4) as [Act, Act, Act, Act], k = r.n(0, 2), l = [a, b, c], q = ['first', 'second', 'last'][k]!;
    return draft(r, `${s.en} ${act(b, 'past')} after ${s.pro} ${act(a, 'past')}, but before ${s.pro} ${act(c, 'past')}.\nWhat did ${low(s)} do ${q}?`, `${cap(s.pro)} ${act(l[k]!, 'past')}.`, [...l, d].map((x) => `${cap(s.pro)} ${act(x, 'past')}.`), `after 後面的事先發生，before 後面的事後發生。順序是${a.zh}、${b.zh}、${c.zh}，${q} 問的是${['第一件', '第二件', '最後一件'][k]}。`);
  }])),
  S('trip', 'reading', ['Ac-III-2'], '時刻與行程', G([(r) => {
    const t = r.n(42, 100) * 10, d = r.n(3, 14) * 5, ride = r.of(['bus', 'train', 'ferry', 'boat']);
    return draft(r, `The ${ride} leaves at ${oclock(t)}. The trip takes ${say(d)} minutes.\nWhat time does it arrive?`, digits(t + d), [t - d, t + d + 10, t + d - 10, t + d + 60, t].map(digits), `${oclock(t)} 是 ${digits(t)}，${say(d)} minutes 是 ${d} 分鐘。${digits(t)} 再過 ${d} 分鐘是 ${digits(t + d)}。滿 60 分鐘要進到下一個小時。`);
  }], [(r) => {
    const t = r.n(42, 100) * 10, d = r.n(4, 26) * 5, ride = r.of(['bus', 'train', 'ferry', 'boat']), show = (m: number) => (m < 60 ? `${m} minutes` : `${Math.floor(m / 60) === 1 ? '1 hour' : `${Math.floor(m / 60)} hours`}${m % 60 ? ` and ${m % 60} minutes` : ''}`);
    return d === 60 ? null : draft(r, `The ${ride} leaves at ${digits(t)} and arrives at ${digits(t + d)}.\nHow long is the trip?`, show(d), [d + 10, d - 10, d + 60, d + 40, d + 5].filter((x) => x > 0).map(show), `從 ${digits(t)} 到 ${digits(t + d)} 一共 ${d} 分鐘${d > 60 ? `，也就是 ${show(d)}` : ''}。先算到整點還有幾分鐘，再加上後面的，不能直接把數字相減。`);
  }], [(r) => {
    const rows = ['Red', 'Blue', 'Green', 'White'].map((w) => { const t = r.n(48, 60) * 10, d = r.n(4, 16) * 5; return { w, t, end: t + d, cost: r.n(3, 12) * 10 }; }), by = r.n(54, 66) * 10, money = r.n(5, 11) * 10, ok = rows.filter((x) => x.end <= by && x.cost <= money);
    return ok.length !== 1 ? null : draft(r, `${rows.map((x) => `${x.w} Bus: ${digits(x.t)} to ${digits(x.end)}, ${x.cost} dollars`).join('\n')}\nI must arrive by ${digits(by)}. I have only ${say(money)} dollars. Which bus can I take?`, `The ${ok[0]!.w} Bus.`, rows.map((x) => `The ${x.w} Bus.`), `要在 ${digits(by)} 以前到，車票又不能超過 ${money} 元。兩個條件都符合的只有 ${ok[0]!.w} Bus：${digits(ok[0]!.end)} 到，${ok[0]!.cost} 元。`);
  }])),
  S('talk', 'dialogue', ['C-III-1', 'Ac-III-2'], '對話的應答', chatting(TALKS, new Set(['哪裡不舒服/為什麼遲到', '昨天做了什麼/上個星期日去了哪裡']))),
  S('read', 'reading', ['Ae-III-2'], '讀一段短文', READ6),
  S('lost', 'tense', ['Ae-III-1'], '少了什麼', LOST6),
];
