/** 英語出題用的字詞表，全部自編：國小常用字、量詞、複數、動詞變化。這裡只有資料與變化規則，不寫題目 */
export interface Word { en: string; zh: string; theme: string }
const list = (theme: string, text: string): Word[] => text.split(',').map((s) => { const [en, zh] = s.trim().split('='); return { en: en!, zh: zh!, theme }; });
const words = (table: Record<string, string>): Word[] => Object.entries(table).flatMap(([theme, text]) => list(theme, text));

/** 三年級的字；同一類的字放在一起，錯誤選項就從同一類裡挑 */
export const WORDS3 = words({
  animal: 'cat=貓,dog=狗,bird=鳥,fish=魚,pig=豬,cow=乳牛,duck=鴨子,rabbit=兔子,monkey=猴子,lion=獅子,tiger=老虎,bear=熊,elephant=大象,horse=馬,sheep=綿羊,goat=山羊,mouse=老鼠,frog=青蛙,snake=蛇,ant=螞蟻,bee=蜜蜂,turtle=烏龜,fox=狐狸,zebra=斑馬',
  color: 'red=紅色,blue=藍色,yellow=黃色,green=綠色,black=黑色,white=白色,brown=咖啡色,pink=粉紅色,purple=紫色',
  fruit: 'apple=蘋果,banana=香蕉,orange=柳橙,grape=葡萄,lemon=檸檬,peach=桃子,pear=梨子,mango=芒果,guava=芭樂,strawberry=草莓,watermelon=西瓜,papaya=木瓜,kiwi=奇異果,pineapple=鳳梨',
  food: 'egg=蛋,rice=米飯,bread=麵包,cake=蛋糕,noodles=麵條,soup=湯,milk=牛奶,juice=果汁,water=水,tea=茶,cookie=餅乾,pizza=披薩,hamburger=漢堡,sandwich=三明治,salad=沙拉,candy=糖果,hot dog=熱狗,ice cream=冰淇淋,donut=甜甜圈,cheese=起司',
  body: 'head=頭,face=臉,eye=眼睛,ear=耳朵,nose=鼻子,mouth=嘴巴,hand=手,arm=手臂,leg=腿,foot=腳,hair=頭髮,tooth=牙齒,finger=手指,neck=脖子,knee=膝蓋,toe=腳趾',
  people: 'father=爸爸,mother=媽媽,brother=兄弟,sister=姊妹,grandfather=爺爺,grandmother=奶奶,baby=嬰兒,boy=男孩,girl=女孩,friend=朋友',
  job: 'teacher=老師,student=學生,doctor=醫生,nurse=護理師,farmer=農夫,driver=司機,singer=歌手',
  school: 'book=書,pen=原子筆,pencil=鉛筆,eraser=橡皮擦,ruler=尺,marker=麥克筆,crayon=蠟筆,notebook=筆記本,glue=膠水,paper=紙',
  home: 'desk=書桌,chair=椅子,table=桌子,bed=床,door=門,window=窗戶,box=箱子,cup=杯子,clock=時鐘,lamp=檯燈,key=鑰匙,sofa=沙發,bowl=碗,spoon=湯匙,fork=叉子,knife=刀子,plate=盤子,ball=球,doll=洋娃娃,robot=機器人,kite=風箏,bag=袋子',
  ride: 'car=汽車,bike=腳踏車,bus=公車,train=火車,boat=船,plane=飛機',
  wear: 'hat=帽子,shirt=襯衫,dress=洋裝,skirt=裙子,shoe=鞋子,sock=襪子,pants=長褲,coat=大衣,glove=手套',
  nature: 'sun=太陽,moon=月亮,star=星星,tree=樹,flower=花,sky=天空,cloud=雲,rain=雨,river=河流,mountain=山,sea=海',
  place: 'park=公園,school=學校,zoo=動物園,library=圖書館,home=家,kitchen=廚房,bathroom=浴室,bedroom=臥室,living room=客廳,classroom=教室',
  trait: 'big=大的,small=小的,tall=高的,long=長的,happy=開心的,sad=難過的,hot=熱的,cold=冷的,new=新的,old=舊的,fast=快的,slow=慢的,good=好的,bad=壞的,angry=生氣的,tired=疲倦的,hungry=肚子餓的,thirsty=口渴的,clean=乾淨的,dirty=髒的',
  act: 'run=跑步,jump=跳,swim=游泳,sing=唱歌,dance=跳舞,read=閱讀,write=寫字,draw=畫畫,eat=吃,drink=喝,sleep=睡覺,walk=走路,fly=飛,climb=爬,cook=煮飯,ride=騎,sit=坐,stand=站,open=打開,close=關上',
});
/** 五年級再加的字 */
export const WORDS5 = words({
  weather: 'sunny=晴朗的,cloudy=多雲的,rainy=下雨的,windy=風大的,snowy=下雪的,foggy=起霧的,warm=溫暖的,cool=涼爽的,dry=乾燥的,wet=溼的',
  season: 'spring=春天,summer=夏天,fall=秋天,winter=冬天',
  subject: 'Chinese=國語,English=英語,math=數學,science=自然,social studies=社會,art=美術,music=音樂,PE=體育',
  place: 'hospital=醫院,bank=銀行,post office=郵局,bookstore=書店,supermarket=超級市場,restaurant=餐廳,museum=博物館,bakery=麵包店,police station=警察局,fire station=消防局,train station=火車站,bus stop=公車站,temple=寺廟,movie theater=電影院,gym=體育館,farm=農場,beach=海灘,swimming pool=游泳池,department store=百貨公司,night market=夜市,flower shop=花店,convenience store=便利商店,hotel=旅館,airport=機場,factory=工廠,playground=遊樂場',
  job: 'police officer=警察,firefighter=消防員,vet=獸醫,dentist=牙醫,writer=作家,artist=藝術家,actor=演員,waiter=服務生,baker=麵包師傅,engineer=工程師,scientist=科學家,reporter=記者,mail carrier=郵差,dancer=舞者,fisherman=漁夫,soldier=軍人,worker=工人,pilot=飛行員,lawyer=律師,shopkeeper=店主',
  ride: 'taxi=計程車,MRT=捷運,scooter=機車,truck=卡車,helicopter=直升機,ambulance=救護車,high speed rail=高鐵,ship=輪船',
  meal: 'beef=牛肉,pork=豬肉,chicken=雞肉,seafood=海鮮,dumplings=水餃,steak=牛排,hot pot=火鍋,French fries=薯條,spaghetti=義大利麵,popcorn=爆米花,chocolate=巧克力,coffee=咖啡,soda=汽水,salt=鹽,sugar=糖,butter=奶油,honey=蜂蜜,toast=吐司,pancake=鬆餅,sausage=香腸',
  plant: 'tomato=番茄,potato=馬鈴薯,carrot=紅蘿蔔,onion=洋蔥,cabbage=高麗菜,pumpkin=南瓜,bean=豆子,corn=玉米',
  animal: 'whale=鯨魚,shark=鯊魚,dolphin=海豚,penguin=企鵝,kangaroo=袋鼠,koala=無尾熊,panda=貓熊,giraffe=長頸鹿,hippo=河馬,wolf=狼,deer=鹿,eagle=老鷹,owl=貓頭鷹,butterfly=蝴蝶,spider=蜘蛛,squirrel=松鼠,crab=螃蟹,octopus=章魚,goose=鵝,camel=駱駝,dinosaur=恐龍,mosquito=蚊子,snail=蝸牛',
  ill: 'fever=發燒,headache=頭痛,toothache=牙痛,stomachache=肚子痛,sore throat=喉嚨痛,cough=咳嗽,runny nose=流鼻水,earache=耳朵痛,backache=背痛',
  sport: 'basketball=籃球,baseball=棒球,soccer=足球,tennis=網球,badminton=羽球,volleyball=排球,table tennis=桌球,dodgeball=躲避球,jogging=慢跑,surfing=衝浪,skating=溜冰,skiing=滑雪',
  thing: 'refrigerator=冰箱,umbrella=雨傘,camera=相機,computer=電腦,cell phone=手機,backpack=背包,wallet=皮夾,mirror=鏡子,towel=毛巾,toothbrush=牙刷,soap=肥皂,shelf=架子,map=地圖,ticket=票,letter=信,gift=禮物,candle=蠟燭,basket=籃子,bottle=瓶子',
  wear: 'glasses=眼鏡,watch=手錶,ring=戒指,sweater=毛衣,scarf=圍巾,boots=靴子,raincoat=雨衣,uniform=制服,jeans=牛仔褲,shorts=短褲,tie=領帶,belt=皮帶,pajamas=睡衣',
  trait: 'beautiful=美麗的,strong=強壯的,weak=虛弱的,young=年輕的,heavy=重的,light=輕的,cheap=便宜的,expensive=昂貴的,easy=簡單的,difficult=困難的,busy=忙碌的,sick=生病的,excited=興奮的,bored=覺得無聊的,scared=害怕的,worried=擔心的,surprised=驚訝的,delicious=美味的,sweet=甜的,sour=酸的,salty=鹹的,spicy=辣的,thin=瘦的,fat=胖的,quiet=安靜的,noisy=吵鬧的,smart=聰明的,kind=親切的,famous=有名的,interesting=有趣的,polite=有禮貌的,shy=害羞的,brave=勇敢的,careful=小心的,lazy=懶惰的,round=圓的,empty=空的,full=滿的',
  act: 'buy=買,sell=賣,give=給,take=拿,bring=帶來,find=找到,lose=弄丟,forget=忘記,remember=記得,wait=等待,help=幫忙,visit=拜訪,teach=教,learn=學習,think=思考,know=知道,listen=聽,speak=說話,ask=發問,answer=回答,wash=洗,cut=切,fix=修理,build=建造,carry=搬,pull=拉,push=推,throw=丟,catch=接住,kick=踢,win=贏,smile=微笑,cry=哭,travel=旅行,practice=練習,plant=種植',
});
export const ALL_WORDS = [...WORDS3, ...WORDS5];

