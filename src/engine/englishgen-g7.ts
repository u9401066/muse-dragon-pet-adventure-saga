/** 國一英語的出題句型：A2+。時態混合、比較、不定詞與動名詞、連接詞、數量詞、授與動詞、感官動詞、書信。不出完成式、被動和關係子句 */
import { draft, G, rightSpelling, toChinese, toEnglish, unscramble } from './englishgen-core.ts';
import { LOST7 } from './englishgen-lost.ts';
import { act, BE, DEEDS, folk, low, ONE, some, WAS } from './englishgen-mid.ts';
import { READ7 } from './englishgen-read467.ts';
import { BIG_WORDS, REAL, WORDS7 } from './englishgen-words467.ts';
import { cap, PEOPLE, say, type Act, type Subject } from './englishgen-words.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

const S = (id: string, unit: 'grammar' | 'reading', codes: string[], name: string, make: Skill['make']): Skill => ({ id, unitId: `english-IV-${unit}`, codes, name, make });

// ── 構詞：字首與字尾 ─────────────────────────

const PREFIX = ['un', 'in', 'im', 'dis', 'ir'];
const NOT: readonly (readonly [string, string, string, string])[] = [
  ['happy', 'un', '快樂的', '不快樂的'], ['lucky', 'un', '幸運的', '不幸的'], ['kind', 'un', '親切的', '不親切的'], ['fair', 'un', '公平的', '不公平的'], ['safe', 'un', '安全的', '不安全的'], ['healthy', 'un', '健康的', '不健康的'], ['friendly', 'un', '友善的', '不友善的'], ['usual', 'un', '平常的', '不尋常的'], ['important', 'un', '重要的', '不重要的'], ['comfortable', 'un', '舒服的', '不舒服的'], ['popular', 'un', '受歡迎的', '不受歡迎的'], ['necessary', 'un', '必要的', '不必要的'],
  ['possible', 'im', '可能的', '不可能的'], ['polite', 'im', '有禮貌的', '沒有禮貌的'], ['patient', 'im', '有耐心的', '沒有耐心的'], ['perfect', 'im', '完美的', '不完美的'], ['correct', 'in', '正確的', '不正確的'], ['visible', 'in', '看得見的', '看不見的'], ['complete', 'in', '完整的', '不完整的'], ['honest', 'dis', '誠實的', '不誠實的'], ['agree', 'dis', '同意', '不同意'], ['regular', 'ir', '規則的', '不規則的'], ['responsible', 'ir', '負責任的', '不負責任的'],
];
const negate: Make = (r) => {
  const [w, p, zh, no] = r.of(NOT), why = p === 'im' ? `${w} 是 p 開頭，字首用 im-` : p === 'ir' ? `${w} 是 r 開頭，字首用 ir-` : `${w} 固定用 ${p}-，要記起來`;
  return draft(r, r.of([`${w} 是「${zh}」。「${no}」是哪一個字？`, `想說「${no}」，要在 ${w}（${zh}）前面加字首。哪一個寫法正確？`]), p + w, PREFIX.filter((x) => x !== p).map((x) => x + w), `「${no}」是 ${p + w}。${why}。`);
};
/** 動詞 → 做這件事的人 */
const DOER: readonly (readonly [string, string, string, string])[] = [['teach', 'teacher', '教', '老師'], ['sing', 'singer', '唱歌', '歌手'], ['write', 'writer', '寫', '作家'], ['drive', 'driver', '開車', '駕駛'], ['paint', 'painter', '畫圖', '畫家'], ['dance', 'dancer', '跳舞', '舞者'], ['bake', 'baker', '烘焙', '麵包師傅'], ['explore', 'explorer', '探險', '探險家'], ['act', 'actor', '演戲', '演員'], ['invent', 'inventor', '發明', '發明家'], ['visit', 'visitor', '拜訪', '訪客'], ['translate', 'translator', '翻譯', '譯者'], ['collect', 'collector', '收集', '收藏家'], ['win', 'winner', '贏', '贏家'], ['run', 'runner', '跑步', '跑者'], ['swim', 'swimmer', '游泳', '游泳的人'], ['report', 'reporter', '報導', '記者'], ['direct', 'director', '指導', '導演'], ['sail', 'sailor', '航行', '水手'], ['lead', 'leader', '帶領', '領袖']];
const doerSlips = (v: string): string[] => { const stem = v.replace(/e$/, ''); return [`${stem}er`, `${stem}or`, `${stem}ist`, `${stem}ian`]; };
/** 名詞 → 形容詞 */
const LIKE: readonly (readonly [string, string, string, string, readonly string[]])[] = [['sun', 'sunny', '太陽', '晴朗的', ['suny', 'sunful', 'sunous']], ['rain', 'rainy', '雨', '下雨的', ['rainny', 'rainful', 'rainous']], ['care', 'careful', '小心', '小心的', ['carefull', 'carey', 'careous']], ['use', 'useful', '用處', '有用的', ['usefull', 'usy', 'useous']], ['danger', 'dangerous', '危險', '危險的', ['dangerful', 'dangery', 'dangeros']], ['fame', 'famous', '名聲', '有名的', ['fameous', 'fameful', 'famy']], ['health', 'healthy', '健康', '健康的', ['healthous', 'healthly', 'healthey']], ['luck', 'lucky', '運氣', '幸運的', ['luckful', 'luckous', 'luckly']], ['color', 'colorful', '顏色', '多彩的', ['colory', 'colorous', 'colorfull']], ['noise', 'noisy', '吵鬧聲', '吵鬧的', ['noisey', 'noiseful', 'noisous']], ['beauty', 'beautiful', '美', '美麗的', ['beautyful', 'beautous', 'beautifull']], ['salt', 'salty', '鹽', '鹹的', ['saltful', 'saltous', 'saltly']], ['wonder', 'wonderful', '驚奇', '美好的', ['wondery', 'wonderous', 'wonderfull']], ['peace', 'peaceful', '和平', '和平的', ['peacy', 'peacous', 'peacefull']], ['wind', 'windy', '風', '風大的', ['windful', 'windous', 'windly']], ['help', 'helpful', '幫助', '樂於助人的', ['helpfull', 'helpous', 'helpy']], ['cloud', 'cloudy', '雲', '多雲的', ['cloudful', 'cloudous', 'cloudly']], ['snow', 'snowy', '雪', '下雪的', ['snowful', 'snowous', 'snowly']], ['pain', 'painful', '疼痛', '疼痛的', ['painy', 'painous', 'painfull']], ['hope', 'hopeful', '希望', '有希望的', ['hopefull', 'hopy', 'hopous']], ['mystery', 'mysterious', '謎', '神祕的', ['mysteryful', 'mysteryous', 'mysterical']]];
/** 形容詞 → 副詞 */
const HOW: readonly (readonly [string, string, string, readonly string[]])[] = [['quick', 'quickly', '快', ['quickely', 'quickily']], ['quiet', 'quietly', '安靜', ['quietily', 'quietlly']], ['slow', 'slowly', '慢', ['slowely', 'slowily']], ['careful', 'carefully', '小心', ['carefuly', 'carefuley']], ['polite', 'politely', '有禮貌', ['politly', 'politily']], ['happy', 'happily', '開心', ['happyly', 'happly']], ['angry', 'angrily', '生氣', ['angryly', 'angrly']], ['easy', 'easily', '容易', ['easyly', 'easly']], ['gentle', 'gently', '溫柔', ['gentlely', 'gentily']], ['beautiful', 'beautifully', '優美', ['beautifuly', 'beautifuley']], ['sad', 'sadly', '難過', ['sadily', 'saddly']], ['brave', 'bravely', '勇敢', ['bravly', 'bravily']], ['safe', 'safely', '安全', ['safly', 'safily']], ['loud', 'loudly', '大聲', ['loudely', 'loudily']], ['heavy', 'heavily', '沉重', ['heavyly', 'heavly']], ['noisy', 'noisily', '吵鬧', ['noisyly', 'noisly']], ['kind', 'kindly', '親切', ['kindely', 'kindily']], ['peaceful', 'peacefully', '平靜', ['peacefuly', 'peacefuley']], ['bad', 'badly', '糟糕', ['badely', 'baddly']], ['wonderful', 'wonderfully', '精彩', ['wonderfuly', 'wonderfuley']], ['lucky', 'luckily', '幸運', ['luckyly', 'luckly']]];

