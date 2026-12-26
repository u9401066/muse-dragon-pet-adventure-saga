/**
 * 四、六年級與國一英語的另一套判斷法：只看題幹和選項。字典、動詞變化、文法和情境都另外寫一份，
 * 不引用出題程式的資料；三、五年級已經有的讀法（englishgen-judge.ts）直接拿來用。
 */
import type { Question } from '../src/content/schema.ts';
import { ABLE, ADJ, amount, by, clock, DEEDS, DICT, FORM, gloss, group, isNum, KIND, lines, lost, many, num, phrase, pieces, plain, read, repair, RULES, SAID, short, spell, split, SPOT, table, things, translate, uncap, wrongs as older, word, type Piece, type Rule } from './englishgen-judge.ts';

/** 短文裡的字；和已經有的說法不同就停下來，免得蓋掉三、五年級的讀法 */
const said = (more: Record<string, string>): void => { for (const [en, zh] of Object.entries(more)) { if (SAID[en] && SAID[en] !== zh) throw new Error(`${en} 有兩種說法：${SAID[en]}、${zh}`); SAID[en] = zh; } };
/** 四、六年級與國一多的字：中文 → 英文，另外查字典寫的 */
const MORE_WORDS: Record<string, string> = {
  動作: '向人借=borrow,借給人=lend,選擇=choose,邀請=invite,參加=join,決定=decide,跟隨=follow,躲藏=hide,分享=share,慶祝=celebrate,完成=finish,開始=begin,到達=arrive,離開=leave,解釋=explain,保護=protect,收集=collect,打包=pack,重複=repeat,花費=spend,打破=break,希望=hope,付錢=pay,休息=rest,歸還=return,大叫=shout,觸摸=touch,數數=count,猜=guess,討厭=hate,大笑=laugh,檢查=check,儲存=save,燃燒=burn,接受=accept,拒絕=refuse,允許=allow,避免=avoid,相信=believe,比較=compare,抱怨=complain,創造=create,描述=describe,發現=discover,討論=discuss,鼓勵=encourage,失敗=fail,改善=improve,介紹=introduce,發明=invent,提到=mention,注意到=notice,提供=offer,準備=prepare,生產=produce,收到=receive,回收=recycle,減少=reduce,增加=increase,回覆=reply,解決=solve,建議=suggest,支持=support,浪費=waste,警告=warn,道歉=apologize,爭吵=argue,呼吸=breathe,控制=control,逃走=escape,想像=imagine,翻譯=translate,後悔=regret,尊重=respect,存活=survive',
  大自然: '島嶼=island,湖=lake,森林=forest,沙漠=desert,山谷=valley,瀑布=waterfall,海洋=ocean,小山丘=hill,海浪=wave,彩虹=rainbow,暴風雨=storm,颱風=typhoon,地震=earthquake,閃電=lightning,火山=volcano,田野=field,岩石=rock,沙子=sand,葉子=leaf,風=wind,冰=ice,火=fire,地球=earth',
  房子: '樓梯=stairs,屋頂=roof,牆壁=wall,地板=floor,花園=garden,陽臺=balcony,大門=gate,院子=yard,窗簾=curtain,毯子=blanket,枕頭=pillow,烤箱=oven,抽屜=drawer,鈴鐺=bell,鐵鎚=hammer,梯子=ladder,繩子=rope', 王國: '城堡=castle,國王=king,王后=queen,王子=prince,公主=princess,騎士=knight,橋=bridge,塔=tower,村莊=village,劍=sword,盾牌=shield,王冠=crown,寶藏=treasure,龍=dragon,巨人=giant,巫師=wizard,旗子=flag',
  形容: '危險的=dangerous,安全的=safe,健康的=healthy,受歡迎的=popular,好笑的=funny,幸運的=lucky,現代的=modern,古老的=ancient,寬的=wide,窄的=narrow,深的=deep,大聲的=loud,柔軟的=soft,堅硬的=hard,明亮的=bright,黑暗的=dark,擁擠的=crowded,驕傲的=proud,緊張的=nervous,舒服的=comfortable,友善的=friendly,誠實的=honest,有用的=useful,美好的=wonderful,糟糕的=terrible,奇怪的=strange,不同的=different,相同的=same,重要的=important,方便的=convenient,有錢的=rich,貧窮的=poor,活潑的=active,好奇的=curious,有自信的=confident,有創意的=creative,尷尬的=embarrassed,失望的=disappointed,負責任的=responsible,獨立的=independent,自私的=selfish,固執的=stubborn,謙虛的=humble,可能的=possible,不可能的=impossible,必要的=necessary,常見的=common,罕見的=rare,相似的=similar,珍貴的=valuable,當地的=local,外國的=foreign,沉默的=silent,新鮮的=fresh,結冰的=frozen,破掉的=broken,熟悉的=familiar,公平的=fair',
  活動: '派對=party,比賽=contest,節慶=festival,假日=holiday,野餐=picnic,音樂會=concert,遊行=parade,校外教學=field trip,賽跑=race,表演=show,婚禮=wedding,遊戲=game', 想法: '忠告=advice,經驗=experience,資訊=information,機會=chance,原因=reason,結果=result,錯誤=mistake,問題=problem,承諾=promise,祕密=secret,習慣=habit,目標=goal,知識=knowledge,環境=environment,能量=energy,文化=culture,歷史=history,傳統=tradition,語言=language,勇氣=courage,健康=health,重量=weight,高度=height,速度=speed,距離=distance,溫度=temperature,意見=opinion,事實=fact,例子=example,差別=difference,技能=skill,努力=effort,成功=success,責任=responsibility',
  怎麼樣: '突然=suddenly,終於=finally,最近=recently,很快地=quickly,安靜地=quietly,小心地=carefully,幾乎=almost,尤其=especially,很可能=probably,一起=together,在國外=abroad,永遠=forever,立刻=immediately,幸好=luckily,正好=exactly,很少=seldom,有禮貌地=politely', 人物: '顧客=customer,鄰居=neighbor,乘客=passenger,陌生人=stranger,客人=guest,領袖=leader,成員=member,觀眾=audience,志工=volunteer,觀光客=tourist,法官=judge,商人=merchant,信差=messenger,守衛=guard,探險家=explorer,發明家=inventor',
};
for (const [kind, text] of Object.entries(MORE_WORDS)) for (const [zh, en] of Object.entries(table(text))) { DICT[en] = [...(DICT[en] ?? []), zh]; (KIND[en] ??= new Set()).add(kind); }

const has = (list: string, x: string): boolean => list.split(' ').includes(x);

// ── 四年級 ────────────────────────────