/** 意思太近、孩子可能覺得兩個都對的字，不放在同一題 */
const NEAR = ['health/healthy', 'leg/foot', 'hand/arm', 'hand/finger', 'foot/toe', 'desk/table', 'dress/skirt', 'jump/dance', 'brother/friend', 'boat/ship', 'bike/scooter', 'home/bedroom', 'park/playground', 'rain/rainy', 'rain/wet', 'rainy/wet', 'candy/sugar', 'light/small', 'sea/beach', 'artist/writer', 'waiter/shopkeeper', 'dress/pants', 'coat/raincoat', 'pants/jeans', 'pants/shorts', 'school/classroom', 'hungry/tired', 'bread/toast', 'cold/cool', 'hot/warm', 'cake/pancake', 'answer/speak', 'think/know', 'think/remember', 'bring/take', 'bring/carry', 'take/carry', 'bag/backpack', 'paper/letter', 'doctor/vet', 'doctor/dentist', 'singer/artist', 'singer/dancer', 'artist/actor', 'artist/dancer', 'engineer/worker', 'engineer/scientist', 'boy/baby', 'girl/baby', 'noodles/spaghetti', 'sick/weak', 'smart/careful', 'fast/light', 'baker/shopkeeper', 'small/thin', 'long/tall', 'supermarket/department store', 'supermarket/convenience store', 'learn/practice', 'learn/think', 'take/catch', 'farmer/worker', 'worker/fisherman', 'headache/fever', 'find/catch', 'headache/earache', 'headache/toothache', 'big/tall', 'cloudy/foggy', 'kind/polite', 'scared/worried', 'beef/steak', 'shoe/boots', 'chair/sofa', 'weak/thin', 'car/taxi', 'train/MRT', 'train/high speed rail', 'juice/soda',
  // 四、六年級與國一的字
  'ocean/sea', 'ocean/wave', 'hill/mountain', 'storm/typhoon', 'storm/lightning', 'storm/wind', 'garden/yard', 'garden/field', 'castle/tower', 'gate/door', 'king/prince', 'queen/princess', 'laugh/smile', 'shout/cry', 'smart/creative', 'contest/race', 'contest/game', 'festival/parade', 'festival/holiday', 'party/picnic', 'concert/show', 'soft/comfortable', 'wonderful/funny', 'wonderful/lucky', 'terrible/dangerous', 'different/strange', 'ancient/old', 'hard/difficult', 'nervous/worried', 'nervous/scared', 'loud/noisy', 'friendly/kind', 'friendly/polite', 'desert/sand', 'desert/beach', 'rock/sand', 'choose/decide', 'collect/save', 'collect/find', 'hide/protect', 'pack/collect', 'spend/pay', 'spend/buy', 'pay/buy', 'return/give', 'return/lend', 'lend/give', 'lend/share', 'borrow/take', 'rest/sleep', 'repeat/speak', 'explain/speak', 'explain/answer', 'explain/teach', 'arrive/begin', 'touch/push', 'count/guess', 'hope/think', 'guess/think', 'curtain/window', 'floor/roof', 'stairs/ladder', 'king/giant', 'busy/crowded', 'bright/light', 'bright/sunny', 'forest/tree', 'forest/field', 'earth/sand', 'reply/answer', 'discuss/argue', 'offer/produce', 'offer/give', 'create/invent', 'create/produce', 'create/build', 'discover/find', 'discover/notice', 'accept/receive', 'accept/allow', 'suggest/warn', 'suggest/encourage', 'encourage/support', 'support/help', 'mention/describe', 'mention/introduce', 'describe/explain', 'describe/introduce', 'improve/increase', 'refuse/avoid', 'escape/avoid', 'escape/survive', 'imagine/think', 'imagine/believe', 'waste/spend', 'advice/opinion', 'advice/information', 'knowledge/information', 'knowledge/experience', 'knowledge/skill', 'skill/experience', 'problem/mistake', 'culture/tradition', 'culture/history', 'tradition/history', 'tradition/habit', 'responsibility/promise', 'success/result', 'reason/fact', 'fact/example', 'effort/energy', 'common/familiar', 'common/similar', 'similar/same', 'similar/familiar', 'similar/fair', 'responsible/independent', 'humble/shy', 'silent/quiet', 'possible/necessary', 'confident/brave', 'rare/valuable', 'valuable/expensive', 'quickly/immediately', 'quickly/suddenly', 'suddenly/immediately', 'finally/recently', 'quietly/carefully', 'quietly/politely', 'carefully/politely', 'customer/guest', 'customer/tourist', 'customer/passenger', 'passenger/tourist', 'tourist/guest', 'tourist/stranger', 'tourist/explorer', 'guest/stranger', 'member/volunteer', 'merchant/customer', 'prepare/practice', 'active/creative', 'fresh/new', 'broken/old', 'embarrassed/shy', 'disappointed/sad', 'local/common', 'foreign/strange', 'exactly/almost', 'exactly/especially', 'probably/almost'];
