import pic01 from './01.webp';
import pic02 from './02.webp';
import pic03 from './03.webp';
import pic04 from './04.webp';
import pic05 from './05.webp';
import pic06 from './06.webp';
import pic07 from './07.webp';
import pic08 from './08.webp';
import pic09 from './09.webp';
import pic10 from './10.webp';
import pic11 from './11.webp';
import pic12 from './12.webp';
import pic13 from './13.webp';
import pic14 from './14.webp';
import pic15 from './15.webp';
import pic16 from './16.webp';
import pic17 from './17.webp';
import pic18 from './18.webp';
import pic19 from './19.webp';
import pic20 from './20.webp';
import pic21 from './21.webp';
import pic22 from './22.webp';
import pic23 from './23.webp';
import pic24 from './24.webp';
import pic25 from './25.webp';
import pic26 from './26.webp';
import pic27 from './27.webp';
import pic28 from './28.webp';
import pic29 from './29.webp';
import pic30 from './30.webp';
import pic31 from './31.webp';
import pic32 from './32.webp';
import pic33 from './33.webp';
import pic34 from './34.webp';
import pic35 from './35.webp';
import pic36 from './36.webp';
import pic37 from './37.webp';
import pic38 from './38.webp';
import pic39 from './39.webp';
import pic40 from './40.webp';
import pic41 from './41.webp';
import pic42 from './42.webp';
import pic43 from './43.webp';
import pic44 from './44.webp';
import pic45 from './45.webp';
import pic46 from './46.webp';
import pic47 from './47.webp';
import pic48 from './48.webp';
import pic49 from './49.webp';
import pic50 from './50.webp';
import pic51 from './51.webp';
import pic52 from './52.webp';
import pic53 from './53.webp';
import pic54 from './54.webp';
import pic55 from './55.webp';
import pic56 from './56.webp';
import pic57 from './57.webp';
import pic58 from './58.webp';
import pic59 from './59.webp';
import pic60 from './60.webp';
import pic61 from './61.webp';
import pic62 from './62.webp';
import pic63 from './63.webp';
import pic64 from './64.webp';
import pic65 from './65.webp';
import pic66 from './66.webp';
import pic67 from './67.webp';
import pic68 from './68.webp';

/** 路旁見聞。at 是大道上的互動點，art 是預先檢查整張圖淨空的路肩落腳點。tall 以公尺計。 */
export interface Visit {
  id: string; region: string; url: string; at: [number, number]; reach: number;
  art: [number, number]; tall: number; action: string; look: string;
  /** 手札小註的題目：直接寫那樣東西真正的名字 */
  topic?: string; note?: string; /** 給審稿看，畫面上不顯示 */ source?: string;
}