// ── 時間 ─────────────────────────────

const AGO = [['yesterday', '昨天'], ['last night', '昨天晚上'], ['two days ago', '兩天前'], ['last week', '上個星期']] as const, SOON = [['tomorrow', '明天'], ['next week', '下個星期'], ['next Sunday', '下個星期日']] as const, OFTEN = [['every day', '每天'], ['every weekend', '每個週末']] as const, NOW = [['now', '現在'], ['right now', '現在']] as const;
const CAME: readonly (readonly [string, string])[] = [['the bell rang', '鈴響了'], ['the rain started', '開始下雨'], ['the guests arrived', '客人到了'], ['the lights went out', '燈熄了'], ['the baby woke up', '寶寶醒了']];

// ── 不定詞與動名詞 ────────────────────────

type Verb = readonly [string, string, string, string];
export const WANT: readonly Verb[] = [['want', 'wants', 'wanted', '想要'], ['need', 'needs', 'needed', '需要'], ['hope', 'hopes', 'hoped', '希望能'], ['plan', 'plans', 'planned', '打算'], ['decide', 'decides', 'decided', '決定'], ['learn', 'learns', 'learned', '學會']], LOVE: readonly Verb[] = [['enjoy', 'enjoys', 'enjoyed', '很喜歡'], ['finish', 'finishes', 'finished', '做完'], ['practice', 'practices', 'practiced', '練習'], ['keep', 'keeps', 'kept', '一直'], ['avoid', 'avoids', 'avoided', '避免']];

// ── 連接詞 ───────────────────────────

export const JOIN: readonly (readonly [string, string, string, string])[] = [
  ['Wash your hands', 'before', 'you eat dinner', '吃晚餐以前，先洗手'], ['Turn off the lights', 'before', 'you leave the room', '離開房間以前，先關燈'], ['We went home', 'after', 'the show ended', '表演結束以後，我們回家了'], ['He felt much better', 'after', 'he took the medicine', '他吃了藥以後，覺得好多了'], ['The dog barks', 'when', 'it sees a stranger', '狗看到陌生人的時候會叫'], ['My uncle was a sailor', 'when', 'he was young', '我叔叔年輕的時候是水手'],
  ['We will stay home', 'if', 'it rains tomorrow', '如果明天下雨，我們會待在家裡'], ['You will miss the bus', 'if', 'you do not hurry', '如果你不快一點，會錯過公車'], ['I can help you', 'if', 'you need a hand', '如果你需要幫忙，我可以幫你'], ['She went to school', 'although', 'she was sick', '雖然她生病了，還是去上學'], ['He is very strong', 'although', 'he is small', '雖然他個子小，力氣卻很大'], ['The shop was busy', 'although', 'it was raining', '雖然下著雨，店裡還是很忙'],
  ['I stayed up late', 'because', 'I had a test', '因為有考試，所以我很晚睡'], ['Nobody bought the hat', 'because', 'it was too expensive', '因為帽子太貴，所以沒有人買'], ['We cannot cross the river', 'because', 'the bridge is broken', '因為橋斷了，所以我們過不了河'], ['Wait here', 'until', 'I come back', '在這裡等，直到我回來'], ['The baby cried', 'until', 'his mother came', '寶寶一直哭，直到媽媽來'], ['Hold my hand', 'until', 'we cross the street', '牽著我的手，直到我們過了馬路'], ['Brush your teeth', 'before', 'you go to bed', '上床睡覺以前，先刷牙'], ['We cleaned the hall', 'after', 'the guests left', '客人離開以後，我們打掃了大廳'], ['The flowers will die', 'if', 'you do not water them', '如果你不澆水，花會枯死'], ['My sister smiles', 'when', 'she hears that song', '我妹妹聽到那首歌的時候會微笑'], ['Keep walking', 'until', 'you see the gate', '一直走，直到你看見大門'],
];
const JOIN_ZH: Record<string, string> = { before: '在……以前', after: '在……以後', when: '當……的時候', if: '如果', although: '雖然', because: '因為', until: '直到' };

// ── 數量 ─────────────────────────────

const MASS: readonly (readonly [string, string])[] = [['water', '水'], ['milk', '牛奶'], ['tea', '茶'], ['bread', '麵包'], ['rice', '米'], ['salt', '鹽'], ['sugar', '糖'], ['money', '錢'], ['time', '時間'], ['paper', '紙'], ['honey', '蜂蜜']], COUNTED: readonly (readonly [string, string])[] = [['apples', '蘋果'], ['eggs', '蛋'], ['books', '書'], ['horses', '馬'], ['candles', '蠟燭'], ['coins', '硬幣'], ['chairs', '椅子'], ['bottles', '瓶子'], ['tickets', '票'], ['carrots', '紅蘿蔔'], ['friends', '朋友']];

// ── 感官動詞 ──────────────────────────