/** 線索 → 一定符合的動物、說不準的動物；沒寫到的就是不符合 */
const TRAIT: [RegExp, string, string][] = [
  [/two legs/, 'bird owl penguin', ''], [/four legs/, 'rabbit elephant giraffe zebra cow turtle frog', ''], [/six legs/, 'bee butterfly ant', ''], [/no legs/, 'fish whale snail snake', ''], [/can fly/, 'bird owl bee butterfly', 'ant'], [/lives in the water/, 'fish whale', 'turtle frog bird penguin snail snake'],
  [/hard shell/, 'turtle snail', ''], [/black and white/, 'zebra penguin', 'cow rabbit bird butterfly fish whale snake'], [/gives us milk/, 'cow', ''], [/makes honey/, 'bee', ''], [/long nose/, 'elephant', 'giraffe'], [/long neck/, 'giraffe', ''], [/long ears/, 'rabbit', 'elephant'], [/green and it can jump/, 'frog', 'turtle'], [/makes a web/, 'spider', ''],
  [/beautiful wings/, 'butterfly', 'bird owl bee fish'], [/very small/, 'frog bee ant snail spider butterfly', 'rabbit bird owl turtle fish snake'], [/very big/, 'elephant giraffe whale', 'zebra cow fish snake'], [/sleeps in the day/, 'owl', 'frog snail snake spider'],
];
/** 數聽得到的母音：去掉字尾不發音的 e，連在一起的母音算一個 */
const beats = (w: string): number => (w.toLowerCase().replace(/([^aeiou])le$/, '$1ol').replace(/([^aeiouy])e$/, '$1').replace(/([aeiou])y([aeiou])/g, '$1h$2').match(/[aeiouy]+/g) ?? []).length;
const LATE = 'banana computer umbrella tomato potato eraser papaya september december giraffe hotel guitar balloon spaghetti';
/** 標示 → 意思裡一定有的字、誰會找它 */
const SIGN4: Record<string, [RegExp, RegExp?]> = {
  Exit: [/出去/, /離開/], Entrance: [/^從這裡進去/, /走進城堡/], Push: [/推/, /往前/], Pull: [/拉/, /往自己/], Restroom: [/洗手間/, /廁所/], 'No Parking': [/停車/], 'No Photos': [/拍照/], 'Keep Off the Grass': [/草地/], 'Keep Right': [/靠右/], Danger: [/危險/], 'Ticket Office': [/賣票/, /買.*票/], 'Lost and Found': [/弄丟/, /不見/], 'Sold Out': [/賣完/], 'Out of Order': [/壞/],
  'Staff Only': [/工作人員/], Free: [/不用付錢/, /不用錢/], Elevator: [/電梯/, /爬樓梯/], Information: [/問題.*問/, /怎麼走/], 'Please Wait Here': [/請在這裡等/], 'Slow Down': [/慢/], 'Do Not Enter': [/^不可以進去/], 'Do Not Disturb': [/打擾/],
};
/** 節日的中文，和跟它有關的字、在臺灣的月份 */
const FEAST: Record<string, [string, RegExp, string?]> = {
  'Chinese New Year': ['農曆新年', /red envelopes|New Year's Eve|lucky money/], 'the Lantern Festival': ['元宵節', /lanterns in the streets|rice balls/], 'the Dragon Boat Festival': ['端午節', /dragon boat|dumplings in leaves/], 'the Moon Festival': ['中秋節', /moon|pomelo/], Halloween: ['萬聖節', /pumpkin|trick or treat/i, 'October'], Christmas: ['耶誕節', /lights|Santa|gifts/, 'December'],
  "Mother's Day": ['母親節', /for Mom/i, 'May'], "Teachers' Day": ['教師節', /my teacher/, 'September'], "Children's Day": ['兒童節', /boys and girls/, 'April'],
};
/** 問句 → 說得通的回答 */
const ANSWER4: [RegExp, RegExp][] = [
  [/^What do you want/, /^I want|^Yes, please\. I'm|^No, thanks/], [/^What are you doing/, /^I'm \w+ing /], [/favorite color/, /^My favorite color/], [/^Where are you going/, /^I'm going to/], [/^How do you go to school/, /^By |^I walk/], [/^What time/, /^At /], [/^How much/, /dollars/], [/^Whose/, /'s\.$/], [/^What's wrong/, /^I have an? |^I want|^I'm \w+ing/], [/^May I come in/, /come in/],
  [/^Do you want some/, /^Yes, please\. I|^No, thanks|^I want|^I have/], [/^How old is your/, /^He's .+ years old/], [/^What does your mother do/, /^She's an? /], [/^Who's that girl/, /^She's /], [/phone number/, /^It's \d/],
];
const pair4 = (q: string, a: string): boolean => { const hit = ANSWER4.filter(([re]) => re.test(q)); if (hit.length !== 1) throw new Error(`認不出問句：${q}`); return hit[0]![1].test(a); };
/** 後面的字決定開頭：形容詞用 be，like 用 do，會做的事用 can */
const opener = (rest: string): string | null => split(rest.replace(/\?$/, ''), (s, v) => {
  const p = phrase(s);
  if (!p) return null;
  return ADJ[v] ? { I: 'Am', s: 'Is', p: 'Are' }[p[1]] : /^like \w+$/.test(v) ? (p[1] === 's' ? 'Does' : 'Do') : ABLE[v] ? 'Can' : null;
});
const minutes = (t: string): number => { const [h, half] = t.split(' ') as [string, string]; return clock(h) + (half === 'p.m.' ? 720 : 0); };
/** 7:40 a.m.: goes to school → [時刻, 做的事] */
const plan = (p: string): [number, string][] => [...p.matchAll(/^(\d+:\d\d [ap]\.m\.): (.+)$/gm)].map((m) => [minutes(m[1]!), m[2]!]);
/** This is a cat. → [this, 1]；不合文法是 null */
const pointed = (text: string): [string, number, string] | null => {
  const m = /^(This|That|These|Those|It|They)('s|'re| is| are) (.+)\.$/.exec(text), n = m && /^(?:(an?) )?(\w+)$/.exec(m[3]!);
  if (!m || !n) return null;
  const lot = /^(These|Those|They)$/.test(m[1]!), x = things[n[2]!];
  if (!x || lot !== /re$/.test(m[2]!)) return null;
  return lot ? (!n[1] && (x[1] === 'p') ? [m[1]!, 2, x[0]] : null) : n[1] && amount(`${n[1]} ${n[2]}`) ? [m[1]!, 1, x[0]] : null;
};
const PIECES4: Piece[] = [
  [/My father is a (\w+) and my mother is a (\w+)\./, /爸爸做什麼/, /媽媽做什麼/, /爸爸是(.+)，媽媽是(.+)。$/, [/貓怎麼樣/, /睡同一張床/, /sleeps on my bed/]], [/buys a (\w+) hat for her father and a (\w+) hat for her sister/, /^爸爸/, /^妹妹/, /^爸爸的帽子是(.+)，妹妹的帽子是(.+)。$/, [/Nina 現在怎麼樣/, /用完了，但是很開心/, /no money now, but she is very happy/]],
  [/get up at (.+?) and feed the horses\. School starts at (.+?)\./, /起床/, /上課/, /^Hans (.+)起床，學校(.+)上課。$/, [/下棋/, /守衛每次都贏/, /old guard\. He always wins/]], [/tall man is my (\w+)\. The girl with a kite is my (\w+)\./, /男人是誰/, /女孩是誰/, /^高高的男人是(.+)，拿風箏的女孩是(.+)。$/, [/不在照片/, /他拍的/, /behind the camera/]],
  [/Kate has (\w+) for lunch, and her brother has (\w+)\./, /^Kate 午餐/, /弟弟午餐/, /^Kate 吃(.+)，弟弟吃(.+)。$/, [/給狗什麼/, /喝水/, /some water/]], [/goes to the castle on (\w+)\. .+ On (\w+) he goes to the library/, /去城堡？/, /去圖書館？/, /^Peter (.+)去城堡，(.+)去圖書館。$/, [/為什麼讀很多書/, /當作家/, /wants to be a writer/]],
  [/are (\w+) ducks and (\w+) rabbits/, /鴨子？/, /兔子？/, /^農場裡有 (.+) 隻鴨子、(.+) 隻兔子。$/, [/為什麼要等/, /兔子吃得很慢/, /rabbits eat slowly/]], [/bring some (\w+)\. My mother makes (\w+)\./, /^Joan 要帶/, /媽媽會做/, /^Joan 帶(.+)，媽媽做(.+)。$/, [/可能還想請/, /唱歌/, /don't have a singer/]],
];
said(table('baker=麵包師傅,farmer=農夫,doctor=醫生,teacher=老師,singer=歌手,father=爸爸,uncle=叔叔,grandfather=爺爺,brother=哥哥,sister=妹妹,cousin=表妹,friend=朋友,soup=湯,noodles=麵,salad=沙拉,chicken=雞肉'));

const RULES4: Record<string, Rule[]> = {
  word: [...word, by(/^猜猜看：\n(.+)\n/, ([, t]) => (c) => TRAIT.filter(([re]) => re.test(t!)).every(([, yes, maybe]) => has(yes, c) || (has(maybe, c) && c !== '')))],
  group, spell, lost,
  beat: [by(/^(\w+) 有幾個音節/, ([, w]) => (c) => parseInt(c, 10) === beats(w!)), by(/^哪一個字有 (\d) 個音節/, ([, n]) => (c) => beats(c) === Number(n)), by(/^哪一個字的重音在第(.)個音節/, ([, k]) => (c) => has(LATE, c.toLowerCase()) === (k === '二'))],
  these: [
    by(/^___ (is|are) my .+（(這|那)(些)?/, ([, , near, lot]) => (c) => c === (near === '這' ? (lot ? 'These' : 'This') : lot ? 'Those' : 'That')),
    by(/^A: What (is|are) \w+\?\nB: ___$/, ([, be]) => (c) => pointed(c)?.[1] === (be === 'is' ? 1 : 2)),
    by(/^(.+)\n把這一句的.+改成(很多|一)/, ([, t, k]) => (c) => { const a = pointed(t!)!, b = pointed(c); return !!b && b[1] === (k === '一' ? 1 : 2) && b[2] === a[2] && /^Th[ie]s/.test(b[0]) === /^Th[ie]s/.test(a[0]); }),
  ],
  have: [gloss, by(/^「(.+)有一.很(大|小)的(.)色(.+)。」/, ([, , size, color, n]) => (c) => {
    const m = /^(.+) has a (big|small) (\w+) (\w+)\.$/.exec(c), p = m && phrase(uncap(m[1]!));
    return !!m && p?.[1] === 's' && ADJ[m[2]!] === size && ADJ[m[3]!] === `${color}色` && plain(things[m[4]!]![0]) === plain(n!);
  }), by(/Who has a (\w+ \w+) and a (\w+ \w+)\?$/, ([, a, b], p) => (c) => { const row = p.split('\n').find((x) => x.startsWith(`${c} has`))!; return row.includes(`a ${a} `) && row.endsWith(`a ${b}.`); })],
  there: [translate, by(/^There ___ (\S+)/, ([, k]) => (c) => c === (/^an?$/.test(k!) ? 'is' : 'are')), by(/^There are (\S+) \w+ \w+ and (\S+) \w+ \w+ in the box\. \w+ takes (\S+) /, ([, a, b, k]) => (c) => { const m = /^There (is|are) (.+)\.$/.exec(c)!, t = num(a!) + num(b!) - num(k!); return num(m[2]!) === t && (m[1] === 'is') === (t === 1); })],
  start: [by(/^___ (.+\?)（/, ([, rest]) => (c) => c === opener(rest!)), by(/^A: (.+\?)\nB: ___（(是|不是)/, ([, q, y]) => short(q!, y === '是')), by(/^A: ___\nB: ((Yes|No), .+)$/, ([, a, y]) => (c) => { const m = /^(\w+) (.+)$/.exec(c)!; return opener(m[2]!) === m[1] && short(c, y === 'Yes')(a!); })],
  where: [
    by(/^The \w+ is ___ the (\w+)\.（那.(.+?)在(.+?)(裡面|上面|下面|後面|前面|旁邊)。）$/, ([, , , , z]) => (c) => (c === 'next to' ? '旁邊' : SPOT[c]) === z), by(/^(The .+\.)\n在(.+?)(裡面|上面|下面|後面|前面|旁邊)的是什麼/, ([, t, , z]) => (c) => t!.split('. ').some((x) => { const [, a, k] = /^The (\w+) is (.+) the/.exec(x)!; return (k === 'next to' ? '旁邊' : SPOT[k!]) === z && things[a!]![0] === c; })),
    by(/^桌上由左到右：(.+)。/, ([, l]) => { const row = l!.split('、'), at = (w: string) => row.indexOf(w); return (c) => { const b = /^The (\w+) is between the (\w+) and the (\w+)\.$/.exec(c), n = /^The (\w+) is next to the (\w+)\.$/.exec(c); return b ? (at(b[1]!) - at(b[2]!)) * (at(b[1]!) - at(b[3]!)) < 0 : Math.abs(at(n![1]!) - at(n![2]!)) === 1; }; }),
  ],
  day: [
    by(/ at (.+) in the (morning|evening)\.\n/, ([, t, k]) => (c) => { const [z, d] = c.split(' ') as [string, string]; return clock(d) === clock(t!) && (z === '早上') === (k === 'morning'); }),
    by(/right (before|after) he (.+)\?$/, ([, k, what], p) => (c) => { const l = plan(p).sort((a, b) => a[0] - b[0]).map(([, x]) => x); return l[l.indexOf(what!) + (k === 'after' ? 1 : -1)] === c.replace(/^He |\.$/g, ''); }),
    by(/哪一句說對了/, (_, p) => (c) => { const m = /^\w+ (.+) (before|after) he (.+)\.$/.exec(c)!, at = (x: string) => plan(p).find(([, y]) => y === x)![0]; return (at(m[1]!) < at(m[3]!)) === (m[2] === 'before'); }),
  ],
  count: [by(/^「(\d+)」的英文/, ([, n]) => isNum(Number(n))), by(/has (\S+) \w+\. .+ (gets|gives away) ([a-z-]+)/, ([, a, k, b]) => isNum(num(a!) + (k === 'gets' ? 1 : -1) * num(b!))), by(/ is (\d+) dollars\. I have (.+) dollars\. I buy (\w+) /, ([, p, h, k]) => isNum(num(h!) - Number(p) * num(k!), parseInt))],
  doing: [gloss, translate, by(/現在正在做的事/, () => (c) => /正在/.test(read(c) ?? ''))],
  sign: [by(/寫著：\n(.+)\n這塊/, ([, s]) => (c) => SIGN4[s!]![0].test(c)), by(/告訴大家「(.+)」/, ([, zh]) => (c) => SIGN4[c]![0].test(zh!)), by(/^\w+ 在(.+)。要找哪一塊/, ([, t]) => (c) => !!SIGN4[c]![1]?.test(t!))],
  feast: [
    by(/^「(.+)」的英文是哪一個/, ([, zh]) => (c) => FEAST[c]![0] === zh), by(/: "I like (.+)\."\n/, ([, f]) => (c) => FEAST[f!]![0] === c), by(/和 (.+) 最有關係/, ([, f]) => (c) => FEAST[f!]![1].test(c)),
    by(/It's (\w+) now\. \w+: Yes! (.+)\n/, ([, m, t]) => (c) => FEAST[c]![1].test(t!.toLowerCase().replace('santa', 'Santa')) && (FEAST[c]![2] ?? m) === m), by(/^(.+)\n說的是哪一個節日/, ([, t]) => (c) => FEAST[c]![1].test(t!)),
  ],
  ask: [by(/^A: (.+)\nB: ___$/, ([, q]) => (c) => pair4(q!, c)), by(/^A: ___\nB: (.+)$/, ([, a]) => (c) => pair4(c, a!)), by(/哪一組|四組對話/, () => (c) => { const [q, a] = c.split(' — ') as [string, string]; return pair4(q, a); })],
  read: pieces(PIECES4),
};

// ── 六年級與國一的文法：讀得通就是真 ────────────────────

const PAST_AT = new Set(['yesterday', 'last night', 'last week', 'last month', 'last Sunday', 'two days ago']), SOON_AT = new Set(['tomorrow', 'next week', 'next Sunday']), NOW_AT = new Set(['right now', 'now']);
const deed = (form: 'base' | 'third' | 'ing' | 'past', text: string): boolean => { const [v, ...rest] = text.split(' '); return Object.keys(DEEDS).some((p) => { const [w, ...more] = p.split(' '); return FORM[form](w!) === v && more.join(' ') === rest.join(' '); }); };
/** 形容詞的三種樣子，自己照規則變 */
const ODD: Record<string, [string, string]> = { good: ['better', 'best'], bad: ['worse', 'worst'] }, LONG = 'beautiful expensive popular famous careful polite interesting important';
const degree = (w: string): [string, string] => { if (ODD[w]) return ODD[w]!; if (has(LONG, w)) return [`more ${w}`, `most ${w}`]; const stem = /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}i` : /^(big|hot|thin|fat|wet)$/.test(w) ? w + w.at(-1) : /e$/.test(w) ? w.slice(0, -1) : w; return [`${stem}er`, `${stem}est`]; };
const PLAIN_ADJ = 'tall fast strong young big thin heavy happy busy good bad old short light long high beautiful expensive popular famous careful polite'.split(' ');
const MORE = new Set(PLAIN_ADJ.map((w) => degree(w)[0])), MOST = new Set(PLAIN_ADJ.map((w) => degree(w)[1]));
const cut = (text: string, times: ReadonlySet<string>): string | null => { for (const t of times) if (text.endsWith(` ${t}`)) return text.slice(0, -t.length - 1); return null; };
const AM = { I: 'am', s: 'is', p: 'are' }, WAS = { I: 'was', s: 'was', p: 'were' };
const TO = 'want need hope plan decide learn agree', ING = 'enjoy practice finish keep avoid', TO_PAST = 'wanted needed hoped planned decided learned agreed', ING_PAST = 'enjoyed practiced finished kept avoided';
/** 主詞後面的話合不合文法 */
function goes(n: 'I' | 's' | 'p', v: string): boolean {
  const soon = cut(v, SOON_AT), ago = cut(v, PAST_AT), now = cut(v, NOW_AT), be = AM[n], was = WAS[n], m = (re: RegExp, text: string | null) => (text === null ? null : re.exec(text)), s = (w: string) => (n === 's' ? third2(w) : w);
  let x: RegExpExecArray | null;
  if ((x = m(/^(?:will|won't|will not) (.+)$/, soon))) return deed('base', x[1]!);
  if ((x = m(/^(\w+) (?:not )?going to (.+)$/, soon))) return x[1] === be && deed('base', x[2]!);
  if ((x = m(/^(\w+) (?:not )?(.+)$/, now)) && x[1] === be && deed('ing', x[2]!)) return true;
  if ((x = m(/^(\w+) (.+) at nine last night$/, v))) return x[1] === was && deed('ing', x[2]!);
  if (ago !== null) return deed('past', ago) || (!!(x = m(/^(?:didn't|did not) (.+)$/, ago)) && deed('base', x[1]!)) || (!!(x = m(/^(\w+) (\w+)$/, ago)) && x[1] === was && !!ADJ[x[2]!]);
  if (soon !== null || now !== null) return false;
  for (const t of ['every day', 'every weekend']) if (v.endsWith(` ${t}`)) return deed(n === 's' ? 'third' : 'base', v.slice(0, -t.length - 1));
  if ((x = m(/^(?:should|shouldn't|must|can|can't) (.+)$/, v))) return deed('base', x[1]!);
  for (const w of [...TO.split(' ').map(s), ...TO_PAST.split(' ')]) if (v.startsWith(`${w} to `)) return deed('base', v.slice(w.length + 4));
  for (const w of [...ING.split(' ').map(s), ...ING_PAST.split(' ')]) if (v.startsWith(`${w} `)) return deed('ing', v.slice(w.length + 1));
  if ((x = m(/^(\w+) (.+) than (.+)$/, v))) return x[1] === be && MORE.has(x[2]!) && phrase(x[3]!) !== null;
  if ((x = m(/^(\w+) as (\w+) as (.+)$/, v))) return x[1] === be && PLAIN_ADJ.includes(x[2]!) && phrase(x[3]!) !== null;
  if ((x = m(/^(\w+) the (.+) (?:in the \w+|of the \w+)$/, v))) return x[1] === be && MOST.has(x[2]!);
  return false;
}
const third2 = (v: string): string => FORM.third(v);
/** 一整句：直述句，或 Did、Will 開頭的問句 */
export const fine = (text: string): boolean => {
  const ask = /^(Did|Will|Does|Is) (.+)\?$/.exec(text);
  if (ask) return split(ask[2]!, (s, v) => { const at = cut(v, ask[1] === 'Did' ? PAST_AT : ask[1] === 'Will' ? SOON_AT : new Set()); return phrase(s) && at !== null && deed('base', at) ? true : null; }) === true;
  return /^[A-Z][^?]*\.$/.test(text) && split(uncap(text.slice(0, -1)), (s, v) => { const p = phrase(s); return p && goes(p[1], v) ? true : null; }) === true;
};
const fixed: Rule[] = [
  by(/^有一樣東西從句子裡消失了：\n(.+?)（(.+)）\n/, ([, broken]) => (c) => fine(repair(broken!, c) ?? '')),
  by(/^有一樣東西消失了，兩句英文都怪怪的：\n(.+?)（(.+)）\n(.+?)（(.+)）\n/, ([, a, , b]) => (c) => [a!, b!].every((t) => heals(c, t))),
];
/** 消失的東西 → 補哪一個字；每個空隙都試一次 */
const CURE: Record<string, string[]> = { will: ['will'], 'going 後面的 to': ['to'], 兩個動詞中間的: ['to'], '兩個動詞中間的 to': ['to'], '動詞後面的 ed': ['ed'], than: ['than'], more: ['more'], '最高級前面的 the': ['the'], '問句開頭的 Did': ['Did'], '動詞後面的 ing': ['ing'], '第二個 as': ['as'], 'was、were': ['was', 'were'] };
const heals = (label: string, broken: string): boolean => {
  const words = broken.split(' ');
  return CURE[label]!.some((x) => x === 'Did' ? fine(`Did ${broken}`) : words.some((w, i) => fine((/^(ed|ing)$/.test(x) ? words.map((y, j) => (j === i ? w + x : y)) : [...words.slice(0, i + 1), x, ...words.slice(i + 1)]).join(' '))));
};

// ── 六年級 ────────────────────────────

const ANTI = 'dangerous/safe wide/narrow bright/dark modern/ancient rich/poor soft/hard same/different loud/quiet arrive/leave begin/finish borrow/lend wonderful/terrible heavy/light cheap/expensive empty/full strong/weak remember/forget buy/sell push/pull find/lose ask/answer easy/difficult wet/dry'.split(' ').map((x) => x.split('/'));
const against = (a: string, b: string): boolean => ANTI.some((p) => p.includes(a) && p.includes(b) && a !== b);
/** 煩惱 → 說得通的建議 */
const HELP: [RegExp, RegExp][] = [[/toothache/, /dentist/], [/sleepy/, /bed earlier/], [/umbrella/, /rain stops/], [/a mess/, /clean it/], [/from the library/, /tell the library/], [/better English/, /practice|study/], [/hands are dirty/, /wash/], [/too hot/, /few minutes/], [/favorite cup/, /sorry/], [/on the board/, /closer/], [/way to the castle/, /map/], [/very cold/, /coat/], [/all my money/, /save/], [/thirsty/, /water/], [/big test/, /study|practice|bed earlier/], [/too heavy/, /books out/]];
/** 原因、結果、想不到的發展裡的關鍵字 */
const LINK: [RegExp, RegExp, RegExp][] = [
  [/was very tired/, /bed early/, /finished all my homework/], [/raining hard/, /stayed at home/, /went out to play/], [/bus was late/, /walked to school/, /to school on time/], [/too salty/, /lot of water/, /ate it all/], [/too small/, /new ones/, /wore them/], [/door was open/, /cat ran out/, /cat stayed/], [/very cold/, /a coat/, /shorts/], [/very heavy/, /asked my brother/, /carried it alone/], [/was funny/, /everyone laughed/, /nobody laughed/], [/lost my key/, /could not open/, /got into/], [/room was dark/, /turned on/, /not afraid/],
  [/practiced every/, /won the race/, /lost the race/], [/were cheap/, /big bag/, /not taste good/], [/watch was broken/, /not know the time/, /came on time/], [/road was closed/, /another way/, /still used/], [/horse was hungry/, /some grass/, /not eat/], [/looked delicious/, /wanted a piece/, /tasted terrible/], [/had a fever/, /not go to school/, /still did/], [/baby was sleeping/, /quietly/, /loudly/], [/forgot my lunch/, /shared his/, /not hungry/], [/window was broken/, /rain came in/, /nobody fixed/], [/test was easy/, /finished early/, /three mistakes/],
];
/** 前後兩件事的關係：so（前因後果）、because（前果後因）、but（想不到） */
const tie = (a: string, b: string): string | null => { for (const [x, y, z] of LINK) { if (x.test(a.toLowerCase().replace('i ', 'I ')) || x.test(a)) { if (y.test(b)) return 'so'; if (z.test(b)) return 'but'; } if ((y.test(a) || y.test(a[0]!.toLowerCase() + a.slice(1))) && x.test(b)) return 'because'; } return null; };
const linked = (text: string): string | null => { const m = /^(.+?),? (so|but|because|or) (.+)\.$/.exec(text), t = m && tie(m[1]!, m[3]!); return m && t === m[2] && (t === 'because') === !text.includes(', ') ? [LINK.findIndex(([x]) => x.test(t === 'because' ? m[3]! : m[1]![0]!.toLowerCase() + m[1]!.slice(1)) || x.test(m[1]!)), t === 'because' ? 'so' : t].join() : null; };
const STEP: Record<string, string> = { 'go straight': '直走', 'go straight for one block': '直走一個街區', 'go straight for two blocks': '直走兩個街區', 'cross the street': '過馬路', 'go over the bridge': '走過橋', 'go past the bakery': '走過麵包店', 'walk along the river': '沿著河走', 'walk up the hill': '走上山坡' };
const turned = (t: string): string => { const m = /^turn (left|right)(?: at the (corner|temple))?$/.exec(t)!; return `${m[2] ? (m[2] === 'corner' ? '在轉角' : '在寺廟那裡') : ''}${m[1] === 'left' ? '左' : '右'}轉`; };
const COMPASS = ['north', 'east', 'south', 'west'];
/** 短的一段動作（過去式）→ 中文 */
const did = (text: string): string => DEEDS[Object.keys(DEEDS).find((p) => p.replace(/^\w+/, FORM.past) === text)!]!;
const ANSWER6: [RegExp, RegExp][] = [
  [/^What did you do yesterday/, new RegExp(`^I (went to the|${[...new Set(Object.keys(DEEDS).map((p) => FORM.past(p.split(' ')[0]!)))].join('|')}) `)], [/going to do tomorrow/, /^I'm going to /], [/^Where did you go/, /^I went to the /], [/^When will you/, /^I'll be back at/], [/^Who is taller/, /^I am\./], [/^Why were you late/, /^Because|^I have a/], [/^Can I borrow/, /^Sure/], [/ready to order/, /I'd like/], [/May I speak to/, /not at home/], [/^Would you like to come/, /^I'd love to/], [/sorry I broke/, /^That's OK/],
  [/weather like yesterday/, /^It was/], [/^How long/, /^About/], [/^I won/, /^Congratulations/], [/better, tea or milk/, /better\.$/], [/^How often/, /a (week|month)\.$/], [/^What's the matter/, /^I have a |^Because/],
];
const pairUp = (table: [RegExp, RegExp][]): Rule[] => {
  const fit = (q: string, a: string): boolean => { const hit = table.filter(([re]) => re.test(q)); if (hit.length !== 1) throw new Error(`認不出問句：${q}`); return hit[0]![1].test(a); };
  return [by(/^A: (.+)\nB: ___$/, ([, q]) => (c) => fit(q!, c)), by(/^A: ___\nB: (.+)$/, ([, a]) => (c) => fit(c, a!)), by(/哪一組|四組對話/, () => (c) => { const [q, a] = c.split(' — ') as [string, string]; return fit(q, a); })];
};
const BIG_SMALL: Record<string, number> = { taller: 1, heavier: 1, older: 1, shorter: -1, lighter: -1, younger: -1, tallest: 1, heaviest: 1, oldest: 1, shortest: -1, lightest: -1, youngest: -1 };
/** 由一對一對的比較推出全部的順序（大到小） */
const ladder = (text: string): string[] => { const e = [...text.matchAll(/(\w+) is (\w+) than (\w+)\./g)].map(([, a, k, b]) => (BIG_SMALL[k!]! > 0 ? [a!, b!] : [b!, a!]) as [string, string]), all = [...new Set(e.flat())], over = (a: string, b: string): boolean => e.some(([x, y]) => x === a && (y === b || over(y, b))); return all.sort((a, b) => (over(a, b) ? -1 : 1)); };
const hours = (t: string): number => { const m = /^(?:(\d+) hours?)?(?: and )?(?:(\d+) minutes)?$/.exec(t)!; return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0); };
const PIECES6: Piece[] = [
  [/left home at (.+?) and got to the tower at (.+?)\./, /出門？/, /走到塔那裡？/, /^他們(.+)出門，(.+)走到塔。$/, [/為什麼覺得旅行很棒/, /聽到很多有趣的故事/, /told them stories/]], [/bring (\w+) for her grandmother and (\w+) for the neighbors/, /給奶奶/, /給鄰居/, /^Nina 帶(.+)給奶奶，帶(.+)給鄰居。$/, [/先看天氣/, /下雪封閉/, /closed because of the snow/]],
  [/Hill shop cost (\S+) coins\. .+ Wood shop cost (\S+) coins/, /^Hill/, /^Wood/, /^Hill 鞋店的鞋子 (\d+) 個硬幣，Wood 鞋店的 (\d+) 個。$/, [/最在意什麼/, /穿很久/, /last for years/]], [/On (last \w+) it was still on the wall, but on (last \w+) it was not/, /還在牆上/, /不見了？/, /^(.+)鈴鐺還在，(.+)不見了。$/, [/誰拿走/, /黑鳥/, /black bird on the roof/]],
  [/I put in (\w+) and (\w+)\./, /什麼蔬菜/, /哪一種肉/, /^湯裡放了(.+)和(.+)。$/, [/放錯/, /把鹽當成糖/, /it was not sugar/]], [/The road by the (\w+) is longer.+ through the (\w+) is shorter/, /比較遠的路/, /比較近的路/, /^遠的路經過(.+)，近的路經過(.+)。$/, [/為什麼走比較遠/, /比較安全/, /wide and safe/]],
  [/After (\S+) minutes Joan sat .+ finished in (\S+) minutes/, /Joan 坐下來/, /Peter 用/, /^Joan 跑了 (\d+) 分鐘坐下來，Peter 用 (\d+) 分鐘跑完。$/, [/學到了什麼/, /一開始就用完力氣/, /save my energy/]], [/Thank you for the (\w+)\. .+ sending you a (\w+)\./, /^Kate 送了/, /^Allen 要寄/, /^Kate 送了(.+)，Allen 寄了(.+)。$/, [/心情/, /擔心/, /Are you still sick/]],
];
said(table('honey=蜂蜜,tea=茶,candles=蠟燭,soap=肥皂,last Monday=上星期一,last Tuesday=上星期二,last Wednesday=上星期三,last Thursday=上星期四,last Friday=上星期五,carrots=紅蘿蔔,onions=洋蔥,beans=豆子,beef=牛肉,lake=湖邊,beach=海邊,forest=森林,valley=山谷,cave=山洞,cup=杯子,belt=皮帶,lamp=檯燈,kite=風箏,basket=籃子,box=盒子'));
const cloze = by(/^([^\n（]*___[^\n（]*)(?:（|$)/, ([, t]) => (c) => fine(t!.replace('___', c)));
const whole = by(/哪一句完全正確|寫法完全正確/, () => fine);
const same = (zh: string, en: string): boolean => { const p = split(uncap(en.replace(/\.$/, '')), (s, v) => (phrase(s) && goes(phrase(s)![1], v) ? phrase(s) : null)); return !!p && plain(zh).startsWith(plain(p[0])); };

const RULES6: Record<string, Rule[]> = {
  word: [...word, by(/^哪一個字和 (\w+) 的意思相反/, ([, w]) => (c) => against(w!, c))], group, spell, lost: fixed,
  past: [by(/^Did (.+) ___ (.+)\?（/, ([, s, t]) => (c) => fine(`Did ${s} ${c} ${t}?`)), by(/^「(.+)。」英文怎麼說/, ([, zh]) => (c) => fine(c) && same(zh!, c)), whole, cloze],
  was: [
    by(/^There ___ (\S+) .+ last year/, ([, n]) => (c) => c === (n === 'a' ? 'was' : 'were')), by(/^(.+?) ___ \w+ (now|yesterday), but \w+ ___/, ([, s, t]) => { const n = phrase(uncap(s!))![1], l = [AM[n], WAS[n]]; const want = (t === 'now' ? l : l.reverse()).join(' / '); return (c) => c === want; }),
    cloze,
  ],
  will: [by(/^「(.+)。」英文怎麼說/, ([, zh]) => (c) => fine(c) && same(zh!, c)), cloze],
  more: [
    by(/^(?:This \w+|\w+) is ___ than .+（.+比.+更(.+)。）$/, () => (c) => MORE.has(c)), by(/^(\w+) is (\d+) .+\. (\w+) is (\d+) .+\.\n/, ([, a, x, b, y]) => { const v: Record<string, number> = { [a!]: Number(x), [b!]: Number(y) }; return (c) => { const m = /^(\w+) is (\w+) than (\w+)\.$/.exec(c); return m ? (v[m[1]!]! - v[m[3]!]!) * BIG_SMALL[m[2]!]! > 0 : v[a!] === v[b!]; }; }),
    by(/^(.+)\nWho is the (\w+)\?/, ([, t, k]) => (c) => { const l = ladder(t!); return c === (BIG_SMALL[k!]! > 0 ? l[0] : l.at(-1)); }),
  ],
  most: [
    by(/is the ___ /, () => (c) => MOST.has(c)), by(/哪一句說對了/, (_, p) => { const l = lines(p).map(([w, x]) => ({ w, v: parseInt(x, 10) })); return (c) => { const [, w, k] = /^(\w+) is the (\w+)\.$/.exec(c)!, v = l.find((x) => x.w === w)!.v; return l.every((x) => (x.v - v) * BIG_SMALL[k!]! <= 0); }; }),
    by(/younger than (\w+) and taller than (\w+)\?/, ([, a, b], p) => { const l = Object.fromEntries(lines(p).map(([w, x]) => [w, (x.match(/\d+/g)!).map(Number) as [number, number]])); return (c) => l[c]![0] < l[a!]![0] && l[c]![1] > l[b!]![1]; }),
  ],
  should: [
    by(/^\w+: (.+)\n\w+: You should ___/, ([, t]) => (c) => HELP.find(([re]) => re.test(t!))![1].test(c)), whole,
    by(/^.+\. (?:You|We|They) ___ .+（(.+)。）$/, ([, zh]) => (c) => { const [m, ...v] = c.split(' '); return m === (/不應該/.test(zh!) ? "shouldn't" : 'should') && v.length === 1 && has('stay swim walk run shout close take leave drink find use let ride', v[0]!); }),
  ],
  because: [by(/^(.+?),? ___ (.+)\.（/, ([, a, b]) => (c) => tie(a!, b!) === c), by(/^(.+), so ___\.\n/, ([, a]) => (c) => tie(a!, c) === 'so'), by(/^(.+) because ___\.\n/, ([, a]) => (c) => tie(a!, c) === 'because'), by(/^(.+\.)\n哪一句的意思一樣/, ([, t]) => (c) => linked(c) !== null && linked(c) === linked(t!))],
  way: [
    by(/\nB: (.+) and (turn .+)\.\n/, ([, a, b]) => (c) => c === `先${STEP[a![0]!.toLowerCase() + a!.slice(1)]}，再${turned(b!)}`), by(/^You are walking (\w+)\./, ([, d], p) => { let i = COMPASS.indexOf(d!); for (const [, k] of p.matchAll(/turn (left|right)/g)) i += k === 'right' ? 1 : -1; return (c) => c.toLowerCase() === COMPASS[((i % 4) + 4) % 4]; }),
    by(/Walk (\w+) blocks? (\w+) and (\w+) blocks? (\w+)\./, ([, a, x, b, y], p) => { const go: Record<string, number> = { [x!]: num(a!), [y!]: num(b!) }, xy = [(go['east'] ?? 0) - (go['west'] ?? 0), (go['north'] ?? 0) - (go['south'] ?? 0)]; return (c) => { const m = new RegExp(`^${/^At the (\w+)\.$/.exec(c)![1]}：往(.) (\\d) 個、往(.) (\\d) 個`, 'm').exec(p)!; return (m[1] === '東' ? 1 : -1) * Number(m[2]) === xy[0] && (m[3] === '北' ? 1 : -1) * Number(m[4]) === xy[1]; }; }),
  ],
  order: [
    by(/First, \w+ (.+?)\. Then \w+ (.+?)\. After that, \w+ (.+?)\. Finally, \w+ (.+?)\.\n.+第(.)件/, ([, a, b, c2, d, k]) => (c) => c === did([a, b, c2, d]['一二三四'.indexOf(k!)]!)),
    by(/^(.+) after (?:he|she) (.+), but before (?:he|she) (.+)\.\nWhat did .+ do (\w+)\?/, ([, b, a, z, k]) => (c) => c.replace(/^\w+ |\.$/g, '') === (k === 'first' ? a : k === 'last' ? z : split(uncap(b!), (s, v) => (phrase(s) ? v : null)))),
    by(/^(.+) (before|after) (?:he|she) (.+)\.\n/, ([, a, k, b]) => (c) => c === did(k === 'after' ? b! : split(uncap(a!), (s, v) => (phrase(s) ? v : null))!)),
  ],
  trip: [
    by(/leaves at (.+)\. The trip takes (.+) minutes/, ([, t, d]) => isNum((clock(t!) + num(d!)) % 720, clock)), by(/leaves at (.+) and arrives at (.+)\.\n/, ([, a, b]) => (c) => hours(c) === (clock(b!) - clock(a!) + 720) % 720),
    by(/arrive by (\S+)\. I have only (.+) dollars/, ([, t, m], p) => (c) => { const x = new RegExp(`^${c.replace(/^The |\.$/g, '')}: \\S+ to (\\S+), (\\d+) dollars`, 'm').exec(p)!, at = (z: string) => (clock(z) < 300 ? clock(z) + 720 : clock(z)); return at(x[1]!) <= at(t!) && Number(x[2]) <= num(m!); }),
  ],
  talk: pairUp(ANSWER6), read: pieces(PIECES6),
};

// ── 國一 ─────────────────────────────

const negative = (w: string): string => `${/^p/.test(w) && w !== 'popular' ? 'im' : /^r/.test(w) ? 'ir' : has('correct visible complete', w) ? 'in' : has('honest agree', w) ? 'dis' : 'un'}${w}`;
const WORKER = 'teacher singer writer driver painter dancer baker explorer actor inventor visitor translator collector winner runner swimmer reporter director sailor leader', KINDLY = 'sunny rainy careful useful dangerous famous healthy lucky colorful noisy beautiful salty wonderful peaceful windy helpful cloudy snowy painful hopeful mysterious';
/** 形容詞變副詞，自己照規則變 */
const adverb = (w: string): string => (/[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ily` : /[^aeiou]le$/.test(w) ? `${w.slice(0, -1)}y` : `${w}ly`);
const JOINED: [RegExp, string][] = [[/以前/, 'before'], [/以後/, 'after'], [/如果/, 'if'], [/雖然/, 'although'], [/因為/, 'because'], [/直到/, 'until'], [/的時候/, 'when']];
const UNCOUNTED = 'water milk tea bread rice salt sugar money time paper honey';
/** 數量詞和名詞合不合：a few horses、much salt */
const amountOk = (text: string): boolean => {
  const m = /^\w+ (have|don't have) (any|some|many|much|a few|a little|a lot of) (\w+)\.$/.exec(text)!, mass = has(UNCOUNTED, m[3]!), no = m[1] !== 'have';
  return ({ any: no, some: !no, many: !mass, 'a few': !mass && !no, much: mass, 'a little': mass && !no, 'a lot of': true } as Record<string, boolean>)[m[2]!]!;
};
const SEES: Record<string, string> = { looks: '看起來', sounds: '聽起來', smells: '聞起來', feels: '摸起來' };
const seen = (v: string, zh: string): boolean => (v === 'tastes' ? /吃起來|喝起來/.test(zh) : zh.includes(SEES[v]!));
const OPINION = /\b(best|worst|cutest|should|beautiful|boring|better|nicer|fun|delicious|scary|interesting|wonderful|too difficult|exciting)\b/;
const AIM: Record<string, [RegExp, RegExp]> = {
  邀請對方參加活動: [/Can you join us|hope you can come/, /love to come/], 謝謝對方: [/very kind of you|without you/, /You're welcome/], 向對方道歉: [/my mistake|so sorry/, /Don't worry about it/], 請對方幫忙: [/Could you/, /^No problem/], 恭喜對方: [/first prize|new captain/, /can't believe I won/], 抱怨買到的東西有問題: [/money back|big hole/, /return your money/], 提醒對方一件事: [/do not forget|Remember to/, /for telling me/], 拒絕對方的邀請: [/However, I have to|so I cannot go/, /Maybe next time/],
};
const aim = (p: string): string => { const l = Object.keys(AIM).filter((k) => AIM[k]![0].test(p)); if (l.length !== 1) throw new Error(`看不出目的：${p}`); return l[0]!; };
const PIECES7: Piece[] = [
  [/For the first (\w+) weeks she ate lunch alone\. .+ (\w+) months later/, /自己吃了幾個星期/, /過了幾個月/, /吃了 (\d+) 個星期的午餐，過了 (\d+) 個月/, [/留著那把舊傘/, /想起第一個朋友/, /offered to share hers/]], [/stopped at (.+?) on Monday\. .+ At (.+?) the bell rang again/, /鐘停在幾點/, /再響起來？/, /^鐘停在(.+)，(.+)再響起來。$/, [/修得好/, /忽略的小地方/, /I looked at the small ones/]],
  [/used (\w+) boxes of paper\. .+ used only (\w+) boxes/, /^三月/, /^四月/, /^三月每班用 (\d+) 箱，四月用 (\d+) 箱。$/, [/怎麼看這件事/, /很值得/, /forty new books/]], [/gave him some (\w+) and a (\w+)\./, /什麼食材/, /什麼用具/, /^奶奶給他(.+)和(.+)。$/, [/想告訴 Gavin/, /不要因為怕輸就不試/, /I lost this contest six times/]],
  [/small house near the (\w+)\. .+ come back to the (\w+), she/, /附近？/, /勸 Helen 回/, /^她的房子在(.+)附近，朋友勸她回(.+)。$/, [/最後怎麼想/, /喜歡現在的生活/, /she only smiled/]], [/that the (\w+) was the most useful .+ said it was the (\w+)\./, /^旅人/, /^廚師/, /^旅人說是(.+)，廚師說是(.+)。$/, [/農夫的意思/, /當時的需要/, /the one you need right now/]],
  [/closed from (\w+) to (\w+)\./, /開始封閉/, /封閉到哪一天/, /^舊橋從(.+)封閉到(.+)。$/, [/早一點出門/, /可能要等/, /only ten people at once/]], [/made (\w+) bottles of honey\. She sold (\w+) bottles/, /做了幾瓶/, /賣掉幾瓶/, /^蜜蜂做了 (\d+) 瓶蜂蜜，Kate 賣掉 (\d+) 瓶。$/, [/送給鄰居/, /鄰居的花園採花蜜/, /gardens feed my bees/]],
];
said(table('flour=麵粉,butter=奶油,milk=牛奶,bowl=碗,spoon=湯匙,plate=盤子,river=河邊,capital=王都,market=市集,harbor=港口,map=地圖,wheel=輪子,boat=船,key=鑰匙,pot=鍋子,knife=刀子,fire=火'));

const RULES7: Record<string, Rule[]> = {
  word: [...word, by(/^(?:想說「.+」，要在 )?(\w+)(?: 是「.+」。「.+」是哪一個字|（.+）前面加字首)/, ([, w]) => (c) => c === negative(w!))], spell, lost: fixed,
  form: [
    by(/^(\w+) 是「.+」。做這件事的人/, ([, v]) => (c) => has(WORKER, c) && c.startsWith(v!.replace(/e$/, ''))), by(/^(\w+) 是名詞/, ([, n]) => (c) => has(KINDLY, c) && c.startsWith(n!.slice(0, 3))), by(/^(\w+) 是形容詞|從 (\w+) 變來/, ([, a, b]) => (c) => c === adverb(a ?? b!)),
    by(/ (?:was|were) ___ when /, () => (c) => !c.includes(' ') && !c.endsWith('ly')), by(/ ___ yesterday\.（/, () => (c) => !c.includes(' ') && c.endsWith('ly')),
  ],
  tense: [
    by(/^(.+) ___ (.+) when .+\.（/, ([, s, t]) => (c) => { const [be, v] = c.split(' '); return be === WAS[phrase(uncap(s!))![1]] && !!v && deed('ing', `${v} ${t}`); }),
    by(/^(.+) usually ___ (.+) after dinner, but last night \w+ ___ (.+)\.（/, ([, s, a, b]) => (c) => { const [x, y] = c.split(' / ') as [string, string]; return deed(phrase(uncap(s!))![1] === 's' ? 'third' : 'base', `${x} ${a}`) && deed('past', `${y} ${b}`); }), cloze,
  ],
  compare: [
    by(/ is not as ___ as /, () => (c) => PLAIN_ADJ.includes(c)), by(/ is much ___ than /, () => (c) => MORE.has(c)), by(/之一。」英文怎麼說/, () => (c) => { const m = /^\w+ is one of the (.+) (\w+) in the country\.$/.exec(c); return !!m && MOST.has(m[1]!) && m[2]!.endsWith('s'); }),
    by(/哪一句說對了/, (_, p) => { const v = Object.fromEntries(lines(p).map(([w, x]) => [w, parseInt(x, 10)])); return (c) => { const [, a, k, b] = /^(\w+) is (.+) (\w+)\.$/.exec(c)!, x = v[a!]!, y = v[b!]!; return { 'as old as': x === y, 'twice as old as': x === 2 * y, 'not as old as': x < y, 'older than': x > y }[k!]!; }; }),
  ],
  verbs: [whole, by(/用法完全正確/, () => fine), by(/^(.+?), (?:and now|but) (?:he|she) (.+?)(?:, too| first)\.$/, ([, a, b]) => (c) => { const [x, y] = c.split(' / ') as [string, string]; return fine(`${a!.replace('___', x)}.`) && goes('s', b!.replace('___', y)); }), cloze],
  join: [
    by(/^If (.+) ___ (.+) tomorrow, /, ([, s, t]) => (c) => deed(phrase(uncap(s!))![1] === 's' ? 'third' : 'base', `${c} ${t}`)), by(/___.+（(.+)。）$/, ([, zh]) => (c) => JOINED.find(([re]) => re.test(zh!))![1] === c.toLowerCase()),
    by(/^(.+)\n哪一句的意思一樣/, ([, t]) => { const turn = (x: string): string => { const m = /^(.+) (before|after) (?:he|she) (.+)\.$/.exec(x)!, a = split(uncap(m[1]!), (s, v) => (phrase(s) ? v : null))!; return (m[2] === 'before' ? [a, m[3]] : [m[3], a]).join(' > '); }; return (c) => turn(c) === turn(t!); }),
  ],
  much: [by(/^___ (\w+) (?:do|did) /, ([, n]) => (c) => c === (has(UNCOUNTED, n!) ? 'How much' : 'How many')), by(/___ (\w+)( left)?\..*（/, ([, n, few]) => (c) => c === `${few ? '' : 'a '}${has(UNCOUNTED, n!) ? 'little' : 'few'}`), by(/數量說法正確/, () => amountOk)],
  mine: [
    by(/^This \w+ is ___\.（這.+是(.+)的。）$/, ([, z]) => (c) => c === { 我: 'mine', 你: 'yours', 她: 'hers', 我們: 'ours', 他們: 'theirs' }[z!.replace(/^.*是/, '')]), by(/^That is ___ \w+\.（那是(我們|他們|我|你|她)的/, ([, z]) => (c) => c === { 我: 'my', 你: 'your', 她: 'her', 我們: 'our', 他們: 'their' }[z!]),
    by(/（這不是(我們|他們|我|你|她)的.+，(我們|他們|我|你|她)的是/, ([, a, b]) => (c) => c === `${{ 我: 'my', 你: 'your', 她: 'her', 我們: 'our', 他們: 'their' }[a!]} / ${{ 我: 'Mine', 你: 'Yours', 她: 'Hers', 我們: 'Ours', 他們: 'Theirs' }[b!]}`),
    by(/(\w+) has the (\w+) one, and (\w+) has the (\w+) one\. So the (\w+) /, ([, a, x, b, , k]) => { const who = k === x ? a! : b!; return (c) => c === (has('Nina Emma Joan Kate Helen', who) ? 'hers' : 'his'); }),
  ],
  enough: [
    by(/^You must be (\d+) or older to .+\. \w+ is (\d+)\./, ([, n, a]) => (c) => { const old = Number(a) >= Number(n); return /is old enough to/.test(c) ? old : /is too young to|not old enough/.test(c) ? !old : false; }), by(/的說法，哪一句的順序/, () => (c) => { const m = /^(.+) (am|is|are) (\w+) enough to (.+)\.$/.exec(c); return !!m && PLAIN_ADJ.concat('brave').includes(m[3]!) && deed('base', m[4]!); }),
    by(/can carry (\d+) kilograms\. The \w+ is (\d+)/, ([, a, b]) => (c) => { const ok = Number(b) <= Number(a); return /light enough|^\w+ is strong enough/.test(c) ? ok : /too heavy|not strong enough/.test(c) ? !ok : false; }),
  ],
  give: [
    by(/^\w+ (\w+) an? \w+ ___ /, ([, v]) => (c) => c === (has('bought made', v!) ? 'for' : 'to')), by(/^(\w+) (\w+) (\w+) (an? \w+)\.\n/, ([, a, v, b, n]) => (c) => c === `${a} ${v} ${n} ${has('bought made', v!) ? 'for' : 'to'} ${b}.`),
    by(/^\w+ gave (\w+) a \w+\. \w+ lent it to (\w+)\. Then \w+ showed it to (\w+), .+\n(.+)$/, ([, b, c1, d, q]) => (c) => c === (/^Who got/.test(q!) ? b : /^Who borrowed/.test(q!) ? c1 : d)),
  ],
  sense: [
    by(/ (\w+) (?:very|really|so|a little) ___\./, () => (c) => !c.includes(' ') && !/[^l]ly$|lly$/.test(c)), by(/^.+ ___ .+（(.+)。）$/, ([, zh]) => (c) => seen(c, zh!)),
    by(/^「(.+)。」英文怎麼說/, ([, zh]) => (c) => (/像/.test(zh!) ? /^(?:The|That|Your|His) \w+ (?:looks|sounds|smells|tastes|feels) like (?!very)/.test(c) : (/^(?:The|Your|Her) (?:\w+ )?\w+ (looks|sounds|smells|tastes|feels) (?:very|a little) (\w+)\.$/.exec(c) ?? []).slice(1).some((x, i) => i === 1 && !/ly$/.test(x)))),
  ],
  wh: [
    by(/^A: ___ .+\?\nB: (.+)$/, ([, b]) => (c) => c === (/^Because/.test(b!) ? 'Why' : / did\.$/.test(b!) ? 'Who' : /^(At|In|Near) /.test(b!) ? 'Where' : /ago|week|Yesterday/i.test(b!) ? 'When' : 'How many')),
    by(/\nA: ___\nB: (.+)$/, ([, b]) => (c) => c.startsWith(/ did\.$/.test(b!) ? 'Who ' : /^(At|In|Near) /.test(b!) ? 'Where ' : /^(He|She) /.test(b!) ? 'What ' : 'When ')),
    by(/問句的寫法完全正確/, () => (c) => { const m = /^(?:Where|When|Why|How often) (did|do|does) (.+)\?$/.exec(c); return !!m && split(m[2]!, (s, v) => { const q = phrase(s), t = cut(v, PAST_AT); return q && (m[1] === 'did' ? t !== null && deed('base', t) : t === null && (m[1] === 'does') === (q[1] === 's') && deed('base', v)) ? true : null; }) === true; }),
  ],
  fact: [by(/誰說的是(事實|意見)/, ([, k], p) => { const v = Object.fromEntries(lines(p)); return (c) => OPINION.test(v[c]!) === (k === '意見'); }), by(/的意見？$/, (_, p) => (c) => OPINION.test(new RegExp(`^${/\d/.exec(c)![0]}\\. (.+)$`, 'm').exec(p)![1]!))],
  letter: [by(/目的是什麼/, (_, p) => (c) => c === aim(p)), by(/哪一句最合適/, (_, p) => (c) => AIM[aim(p)]![1].test(c)), by(/還要再問哪一件事/, (_, p) => (c) => ({ 在哪一天: !/It is on/.test(p), 幾點開始: !/starts at/.test(p), 在哪裡舉行: !/It will be/.test(p), 要帶什麼: !/Please bring/.test(p) })[c]!)],
  read: pieces(PIECES7),
};

const TABLES: Record<number, Record<string, Rule[]>> = { 4: RULES4, 6: RULES6, 7: RULES7 };
for (const [g, t] of Object.entries(TABLES)) for (const [id, rules] of Object.entries(t)) RULES[`${g}/${id}`] = rules;
export const wrongs = older;