const near = new Set(NEAR);
export const clash = (a: Word, b: Word): boolean => a.en === b.en || a.zh === b.zh || near.has(`${a.en}/${b.en}`) || near.has(`${b.en}/${a.en}`);

/** 分類題只用界線清楚的類別，並避開可以歸到兩類的字 */
export const CLASS: Record<string, string> = { animal: '動物', color: '顏色', fruit: '水果', body: '身體部位', job: '職業', school: '文具', ride: '交通工具', wear: '穿戴在身上的東西', act: '動作', subject: '學校科目', ill: '身體不舒服的狀況', sport: '運動', season: '季節', weather: '天氣', place: '地方', plant: '蔬菜' };
const MIXED = new Set(['orange', 'fish', 'chicken', 'home', 'warm', 'cool', 'dry', 'wet', 'tomato', 'pumpkin', 'bean', 'corn', 'playground', 'farm', 'swimming pool', 'beach', 'bus stop', 'fall', 'spring', 'jogging', 'surfing', 'skating', 'skiing', 'plant', 'practice', 'farmer', 'cough', 'student', 'visit', 'travel', 'fly', 'cook', 'watch']);
export const sortable = (pool: readonly Word[]): Word[] => pool.filter((w) => CLASS[w.theme] && !MIXED.has(w.en));