export const SENSE: readonly (readonly [string, string, string, string, string, string, string])[] = [
  ['The soup', '湯', 'tastes', '喝起來', 'salty', 'saltily', '鹹'], ['The cake', '蛋糕', 'tastes', '吃起來', 'sweet', 'sweetly', '甜'], ['The rose', '玫瑰花', 'smells', '聞起來', 'nice', 'nicely', '香'], ['The old fish', '那條放很久的魚', 'smells', '聞起來', 'terrible', 'terribly', '糟糕'], ['The blanket', '毯子', 'feels', '摸起來', 'soft', 'softly', '柔軟'], ['The stone wall', '石牆', 'feels', '摸起來', 'rough', 'roughly', '粗糙'],
  ['The song', '這首歌', 'sounds', '聽起來', 'sad', 'sadly', '悲傷'], ['Your plan', '你的計畫', 'sounds', '聽起來', 'perfect', 'perfectly', '完美'], ['The queen', '王后', 'looks', '看起來', 'happy', 'happily', '開心'], ['The guard', '守衛', 'looks', '看起來', 'angry', 'angrily', '生氣'], ['The painting', '這幅畫', 'looks', '看起來', 'beautiful', 'beautifully', '美麗'], ['The tea', '茶', 'smells', '聞起來', 'fresh', 'freshly', '清新'], ['The medicine', '藥', 'tastes', '吃起來', 'awful', 'awfully', '可怕'], ['The ice', '冰塊', 'feels', '摸起來', 'smooth', 'smoothly', '光滑'], ['Her voice', '她的聲音', 'sounds', '聽起來', 'gentle', 'gently', '溫柔'], ['The bell', '鈴鐺', 'sounds', '聽起來', 'strange', 'strangely', '奇怪'],
];
export const SAME_AS: readonly (readonly [string, string, string, string, string, string])[] = [['That cloud', '那朵雲', 'looks', '看起來', 'a rabbit', '一隻兔子'], ['The candy', '這顆糖', 'tastes', '吃起來', 'an orange', '一顆柳橙'], ['The soap', '這塊肥皂', 'smells', '聞起來', 'a rose', '一朵玫瑰'], ['The wind', '風聲', 'sounds', '聽起來', 'a wolf', '一隻狼'], ['The coat', '這件大衣', 'feels', '摸起來', 'a warm bed', '一張溫暖的床'], ['The rock', '那塊岩石', 'looks', '看起來', 'a giant', '一個巨人'], ['His voice', '他的聲音', 'sounds', '聽起來', 'a drum', '一面鼓'], ['The bread', '這塊麵包', 'smells', '聞起來', 'butter', '奶油'], ['Your idea', '你的主意', 'sounds', '聽起來', 'a good plan', '一個好計畫'], ['The leaf', '那片葉子', 'looks', '看起來', 'a star', '一顆星星'], ['The scarf', '這條圍巾', 'feels', '摸起來', 'a cloud', '一朵雲'], ['The tower', '那座塔', 'looks', '看起來', 'a big candle', '一根大蠟燭']];

// ── 事實與意見 ─────────────────────────

const TOPICS: readonly (readonly [string, readonly (readonly [string, string])[], readonly (readonly [string, string])[]])[] = [
  ['elephants', [['Elephants are bigger than horses.', '大象比馬大'], ['Elephants eat plants.', '大象吃植物']], [['Elephants are the cutest animals.', '大象是最可愛的動物'], ['Everyone should see an elephant.', '每個人都應該看看大象']]], ['the moon', [['The moon goes around the earth.', '月球繞著地球轉'], ['The moon is smaller than the earth.', '月球比地球小']], [['The moon is more beautiful than the sun.', '月亮比太陽美'], ['Looking at the moon is boring.', '看月亮很無聊']]],
  ['time', [['A year has twelve months.', '一年有十二個月'], ['An hour has sixty minutes.', '一小時有六十分鐘']], [['Summer is the best season.', '夏天是最棒的季節'], ['Monday is the worst day of the week.', '星期一是最糟的一天']]], ['water', [['Ice is frozen water.', '冰是結凍的水'], ['Fish live in water.', '魚住在水裡']], [['Cold water tastes better than hot water.', '冷水比熱水好喝'], ['Swimming is more fun than running.', '游泳比跑步好玩']]],
  ['bees', [['A bee has six legs.', '蜜蜂有六隻腳'], ['Bees make honey.', '蜜蜂會做蜂蜜']], [['Honey is the most delicious food.', '蜂蜜是最好吃的食物'], ['Bees are scary.', '蜜蜂很可怕']]], ['books', [['A dictionary tells you what words mean.', '字典告訴你字的意思'], ['Many books are made of paper.', '很多書是紙做的']], [['Reading is more interesting than sports.', '閱讀比運動有趣'], ['Students should read before bed.', '學生應該在睡前讀書']]],
  ['the sun', [['The sun rises in the east.', '太陽從東邊升起'], ['The sun is hotter than the earth.', '太陽比地球熱']], [['Sunny days are nicer than rainy days.', '晴天比雨天好'], ['The sunrise is the most wonderful view.', '日出是最美好的景色']]], ['soccer', [['A soccer team has eleven players on the field.', '足球隊場上有十一個人'], ['Soccer players kick the ball.', '足球員用腳踢球']], [['Soccer is too difficult for children.', '足球對小孩太難'], ['Soccer is more exciting than chess.', '足球比下棋刺激']]],
];

// ── 書信 ─────────────────────────────

/** 目的、信的內容、最合適的回信 */
const LETTERS: readonly (readonly [string, readonly string[], readonly string[]])[] = [
  ['邀請對方參加活動', ['We are having a picnic by the lake this Saturday. Can you join us?', 'My birthday party is on Friday evening. I hope you can come.'], ["I'd love to come. What should I bring?"]], ['謝謝對方', ['The scarf you gave me is so warm. I wear it every day. It was very kind of you.', 'You helped me carry all those boxes yesterday. I could not do it without you.'], ["You're welcome. I'm glad I could help."]],
  ['向對方道歉', ['I forgot our meeting yesterday. It was my mistake, and I feel terrible.', 'I lost the book you lent me. I am so sorry. I will buy you a new one.'], ["Don't worry about it. Everyone makes mistakes."]], ['請對方幫忙', ['My cart is broken, and I must take bread to the market tomorrow. Could you lend me yours?', 'I do not understand this map. Could you explain it to me after school?'], ['No problem. Come to my house at four.']],
  ['恭喜對方', ['I heard you won first prize in the singing contest. You really worked hard for it!', 'You are the new captain of the team! I knew you could do it.'], ["Thank you! I still can't believe I won."]], ['抱怨買到的東西有問題', ['I bought a clock from your shop last week. It stopped after two days. I want my money back.', 'The shoes you sold me have a big hole. I only wore them once.'], ['We are sorry. Please bring it back, and we will return your money.']],
  ['提醒對方一件事', ['Please do not forget that the library closes early tomorrow. Return your books before three.', 'The test is on Monday, not Tuesday. Remember to bring a pencil.'], ['Thanks for telling me. I almost forgot!']], ['拒絕對方的邀請', ['Thank you for asking me to dinner. However, I have to take care of my sister that night.', 'Your trip sounds wonderful, but I have a test that day, so I cannot go.'], ["That's too bad. Maybe next time!"]],
];

