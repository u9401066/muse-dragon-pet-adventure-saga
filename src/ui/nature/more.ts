import type { Entry } from './entries.ts';

/** 延伸觀察，含農業栽培品種及物種間的關係。 */
export const more: readonly Entry[] = [
  // 銀脊山脈
  {
    id: 'millet', name: '小米', page: 'roadside-02', kind: '植物', habitat: '旱田',
    fact: '臺灣新石器時代的遺址裡，考古人員找到過燒成炭的小米。今天各地種的小米，品種、顏色和用途也有差別。',
    observe: '兩袋穀子長得很像。除了袋子上的記號，還能怎麼比一比裡頭的穀粒？',
    publisher: '教育部《安妮新聞》', source: 'https://aade.project.edu.tw/annetimes/journal/27/%E5%89%8D%E4%B8%96%E4%BB%8A%E7%94%9F%E5%A4%A7%E6%8F%AD%E5%AF%86%EF%BC%81%E8%8A%8B%E9%A0%AD%E3%80%81%E7%95%AA%E8%96%AF%E3%80%81%E5%B0%8F%E7%B1%B3%E5%9C%A8%E8%87%BA%E7%81%A3',
  },
  {
    id: 'sika', name: '臺灣梅花鹿', page: 'roadside-08', kind: '動物', habitat: '草原與森林交界', endemic: '特有亞種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0085426',
    fact: '墾丁的梅花鹿經過復育和野放，慢慢多了起來。牠們也走進農田吃作物，讓附近的農民傷透腦筋。',
    observe: '如果田邊要圍籬笆，怎麼圍才能保住作物，又讓鹿走得到水邊？',
    publisher: '國科會科技大觀園', source: 'https://scitechvista.nat.gov.tw/Article/C000003/detail?ID=6431a05f-16e9-4a30-afea-cf8679b50c55',
  },
  {
    id: 'taiwania', name: '臺灣杉', page: 'roadside-10', kind: '植物', habitat: '山區森林',
    fact: '小棵臺灣杉的葉子又細又長，有些彎得像鐮刀。樹長大以後，葉子變得像一片片鱗片，緊貼在小枝條上。',
    observe: '只看一片葉子，會不會把同一種樹認成兩種？試著把兩種樣子都畫下來。',
    publisher: '美國奧勒岡州立大學', source: 'https://landscapeplants.oregonstate.edu/plants/taiwania-cryptomerioides',
  },
  // 低語林
  {
    id: 'farmland-frog', name: '諸羅樹蛙', page: 'bamboo-frog', kind: '動物', habitat: '低地竹林與果園', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0028607',
    fact: '翻開臺灣物種名錄，諸羅樹蛙的名字旁有兩個記號，「陸生」和「淡水」。替牠畫棲地圖時，陸地和水邊都要留位置。',
    observe: '竹林旁有一口小池塘。如果要在兩者之間闢一條路，你想先知道青蛙什麼時候會經過？',
    publisher: '臺灣物種名錄', source: 'https://taicol.tw/zh-hant/taxon/t0028607',
  },
  {
    id: 'dwarf-crow', name: '小紫斑蝶', page: 'roadside-11', kind: '動物', habitat: '低海拔山區',
    fact: '臺灣的紫斑蝶有好幾種，小紫斑蝶的個頭最小。看前翅的背面，紫色會隨光線角度改變。再看前翅的腹面，中央有個白點。',
    observe: '如果只拍到一張翅膀張開的照片，想找那個白點，還缺哪一面？',
    publisher: '茂林國家風景區管理處', source: 'https://theme.maolin-nsa.gov.tw/butterfly/page_1-1.html',
  },
  {
    id: 'indigo', name: '大菁', page: 'roadside-16', kind: '植物', habitat: '丘陵農地',
    fact: '以前三峽山坡上有人種大菁，提煉出來的藍色染料能染布。染坊洗布要用很多水，三峽溪旁就開了好些染坊。',
    observe: '你要替染坊挑地方。從山上運葉子下來容易，還是挑水上山容易？',
    publisher: '國立臺北大學海山學文物展覽館', source: 'https://museum.haishan.ntpu.edu.tw/%E5%82%B3%E7%B5%B1%E7%94%A2%E6%A5%AD/%E4%B8%89%E5%B3%BD/',
  },
  // 風切高原
  {
    id: 'tea-leafhopper', name: '小綠葉蟬', page: 'roadside-19', kind: '動物', habitat: '茶園',
    fact: '有些茶聞起來像蜂蜜，祕密藏在茶芽上。小綠葉蟬吸過茶芽的汁液，採下來的茶芽經過製茶師傅加工，才有機會做出這股蜜香。',
    observe: '兩塊茶園，一塊有小綠葉蟬，一塊沒有。想公平比較兩邊的茶香，還得讓哪些條件一樣？',
    publisher: '農業部', source: 'https://www.moa.gov.tw/ws.php?id=2504568',
  },
  {
    id: 'arrow-bamboo', name: '玉山箭竹', page: 'roadside-21', kind: '植物', habitat: '高山林下',
    fact: '走進玉山的冷杉林，抬頭看，樹幹又高又直。低頭再看，腳邊還有一層密密的玉山箭竹。兩種植物共用同一片山坡。',
    observe: '從上往下看一張森林照片，哪些植物可能被擋住？換成從側面畫，能多看見哪一層？',
    publisher: '玉山國家公園管理處', source: 'https://www.ysnp.gov.tw/StaticPage/Plant',
  },
  {
    id: 'daylily', name: '萱草', page: 'roadside-22', kind: '植物', habitat: '花田與庭園',
    fact: '萱草有個栽培品種叫「花蓮1號」粉佳人。第一枝花莖上的花開完了，同一株還能再抽出第二枝，花期能長達五個月。',
    observe: '日曆上畫了五個月的花。想知道其中一朵開了幾天，得怎麼做記號？',
    publisher: '農業部', source: 'https://www.moa.gov.tw/ws.php?id=22090',
  },
  // 舊河原
  {
    id: 'watermelon', name: '西瓜', page: 'roadside-28', kind: '植物', habitat: '河川地的瓜田',
    fact: '濁水溪的河川地有人種西瓜。大水沖過後，看不出瓜田原來有多大，農業人員就找出水災前的衛星影像，跟災後的照片比對。',
    observe: '在兩張圖裡各找一座橋。把橋對齊了再比，哪些田地看不見了？',
    publisher: '農業部', source: 'https://www.moa.gov.tw/ws.php?id=2448195',
  },
  {
    id: 'blue-magpie', name: '臺灣藍鵲', page: 'roadside-30', kind: '動物', habitat: '淺山樹林', endemic: '特有種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0048427',
    fact: '臺灣藍鵲和烏鴉同屬鴉科。鳥類名錄裡還有一個小記號「留」，表示牠在臺灣是留鳥，一年四季都能見到。',
    observe: '如果換成黑面琵鷺，四季都有一樣多的機會看見牠嗎？',
    publisher: '臺灣物種名錄', source: 'https://taicol.tw/zh-hant/taxon/t0048427',
  },
  {
    id: 'honeybees', name: '蜜蜂', page: 'roadside-31', kind: '動物', habitat: '蜂巢與開花的田野',
    fact: '偵察蜂發現花蜜，回巢後會在蜂巢上跳舞。舞裡藏著花蜜的方向和距離，讓其他蜜蜂也有機會找到那叢花。',
    observe: '如果同伴只知道「往東」，一路上卻有三片花田，還要問什麼才找得到？',
    publisher: '國立臺灣大學《科學Online》', source: 'https://case.ntu.edu.tw/highscope/%E8%9C%9C%E8%9C%82%E7%9A%84%E8%A8%8A%E6%81%AF%E6%BA%9D%E9%80%9A-the-communication-of-honeybees/index.html',
  },
  // 三燈灣
  {
    id: 'humpback-dolphin', name: '臺灣白海豚', page: 'roadside-40', kind: '動物', habitat: '西部近岸淺海', endemic: '特有亞種',
    taxon: 'https://taicol.tw/zh-hant/taxon/t0100982',
    fact: '臺灣白海豚的小寶寶是深灰色的。長大一些，身體顏色慢慢變淡，冒出灰藍色的斑點。成年的白海豚有時還透著粉紅色。',
    observe: '拿到三張不同年紀的白海豚照片。要排出長大的順序，你會找哪些線索？',
    publisher: '海洋委員會', source: 'https://www.oca.gov.tw/userfiles/A47020000A/files/%E6%B5%B7%E6%B4%8B%E5%A7%94%E5%93%A1%E6%9C%83%E8%87%BA%E7%81%A3%E7%99%BD%E6%B5%B7%E8%B1%9A%E4%BF%9D%E8%82%B2%E8%A8%88%E7%95%AB.pdf',
  },
  {
    id: 'hermit-crabs', name: '寄居蟹', page: 'roadside-63', kind: '動物', habitat: '岩岸潮間帶',
    fact: '寄居蟹把柔軟的腹部藏進空螺殼裡。螃蟹會長大，撿來的螺殼卻不會跟著變大。殼穿不下了，牠就得另找一個。',
    observe: '海邊有一個漂亮的空螺殼。如果讓它留在原地，下一個住客可能是誰？',
    publisher: '蒙特雷灣水族館', source: 'https://www.montereybayaquarium.org/animals/animals-a-to-z/hermit-crab',
  },
  {
    id: 'milkfish', name: '虱目魚', page: 'roadside-64', kind: '動物', habitat: '近海與沿海魚塭',
    fact: '養在魚塭裡的虱目魚，半年到一年就能長到市場上常見的大小。要長到能繁殖下一代，通常還得再等好幾年。',
    observe: '兩尾魚量起來一樣長，年紀一定一樣嗎？',
    publisher: '農業部農業知識入口網', source: 'https://kmweb.moa.gov.tw/subject/subject.php?id=1777',
  },
];
