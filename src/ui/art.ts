import { sceneFor } from '../../assets/gentle/scenes.ts';
/** 對話立繪與小說頁插圖。圖放進資料夾後執行 bun run content 就會登記；沒有半身立繪的人物改用專屬小圖 */
import { avatarOf } from './avatars.ts';
export { avatarOf };
import { PORTRAIT, SCENE } from './art-list.ts';
import hill from '../../assets/map/height074/optic/hill.webp';

/** 劇本用通用小人登場的人物（cast），在這裡對到他自己的立繪代號。清單見 docs/portrait-list.md */
export const PEOPLE: Readonly<Record<string, string>> = {
  // 旅途中留下的變化，人物按姓名辨識。兩地等湯的人物件代號相同，臉要分開。
  米可: 'tr-kite-girl', 奧思: 'tr-listener', 蘿薇: 'tr-cloud-tea',
  喬爾: 'tr-wool-buyer', 蘿敏: 'tr-cheese-learner', 蒂莎: 'tr-sort-rail',
  葛林頓: 'tr-song-group', 佩金: 'tr-way-teller', 路卡斯: 'tr-dry-walker',
  海寧: 'tr-walk-grandma', 畢夏: 'tr-flour-man', 桂妮: 'tr-soup-guest',
  學打燈的女孩: 'tr-lamp-girl', 來修船的女人: 'tr-boat-fixer', 進城的人: 'tr-east-travellers',
  外地的車夫: 'tr-far-carter', 東邊來的木匠: 'tr-east-family', 葛溫妮: 'tr-bread-queue',
  喬斯林: 'tr-carter-jo', 休姆: 'tr-old-hume', 席妲: 'tr-new-family',
  羅伊德: 'tr-soup-asker-old-ferry', 佩特拉: 'tr-boat-rider', 薇達: 'tr-salt-lady',
  堤姆: 'tr-order-boy', 提摩: 'tr-turned-left', 貝亞特: 'tr-three-beans',
  賈維: 'tr-slow-reader', 蘇珊娜: 'tr-queue-girl', 做陶的女人: 'tr-potter',
  跟著數的小女孩: 'tr-count-kid', 馬洛: 'tr-new-porter', 希貝兒: 'tr-market-aunt',
  哈伯特: 'tr-soup-asker-star-tower', 奧莉: 'tr-errand-girl', 霍伯特: 'tr-waiting-man',
  薩賓娜: 'tr-salt-traveler', 帕可: 'tr-tub-captain', 萊姆: 'tr-door-reader',
  梅瑞蒂: 'tr-salt-woman', 安德斯: 'tr-net-boy',
  // 小龍沒有跟著走的時候，就躺在鎮上
  小龍: 'dragon',
  伊蓮: 'elaine', 瑪芮: 'maree',
  // 小站的人（docs/stations.md）
  老西奧: 'st-banyan-market', 朗納: 'st-melon-sandbar', 約拿: 'jonah', 莫伊拉: 'st-long-net-beach', 賣鍋人: 'pot-seller', 奧菲婆婆: 'st-oyster-racks', 葛倫: 'glen', 費南: 'st-spoonbill-marsh', 菈菈: 'lala', 麥斯: 'st-turtle-back-isle', 尼克: 'nick', 傑克: 'st-free-tea', 烤串阿嬤: 'st-lantern-market', 凱西: 'casey',
  // 長明城的南門市集、東門街、城根（docs/npc-list.md）
  寶琳: 'pauline', 南恩: 'nan', 提姆: 'tim', 戈登: 'gordon', 漢森: 'hansen', 柏妮: 'bernie', 蓓絲: 'bess-gran', 尤金: 'eugene', 諾兒: 'noelle', 魯夫: 'rolf', 海倫: 'helen', 妮爾: 'nell', 裘蒂: 'judy', 柏德: 'burt', 貝蒂: 'betty', 傑可: 'jacko',
  // 小站的人（docs/stations.md）
  賈斯伯: 'st-thousand-steps', 佐伊: 'st-swaying-bridge', 艾伯特: 'st-cloud-sea-hut', 梅爾文: 'st-flower-carts', 艾格妮婆婆: 'st-jelly-well', 裘德: 'st-covered-walk', 芭芭拉阿嬤: 'st-persimmon-racks', 瑪歌: 'st-gold-lily-slope', 亨利: 'st-switchback', 庫伯: 'st-smoking-vale', 史坦: 'st-seashell-pass', 威瑪: 'st-green-bamboo', 凱特: 'st-oldest-tree', 達芙: 'st-walled-garden', 魯道: 'st-marble-gorge', 歐嘉: 'st-lights-out-hill', 崔佛: 'st-hundred-ponds', 寶拉: 'st-ox-sugar-mill', 喬治: 'st-moon-gullies', 溫斯頓: 'st-hanging-pencils', 克萊兒: 'st-dark-beach', 維吉爾: 'st-seven-storey-light',
  // 三燈港的魚市大街與坡上街（docs/npc-list.md）
  葛楚: 'gertrude', 伊戈: 'igor', 保羅: 'paul', 黛娜: 'dana', 葛雅阿嬤: 'gaia', 海妮: 'henny', 喬迪: 'jody', 尼諾: 'nino', 帕弗: 'pavo', 船上的廚師: 'ship-cook', 賣餅的老闆: 'pancake-man',
  // 三燈港的海民一家（docs/npc-list.md）
  瑪露: 'malu', 托比: 'toby', 不肯走的驢子: 'lost-courier-horse-restored', 比司吉: 'lost-courier-horse-restored',
  畢格: 'bigg', 珀兒: 'pearl', 泰德: 'ted', 布魯諾: 'bruno', 埃文: 'evan-carver', 圖莉: 'tully', 伊妲: 'ida', 老漁夫: 'old-fisher', 海莉: 'hailey', 托維: 'tovi', 庫諾: 'kuno', 伊沃: 'ivo', 梅格: 'meg', 培林: 'perrin', 烏拉婆婆: 'ulla', 洛克: 'locke', 石堆犬: 'cairn-hound-restored', 守臺階的空盔甲: 'hollow-armor-blank', 守山路的空盔甲: 'hollow-armor-restored', 溼溼的石頭: 'gate-gargoyle-blank', 小石像鬼: 'gate-gargoyle-restored', 麗莎: 'lisa', 里昂: 'leon', 泰德的女兒: 'ted-girl',
  奧登: 'auden', 守塔的老阿嬤: 'wind-granny', 守塔的阿嬤: 'wind-granny', 安塞: 'anse', 妮妲: 'nida', 哈根: 'hagen', 佛列: 'fred', 哥文: 'gowen', 尤安: 'euan', 尤安的母親: 'euan-mother', 多姆: 'dom', 補衣服的女人: 'ribbon-woman', 船長: 'captain', 朵兒: 'dorrie', 比爾: 'bill', 海菈: 'hella', 里歐: 'leo', 愛爾莎: 'elsa', 柯莉: 'corly', 擺渡人: 'ferryman', 哈爾: 'hal', 羅恩: 'ron', 席拉: 'sheila', 老狗: 'old-dog',
  鹽販: 'salt-peddler', 亞倫: 'aaron', 巴洛: 'barlow', 黛絲: 'daisy', 威利: 'willy',
  湯瑪: 'thomas', 葛蘭: 'glenn', 巴特: 'bart', 芬恩: 'finn', 燭匠: 'clerk', 蘿絲: 'rose', 小布: 'boy', 米菈: 'mira',
  抱著書的女孩: 'book-girl', 坐窗邊的男孩: 'window-boy', 綁辮子的女孩: 'braid-girl',
  信使馬: 'lost-courier-horse-restored', 疊起來的錫杯: 'tankard-imp-blank', 酒杯小妖: 'tankard-imp-restored',
  瑪莎: 'martha', 漢克: 'hank', 安諾: 'anno', 蒂莉: 'tilly', 歐文: 'shipwright',
  葛妲: 'shepherd', 席恩: 'cian', 魯本: 'ruben', 妮莎: 'nisha', 艾克: 'ike', 阿石: 'cairn-man',
  托本: 'torben', 揹籃子的男人: 'torben', 艾妲: 'ada', 杜根: 'dugan', 沃恩: 'hunter',
  諾拉: 'apprentice', 賽勒斯: 'cyrus', 貝絲: 'bess', 墨婆婆: 'granny-ink', 奧提斯: 'otis', 蓓卡: 'becca', 柏恩: 'bern',
  哈洛: 'innkeeper', 老信使: 'old-courier', 多恩: 'dorn', 潔米: 'jamie', 佩拉: 'pella', 羅文: 'rowan', 老客人: 'benno', 瑪琳: 'marin',
  爸爸: 'william', 媽媽: 'mona', 露露: 'lulu',
  // 第二幕以後的人物；還沒畫好的先用墨線小人與姓名首字（docs/npc-list.md 第 7 節）
  波頓: 'boton', 葛羅: 'garo', 黛恩: 'dayan', 柯提: 'cobbler', 莉芙: 'liv', 貝嬸: 'beth', 葛蕾塔: 'greta', 霍克: 'hawk', 奈德: 'ned', 伯爵夫人: 'goose', 莫里: 'mori', 奧娜: 'ona', 瓦阿嬤: 'granny-wa', 諾姆: 'norm', 珊妮: 'sunny', 諾姆的妻子: 'norm-wife', 達克: 'dirk', 昆恩: 'quinn', 艾文: 'evan', 貝琪: 'becky', 柯爾: 'kole', 薇拉: 'vera', 布莉: 'brie', 古妮: 'gunni', 朵拉: 'dora', 杭特: 'hunt', 提爾: 'tir', 歐麗: 'ollie', 古斯: 'gus', 蒂爾達: 'tilda', 妮娜: 'nina', 佩姬: 'peggy', 胡戈: 'hugo', 巴提: 'barty', 巴尼: 'barney', 瑪姬: 'maggie', 歐格: 'ogg', 抄寫士: 'summer-scribe', 提諾: 'tino', 塔莎: 'tasha', 露薏阿嬤: 'luyi', 諾雅: 'noya', 尼爾: 'niall', 皮貨商人: 'trader',
  // 四年級支線（docs/npc-list.md）
  修推車的叔叔: 'cart-man', 第十隻山羊: 'tenth-goat', 小羅: 'luo', 瑪蓮老師: 'teacher-marlen', 皮特: 'pete', 掌舵的人: 'goat-boatman', 高個子漁夫: 'tall-fisher', 第四戶的爺爺: 'fourth-grandpa', 送籤的信差: 'slip-courier', 趕車的爸爸: 'cart-dad', 豆溝村的婆婆: 'bean-granny', 趕車家的女孩: 'pasture-visitor',
  // 四年級支線的失名者
  擋路的石像鬼: 'gate-gargoyle-blank', 守柵門的石像鬼: 'gate-gargoyle-restored', 碗櫃裡的酒杯小妖: 'tankard-imp-blank', 站在鍋邊的酒杯小妖: 'tankard-imp-restored', 到處掉字的羊皮飛龍: 'parchment-wyvern-blank', 羊皮飛龍: 'parchment-wyvern-restored', 停不下來的石牛: 'stone-ox-blank', 石牛魔像: 'stone-ox-restored', 養傷的信使馬: 'lost-courier-horse-restored', 板子底下的墨漬: 'ink-wraith-blank', 墨漬鬼影: 'ink-wraith-restored', 雪地裡的一團繩子: 'net-crab-blank', 霧鐘: 'fog-bell-restored', 舊箱子: 'chest-mimic-restored',
  擋路的老樹: 'old-treant-blank', 坡下的老樹: 'old-treant-restored', 一團墨: 'ink-wraith-blank', 漂亮的字: 'ink-wraith-restored', 土裡的石牛: 'stone-ox-blank', 磨石粉的石牛: 'stone-ox-restored', 到處亂跑的石堆犬: 'cairn-hound-blank', 坐在路口的石堆犬: 'cairn-hound-restored', 石像鬼: 'gate-gargoyle-restored', 蹲著的石像鬼: 'gate-gargoyle-blank', 守雞舍的石像鬼: 'gate-gargoyle-restored', 躲在桶子後面的小妖: 'tankard-imp-blank', 伙房的酒杯小妖: 'tankard-imp-restored',
  蹲在牌子旁邊的石像鬼: 'gate-gargoyle-restored', 坐在岔路口的石堆犬: 'cairn-hound-restored', 稻草騎士: 'straw-guard-restored', 提燈的稻草騎士: 'straw-guard-restored', 村口的空盔甲: 'hollow-armor-restored',
  石斗: 'grain-measure-restored', 守風的石像鬼: 'gate-gargoyle-restored', 舉著木板的盔甲: 'hollow-armor-blank', 放下手的盔甲: 'hollow-armor-restored', 請假的稻草騎士: 'straw-guard-restored', 北坡的老樹人: 'old-treant-restored', 石牛: 'stone-ox-restored', 小飛龍: 'parchment-wyvern-restored', 船首像: 'prow-siren-restored',
  蘇娜: 'suna', 丹尼: 'danny', 妲雅: 'daya', 老漁夫的太太: 'fisher-wife', 丹尼的太太: 'danny-wife', 補網蟹: 'net-crab-restored', 不肯退房的補網蟹: 'net-crab-restored',
  守著蘆花的老樹人: 'old-treant-restored', 看家的老樹人: 'old-treant-restored',
  潘妮: 'penny', 洛伊: 'cairn-man',
  莎賓: 'sabin', 萊納: 'rainer', 老船工: 'rainer',
  大徒弟: 'net-apprentice', 賣碗的客人: 'bowl-seller',
  費羅: 'faro', 巴肯: 'barken', 國王: 'king-dog',
  雷鳥: 'half-thunderbird-restored',
  馬提: 'matty', 露卡: 'luca', 盧登: 'ludden', 林妮: 'linnie', 芙莉: 'flory', 安瑟: 'ansel', 漢娜: 'hannah', 歐洛: 'orlo', 馬汀: 'martin', 希達: 'hilda', 雷蒙: 'raymond', 伯蘭: 'berland',
  疊歪的舊錫杯: 'tankard-imp-blank', 數人頭的小妖: 'tankard-imp-restored', 橫在路上的老樹人: 'old-treant-blank', 讓路的老樹人: 'old-treant-restored', 守信的木箱: 'chest-mimic-blank', 守信箱: 'chest-mimic-restored',
  愛瑪: 'emma', 朵琳: 'doreen', 康拉: 'conrad', 喬恩: 'jorn', 裴利: 'perry', 海妲: 'haida', 魯伯: 'rupert', 米洛: 'milo', 康納: 'conner', 安芙: 'anfe', 奇普: 'chip', 瓊安: 'joan', 艾利: 'eli', 圖克: 'took', 西蒙: 'simon', 索恩: 'thorne', 帕克: 'parker', 華特: 'walter',
  抱著菜葉的老樹人: 'old-treant-blank', 蹲在水邊的老樹人: 'old-treant-blank', 老樹人: 'old-treant-restored', 空盔甲: 'hollow-armor-restored', 池邊的老樹人: 'old-treant-restored', 守著椅子的空盔甲: 'hollow-armor-blank', 習字帖的書頁: 'loose-page-restored', 印章盒: 'chest-mimic-restored',
  珮娜: 'pena', 甘特: 'gant', 梅寶: 'maybel', 歐德: 'oddo', 塔比: 'tabby', 布洛: 'brolo', 傑洛: 'jarro', 尤恩: 'ewan', 海蒂: 'heidi', 杜恩: 'duen', 芮塔: 'rita', 艾德溫: 'edwin', 珀西: 'percy', 赫伯: 'herbert', 諾曼: 'norman', 菲比: 'phoebe', 蘿達: 'rhoda', 柯琳: 'colleen',
  樹林邊的老太太: 'rita', 樹林邊的老阿嬤: 'rita', 掉了字的飛龍: 'parchment-wyvern-blank', 送信的飛龍: 'parchment-wyvern-restored', 蓋著紅布的獎盃: 'tankard-imp-blank', 獎盃小妖: 'tankard-imp-restored',
  蓋柏: 'gabor', 嘉黛: 'gada', 裘莎: 'jossa', 雅妮: 'yanni', 包曼: 'bauman',
  巴斯汀: 'bastin', 伊爾莎: 'ilsa', 歐登: 'odden', 塔維: 'tavi', 葛溫: 'gwen',
  荷塔: 'hetta', 阿爾多: 'aldo', 麥隆: 'myron', 埃米爾: 'emil', 瑟琳: 'serin', 雷米: 'remy', 碧翠: 'beatrix', 荷莉: 'holly', 哈康: 'haakon', 法比安: 'fabian',
  柯維: 'corvin', 蕾妲: 'leda', 菲茲: 'fitz', 哈多: 'haldor', 瑟拉: 'sera',
  洛蒂: 'lottie', 阿爾文: 'alvin', 茱恩: 'june', 奎爾: 'quill', 瓦倫: 'warren',
  摩頓: 'morton', 米卡: 'mika', 菲力: 'philip', 尤娜: 'yuna', 吉諾: 'gino',
  多格: 'doug', 奧拉: 'orla', 柏塔: 'berta', 娜雅: 'naya', 霍斯: 'horst',
  安格斯: 'angus', 艾德娜: 'edna', 蒙提: 'monty', 狄倫: 'dylan', 歐黛: 'odette',
  維克: 'vick', 露比: 'ruby', 桑德: 'sander', 愛琳: 'aileen', 伊迪絲: 'edith',
  黛博: 'deb', 琪拉: 'kira', 看鍋婆婆: 'medi', 小下午: 'little-afternoon', '叫 Wait 的羊': 'qrc-wait',
  頭上有床單的老樹: 'old-treant-blank', 打轉的信使馬: 'lost-courier-horse-blank', 哈根的杯子: 'tankard-imp-blank', 三疊杯: 'tankard-imp-restored', 湯匙上的墨點: 'ink-wraith-blank', 寶箱怪: 'chest-mimic-blank',
  莉茲: 'liz', 洛可: 'rocco', 卡洛: 'carlo', 萊諾: 'laino', 伊蒂: 'edie', 梅荻: 'medi', 杜克: 'duke', 培里: 'pelly', 歐拉: 'ola', 巴納比: 'barnaby', 黑衣: 'black-coat', 歐茲: 'ozzie', 葛列格: 'greg', 溫蒂: 'wendy', 山姆: 'sam',
  莎妲: 'sada', 蕾妮: 'laney', 德魯: 'drew', 伊娜: 'ina', 瑟芙: 'seve', 奧本: 'auburn',
  寇爾: 'kober', 諾亞: 'noah', 桃樂: 'dolly', 提歐: 'theo',
  敏蒂: 'mindy', 彼得: 'peter', 晾衣繩後的男孩: 'peter', 約瑟: 'joseph', 蘇菲: 'sophie',
  // 六年級支線：書塔
  泰歐: 'teo', 康妮: 'connie', 伍德: 'wood', 卡斯帕: 'caspar', 琴恩: 'jean', 走廊裡的空盔甲: 'hollow-armor-blank', 提燈的空盔甲: 'hollow-armor-restored', 算錯帳的酒杯小妖: 'tankard-imp-blank', 算對帳的酒杯小妖: 'tankard-imp-restored', 栽進水桶的飛龍: 'parchment-wyvern-blank', 送信的羊皮飛龍: 'parchment-wyvern-restored', 羽筆鷹女: 'quill-harpy-restored', 掃落葉的老先生: 'leaf-sweeper', 法蘭: 'fran', 羅莎: 'rosa', 騎驢子的醫生: 'donkey-doctor', 木匠: 'tower-carpenter', 木匠的小徒弟: 'plane-boy', 咬袖子的書: 'chained-tome-blank', 想起名字的書: 'chained-tome-restored', 送紙來的阿姨: 'paper-carrier', 送牛奶的阿嬤: 'milk-granny', 等發光的客人: 'moon-waiter', 桃麗: 'taffy', 魯迪: 'rudy', 找回來的借字: 'ink-wraith-restored', 最前面的一頁: 'loose-page-restored',
  // 灰渡的人（docs/npc-list.md）；阿石就是洛伊、哈維就是船長，同一個人用同一張臉
  薩羅: 'rope-saro',
  汀娜: 'granny-ink', 赫姆: 'hemm', 尼可: 'nico', 珂拉: 'cora', 埃德: 'edd', 佩格: 'peg', 羅德: 'rhodes', 約恩: 'yorn', 炘妮: 'bread-girl', 莉絲: 'sitter-liss', 葛瑞: 'grinder-grey', 小蘆: 'ribbon-woman', 小八: 'little-eight', 哈維: 'captain',
  // 六年級支線（docs/npc-list.md）
  大鬍子的大哥: 'big-beard', 修車的大叔: 'cart-fixer', 賣掃把的老木: 'broom-mu', 賣畚箕的老木: 'pan-mu', 趕車的大叔: 'birch-driver', 管糧車的大哥: 'cart-boss', 第十七圈的圈長: 'ring-head', 說話小聲的太太: 'soft-wife', 第六十二圈的圈長: 'other-head', 帶蘿蔔的阿嬤: 'radish-granny', 放石子的小男孩: 'stone-boy', 新婚的先生: 'groom', 新婚的太太: 'bride', 養羊的阿伯: 'goat-uncle', 黑山羊: 'black-goat', 很有學問的先生: 'arrow-man', 小栗: 'little-chestnut',
  織襪子的阿婆: 'sock-granny', 留著籤的女孩: 'stick-girl', 排第一個的大叔: 'front-uncle', 戴草帽的老先生: 'straw-elder', 圓臉的太太: 'round-wife', 瘦瘦的先生: 'thin-man', 男孩的弟弟: 'queue-brother', 男孩的媽媽: 'queue-mother', 腳痠的阿伯: 'sore-uncle', 佩格揹來的老婆婆: 'stool-granny', 只會抄的鷹女: 'quill-harpy-restored', 疊歪的三個錫杯: 'tankard-imp-restored', 兩村的小石斗: 'grain-measure-restored', 破破的舊戰旗: 'torn-banner-restored', 飛走的說明頁: 'loose-page-restored',
  米羅: 'miro', 蘿拉: 'lola', 梨樹村的村長: 'pear-chief', 石碗村的村長: 'bowl-chief', 木匠師傅: 'carpenter', 箍桶師傅: 'cooper', 第六十三圈的圈長: 'paper-head', 第六十一圈的圈長: 'sleeve-head', 豆豆的姊姊: 'bean-sister', 豆豆: 'bean-boy', 編草蚱蜢的小女孩: 'grass-girl', 撿柴車的車夫: 'firewood-driver', 補鞋的大叔: 'shoe-uncle', 單腳站的先生: 'one-foot', 打瞌睡的阿嬤: 'nap-granny', 顧稻草人的男孩: 'straw-boy', 抱嬰兒的太太: 'baby-mother', 種南瓜的大嬸: 'pumpkin-aunt', 磨刀的蓓塔: 'beta', 阿福: 'afu', 阿福的太太: 'afu-wife',
  // 六年級支線（潮塔、路塔；docs/npc-list.md）
  修船的哥哥: 'boat-brother', 修船的妹妹: 'boat-sister', 雷夫: 'ralph', 想撐船的男孩: 'pole-boy', 男孩的爸爸: 'pole-father', 數海鷗的女孩: 'gull-girl',
  量東西的酒杯小妖: 'tankard-imp-restored', 外礁的霧鐘: 'fog-bell-restored', 水蛇: 'river-serpent-restored', 會唱歌的船首像: 'prow-siren-restored',
  雪莉: 'shelly', 雪莉的外婆: 'shelly-grandma', 戴貝殼的男孩: 'sea-kid', 雷尼的阿姨: 'renny-aunt', 妮塔: 'nita', 烤麵包的爸爸: 'bread-dad', 種菜的媽媽: 'garden-mom',
  船工的大兒子: 'dock-son', 戴草帽的男孩: 'village-boy', 抱南瓜的女孩: 'village-girl', 船燈蛾: 'lamp-moth-restored', 沒有軍隊的戰旗: 'torn-banner-restored',
  布蘭: 'bran', 茉莉: 'molly', 老師: 'teacher', 皮普: 'pip', 希爾薇: 'sylvie',
  歐珀: 'opal', 雅各: 'jacob', 芙洛阿嬤: 'flo', 羅比: 'robby', 蘇晴老師: 'sunny', 達奇: 'dutch', 奧利: 'ollie-boy', 葛洛: 'gelo', 蘇拉: 'sura', 喝茶的人: 'waiting-man', 灰頭巾的太太: 'joyi-mother', 哈莫: 'miner-hammo', 艾佛: 'ivor', 諾爾: 'noel', 葛萊: 'gray', 小貴: 'guy', 席格: 'sig', 要當第一名的弟弟: 'first-boy', 剪羊毛的阿姨: 'shearer', 裁縫: 'tailor', 等路的人: 'waiting-man', 奧托: 'otto', 迪爾克: 'dirk', 喬依: 'joyi', 伊索德: 'isolde', 皮亞: 'pia', 米雅: 'mia', 羅瑞: 'rory', 迪迪: 'didi', 蓋文: 'gavin', 安妮: 'annie', 安琪: 'angie', 莎莉: 'sally', 迷路的人: 'payne', 諾恩: 'noen', 瑪琪: 'maggie', 裴兒: 'perle', 朵絲: 'doss', 葛斯: 'gus', 碧琪: 'bitsy', 大鬍子: 'gib', 露西: 'bell-rider', 洛倫: 'lorin', 沃特: 'walt', 貝娜: 'bena', 賀曼阿公: 'herman', 蜜娜: 'mina', 佩里: 'copy-boy', 莉亞: 'lia', 路克: 'luke', 波莉: 'polly', 藍迪: 'randy', 奧斯卡: 'oscar', 傑普: 'jep', 培恩: 'payne', 吉博: 'gib', 鋪路的大鬍子: 'gib', 餵雞的小貴: 'guy', 康拉的媽媽: 'conrad-mother',
  伯恩: 'burn', 海瑟: 'hather', 培登: 'pole-father', 埃德的新幫手: 'pole-father', 拉斯: 'las', 提默: 'young-carpenter', 蕾雅: 'ribbon-woman', 歐森: 'olsen', 培力: 'pelle', 歐利: 'orly', 米米: 'mimi', 皮恩: 'pien',
  // 國一支線：長明塔、塔前廣場與頁邊（docs/npc-list.md）；同一個人的不同叫法指到同一張圖
  奧拉夫: 'olaf', 蘿塔: 'lotta', 柯林: 'wynn', 賣馬鞍的: 'saddler', 奈達: 'wash-nelda', 養鵝的阿公: 'goose-keeper', 潔西: 'jessie', 班吉: 'benji', 哈維船長: 'captain', 來排隊的鵝: 'queue-goose',
  吃字的書蠹: 'bookworm-restored', 衡塔的天平衛士: 'scale-sentinel-restored', 樓梯底下的石柱: 'beam-giant-restored',
  箍桶的葛萊: 'gray', 海民阿姨: 'sea-aunt', 山上的阿嬤: 'hand-granny', 灰渡的大叔: 'noodle-uncle', 北倉鎮的太太: 'flour-aunt', 老礦工: 'miner', 排隊裝水的男孩: 'kettle-boy', 賣起司的先生: 'cheese-man',
  走散的小男孩: 'lost-boy', 賣釦子的露露: 'button-lulu', 織圍巾的露露: 'scarf-lulu', 第四個漢克: 'fourth-hank', 修屋頂的漢克: 'spoon-hank',
  抱鍋子的太太: 'pot-wife', 賣麵的先生: 'noodle-man', 半夜綁辮子的女孩: 'alley-girl', 穿睡衣的大叔: 'pajama-man', 磨刀的葛瑞: 'grinder-grey', 演影子的阿公: 'shadow-grandpa',
  背著長箱子的先生: 'box-man', 背箱子那家的女孩: 'box-girl', 門框家的女孩: 'box-girl', 發棚位的阿姨: 'tent-aunt', 貼花的師傅: 'roof-man', 排第一個的先生: 'loud-man',
  畫地圖的男孩: 'chalk-boy', 跳地圖的孩子: 'chalk-boy', 旅店的女孩: 'inn-girl', 校場的男孩: 'drill-boy', 排隊的阿姨: 'chalk-aunt', 抱嬰兒的媽媽: 'tent-mother', 養鵝的杜恩: 'duen', 牧場的男孩: 'pasture-boy', 沒有聲音的老先生: 'hoarse-man',
  畢利: 'duty-boy', 畢利的爸爸: 'boy-father', 明天值日的太太: 'next-aunt', 送雞湯的阿姨: 'late-aunt', 打鐵的師傅: 'hoop-smith', 不認識的小孩: 'small-kid',
  // 2026-12-27 補登記：劇本裡會說話、還沒有代號的人（docs/npc-list.md）。立牌多半先借通用的樣子，立繪交件後不必再改這裡
  // 七井礦場
  六口人家的爸爸: 'four-family', 數井的女孩: 'well-girl', 伙房的大嬸: 'cook', 米菈的媽媽: 'mira-mother', 艾文的阿嬤: 'evan-granny', 書吏: 'grain-scribe', 運木頭的車伕: 'wood-driver', 小弟弟: 'small-boy', 掉了兩顆牙的男孩: 'tooth-boy', 新來的燒水工: 'boiler', 戴紅帽的礦工: 'red-hat', 戴藍帽的礦工: 'blue-hat', 杭特的太太: 'hunt-wife', 杭特家的老大: 'hunt-son',
  // 晚鐘號
  老水手: 'old-sailor', 小水手: 'cabin-boy', 門後的女人: 'door-voice', 抱鍋子的女孩: 'pot-girl', 漁村的阿嬤: 'village-gran', 划船的女人: 'rower',
  // 羊皮紙坊
  小學徒: 'paper-boy', 大學徒: 'big-apprentice', 紙坊師傅: 'mill-master', 趕驢的人: 'carter', 練字的老先生: 'old-penman', 席妮: 'sini', 戴夫: 'dave', 凱雅: 'kaya', 班森: 'benson', 管墨的學徒: 'ink-boy', 管橋的人: 'bridge-keeper', 擺攤的媽媽: 'scribe-mother', 擺攤的爸爸: 'scribe-father', 寄信的大嬸: 'hen-letter-woman', 左岸的村長: 'left-bank-head', 右岸的村長: 'right-bank-head',
  // 雲上牧場、舊渡口。來玩的牧場孩子就是趕車家的女孩
  牧場的大嬸: 'pasture-people', 撿羊毛的女孩: 'pasture-girl', 紡羊毛的阿嬤: 'wool-granny', 路過的女人: 'passing-woman', 劈柴的叔叔: 'quiet-uncle', 做起司的一家: 'cheese-family', 四歲的弟弟: 'little-brother', 來玩的牧場孩子: 'pasture-visitor', 補靴子的老兵: 'boot-soldier',
  // 三年級與五年級主線。班諾就是旅店的老客人
  班諾: 'benno', 韋德: 'wade', 潮塔的採買: 'tide-buyer', 喬安: 'joanna', 諾頓: 'norton', 路易: 'louis', 老亨: 'old-heng', 補網的老婆婆: 'net-granny', 伊達阿嬤: 'granny-ida', 雷尼: 'renny', 戴帽子的人: 'slip-hat',
  // 衡塔。丹娜和三燈港的黛娜是兩個人
  扛空袋子的叔叔: 'queue-man', 排隊的小女孩: 'queue-girl', 煮湯的太太: 'queue-cook', 有三個弟弟的男孩: 'queue-boy', 從長明城來的爺爺: 'city-grandpa', 長坡來的鄰居: 'neighbor-bali', 羅倫: 'lorren', 羅倫的太太: 'lorren-wife', 丹娜: 'lorren-dana', 漢姆: 'ham', 七井來的太太: 'well-wife', 銅鍋鎮的老鐵匠: 'kettle-smith', 圈長們: 'ring-leaders',
  // 雷痕崖數雷聲的男孩，原本也叫羅倫，和衡塔斷了腿的爸爸撞名
  柯迪: 'cody',
  // 星塔。鏟雪的哥登和長明城的戈登是兩個人；提燈的人就是奧斯卡
  趕柴車的叔叔: 'wood-carter', 守牌子的人: 'sign-man', 賣熱栗子的女孩: 'chestnut-girl', 披著毛線披肩的太太: 'shawl-woman', 毛線披肩太太: 'shawl-woman', 披肩太太的婆婆: 'shawl-mother', 戴皮帽的人: 'fur-hat-man', 皮帽人的太太: 'fur-hat-wife', 賣蠟燭的老先生: 'candle-man', 奧斯卡太太: 'oscar-wife', 提燈的人: 'oscar', 大桶: 'big-tub', 中桶: 'middle-tub', 小桶: 'little-tub', 磨刀的布洛: 'brom', 織毛線的太太: 'young-wife', 織毛線太太的先生: 'young-husband', 學人說話的年輕人: 'mimic', 鏟雪的哥登: 'snow-gordon',
  // 書塔、潮塔、路塔、長明塔
  維達: 'veda', 艾咪: 'amy', 柔伊: 'zoe', 提水的小學徒: 'water-apprentice', 扛木頭的船工: 'dock-worker', 從河對岸來的太太: 'far-bank-woman', 守路的人: 'road-keeper', 送命令的騎士: 'order-rider', 洗衣服的太太: 'moved-woman', 踩石頭的女孩: 'step-girl', 來聽消息的人: 'tower-listener', 布告板旁邊的人: 'luka', 走音的小羊: 'tune-lamb',
  // 會說話的失名者。還沒喚回名字的那幾句，劇本的說話者直接寫 -blank
  沒有人的腳印: 'last-footprint-restored', 碎皮縫的羊: 'scraped-sheep-restored', 紙摺的飛龍: 'parchment-wyvern-restored', 藤壺騎士: 'barnacle-knight-restored', 坐在渡船邊的藤壺騎士: 'barnacle-knight-restored', 石橋巨人: 'bridge-colossus-restored', 塞壬像: 'prow-siren-restored', 天平衛士: 'scale-sentinel-restored', 走路的獅鷲: 'windless-griffin-blank', 小獅鷲: 'windless-griffin-restored', 坐在鍋子裡的獅鷲: 'windless-griffin-restored',
  龍: 'old-dragon', // 尾聲的大龍，圖還沒到以前顯示「龍」字，不借小龍的臉
};
/** 沒有這個表情時，依序改用相近的 */
const NEAR: Readonly<Record<string, readonly string[]>> = {
  smile: ['gentle', 'excited', 'moved'], gentle: ['smile', 'moved'], excited: ['smile', 'gentle'],
  sad: ['weary', 'moved'], surprised: ['moved'], determined: [], hungry: [], weary: ['sad'], exposed: ['weary', 'sad'],
};
/** code 為立繪代號 */
export const portraitOf = (code: string, expr = 'neutral'): string | undefined => {
  for (const e of [expr, ...(NEAR[expr] ?? []), 'neutral']) { const art = PORTRAIT[`${code}-${e}`]; if (art) return art; }
  return undefined;
};
/** 顯示、預載與出場巡檢都依同一順序找同一個人。離線時仍可退到他自己的小圖。 */
export function faceArt(code: string, expr = 'neutral') {
  const portrait = portraitOf(code, expr), avatar = avatarOf(code);
  return { portrait, avatar, src: portrait ?? avatar };
}