export const GRADE7: readonly Skill[] = [
  S('word', 'reading', ['Ac-IV-3', 'D-IV-2'], '主題單字', G([toEnglish(WORDS7)], [toChinese(WORDS7, BIG_WORDS)], [negate])),
  S('spell', 'reading', ['Ac-IV-3'], '拼字', G([rightSpelling(WORDS7.filter((w) => w.en.length < 8), REAL, 4)], [rightSpelling(WORDS7, REAL, 8)], [unscramble(BIG_WORDS.filter((w) => ['job', 'act', 'animal', 'wear'].includes(w.theme)), 6, 9)])),
  S('form', 'grammar', ['Ad-IV-1', 'D-IV-2'], '詞類變化', G([(r) => {
    if (r.n(0, 1)) { const [v, a, zh, who] = r.of(DOER); return draft(r, `${v} 是「${zh}」。做這件事的人（${who}）是哪一個字？`, a, [...doerSlips(v), `${v}ing`], `${who}是 ${a}。動詞後面加 -er 或 -or，就變成「做這件事的人」。${v === 'win' || v === 'run' || v === 'swim' ? `${v} 要重複最後一個字母。` : a.endsWith('or') ? '這個字固定用 -or，要記起來。' : ''}`); }
    const [n, a, zh, z, w] = r.of(LIKE);
    return draft(r, `${n} 是名詞「${zh}」。形容詞「${z}」是哪一個字？`, a, w, `「${z}」是 ${a}。名詞變成形容詞，常見的字尾有 -y、-ful、-ous，每個字用哪一個要記起來。`);
  }], [(r) => {
    const [adj, adv, zh, w] = r.of(HOW), q = r.of([`${adj} 是形容詞「${zh}的」。副詞「很${zh}地」是哪一個字？`, `「很${zh}地」是副詞，從 ${adj} 變來。哪一個拼法正確？`]);
    return draft(r, q, adv, [...w, `${adj}er`, `${adj}ful`].slice(0, 4), `副詞是 ${adv}。${/[^aeiou]y$/.test(adj) ? '子音加 y 結尾，去 y 加 -ily' : adj.endsWith('le') ? '-le 結尾，把 e 換成 y' : '直接在形容詞後面加 -ly，原來的字母都要留著'}。`);
  }], [(r) => {
    const [adj, adv, zh] = r.of(HOW.filter((x) => ['quick', 'quiet', 'slow', 'careful', 'happy', 'angry', 'sad', 'brave', 'noisy'].includes(x[0]))), s = r.of(PEOPLE), a = r.of(DEEDS.filter((x) => /^(sing|dance|play|cook|walk|clean|wash|write|paint|sweep|carry|ride)$/.test(x.v))), k = r.n(0, 1) === 1;
    return k ? draft(r, `${s.en} ${act(a, 'past')} ___ yesterday.（${s.zh}昨天很${zh}地${a.zh}。）`, adv, [adj, `to ${adj}`, `be ${adj}`], `要說明「怎麼做」，修飾的是動詞 ${a.past}，用副詞 ${adv}。${adj} 是形容詞，用來形容人或東西。`) : draft(r, `${s.en} ${WAS[s.n]} ___ when ${s.n === 'I' ? 'I' : s.pro} ${act(a, 'past')}.（${s.zh}${a.zh}的時候很${zh}。）`, adj, [adv, `to ${adj}`, `be ${adj}`], `be 動詞 ${WAS[s.n]} 後面形容的是人，用形容詞 ${adj}。${adv} 是副詞，用來說明動作怎麼做。`);
  }])),
  S('tense', 'grammar', ['Ad-IV-1'], '時態綜合', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), k = r.n(0, 3), [t, z] = r.of([OFTEN, NOW, AGO, SOON][k]! as readonly (readonly [string, string])[]), forms = [s.n === 's' ? a.s : a.v, `${BE[s.n]} ${a.ing}`, a.past, `will ${a.v}`];
    return draft(r, `${s.en} ___ ${a.rest} ${t}.`, forms[k]!, forms, `${t} 是「${z}」，說的是${['平常的習慣，用現在式', '正在做的事，用 be 動詞加 -ing', '過去的事，用過去式', '還沒發生的事，用 will 加原形'][k]}：${forms[k]}。先找時間，再決定動詞。`);
  }], [(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), [en, zh] = r.of(CAME), w = WAS[s.n];
    return draft(r, `${s.en} ___ ${a.rest} when ${en}.（${zh}的時候，${s.zh}${`正在${a.zh}`.replace('在在', '在')}。）`, `${w} ${a.ing}`, [`${BE[s.n]} ${a.ing}`, `${a.ing}`, `${w} ${a.v}`, `will ${a.v}`], `${zh}是過去的事，那個時候正在做的事，用過去的 be 動詞加 -ing：${w} ${a.ing}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [a, b] = some(r, DEEDS, 2) as [Act, Act], v = s.n === 's' ? a.s : a.v, me = s.n === 'I' ? 'I' : s.pro;
    return draft(r, `${s.en} usually ___ ${a.rest} after dinner, but last night ${me} ___ ${b.rest}.（${s.zh}平常晚餐後${a.zh}，可是昨天晚上${b.zh}。）`, `${v} / ${b.past}`, [`${a.past} / ${b.past}`, `${v} / ${s.n === 's' ? b.s : b.v}`, `${a.past} / ${s.n === 's' ? b.s : b.v}`, `${a.ing} / ${b.past}`], `usually 說的是平常的習慣，用現在式 ${v}；last night 是過去，用過去式 ${b.past}。同一句話裡，兩件事的時間可以不同。`);
  }])),
  S('compare', 'grammar', ['Ad-IV-1', 'D-IV-2'], '比較的說法', G([(r) => {
    const [x, y] = folk(r, 2), [adj, er, zh] = r.of([['tall', 'taller', '高'], ['strong', 'stronger', '強壯'], ['careful', 'more careful', '小心'], ['busy', 'busier', '忙'], ['polite', 'more polite', '有禮貌'], ['popular', 'more popular', '受歡迎'], ['young', 'younger', '年輕'], ['happy', 'happier', '開心']] as const), no = r.n(0, 1) === 1;
    return no ? draft(r, `${x} is not as ___ as ${y}.（${x} 沒有 ${y} 那麼${zh}。）`, adj, [er, er.startsWith('more') ? `most ${adj}` : `the ${adj}`, `${adj} than`], `兩個 as 中間放原級 ${adj}，不用比較級。not as ${adj} as 是「沒有那麼${zh}」。`) : draft(r, `${x} is much ___ than ${y}.（${x} 比 ${y} ${zh}得多。）`, er, [adj, er.startsWith('more') ? adj + 'er' : `more ${adj}`, `as ${adj}`], `有 than 就要用比較級 ${er}。much 放在比較級前面，表示「得多」；very 不能這樣用。`);
  }], [(r) => {
    const [adj, est, zh] = r.of([['tall', 'tallest', '高'], ['strong', 'strongest', '強'], ['famous', 'most famous', '有名'], ['good', 'best', '好'], ['popular', 'most popular', '受歡迎'], ['young', 'youngest', '年輕']] as const), [one, many, z, m] = r.of([['singer', 'singers', '歌手', '位'], ['player', 'players', '選手', '位'], ['knight', 'knights', '騎士', '位'], ['writer', 'writers', '作家', '位'], ['dancer', 'dancers', '舞者', '位']] as const), [p] = folk(r, 1);
    return draft(r, `「${p} 是全國最${zh}的${z}之一。」英文怎麼說？`, `${p} is one of the ${est} ${many} in the country.`, [`${p} is one of the ${est} ${one} in the country.`, `${p} is one of ${adj} ${many} in the country.`, `${p} is one the ${est} ${many} in the country.`], `「最……的之一」是 one of the 加最高級，後面的名詞要用複數 ${many}，因為最${zh}的不只一${m}。`);
  }], [(r) => {
    const [x, y, z] = folk(r, 3) as [string, string, string], b = r.n(12, 40), rows = r.mix([[x, b], [y, b], [z, b * 2]] as [string, number][]);
    const right = r.of([`${x} is as old as ${y}.`, `${z} is twice as old as ${x}.`, `${y} is not as old as ${z}.`]);
    return draft(r, `${rows.map(([w, v]) => `${w}: ${v} years old`).join('\n')}\n哪一句說對了？`, right, [`${x} is as old as ${z}.`, `${y} is twice as old as ${x}.`, `${z} is not as old as ${y}.`, `${x} is older than ${y}.`], `${x} 和 ${y} 都是 ${b} 歲，一樣大，用 as old as；${z} 是 ${b * 2} 歲，剛好是兩倍，用 twice as old as。not as old as 是「沒有那麼大」。`);
  }])),
  S('verbs', 'grammar', ['Ad-IV-1'], 'to 加動詞，還是加 -ing', G([(r) => {
    const s = r.of(PEOPLE), a = r.of(DEEDS), k = r.n(0, 1) === 1, w = r.of(k ? WANT : LOVE), v = s.n === 's' ? w[1] : w[0], good = k ? `to ${a.v}` : a.ing;
    return draft(r, `${s.en} ${v} ___ ${a.rest}.`, good, [`to ${a.v}`, a.ing, a.v, `to ${a.ing}`], `${w[0]}（${w[3]}）後面的動詞用 ${k ? 'to 加原形' : '-ing'}：${v} ${good}。常接 to 的有 want、need、hope、plan、decide；常接 -ing 的有 enjoy、finish、practice、keep、avoid。`);
  }], [(r) => {
    const [p, q, u] = r.mix(PEOPLE) as [Subject, Subject, Subject], [a, b, c, d] = some(r, DEEDS, 4) as [Act, Act, Act, Act], [w, x] = r.mix(WANT) as [Verb, Verb], [l, m] = r.mix(LOVE) as [Verb, Verb], k = r.n(0, 1) === 1;
    return draft(r, '哪一句的動詞用法完全正確？', k ? `${p.en} ${w[2]} to ${act(a, 'v')}.` : `${p.en} ${l[2]} ${act(a, 'ing')}.`, [`${q.en} ${x[2]} ${act(b, 'ing')}.`, `${u.en} ${m[2]} to ${act(c, 'v')}.`, `${q.en} ${k ? l[2] : w[2]} ${act(d, 'v')}.`], `${k ? `${w[0]} 後面接 to 加原形` : `${l[0]} 後面接 -ing`}。${x[0]} 後面要用 to 加原形，${m[0]} 後面要用 -ing，兩個動詞也不能直接連在一起。`);
  }], [(r) => {
    const s = r.of(ONE), [a, b] = some(r, DEEDS, 2) as [Act, Act], w = r.of(WANT), l = r.of(LOVE.filter((x) => ['enjoy', 'practice', 'keep'].includes(x[0]))), swap = r.n(0, 1) === 1, x = `to ${a.v}`, y = b.ing;
    return swap ? draft(r, `${s.en} ${l[1]} ___ ${b.rest}, and now ${s.pro} ${w[1]} ___ ${a.rest}, too.`, `${y} / ${x}`, [`to ${b.v} / ${x}`, `${y} / ${a.ing}`, `to ${b.v} / ${a.ing}`], `${l[0]} 後面用 -ing：${y}；${w[0]} 後面用 to 加原形：${x}。兩個空格要分開判斷。`)
      : draft(r, `${s.en} ${w[1]} ___ ${a.rest}, but ${s.pro} ${l[1]} ___ ${b.rest} first.`, `${x} / ${y}`, [`${a.ing} / ${y}`, `${x} / to ${b.v}`, `${a.ing} / to ${b.v}`], `${w[0]} 後面用 to 加原形：${x}；${l[0]} 後面用 -ing：${y}。兩個空格要分開判斷。`);
  }])),
  S('join', 'grammar', ['Ad-IV-1', 'D-IV-3'], '連接詞', G([(r) => {
    const [a, w, b, zh] = r.of(JOIN), back = r.n(0, 1) === 1, low1 = a[0]!.toLowerCase() + a.slice(1), rest = r.mix(Object.keys(JOIN_ZH).filter((x) => x !== w)).slice(0, 3), show = (x: string) => (back ? cap(x) : x);
    return draft(r, back ? `___ ${b}, ${/^I /.test(a) ? a : low1}.（${zh}。）` : `${a} ___ ${b}.（${zh}。）`, show(w), rest.map(show), `「${zh}」，要用 ${w}（${JOIN_ZH[w]}）。${rest.map((x) => `${x} 是「${JOIN_ZH[x]}」`).join('，')}。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [a, b] = some(r, DEEDS, 2) as [Act, Act], v = s.n === 's' ? a.s : a.v, me = s.n === 'I' ? 'I' : s.pro;
    return draft(r, `If ${low(s)} ___ ${a.rest} tomorrow, ${me} will ${act(b, 'v')}, too.（如果${s.zh}明天${a.zh}，也會${b.zh}。）`, v, [`will ${a.v}`, a.past, a.ing], `if 說的是還沒發生的事，可是 if 後面的動詞用現在式 ${v}，不用 will。will 只放在另一半。`);
  }], [(r) => {
    const s = r.of(ONE), [a, b, c] = some(r, DEEDS, 3) as [Act, Act, Act], before = r.n(0, 1) === 1, one = (x: Act, k: string, y: Act) => `${s.en} ${act(x, 'past')} ${k} ${s.pro} ${act(y, 'past')}.`;
    return draft(r, `${before ? one(a, 'before', b) : one(b, 'after', a)}\n哪一句的意思一樣？`, before ? one(b, 'after', a) : one(a, 'before', b), [before ? one(a, 'after', b) : one(b, 'before', a), before ? one(b, 'before', a) : one(a, 'after', b), one(c, 'before', a)], `先${a.zh}，再${b.zh}。before 是「在……以前」，after 是「在……以後」；換連接詞的時候，兩件事的位置也要換。`);
  }])),
  S('much', 'grammar', ['Ad-IV-1'], '多少：many、much、a few、a little', G([(r) => {
    const mass = r.n(0, 1) === 1, [n, zh] = r.of(mass ? MASS : COUNTED), tail = r.of(['do you need', 'do we have', 'did she buy', 'did they bring']);
    return draft(r, `___ ${n} ${tail}?`, mass ? 'How much' : 'How many', ['How much', 'How many', 'How long', 'How often'], `${n}（${zh}）${mass ? '不能一個一個數，問數量用 How much' : '可以一個一個數，而且是複數，問數量用 How many'}。How long 問多長、多久，How often 問多常。`);
  }], [(r) => {
    const mass = r.n(0, 1) === 1, [n, zh] = r.of(mass ? MASS : COUNTED), some2 = r.n(0, 1) === 1, right = some2 ? (mass ? 'a little' : 'a few') : mass ? 'little' : 'few';
    return draft(r, some2 ? `Don't worry. We still have ___ ${n}.（別擔心，我們還有一些${zh}。）`.replace('別擔心', '不用擔心') : `We have very ___ ${n} left. We must buy some more.（我們的${zh}剩很少，一定要再買。）`, right, some2 ? ['a little', 'a few', 'much of', 'a many'] : ['little', 'few', 'a lot', 'a many'], `${n} ${mass ? '不能一個一個數，用 little 這一組' : '可以數，用 few 這一組'}。有 a 是「還有一些」，沒有 a 是「幾乎沒有」，所以用 ${right}。`);
  }], [(r) => {
    const [m1, m2] = r.mix(MASS), [c1, c2] = r.mix(COUNTED), k = r.n(0, 3), s = r.of(['We', 'They', 'I']);
    const right = [`${s} don't have any ${m1![0]}.`, `${s} have some ${c1![0]}.`, `${s} don't have much ${m1![0]}.`, `${s} have a lot of ${m1![0]}.`][k]!;
    return draft(r, '哪一句的數量說法正確？', right, r.mix([`${s} have many ${m2![0]}.`, `${s} don't have much ${c2![0]}.`, `${s} have a few ${m2![0]}.`, `${s} have a little ${c2![0]}.`, `${s} don't have some ${c1![0]}.`]).slice(0, 3), `${right} 是對的。many、a few 接可以數的複數名詞，much、a little 接不能數的名詞；some 用在肯定句，any 用在否定句和問句；a lot of 兩種都可以接。`);
  }])),
  S('mine', 'grammar', ['Ad-IV-1'], '我的、你的：所有格與代名詞', G([(r) => {
    const [adj, pro, zh, sub, obj] = r.of([['my', 'mine', '我', 'I', 'me'], ['your', 'yours', '你', 'you', "you're"], ['her', 'hers', '她', 'she', "she's"], ['our', 'ours', '我們', 'we', 'us'], ['their', 'theirs', '他們', 'they', 'them']] as const), [n, z, m] = r.of([['bag', '袋子', '個'], ['horse', '馬', '匹'], ['sword', '劍', '把'], ['house', '房子', '棟'], ['garden', '花園', '座']] as const), k = r.n(0, 1) === 1;
    return k ? draft(r, `This ${n} is ___.（這${m}${z}是${zh}的。）`, pro, [adj, sub, obj], `後面沒有名詞，要用 ${pro}（${zh}的），它等於 ${adj} ${n}。${adj} 後面一定要接名詞。`) : draft(r, `That is ___ ${n}.（那是${zh}的${z}。）`, adj, [pro, sub, obj], `後面有名詞 ${n}，用 ${adj}。${pro} 後面不再接名詞。`);
  }], [(r) => {
    const [a, b] = r.mix([['my', 'mine', '我'], ['your', 'yours', '你'], ['her', 'hers', '她'], ['our', 'ours', '我們'], ['their', 'theirs', '他們']] as const) as [readonly [string, string, string], readonly [string, string, string]], [n, z] = r.of([['bag', '袋子'], ['horse', '馬'], ['house', '房子'], ['hat', '帽子']] as const), [c, cz] = r.of([['red', '紅色'], ['black', '黑色'], ['white', '白色'], ['old', '舊']] as const);
    return draft(r, `This is not ___ ${n}. ___ is ${c}.（這不是${a[2]}的${z}，${b[2]}的是${cz}的。）`, `${a[0]} / ${cap(b[1])}`, [`${a[1]} / ${cap(b[1])}`, `${a[0]} / ${cap(b[0])}`, `${a[1]} / ${cap(b[0])}`], `第一格後面有名詞 ${n}，用 ${a[0]}；第二格後面直接是 is，沒有名詞，用 ${cap(b[1])}，意思是「${b[2]}的${z}」。`);
  }], [(r) => {
    const boy = r.of(['Ben', 'Gavin', 'Peter', 'Hans', 'Allen']), girl = r.of(['Nina', 'Emma', 'Joan', 'Kate', 'Helen']), [n] = r.of([['hats'], ['kites'], ['cups'], ['bags'], ['books']] as const), [c, d] = r.mix(['red', 'blue', 'green', 'white', 'black']) as [string, string], k = r.n(0, 1) === 1, one = n.slice(0, -1);
    return draft(r, `There are two ${n}. ${girl} has the ${c} one, and ${boy} has the ${d} one. So the ${k ? c : d} ${one} is ___.`, k ? 'hers' : 'his', ['hers', 'his', 'her', 'him'], `${k ? c : d} 的那一個是 ${k ? girl : boy} 的。後面沒有名詞，${k ? '「她的」用 hers，不用 her' : '「他的」用 his，him 是「他」，不是「他的」'}。`);
  }])),
  S('enough', 'grammar', ['Ad-IV-1', 'D-IV-3'], '太……，夠不夠：too 和 enough', G([(r) => {
    const [n, zh, v, age] = r.of([['drive the cart', '駕馬車', 'drive', 16], ['join the race', '參加賽跑', 'join', 12], ['climb the tower', '爬上高塔', 'climb', 10], ['ride the big horse', '騎大馬', 'ride', 14]] as const), [p] = folk(r, 1), a = r.n(age - 5, age + 6), ok = a >= age;
    return a < 7 || !v ? null : draft(r, `You must be ${age} or older to ${n}. ${p} is ${a}.\n哪一句說對了？`, ok ? `${p} is old enough to ${n}.` : `${p} is too young to ${n}.`, [ok ? `${p} is too young to ${n}.` : `${p} is old enough to ${n}.`, `${p} is too old to ${n}.`, `${p} is not old enough to ${n}.`].filter((x) => ok || !x.includes('not old')).concat(ok ? [] : [`${p} is old and can ${n}.`]), `要滿 ${age} 歲才能${zh}，${p} 是 ${a} 歲，${ok ? '已經夠大，用 old enough to' : '還太小，用 too young to'}。too……to 是「太……，所以不能」。`);
  }], [(r) => {
    const s = r.of(PEOPLE), [adj, zh] = r.of([['strong', '強壯'], ['tall', '高'], ['brave', '勇敢'], ['old', '大'], ['fast', '快']] as const), a = r.of(DEEDS), be = BE[s.n];
    return draft(r, `「夠${zh}」的說法，哪一句的順序和寫法正確？`, `${s.en} ${be} ${adj} enough to ${act(a, 'v')}.`, [`${s.en} ${be} enough ${adj} to ${act(a, 'v')}.`, `${s.en} ${be} ${adj} enough ${act(a, 'v')}.`, `${s.en} ${be} ${adj} to enough ${act(a, 'v')}.`], `enough 要放在形容詞 ${adj} 的後面，再用 to 接動詞原形。中文說「夠${zh}」，英文的順序剛好相反。`);
  }], [(r) => {
    const [p] = folk(r, 1), [box, z] = r.of([['box', '箱子'], ['bag', '袋子'], ['stone', '石頭'], ['chair', '椅子']] as const), can = r.n(15, 40), w = r.n(10, 50), ok = w <= can;
    return Math.abs(w - can) < 2 ? null : draft(r, `${p} can carry ${can} kilograms. The ${box} is ${w} kilograms.\n哪一句說對了？`, ok ? `The ${box} is light enough for ${p} to carry.` : `The ${box} is too heavy for ${p} to carry.`, [ok ? `The ${box} is too heavy for ${p} to carry.` : `The ${box} is light enough for ${p} to carry.`, `The ${box} is too light for ${p} to carry.`, ok ? `${p} is not strong enough to carry the ${box}.` : `${p} is strong enough to carry the ${box}.`], `${p} 搬得動 ${can} 公斤，${z}重 ${w} 公斤，${ok ? '搬得動，用 light enough' : '搬不動，用 too heavy'}。too heavy to carry 就是「太重，搬不動」。`);
  }])),
  S('give', 'grammar', ['Ad-IV-1', 'B-IV-5'], '給誰什麼：授與動詞', G([(r) => {
    const [p, q] = folk(r, 2), [v, zh, to] = r.of([['gave', '送了', 'to'], ['sent', '寄了', 'to'], ['lent', '借了', 'to'], ['bought', '買了', 'for'], ['made', '做了', 'for']] as const), [n, nz] = r.of<readonly [string, string]>(v === 'made' ? [['a cake', '一個蛋糕'], ['a kite', '一個風箏'], ['a basket', '一個籃子']] : [['a book', '一本書'], ['a map', '一張地圖'], ['a scarf', '一條圍巾']]);
    return draft(r, `${p} ${v} ${n} ___ ${q}.（${p} ${zh}${nz}給 ${q}。）`, to, ['to', 'for', 'at', 'with'], `${v} 是「${zh}」，把收到的人放到後面，要用 ${to}。give、send、show、lend 用 to；buy、make 是「為了某人」去買、去做，用 for。`);
  }], [(r) => {
    const [p, q] = folk(r, 2), [v, to] = r.of([['gave', 'to'], ['sent', 'to'], ['showed', 'to'], ['lent', 'to'], ['bought', 'for'], ['made', 'for']] as const), n = r.of(v === 'made' ? ['a cake', 'a kite', 'a basket'] : ['a book', 'a map', 'a picture', 'an umbrella']);
    return draft(r, `${p} ${v} ${q} ${n}.\n哪一句的意思一樣，寫法也正確？`, `${p} ${v} ${n} ${to} ${q}.`, [`${q} ${v} ${n} ${to} ${p}.`, `${p} ${v} ${n} ${q}.`, `${p} ${v} ${q} ${to} ${n}.`], `動詞後面先放人、再放東西，中間不用介系詞；先放東西、再放人，中間要有 ${to}。做這件事的人是 ${p}，不能對調。`);
  }], [(r) => {
    const [a, b, c, d] = folk(r, 4) as [string, string, string, string], n = r.of(['hat', 'map', 'ring', 'book', 'sword', 'scarf']), t = r.n(0, 2), l = [b, c, d];
    return draft(r, `${a} gave ${b} a ${n}. ${b} lent it to ${c}. Then ${c} showed it to ${d}, and ${d} took it home.\n${['Who got it from ' + a + '?', 'Who borrowed it from ' + b + '?', 'Who has it now?'][t]}`, l[t]!, [a, b, c, d], `順序是 ${a} 給 ${b}，${b} 借給 ${c}，${c} 拿給 ${d} 看，最後 ${d} 帶回家。gave ${b} a ${n} 是「給 ${b} 一個東西」，${b} 是收到的人。答案是 ${l[t]}。`);
  }])),
  S('sense', 'grammar', ['Ad-IV-1'], '看起來、聽起來：感官動詞', G([(r) => {
    const [s, sz, v, vz, adj, , az] = r.of(SENSE), forms = [['looks', '看起來'], ['sounds', '聽起來'], ['smells', '聞起來'], ['tastes', '吃起來、喝起來'], ['feels', '摸起來']] as const, like = r.n(0, 2) === 0, [t, tz, u, uz, n, nz] = r.of(SAME_AS), w = like ? u : v, very = r.n(0, 1) === 1;
    return draft(r, like ? `${t} ___ like ${n}.（${tz}${uz}像${nz}。）` : `${s} ___ ${very ? 'very ' : ''}${adj}.（${sz}${vz}${very ? '非常' : '很'}${az}。）`, w, forms.map((x) => x[0]), `「${like ? uz : vz}」用 ${w}。${forms.filter((x) => x[0] !== w).map((x) => `${x[0]} 是「${x[1]}」`).join('，')}。`);
  }], [(r) => {
    const [s, sz, v, vz, adj, adv, az] = r.of(SENSE), t = r.of(['very', 'really', 'so', 'a little']), tz = { very: '很', really: '真的很', so: '好', 'a little': '有一點' }[t]!;
    return draft(r, `${s} ${v} ${t} ___.（${sz}${vz}${tz}${az}。）`, adj, [adv, `like ${adj}`, `to be ${adv}`], `感官動詞 ${v} 後面直接接形容詞 ${adj}，不用副詞 ${adv}。like 後面要接名詞。`);
  }], [(r) => {
    const [t, tz, v, uz, n, nz] = r.of(SAME_AS), base = v.replace(/s$/, ''), k = r.n(0, 2) === 0, [s, sz, w, vz, adj, adv, az] = r.of(SENSE), [very, vzh] = r.of([['very', '非常'], ['a little', '有一點']] as const);
    return k ? draft(r, `「${tz}${uz}像${nz}。」英文怎麼說？`, `${t} ${v} like ${n}.`, [`${t} ${v} ${n}.`, `${t} is ${base} like ${n}.`, `${t} ${v} likes ${n}.`], `「像」某樣東西，用 ${v} like 加名詞。沒有 like 就少了「像」；前面也不能再加 is。`)
      : draft(r, `「${sz}${vz}${vzh}${az}。」英文怎麼說？`, `${s} ${w} ${very} ${adj}.`, [`${s} ${w} ${very} ${adv}.`, `${s} is ${w.replace(/s$/, '')} ${very} ${adj}.`, `${s} ${w} like ${very} ${adj}.`], `${w} 後面直接接形容詞 ${adj}，不加 is，也不加 like。like 後面要接名詞。`);
  }])),
  S('wh', 'grammar', ['B-IV-5', 'Ad-IV-1'], '針對答案提問', G([(r) => {
    const s = r.of(ONE), k = r.n(2, 9), [n, one] = r.of([['apples', '蘋果'], ['candles', '蠟燭'], ['books', '書'], ['cups', '杯子'], ['hats', '帽子']] as const), [at, az] = r.of([['at the market', '市場'], ['in the village', '村子裡'], ['near the castle', '城堡附近']] as const), [t, tz] = r.of(AGO.filter((x) => x[0] !== 'last night')), whys = r.of(['Because it was cheap there.', 'Because it was a holiday.', 'Because friends were coming.']);
    const opts = [['How many', `${cap(say(k))}.`, `數量 ${say(k)}`], ['Where', `${cap(at)}.`, `地方 ${az}`], ['When', `${cap(t)}.`, `時間 ${tz}`], ['Why', whys, '原因'], ['Who', `${s.en} did.`, `人 ${s.zh}`]] as const, i = r.n(0, 4), [w, a, about] = opts[i]!;
    const q = [`___ ${n} did ${low(s)} buy yesterday?`, `___ did ${low(s)} buy the ${n}?`, `___ did ${low(s)} buy the ${n}?`, `___ did ${low(s)} buy the ${n}?`, `___ bought the ${n}?`][i]!;
    return one && draft(r, `A: ${q}\nB: ${a}`, w, opts.map((x) => x[0]), `B 回答的是${about}，所以要用 ${w} 來問。Where 問地方，When 問時間，Why 問原因，Who 問人，How many 問數量。`);
  }], [(r) => {
    const s = r.of(ONE), a = r.of(DEEDS), [t] = r.of(AGO), at = r.of(['at the castle', 'in the garden', 'near the lake', 'at school', 'in the village']), k = r.n(0, 3), me = low(s);
    const qs = [`Who ${act(a, 'past')} ${t}?`, `Where did ${me} ${act(a, 'v')} ${t}?`, `When did ${me} ${act(a, 'v')} ${at}?`, `What did ${me} do ${at} ${t}?`], as = [`${s.en} did.`, `${cap(at)}.`, `${cap(t)}.`, `${cap(s.pro)} ${act(a, 'past')}.`];
    return draft(r, `${s.en} ${act(a, 'past')} ${at} ${t}.\nA: ___\nB: ${as[k]}`, qs[k]!, qs, `B 只回答了「${as[k]}」，說的是${['誰做的，用 Who 問；Who 當主詞，後面直接接過去式', '地方，用 Where 問', '時間，用 When 問', '做了什麼，用 What……do 問'][k]}。`);
  }], [(r) => {
    const s = r.of(PEOPLE.filter((p) => !['I', 'We', 'You'].includes(p.en))), a = r.of(DEEDS.filter((x) => x.past !== x.v)), k = r.n(0, 1) === 1, w = r.of(['Where', 'When', 'Why', 'How often']), [t] = r.of(AGO), me = low(s).replace(/^my /, 'your '), d = s.n === 's' ? 'does' : 'do', x = s.n === 's' ? a.s : a.v, past = w !== 'How often' && k;
    return draft(r, '哪一個問句的寫法完全正確？', past ? `${w} did ${me} ${act(a, 'v')} ${t}?` : `${w} ${d} ${me} ${act(a, 'v')}?`, past ? [`${w} did ${me} ${act(a, 'past')} ${t}?`, `${w} ${me} ${act(a, 'past')} ${t}?`, `${w} ${d} ${me} ${act(a, 'v')} ${t}?`] : [`${w} ${me} ${x === a.v ? a.v : x} ${a.rest}?`, `${w} ${d === 'do' ? 'does' : 'do'} ${me} ${act(a, 'v')}?`, `${w} ${d} ${me} ${act(a, 'past')}?`], `疑問詞後面先接 ${past ? 'did' : d}，再接主詞，最後是動詞原形 ${a.v}。${past ? '時間是過去，過去的意思已經由 did 表示' : `主詞 ${me} 用 ${d}`}。`);
  }])),
  S('fact', 'reading', ['D-IV-4', 'Ae-IV-7'], '事實與意見', G([(r) => {
    const [t, ...rest] = r.mix(TOPICS), l = r.mix([r.of(t![1]), ...rest.slice(0, 3).map((x) => r.of(x[2]))]), who = folk(r, 4), k = l.findIndex((x) => t![1].includes(x)), no = l.filter((_, i) => i !== k);
    return draft(r, `${l.map((x, i) => `${who[i]}: ${x[0]}`).join('\n')}\n誰說的是事實（可以查證），不是意見？`, who[k]!, who, `「${l[k]![1]}」可以查證是真是假，是事實。其他三句「${no.map((x) => x[1]).join('」、「')}」是個人的想法，每個人的看法可能不同。`);
  }], [(r) => {
    const [t, ...rest] = r.mix(TOPICS), l = r.mix([r.of(t![2]), ...rest.slice(0, 3).map((x) => r.of(x[1]))]), who = folk(r, 4), k = l.findIndex((x) => t![2].includes(x)), no = l.filter((_, i) => i !== k);
    return draft(r, `${l.map((x, i) => `${who[i]}: ${x[0]}`).join('\n')}\n誰說的是意見（個人的想法），不是事實？`, who[k]!, who, `「${l[k]![1]}」是個人的想法，不是每個人都同意，所以是意見。其他三句「${no.map((x) => x[1]).join('」、「')}」都可以查證。`);
  }], [(r) => {
    const [t, u] = r.mix(TOPICS), o = r.of(t![2]), l = r.mix([o, ...t![1], r.of(u![1])]), k = l.indexOf(o), [p] = folk(r, 1);
    return draft(r, `${p} wrote four sentences:\n${l.map((x, i) => `${i + 1}. ${x[0]}`).join('\n')}\n哪一句是 ${p} 的意見？`, `第 ${k + 1} 句`, [1, 2, 3, 4].map((i) => `第 ${i} 句`), `第 ${k + 1} 句「${o[1]}」是個人的想法，別人可能不同意。其他三句說的都可以查證，是事實。看到 best、should、more fun 這類字，要想一想是不是意見。`);
  }])),
  S('letter', 'reading', ['Ae-IV-4', 'Ae-IV-8'], '讀懂信件', G([(r) => {
    const [t, ...rest] = r.mix(LETTERS), [p, q] = folk(r, 2);
    return draft(r, `Dear ${p},\n${r.of(t![1])}\n${q}\n這封信最主要的目的是什麼？`, t![0], rest.slice(0, 3).map((x) => x[0]), `讀完整封信，${q} 寫信是為了${t![0]}。${/邀請|謝謝|道歉|幫忙/.test(t![0]) ? '抓住問句或表達心情的句子，就能看出目的。' : '不能只看第一句，要看整封信在說什麼。'}`);
  }], [(r) => {
    const [t, ...rest] = r.mix(LETTERS), [p, q] = folk(r, 2);
    return draft(r, `Dear ${p},\n${r.of(t![1])}\n${q}\n${p} 要回信，哪一句最合適？`, r.of(t![2]), rest.slice(0, 3).map((x) => r.of(x[2])), `${q} 寫信是為了${t![0]}，回信要針對這件事。其他三句分別適合用來回答：${rest.slice(0, 3).map((x) => x[0]).join('、')}。`);
  }], [(r) => {
    const [p, q] = folk(r, 2), k = r.n(0, 3), ev = r.of([['a picnic', '野餐'], ['a birthday party', '生日派對'], ['a concert', '音樂會'], ['a chess contest', '下棋比賽']] as const), day = r.of(['Friday', 'Saturday', 'Sunday']), hour = r.of(["two o'clock", 'three thirty', "ten o'clock"]), at = r.of(['at my house', 'by the lake', 'in the old castle', 'in the village square']), bring = r.of(['some fruit', 'a blanket', 'a small gift', 'your own cup']);
    const bits = [`It is on ${day}.`, `It starts at ${hour}.`, `It will be ${at}.`, `Please bring ${bring}.`], names = ['在哪一天', '幾點開始', '在哪裡舉行', '要帶什麼'];
    return draft(r, `Dear ${p},\nWe are having ${ev[0]}, and I hope you can come. ${r.mix(bits.filter((_, i) => i !== k)).join(' ')}\n${q}\n${p} 看完信，還要再問哪一件事？`, names[k]!, names, `信裡寫了${names.filter((_, i) => i !== k).join('、')}，就是沒有寫${names[k]}。讀邀請信要確認日期、時間、地點和要準備的東西。`);
  }])),
  S('read', 'reading', ['Ae-IV-6', 'Ae-IV-8'], '讀一篇短文', READ7),
  S('lost', 'grammar', ['Ad-IV-1'], '少了什麼', LOST7),
];
