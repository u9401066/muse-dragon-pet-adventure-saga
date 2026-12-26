/** 英語的讀懂題：招牌、便條（三年級），短文、告示與時刻表、接下一句話（五年級）。情境都在三燈港和船上 */
import { draft, G, other, type Makes } from './englishgen-core.ts';
import { DAYS, digits, names, oclock, say } from './englishgen-words.ts';
import type { Draft, Make, Rng } from './mathgen-core.ts';

/** 英文、中文 */
type Pair = readonly [string, string];
export const pairs = (text: string): Pair[] => text.split(',').map((s) => s.trim().split('=') as [string, string]);

// ── 招牌與標示 ─────────────────────────────

/** 招牌、意思、掛在哪裡、看懂的人不會做的事；最後一欄有同一個字的招牌意思太近，不放在同一題 */
const SIGNS: readonly (readonly [string, string, readonly [string, string], string | null, string])[] = [
  ['No Fishing', '這裡不可以釣魚', ['碼頭', '船尾'], '在這裡釣魚', 'fish'], ['No Swimming', '這裡不可以游泳', ['碼頭', '燈塔下的海邊'], '在這裡游泳', 'swim'],
  ['No Running', '這裡不可以跑', ['甲板上', '船艙的走道'], '在這裡跑來跑去', 'walk'], ['No Food or Drinks', '這裡不可以吃東西、喝東西', ['海圖室', '港口的書店'], '在這裡吃蛋糕', 'eat'],
  ['Hot! Do Not Touch', '這裡很燙，不可以摸', ['船上的爐子旁邊', '燈塔的大燈旁邊'], '伸手去摸', 'touch'], ['Quiet, Please', '請保持安靜', ['學堂的讀書室', '船長的房門口'], '在這裡大聲唱歌', 'quiet walk'],
  ['Wash Your Hands', '請先洗手', ['船上的廚房門口', '旅店的餐桌旁邊'], '手髒髒的，也沒有去洗', 'wash'], ['Close the Door', '請把門關上', ['冰庫門口', '麵粉倉庫門口'], '走進去以後，讓門一直開著', 'close'],
  ['Do Not Open', '不可以打開', ['貨艙的箱子上', '寄放的木桶上'], '把蓋子打開來看', 'close'], ['Take Off Your Shoes', '請脫鞋', ['旅店的房間門口', '補帆的房間門口'], '穿著鞋子走進去', 'shoes'],
  ['Wet Paint', '油漆還沒乾', ['碼頭的長椅上', '剛漆好的小船上'], '一屁股坐上去', 'touch'], ['Sorry, We Are Closed', '現在沒有開門', ['麵包店門口', '魚市場門口'], null, 'open'],
  ['For Sale', '這個東西要賣', ['一艘小船上', '一輛舊推車上'], null, 'sale'], ['One at a Time', '一次只能過一個人', ['上船的木板旁邊', '燈塔的窄樓梯口'], '三個人一起擠過去', 'one'],
  ['Do Not Feed the Birds', '不可以餵鳥', ['碼頭', '港口的廣場'], '拿麵包餵鳥', 'birds'], ['Put Trash Here', '垃圾要丟在這裡', ['港口的大桶子上', '甲板的桶子上'], null, 'trash'],
  ['Do Not Drink the Water', '這裡的水不可以喝', ['船上的水桶旁邊', '港口的水池旁邊'], '喝這裡的水', 'eat'], ['No Dogs', '不可以帶狗進來', ['麵包店門口', '魚市場門口'], '帶狗走進去', 'dogs'],
  ['Watch Your Head', '小心，不要撞到頭', ['船艙的矮門上', '燈塔的矮門上'], null, 'head'], ['Wet Floor', '地板溼溼的，走路要小心', ['剛洗過的甲板上', '魚市場'], null, 'walk'],
  ['Turn Off the Lights', '請把燈關掉', ['倉庫門口', '學堂的教室門口'], '讓燈一直亮著，就走了', 'light'], ['Line Up Here', '請在這裡排隊', ['賣船票的窗口', '麵包店門口'], '不排隊，擠到最前面', 'one'],
  ['No Climbing', '不可以爬上去', ['船桅旁邊', '燈塔外面的牆上'], '往上面爬', 'climb'], ['Write Your Name Here', '請在這裡寫名字', ['上船報到的桌子上', '學堂簽到的桌子上'], null, 'name'],
];
type Sign = (typeof SIGNS)[number];
const others = (r: Rng, s: Sign, pool: readonly Sign[]): Sign[] => { const out = [s]; for (const x of r.mix(pool)) if (out.length < 4 && out.every((y) => !y[4].split(' ').some((k) => x[4].split(' ').includes(k)))) out.push(x); return out.slice(1); };
const signNote = (s: Sign, rest: readonly Sign[]): string => `「${s[0]}」的意思是「${s[1]}」。${rest.map((x) => `「${x[0]}」是「${x[1]}」`).join('，')}。`;
export const SIGN3: Makes = G([(r) => {
  const s = r.of(SIGNS), rest = others(r, s, SIGNS);
  return draft(r, `${r.of(s[2])}有一塊牌子，寫著：\n${s[0]}\n這塊牌子是什麼意思？`, s[1], rest.map((x) => x[1]), signNote(s, rest));
}], [(r) => {
  const s = r.of(SIGNS), rest = others(r, s, SIGNS);
  return draft(r, `${r.of(s[2])}要掛一塊牌子，告訴大家「${s[1]}」。要掛哪一塊？`, s[0], rest.map((x) => x[0]), signNote(s, rest));
}], [(r) => {
  const pool = SIGNS.filter((x) => x[3]), s = r.of(pool), rest = others(r, s, pool);
  return draft(r, `${r.of(s[2])}有一塊牌子，寫著：\n${s[0]}\n${r.of(['看懂牌子的人，不會做哪一件事？', '哪一件事沒有照著牌子做？'])}`, s[3]!, rest.map((x) => x[3]!), `「${s[0]}」的意思是「${s[1]}」，所以不可以「${s[3]}」。別的事也許也不好，但這塊牌子沒有說。`);
}]);

// ── 便條與短文：讀一段，問一件事 ─────────────────────────