// ── 名詞 ─────────────────────────────

export interface Noun { en: string; zh: string; m: string }
const nouns = (text: string): Noun[] => text.split(',').map((s) => { const [en, m, zh] = s.trim().split('/'); return { en: en!, m: m!, zh: zh! }; });
export const COUNT3 = nouns('apple/顆/蘋果,egg/顆/蛋,orange/顆/柳橙,lemon/顆/檸檬,banana/根/香蕉,mango/顆/芒果,peach/顆/桃子,strawberry/顆/草莓,cookie/片/餅乾,sandwich/個/三明治,hamburger/個/漢堡,cat/隻/貓,dog/隻/狗,ant/隻/螞蟻,elephant/隻/大象,bird/隻/鳥,pig/隻/豬,fox/隻/狐狸,mouse/隻/老鼠,sheep/隻/綿羊,monkey/隻/猴子,rabbit/隻/兔子,bear/隻/熊,duck/隻/鴨子,frog/隻/青蛙,book/本/書,pen/枝/原子筆,pencil/枝/鉛筆,eraser/個/橡皮擦,ruler/把/尺,notebook/本/筆記本,marker/枝/麥克筆,box/個/箱子,bag/個/袋子,cup/個/杯子,key/把/鑰匙,knife/把/刀子,chair/張/椅子,desk/張/書桌,bed/張/床,door/扇/門,ball/顆/球,doll/個/洋娃娃,kite/個/風箏,robot/個/機器人,car/輛/汽車,bus/輛/公車,bike/輛/腳踏車,hat/頂/帽子,dress/件/洋裝,umbrella/把/雨傘,tree/棵/樹,flower/朵/花,star/顆/星星,baby/個/嬰兒,boy/個/男孩,girl/個/女孩');
export const COUNT5 = nouns('butterfly/隻/蝴蝶,wolf/隻/狼,goose/隻/鵝,owl/隻/貓頭鷹,octopus/隻/章魚,penguin/隻/企鵝,whale/隻/鯨魚,tomato/顆/番茄,potato/顆/馬鈴薯,onion/顆/洋蔥,carrot/根/紅蘿蔔,watch/支/手錶,backpack/個/背包,camera/臺/相機,computer/臺/電腦,candle/根/蠟燭,basket/個/籃子,bottle/個/瓶子,letter/封/信,map/張/地圖,ticket/張/票,towel/條/毛巾,scarf/條/圍巾,umbrella/把/雨傘,bench/張/長椅,glass/個/玻璃杯,mirror/面/鏡子,sweater/件/毛衣,toothbrush/支/牙刷,child/個/小孩,woman/個/女人,man/個/男人,dish/個/盤子,story/個/故事');
const ODD: Record<string, string> = { mouse: 'mice', foot: 'feet', tooth: 'teeth', knife: 'knives', sheep: 'sheep', fish: 'fish', goose: 'geese', wolf: 'wolves', scarf: 'scarves', child: 'children', man: 'men', woman: 'women', deer: 'deer', shelf: 'shelves', tomato: 'tomatoes', potato: 'potatoes', mango: 'mangoes', octopus: 'octopuses' };
export const plural = (en: string): string => ODD[en] ?? (/(s|x|ch|sh)$/.test(en) ? `${en}es` : /[^aeiou]y$/.test(en) ? `${en.slice(0, -1)}ies` : `${en}s`);
export const odd = (en: string): boolean => en in ODD;
export const an = (phrase: string): string => `${/^[aeiou]/.test(phrase) && !/^uni/.test(phrase) ? 'an' : 'a'} ${phrase}`;

