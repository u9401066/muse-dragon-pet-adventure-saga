/**
 * 英語產生器的另一套判斷法：只看題幹和選項，自己讀懂句子、查自己的字典、重新計算。
 * 這裡的字典、動詞變化、文法規則都另外寫一份，不引用出題程式的任何資料。
 */
import type { Question } from '../src/content/schema.ts';

export type Fits = (choice: string) => boolean;
export const table = (text: string): Record<string, string> => Object.fromEntries(text.split(',').map((s) => s.trim().split('=') as [string, string]));

// ── 字典：英文 → 可以接受的中文（| 隔開）；同一個中文對到兩個英文時，題目就不能同時放 ─────

const BOOK: Record<string, string> = {
  動物: 'cat=貓,dog=狗,bird=鳥,fish=魚,pig=豬,cow=乳牛|牛,duck=鴨子,rabbit=兔子,monkey=猴子,lion=獅子,tiger=老虎,bear=熊,elephant=大象,horse=馬,sheep=綿羊|羊,goat=山羊|羊,mouse=老鼠,frog=青蛙,snake=蛇,ant=螞蟻,bee=蜜蜂,turtle=烏龜,fox=狐狸,zebra=斑馬,whale=鯨魚,shark=鯊魚,dolphin=海豚,penguin=企鵝,kangaroo=袋鼠,koala=無尾熊,panda=貓熊,giraffe=長頸鹿,hippo=河馬,wolf=狼,deer=鹿,eagle=老鷹,owl=貓頭鷹,butterfly=蝴蝶,spider=蜘蛛,squirrel=松鼠,crab=螃蟹,octopus=章魚,goose=鵝,camel=駱駝,dinosaur=恐龍,mosquito=蚊子,snail=蝸牛,hen=母雞,bat=蝙蝠|球棒,bug=小蟲',
  顏色: 'red=紅色,blue=藍色,yellow=黃色,green=綠色,black=黑色,white=白色,brown=咖啡色|棕色,pink=粉紅色,purple=紫色',
  水果: 'apple=蘋果,banana=香蕉,orange=柳橙|橘色|橘色的,grape=葡萄,lemon=檸檬,peach=桃子,pear=梨子,mango=芒果,guava=芭樂,strawberry=草莓,watermelon=西瓜,papaya=木瓜,kiwi=奇異果,pineapple=鳳梨',
  食物: 'egg=蛋,rice=米飯|飯,bread=麵包,cake=蛋糕,noodles=麵條|麵,soup=湯,milk=牛奶,juice=果汁,water=水,tea=茶,cookie=餅乾,pizza=披薩,hamburger=漢堡,sandwich=三明治,salad=沙拉,candy=糖果|糖,hot dog=熱狗,ice cream=冰淇淋,donut=甜甜圈,cheese=起司,beef=牛肉,pork=豬肉,chicken=雞肉|雞,seafood=海鮮,dumplings=水餃,steak=牛排,hot pot=火鍋,French fries=薯條,spaghetti=義大利麵,popcorn=爆米花,chocolate=巧克力,coffee=咖啡,soda=汽水,salt=鹽,sugar=糖,butter=奶油,honey=蜂蜜,toast=吐司,pancake=鬆餅,sausage=香腸,ham=火腿,jam=果醬,nut=堅果,gum=口香糖',
  身體部位: 'head=頭,face=臉,eye=眼睛,ear=耳朵,nose=鼻子,mouth=嘴巴,hand=手,arm=手臂,leg=腿,foot=腳,hair=頭髮,tooth=牙齒,finger=手指,neck=脖子,knee=膝蓋,toe=腳趾,lip=嘴唇',
  人: 'father=爸爸,mother=媽媽,brother=兄弟,sister=姊妹,grandfather=爺爺,grandmother=奶奶,baby=嬰兒,boy=男孩,girl=女孩,friend=朋友,dad=爸爸,man=男人,woman=女人,child=小孩',
  職業: 'teacher=老師,student=學生,doctor=醫生,nurse=護理師,farmer=農夫,driver=司機,singer=歌手,police officer=警察,firefighter=消防員,vet=獸醫,dentist=牙醫,writer=作家,artist=藝術家,actor=演員,waiter=服務生,baker=麵包師傅,engineer=工程師,scientist=科學家,reporter=記者,mail carrier=郵差,dancer=舞者,fisherman=漁夫,soldier=軍人,worker=工人,pilot=飛行員,lawyer=律師,shopkeeper=店主',
  文具: 'book=書,pen=原子筆|筆,pencil=鉛筆,eraser=橡皮擦,ruler=尺,marker=麥克筆,crayon=蠟筆,notebook=筆記本,glue=膠水,paper=紙',
  東西: 'desk=書桌,chair=椅子,table=桌子,bed=床,door=門,window=窗戶,box=箱子,cup=杯子,clock=時鐘,lamp=檯燈,key=鑰匙,sofa=沙發,bowl=碗,spoon=湯匙,fork=叉子,knife=刀子,plate=盤子,ball=球,doll=洋娃娃,robot=機器人,kite=風箏,bag=袋子,refrigerator=冰箱,umbrella=雨傘,camera=相機,computer=電腦,cell phone=手機,backpack=背包,wallet=皮夾,mirror=鏡子,towel=毛巾,toothbrush=牙刷,soap=肥皂,shelf=架子,map=地圖,ticket=票,letter=信,gift=禮物,candle=蠟燭,basket=籃子,bottle=瓶子,glass=玻璃杯,dish=盤子,bench=長椅,fan=電風扇,net=網子,web=蜘蛛網,pin=別針,zip=拉鍊,fin=魚鰭,pot=鍋子,mop=拖把,mug=馬克杯,tub=浴缸,story=故事',
  交通工具: 'car=汽車,bike=腳踏車,bus=公車,train=火車,boat=船,plane=飛機,taxi=計程車,MRT=捷運,scooter=機車,truck=卡車,helicopter=直升機,ambulance=救護車,high speed rail=高鐵,ship=輪船|船,van=廂型車,jet=噴射機',
  穿戴在身上的東西: 'hat=帽子,shirt=襯衫,dress=洋裝,skirt=裙子,shoe=鞋子,sock=襪子,pants=長褲,coat=大衣,glove=手套,glasses=眼鏡,watch=手錶,ring=戒指,sweater=毛衣,scarf=圍巾,boots=靴子,raincoat=雨衣,uniform=制服,jeans=牛仔褲,shorts=短褲,tie=領帶,belt=皮帶,pajamas=睡衣,cap=鴨舌帽|帽子',
  大自然: 'sun=太陽,moon=月亮,star=星星,tree=樹,flower=花,sky=天空,cloud=雲,rain=雨,river=河流,mountain=山,sea=海',
  地方: 'park=公園,school=學校,zoo=動物園,library=圖書館,home=家,kitchen=廚房,bathroom=浴室,bedroom=臥室,living room=客廳,classroom=教室,hospital=醫院,bank=銀行,post office=郵局,bookstore=書店,supermarket=超級市場,restaurant=餐廳,museum=博物館,bakery=麵包店,police station=警察局,fire station=消防局,train station=火車站,bus stop=公車站,temple=寺廟,movie theater=電影院,gym=體育館,farm=農場,beach=海灘,swimming pool=游泳池,department store=百貨公司,night market=夜市,flower shop=花店,convenience store=便利商店,hotel=旅館,airport=機場,factory=工廠,playground=遊樂場',
  樣子: 'big=大的,small=小的,tall=高的,long=長的,happy=開心的,sad=難過的,hot=熱的,cold=冷的,new=新的,old=舊的|老的,fast=快的,slow=慢的,good=好的,bad=壞的,angry=生氣的,tired=疲倦的,hungry=肚子餓的,thirsty=口渴的,clean=乾淨的,dirty=髒的,beautiful=美麗的,strong=強壯的,weak=虛弱的,young=年輕的,heavy=重的,light=輕的,cheap=便宜的,expensive=昂貴的,easy=簡單的,difficult=困難的,busy=忙碌的,sick=生病的,excited=興奮的,bored=覺得無聊的,scared=害怕的,worried=擔心的,surprised=驚訝的,delicious=美味的,sweet=甜的,sour=酸的,salty=鹹的,spicy=辣的,thin=瘦的,fat=胖的,quiet=安靜的,noisy=吵鬧的,smart=聰明的,kind=親切的,famous=有名的,interesting=有趣的,polite=有禮貌的,shy=害羞的,brave=勇敢的,careful=小心的,lazy=懶惰的,round=圓的,empty=空的,full=滿的,wet=溼的,top=頂端,job=工作,fun=樂趣,ten=十,six=六,pet=寵物',
  動作: 'run=跑步,jump=跳,swim=游泳,sing=唱歌,dance=跳舞,read=閱讀,write=寫字,draw=畫畫,eat=吃,drink=喝,sleep=睡覺,walk=走路,fly=飛,climb=爬,cook=煮飯,ride=騎,sit=坐,stand=站,open=打開,close=關上,buy=買,sell=賣,give=給,take=拿,bring=帶來,find=找到,lose=弄丟,forget=忘記,remember=記得,wait=等待,help=幫忙,visit=拜訪,teach=教,learn=學習,think=思考,know=知道,listen=聽,speak=說話,ask=發問,answer=回答,wash=洗,cut=切,fix=修理,build=建造,carry=搬,pull=拉,push=推,throw=丟,catch=接住,kick=踢,win=贏,smile=微笑,cry=哭,travel=旅行,practice=練習,plant=種植,dig=挖,hit=打,hop=單腳跳,hug=擁抱',
  天氣: 'sunny=晴朗的,cloudy=多雲的,rainy=下雨的,windy=風大的,snowy=下雪的,foggy=起霧的,warm=溫暖的,cool=涼爽的,dry=乾燥的',
  季節: 'spring=春天,summer=夏天,fall=秋天,winter=冬天',
  學校科目: 'Chinese=國語,English=英語,math=數學,science=自然,social studies=社會,art=美術,music=音樂,PE=體育',
  蔬菜: 'tomato=番茄,potato=馬鈴薯,carrot=紅蘿蔔,onion=洋蔥,cabbage=高麗菜,pumpkin=南瓜,bean=豆子,corn=玉米',
  身體不舒服的狀況: 'fever=發燒,headache=頭痛,toothache=牙痛,stomachache=肚子痛,sore throat=喉嚨痛,cough=咳嗽,runny nose=流鼻水,earache=耳朵痛,backache=背痛',
  運動: 'basketball=籃球,baseball=棒球,soccer=足球,tennis=網球,badminton=羽球,volleyball=排球,table tennis=桌球,dodgeball=躲避球,jogging=慢跑,surfing=衝浪,skating=溜冰,skiing=滑雪',
};
export const DICT: Record<string, string[]> = {}, KIND: Record<string, Set<string>> = {};
for (const [kind, text] of Object.entries(BOOK)) for (const [en, zh] of Object.entries(table(text))) { DICT[en] = [...(DICT[en] ?? []), ...zh.split('|')]; (KIND[en] ??= new Set()).add(kind); }
/** 一個字也可以算進別類 */
for (const [en, more] of Object.entries(table('orange=顏色,fish=食物,chicken=動物,tomato=水果,cook=職業,fly=動物,watch=動作,plant=大自然,swim=運動,run=運動,dance=運動,wet=天氣,hot=天氣,cold=天氣,fall=動作,spring=大自然,cough=動作,farm=動作,farmer=人,student=人,crab=食物,jogging=動作,surfing=動作,skating=動作,skiing=動作,practice=名詞,mop=動作,pumpkin=食物,corn=食物,bean=食物'))) KIND[en]!.add(more);
export const means = (en: string, zh: string): boolean => (DICT[en] ?? []).some((x) => x === zh || `${x}的` === zh);
const shared = (list: readonly string[]): string[] => [...(KIND[list[0]!] ?? [])].filter((k) => list.every((w) => KIND[w]?.has(k)));