/**
 * 一段英文和它的中文，{a}{b} 是會換的字，也是要問的兩件事，所以永遠不同；{c} 只是換花樣。
 * 難度 1 只有一個選項在文章裡出現；難度 2 兩個都出現，要看清楚是誰的；難度 3 是合起來說的一句話，或由內容推想。
 */
interface Text {
  en: string; zh: string; a: readonly Pair[]; b?: readonly Pair[]; c?: readonly Pair[];
  /** 問 a 的句子、問 b 的句子、把兩件事合起來說的句子 */
  ask: readonly [string, string, string];
  /** 推想題：問題、答案、三個沒有根據的說法、英文線索 */
  guess?: readonly [string, string, string, string, string, string];
}
/** 拆成一句一句；開頭的稱呼不算 */
const sentences = (en: string): string[] => en.replace(/^[\w ]+,\n/, '').replace(/\n/g, ' ').match(/(?:"[^"]*"|[^".!?])+[.!?]?/g)!.map((s) => s.trim());
export function reading(list: readonly Text[], called: string): Makes {
  const open = (r: Rng) => {
    const t = r.of(list), pool = [...t.a, ...(t.b ?? []).filter((x) => !t.a.some((y) => y[0] === x[0]))], a = r.of(t.a), b = other(r, (t.b ?? t.a).filter((x) => x[0] !== a[0])), c = t.c ? r.of(t.c) : (['', ''] as const);
    const put = (text: string, i: 0 | 1, x: Pair = a, y: Pair = b) => text.replaceAll('{a}', x[i]).replaceAll('{b}', y[i]).replaceAll('{c}', c[i]);
    return { t, a, b, pool: pool.filter((x) => x !== a && x !== b), put, en: put(t.en, 0), whole: `整段${called}的意思是：「${put(t.zh, 1).replaceAll('「', '『').replaceAll('」', '』')}」` };
  };
  const line = (en: string, clue: string): string => `「${sentences(en).find((s) => s.includes(clue))!}」`;
  const one = (level: 1 | 2): Make => (r) => {
    const { t, a, b, pool, en, whole } = open(r), k = r.n(0, 1) as 0 | 1, [x, y] = k ? [b, a] : [a, b], at = sentences(t.en).find((s) => s.includes(k ? '{b}' : '{a}'))!, clue = at.replace('{a}', a[0]).replace('{b}', b[0]);
    const rest = r.mix(pool.map((p) => p[1]));
    return draft(r, `${en}\n${t.ask[k]}`, x[1], level === 1 ? rest.slice(0, 3) : [y[1], ...rest.slice(0, 2)], `線索在${line(en, clue.split(/\{c\}/)[0]!)}這一句。${level === 2 ? `「${y[1]}」是另一件事，要看清楚說的是誰、是什麼。` : ''}${whole}`);
  };
  const both: Make = (r) => {
    const { t, a, b, pool, put, en, whole } = open(r), x = r.of(pool), z = put(t.ask[2], 1);
    return draft(r, `${en}\n哪一句和${called}寫的一樣？`, z, [put(t.ask[2], 1, b, a), put(t.ask[2], 1, a, x), put(t.ask[2], 1, x, b)], `${called}裡寫到 ${a[0]}，也寫到 ${b[0]}，兩件事都要對，也不能對調。${whole}`);
  };
  const why: Make = (r) => { const { t, en, whole } = open(r), g = t.guess!; return draft(r, `${en}\n${g[0]}`, g[1], g.slice(2, 5), `線索在${line(en, g[5])}這一句。其他的說法，${called}裡都沒有寫。${whole}`); };
  return G([one(1)], [one(2)], list.every((t) => t.guess) ? [both, why] : [both]);
}
const PLACE = pairs('on the table=在桌子上,under the bed=在床底下,in the box=在箱子裡,by the door=在門旁邊,in the bag=在袋子裡,on the chair=在椅子上');
const COLOR = pairs('red=紅色,blue=藍色,yellow=黃色,green=綠色,white=白色,black=黑色');
const COUNT = pairs('two=2,three=3,four=4,five=5,six=6,seven=7');
export const NOTE3: Makes = reading([
  { en: 'Ben,\nYour hat is {a}. My hat is {b}. Please bring my hat.\nDad', zh: 'Ben，你的帽子{a}。我的帽子{b}。請把我的帽子帶來。爸爸', a: PLACE, ask: ['Ben 的帽子在哪裡？', '爸爸的帽子在哪裡？', 'Ben 的帽子{a}，爸爸的帽子{b}。'] },
  { en: "Nina,\nThe {a} boat is old. Don't use it. Use the {b} boat.\nMom", zh: 'Nina，{a}的船舊了，不要用。用{b}的船。媽媽', a: COLOR, ask: ['舊了、不能用的船是什麼顏色？', 'Nina 要用什麼顏色的船？', '{a}的船不能用，要用{b}的船。'] },
  { en: 'Emma,\nThe {a} is hot. Please wait. Eat the {b} first.\nMom', zh: 'Emma，{a}很燙，請等一下。先吃{b}。媽媽', a: pairs('corn=玉米,rice=飯,bread=麵包,cake=蛋糕,fish=魚'), ask: ['哪一樣東西很燙，要等一下？', 'Emma 可以先吃什麼？', '{a}很燙，先吃{b}。'] },
  { en: 'Peter,\nPlease come to the boat at {a}. We go home at {b}. Bring a {c}.\nHans', zh: 'Peter，請你{a}到船上來。我們{b}回家。帶一{c}來。Hans', a: pairs('one=一點,two=兩點,three=三點'), b: pairs('four=四點,five=五點,six=六點'), c: pairs('hat=頂帽子,cup=個杯子,bag=個袋子,ball=顆球'), ask: ['Peter 幾點要到船上？', '他們幾點回家？', '{a}到船上，{b}回家。'] },
  { en: 'It is my birthday today. I am {a}. My brother is {b}. Come and eat cake!\nKate', zh: '今天是我的生日。我{a}，我弟弟{b}。來吃蛋糕吧！Kate', a: pairs('nine=九歲,ten=十歲,eleven=十一歲'), b: pairs('six=六歲,seven=七歲,eight=八歲'), ask: ['Kate 幾歲？', 'Kate 的弟弟幾歲？', 'Kate {a}，弟弟{b}。'] },
  { en: 'Gavin,\nPlease buy {a} eggs and {b} fish. The money is {c}.\nMom', zh: 'Gavin，請買 {a} 顆蛋和 {b} 條魚。錢{c}。媽媽', a: COUNT, c: PLACE, ask: ['要買幾顆蛋？', '要買幾條魚？', '要買 {a} 顆蛋、{b} 條魚。'] },
  { en: 'Joan,\nMy cat is {a}. My dog is {b}. Please give them some water.\nAllen', zh: 'Joan，我的貓是{a}的，我的狗是{b}的。請給牠們一些水。Allen', a: pairs('black=黑色,white=白色,brown=咖啡色,yellow=黃色,gray=灰色'), ask: ['Allen 的貓是什麼顏色？', 'Allen 的狗是什麼顏色？', '貓是{a}的，狗是{b}的。'] },
  { en: 'Dad,\nI am at the {a}. Mom is at the {b}. Dinner is {c}.\nHelen', zh: '爸爸，我在{a}，媽媽在{b}。晚餐{c}。Helen', a: pairs('park=公園,library=圖書館,farm=農場,shop=商店,beach=海邊'), c: pairs('on the table=在桌子上,in the kitchen=在廚房裡,in the pot=在鍋子裡'), ask: ['Helen 在哪裡？', '媽媽在哪裡？', 'Helen 在{a}，媽媽在{b}。'] },
  { en: "Allen,\nPlease wash the {a}. Don't touch the {b}. Thank you!\nMom", zh: 'Allen，請洗{a}，不要碰{b}。謝謝！媽媽', a: pairs('cups=杯子,plates=盤子,bowls=碗,spoons=湯匙,forks=叉子'), ask: ['Allen 要洗什麼？', 'Allen 不可以碰什麼？', '要洗{a}，不要碰{b}。'] },
  { en: 'Hans,\nThank you for the {a}. They are good. These {b} are for you.\nNina', zh: 'Hans，謝謝你送的{a}，很好吃。這些{b}送給你。Nina', a: pairs('apples=蘋果,bananas=香蕉,oranges=柳橙,cookies=餅乾,peaches=桃子,mangoes=芒果'), ask: ['Hans 送了什麼給 Nina？', 'Nina 要送什麼給 Hans？', 'Hans 送了{a}，Nina 要送{b}。'] },
  { en: "Kate,\nI can fish on {a}. I can't fish on {b}. Can you come?\nPeter", zh: 'Kate，我{a}可以釣魚，{b}不行。你可以來嗎？Peter', a: DAYS.map((d, i) => [d, `星期${'日一二三四五六'[i]}`] as const), ask: ['Peter 哪一天可以釣魚？', 'Peter 哪一天不能釣魚？', 'Peter {a}可以釣魚，{b}不行。'] },
  { en: "Class,\nLet's draw on the boat today. Bring your {a}. Don't bring your {b}.\nMiss Lee", zh: '各位同學，今天我們到船上畫圖吧。帶{a}來，不要帶{b}。李老師', a: pairs('pencil=鉛筆,ruler=尺,notebook=筆記本,eraser=橡皮擦,book=書'), ask: ['今天要帶什麼？', '今天不要帶什麼？', '要帶{a}，不要帶{b}。'] },
  { en: 'Joan,\nThe key is {a}. Open the door and come in. Your lunch is {b}.\nDad', zh: 'Joan，鑰匙{a}。把門打開，進來吧。你的午餐{b}。爸爸', a: pairs('by the door=在門旁邊,under the chair=在椅子底下,behind the box=在箱子後面,in the red bag=在紅色袋子裡'), b: pairs('on the table=在桌子上,in the kitchen=在廚房裡,in the pot=在鍋子裡'), ask: ['鑰匙在哪裡？', 'Joan 的午餐在哪裡？', '鑰匙{a}，午餐{b}。'] },
  { en: 'Emma,\n{a} can cook. {b} can swim. Please ask them for help.\nHans', zh: 'Emma，{a} 會煮飯，{b} 會游泳。請找他們幫忙。Hans', a: ['Ben', 'Nina', 'Allen', 'Kate', 'Peter', 'Helen'].map((n) => [n, n] as const), ask: ['誰會煮飯？', '誰會游泳？', '{a} 會煮飯，{b} 會游泳。'] },
], '便條');

