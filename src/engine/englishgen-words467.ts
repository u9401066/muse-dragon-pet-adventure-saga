/** 四、六年級與國一英語再加的字詞，全部自編。只有資料，不寫題目；三、五年級的字在 englishgen-words.ts */
import { ALL_WORDS, WORDS3, WORDS5, type Word } from './englishgen-words.ts';

const words = (table: Record<string, string>): Word[] => Object.entries(table).flatMap(([theme, text]) => text.split(',').map((s) => { const [en, zh] = s.trim().split('='); return { en: en!, zh: zh!, theme }; }));

/** 四年級先用五年級字表裡最常見的那些，五年級再見到就是複習 */
const EARLY = new Set('sunny cloudy rainy windy snowy warm cool spring summer fall winter Chinese English math art music hospital bank restaurant museum bakery gym farm beach supermarket bookstore hotel temple vet dentist writer artist pilot worker baker taxi truck ship scooter ambulance beef pork chicken chocolate coffee soda salt sugar honey butter tomato potato carrot onion corn pumpkin cabbage whale shark dolphin penguin kangaroo panda giraffe deer owl butterfly spider snail basketball baseball soccer tennis volleyball umbrella camera computer towel map letter gift basket bottle glasses watch ring sweater boots jeans strong young heavy light easy busy sick sweet sour round buy sell give take bring find wait help wash cut listen learn smile cry'.split(' '));
export const WORDS4: readonly Word[] = WORDS5.filter((w) => EARLY.has(w.en));
export const POOL4: readonly Word[] = [...WORDS3, ...WORDS4];

export const WORDS6: readonly Word[] = words({
  act: 'borrow=向人借,lend=借給人,choose=選擇,invite=邀請,join=參加,decide=決定,follow=跟隨,hide=躲藏,share=分享,celebrate=慶祝,finish=完成,begin=開始,arrive=到達,leave=離開,explain=解釋,protect=保護,collect=收集,pack=打包,repeat=重複,spend=花費,break=打破,hope=希望,pay=付錢,rest=休息,return=歸還,shout=大叫,touch=觸摸,count=數數,guess=猜,hate=討厭,laugh=大笑,check=檢查,save=儲存,burn=燃燒',
  nature: 'island=島嶼,lake=湖,forest=森林,desert=沙漠,valley=山谷,waterfall=瀑布,ocean=海洋,hill=小山丘,wave=海浪,rainbow=彩虹,storm=暴風雨,typhoon=颱風,earthquake=地震,lightning=閃電,volcano=火山,field=田野,rock=岩石,sand=沙子,leaf=葉子,wind=風,ice=冰,fire=火,earth=地球',
  house: 'stairs=樓梯,roof=屋頂,wall=牆壁,floor=地板,garden=花園,balcony=陽臺,gate=大門,yard=院子,curtain=窗簾,blanket=毯子,pillow=枕頭,oven=烤箱,drawer=抽屜,bell=鈴鐺,hammer=鐵鎚,ladder=梯子,rope=繩子',
  kingdom: 'castle=城堡,king=國王,queen=王后,prince=王子,princess=公主,knight=騎士,bridge=橋,tower=塔,village=村莊,sword=劍,shield=盾牌,crown=王冠,treasure=寶藏,dragon=龍,giant=巨人,wizard=巫師,flag=旗子',
  trait: 'dangerous=危險的,safe=安全的,healthy=健康的,popular=受歡迎的,funny=好笑的,lucky=幸運的,modern=現代的,ancient=古老的,wide=寬的,narrow=窄的,deep=深的,loud=大聲的,soft=柔軟的,hard=堅硬的,bright=明亮的,dark=黑暗的,crowded=擁擠的,proud=驕傲的,nervous=緊張的,comfortable=舒服的,friendly=友善的,honest=誠實的,useful=有用的,wonderful=美好的,terrible=糟糕的,strange=奇怪的,different=不同的,same=相同的,important=重要的,convenient=方便的,rich=有錢的,poor=貧窮的',
  event: 'party=派對,contest=比賽,festival=節慶,holiday=假日,picnic=野餐,concert=音樂會,parade=遊行,field trip=校外教學,race=賽跑,show=表演,wedding=婚禮,game=遊戲',
});

export const WORDS7: readonly Word[] = words({
  act: 'accept=接受,refuse=拒絕,allow=允許,avoid=避免,believe=相信,compare=比較,complain=抱怨,create=創造,describe=描述,discover=發現,discuss=討論,encourage=鼓勵,fail=失敗,improve=改善,introduce=介紹,invent=發明,mention=提到,notice=注意到,offer=提供,prepare=準備,produce=生產,receive=收到,recycle=回收,reduce=減少,increase=增加,reply=回覆,solve=解決,suggest=建議,support=支持,waste=浪費,warn=警告,apologize=道歉,argue=爭吵,breathe=呼吸,control=控制,escape=逃走,imagine=想像,translate=翻譯,regret=後悔,respect=尊重,survive=存活',
  idea: 'advice=忠告,experience=經驗,information=資訊,chance=機會,reason=原因,result=結果,mistake=錯誤,problem=問題,promise=承諾,secret=祕密,habit=習慣,goal=目標,knowledge=知識,environment=環境,energy=能量,culture=文化,history=歷史,tradition=傳統,language=語言,courage=勇氣,health=健康,weight=重量,height=高度,speed=速度,distance=距離,temperature=溫度,opinion=意見,fact=事實,example=例子,difference=差別,skill=技能,effort=努力,success=成功,responsibility=責任',
  trait: 'active=活潑的,curious=好奇的,confident=有自信的,creative=有創意的,embarrassed=尷尬的,disappointed=失望的,responsible=負責任的,independent=獨立的,selfish=自私的,stubborn=固執的,humble=謙虛的,possible=可能的,impossible=不可能的,necessary=必要的,common=常見的,rare=罕見的,similar=相似的,valuable=珍貴的,local=當地的,foreign=外國的,silent=沉默的,fresh=新鮮的,frozen=結冰的,broken=破掉的,familiar=熟悉的,fair=公平的',
  how: 'suddenly=突然,finally=終於,recently=最近,quickly=很快地,quietly=安靜地,carefully=小心地,almost=幾乎,especially=尤其,probably=很可能,together=一起,abroad=在國外,forever=永遠,immediately=立刻,luckily=幸好,exactly=正好,seldom=很少,politely=有禮貌地',
  people: 'customer=顧客,neighbor=鄰居,passenger=乘客,stranger=陌生人,guest=客人,leader=領袖,member=成員,audience=觀眾,volunteer=志工,tourist=觀光客,judge=法官,merchant=商人,messenger=信差,guard=守衛,explorer=探險家,inventor=發明家',
});
export const BIG_WORDS: readonly Word[] = [...ALL_WORDS, ...WORDS6, ...WORDS7];
/** 拼錯的字不能剛好是另一個真的字 */
export const REAL: ReadonlySet<string> = new Set([...BIG_WORDS.map((w) => w.en), ...'send land lead brake wed boll well fell bern born roof ruck lake lace sale sail sold cost cast lost past pest band bend bond wall will hell hall hull hill hole hale half wave wove rose race rice rich reach reef roof loaf lief leave live alive aloud loud laud wend wand wind fir fair fare far for fur here hair heir pair pear peer pier king thing deer dear desert dessert quite quiet angel angle diary dairy lose loose chose breath bath bathe clam calm'.split(' ')]);