// ── 動詞 ─────────────────────────────

/** 原形 → 第三人稱單數、-ing、過去式 */
const FORMS: Record<string, [string, string, string]> = Object.fromEntries(('play plays playing played,watch watches watching watched,listen listens listening listened,sing sings singing sang,dance dances dancing danced,draw draws drawing drew,write writes writing wrote,do does doing did,wash washes washing washed,clean cleans cleaning cleaned,sweep sweeps sweeping swept,mop mops mopping mopped,cook cooks cooking cooked,make makes making made,bake bakes baking baked,eat eats eating ate,drink drinks drinking drank,go goes going went,ride rides riding rode,take takes taking took,walk walks walking walked,feed feeds feeding fed,study studies studying studied,practice practices practicing practiced,visit visits visiting visited,plant plants planting planted,water waters watering watered,buy buys buying bought,swim swims swimming swam,run runs running ran,jump jumps jumping jumped,fly flies flying flew,use uses using used,get gets getting got,climb climbs climbing climbed,speak speaks speaking spoke,tell tells telling told,catch catches catching caught,fix fixes fixing fixed,carry carries carrying carried,teach teaches teaching taught,brush brushes brushing brushed,paint paints painting painted').split(',').map((s) => { const [v, a, b, c] = s.split(' '); return [v!, [a!, b!, c!]]; }));
export interface Act { zh: string; v: string; rest: string; s: string; ing: string; past: string }
/** 平常會做、現在能做、昨天也能做的事 */
export const ACTS: Act[] = 'play basketball=打籃球,play soccer=踢足球,play the piano=彈鋼琴,play chess=下棋,watch TV=看電視,watch birds=賞鳥,listen to music=聽音樂,sing songs=唱歌,dance in the park=在公園跳舞,draw pictures=畫圖,write letters=寫信,do housework=做家事,wash the dishes=洗碗,wash the car=洗車,clean the room=打掃房間,sweep the floor=掃地,mop the floor=拖地,cook dinner=煮晚餐,make cakes=做蛋糕,bake cookies=烤餅乾,eat noodles=吃麵,eat breakfast=吃早餐,drink milk=喝牛奶,drink tea=喝茶,go fishing=去釣魚,go swimming=去游泳,go jogging=去慢跑,go to the park=去公園,ride a bike=騎腳踏車,take a bus=搭公車,take pictures=拍照,walk the dog=遛狗,feed the cat=餵貓,study English=讀英語,study math=讀數學,practice the piano=練鋼琴,visit friends=拜訪朋友,plant flowers=種花,water the flowers=澆花,buy bread=買麵包,swim in the pool=在游泳池游泳,run in the park=在公園跑步,jump rope=跳繩,fly a kite=放風箏,use the computer=用電腦,get up early=早起,climb mountains=爬山,speak English=說英語,tell stories=說故事,catch bugs=抓蟲,fix bikes=修腳踏車,carry water=提水,teach English=教英語,brush the dog=幫狗刷毛,paint pictures=畫水彩畫'.split(',').map((s) => {
  const [en, zh] = s.split('='), [v, ...rest] = en!.split(' '), [a, b, c] = FORMS[v!]!;
  return { zh: zh!, v: v!, rest: rest.join(' '), s: a, ing: b, past: c };
});