const LOST_THING = pairs('hat=帽子,glove=手套,umbrella=雨傘,scarf=圍巾,watch=手錶,wallet=皮夾');
const WEATHER = pairs('sunny=出太陽,cloudy=陰陰的,rainy=下雨,windy=風很大,foggy=起霧');
const BIG = pairs('two=2 隻,three=3 隻,five=5 隻,six=6 隻,eight=8 隻');
export const PASSAGE5: Makes = reading([
  { en: 'Last Saturday my father and I went fishing on a small boat. In the morning it was {a}, but in the afternoon it was {b}. We caught only {c} fish, and we put the smallest one back into the sea. My father was tired, but he smiled all the way home.', zh: '上星期六，我和爸爸坐小船去釣魚。早上{a}，下午卻{b}。我們只釣到 {c} 條魚，還把最小的放回海裡。爸爸很累，可是回家的路上一直在笑。', a: WEATHER, c: pairs('three=3,four=4,five=5'), ask: ['那天早上的天氣怎麼樣？', '那天下午的天氣怎麼樣？', '早上{a}，下午{b}。'], guess: ['爸爸這一天過得怎麼樣？', '雖然累，但是很開心', '魚太少，所以很生氣', '覺得害怕，不想再出海', '身體不舒服，很早就回家', 'he smiled'] },
  { en: 'A gray cat lives in our harbor. Every morning it sits in front of the {a} and waits for the fishing boats. At noon it sleeps behind the {b}. When it rains, the baker opens his door and lets the cat in. The cat has no owner, but everybody gives it food.', zh: '我們港口住著一隻灰貓。每天早上，牠坐在{a}前面等漁船。中午牠在{b}後面睡覺。下雨的時候，麵包師傅會開門讓貓進去。這隻貓沒有主人，可是大家都會餵牠。', a: pairs('fish shop=魚店,post office=郵局,library=圖書館,clock tower=鐘塔,hotel=旅館'), ask: ['早上，貓在哪裡等漁船？', '中午，貓在哪裡睡覺？', '貓早上在{a}前面，中午在{b}後面。'], guess: ['港口的人對這隻貓怎麼樣？', '大家都會照顧牠', '大家都很怕牠', '大家都想把牠趕走', '大家都不知道牠住在這裡', 'gives it food'] },
  { en: 'My uncle is a cook on a ship. He gets up at {a} and makes breakfast for thirty people. Then he washes the big pots. He starts to make lunch at {b}. He puts {c} in his soup, and everyone always asks for more. He is tired at night, but he loves his job.', zh: '我叔叔是船上的廚師。他{a}起床，幫三十個人做早餐，再把大鍋子洗乾淨。他{b}開始做午餐。他在湯裡放{c}，大家總是再來一碗。晚上他很累，可是他很愛這份工作。', a: pairs("four o'clock=四點,five o'clock=五點,six o'clock=六點"), b: pairs("nine o'clock=九點,ten o'clock=十點,eleven o'clock=十一點"), c: pairs('onions=洋蔥,potatoes=馬鈴薯,carrots=紅蘿蔔,tomatoes=番茄'), ask: ['叔叔幾點起床？', '叔叔幾點開始做午餐？', '叔叔{a}起床，{b}開始做午餐。'], guess: ['大家為什麼總是再來一碗？', '因為他煮的湯很好喝', '因為湯還是冷的', '因為他沒有做早餐', '因為船上的鍋子太小', 'asks for more'] },
  { en: 'I lost my {a} on the ferry yesterday. I looked under every seat, but I only found an old {b}. Then a sailor came up to me. "Is this yours?" he asked. He was holding my {a}! I thanked him three times. Then I gave him the old {b}, because it was his.', zh: '昨天我在渡船上弄丟了{a}。我找遍每個座位底下，只找到一個舊的{b}。後來有個水手走過來問：「這是你的嗎？」他手上拿的正是我的{a}！我謝了他三次，再把舊{b}給他，因為那是他的。', a: LOST_THING, ask: ['寫這段話的人弄丟了什麼？', '他在座位底下找到什麼？', '他弄丟了{a}，找到舊的{b}。'], guess: ['他為什麼一直謝謝水手？', '因為水手撿到他弄丟的東西', '因為水手送他一張船票', '因為水手教他怎麼開船', '因為水手帶他去吃午餐', 'He was holding my'] },
  { en: 'My sister and I painted our boat yesterday. She wanted {a}, but I wanted {b}. We asked our mother, and she laughed. "A boat has two sides," she said. Now one side is {a}, and the other side is {b}. Some people in the harbor think we have two boats!', zh: '昨天我和姊姊幫我們的船刷油漆。她想要{a}，我想要{b}。我們去問媽媽，她笑著說：「船有兩邊啊。」現在船的一邊是{a}，另一邊是{b}。港口有些人以為我們有兩艘船！', a: COLOR, ask: ['姊姊想把船漆成什麼顏色？', '寫這段話的人想要什麼顏色？', '姊姊想要{a}，寫的人想要{b}。'], guess: ['為什麼有人以為他們有兩艘船？', '因為船的兩邊顏色不一樣', '因為他們剛買了一艘新船', '因為媽媽也有一艘船', '因為船的名字改掉了', 'the other side is'] },
  { en: 'Our class visited the lighthouse on {a}. A sign said "Many Stairs," so I counted them. There were ninety-six! From the top, the boats looked like small toys. The keeper told us to come again on {b}, because it is also open at night then.', zh: '我們班{a}去參觀燈塔。牌子上只寫「很多階梯」，所以我自己數，有九十六階！從塔頂看，船就像小玩具。看守燈塔的人叫我們{b}再來，因為那天晚上也有開放。', a: DAYS.map((d, i) => [d, `星期${'日一二三四五六'[i]}`] as const), ask: ['他們班星期幾去參觀燈塔？', '看守燈塔的人叫他們星期幾再來？', '他們{a}去參觀，{b}可以再來。'], guess: ['他怎麼知道樓梯有幾階？', '他自己一階一階數的', '牌子上寫了有幾階', '看守燈塔的人說的', '老師上課時教過', 'I counted them'] },
  { en: 'There was a big storm last night. The wind was so loud that we could not sleep. We sat in the kitchen, and Grandpa told us funny stories. In the morning the sky was blue again. But my {a} was up in a tree, and my brother\'s {b} was on the roof!', zh: '昨天晚上有暴風雨。風聲好大，我們都睡不著，就坐在廚房裡聽爺爺說好笑的故事。早上天空又變藍了。可是我的{a}在樹上，弟弟的{b}在屋頂上！', a: pairs('hat=帽子,shirt=襯衫,towel=毛巾,scarf=圍巾,kite=風箏'), ask: ['早上，樹上有什麼東西？', '早上，屋頂上有什麼東西？', '{a}在樹上，{b}在屋頂上。'], guess: ['東西為什麼會跑到樹上和屋頂上？', '被晚上的大風吹上去的', '爺爺半夜放上去的', '弟弟早上丟上去的', '小鳥叼上去的', 'The wind was so loud'] },
  { en: 'In summer Grandma sells {a} at the harbor market, and in winter she sells {b}. I carry the baskets for her every Sunday. Last week a little boy stood there for a long time. He had no money. Grandma smiled, filled a bag with food, and put it in his hands.', zh: '夏天，奶奶在港口的市場賣{a}；冬天，她賣{b}。每個星期天，我都幫她提籃子。上星期有個小男孩站了很久，他沒有錢。奶奶笑一笑，裝了一袋吃的，放到他手上。', a: pairs('peaches=桃子,corn=玉米,bread=麵包,dumplings=水餃,noodles=麵,fish=魚'), ask: ['奶奶夏天賣什麼？', '奶奶冬天賣什麼？', '奶奶夏天賣{a}，冬天賣{b}。'], guess: ['奶奶對小男孩怎麼樣？', '送他東西吃，沒有收錢', '叫他明天帶錢來買', '請他幫忙提籃子', '叫他趕快回家', 'filled a bag with food'] },
  { en: 'When I was {a}, I was scared of the sea. My friends jumped into the water, but I only watched them. Then my aunt taught me to swim. We practiced every morning before breakfast. When I was {b}, I swam all the way to the red boat. Now I teach my little cousin.', zh: '我{a}的時候很怕海。朋友都跳進水裡，我只在旁邊看。後來阿姨教我游泳，我們每天早餐前都練習。我{b}的時候，一路游到了紅色的船那裡。現在換我教小表弟。', a: pairs('six=六歲,seven=七歲,eight=八歲'), b: pairs('nine=九歲,ten=十歲,eleven=十一歲'), ask: ['寫這段話的人幾歲時還很怕海？', '他幾歲時游到了紅色的船？', '他{a}時怕海，{b}時游到紅色的船。'], guess: ['現在他怎麼樣了？', '會游泳，還教別人游', '還是很怕海，不敢下水', '還在等阿姨教他', '不喜歡海，搬到山上去了', 'Now I teach'] },
  { en: 'Dear Mom,\nI am on the ship now. I saw {a} dolphins this morning and {b} after lunch. The captain let me hold the wheel for ten minutes! My bed is small, and it moves all night, but I sleep very well. I have so many stories for you.\nLove, Gavin', zh: '親愛的媽媽：我已經上船了。今天早上我看到 {a}海豚，午餐後看到 {b}。船長讓我握了十分鐘的舵！我的床很小，整晚搖來搖去，可是我睡得很好。我有好多故事要告訴你。愛你的 Gavin', a: BIG, ask: ['Gavin 早上看到幾隻海豚？', 'Gavin 午餐後看到幾隻海豚？', '早上看到 {a}，午餐後看到 {b}。'], guess: ['Gavin 在船上過得怎麼樣？', '過得很好，有好多事想說', '每天晚上都睡不著', '覺得很無聊，想早點回家', '船長不准他碰船上的東西', 'I have so many stories'] },
  { en: 'The bakery in the harbor always opens at {a}. Yesterday we stood outside and waited, but it opened at {b}. The baker ran out with flour on his face. "My clock stopped last night!" he said. "I\'m so sorry." He gave everyone a cookie, so nobody was angry.', zh: '港口的麵包店總是{a}開門。昨天我們站在外面等，它卻{b}才開。麵包師傅滿臉麵粉跑出來說：「我的時鐘昨天晚上停了！真對不起。」他送每個人一片餅乾，所以沒有人生氣。', a: pairs('five thirty=五點半,six=六點,six thirty=六點半'), b: pairs('eight=八點,eight thirty=八點半,nine=九點'), ask: ['麵包店平常幾點開門？', '麵包店昨天幾點開門？', '平常{a}開門，昨天{b}才開。'], guess: ['麵包店昨天為什麼晚開門？', '因為時鐘停了', '因為麵粉用完了', '因為麵包師傅生病了', '因為沒有客人來', 'My clock stopped'] },
  { en: 'Kate is a new student in our class. She comes from a small island. She can {a} very well, but she can\'t {b}. At lunch today she sat alone, so I sat down next to her. I gave her half of my sandwich, and she smiled. After school we walked home together.', zh: 'Kate 是我們班的新同學，她從一座小島來。她很會{a}，但是不會{b}。今天午餐時她一個人坐，我就坐到她旁邊，分她半個三明治，她笑了。放學後我們一起走路回家。', a: pairs('swim=游泳,cook=煮飯,sing=唱歌,draw=畫畫,dance=跳舞,skate=溜冰'), ask: ['Kate 很會做什麼？', 'Kate 不會做什麼？', 'Kate 會{a}，不會{b}。'], guess: ['今天以後，他們兩個人可能怎麼樣？', '會變成好朋友', '會不再跟對方說話', '會搶對方的午餐', '會換到不同的學校', 'we walked home together'] },
  { en: 'There was thick fog this morning, so the ferry could not leave. Everyone in the station looked worried. Then a sailor played the {a}, and a little girl played the {b}. Soon we were all singing and laughing. When the fog was gone, nobody wanted to get on the ferry!', zh: '今天早上霧很濃，渡船開不了。車站裡的人看起來都很擔心。後來有個水手演奏{a}，有個小女孩演奏{b}，大家很快就又唱又笑。霧散了以後，竟然沒有人想上船！', a: pairs('guitar=吉他,violin=小提琴,flute=長笛,trumpet=小號,piano=鋼琴'), ask: ['水手演奏什麼樂器？', '小女孩演奏什麼樂器？', '水手演奏{a}，小女孩演奏{b}。'], guess: ['霧散了，大家為什麼不想上船？', '因為大家玩得很開心', '因為船在早上壞掉了', '因為外面開始下大雨', '因為船票都賣完了', 'singing and laughing'] },
], '短文');