/** 追花的蜂車（honey-wagon）與白夾子的螃蟹（white-claw）的小註在 src/content/maps/kingdom-waysides.json */
export const visits: readonly Visit[] = [
  // 銀脊山脈
  { id: 'roadside-01', region: 'silver-ridge', url: pic01, at: [596.311, 776.164], reach: 1.5, art: [597.411,775.194], tall: 1.1,
    action: '看分水木', look: '木頭上鋸了三道水溝。兩邊的水流進田裡，中間最窄的那一道流去磨坊。磨坊的人每天都來看一眼，怕有人把他的水堵住。',
    topic: '分水的木頭', note: '像這樣把河水帶進田裡的水溝，叫做「圳」。彰化的八堡圳三百多年前就開始挖，把濁水溪的水帶到平原上灌溉。沿著水看看，哪一道流進田裡？', source: 'https://www.ia.gov.tw/zh-TW/media/StoryContent?a=109&id=449&p=1&listid=109' },
  { id: 'roadside-02', region: 'silver-ridge', url: pic02, at: [589.147, 726.796], reach: 1.5, art: [590.547,726.915], tall: 1.73,
    action: '問背穀袋的腳夫', look: '「我們村的穀袋都長得一樣，我閉著眼睛也摸得出我家的。袋角有一朵花，是我女兒縫的，每次都害我手上勾到線頭。」' },
  { id: 'roadside-03', region: 'silver-ridge', url: pic03, at: [581.289, 678.581], reach: 1.5, art: [582.689,678.785], tall: 0.68,
    action: '看換下來的木齒', look: '三根木齒排在石頭上，是磨坊剛換下來的。兩根磨得發亮，第三根斷了一半，裂縫裡還夾著麥殼。' },
  { id: 'roadside-04', region: 'silver-ridge', url: pic04, at: [558.056, 607.289], reach: 3.6, art: [559.456,606.768], tall: 0.93,
    action: '看圳邊的竹筒', look: '竹筒裡裝著半筒水。做竹筒的人教你蹲下來，讓眼睛和水面一樣高。咦，遠處的田埂怎麼是歪的？',
    topic: '看起來往上流的水', note: '臺東的都蘭有一條水溝，水看起來好像往高處流。其實水溝和旁邊的路都在下坡，是四周的山和樹讓眼睛弄錯了。水還是一直往低的地方流。', source: 'https://www.eastcoast-nsa.gov.tw/zh-tw/attractions/detail/33/' },
  { id: 'roadside-05', region: 'silver-ridge', url: pic05, at: [521.656, 569.924], reach: 1.5, art: [522.656,569.043], tall: 1.73,
    action: '問橋頭的木匠', look: '「我要量這座橋有多長，所以帶繩子。我兒子要數橋下有幾條魚，所以帶一碗豆子，看到一條就丟一顆。他數到睡著了，現在換我幫他數。」' },
  { id: 'roadside-06', region: 'silver-ridge', url: pic06, at: [470.016, 537.488], reach: 1.5, art: [470.516,536.413], tall: 0.75,
    action: '看石板上的車轍', look: '運礦的車子好多年都走同一條路，石板被輪子磨出兩道深深的溝。轉彎的地方最寬，放得下你的一隻鞋。' },
  { id: 'roadside-07', region: 'silver-ridge', url: pic07, at: [519.478, 495.343], reach: 1.5, art: [518.678,494.362], tall: 1.73,
    action: '問繫繩的嚮導', look: '「今天霧很大，大家都要抓著我這條紅繩走。要是走散了，不要自己亂跑，也不要來找我。站在原地喊，我會沿著繩子走回去找你。」',
    topic: '走散了怎麼辦', note: '迷路的時候，先停下來，找一個不會動的東西記住，像是一座橋或一棵大樹。在城裡和爸媽走散了也一樣：待在原地，找穿制服的店員或警察幫忙，不要自己越走越遠。', source: 'https://www.tgschool.co.uk/children/keeping-safe/getting-lost' },
  { id: 'roadside-08', region: 'silver-ridge', url: pic08, at: [589.091, 473.308], reach: 1.5, art: [588.391,472.174], tall: 1.22,
    action: '看羊圈的門閂', look: '圍欄裡的草長到膝蓋那麼高，外面的草卻被吃得短短的。門閂上還卡著一小撮褐色的毛。牧羊人每天都把門關好，原來羊自己會開門！' },
  { id: 'roadside-09', region: 'silver-ridge', url: pic09, at: [642.836, 409.648], reach: 1.5, art: [644.136,409.167], tall: 1.73,
    action: '問守山人', look: '「我第一次聽到這種叫聲，以為是我家的狗跑丟了。我揹著半袋麵粉滿山找，找到天亮，草叢裡跑出來的是一隻小鹿。」',
    topic: '叫聲像狗的小鹿', note: '臺灣的山上真的有這種小鹿，叫做山羌，是臺灣最小的鹿。牠受到驚嚇的時候，叫聲很像狗。遇見牠就站在原地看，不要追，也不要餵。', source: 'https://zoo.kcg.gov.tw/zh-tw/animal/37/' },
  { id: 'roadside-10', region: 'silver-ridge', url: pic10, at: [607.368, 365.899], reach: 1.5, art: [608.668,364.985], tall: 1.62,
    action: '看屋簷下的冰柱', look: '屋頂的一邊正在滴水，另一邊的冰柱還有手指那麼長。看山屋的人說，早上太陽先晒到哪一邊，看冰柱就知道。' },
  // 低語林
  { id: 'roadside-11', region: 'whisperwood', url: pic11, at: [555.234, 786.52], reach: 1.5, art: [556.034,785.418], tall: 1.66,
    action: '看露出來的竹編牆', look: '這面牆的泥土掉了一塊，露出裡面的竹片，一條壓一條，跟菜籃的編法一樣。屋主說他不急著補，因為客人都喜歡停下來看。',
    topic: '搬得走的房子', note: '臺灣西南邊的海邊，以前有一種用竹子搭的房子，叫做「竹籠厝」。大水快來的時候，全村的人會一起把房子扛起來搬走。要是搬的是你家，你會先找誰來幫忙？', source: 'https://the.nmth.gov.tw/nmth/zh-tw/Special/SpecialDetail/1f317b78-c5dd-4ae3-bf83-65bfd7c585a7' },
  { id: 'roadside-12', region: 'whisperwood', url: pic12, at: [526.305, 779.18], reach: 1.5, art: [526.305,778.054], tall: 1.58,
    action: '問揹紙的學徒', look: '「剛才下雨，我把斗篷脫下來給紙穿。我淋溼了，烤烤火就好。這一疊紙要是淋溼，就會全部黏在一起，師傅會叫我一張一張撕開。」',
    topic: '埔里的手工紙', note: '臺灣的埔里很會做手工紙，因為那裡的水適合造紙，做出來的紙比較不容易變黃。造紙的時候要用很多水，做好以後卻最怕水。', source: 'https://ws.th.gov.tw/002/TH/tjpdf20241015/var/www/html/new_site/05publish/03publishquery/02journal/tj/401061215.pdf' },
  { id: 'roadside-13', region: 'whisperwood', url: pic13, at: [478.502, 776.791], reach: 1.5, art: [478.602,775.621], tall: 1.1,
    action: '看樹蔭下的蜂箱', look: '一隻蜜蜂擠進小洞，後腿上掛著兩團黃黃的花粉。下一隻帶回來的是橘色的。牠們今天去的不是同一座花園。' },
  { id: 'roadside-14', region: 'whisperwood', url: pic14, at: [415.264, 768.537], reach: 1.5, art: [416.364,767.575], tall: 1.46,
    action: '看屋角的老樹根', look: '砌牆的人發現樹根從這裡鑽出來。他沒有把樹根砍掉，還拿磚頭繞著它排，特地留了一個半圓形的洞。' },
  { id: 'roadside-15', region: 'whisperwood', url: pic15, at: [352.45, 709.216], reach: 1.5, art: [353.75,708.835], tall: 1.73,
    action: '問刻偶師傅', look: '「這塊木頭上有一個疤，我想了三天。你幫我決定，要刻成騎士的鼻子，還是當作他衣服上的大鈕扣？」' },
  { id: 'roadside-16', region: 'whisperwood', url: pic16, at: [286.001, 729.265], reach: 1.5, art: [285.001,728.381], tall: 0.72,
    action: '看修橋的竹片', look: '修橋的人把竹片分成兩堆，長的拿去修橋。短的他捨不得丟，正在編成一張小凳子，已經編好一半了。' },
  { id: 'roadside-17', region: 'whisperwood', url: pic17, at: [173.087, 868.11], reach: 1.5, art: [171.887,867.429], tall: 1.73,
    action: '問裝訂書本的師傅', look: '「我把縫書的線晒在屋簷下，昨天少了一截。今天早上我才看到，線頭掛在燕子窩外面。算了，牠們家有小孩，比我更需要。」',
    topic: '掉在地上的小鳥', note: '春天和夏天，有時候會看到小鳥在地上跳。牠多半正在學飛，爸爸媽媽就在旁邊。先退遠一點看，不要帶回家。如果牠受傷了，或等了很久都沒有大鳥來，再請大人打電話找人幫忙。', source: 'https://www.ntpc.gov.tw/ch/home.jsp?id=28&dataserno=202405310077' },
  // 風切高原
  { id: 'roadside-18', region: 'windcut', url: pic18, at: [636.504, 781.028], reach: 1.5, art: [635.004,780.164], tall: 2.12,
    action: '看山口的風旗', look: '兩面小旗插在石牆旁邊，紅的往左邊飄，藍的往右邊飄。守山口的人每天為了該相信哪一面，跟他弟弟吵一次。',
    topic: '風的名字', note: '風被牆擋住會打轉，所以看風向要找空曠的地方。從北邊吹過來的風叫做北風，看的是它「從哪裡來」。臺灣冬天常吹的「東北季風」，就是從東北邊的海上來的。', source: 'https://edu.cwa.gov.tw/PopularScience/wt/wt_3.html' },
  { id: 'roadside-19', region: 'windcut', url: pic19, at: [659.127, 765.455], reach: 1.5, art: [658.127,764.574], tall: 1.73,
    action: '問趕羊人', look: '「一隻、兩隻……奇怪，又少一隻。你幫我看看，我的斗篷後面是不是多了四條腿？」' },
  { id: 'roadside-20', region: 'windcut', url: pic20, at: [728.096, 715.163], reach: 1.5, art: [727.096,714.024], tall: 1.87,
    action: '看霧裡的集水網', look: '沒有下雨，網子上卻掛滿水珠，一顆一顆滾進竹槽裡。看網子的人說：「山那邊的人天天晒太陽，都不相信我們這裡每天是溼的。我帶他們爬上來看，他們才相信。」',
    topic: '山這邊下雨，山那邊晴天', note: '臺灣的冬天常常這樣。風從東北邊的海上吹來，帶著很多水氣，碰到高山就下雨，所以北邊和東北邊常常溼答答的。風翻過山以後變乾了，南邊的人還在晒太陽。', source: 'https://edu.cwa.gov.tw/PopularScience/kids/wt/wt_11.html' },
  { id: 'roadside-21', region: 'windcut', url: pic21, at: [830.746, 652.182], reach: 1.5, art: [829.447,651.432], tall: 1.55,
    action: '聽竹管裡的風', look: '風一吹，短的竹管先尖尖地叫了一聲，長的才嗡嗡地響起來。做竹管的人說，他兒子跟他說話也是這樣，一個先叫，一個慢慢回答。' },
  { id: 'roadside-22', region: 'windcut', url: pic22, at: [855.59, 617.995], reach: 1.5, art: [854.19,617.614], tall: 1.73,
    action: '問修鈴師傅', look: '「這個鈴鐺裡塞了羊毛，不會響。小羊剛睡著，牠媽媽還要低頭吃草，我怕鈴鐺一響，又把小羊吵醒。」' },
  { id: 'honey-wagon', region: 'windcut', url: pic23, at: [912.499, 598.473], reach: 1.5, art: [912.499,597.341], tall: 1.56,
    action: '看追花的蜂車', look: '小木車上放著三個蜂窩，蜜蜂進進出出。車上貼著一張字條：「山下的花謝了，山上的花才剛開。我去問路，馬上回來。請不要敲蜂窩，牠們已經搬了一整天的家，很累。」' },
  { id: 'roadside-24', region: 'windcut', url: pic24, at: [989.027, 601.784], reach: 1.5, art: [989.027,600.604], tall: 1.4,
    action: '看斷崖邊的箭頭', look: '有人用小石頭排了一個大箭頭，告訴你往哪裡走。旁邊還有一個小小的箭頭，指著剛長出來的菇。排的人一定是走到一半，蹲下來玩了一會兒。' },
  { id: 'roadside-25', region: 'windcut', url: pic25, at: [1016.508, 471.786], reach: 1.5, art: [1018.008,472.005], tall: 1.73,
    action: '問守夜的牧人', look: '「我晚上出來看羊，才發現這種小草會睡覺。白天它的葉子張得開開的，到了晚上，全部垂下來。所以我走這一段路都很小聲。」',
    topic: '會睡覺的小草', note: '這種小草在臺灣的路邊和花盆裡都找得到，有人叫它「鹽酸草」，開小小的黃花。它的葉子到了晚上或下雨天就會垂下來。以前的小孩會剝掉葉柄外面的皮，兩根勾在一起拉，看誰的先斷。問問阿公阿嬤有沒有玩過。', source: 'https://kmweb.moa.gov.tw/redirect_files.php?id=155663' },
  // 舊河原
  { id: 'roadside-26', region: 'old-riverbed', url: pic26, at: [637.082, 803.572], reach: 1.5, art: [637.082,802.388], tall: 1.72,
    action: '看石柱上的水痕', look: '石柱上刻了好幾條線，每條線都是一次大水淹到的地方。最上面那條比你還高，再上去刻了一艘小船。那一年，大家是坐船從這裡過去的。' },
  { id: 'roadside-27', region: 'old-riverbed', url: pic27, at: [686.526, 810.485], reach: 1.5, art: [686.626,809.304], tall: 1.73,
    action: '問補網人', look: '「你看，這幾格網子是藍色的。那天我補到一半，線用完了，只好拆我自己的袖子。回家我太太問我，袖子怎麼短了一截。」' },
  { id: 'roadside-28', region: 'old-riverbed', url: pic28, at: [716.11, 813.603], reach: 1.5, art: [716.11,812.435], tall: 1.44,
    action: '看舊渡船的木牌', look: '牌子上刻著一艘渡船，船旁邊刻了一隻雞。以前坐船過河，人要付一枚銅板，雞要不要付，大家吵了很多年。最後船夫刻上這隻雞，意思是抱在懷裡的不用錢。',
    topic: '不用錢的渡船', note: '以前過大甲溪很危險，坐船又很貴。後來有人出面募款，大家捐錢買了田，用田租請船夫，讓過河的人不用付錢，叫做「義渡」。', source: 'https://dcollection.lib.thu.edu.tw/wp-content/uploads/2024/12/第46期館刊54-63.pdf' },
  { id: 'roadside-29', region: 'old-riverbed', url: pic29, at: [760.498, 825.246], reach: 1.5, art: [761.298,824.265], tall: 1.73,
    action: '問巡堤人', look: '「我腰上這個鐵環，以前釘在河邊，是綁船用的。現在這裡種了田，沒有船了，我就拿來綁牛。牛不會被水沖走，我比較放心。」',
    topic: '以前是水的地方', note: '臺南有一座歷史博物館，蓋博物館的那塊地，以前是一片叫「臺江」的海。河流改了路，沙子越積越多，海就慢慢變成了陸地。', source: 'https://the.nmth.gov.tw/nmth/zh-tw/Special/SpecialDetail/1f317b78-c5dd-4ae3-bf83-65bfd7c585a7' },
  { id: 'roadside-30', region: 'old-riverbed', url: pic30, at: [873.98, 1028.299], reach: 3.6, art: [872.28,1028.854], tall: 1.85,
    action: '看鐘架上的繩結', look: '敲鐘的繩子綁起來了，旁邊掛了一塊木板和一支小木槌。隔壁的寶寶這幾天剛學會睡整晚，全村說好了，先改敲木板。' },
  { id: 'roadside-31', region: 'old-riverbed', url: pic31, at: [895.094, 1109.171], reach: 1.5, art: [896.594,1108.89], tall: 1.73,
    action: '問榨糖的師傅', look: '「我煮糖的時候，孩子都守在鍋子旁邊。等我把糖倒完，他們就拿竹片來刮鍋底。我每次都故意留一點點。」' },
  { id: 'roadside-32', region: 'old-riverbed', url: pic32, at: [937.081, 1170.262], reach: 1.5, art: [937.956,1168.746], tall: 1.46,
    action: '看翻過來的門牌', look: '門牌的正面只有一個數字，背面卻刻得滿滿的：一棵樹、兩間屋子，還有一條通到水井的小路。屋主怕寄信的人找不到，乾脆把地圖刻在後面。' },
  { id: 'roadside-33', region: 'old-riverbed', url: pic33, at: [969.594, 1219.942], reach: 1.5, art: [970.994,1219.761], tall: 1.73,
    action: '問修路的石匠', look: '「這塊石頭要翻過來鋪。你看，底下刻著人家的姓。朝上放，大家天天踩，過幾年就磨不見了。」' },
  // 三燈灣
  { id: 'roadside-34', region: 'three-lamps', url: pic34, at: [594.924, 847.184], reach: 1.5, art: [593.324,847.658], tall: 1.58,
    action: '看成捆的燈架', look: '一捆一捆的竹架子，都是要送去做燈籠的。每一捆綁著不同顏色的布，才不會送錯人。紅布那一捆還掛著一把畫了魚的扇子，那一家要做的是魚燈。' },
  { id: 'roadside-35', region: 'three-lamps', url: pic35, at: [591.838, 875.248], reach: 1.5, art: [593.338,875.722], tall: 1.58,
    action: '問賣燈的婆婆', look: '「這個鯉魚燈賣不掉啦。我孫子每天來幫牠取一個新名字，昨天叫咕嚕，今天叫船長。都有名字了，我怎麼捨得賣？」' },
  { id: 'roadside-36', region: 'three-lamps', url: pic36, at: [590.571, 922.402], reach: 1.5, art: [588.771,922.657], tall: 1.85,
    action: '看送貨的牛車', look: '這輛牛車的輪子上綁了一圈舊草繩。趕車的人都是半夜送貨，輪子包起來，走在石板路上就只有沙沙的聲音，不會吵醒大家。' },
  { id: 'roadside-37', region: 'three-lamps', url: pic37, at: [586.414, 1006.581], reach: 1.5, art: [587.914,1007.1], tall: 1.73,
    action: '問挑鹽人', look: '「籃子空了也會響。你聽，前面叩叩叩，是籃子撞到扁擔。後面噹噹噹，是我放便當的碗，它在提醒我肚子餓了。」' },
  { id: 'roadside-38', region: 'three-lamps', url: pic38, at: [590.057, 1057.419], reach: 1.5, art: [588.557,1057.791], tall: 1.24,
    action: '看鹽田的水門', look: '水門只開一條小縫，讓海水慢慢流進田裡。隔壁那一格昨天已經晒乾了，白白的，像下過霜。晒鹽的人說，不要急，太陽會幫忙。',
    topic: '用瓦片鋪的鹽田', note: '臺南北門的井仔腳有一片很老的鹽田，地上鋪滿破掉的瓦片。把海水引進來，太陽把水晒乾，鹽就留在瓦片上了。', source: 'https://www.swcoast-nsa.gov.tw/zh-tw/attraction/details/369' },
  { id: 'roadside-39', region: 'three-lamps', url: pic39, at: [598.345, 1150.615], reach: 1.5, art: [599.945,1150.515], tall: 1,
    action: '看測深繩', look: '繩子上隔一段就打一個結，最下面綁著一塊重重的鉛。船員把它丟進海裡，數一數沉下去幾個結，就知道水有多深。鉛塊上還黏著海底的泥巴。' },
  { id: 'roadside-40', region: 'three-lamps', url: pic40, at: [607.504, 1209.426], reach: 1.5, art: [609.304,1208.996], tall: 1.9,
    action: '問掌舵的船員', look: '「你看岸上那兩棵樹。等它們疊在一起，看起來像一棵，就要轉彎了。這是我爸爸教我的，那時候樹還沒有屋頂高呢。」' },
  { id: 'roadside-41', region: 'three-lamps', url: pic41, at: [585.55, 1298.2], reach: 1.5, art: [584.25,1297.426], tall: 1.42,
    action: '看海上的浮標', look: '一隻燕鷗站在浮標上。浮標跟著海浪搖過來、搖過去，牠的身體也跟著搖，可是頭一直停在同一個地方，動也不動。' },
  { id: 'roadside-42', region: 'three-lamps', url: pic42, at: [529.037, 1348.628], reach: 1.5, art: [527.537,1347.68], tall: 1.84,
    action: '問補帆的水手', look: '「這塊紅布本來是我的褲子。船帆破了，我找不到別的布。現在大家遠遠看到紅色的補丁，就知道是我們的船回來了。」' },
  { id: 'roadside-43', region: 'three-lamps', url: pic43, at: [514.885, 1404.648], reach: 3.6, art: [515.585,1403.415], tall: 0.89,
    action: '看船上的信筒', look: '船上的信要裝在這個筒子裡，掉進海裡也不會溼。開口封著紅色的蠟，上面壓了一個貝殼的印子。收信的人先看貝殼，就知道是誰寄的。' },
  { id: 'roadside-44', region: 'three-lamps', url: pic44, at: [591.107, 1447.727], reach: 1.5, art: [592.707,1446.818], tall: 1.97,
    action: '問領港員', look: '「退潮的時候，那邊會冒出一排黑石頭。我小時候以為是島在長大，天天跑來量。現在我長大了，換我告訴大船要繞開它。」',
    topic: '幫船指路的石塔', note: '澎湖的西嶼，以前有一座石頭蓋的塔，晚上點燈幫船指路。後來才在那裡改建成鐵造的燈塔。', source: 'https://www.motcmpb.gov.tw/Lighthouse/Detail/d793b0f1-7230-48a8-9a7a-c0ca4b2fccb8?SiteId=1&NodeId=50091' },
  { id: 'roadside-45', region: 'three-lamps', url: pic45, at: [613.552, 1475.879], reach: 1.5, art: [615.252,1475.409], tall: 2.1,
    action: '看潮塔的舊梯子', look: '最下面兩階長滿了白色的小藤壺，上面那一階就乾乾淨淨的，看得到石匠刻的花。海水每天漲到哪裡，藤壺都幫你記好了。' },
  // 玻璃匠村支路
  { id: 'roadside-46', region: 'glass', url: pic46, at: [581.752, 825.745], reach: 1.5, art: [580.252,825.025], tall: 1.6,
    action: '看燭芯晾架', look: '棉線一條一條掛在架子上，下面都綁著一顆小石頭，線才會直直的。做蠟燭的人用手指彈了一下，全部的石頭都跟著跳舞。' },
  { id: 'roadside-47', region: 'glass', url: pic47, at: [551.014, 864.359], reach: 1.5, art: [549.814,863.678], tall: 1.73,
    action: '問送蠟的養蜂人', look: '「我這頂帽子差一點拿不回來。風把它吹到一棵滿身是刺的樹上，連鳥都不敢停，我也不敢爬。可是那棵樹的嫩葉好香，我媽媽煎蛋都會放幾片。」',
    topic: '連鳥都不敢停的樹', note: '臺灣有一種樹，樹幹上都是刺，所以叫「鳥不踏」，也叫「刺蔥」。它的嫩葉很香，可以煎蛋、煮湯，布農族、阿美族、卑南族和魯凱族都會拿它做菜。野外的葉子不要自己摘來吃。', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=39506' },
  { id: 'roadside-48', region: 'glass', url: pic48, at: [522.702, 901.083], reach: 1.5, art: [521.702,900.29], tall: 0.69,
    action: '看沾滿蠟的木杓', look: '杓子上的蠟一層蓋著一層。最外面是白的，有一塊掉了，露出裡面的紅色。看來上個月做的是紅蠟燭，做完沒有人洗杓子。' },
  { id: 'roadside-49', region: 'glass', url: pic49, at: [471.102, 954.579], reach: 1.5, art: [469.902,953.898], tall: 1.73,
    action: '問推砂車的工匠', look: '「推這一段下坡，我最怕打噴嚏。上次我打了一個，手一鬆，砂子比我還早到村子裡。」' },
  { id: 'roadside-50', region: 'glass', url: pic50, at: [432.169, 986.106], reach: 1.5, art: [431.369,985.146], tall: 0.8,
    action: '看裝碎玻璃的木箱', look: '三個箱子裡裝的都是碎玻璃。工匠在每個箱子外面嵌了一小片當記號：一片透明、一片綠色、一片褐色。這樣不用打開，就知道要拿哪一箱。' },
  { id: 'roadside-51', region: 'glass', url: pic51, at: [395.411, 1019.576], reach: 1.5, art: [394.211,1018.895], tall: 1.73,
    action: '問送窗子的師傅', look: '「我背著這扇窗子走了半天。後面的人都不會無聊，因為他們一路從窗子裡看風景，只有我什麼都看不到。」' },
  { id: 'roadside-52', region: 'glass', url: pic52, at: [367.82, 1041.89], reach: 1.5, art: [369.42,1043.27], tall: 1.6,
    action: '看掛在樹上的玻璃珠', look: '玻璃匠村的孩子把做壞的玻璃珠掛在樹上。太陽一照，地上就有好多彩色的亮點。葉子一動，亮點也跟著跑，小狗追了一個下午。' },
  // 騎士校場支路
  { id: 'roadside-53', region: 'school', url: pic53, at: [635.065, 831.545], reach: 1.5, art: [636.265,830.664], tall: 1.73,
    action: '看路旁的習字板', look: '板子上畫了一座橋，橋下面畫了三輛車，一個字也沒有。旁邊的孩子忽然大叫：「三輛車一起過橋，轟轟轟！我知道老師要我們寫哪一個字了！」' },
  { id: 'roadside-54', region: 'school', url: pic54, at: [672.49, 866.025], reach: 1.5, art: [673.79,865.599], tall: 1.58,
    action: '問送書的學徒', look: '「這本書明明很薄，怎麼越走越重？喔，原來我妹妹又把石頭夾進去當書籤了。」' },
  { id: 'roadside-55', region: 'school', url: pic55, at: [716.166, 934.96], reach: 1.5, art: [717.466,934.482], tall: 0.74,
    action: '看量距繩', look: '兩根木樁中間拉了一條繩子，上面打了好多小結，每個結都隔得一樣遠。學徒用它量路。綁紅線的那一頭，要自己先站好，不可以偷偷往前走。' },
  { id: 'roadside-56', region: 'school', url: pic56, at: [731.149, 983.365], reach: 1.5, art: [732.649,983.384], tall: 1.73,
    action: '問回程的馬伕', look: '「我的馬每次走到這裡就要停下來。以前這裡有一個賣紅蘿蔔的攤子，三年前就搬走了，牠還記得。所以我現在都自己帶一根。」' },
  { id: 'roadside-57', region: 'school', url: pic57, at: [743.998, 1014.262], reach: 1.5, art: [745.598,1014.348], tall: 1.62,
    action: '看草靶上的補丁', look: '草靶的正中間補了一塊新布，邊邊卻有一個小洞。那不是箭射的。一隻麻雀正從裡面拉出一根稻草，要拿回去蓋房子。' },
  { id: 'roadside-58', region: 'school', url: pic58, at: [756.018, 1059.927], reach: 1.5, art: [757.418,1059.646], tall: 1.73,
    action: '問擦盾牌的見習騎士', look: '「盾牌擦得很亮，就看得到後面的人。我剛才就是這樣抓到偷吃我點心的人。是我們隊長。」' },
  // 三燈港沿岸
  { id: 'roadside-59', region: 'three-lamps', url: pic59, at: [552.787, 1115.83], reach: 1.5, art: [552.487,1114.679], tall: 0.83,
    action: '看船匠的木樣', look: '這塊彎彎的木板上有一排小洞，是船匠用來比的。船的左邊照著鑽一次，翻過來，右邊再鑽一次，兩邊的洞就會一樣高。' },
  { id: 'white-claw', region: 'three-lamps', url: pic60, at: [504.909, 1157.145], reach: 1.5, art: [503.809,1156.195], tall: 1.5,
    action: '看白夾子的螃蟹', look: '木牌上畫著一隻小螃蟹。牠一邊的夾子很小，另一邊又大又白，好像在跟人招手。旁邊有船員留下的一行字：「a white claw」。claw 是夾子，white 是白色。' },
  { id: 'roadside-61', region: 'three-lamps', url: pic61, at: [473.349, 1185.379], reach: 1.5, art: [472.349,1184.595], tall: 0.72,
    action: '看潮池邊的石頭', look: '石頭縫裡開了一朵紅色的小花。海水一退，花瓣全部縮進去，變成一團溼溼的小球。蚵棚村的孩子說：「它不是花，它會吃東西！」',
    topic: '海葵', note: '這是海葵，牠是動物，住在海邊的石頭縫裡。看起來像花瓣的是牠的觸手，用來抓東西吃。離開水的時候，牠會把觸手縮起來，整隻變小。在海邊看到，看看就好，不要用手去戳。', source: 'https://www.montereybayaquarium.org/animals/animals-a-to-z/aggregating-anemone' },
  { id: 'roadside-62', region: 'three-lamps', url: pic62, at: [428.787, 1219.36], reach: 1.5, art: [428.187,1218.279], tall: 1.73,
    action: '問巡蚵棚的人', look: '「這些串蚵殼的繩子都是我綁的。我在這一條上面多綁了紅布，船轉彎的時候先找它，就不會撞上去。」',
    topic: '臺灣怎麼養蚵', note: '臺灣的養蚵人會看水有多深，來決定怎麼養。水淺的地方，把蚵串橫著掛在架子上。水深的地方，就讓蚵串直直地垂進海裡。', source: 'https://www.moa.gov.tw/ws.php?id=2512025' },
  { id: 'roadside-63', region: 'three-lamps', url: pic63, at: [388.977, 1239.579], reach: 1.5, art: [388.377,1238.534], tall: 0.85,
    action: '看漂來的浮球', look: '海浪沖來一顆浮球，上面烙著一個彎彎的月亮。撿到的人沒有拿走，把它放在路邊。船頭畫著同樣月亮的那一家，看到就會來拿。' },
  { id: 'roadside-64', region: 'three-lamps', url: pic64, at: [321.885, 1244.439], reach: 1.5, art: [322.285,1243.258], tall: 1.73,
    action: '問牽船的漁人', look: '「你有沒有看到我的狗？我下海拉船的時候會把鞋子脫掉，牠每次都幫我收到船底下去。今天還好，我先拿起來了。」' },
  { id: 'roadside-65', region: 'three-lamps', url: pic65, at: [299.908, 1227.901], reach: 1.5, art: [301.108,1227.197], tall: 1.32,
    action: '看遮住的燈籠', look: '這盞燈朝海的那一面，多蓋了一層厚厚的布，只照得到路，照不到沙灘。點燈的人說：「晚上有客人要從海裡上來，牠們怕亮。」' },
  { id: 'roadside-66', region: 'three-lamps', url: pic66, at: [260.345, 1136.012], reach: 1.5, art: [259.045,1136.281], tall: 1.23,
    action: '問看鳥的孩子', look: '「我以為牠們的湯匙掉到水裡，低著頭一直找。等牠抬起頭，我才看清楚，湯匙就長在牠的臉上！」',
    topic: '嘴巴像湯匙的鳥', note: '這種鳥真的有，叫做黑面琵鷺。牠把扁扁的嘴放進淺淺的水裡，左右掃來掃去，碰到魚就夾住。牠們秋天飛到南方，春天再回北方，有一大半都在臺灣過冬，臺南最多。', source: 'https://www.bird.org.tw/basicpage/5684' },
  { id: 'roadside-67', region: 'three-lamps', url: pic67, at: [287.999, 1096.408], reach: 1.5, art: [287.299,1095.433], tall: 0.75,
    action: '看蘆葦編的籃子', look: '籃子裡墊著厚厚的蘆葦葉，隔成六格，一格放一個玻璃杯。編籃子的人搖一搖給你聽，一點聲音都沒有，他才肯讓人帶走。' },
  // 梨坡關至灰渡
  { id: 'roadside-68', region: 'old-riverbed', url: pic68, at: [956.173, 1004.098], reach: 1.5, art: [956.273,1002.884], tall: 1.62,
    action: '看缺了一行字的里程碑', look: '這塊石頭本來釘著一塊木牌，現在只剩下兩個釘孔。木牌遮住的地方，顏色比旁邊淺。牌子不見了，可是看得出來它有多大。' },
];