// ── 主詞 ─────────────────────────────

/** n：I 是我，s 是一個人（第三人稱單數），p 是其他；pro 是再提到時用的代名詞 */
export interface Subject { en: string; zh: string; n: 'I' | 's' | 'p'; pro: string }
const subjects = (text: string): Subject[] => text.split(',').map((s) => { const [en, zh, n, pro] = s.split('/'); return { en: en!, zh: zh!, n: n as Subject['n'], pro: pro! }; });
export const PEOPLE = subjects('I/我/I/I,You/你/p/you,He/他/s/he,She/她/s/she,We/我們/p/we,They/他們/p/they,My brother/我哥哥/s/he,My sister/我妹妹/s/she,My father/我爸爸/s/he,My mother/我媽媽/s/she,My uncle/我叔叔/s/he,My aunt/我阿姨/s/she,My parents/我爸媽/p/they,My friends/我的朋友們/p/they,The boy/那個男孩/s/he,The girl/那個女孩/s/she,The students/那些學生/p/they');
/** 劇情裡沒有出現的英文名字 */
const NAMES = ['Ben', 'Nina', 'Emma', 'Gavin', 'Allen', 'Hans', 'Joan', 'Kate', 'Peter', 'Helen'];
export const names = (mix: <T>(list: readonly T[]) => T[], count: number): string[] => mix(NAMES).slice(0, count);

// ── 時間 ─────────────────────────────

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** 0 到 9999 的英文數字 */
export function say(n: number): string {
  if (n >= 1000) return `${say(Math.floor(n / 1000))} thousand${n % 1000 ? `${n % 1000 < 100 ? ' and' : ''} ${say(n % 1000)}` : ''}`;
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${say(n % 100)}` : ''}`;
  return n < 20 ? ONES[n]! : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`;
}
const NTH: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
/** 序數：twenty-one → twenty-first */
export const nth = (n: number): string => say(n).replace(/[a-z]+$/, (w) => NTH[w] ?? (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));
/** 幾點幾分；t 是從 0 點起算的分鐘 */
export const oclock = (t: number): string => { const h = say(Math.floor(t / 60 + 11) % 12 + 1), m = t % 60; return m === 0 ? `${h} o'clock` : m < 10 ? `${h} oh ${say(m)}` : `${h} ${say(m)}`; };
export const digits = (t: number): string => `${Math.floor(t / 60 + 11) % 12 + 1}:${`${t % 60}`.padStart(2, '0')}`;
export const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