// ── 告示與時刻表 ─────────────────────────────

const PLACES: readonly (readonly [string, string, string, string])[] = [
  ['The Lighthouse', '燈塔', 'Do not touch the big lamp.', '不可以摸大燈'], ['Shell Museum', '貝殼博物館', 'No dogs, please.', '不可以帶狗進去'], ['Harbor Museum', '港口博物館', 'Do not take pictures.', '不可以拍照'], ['The Old Ship', '老船', 'Do not climb the ropes.', '不可以爬繩子'],
  ['Sea Swimming Pool', '海水游泳池', 'No running by the water.', '不可以在水邊跑'], ['Puppet Theater', '木偶劇場', 'No food in the theater.', '不可以帶吃的進去'], ["The Captain's House", '船長的家', 'Take off your shoes at the door.', '在門口要脫鞋'], ['Harbor Boat Rides', '港口遊船', 'Do not stand up in the boat.', '不可以在船上站起來'],
];
const TABLES: readonly (readonly [string, string, (x: string) => string, (x: string) => string])[] = [
  ['Ferries from the Harbor', 'North Island,South Island,Bird Island,Whale Bay', (x) => `What time does the ferry to ${x} leave?`, (x) => `往 ${x} 的船還有多久開船？`], ['Morning on the Ship', 'Breakfast,Clean the Deck,Rope Class,Lunch', (x) => `What time does "${x}" start?`, (x) => `「${x}」還有多久開始？`],
  ['Harbor School', 'Math,Music,Art,Science', (x) => `What time does the ${x === 'Math' ? 'math' : x.toLowerCase()} class start?`, (x) => `${x} 還有多久開始上課？`], ['Harbor Festival', 'Boat Race,Cooking Show,Dance Show,Kite Show', (x) => `What time does the ${x} start?`, (x) => `${x} 還有多久開始？`],
  ['Boats Coming In', 'Red Star,Blue Whale,Little Wind,Old Tom', (x) => `What time does the ${x} come in?`, (x) => `${x} 還有多久進港？`], ['Swimming Lessons', 'Class A,Class B,Class C,Class D', (x) => `What time does ${x} start?`, (x) => `${x} 還有多久開始上課？`],
  ['Lighthouse Tours', 'Stairs Tour,Lamp Tour,Bird Tour,Star Tour', (x) => `What time does the ${x} start?`, (x) => `${x} 還有多久出發？`], ['Puppet Shows', 'The Brave Mouse,The Lost Sock,Two Kings,The Moon Boat', (x) => `What time does "${x}" start?`, (x) => `「${x}」還有多久開演？`],
];
const board = (r: Rng) => {
  const [title, zh, rule, ruleZh] = r.of(PLACES), open = r.n(8, 10) * 60, close = r.n(16, 18) * 60, off = r.n(0, 6), child = r.n(2, 9) * 5, adult = child + r.n(1, 5) * 5;
  return { zh, rule, ruleZh, open, close, off, child, adult, text: `${title}\nOpen: ${digits(open)} a.m. to ${digits(close)} p.m.\nClosed: ${DAYS[off]}s\nAdults: ${adult} coins\nChildren: ${child} coins\n${rule}` };
};
const table = (r: Rng) => {
  const [title, list, ask, zh] = r.of(TABLES), rows = title === 'Morning on the Ship' ? list.split(',') : r.mix(list.split(',')), at: number[] = [];
  for (let t = (title === 'Morning on the Ship' ? 7 * 60 : r.of([7, 8, 13]) * 60) + r.n(0, 11) * 5; at.length < 4; t += r.n(8, 14) * 5) at.push(t);
  return { rows, at, ask, zh, text: `${title}\n${rows.map((x, i) => `${x}: ${digits(at[i]!)}`).join('\n')}` };
};
const half = (t: number): string => `${digits(t)} ${t < 720 ? 'a.m.' : 'p.m.'}`;
const price = (n: number): string => `${n} coins`;
export const NOTICE5: Makes = G([(r) => {
  const { rows, at, ask, text } = table(r), i = r.n(0, 3);
  return draft(r, `${text}\n${ask(rows[i]!)}`, digits(at[i]!), at.map(digits), `在表上找到「${rows[i]}」，後面寫的時間是 ${digits(at[i]!)}。其他三個時間是別的項目，要對準同一行來看。`);
}, (r) => {
  const { zh, off, text } = board(r), rest = r.mix(DAYS.filter((_, i) => i !== off)).slice(0, 3);
  return draft(r, `${text}\n哪一天去${zh}，會沒有開門？`, DAYS[off]!, rest, `「Closed: ${DAYS[off]}s」的意思是每個星期${'日一二三四五六'[off]}休息。Closed 是「沒有開門」，Open 是「開門」。`);
}, (r) => {
  const b = board(r), rest = r.mix(PLACES.filter((p) => p[3] !== b.ruleZh)).slice(0, 3);
  return draft(r, `${b.text}\n去${b.zh}要記得什麼？`, b.ruleZh, rest.map((p) => p[3]), `最後一行「${b.rule}」的意思是「${b.ruleZh}」。其他的事，這張告示沒有寫。`);
}], [(r) => {
  const { rows, at, text } = table(r), i = r.n(1, 3), now = at[i - 1]! + r.n(1, 7) * 5;
  return draft(r, `${text}\nIt's ${oclock(now)} now. What is next?`, rows[i]!, rows, `現在是 ${digits(now)}，${rows[i - 1]}（${digits(at[i - 1]!)}）已經過了。接下來是 ${digits(at[i]!)} 的「${rows[i]}」。next 是「下一個」。`);
}, (r) => {
  const { zh, adult, child, text } = board(r), a = r.n(1, 2), c = r.n(1, 3), sum = a * adult + c * child;
  return draft(r, `${text}\n${a} 個大人和 ${c} 個小孩去${zh}，一共要多少錢？`, price(sum), [adult + child, a * child + c * adult, (a + c) * adult, (a + c) * child, sum + child, sum + adult].filter((n) => n !== sum).map(price), `Adults 是大人，一個 ${adult} coins；Children 是小孩，一個 ${child} coins。${a} × ${adult} + ${c} × ${child} = ${sum}，所以是 ${sum} coins。`);
}], [(r) => {
  const { rows, at, zh, text } = table(r), i = r.n(1, 3), wait = r.n(3, 8) * 5, now = at[i]! - wait;
  if (Math.floor(now / 60) === Math.floor(at[i]! / 60)) return null;
  const slip = Math.abs((Math.floor(at[i]! / 60) * 100 + at[i]! % 60) - (Math.floor(now / 60) * 100 + now % 60)), m = (n: number) => `${n} minutes`;
  return draft(r, `${text}\n現在是 ${digits(now)}。${zh(rows[i]!)}`, m(wait), [slip, wait + 10, wait - 5, wait + 5].filter((n) => n !== wait).slice(0, 3).map(m), `「${rows[i]}」是 ${digits(at[i]!)}。從 ${digits(now)} 到 ${digits(at[i]!)} 是 ${wait} minutes。一小時是 60 分鐘，不能直接當成 100 來減。`);
}, (r) => {
  const { zh, open, close, off, text } = board(r), day = other(r, [0, 1, 2, 3, 4, 5, 6], off), inside = r.of([open + 60, open + 30, close - 60, close - 120]), [early, late] = [open - 60 + r.of([0, 30]), close + r.of([30, 60, 90])], show = (d: number, t: number) => `${DAYS[d]}, ${half(t)}`;
  return draft(r, `${text}\n什麼時候去${zh}，剛好有開門？`, show(day, inside), [show(off, inside), show(other(r, [0, 1, 2, 3, 4, 5, 6], off), early), show(other(r, [0, 1, 2, 3, 4, 5, 6], off), late)], `星期${'日一二三四五六'[off]}（${DAYS[off]}）休息。別的日子從 ${half(open)} 開到 ${half(close)}，所以 ${show(day, inside)} 有開門。a.m. 是上午，p.m. 是下午和晚上。`);
}]);