/** 劇本裡的說話者 → 立繪代號。用通用小人登場的人一定要查名字，免得兩個人共用一張臉 */
export const faceOf = (speaker: string, cast?: Readonly<Record<string, string | undefined>>): string => { if (/-(blank|restored)$/.test(speaker)) return speaker; /* 失名者用自己戰鬥前後的圖 */ const name = cast?.[speaker]; return name && !GROWN.has(speaker) ? PEOPLE[name] ?? '' : speaker; };

/** 長大以後另外畫一張的人：代號就是圖名，不照名字找從前的樣子 */
export const GROWN: ReadonlySet<string> = new Set(['lulu-grown', 'lulu-old']);

/** 年齡和失名狀態由場景決定。其餘只查正式姓名，不能拿通用村民立牌當人物代號。 */
export function actorCode(o: { name: string; sprite: string }): string {
  const key = o.sprite.split('|', 1)[0]!.replace(/^npc-/, '');
  return GROWN.has(key) || /-(blank|restored)$/.test(key) ? key : PEOPLE[o.name] ?? '';
}

/** 劇情插圖：assets/scenes/<章節編號>--<節點>.webp。小說頁、閱讀、旁白與臺詞都能放，沒有圖就只顯示文字 */
/** 分支結尾共用構圖，將來有單獨插圖時優先使用。 */
const shared: Record<string, string> = {
  // 同一個告別場景，不畫出玩家選哪一條路。分支有自己的圖時優先用。
  'm3-lamps-by-turns--end2': 'm3-lamps-by-turns--end1',
  'm3-home-lamps--z02': 'm3-home-lamps--z01',
  'm5-why-not-grab--e02': 'm5-why-not-grab--e01',
  'm5-is-there-wind--z02': 'm5-is-there-wind--z01',
  'm5-window-room--z02': 'm5-window-room--z01',
  // 問題本身不放插圖。第一次攤開物證時，先讓孩子看清楚再選或拼。
  'ch-g5-river-moved--b09': 'ch-g5-river-moved--m01',
  'm3-sign-gone--c09': 'm3-sign-gone--c10',
  'm3-ship-that-waits--c41': 'm3-ship-that-waits--m01',
  'm3-four-small-things--e15': 'm3-four-small-things--e16',
  'q5-turning-the-wood--b04': 'q5-turning-the-wood--m01',
  'w3-roots-at-the-door--t3': 'w3-roots-at-the-door--h3',
  'w3-roots-at-the-door--k3': 'w3-roots-at-the-door--h3',
  'w5-shells-on-the-ridge--h02': 'w5-shells-on-the-ridge--h01',
  'w5-both-shorter--g04': 'w5-both-shorter--f03',
  'w5-three-names-one-peak--g03': 'w5-three-names-one-peak--f02',
};
/** 爬上小山丘看見望海鏡的那一格。圖放在地形那一夾；透鏡小註（LookoutSlip）夾在同一篇的手札小註裡 */
const LOOKOUT = 'm3-ship-that-waits--d18a';
export const taleArt = (chapter: string, node: string): string | undefined => {
  const key = `${chapter}--${node}`, other = shared[key];
  if (key === LOOKOUT) return hill;
  const actual = SCENE[key] || !other ? key : other;
  return sceneFor(actual, SCENE[actual]);
};