// ── 數字、時刻、日期 ───────────────────────

const N = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), T = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** 英文數字 → 數；讀不懂是 NaN */
export function num(text: string): number {
  if (/^\d+$/.test(text)) return Number(text);
  const k = /^(.+?) thousand(?: and)?(?: (.+))?$/.exec(text), h = /^(.+?) hundred(?: and (.+))?$/.exec(text);
  if (k) return num(k[1]!) * 1000 + (k[2] ? num(k[2]) : 0);
  if (h) return num(h[1]!) * 100 + (h[2] ? num(h[2]) : 0);
  const [a, b] = text.split('-');
  if (N.includes(text)) return N.indexOf(text);
  return T.includes(a!) ? (T.indexOf(a!) + 2) * 10 + (b ? num(b) : 0) : NaN;
}
const ORD = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const ord = (text: string): number => { const m = /^(\w+)-(\w+)$/.exec(text); return ORD.includes(text) ? ORD.indexOf(text) + 1 : text === 'thirtieth' ? 30 : m && T.includes(m[1]!) && ORD.indexOf(m[2]!) >= 0 && ORD.indexOf(m[2]!) < 9 ? (T.indexOf(m[1]!) + 2) * 10 + ORD.indexOf(m[2]!) + 1 : NaN; };
/** 時刻 → 分（12 小時制） */
export const clock = (text: string): number => {
  const d = /^(\d+):(\d\d)$/.exec(text), o = /^(.+) o'clock$/.exec(text), w = /^(\w+) (?:oh )?(.+)$/.exec(text);
  return d ? (Number(d[1]) % 12) * 60 + Number(d[2]) : o ? (num(o[1]!) % 12) * 60 : w ? (num(w[1]!) % 12) * 60 + num(w[2]!) : NaN;
};
export const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WEEK = '日一二三四五六', MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** May 3rd、May third → 一年裡的第幾天（平年） */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const date = (text: string): number => { const [m, d] = text.split(' ') as [string, string], i = MONTH.indexOf(m), n = /^\d/.test(d) ? parseInt(d, 10) : ord(d), ends = /^\d*1\d(th)$|1st$|2nd$|3rd$|[04-9]th$/; return i < 0 || (/^\d/.test(d) && !ends.test(d)) || !(n >= 1 && n <= DAYS[i]!) ? NaN : DAYS.slice(0, i).reduce((a, b) => a + b, 0) + n; };

// ── 名詞與動詞的變化 ─────────────────────────

const PLURAL = table('mouse=mice,knife=knives,goose=geese,wolf=wolves,scarf=scarves,child=children,man=men,woman=women,shelf=shelves,sheep=sheep,fish=fish,deer=deer,tomato=tomatoes,potato=potatoes,mango=mangoes,foot=feet,tooth=teeth');
export const many = (w: string): string => PLURAL[w] ?? (/(s|x|ch|sh)$/.test(w) ? `${w}es` : /[bcdfghjklmnpqrstvwxz]y$/.test(w) ? w.replace(/y$/, 'ies') : `${w}s`);
const MASS = new Set(['tea', 'water', 'milk', 'juice', 'rice', 'bread', 'soup']);
const PAST = table('sing=sang,draw=drew,write=wrote,do=did,sweep=swept,make=made,eat=ate,drink=drank,go=went,ride=rode,take=took,feed=fed,buy=bought,swim=swam,run=ran,fly=flew,get=got,speak=spoke,tell=told,catch=caught,teach=taught');
export const third = (v: string): string => (/(s|x|ch|sh|o)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? v.replace(/y$/, 'ies') : `${v}s`);
export const ing = (v: string): string => (/[^aeiouy]e$/.test(v) ? v.replace(/e$/, 'ing') : /^(swim|run|mop|get)$/.test(v) ? `${v}${v.at(-1)}ing` : `${v}ing`);
export const past = (v: string): string => PAST[v] ?? (/e$/.test(v) ? `${v}d` : /[^aeiou]y$/.test(v) ? v.replace(/y$/, 'ied') : v === 'mop' ? 'mopped' : `${v}ed`);
export const DEEDS = table('play basketball=打籃球,play soccer=踢足球,play the piano=彈鋼琴,play chess=下棋,watch TV=看電視,watch birds=賞鳥,listen to music=聽音樂,sing songs=唱歌,dance in the park=在公園跳舞,draw pictures=畫圖,write letters=寫信,do housework=做家事,wash the dishes=洗碗,wash the car=洗車,clean the room=打掃房間,sweep the floor=掃地,mop the floor=拖地,cook dinner=煮晚餐,make cakes=做蛋糕,bake cookies=烤餅乾,eat noodles=吃麵,eat breakfast=吃早餐,drink milk=喝牛奶,drink tea=喝茶,go fishing=去釣魚,go swimming=去游泳,go jogging=去慢跑,go to the park=去公園,ride a bike=騎腳踏車,take a bus=搭公車,take pictures=拍照,walk the dog=遛狗,feed the cat=餵貓,study English=讀英語,study math=讀數學,practice the piano=練鋼琴,visit friends=拜訪朋友,plant flowers=種花,water the flowers=澆花,buy bread=買麵包,swim in the pool=在游泳池游泳,run in the park=在公園跑步,jump rope=跳繩,fly a kite=放風箏,use the computer=用電腦,get up early=早起,climb mountains=爬山,speak English=說英語,tell stories=說故事,catch bugs=抓蟲,fix bikes=修腳踏車,carry water=提水,teach English=教英語,brush the dog=幫狗刷毛,paint pictures=畫水彩畫');
export const ABLE = { ...DEEDS, ...table('swim=游泳,sing=唱歌,dance=跳舞,cook=煮飯,draw=畫畫,climb trees=爬樹,read English=讀英文,make a cake=做蛋糕') };
type Form = 'base' | 'third' | 'ing' | 'past';
export const FORM: Record<Form, (v: string) => string> = { base: (v) => v, third, ing, past };
export const DID: Record<Form, Record<string, string>> = Object.fromEntries((Object.keys(FORM) as Form[]).map((f) => [f, Object.fromEntries(Object.entries(DEEDS).map(([p, zh]) => [p.replace(/^\w+/, FORM[f]), zh]))])) as Record<Form, Record<string, string>>;

// ── 讀英文句子，譯成中文；不合文法就是 null ─────────────────