// ── 看三句對話，選下一句 ─────────────────────────────

const talk = (r: Rng, three: readonly [string, string, string], a: string, w: readonly string[], s: string): Draft | null => draft(r, `A: ${three[0]}\nB: ${three[1]}\nA: ${three[2]}\nB: ___`, a, w, `${s}所以接「${a}」最合理。`);
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const THING = ['hat', 'coat', 'bag', 'umbrella', 'scarf', 'key', 'map'], HUES = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
export const NEXT5: Makes = G([(r) => {
  const x = r.of(['rice', 'sugar', 'salt', 'flour']), n = r.of(['Two', 'Three', 'Four']);
  return talk(r, ['Good morning! Can I help you?', `Yes. I want some ${x}.`, 'How much do you want?'], `${n} bags, please.`, [`At ${n.toLowerCase()} o'clock.`, 'On the table, please.', 'Yes, I can help you.'], '「How much do you want?」問的是要多少，要回答數量。');
}, (r) => {
  const x = r.of(THING), at = r.of(['deck', 'table', 'boat', 'chair']);
  return talk(r, [`I can't find my ${x}.`, 'When did you see it last?', `This morning. I was on the ${at === 'table' || at === 'chair' ? 'ferry' : at}.`], "Let's go and look for it there.", ["That's great! You found it.", 'It was very cheap.', `No, it isn't my ${x}.`], `「I can't find my ${x}.」是說東西找不到，A 又說了早上在哪裡。`);
}, (r) => {
  const [a, b] = r.mix(['bakery', 'library', 'post office', 'bank', 'museum', 'fish market']), n = r.of(['five', 'six', 'eight', 'ten']);
  return talk(r, [`Excuse me. Where is the ${a}?`, `It's next to the ${b}.`, 'Is it far from here?'], `No. You can walk there in ${n} minutes.`, [`Yes, he is from here.`, `It opens at ${n} o'clock.`, 'Yes, you are very fast.'], '「Is it far from here?」問的是離這裡遠不遠，要回答遠近。');
}, (r) => {
  const [x, v] = r.of([['fish soup', 'potatoes'], ['noodles', 'carrots'], ['a salad', 'tomatoes'], ['dumplings', 'cabbages']] as const), who = r.of(['Grandpa', 'my sister', 'the captain', 'my aunt']);
  return talk(r, ['What are you doing?', `I'm making ${x} for ${who}.`, 'Can I help you?'], `Sure. Please wash the ${v}.`, ['Yes, I am.', "No, you didn't.", 'I helped you yesterday.'], '「Can I help you?」是問「要我幫忙嗎？」，可以請他做一件事。');
}, (r) => {
  const n = r.of(['four', 'five']), who = r.of(['uncle', 'father', 'brother', 'grandpa']);
  return talk(r, ['You look tired today.', `Yes. I got up at ${n}.`, 'Why did you get up so early?'], `I went fishing with my ${who}.`, [`At ${n} o'clock.`, `My ${who} is over there.`, 'I go to bed at nine.'], '「Why」問的是為什麼，要說出早起的原因。');
}, (r) => {
  const x = r.of(THING), [n, m] = names(r.mix, 2);
  return talk(r, [`Is this your ${x}, ${m}?`, "No, it isn't.", 'Whose is it?'], `It's ${n}'s.`, ["It's mine.", "It's on the chair.", `It's a new ${x}.`], `「Whose is it?」問的是誰的。B 已經說不是自己的，不能再說「It's mine.」，`);
}, (r) => {
  const [x, room] = r.of([['soap', 'kitchen'], ['towel', 'bathroom']] as const), meal = r.of(['Lunch', 'Dinner', 'Breakfast']);
  return talk(r, ['Look! My hands are dirty.', `Go and wash them. ${meal} is ready.`, `OK. Where is the ${x}?`], `It's in the ${room}.`, [`It's time for ${meal.toLowerCase()}.`, 'They are very clean.', "It's black and white."], '「Where」問的是在哪裡，要回答地方。');
}], [(r) => {
  const n = r.of(['five', 'ten', 'fifteen']), [w, good] = r.of([["It's raining hard.", 'Take my umbrella and run!'], ["It's very cold and windy.", 'Take my coat and run!']] as const), by = r.of(['ferry', 'bus', 'train']);
  return talk(r, ['How is the weather now?', w, `Oh no! My ${by} leaves in ${n} minutes!`], good, ['Good. You have two hours.', "Let's sit on the beach.", `I took the ${by} last week.`], `外面天氣不好，${by} 又只剩 ${n} minutes 就要開了。`);
}, (r) => {
  const need = r.n(4, 9) * 5, more = r.n(1, 3) * 5, have = need - more, x = r.of(['ticket', 'hat', 'cake', 'map']);
  return talk(r, [`How much is this ${x}?`, `It's ${say(need)} coins.`, `Oh no! I only have ${say(have)}.`], `Then you need ${say(more)} more.`, [`Then you need ${say(need + have)} more.`, 'Then you can buy two.', `Then you have ${say(more)} left.`], `要 ${need} coins，只有 ${have}，還差 ${need} - ${have} = ${more}。`);
}, (r) => {
  const t = r.n(8, 11) * 60, d = r.n(2, 5) * 5, late = r.n(0, 1) === 1, x = r.of(['ferry', 'boat', 'train']);
  return late ? talk(r, [`When does the ${x} leave?`, `At ${oclock(t)}. What time is it now?`, `It's ${oclock(t + d)}.`], `Oh no! We missed the ${x}.`, [`Good. We still have ${say(d)} minutes.`, "Great! Let's have lunch first.", `Yes, the ${x} is new.`], `${x} 在 ${digits(t)} 開，現在已經 ${digits(t + d)}，開走了。`)
    : talk(r, [`When does the ${x} leave?`, `At ${oclock(t)}. What time is it now?`, `It's ${oclock(t - d)}.`], `Good. We still have ${say(d)} minutes.`, [`Oh no! We missed the ${x}.`, `Good. We still have ${say(60 - d)} minutes.`, `Yes, the ${x} is new.`], `${x} 在 ${digits(t)} 開，現在是 ${digits(t - d)}，還有 ${d} 分鐘。`);
}, (r) => {
  const [a, b] = r.mix(DAYS), who = r.of(['aunt', 'uncle', 'father', 'mother']), v = r.of(['swimming', 'fishing', 'jogging']);
  return talk(r, [`Do you want to go ${v} on ${a}?`, `Sorry, I can't. I have to help my ${who} that day.`, `How about ${b}?`], `${b} is fine. See you then!`, [`${a} is fine. See you then!`, `Yes, I went ${v} last ${b}.`, `My ${who} is fine, thank you.`], `B 說 ${a} 沒空，A 改問 ${b} 行不行。`);
}, (r) => {
  const x = r.of(['cat', 'dog', 'horse', 'goat', 'duck', 'rabbit']), when = r.of(['this morning', 'yesterday']);
  return talk(r, [`Did you feed the ${x} ${when}?`, 'No. I thought you fed it.', "I didn't feed it, either!"], `Poor ${x}! Let's feed it now.`, ['Thank you for feeding it.', "Good. It isn't hungry.", 'Yes, I fed it twice.'], '兩個人都說沒有餵，either 是「也沒有」，所以牠還餓著。');
}, (r) => {
  const [who, he, him] = r.of([['brother', 'He', 'him'], ['sister', 'She', 'her'], ['grandpa', 'He', 'him'], ['aunt', 'She', 'her']] as const), ill = r.of(['fever', 'toothache', 'bad cough', 'headache', 'stomachache']);
  return talk(r, [`My ${who} can't come today.`, `What's wrong with ${him}?`, `${he} has a ${ill}.`], `${he} should see a doctor.`, [`${he === 'He' ? 'She' : 'He'} should see a doctor.`, `${he} is your ${who}.`, `${he} can come today, too.`], `生病的是 ${who}，要用 ${he}。`);
}], [(r) => {
  const [a, b] = r.mix(HUES), x = r.of(['glasses', 'eggs', 'plates', 'cups']);
  return talk(r, [`The ${a} box is too heavy for me.`, 'I can help you. Let me take it.', `Thanks, but there are ${x} in it.`], "OK. Let's carry it slowly.", ['OK. I can run with it.', "Don't worry. It's empty.", `Good. The ${b} box is yours.`], `箱子裡有 ${x}，會打破，要小心慢慢搬。`);
}, (r) => {
  const [a, b, c] = names(r.mix, 3), [x, y, z] = r.of([['Monday', 'Tuesday', 'Wednesday'], ['Tuesday', 'Wednesday', 'Thursday'], ['Wednesday', 'Thursday', 'Friday']] as const), v = r.of([['cooks dinner', 'cooked'], ['cleans the deck', 'cleaned']] as const);
  return talk(r, [`Who ${v[0]} today, ${a}, ${b}, or ${c}?`, `We take turns. ${a} ${v[1]} on ${x}, and ${b} ${v[1]} on ${y}.`, `Today is ${z}.`], `So it's ${c}'s turn.`, [`So it's ${a}'s turn.`, `So it's ${b}'s turn.`, 'So nobody has to do it.'], `take turns 是「輪流」。${a} 和 ${b} 都做過了，今天輪到 ${c}。`);
}, (r) => {
  const [a, b] = r.mix(HUES), low = r.n(2, 5) * 10, high = low + r.n(2, 3) * 10, have = low + r.of([5, 10]), x = r.of(['hat', 'bag', 'scarf', 'kite']);
  return talk(r, [`How much are these ${x === 'scarf' ? 'scarves' : `${x}s`}?`, `The ${a} one is ${say(high)} coins. The ${b} one is ${say(low)}.`, `I have only ${say(have)} coins.`], `Then you can buy the ${b} one.`, [`Then you can buy the ${a} one.`, 'Then you can buy both of them.', "Then you can't buy either of them."], `有 ${have} coins，買不起 ${high} 的 ${a} one，買得起 ${low} 的 ${b} one。`);
}, (r) => {
  const x = r.of(['ferry', 'bus', 'train']), who = r.of(['uncle', 'father', 'aunt', 'brother']), t = r.of(['five', 'six', 'seven']);
  return talk(r, [`Are you coming by ${x}?`, `No. The ${x} isn't running today.`, 'Then how are you coming?'], `My ${who} is driving me.`, [`I'm coming by ${x}.`, `I'm coming at ${t}.`, `My ${who} is very well, thank you.`], `「How」在這裡問的是用什麼方法來。${x} 今天沒有開，不能再說搭 ${x}。`);
}, (r) => {
  const who = r.of(['The baby', 'Grandpa', 'The captain', 'My little sister']), [what, stop] = r.of([['sing', "We can sing outside."], ['play the drums', 'We can play outside.'], ['dance', 'We can dance outside.']] as const);
  return talk(r, [`Please don't ${what} here.`, 'Why? What is wrong?', `${who} is sleeping.`], `Oh, sorry. ${stop}`, [`Good. Let's ${what} here.`, `Oh, sorry. ${cap(what)} louder, please.`, 'Great! Everyone is awake.'], `${who} 在睡覺，不能在這裡吵。`);
}, (r) => {
  const all = r.n(4, 9), did = r.n(1, all - 2), left = all - did, page = (n: number) => `${say(n)} ${n === 1 ? 'page' : 'pages'}`;
  if (left === did) return null;
  return talk(r, ["I finished my homework. Let's go to the beach!", `Really? There are ${page(all)}.`, `Oh! I only did ${page(did)}.`], `Then you have ${page(left)} left.`, [`Then you have ${page(did)} left.`, "Good. Then let's go now.", `Then you did ${page(all)}.`], `一共 ${all} 頁，做了 ${did} 頁，還剩 ${all} - ${did} = ${left} 頁。`);
}]);
