/** page 對應王國的見聞線索，棲地、分類與自然觀察則描述真實臺灣。 */
export interface Entry {
  id: string;
  name: string;
  page: string;
  kind: '動物' | '植物';
  habitat: string;
  fact: string;
  observe: string;
  publisher: string;
  source: string;
  taxon?: string;
  endemic?: '特有種' | '特有亞種' | '特有變種';
}

export const entries: readonly Entry[] = [
  // 銀脊山脈
  {
    id: 'aiyu', name: '愛玉子', page: 'amber-spring', kind: '植物', habitat: '山地林間', endemic: '特有變種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0046312',
    fact: '愛玉的花開在圓鼓鼓的花序裡。愛玉小蜂在裡頭長大，飛到別的花序時，也替愛玉傳了花粉。',
    observe: '如果小蜂只能在花序外頭打轉，花粉進得去嗎？',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=24502',
  },
  {
    id: 'aquatic-firefly', name: '黃緣螢', page: 'roadside-01', kind: '動物', habitat: '水田與緩流的水圳',
    fact: '夜裡飛起來發黃光的黃緣螢，小時候住在水裡。幼蟲身上有能在水中呼吸的鰓。',
    observe: '想知道哪條水圳流得慢，你會怎麼比？可以留意兩片落葉漂過同樣一段路各花了多久。',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=29151',
  },
  {
    id: 'muntjac', name: '山羌', page: 'roadside-09', kind: '動物', habitat: '山林',
    fact: '山羌有個外號叫「吠鹿」。牠的叫聲很像狗吠，遇到危險時，有時會先站著不動，再找機會跑開。',
    observe: '守山人只聽到叫聲，怎麼會以為是自家的狗？留在原地聽，別追進草叢。',
    publisher: '高雄市壽山動物園', source: 'https://zoo.kcg.gov.tw/zh-tw/animal/37/',
  },
  {
    id: 'salamander', name: '臺灣山椒魚', page: 'roadside-05', kind: '動物', habitat: '高山溪流源頭', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0066036',
    fact: '臺灣山椒魚跟青蛙一樣，都是兩生類。臺灣山區有好幾種山椒魚，分住在不同河流的源頭。',
    observe: '沿著圖上的溪流往山裡找。兩條溪的源頭之間隔了幾道山稜？到了溪邊，讓石頭留在原位。',
    publisher: '國科會科技大觀園', source: 'https://scitechvista.nat.gov.tw/Article/c000003/detail?ID=86bd9b13-f044-4a3e-ad5f-140e0f278591',
  },
  {
    id: 'mikado', name: '帝雉', page: 'roadside-07', kind: '動物', habitat: '高山森林邊緣', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0046527',
    fact: '山路起霧，或是剛下過一陣小雨，有時能在森林邊緣看見帝雉。翻到新臺幣千元鈔票的背面，也能看到一對。',
    observe: '試著比比鈔票上兩隻鳥的尾羽，哪一隻拖著長尾巴？',
    publisher: '農業部', source: 'https://www.moa.gov.tw/ws.php?id=2501252',
  },
  {
    id: 'fir', name: '臺灣冷杉', page: 'snow-marker', kind: '植物', habitat: '高山針葉林',
    fact: '在玉山一帶，海拔約三千一百到三千六百公尺的山坡，有一大片冷杉林。再往高處走，林子裡會漸漸混入玉山圓柏。',
    observe: '石柱上量到的是雪有多深。想知道山有多高，還得查地圖上的哪個數字？',
    publisher: '玉山國家公園管理處', source: 'https://www.ysnp.gov.tw/StaticPage/Plant',
  },
  // 低語林
  {
    id: 'crow-butterflies', name: '紫斑蝶', page: 'winter-wings', kind: '動物', habitat: '越冬山谷與遷移路線',
    fact: '紫斑蝶離開過冬的山谷往北飛，有的沿著臺灣東岸走，有的從西部的山區往北飛。這些年年有蝴蝶經過的路，叫做「蝶道」。',
    observe: '看看臺灣地圖。從臺東沿海往北飛的蝶群，會先經過花蓮，還是宜蘭？',
    publisher: '茂林國家風景區管理處', source: 'https://theme.maolin-nsa.gov.tw/butterfly/page_3-1.html',
  },
  {
    id: 'paper-mulberry', name: '構樹', page: 'roadside-12', kind: '植物', habitat: '村落周邊',
    fact: '把構樹的樹皮反覆敲打，能做成樹皮布。研究人員比對構樹的遺傳資料，發現太平洋許多島上的構樹和臺灣南部的構樹有親緣關係。',
    observe: '一棵樹要怎麼過海？想想看，遠行的人會想把哪種有用的植物帶上船？',
    publisher: '中央研究院研之有物', source: 'https://research.sinica.edu.tw/paper-mulberry-dna-austronesian-history-chung-kuo-fang/',
  },
  {
    id: 'banyan', name: '榕樹', page: 'roadside-14', kind: '植物', habitat: '村落老樹',
    fact: '榕樹枝條垂下來的鬚鬚叫「氣生根」。有些根長到地面，會慢慢變粗變硬，像柱子一樣撐住伸出去的枝條。',
    observe: '沿著枝條用眼睛往下找。哪些根還懸著，哪些已經撐到地面？',
    publisher: '林業及自然保育署', source: 'https://nativetree.forest.gov.tw/Story/Info?sid=2dd7fe03b00b4e6caa4f73f76ad1b538',
  },
  {
    id: 'tree-fern', name: '筆筒樹', page: 'roadside-15', kind: '植物', habitat: '中低海拔森林',
    fact: '筆筒樹是長得像大樹的蕨類。老葉掉下來，莖上留下一個個三角形或橢圓形的痕跡，遠看很像蛇皮。',
    observe: '如果刻偶師傅想刻出這種花紋，你會請他刻葉子，還是刻葉子掉下來的地方？',
    publisher: '林業及自然保育署', source: 'https://nativetree.forest.gov.tw/Story/Info?sid=dbf4d0a0700244d69cbbe846600a5bd7',
  },
  {
    id: 'swallow', name: '家燕', page: 'roadside-17', kind: '動物', habitat: '屋簷與騎樓',
    fact: '到了育雛的時節，家燕會在騎樓下找地方築巢。遇上合適的舊巢，牠們也會把破掉的地方補起來再用。',
    observe: '今年舊巢又住了燕子。光看巢的位置，能認出牠們是不是去年的那一對嗎？',
    publisher: '中央研究院', source: 'https://newsletter.sinica.edu.tw/26361/',
  },
  {
    id: 'civet', name: '白鼻心', page: 'roadside-13', kind: '動物', habitat: '樹林與果園',
    fact: '白鼻心爬樹、爬藤都很拿手。牠多半趁夜裡獨自活動，愛吃多汁的果實，也吃昆蟲和蝸牛。',
    observe: '果園裡的果子少了一口。除了白鼻心，你還想得到哪些可能的訪客？',
    publisher: '臺北市立動物園', source: 'https://www.zoo.gov.taipei/News_Content.aspx?n=CC7DF0D6519201FD&sms=D5A439C2736D52BF&s=EBE8B214FF7BBFEE',
  },
  // 風切高原
  {
    id: 'grey-faced-buzzard', name: '灰面鵟鷹', page: 'roadside-18', kind: '動物', habitat: '遷徙途中的山稜',
    fact: '每年三、四月，灰面鵟鷹從過冬的地方往北飛。這時候到彰化八卦山一帶，常能望見成群的鷹經過。',
    observe: '兩面小旗往不同方向飄。如果要替過境的鷹記下風向，你會挑牆角還是空曠的地方？',
    publisher: '參山國家風景區管理處', source: 'https://www.trimt-nsa.gov.tw/bagua-bird-watching/zh-tw/about/',
  },
  {
    id: 'black-bear', name: '臺灣黑熊', page: 'roadside-20', kind: '動物', habitat: '山區森林', endemic: '特有亞種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0086413',
    fact: '玉山的研究人員用無線電追蹤黑熊，發現牠們冬天也在活動。秋冬林子裡的堅果多，黑熊夜裡也常出來。',
    observe: '白天沒見到熊，能在紀錄上寫「這片林子沒有熊」嗎？',
    publisher: '玉山國家公園管理處', source: 'https://www.ysnp.gov.tw/StaticPage/Science',
  },
  {
    id: 'prickly-ash', name: '刺蔥', page: 'honey-wagon', kind: '植物', habitat: '山野與農家園圃',
    fact: '刺蔥也叫食茱萸，嫩枝有尖刺，嫩葉卻很香，可以拿來炒蛋。它有雌樹和雄樹，只有雌樹會結果。',
    observe: '養蜂人跟著花期搬家。到了果子成熟的時節，每一棵開過花的刺蔥都會結出果實嗎？',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=39506',
  },
  {
    id: 'sorrel', name: '酢漿草', page: 'roadside-25', kind: '植物', habitat: '路旁草地',
    fact: '白天張開的小葉片，到了夜晚會垂下來。植物學家把這種跟著日夜變化的動作叫做「睡眠運動」。',
    observe: '選一盆酢漿草，在白天和傍晚各畫一次。葉片和葉柄夾的角度有變嗎？',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/redirect_files.php?id=155663',
  },
  {
    id: 'black-winged-firefly', name: '黑翅螢', page: 'roadside-24', kind: '動物', habitat: '低海拔林地', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0069919',
    fact: '黑翅螢的幼蟲在森林底層生活。長大後，成蟲會在夜裡發出黃綠色的光，有時還會一大群一起閃。',
    observe: '翻到黃緣螢那一頁。兩種螢火蟲長大都會發光，小時候住的地方卻差在哪裡？',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=29148',
  },
  {
    id: 'quillwort', name: '臺灣水韭', page: 'rain-gauge', kind: '植物', habitat: '山區湖泊', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0074390',
    fact: '陽明山夢幻湖的水位有高有低。研究人員發現，湖水漲起來時，臺灣水韭能往湖邊長。乾季水位下降，有些地方又換成針藺長了出來。',
    observe: '如果只看一天的雨量，能猜出一整季的湖水有多深嗎？還得記下什麼？',
    publisher: '內政部國家公園署', source: 'https://www.nps.gov.tw/uploads/files/31ff95cbb92d8abece1f115f237136be.pdf',
  },
  // 舊河原
  {
    id: 'nightjar', name: '南亞夜鷹', page: 'gravel-refuge', kind: '動物', habitat: '礫石河床與平屋頂',
    fact: '夜鷹會在滿是小石頭的溪床或沙地上下蛋。到了城市裡，有些夜鷹選中了顏色跟羽毛相近、又少有人走動的屋頂。',
    observe: '試著把屋頂和河床畫在一起。哪裡的顏色跟夜鷹的羽毛最像？',
    publisher: '國科會科技大觀園', source: 'https://scitechvista.nat.gov.tw/Article/c000003/detail?ID=49b77ccf-898d-4c9b-a22d-c46ec5d03bdc',
  },
  {
    id: 'fish-owl', name: '黃魚鴞', page: 'roadside-27', kind: '動物', habitat: '山區溪流',
    fact: '溪邊有一種會抓魚的貓頭鷹。黃魚鴞的腳底有許多小刺，踩在溪石上比較不會滑，也能扣住滑溜溜的獵物。',
    observe: '看看鞋底的花紋。把它磨平以後，在溼地磚上走會怎樣？',
    publisher: '國科會科技大觀園', source: 'https://scitechvista.nat.gov.tw/Article/c000003/detail?ID=190a185e-681b-4a7e-bf7e-7a4b786c70f2',
  },
  {
    id: 'leopard-cat', name: '石虎', page: 'roadside-29', kind: '動物', habitat: '淺山與農田交界',
    fact: '石虎又叫山貓，身上有深色斑點。想在照片裡認出牠，可以再找找耳朵背後的白斑，還有額頭上的兩條白線。',
    observe: '有張照片只拍到一截有斑點的尾巴。還想看到哪個角度，才有把握認出牠？',
    publisher: '國立自然科學博物館', source: 'https://web3.nmns.edu.tw/exhibits/107/leopardcat/cont1.html',
  },
  {
    id: 'rain-tree', name: '臺灣欒樹', page: 'roadside-32', kind: '植物', habitat: '低海拔向陽林地', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0054151',
    fact: '秋天的臺灣欒樹，樹梢上有黃的，也有紅的。黃色的是花，淡紅色那一串串鼓起來的小燈籠，其實是果實。',
    observe: '門牌背面刻著一棵樹。要是只記住樹的顏色，換個季節還找得到家嗎？',
    publisher: '國立自然科學博物館', source: 'https://www.nmns.edu.tw/ch/exhibitions/galleries/botanical-garden/flowers/Theme-F00412/',
  },
  {
    id: 'mangrove', name: '水筆仔', page: 'estuary-sketch', kind: '植物', habitat: '河口紅樹林',
    fact: '水筆仔的種子還掛在母樹上就發芽了。幼苗長得像一枝細長的筆，落下來時，有的插進泥裡，有的掉進水裡。',
    observe: '一枝小苗落進水裡，正巧碰上退潮。你猜它可能漂到哪裡？',
    publisher: '國立自然科學博物館', source: 'https://www.nmns.edu.tw/ch/learn/museum-education/naturalist/science/SciencePainting-113018/',
  },
  {
    id: 'spike-rush', name: '針藺', page: 'roadside-26', kind: '植物', habitat: '湖邊溼地',
    fact: '研究人員在陽明山夢幻湖拉了一條線，沿線記下每種植物長在哪裡。從湖心往外走，先是低窪處的臺灣水韭，再往岸邊才常見到針藺。',
    observe: '湖水漲高了。想知道針藺生長的範圍變了多少，下回調查要不要沿著同一條線記錄？',
    publisher: '內政部國家公園署', source: 'https://www.nps.gov.tw/uploads/files/31ff95cbb92d8abece1f115f237136be.pdf',
  },
  // 三燈灣
  {
    id: 'screw-pine', name: '林投', page: 'roadside-67', kind: '植物', habitat: '濱海防風林',
    fact: '金門海邊的防風林裡有林投。它的葉子邊緣長著尖刺，葉片裡的纖維很韌。工匠把刺剪掉，就能拿來編草帽。',
    observe: '編一頂有弧度的帽子，葉片得能彎，還得耐拉。哪一步最容易讓手被刺傷？',
    publisher: '金門縣農業試驗所', source: 'https://ari.kinmen.gov.tw/cp.aspx?n=5488BA67CC2426F1',
  },
  {
    id: 'fiddler', name: '臺灣旱招潮', page: 'white-claw', kind: '動物', habitat: '海岸泥灘', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0028551',
    fact: '泥灘上的臺灣旱招潮會揮動大螯。研究人員把牠們的動作分開記下來，發現有些是在向同伴求偶，有些是在宣告地盤。',
    observe: '只看一張舉著大螯的照片，猜得出牠想做什麼嗎？再看看旁邊還有哪些螃蟹。',
    publisher: '國立中興大學', source: 'https://www2.nchu.edu.tw/news-detail/id/61728',
  },
  {
    id: 'oyster', name: '牡蠣', page: 'roadside-62', kind: '動物', habitat: '潮間帶與近海蚵棚',
    fact: '臺灣人常把牡蠣叫作「蚵」。蚵農看水深來決定怎麼掛蚵串。淺灘上可以橫著掛，到了深一點的海域，就能一串串垂下來。',
    observe: '拿一條繩子當蚵串。水淺的時候，直直掛下去，繩尾會碰到什麼？',
    publisher: '農業部水產試驗所', source: 'https://www.moa.gov.tw/ws.php?id=2512025',
  },
  {
    id: 'spoonbill', name: '黑面琵鷺', page: 'roadside-66', kind: '動物', habitat: '河口與沿海溼地',
    fact: '臺灣是黑面琵鷺過冬的重要地方。每年冬天，許多地方會約好一起數鳥，從臺南、嘉義到濁水溪口都有人做紀錄。',
    observe: '同一群鳥早上在河口，下午飛到魚塭。兩邊的人怎麼約，才不容易把這群鳥算兩次？',
    publisher: '中華民國野鳥學會', source: 'https://www.bird.org.tw/basicpage/5684',
  },
  {
    id: 'anemones', name: '海葵', page: 'roadside-61', kind: '動物', habitat: '岩岸潮池',
    fact: '海葵看起來像一朵花，卻是動物。那一圈像花瓣的觸手能幫牠抓住小動物。',
    observe: '用眼睛看就好，別用手碰。想想看，長在同一處的動物，要怎麼等到食物送上門？',
    publisher: '蒙特雷灣水族館', source: 'https://www.montereybayaquarium.org/animals/animals-a-to-z/aggregating-anemone',
  },
  {
    id: 'green-turtle', name: '綠蠵龜', page: 'roadside-65', kind: '動物', habitat: '海洋與產卵沙灘',
    fact: '母龜喜歡在暗一點的沙灘上產卵。剛孵出來的小海龜會往亮處爬，岸上的燈太亮，牠們就可能爬錯方向。',
    observe: '想想那盞蓋著布的燈。怎麼讓人看得清楚腳下的路，又不把沙灘照亮？',
    publisher: '海洋委員會海洋保育署', source: 'https://www.oca.gov.tw/userfiles/A47020000A/files/1130524%E6%B5%B7%E9%BE%9C%E4%BF%9D%E8%82%B2%E8%A8%88%E7%95%AB%28%E6%A0%B8%E5%AE%9A%E7%89%88%29.pdf',
  },
];