export const NAME = ['Ben', 'Nina', 'Emma', 'Gavin', 'Allen', 'Hans', 'Joan', 'Kate', 'Peter', 'Helen'];
type Num = 'I' | 's' | 'p';
export const PEOPLE: Record<string, [string, Num]> = { I: ['我', 'I'], you: ['你', 'p'], he: ['他', 's'], she: ['她', 's'], we: ['我們', 'p'], they: ['他們', 'p'], it: ['那', 's'], 'the boy': ['那男孩', 's'], 'the girl': ['那女孩', 's'], 'the students': ['那學生', 'p'] };
for (const [en, zh] of Object.entries(table('brother=哥哥,sister=妹妹,father=爸爸,mother=媽媽,uncle=叔叔,aunt=阿姨,parents=爸媽,friends=朋友們'))) for (const [o, z] of [['my', '我'], ['your', '你']] as const) PEOPLE[`${o} ${en}`] = [`${z}${zh}`, /s$/.test(en) ? 'p' : 's'];
const OWN = table('my=我,your=你,his=他,her=她,our=我們,their=他們,the=那');
export const things: Record<string, [string, Num]> = {};
for (const [en, zhs] of Object.entries(DICT)) if (/^[a-z]+$/.test(en)) { things[en] = [zhs[0]!, 's']; if (many(en) !== en) things[many(en)] = [zhs[0]!, 'p']; }
Object.assign(things, { pen: ['原子筆', 's'], pens: ['原子筆', 'p'], glasses: ['玻璃杯', 'p'], watch: ['手錶', 's'], orange: ['柳橙', 's'] });
const THIS = /^(this|that|these|those)$/;
export const uncap = (s: string): string => (/^I\b/.test(s) || NAME.some((n) => s.startsWith(n)) ? s : s[0]!.toLowerCase() + s.slice(1));
/** 名詞片語：[中文, 單複數] */
export function phrase(text: string): [string, Num] | null {
  if (PEOPLE[text]) return PEOPLE[text]!;
  if (NAME.includes(text)) return [text, 's'];
  const pair = /^(\w+) and (\w+)$/.exec(text);
  if (pair && NAME.includes(pair[1]!) && (pair[2] === 'I' || NAME.includes(pair[2]!))) return [`${pair[1]}和${pair[2] === 'I' ? '我' : pair[2]}`, 'p'];
  const owner = /^((?:my|the|your) \w+)'s (\w+)$/.exec(text);
  if (owner) { const a = PEOPLE[owner[1]!], b = things[owner[2]!]; return a && b && a[1] === 's' ? [a[0] + b[0], b[1]] : null; }
  const m = /^(\w+) (\w+)$/.exec(text), o = m && OWN[m[1]!], b = m && things[m[2]!];
  return o && b ? [o + b[0], b[1]] : null;
}
export const ADJ = table('happy=開心,sad=難過,tired=累,hungry=餓,thirsty=口渴,angry=生氣,tall=高,black=黑色,white=白色,red=紅色,blue=藍色,big=大,small=小,new=新,old=舊,clean=乾淨,dirty=髒,busy=忙,sick=生病,excited=興奮,bored=無聊,worried=擔心,orange=橘色,yellow=黃色,green=綠色,brown=咖啡色,pink=粉紅色,purple=紫色');
const TIMES: Record<string, [string, 'habit' | 'past' | 'now']> = { 'every day': ['每天', 'habit'], 'every weekend': ['每個週末', 'habit'], yesterday: ['昨天', 'past'], 'last week': ['上個星期', 'past'], 'last month': ['上個月', 'past'], 'two days ago': ['兩天前', 'past'], 'last night': ['昨天晚上', 'past'], now: ['', 'now'], 'right now': ['', 'now'], tomorrow: ['明天', 'now'], 'next week': ['下個星期', 'now'], 'next Sunday': ['下個星期日', 'now'] };
DAY.forEach((d, i) => { TIMES[`every ${d}`] = [`每個星期${WEEK[i]}`, 'habit']; TIMES[`last ${d}`] = [`上個星期${WEEK[i]}`, 'past']; TIMES[`on ${d}s`] = [`星期${WEEK[i]}`, 'habit']; });
for (const t of ['tomorrow', 'next week', 'next Sunday']) TIMES[t] = [TIMES[t]![0], 'later' as 'now'];
export const OFTEN = table('always=總是,usually=通常,sometimes=有時候,never=從來不'), SITE = table('in the park=在公園,at school=在學校,at home=在家,in the garden=在花園'), SPOT = table('in=裡面,on=上面,under=下面,by=旁邊,next to=隔壁,across from=對面,behind=後面,in front of=前面');
const BE = { I: 'am', s: 'is', p: 'are' }, WAS = { I: 'was', s: 'was', p: 'were' };
/** 去掉句尾的時間；讀不出時間時 kind 是空的 */
const timed = (text: string): { rest: string; zh: string; kind: string } => { const t = Object.keys(TIMES).filter((x) => text.endsWith(` ${x}`)).sort((a, b) => b.length - a.length)[0]; return t ? { rest: text.slice(0, -t.length - 1), zh: TIMES[t]![0], kind: TIMES[t]![1] } : { rest: text, zh: '', kind: '' }; };
/** 句尾還可以有地點 */
function deed(form: Form, text: string): string | null {
  const at = Object.keys(SITE).find((x) => text.endsWith(` ${x}`));
  return DID[form][text] ?? (at && DID[form][text.slice(0, -at.length - 1)] ? SITE[at]! + DID[form][text.slice(0, -at.length - 1)]! : null);
}
/** be 動詞後面的話 */
function after(text: string, not: string): string | null {
  const t = timed(text), act = deed('ing', t.rest);
  if (act && (t.kind === 'now' || !t.kind)) return not ? `現在沒有在${act}` : `正在${act}`;
  if (t.kind) return null;
  if (ADJ[text]) return `${not || '是'}${ADJ[text]}`;
  const p = /^(in front of|next to|across from|\w+) (the \w+)$/.exec(text), place = p && phrase(p[2]!);
  return p && place && SPOT[p[1]!] ? `在${place[0].slice(1)}${SPOT[p[1]!]}` : null;
}
/** 主詞後面的話：中文裡，時間在主詞後面 */
function predicate(n: Num, text: string): string | null {
  const be = /^(\w+?)(n't| not)? (.+)$/.exec(text);
  if (be && be[1] === BE[n]) return after(be[3]!, be[2] ? '不' : '');
  const can = /^(can|can't|cannot) (.+)$/.exec(text);
  if (can) return ABLE[can[2]!] ? `${can[1] === 'can' ? '' : '不'}會${ABLE[can[2]!]}` : null;
  const { rest, zh, kind } = timed(text), no = /^(do|does|did)(?:n't| not) (.+)$/.exec(rest);
  if (no) {
    const like = /^like (\w+)$/.exec(no[2]!), act = deed('base', no[2]!);
    if (no[1] === 'did') return act && kind === 'past' ? `${zh}沒有${act}` : null;
    if (no[1] !== (n === 's' ? 'does' : 'do')) return null;
    return like ? (things[like[1]!]?.[1] === 'p' ? `不喜歡${things[like[1]!]![0]}` : null) : act && kind === 'habit' ? (/^每/.test(zh) ? `不是${zh}${act}` : `${zh}不${act}`) : null;
  }
  const freq = /^(always|usually|sometimes|never) (.+)$/.exec(rest), body = freq ? freq[2]! : rest, now = deed(n === 's' ? 'third' : 'base', body);
  if (freq) return now && !kind ? OFTEN[freq[1]!]! + now : null;
  if (now && kind === 'habit') return zh + now;
  const was = deed('past', body);
  if (was && kind === 'past') return zh + was;
  if (kind) return null;
  const like = /^likes? (\w+)$/.exec(rest);
  if (like && /^likes/.test(rest) === (n === 's')) return things[like[1]!]?.[1] === 'p' ? `喜歡${things[like[1]!]![0]}` : null;
  const have = /^(have|has) (.+?)(?: and (.+))?$/.exec(rest);
  if (have && (have[1] === 'has') === (n === 's')) { const a = amount(have[2]!), b = have[3] ? amount(have[3]) : ''; return a && b !== null ? `有${a}${b ? `和${b}` : ''}` : null; }
  return null;
}
/** a cat、two old hats → 1貓、2舊帽子 */
export function amount(text: string): string | null {
  const m = /^(\S+)(?: (\w+))? (\w+)$/.exec(text);
  if (!m) return null;
  const n = things[m[3]!], next = m[2] ?? m[3]!, adj = m[2] ? ADJ[m[2]] : '', art = /^[aeiou]/.test(next) && !/^uni/.test(next) ? 'an' : 'a';
  if (!n || adj === undefined) return null;
  if (m[1] === art) return n[1] === 's' ? `1${adj}${n[0]}` : null;
  const k = num(m[1]!);
  return k > 1 && (n[1] === 'p' || PLURAL[m[3]!] === m[3]) ? `${k}${adj}${n[0]}` : null;
}
export const split = <R,>(text: string, use: (head: string, tail: string) => R | null): R | null => { const w = text.split(' '); for (let i = w.length - 1; i > 0; i--) { const r = use(w.slice(0, i).join(' '), w.slice(i).join(' ')); if (r !== null) return r; } return null; };
const ROOM = table('in the classroom=教室裡,on the table=桌子上,in the kitchen=廚房裡,under the bed=床底下,on the sofa=沙發上'), LESSON = table('music=音樂,art=美術,math=數學,science=自然'), SKY = table('sunny=出太陽,cloudy=雲很多,rainy=下雨,windy=風很大'), HEAT = table('hot=熱,warm=溫暖,cool=涼爽,cold=冷');
const mine = (text: string): string | null => { const p = phrase(text), o = /^(my|your|his|her|our|their) /.test(text); return p && o ? p[0] : null; };
/** 固定的幾種句子 */
const FIXED: [RegExp, (m: string[]) => string | null][] = [
  [/^(This|That) is (an? \w+)\.$/, ([, t, x]) => { const a = amount(x!); return a && `${t === 'This' ? '這' : '那'}是${a}`; }],
  [/^This is my friend (\w+)\.$/, ([, x]) => (NAME.includes(x!) ? `這是我朋友${x}` : null)],
  [/^My new friend is (\w+)\.$/, ([, x]) => (NAME.includes(x!) ? `我新朋友是${x}` : null)],
  [/^This is (.+)\.$/, ([, x]) => { const p = mine(x!); return p && phrase(x!)![1] === 's' ? `這是${p}` : null; }],
  [/^These are (.+)\.$/, ([, x]) => { const p = mine(x!); return p && phrase(x!)![1] === 'p' ? `這是${p}` : null; }],
  [/^Is this (your \w+)\?$/, ([, x]) => { const p = mine(x!); return p && `這是${p}嗎`; }],
  [/^Where is (.+)\?$/, ([, x]) => { const p = mine(x!); return p && phrase(x!)![1] === 's' ? `${p}在哪裡` : null; }],
  [/^Today is a sunny (\w+)\.$/, ([, d]) => (DAY.includes(d!) ? `今天是晴朗星期${WEEK[DAY.indexOf(d!)]}` : null)],
  [/^We have (\w+) class on (\w+)\.$/, ([, x, d]) => (LESSON[x!] && DAY.includes(d!) ? `我們星期${WEEK[DAY.indexOf(d!)]}有${LESSON[x!]}課` : null)],
  [/^My birthday is in (\w+)\.$/, ([, m]) => (MONTH.includes(m!) ? `我生日在${MONTH.indexOf(m!) + 1}月` : null)],
  [/^We speak English with (\w+) at school\.$/, ([, x]) => (NAME.includes(x!) ? `我們在學校和${x}說英語` : null)],
  [/^I (.+) with (\w+)\.$/, ([, x, w]) => (NAME.includes(w!) && DID.past[x!] ? `我和${w}一起${DID.past[x!]}` : null)],
  [/^No, it isn't (my \w+)\.$/, ([, x]) => mine(x!) && `不那不是${mine(x!)}`], [/^Yes, this is (my \w+)\.$/, ([, x]) => mine(x!) && `對這是${mine(x!)}`], [/^Thank you, (\w+)\.$/, ([, x]) => (NAME.includes(x!) ? `謝謝你${x}` : null)],
  [/^No, I didn't (.+)\.$/, ([, x]) => (DEEDS[x!] ? `不我沒有${DEEDS[x!]}` : null)], [/^Yes, I can (.+)\.$/, ([, x]) => (DEEDS[x!] ? `對我會${DEEDS[x!]}` : null)],
  [/^There (is|are) (.+?) ((?:in|on|under) the \w+)\.$/, ([, be, x, w]) => { const a = amount(x!); return a && ROOM[w!] && (be === 'is') === a.startsWith('1') && !/^1\d/.test(a) ? `${ROOM[w!]}有${a}` : null; }],
  [/^Are there any (\w+) ((?:in|on|under) the \w+)\?$/, ([, x, w]) => (things[x!]?.[1] === 'p' && ROOM[w!] ? `${ROOM[w!]}有${things[x!]![0]}嗎` : null)],
  [/^It (is|was) (\w+) and (\w+) (.+)\.$/, ([, be, h, k, t]) => { const day = t === 'today' ? ['今天', 'now'] : t === 'now' ? ['現在', 'now'] : TIMES[t!]; return day && HEAT[h!] && SKY[k!] && (be === 'was') === (day[1] === 'past') ? `${day[0]}很${HEAT[h!]}，而且${SKY[k!]}` : null; }],
  [/^(Does|Do|Did) (.+)\?$/, ([, h, x]) => split(x!, (s, v) => { const p = phrase(s), t = timed(v), act = deed('base', t.rest), like = /^like (\w+)$/.exec(v); if (!p || (h !== 'Did' && (h === 'Does') !== (p[1] === 's'))) return null; if (like && h !== 'Did') return things[like[1]!]?.[1] === 'p' ? `${p[0]}喜歡${things[like[1]!]![0]}嗎` : null; return act && t.kind === (h === 'Did' ? 'past' : 'habit') ? `${p[0]}${t.zh}${h === 'Did' ? '有' : ''}${act}嗎` : null; })],
  [/^(Is|Are) (.+)\?$/, ([, h, x]) => split(x!, (s, v) => { const p = phrase(s), a = p && after(v, ''); return a && BE[p[1]] === h!.toLowerCase() ? `${p[0]}${a}嗎` : null; })],
  [/^(Was|Were) (.+)\?$/, ([, h, x]) => split(x!, (s, v) => { const p = phrase(s), t = timed(v); return p && t.kind === 'past' && ADJ[t.rest] && WAS[p[1]] === h!.toLowerCase() ? `${p[0]}${t.zh}是${ADJ[t.rest]}嗎` : null; })],
  [/^Can (.+)\?$/, ([, x]) => split(x!, (s, v) => { const p = phrase(s); return p && ABLE[v] ? `${p[0]}會${ABLE[v]}嗎` : null; })],
  [/^(Where|When|Why) (does|do|did) (.+)\?$/, ([, w, h, x]) => split(x!, (s, v) => { const p = phrase(s), t = timed(v), act = deed('base', t.rest); return p && act && (h === 'did' ? t.kind === 'past' : !t.kind && (h === 'does') === (p[1] === 's')) ? `${p[0]}${t.zh}${{ Where: '在哪裡', When: '什麼時候', Why: '為什麼' }[w as 'Why']}${act}` : null; })],
];
/** 句子的大小寫都對：句首、人名、星期、月份、語言、I 要大寫，其他不行 */
export const caps = (text: string): boolean => text.replace(/[.?!,]/g, '').split(' ').every((w, i) => { const x = w.replace(/'s$/, ''), up = i === 0 || x === 'I' || [...NAME, ...DAY, ...MONTH, 'English', 'Chinese', 'TV'].some((p) => p.toLowerCase() === x.toLowerCase() || (DAY.includes(p) && `${p}s`.toLowerCase() === x.toLowerCase())) || x === 'i'; return up === /^[A-Z]/.test(x); });
export function read(text: string): string | null {
  if (!caps(text)) return null;
  for (const [re, use] of FIXED) { const m = re.exec(text), zh = m && use(m); if (zh) return zh; }
  if (!/^[^,?.]+\.$/.test(text)) return null;
  return split(uncap(text.slice(0, -1)), (s, v) => { const p = phrase(s), x = p && predicate(p[1], v); return x ? p![0] + x : null; });
}
const UNIT = '[顆個隻根片本枝支把張扇輛頂件棵朵臺封條面]';
/** 中文句意去掉量詞、語氣和不影響意思的字，好和上面的譯文比較 */
export const plain = (zh: string): string => zh.replace(/（[^（）]*）/g, '').replace(/[\s。？！，「」]/g, '').replace(new RegExp(`(那|這)(些|${UNIT})(?!$)`, 'g'), '$1').replace(new RegExp(`一(?=${UNIT})`, 'g'), '1').replace(/兩(?!天)/g, '2').replace(new RegExp(`(\\d+)${UNIT}`, 'g'), '$1')
  .replace(/的/g, '').replace(/那(?!是|不)/g, '').replace(/每天都/g, '每天').replace(/現在正在/g, '正在').replace(/在在/g, '在').replace(/平常/g, '').replace(/不是/g, '不').replace(/很/g, '是').replace(/原子筆/g, '筆');
export const says = (en: string, zh: string): boolean => { const x = read(en); return x !== null && plain(x) === plain(zh); };
export const fill = (text: string, c: string): string => c.split(' / ').reduce((t, x) => t.replace('___', x), text);

// ── 簡答、問答、情境 ────────────────────────

/** 簡答：正反、代名詞、助動詞都要跟著問句 */
export function short(question: string, yes: boolean): Fits {
  const [, aux, tail] = /^(\w+) (.+)\?$/.exec(question)!, low = aux!.toLowerCase();
  let who = 'it';
  if (/^there\b/.test(tail!)) who = 'there';
  else { const s = Object.keys(PEOPLE).filter((x) => tail!.startsWith(`${x} `)).sort((a, b) => b.length - a.length)[0], two = /^\w+ and \w+/.test(tail!) || /^(my|your|the) (\w+)/.test(tail!) && things[/^(?:my|your|the) (\w+)/.exec(tail!)![1]!]?.[1] === 'p'; who = s === 'you' ? 'I' : s ? (PEOPLE[s]![1] === 'p' ? (s === 'we' ? 'you' : 'they') : /she|sister|mother|aunt|girl/.test(s) ? 'she' : 'he') : two ? 'they' : 'it'; }
  const verb = who === 'I' && low === 'are' ? 'am' : who === 'I' && low === 'were' ? 'was' : low;
  return (c) => c === (yes ? `Yes, ${who} ${verb}.` : verb === 'am' ? "No, I'm not." : `No, ${who} ${verb === 'can' ? "can't" : `${verb}n't`}.`);
}
const COLOR = '(red|blue|yellow|green|black|white|brown|pink|purple)', NUMBER = '[a-z]+(-[a-z]+)?( hundred( and [a-z]+(-[a-z]+)?)?)?', SHOP = '(bank|library|park|zoo|school|museum|hospital|bakery|hotel|supermarket|restaurant|bookstore|temple|gym|post office|police station|train station)';
const DOING = new RegExp(`^I'm (${Object.keys(DID.ing).join('|')})\\.$`), DONE = new RegExp(`^I (${Object.keys(DID.past).join('|')})\\.$`), JOB = Object.keys(DICT).filter((w) => KIND[w]!.has('職業')).join('|');
/** 問句 → 說得通的回答（寬鬆地收：可能說得通就算） */
const REPLY: [RegExp, RegExp[]][] = [
  [/^What's your name\?/, [new RegExp(`^(I'm|My name is) (${NAME.join('|')})\\.`)]], [/^How old are you/, [/^I'm [a-z]+ years old/]], [/^How are you/, [/^I'm (fine|great|OK)/, /^I have a /]],
  [/^What's (this|that)\?/, [/^It's an? \w+\.$/]], [/^What color is/, [new RegExp(`^It's ${COLOR}\\.`), new RegExp(`^The \\w+ is ${COLOR}\\.`)]], [/^Who's he/, [/^He's /]], [/^How many/, [new RegExp(`^I have ${NUMBER}( \\w+)?\\.$`)]],
  [/^Where's my|^Where is the/, [/^It's (on|under|by|next to|across from|behind) the /, /^The \w+ is (on|under|by) /, /^I'm going to/]], [/^What time is it/, [new RegExp(`^It's (${N.slice(1, 13).join('|')}) (o'clock|${[...N.slice(10), ...T].join('|')})`)]], [/^What day/, [new RegExp(`^It's (${DAY.join('|')})\\.`)]],
  [/^How's the weather/, [/^It's (sunny|rainy|cloudy|windy)/]], [/^Can you/, [/^(Yes, I can|No, I can't)/]], [/^Do you like/, [/^(Yes, I do|No, I don't)/, /^Yes, I like/, /^No, I don't like/]],
  [/^What does your father do/, [new RegExp(`^He's an? (${JOB})\\.`)]], [/favorite subject/, [/^It's (Chinese|English|math|science|art|music|PE|social studies)\./, /^I like .* the most/, /^I'm studying/]], [/^What's wrong/, [/^I have an? /, /^Because/, /^No, thanks/, /^I want/, DONE, DOING]],
  [/^How do you go to school/, [/^By /, /^I walk/]], [/^How much is/, [/^It's .* dollars/]], [/^When is your birthday/, [/^It's on /]], [/^Where are you going/, [/^I'm going/, /^I walk/, /^It's (next to|across from|behind)/, /^I want/, /^Because/, DOING]],
  [/^What are you doing/, [DOING, /^I'm going to/, /^I have an? /, /^Because/]], [/^What did you do yesterday/, [DONE, /^I have an? /, /^Because/]], [/^What time do you get up/, [/^At /]], [/^Whose/, [/^It's (my|the) \w+'s\.$/]],
  [/^Would you like/, [/^Yes, please/, /^No, thanks/, /^I want/, /^Sure/, /^I have a/, DONE]], [/^May I use/, [/^Sure/, /^Yes, please/, /^No, thanks/, /^It's my \w+'s/, DOING]], [/^How often/, [/^(Once|Twice|Three times) a /, /^Every day/]],
  [/^How was the weather/, [/^It was /]], [/look like/, [/^She's (tall|thin|short)\. She has/]], [/^Why are you late/, [/^Because/, /^I have a/, /^It was/, /^By /, /^I walk/, DONE, DOING, /^I'm going/]], [/for lunch/, [/^I want some/, /^Yes, please/, /^No, thanks/]],
];
const pairs = (q: string, a: string): boolean => { const hit = REPLY.filter(([re]) => re.test(q)); if (hit.length !== 1) throw new Error(`認不出問句：${q}`); return hit[0]![1].some((re) => re.test(a)); };

/** 每一句話適合的情境 */
const WHEN: Record<string, RegExp> = {
  'Good morning!': /早上|剛睡醒/, 'Good afternoon!': /下午/, 'Good night!': /睡覺/, 'Goodbye!': /分開/, 'Hello!': /看見|遇見|第一次見到|見到/, 'Nice to meet you!': /第一次見到/, 'Thank you!': /送你/, "You're welcome.": /你說 Thank you/, "I'm sorry.": /踩到/, "That's OK.": /不怪他/, "I'm sorry, too.": /^$/,
  'Happy birthday!': /生日/, 'Happy New Year!': /新年/, 'Good job!': /得獎/, 'Yes, please.': /你想喝/, 'No, thank you.': /吃不下/, 'Say it again, please.': /再說一次/, 'Be quiet, please.': /不要吵/, 'Sit down, please.': /坐下/, 'Stand up, please.': /站起來/, 'Come in, please.': /進門/, 'Go home, please.': /^$/, 'Sing a song, please.': /唱歌/, 'Line up, please.': /排隊/, 'Open your books, please.': /打開書/, 'Close your books, please.': /闔上書/,
  "What's your name?": /什麼名字/, 'How old are you?': /幾歲/, 'How are you?': /好不好/, 'What time is it?': /幾點/, 'What day is today?': /星期幾/, "How's the weather?": /天氣/, "What's this?": /那是什麼/, "What's that?": /那是什麼/, "Who's that?": /那是誰/, "Where's that?": /在哪/, 'Where is it?': /在哪/, "Let's play!": /一起玩/, "Don't play!": /不要玩/, 'Go home!': /回家/, "Don't run!": /走廊奔跑/, "Let's run!": /一起跑/, 'Run fast!': /跑快/,
  "Don't touch it!": /很燙/, 'Touch it, please.': /摸摸看/, "Let's eat!": /來吃/, 'Get well soon!': /生病/, 'This is my sister.': /介紹自己的妹妹/, "I'm your sister.": /^$/, 'Where is my sister?': /找妹妹/, 'Is this my sister?': /^$/, 'Help me, please.': /幫忙/, "Don't eat!": /不要吃/, 'Sit down and write.': /寫/, 'Open the window, please.': /窗戶打開/, 'Close the window, please.': /關窗/, 'Open the book, please.': /書/, 'Close the book, please.': /闔/, 'Clean the window, please.': /擦/, 'Open the door, please.': /開門/,
  'Good luck!': /加油/, 'Look at my picture.': /你畫的圖/, 'Listen to me.': /聽你說/, 'Listen to me, please.': /聽你說/, 'Close your book.': /闔/, 'Look at the clock.': /時鐘/, 'Look at the board, please.': /黑板/,
};
const TODO = table('open=打開,close=關上,touch=摸,look at=看,draw=畫,find=找,wash=洗,use=用'), TODOS = table('the door=門,the window=窗戶,the box=箱子,the bag=袋子,the cat=貓,the bird=鳥,the flower=花,the tree=樹,a tree=一棵樹,a dog=一隻狗,a star=一顆星星,a flower=一朵花,the cup=杯子,the bowl=碗,the spoon=湯匙,the plate=盤子');
const command = (en: string): string => { const no = /^Don't /.test(en), x = en.replace(/^Don't /, '').replace(/, please|\.|^Then /g, ''), low = x[0]!.toLowerCase() + x.slice(1), v = Object.keys(TODO).find((k) => low.startsWith(`${k} `))!; return `${no ? '不要' : ''}${TODO[v]}${TODOS[low.slice(v.length + 1)]}`; };

/** 五年級「說的是哪一個」：線索裡的關鍵詞 → 答案 */
const CLUE: [RegExp, string][] = Object.entries({
  'sick animals': 'vet', 'care of your teeth': 'dentist', 'put out fires': 'firefighter', 'fly a plane': 'pilot', 'food to your table': 'waiter', 'bring letters': 'mail carrier', 'make bread': 'baker', 'catch fish': 'fisherman', 'write storybooks': 'writer', 'bad people': 'police officer', 'grow rice': 'farmer', 'many movies': 'actor',
  'take them home': 'library', 'see a doctor': 'hospital', 'send letters': 'post office', 'buy bread': 'bakery', 'buy storybooks': 'bookstore', 'lions and monkeys': 'zoo', 'watch a movie': 'movie theater', 'Planes land': 'airport', 'Travelers sleep': 'hotel', 'Cows and chickens': 'farm', 'in the sand': 'beach', 'save your money': 'bank',
  'long neck': 'giraffe', bamboo: 'panda', 'cannot fly': 'penguin', 'eight legs': 'spider', 'baby in its pocket': 'kangaroo', 'flies at night': 'owl', 'house on its back': 'snail', 'eight arms': 'octopus', 'beautiful wings': 'butterfly', desert: 'camel', 'biggest animal': 'whale', 'eats nuts': 'squirrel',
  'use it in the rain': 'umbrella', 'keeps food cold': 'refrigerator', 'clean your teeth': 'toothbrush', 'see your face': 'mirror', 'put your money': 'wallet', 'shows you the way': 'map', 'take pictures': 'camera', 'carry your books': 'backpack', 'dry your body': 'towel', 'gives light': 'candle', 'around your neck': 'scarf', 'on your finger': 'ring', 'see better': 'glasses', 'in bed at night': 'pajamas', 'on your arm': 'watch', 'on rainy days': 'raincoat',
  'hot season': 'summer', 'cold season': 'winter', 'add numbers': 'math', 'sing songs': 'music', 'draw and paint': 'art', 'run and play ball': 'PE', 'Bees make it': 'honey', 'put it in soup': 'salt', 'to the hospital fast': 'ambulance', 'not a plane': 'helicopter', Rabbits: 'carrot', 'very hot. You are sick': 'fever', 'through a ring': 'basketball', 'Players kick': 'soccer', 'on snow': 'skiing', 'big waves': 'surfing',
}).map(([k, v]) => [new RegExp(k), v]);

/** 問句要問什麼 → 疑問詞 */
const ASKED: [RegExp, string][] = [[/誰的|輪到誰/, 'Whose'], [/誰/, 'Who'], [/為什麼/, 'Why'], [/哪裡(?!有)/, 'Where'], [/什麼時候/, 'When'], [/多久.*一次/, 'How often'], [/幾歲/, 'How old'], [/多高/, 'How tall'], [/多長/, 'How long'], [/多少錢/, 'How much'], [/幾點/, 'What'], [/幾/, 'How many'], [/怎麼|好嗎/, 'How'], [/什麼/, 'What']];
const asks = (zh: string): string | null => ASKED.find(([re]) => re.test(zh))?.[1] ?? null;
/** 看回答的樣子反推疑問詞；連同問句剩下的部分一起看 */
const TOLD: [RegExp, string][] = [[/\| Because/, 'Why'], [/\| .*dollars/, 'How much'], [/\| .*centimeters|\| .*meters/, 'How tall'], [/\| .*(a week|a month)\./, 'How often'], [/^is your brother.*\| He's nine|twins.*years old/, 'How old'], [/movie \| Two hours/, 'How long'], [/^(apples|students|books) /, 'How many'], [/\| (It's|They're) .*'s\.$|my turn/, 'Whose'], [/^(is that girl|is your math teacher|lives|is singing|cooks|wants)/, 'Who'],
  [/\| (It's on|At |Last |Two years)/, 'When'], [/\| (By bus|He rides|It's cloudy|She's fine|It was great)/, 'How'], [/\| (I live|I went to|In |It's next to|It's by|They're in)/, 'Where'], [/\| /, 'What']];

// ── 少了什麼：把選項說的東西補回去，看句子通不通 ─────────────

const EDIT = /^(s|'s|ing|ed|er|[.,?])$/;
const insert = (words: string[], i: number, x: string): string => (EDIT.test(x) ? words.map((w, j) => (j === i ? w + x : w)).join(' ') : [...words.slice(0, i + 1), x, ...words.slice(i + 1)].join(' '));
export function repair(broken: string, c: string): string | null {
  const m = /^(.+) 後面補上 (.+)$/.exec(c), up = /^(\S+) 的開頭改成大寫$/.exec(c), front = /^句子最前面補上 (.+)$/.exec(c), tail = /^句子最後補上 (.)$/.exec(c), words = broken.split(' ');
  if (tail) return broken + tail[1];
  if (front) return `${front[1]} ${broken}`;
  const last = (m?.[1] ?? up?.[1] ?? '').split(' ').at(-1)!, i = words.findIndex((w) => w.replace(/[.?,]/g, '') === last);
  if (i < 0) throw new Error(`找不到要補的地方：${broken} ← ${c}`);
  if (up) return words.map((w, j) => (j === i ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' ');
  const dot = /[.?]$/.exec(words[i]!)?.[0] ?? '';
  return dot ? `${insert(words.map((w, j) => (j === i ? w.slice(0, -1) : w)), i, m![2]!)}${dot}` : insert(words, i, m![2]!);
}
/** 補回去以後說得通：直述句看譯文，疑問詞開頭的問句看問的是什麼 */
const mended = (text: string | null, zh: string): boolean => {
  const w = asks(zh);
  if (!text || !w) return !!text && says(text, zh);
  return says(text, zh) || (text.startsWith(`${w.split(' ')[0]} `) && /^\S+ (old|much|many \w+|often|color|time|bag|shoes)? ?(is|are|do|does|did)\b.*\?$/.test(text));
};
/** 一種東西可以補的所有樣子 */
export const ADDS: Record<string, string[]> = { '表示很多個的 s': ['s'], '動詞後面的 s': ['s', 'es'], 'am、is、are': ['am', 'is', 'are'], '表示「不」的字': ['not', "don't", "doesn't"], not: ['not'], '動詞後面的 ing': ['ing'], 'a 和 an': ['a', 'an'], '表示「誰的」的 \'s': ["'s"], 逗號: [','] };
export function cures(label: string, broken: string, zh: string): boolean {
  const words = broken.split(' '), body = broken.replace(/[.?]$/, '').split(' '), dot = /[.?]$/.exec(broken)?.[0] ?? '';
  if (label === '該大寫的字母') return words.some((_, i) => mended(words.map((w, j) => (j === i ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' '), zh));
  if (label === '句子最後的標點') return ['.', '?'].some((x) => mended(broken + x, zh));
  if (label.startsWith('What、Where')) return ['What', 'Where', 'Who', 'Whose', 'When', 'Why', 'How'].some((x) => mended(`${x} ${broken}`, zh));
  if (label.startsWith('問句開頭')) return ['Do', 'Does', 'Did'].some((x) => mended(`${x} ${broken}`, zh));
  const adds = ADDS[label];
  if (!adds) throw new Error(`不認識的東西：${label}`);
  return adds.some((x) => body.some((_, i) => mended(insert(body, i, x) + dot, zh)));
}

// ── 標點 ─────────────────────────────

const SHORTENED = /^(Where's|When's|Let's|don't|isn't)$/;
/** 整句的標點與大小寫都對 */
export function tidy(text: string): boolean {
  const ask = /^(Where|When|Is|Does|Do|Are)\b/.test(text), body = text.slice(0, -1), lone = body.replace(/^(Yes|No), /, '$1 ').replace(/(\w+), (\w+), and (\w+)$/, '$1 $2 and $3');
  if (text.at(-1) !== (ask ? '?' : '.') || !caps(text) || /[,.?]/.test(lone)) return false;
  if (/^(Yes|No) /.test(body) || (/ and \w+$/.test(body) && !/, and /.test(body))) return false;
  return body.replace(/,/g, '').split(' ').every((w, i, all) => {
    if (/^(wheres|whens|lets|dont|isnt)$/i.test(w)) return false;
    if (!w.includes("'")) return !NAME.some((n) => w === `${n}s`);
    return SHORTENED.test(w) || (NAME.some((n) => w === `${n}'s`) && !!all[i + 1]);
  });
}

// ── 各種題目 ────────────────────────────

export type Rule = [RegExp, (m: string[], p: string) => Fits];
export const by = (re: RegExp, use: (m: string[], p: string) => Fits): Rule => [re, use];
export const isNum = (want: number, get: (c: string) => number = num): Fits => (c) => get(c) === want;
export const it = (c: string): number => clock(c.replace(/^(It's|At) /, '').replace(/\.$/, ''));
export const gloss = by(/^(.+)（([^（）]+。)）(?:\n哪一個寫法正確？)?$/, ([, en, zh]) => (c) => says(fill(en!, c), zh!));
export const translate = by(/^「(.+)」(?:（[^（）]+）)?(?:英文怎麼[說問]|哪一句的順序正確)？$/, ([, zh]) => (c) => says(c, zh!));
const grammar = by(/___/, (_, p) => (c) => read(fill(p.split('\n')[0]!, c)) !== null);
export const lines = (p: string): [string, string][] => p.split('\n').map((x) => /^(\S+): (.+)$/.exec(x)).filter((x) => x !== null).map((m) => [m[1]!, m[2]!]);
export const sort = (w: string): string => [...w].sort().join('');
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const mid = (w: string): string => w[1]!, tail = (w: string): string => w.slice(1);
const sound = (w: string): string => { const s = w.replace(/ed$/, ''); return /[td]$/.test(s) ? 'id' : /^(clos|us)$/.test(s) ? 'd' : /(p|k|s|c|x|f|sh|ch|gh)$/.test(s) ? 't' : 'd'; };
const prep = (t: string): string => (/o'clock$|^(noon|night)$/.test(t) || !Number.isNaN(clock(t)) ? 'at' : new RegExp(`^(${DAY.join('|')})s?( morning)?$|^(${MONTH.join('|')}) \\d+$`).test(t) ? 'on' : new RegExp(`^(the (morning|afternoon|evening)|spring|summer|fall|winter|${MONTH.join('|')})$`).test(t) ? 'in' : '?');
const span = (t: string): number => { const h = /(\w+) hours?/.exec(t), m = /(?:^|and )([\w-]+) minutes/.exec(t); return (h ? num(h[1]!) * 60 : 0) + (m ? num(m[1]!) : 0); };
const shift: Record<string, number> = { 明天: 1, 後天: 2, 昨天: -1, 前天: -2, 再過三天: 3, 再過四天: 4 };
const next = (d: string, n: number): string => DAY[(DAY.indexOf(d) + n + 14) % 7]!;
const spelled = (zh: string, make: (c: string) => string): Fits => (c) => means(make(c), zh);
export const lost: Rule[] = [
  by(/^有一樣東西從句子裡消失了：\n(.+?)（(.+)）\n/, ([, broken, zh]) => (c) => mended(repair(broken!, c), zh!)),
  by(/^有一樣東西消失了，兩句英文都怪怪的：\n(.+?)（(.+)）\n(.+?)（(.+)）\n/, ([, a, x, b, y]) => (c) => cures(c, a!, x!) && cures(c, b!, y!)),
];
export const word: Rule[] = [by(/^「(.+)」的英文是哪一個？$/, ([, zh]) => (c) => means(c, zh!)), by(/^(\w+) 是什麼意思？$/, ([, en]) => (c) => means(en!, c))];
export const group: Rule[] = [
  by(/^哪一個字屬於「(.+)」？$/, ([, k]) => (c) => KIND[c]!.has(k!)), by(/不」同類|哪一個不是/, () => (c) => c.includes('?')),
  by(/哪兩個字是同一類/, () => (c) => shared(c.split(' 和 ')).length > 0),
];
export const spell: Rule[] = [
  by(/^「(.+)」的英文是 (\S+)(_ _|_)(\S*)。/, ([, zh, a, , b]) => spelled(zh!, (c) => a! + c + b!)), by(/^「(.+)」的英文，哪一個拼法正確？$/, ([, zh]) => spelled(zh!, (c) => c)), by(/^把 (.+) 全部用上/, ([, l]) => (c) => sort(c) === sort(l!.replace(/、/g, ''))),
];
const pairing: Rule[] = [by(/^A: (.+)\nB: ___$/, ([, q]) => (c) => pairs(q!, c)), by(/^A: ___\nB: (.+)$/, ([, a]) => (c) => pairs(c, a!))];

// ── 招牌、便條、短文、告示、接話：另外寫一份讀法 ─────────────────

/** 招牌 → 中文意思裡一定有的字、看懂的人不會做的事裡一定有的字 */
const SIGN: Record<string, [RegExp, RegExp?]> = {
  'No Fishing': [/不.*釣魚/, /釣魚/], 'No Swimming': [/不.*游泳/, /游泳/], 'No Running': [/不.*跑/, /跑/], 'No Food or Drinks': [/不.*吃.*喝/, /吃/], 'Hot! Do Not Touch': [/燙.*不.*摸/, /摸/], 'Quiet, Please': [/安靜/, /大聲|跑/], 'Wash Your Hands': [/洗手/, /手.*沒.*洗/],
  'Close the Door': [/把門關/, /門一直開/], 'Do Not Open': [/不.*打開/, /打開/], 'Take Off Your Shoes': [/脫鞋/, /穿著鞋/], 'Wet Paint': [/油漆.*沒乾/, /坐上去|摸/], 'Sorry, We Are Closed': [/沒有開門/], 'For Sale': [/要賣/], 'One at a Time': [/一次.*一個/, /一起擠/], 'Do Not Feed the Birds': [/不.*餵鳥/, /餵鳥/],
  'Put Trash Here': [/垃圾/], 'Do Not Drink the Water': [/水不可以喝/, /喝.*水/], 'No Dogs': [/不.*狗/, /狗/], 'Watch Your Head': [/撞到頭/], 'Wet Floor': [/地板溼/], 'Turn Off the Lights': [/燈關/, /燈一直亮/], 'Line Up Here': [/排隊/, /不排隊/], 'No Climbing': [/不.*爬/, /爬/], 'Write Your Name Here': [/寫名字/],
};
/** 便條和短文裡的字；同一個字在不同句子裡的說法用 | 隔開 */
export const SAID = table('on the table=在桌子上,under the bed=在床底下,in the box=在箱子裡,by the door=在門旁邊,in the bag=在袋子裡,on the chair=在椅子上,red=紅色,blue=藍色,yellow=黃色,green=綠色,white=白色,black=黑色,brown=咖啡色,gray=灰色,rice=飯,bread=麵包,cake=蛋糕,fish=魚,park=公園,library=圖書館,farm=農場,shop=商店,beach=海邊,cups=杯子,plates=盤子,bowls=碗,spoons=湯匙,forks=叉子,apples=蘋果,bananas=香蕉,oranges=柳橙,in the kitchen=在廚房裡,in the pot=在鍋子裡,under the chair=在椅子底下,behind the box=在箱子後面,in the red bag=在紅色袋子裡,cookies=餅乾,peaches=桃子,mangoes=芒果,pencil=鉛筆,ruler=尺,notebook=筆記本,eraser=橡皮擦,book=書,hat=帽子,glove=手套,umbrella=雨傘,scarf=圍巾,watch=手錶,wallet=皮夾,sunny=出太陽,cloudy=陰陰的,rainy=下雨,windy=風很大,foggy=起霧,fish shop=魚店,post office=郵局,clock tower=鐘塔,hotel=旅館,shirt=襯衫,towel=毛巾,kite=風箏,corn=玉米,dumplings=水餃,noodles=麵,swim=游泳,cook=煮飯,sing=唱歌,draw=畫畫,dance=跳舞,skate=溜冰,guitar=吉他,violin=小提琴,flute=長笛,trumpet=小號,piano=鋼琴');
const HAN = '零一兩三四五六七八九十'; const han = (n: number): string => (n === 11 ? '十一' : HAN[n]!);
/** 一個英文說法，在中文裡可以寫成什麼 */
export const spoken = (en: string): string[] => {
  const n = num(en), h = /^(\w+)( thirty| o'clock)?$/.exec(en), hour = h ? num(h[1]!) : NaN;
  return [SAID[en], DAY.includes(en) ? `星期${WEEK[DAY.indexOf(en)]}` : undefined, NAME.includes(en) ? en : undefined, ...(Number.isNaN(n) ? [] : [`${n}`, `${n} 隻`, `${han(n)}歲`]), ...(hour > 0 && hour < 12 ? [`${han(hour)}點${h![2] === ' thirty' ? '半' : ''}`] : [])].filter((x): x is string => !!x);
};
/** 文章的樣子（前兩個括號是兩件事）、問第一件事、問第二件事、把兩件事說成一句；推想題再加問題、答案、英文線索 */
export type Piece = [RegExp, RegExp, RegExp, RegExp, [RegExp, RegExp, RegExp]?];
const PIECES3: Piece[] = [
  [/Your hat is (.+?)\. My hat is (.+?)\./, /^Ben 的帽子在/, /^爸爸的帽子在/, /^Ben 的帽子(.+)，爸爸的帽子(.+)。$/], [/^The (\w+) boat is old\. .*Use the (\w+) boat/m, /^舊了/, /^Nina 要用/, /^(.+)的船不能用，要用(.+)的船。$/],
  [/^The (\w+) is hot\. .*Eat the (\w+) first/m, /很燙/, /先吃/, /^(.+)很燙，先吃(.+)。$/], [/to the boat at (\w+)\. We go home at (\w+)\./, /到船上/, /回家/, /^(.+)到船上，(.+)回家。$/],
  [/I am (\w+)\. My brother is (\w+)\./, /^Kate 幾歲/, /弟弟幾歲/, /^Kate (.+)，弟弟(.+)。$/], [/buy (\w+) eggs and (\w+) fish/, /幾顆蛋/, /幾條魚/, /^要買 (.+) 顆蛋、(.+) 條魚。$/],
  [/My cat is (\w+)\. My dog is (\w+)\./, /的貓/, /的狗/, /^貓是(.+)的，狗是(.+)的。$/], [/I am at the (\w+)\. Mom is at the (\w+)\./, /^Helen 在哪/, /^媽媽在哪/, /^Helen 在(.+)，媽媽在(.+)。$/],
  [/wash the (\w+)\. Don't touch the (\w+)\./, /要洗什麼/, /不可以碰/, /^要洗(.+)，不要碰(.+)。$/], [/Thank you for the (\w+)\. .*These (\w+) are for you/, /^Hans 送了/, /^Nina 要送/, /^Hans 送了(.+)，Nina 要送(.+)。$/],
  [/I can fish on (\w+)\. I can't fish on (\w+)\./, /可以釣魚/, /不能釣魚/, /^Peter (.+)可以釣魚，(.+)不行。$/], [/Bring your (\w+)\. Don't bring your (\w+)\./, /今天要帶/, /今天不要帶/, /^要帶(.+)，不要帶(.+)。$/],
  [/The key is (.+?)\. .*Your lunch is (.+?)\./, /鑰匙在/, /午餐在/, /^鑰匙(.+)，午餐(.+)。$/], [/^(\w+) can cook\. (\w+) can swim\./m, /會煮飯/, /會游泳/, /^(\w+) 會煮飯，(\w+) 會游泳。$/],
];
const PIECES5: Piece[] = [
  [/In the morning it was (\w+), but in the afternoon it was (\w+)\./, /早上的天氣/, /下午的天氣/, /^早上(.+)，下午(.+)。$/, [/過得怎麼樣/, /開心/, /tired, but he smiled/]], [/in front of the (.+?) and .+ behind the (.+?)\./, /早上，貓/, /中午，貓/, /^貓早上在(.+)前面，中午在(.+)後面。$/, [/對這隻貓/, /照顧/, /everybody gives it food/]],
  [/gets up at (.+?) and .+ make lunch at (.+?)\./, /起床/, /做午餐/, /^叔叔(.+)起床，(.+)開始做午餐。$/, [/再來一碗/, /湯很好喝/, /in his soup, and everyone always asks for more/]], [/^I lost my (\w+) .+ found an old (\w+)\./, /弄丟了什麼/, /找到什麼/, /^他弄丟了(.+)，找到舊的(.+)。$/, [/謝謝水手/, /撿到/, /He was holding my/]],
  [/She wanted (\w+), but I wanted (\w+)\./, /^姊姊想/, /^寫這段話的人想/, /^姊姊想要(.+)，寫的人想要(.+)。$/, [/兩艘船/, /兩邊顏色不一樣/, /one side is (\w+), and the other side is (?!\1)/]], [/lighthouse on (\w+)\. .+ again on (\w+),/, /去參觀燈塔/, /再來/, /^他們(.+)去參觀，(.+)可以再來。$/, [/樓梯有幾階/, /自己.*數/, /so I counted them/]],
  [/my (\w+) was up in a tree, and my brother's (\w+) was on the roof/, /樹上有/, /屋頂上有/, /^(.+)在樹上，(.+)在屋頂上。$/, [/為什麼會跑到/, /風吹/, /wind was so loud/]], [/In summer Grandma sells (\w+) .+ she sells (\w+)\./, /夏天賣/, /冬天賣/, /^奶奶夏天賣(.+)，冬天賣(.+)。$/, [/對小男孩/, /沒有收錢/, /no money\. Grandma smiled, filled a bag/]],
  [/When I was (\w+), I was scared .+ When I was (\w+), I swam/, /怕海/, /紅色的船/, /^他(.+)時怕海，(.+)時游到紅色的船。$/, [/現在他怎麼樣/, /教別人游/, /Now I teach/]], [/I saw (\w+) dolphins this morning and (\w+) after lunch/, /早上看到/, /午餐後看到/, /^早上看到 (.+)，午餐後看到 (.+)。$/, [/在船上過得/, /很好/, /I sleep very well/]],
  [/always opens at (.+?)\. .+ opened at (.+?)\./, /平常/, /昨天幾點/, /^平常(.+)開門，昨天(.+)才開。$/, [/為什麼晚開門/, /時鐘停/, /My clock stopped/]], [/She can (\w+) very well, but she can't (\w+)\./, /很會做/, /不會做/, /^Kate 會(.+)，不會(.+)。$/, [/可能怎麼樣/, /好朋友/, /we walked home together/]],
  [/sailor played the (\w+), and a little girl played the (\w+)\./, /^水手/, /^小女孩/, /^水手演奏(.+)，小女孩演奏(.+)。$/, [/不想上船/, /玩得很開心/, /singing and laughing/]],
];
export const pieces = (list: Piece[]): Rule[] => list.map(([re, one, two, both, guess]) => by(/^([^]+)\n(.+？)$/, ([, text, ask]) => {
  const m = re.exec(text!)?.map((x) => (isNaN(num(x.toLowerCase())) ? x : x.toLowerCase()));
  if (!m) return null as never;
  if (/寫的一樣/.test(ask!)) return (c) => { const x = both.exec(c); return !!x && spoken(m[1]!).includes(x[1]!) && spoken(m[2]!).includes(x[2]!); };
  if (guess?.[0].test(ask!)) return (c) => guess[2].test(text!) && guess[1].test(c);
  return one.test(ask!) === two.test(ask!) ? () => false : (c) => spoken(m[one.test(ask!) ? 1 : 2]!).includes(c);
}));
const TOWN: [RegExp, RegExp, RegExp][] = [[/燈塔/, /touch the big lamp/, /摸大燈/], [/貝殼/, /No dogs/, /狗/], [/港口博物館/, /take pictures/, /拍照/], [/老船/, /climb the ropes/, /爬繩子/], [/游泳池/, /No running/, /跑/], [/木偶/, /No food/, /吃/], [/船長的家/, /Take off your shoes/, /脫鞋/], [/遊船/, /stand up/, /站/]];
const noon = (t: string): number => { const [x, half] = t.split(' '); return clock(x!) + (half === 'p.m.' ? 720 : 0); };
const board = (p: string) => ({ from: noon(/Open: (.+?) to/.exec(p)![1]!), to: noon(/ to (.+)/.exec(p)![1]!), off: /Closed: (\w+)s/.exec(p)![1]!, adult: Number(/Adults: (\d+)/.exec(p)![1]), child: Number(/Children: (\d+)/.exec(p)![1]) });
const slots = (p: string): [string, number][] => [...p.matchAll(/^([^:\n]+): (\d+:\d\d)$/gm)].map((m) => [m[1]!, clock(m[2]!)]);
const NOTICES: Rule[] = [
  by(/哪一天去.+沒有開門？$/, (_, p) => (c) => c === board(p).off), by(/去(.+)要記得什麼？$/, ([, at], p) => (c) => TOWN.some(([zh, en, rule]) => zh.test(at!) && en.test(p) && rule.test(c))),
  by(/(\d) 個大人和 (\d) 個小孩/, ([, a, b], p) => (c) => c === `${Number(a) * board(p).adult + Number(b) * board(p).child} coins`),
  by(/剛好有開門？$/, (_, p) => (c) => { const [d, t] = c.split(', ') as [string, string], b = board(p); return d !== b.off && noon(t) >= b.from && noon(t) < b.to; }),
  by(/It's (.+) now\. What is next\?$/, ([, t], p) => (c) => slots(p).filter(([, x]) => x > clock(t!)).sort((a, b) => a[1] - b[1])[0]![0] === c),
  by(/現在是 (\S+)。(.+)還有多久/, ([, t, what], p) => (c) => { const row = slots(p).find(([x]) => what!.includes(x))!; return c === `${row[1] - clock(t!)} minutes`; }),
  by(/What time does (.+) (?:leave|start|come in)\?$/, ([, what], p) => (c) => slots(p).some(([x, t]) => what!.toLowerCase().includes(x.toLowerCase()) && t === clock(c))),
];
/** 對話的樣子，和接得上的那一句；答案要用前面說過的人、時間、價錢時，由對話算出來 */
const exact = (want: string): Fits => (c) => c.toLowerCase() === want.toLowerCase();
const FOLLOW: Rule[] = [
  by(/How much do you want\?/, () => (c) => /^\w+ bags/.test(c)), by(/I can't find my .+(?:deck|boat|ferry)\.\nB/s, () => (c) => /look for it there/.test(c)), by(/Is it far from here\?/, () => (c) => /walk there in/.test(c)), by(/Can I help you\?\nB: ___/, () => (c) => /^Sure\. Please/.test(c)),
  by(/Why did you get up/, () => (c) => /went fishing/.test(c)), by(/No, it isn't\.\nA: Whose is it/, () => (c) => { const w = /^It's (\w+)'s\.$/.exec(c); return !!w && NAME.includes(w[1]!); }), by(/Where is the (?:soap|towel)\?/, () => (c) => /^It's in the/.test(c)),
  by(/raining hard.+leaves in/s, () => (c) => /umbrella and run/.test(c)), by(/cold and windy.+leaves in/s, () => (c) => /coat and run/.test(c)),
  by(/It's (\S+) coins\.\nA: Oh no! I only have (\S+)\./, ([, a, b]) => (c) => { const m = /^Then you need (\S+) more/.exec(c); return !!m && num(m[1]!) === num(a!) - num(b!); }),
  by(/B: At (.+)\. What time is it now\?\nA: It's (.+)\./, ([, a, b]) => (c) => { const left = clock(a!) - clock(b!), m = /still have (\S+) minutes/.exec(c); return left < 0 ? /missed/.test(c) : !!m && num(m[1]!) === left; }),
  by(/on (\w+)\?\nB: Sorry, I can't.+How about (\w+)\?/s, ([, , b]) => exact(`${b} is fine. See you then!`)), by(/feed the .+ either!/s, () => (c) => /Let's feed it now/.test(c)),
  by(/A: (He|She) has a /, ([, he]) => exact(`${he} should see a doctor.`)), by(/there are \w+ in it\./, () => (c) => /slowly/.test(c)),
  by(/today, (\w+), (\w+), or (\w+)\?\nB: We take turns\. (\w+) .+, and (\w+) /, ([, a, b, d, x, y]) => exact(`So it's ${[a, b, d].find((n) => n !== x && n !== y)}'s turn.`)),
  by(/The (\w+) one is (\S+) coins\. The (\w+) one is (\S+)\.\nA: I have only (\S+) coins/, ([, a, x, b, y, h]) => { const ok = [[a, x], [b, y]].filter(([, n]) => num(n!) <= num(h!)), both = num(x!) + num(y!) <= num(h!); return (c) => (/both/.test(c) ? both : /can't/.test(c) ? ok.length === 0 : ok.some(([n]) => c.includes(` ${n} one`))); }),
  by(/The (\w+) isn't running today\.\nA: Then how/, ([, x]) => (c) => /driving me/.test(c) || (/ by /.test(c) && !c.includes(x!))), by(/don't .+ here\..+is sleeping\./s, () => (c) => /^Oh, sorry\. We can .+ outside/.test(c)),
  by(/There are (\w+) pages\.\nA: Oh! I only did (\w+) pages?\./, ([, a, b]) => (c) => { const m = /^Then you have (\w+) pages? left/.exec(c); return !!m && num(m[1]!) === num(a!) - num(b!); }),
];

export const RULES: Record<string, Rule[]> = {
  '3/sign': [by(/寫著：\n(.+)\n這塊/, ([, s]) => (c) => SIGN[s!]![0].test(c)), by(/告訴大家「(.+)」/, ([, zh]) => (c) => SIGN[c]![0].test(zh!)), by(/寫著：\n(.+)\n(?:看懂|哪一件事)/, ([, s]) => (c) => SIGN[s!]![1]!.test(c))],
  '3/note': pieces(PIECES3), '5/passage': pieces(PIECES5), '5/notice': NOTICES, '5/next': FOLLOW,
  '3/word': [...word, by(/^「一(.+)」是哪一個？$/, ([, zh]) => (c) => { const a = amount(c); return a !== null && plain(a) === plain(`一${zh}`); })],
  '3/group': group, '5/group': group, '3/spell': spell, '5/spell': spell, '3/lost': lost, '5/lost': lost,
  '3/number': [
    by(/^「(\d+)」的英文/, ([, n]) => isNum(Number(n))), by(/^(\S+) 是哪一個數？/, ([, n]) => isNum(num(n!))), by(/^數數的時候，(\S+) 的(.)一個數/, ([, n, d]) => isNum(num(n!) + (d === '下' ? 1 : -1))),
    by(/^找規律：(.+), ___$/, ([, l]) => { const [a, b, c] = l!.split(', ').map(num) as [number, number, number]; return isNum(b - a === c - b ? 2 * c - b : NaN); }), by(/has (\S+) \w+\. .+ has (\S+) .+一共/, ([, a, b]) => isNum(num(a!) + num(b!))), by(/has (\S+) .+朋友 (\S+) [枝本顆張]以後/, ([, a, b]) => isNum(num(a!) - num(b!))),
  ],
  '3/letter': [
    by(/，(.) 的(下|前)一個字母/, ([, x, d]) => (c) => ABC.indexOf(c) === ABC.indexOf(x!) + (d === '下' ? 1 : -1)), by(/排在 (.) 和 (.) 的中間/, ([, a, b]) => (c) => ABC.slice(ABC.indexOf(a!) + 1, ABC.indexOf(b!)) === c),
    by(/^把 (.+) 照字母順序排好，第(.)個/, ([, l, k]) => (c) => l!.split('、').filter((x) => x < c).length === '一二三四'.indexOf(k!)), by(/順序排，(.+) 哪一個排在最(.)面/, ([, l, k]) => (c) => l!.split('、').every((x) => x === c || (k === '前' ? c < x : c > x))),
  ],
  '3/cases': [by(/^(.)寫字母 (.) 的/, ([, k, x]) => (c) => (k === '小' ? c === x!.toUpperCase() : c === x!.toLowerCase())), by(/^把 (\w+) 全部改成小寫/, ([, w]) => (c) => c === w!.toLowerCase()), by(/^哪一句的大小寫完全正確/, () => caps)],
  '3/phonics': [
    by(/中間的母音，和 (\w+) 的一樣/, ([, w]) => (c) => mid(c) === mid(w!)), by(/^哪一個字和 (\w+) 押韻/, ([, w]) => (c) => tail(c) === tail(w!)),
    by(/^我和 (\w+) 押韻，開頭的音和 (\w+) 一樣/, ([, a, b]) => (c) => tail(c) === tail(a!) && c[0] === b![0]), by(/^把 (\w+) 的第一個字母換成 (.)，/, ([, w, x]) => (c) => means(x! + tail(w!), c)),
  ],
  '3/be': [by(/^A: (.+)\nB: ___（(.)/, ([, q, y]) => short(q!, y === '對')), gloss, translate],
  '3/plural': [by(/^「(.+)」是哪一個？$/, ([, zh]) => (c) => { const a = amount(c); return a !== null && plain(a) === plain(zh!); }), translate],
  '3/can': [by(/^A: (.+)\nB: ___（(.)/, ([, q, y]) => short(q!, y === '會')), translate, by(/哪一句是對的/, (_, p) => (c) => { const [, who, k, v] = /^(\w+) (can|can't) (.+)\.$/.exec(c)!, row = p.split('\n').find((x) => x.startsWith(`${who} `))!, [yes, no] = row.replace(/。$/, '').split('，不會') as [string, string]; return (k === 'can' ? yes.replace(/^\w+ 會/, '') : no).split('、').includes(ABLE[v!]!); })],
  '3/like': [
    translate, by(/^A: ___\nB: (?:Yes, I do\. I like|No, I don't\. I don't like) (\w+)/, ([, x]) => (c) => c === `Do you like ${x}?`), by(/^A: (Do .+)\nB: ___（(.)/, ([, q, y]) => short(q!, y === '對')),
    by(/^(\w+): I like (\w+) and (\w+)\.\n(\w+): I like (\w+) and (\w+)\.\n(.+)$/, ([, a, w, x, , y, z, ask]) => { const one = [w!, x!], two = [y!, z!], both = one.filter((k) => two.includes(k)), pick = /兩個人/.test(ask!) ? both : (ask!.includes(` ${a} `) ? one : two).filter((k) => !both.includes(k)); return (c) => pick.some((k) => things[k]?.[0] === c || means(k, c)); }),
  ],
  '3/place': [gloss, translate,
    by(/^(The .+\.)\n在(.+?)(上面|下面|旁邊)的是誰/, ([, t, , p]) => (c) => t!.split('. ').some((x) => { const [, a, k] = /^The (\w+) is (\w+) the/.exec(x)!; return SPOT[k!] === p && means(a!, c); })),
    by(/^The (\w+) is in the (\w+)\. The \2 is (\w+) the (\w+)\./, ([, , box, k, big]) => (c) => c === `${DICT[big!]![0]}${SPOT[k!]}的${DICT[box!]![0]}裡`),
  ],
  '3/ask': pairing,
  '3/say': [by(/^(.+)，可以說什麼？$/, ([, when]) => (c) => WHEN[c]!.test(when!)), by(/^老師說：(.+)\n這句話/, ([, t]) => (c) => c === command(t!)), by(/^老師說：(.+?\.) (Then .+\.)\n/, ([, a, b]) => (c) => c === `先${command(a!)}，再${command(b!)}`)],
  '3/time': [
    by(/^時鐘是 (\S+)，/, ([, t]) => isNum(clock(t!), it)), by(/^It's (.+)\. 現在是幾點/, ([, t]) => isNum(clock(t!), clock)), by(/^今天是 (\w+)，(.+)是星期幾/, ([, d, k]) => (c) => c === next(d!, shift[k!]!)), by(/^星期(.)的英文/, ([, k]) => (c) => DAY.indexOf(c) === WEEK.indexOf(k!)), by(/^哪一天在 (\w+) 和 (\w+) 的中間/, ([, a, b]) => (c) => c === next(a!, 1) && c === next(b!, -1)),
    by(/誰最(.)起床/, ([, k], p) => (c) => { const t = lines(p).map(([w, x]) => [w, clock(x)] as const), v = t.map(([, x]) => x), best = k === '早' ? Math.min(...v) : Math.max(...v); return t.find(([w]) => w === c)![1] === best; }), by(/^現在是 (.+)，再過 (\d+) 分鐘/, ([, t, d]) => isNum((clock(t!) + Number(d)) % 720, it)),
  ],
  '5/word': [...word, by(/^([^]+)\n(我是誰|說的是哪一個)？$/, ([, t]) => (c) => CLUE.filter(([re]) => re.test(t!)).map(([, w]) => w).join() === c)],
  '5/ed': [by(/和 (\w+) 的 -ed 唸法一樣/, ([, w]) => (c) => sound(c) === sound(w!)), by(/唸法和另外三個不同/, () => (c) => c.includes('?')), by(/哪一組三個字/, () => (c) => new Set(c.split('、').map(sound)).size === 1)],
  '5/verb': [gloss, translate],
  '5/now': [by(/^(.+), but now (.+)（(.+)，(現在.+)。）$/, ([, a, b, x, y]) => (c) => { const [p, q] = c.split(' / ') as [string, string]; return says(`${fill(a!, p)}.`, x!) && plain(read(cap(fill(b!, q)).replace(/\.$/, ' now.')) ?? '').replace(/^(他們|他|她)/, '') === plain(y!); }), by(/^Look! (.+)（(.+)）$/, ([, t, zh]) => (c) => says(fill(t!, c), zh!)), gloss],
  '5/past': [gloss, translate, grammar],
  '5/helper': [by(/^A: (.+)\nB: ___（(.+)。）$/, ([, q, y]) => short(q!, y === '對')), grammar],
  '5/often': [gloss, translate, by(/哪一句是對的/, (_, p) => (c) => { const [, w, v] = /^\w+ (\w+) (.+)\.$/.exec(c)!, n = Number(new RegExp(`${DID.third[v!]} (\\d) 天`).exec(p)![1]); return { always: n === 7, usually: n >= 4 && n < 7, sometimes: n > 0 && n < 7, never: n === 0 }[w as 'never']; })],
  '5/when': [
    by(/^(.+) ___ (.+) ___ (.+)\.\n/, ([, , a, b]) => (c) => c === `${prep(a!)} / ${prep(b!)}`), by(/ ___ (.+)\.$/, ([, t]) => (c) => c === prep(t!)),
    by(/哪一句的時間說法正確/, () => (c) => { const m = new RegExp(` (in|on|at) ((?:the (?:morning|afternoon|evening)|${[...DAY, ...MONTH, ...N.slice(1), 'noon', 'night', 'spring', 'summer', 'fall', 'winter'].join('|')})(?: [\\w'-]+)?)\\.$`).exec(c)!; return prep(m[2]!) === m[1]; }),
  ],
  '5/map': [gloss,
    by(/^街上由左到右是：(.+)。\nWhere is the (.+)\?$/, ([, l, x]) => { const row = l!.split('、'), at = (w: string) => row.indexOf(w), i = at(x!); return (c) => { const m = /between the (.+) and the (.+)\./.exec(c), n = /next to the (.+)\./.exec(c); return m ? Math.min(at(m[1]!), at(m[2]!)) < i && i < Math.max(at(m[1]!), at(m[2]!)) : Math.abs(at(n![1]!) - i) === 1; }; }),
    by(/^路的這邊由左到右：(.+)\n正對面由左到右：(.+)\nIt's next to the (.+)\. It's across from the (.+)\. /, ([, a, b, n, x]) => { const rows = [a!.split('、'), b!.split('、')], at = (w: string): [number, number] => { const k = rows[0]!.includes(w) ? 0 : 1; return [k, rows[k]!.indexOf(w)]; }; return (c) => { const [r, i] = at(c), [rn, ni] = at(n!), [rx, xi] = at(x!); return r === rn && Math.abs(i - ni) === 1 && r !== rx && i === xi; }; }),
  ],
  '5/whose': [gloss, translate, by(/Whose \w+ is this\?\nB: ___$/, () => (c) => { const m = /^It's (.+)'s\.$/.exec(c); return !!m && PEOPLE[m[1]!]?.[1] === 's'; }), by(/^(\S+ ?)(.+?)( is| are) \w+\. .+ ___/, ([, a, b]) => { const s = uncap(a! + b!), p = PEOPLE[s], n = things[s.split(' ').at(-1)!]?.[1]; return (c) => c === (p ? (p[1] === 'p' ? 'them' : /sister|mother|aunt|girl/.test(s) ? 'her' : 'him') : n === 'p' ? 'them' : 'it'); }),
    by(/^(.+\?)（(.+)）$/, ([, en, zh]) => (c) => says(fill(en!, c), zh!))],
  '5/wh': [by(/^___ .+（(.+)）$/, ([, zh]) => (c) => c === asks(zh!)), by(/^A: ___ (.+)\?\nB: (.+)$/, ([, rest, b]) => (c) => TOLD.find(([re]) => re.test(`${rest} | ${b}`))![1] === c),
    by(/^(My \w+) goes to the (.+) by (\w+) (on \w+)\.\nA: ___\nB: (.+)$/, ([, s, , , , b]) => (c) => { const w = b === `${s}.` ? 'Who goes' : /^To/.test(b!) ? 'Where does' : /^By/.test(b!) ? 'How does' : 'When does'; return c.startsWith(w); })],
  '5/date': [
    by(/^(\d+) 月的英文/, ([, n]) => (c) => MONTH.indexOf(c) === Number(n) - 1), by(/^The (\S+) month of the year/, ([, n]) => (c) => MONTH.indexOf(c) === ord(n!) - 1), by(/right (after|before) (\w+)\?/, ([, k, m]) => (c) => (MONTH.indexOf(c) - MONTH.indexOf(m!) + 12) % 12 === (k === 'after' ? 1 : 11)),
    by(/^「(\d+) 月 (\d+) 日」/, ([, m, d]) => (c) => { const [a, b] = c.split(' ') as [string, string]; return MONTH.indexOf(a) === Number(m) - 1 && ord(b) === Number(d); }), by(/^「第 (\d+) 天」的/, ([, d]) => (c) => ord(c) === Number(d)), by(/^Today is (.+)\. My birthday is (\w+) days from today/, ([, d, n]) => (c) => (date(c) - date(d!) + 365) % 365 === num(n!)),
  ],
  '5/clock': [
    by(/^「(..) (\S+)」的英文/, ([, k, t]) => (c) => { const m = /^(.+) in the (morning|afternoon)$/.exec(c)!; return clock(m[1]!) === clock(t!) && (m[2] === 'morning') === (k === '早上'); }), by(/starts at (.+)\. It is (.+) long/, ([, t, d]) => isNum((clock(t!) + span(d!)) % 720, it)), by(/ at (.+), and .+ at (.+)\. /, ([, a, b]) => (c) => span(c) === (clock(b!) - clock(a!) + 720) % 720),
  ],
  '5/money': [
    by(/^「(\d+) 元」/, ([, n]) => isNum(Number(n), (c) => num(c.replace(/ dollars$/, '')))), by(/^It's (.+) dollars\. 這是多少錢/, ([, n]) => isNum(num(n!), (c) => parseInt(c, 10))), by(/is (.+) dollars\. .+ is (.+) dollars\. I buy (\w+) /, ([, p, q, k]) => isNum(num(p!) * num(k!) + num(q!), parseInt)),
    by(/^I have (.+) dollars\. .+ for (.+) dollars and .+ for (.+) dollars/, ([, h, p, q]) => isNum(num(h!) - num(p!) - num(q!), parseInt)), by(/^I have (.+) dollars\.\n/, ([, h], p) => (c) => num(lines(p).find(([w]) => `The ${w}.` === c)![1].replace(/ dollars$/, '')) <= num(h!)),
  ],
  '5/weather': [translate, by(/°C/, (_, p) => {
    const rows = lines(p).map(([d, x]) => ({ d, sky: x.split(', ')[0]!, t: parseInt(x.split(', ')[1]!, 10) })), row = (d: string) => rows.find((x) => x.d === d)!, on = /weather on (\w+)\?/.exec(p), want = /on a (\w+) day\./.exec(p), over = /over (\d+)/.exec(p), under = /under (\d+)/.exec(p);
    if (on) return (c) => c === `It's ${row(on[1]!).sky}.`;
    if (want) return (c) => row(c).sky === want[1] && (!over || row(c).t > Number(over[1])) && (!under || row(c).t < Number(under[1]));
    return (c) => rows.every((x) => (/最熱/.test(p) ? x.t <= row(c).t : x.t >= row(c).t));
  })],
  '5/plan': [
    by(/What is the (\w+) class on (\w+)\?/, ([, n, d], p) => (c) => lines(p).find(([x]) => x === d)![1].split(', ')[ord(n!) - 1] === c), by(/哪一天有 (.+)，也有 (.+)？/, ([, x, y], p) => (c) => { const l = lines(p).find(([d]) => d === c)![1].split(', '); return l.includes(x!) && l.includes(y!); }),
    by(/第一節從 (\S+) 開始，每節 (\d+) 分鐘，下課 (\d+) 分鐘。\nIt's (.+) now/, ([, s, a, b, now], p) => (c) => { const i = lines(p)[0]![1].split(', ').indexOf(c), from = (clock(s!) + i * (Number(a) + Number(b))) % 720, gone = (clock(now!) - from + 720) % 720; return gone < Number(a); }),
  ],
  '5/reply': [by(/^A: What (did|do|does|is|are) (your \w+) (?:do|doing) (.+)\?\nB: ___$/, ([, h, s, t]) => (c) => { const w = PEOPLE[s!]![1] === 'p' ? 'They' : /sister|mother|aunt/.test(s!) ? 'She' : 'He'; return c.startsWith(`${w} `) && read(c.replace(/\.$/, ` ${t}.`)) !== null && !!h; }), ...pairing],
  '5/fix': [by(/大小寫完全正確/, () => caps), by(/標點/, () => tidy)],
  '5/build': [by(/^把 (.+) 排成句子（(.+)），哪一個正確？$/, ([, l, zh]) => (c) => says(c, zh!) && sort(c.toLowerCase().replace(/[ .]/g, '')) === sort(l!.toLowerCase().replace(/[ /]/g, ''))), translate],
  '5/there': [by(/^(.+?)有：(.+)\nA: (.+)\nB: ___$/, ([, , l, q]) => { const x = things[/(?:any|an?) (\w+)/.exec(q!)![1]!]![0], has = l!.split(', ').some((w) => things[w.split(' ').at(-1)!]![0] === x); return short(q!, has); }), translate, gloss],
};
export const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** 找出和獨立判斷不一致的地方 */
export function wrongs(grade: number, skill: string, q: Question): string[] {
  const rule = (RULES[`${grade}/${skill}`] ?? []).map(([re, use]) => { const m = re.exec(q.prompt); return m && use([...m], q.prompt); }).find((x) => x);
  if (!rule) return [`沒有判斷法：${q.prompt}`];
  const list = q.choices!, odd = /不」同類|哪一個不是/.test(q.prompt) ? (i: number) => { const rest = list.filter((_, j) => j !== i); return shared(rest).some((k) => !KIND[list[i]!]!.has(k)); } : /唸法和另外三個不同/.test(q.prompt) ? (i: number) => { const s = list.filter((_, j) => j !== i).map(sound); return new Set(s).size === 1 && s[0] !== sound(list[i]!); } : (i: number) => rule(list[i]!);
  const right = list.map((_, i) => i).filter(odd);
  return right.length === 1 && right[0] === q.answer ? [] : [`${q.prompt} ｜ ${list.join(' | ')} ｜ 標準答案 ${list[q.answer as number]}，另算 ${right.map((i) => list[i]).join(' 與 ') || '沒有'}`];
}
