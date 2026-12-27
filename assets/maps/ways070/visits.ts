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
  art: [number, number]; tall: number; action: string; look: string; note?: string; source?: string;
}

export const visits: readonly Visit[] = [
  // 銀脊山脈
  { id: 'roadside-01', region: 'silver-ridge', url: pic01, at: [596.311, 776.164], reach: 1.5, art: [597.411,775.194], tall: 1.1,
    action: '看分水木', look: '木頭上鋸了三道溝。左邊兩道流進秧田，最窄的那一道，一路流向磨坊。', note: '彰化的八堡圳從濁水溪引水，供平原上的農田灌溉。木頭上三道溝的分法是磨坊的故事。沿著水看，哪一道通往田裡？', source: 'https://www.ia.gov.tw/zh-TW/media/StoryContent?a=109&id=449&p=1&listid=109' },
  { id: 'roadside-02', region: 'silver-ridge', url: pic02, at: [589.147, 726.796], reach: 1.5, art: [590.547,726.915], tall: 1.73,
    action: '問背穀袋的腳夫', look: '「我家那袋米，閉著眼睛我都摸得出來。袋角那朵花，是我女兒拿麻線縫的。」' },
  { id: 'roadside-03', region: 'silver-ridge', url: pic03, at: [581.289, 678.581], reach: 1.5, art: [582.689,678.785], tall: 0.68,
    action: '看換下來的木齒', look: '三根木齒排在石頭上。兩根磨得發亮，第三根斷了一半，裂縫裡還夾著稻殼。' },
  { id: 'roadside-04', region: 'silver-ridge', url: pic04, at: [558.056, 607.289], reach: 3.6, art: [559.456,606.768], tall: 0.93,
    action: '看圳邊的竹筒', look: '竹筒裡裝著半筒水。你蹲下來，讓眼睛跟水面一樣高。咦，遠處的田埂怎麼歪了？', note: '臺東都蘭附近有一條灌溉溝，周圍景物讓人誤以為水正往高處流。竹筒是故事裡的小工具。把遠處的田遮起來看，還會有同樣的感覺嗎？', source: 'https://www.eastcoast-nsa.gov.tw/zh-tw/attractions/detail/33/' },
  { id: 'roadside-05', region: 'silver-ridge', url: pic05, at: [521.656, 569.924], reach: 1.5, art: [522.656,569.043], tall: 1.73,
    action: '問橋頭的木匠', look: '「量橋要帶繩子，數魚要帶豆子。看見一條過去，就把一顆豆子丟進碗裡。你聽，叮！」' },
  { id: 'roadside-06', region: 'silver-ridge', url: pic06, at: [470.016, 537.488], reach: 1.5, art: [470.516,536.413], tall: 0.75,
    action: '看石板上的車轍', look: '兩道凹槽繞著彎上山。轉彎的地方，外側那道磨得比你的鞋底還寬。' },
  { id: 'roadside-07', region: 'silver-ridge', url: pic07, at: [519.478, 495.343], reach: 1.5, art: [518.678,494.362], tall: 1.73,
    action: '問繫繩的嚮導', look: '「霧大的時候，我跟妹妹隔著一棵樹都認不出來。她說我的鼻子看起來像顆梨子。」' },
  { id: 'roadside-08', region: 'silver-ridge', url: pic08, at: [589.091, 473.308], reach: 1.5, art: [588.391,472.174], tall: 1.22,
    action: '看羊圈的門閂', look: '門閂上掛著一小撮褐毛。柵欄裡的草長到了膝蓋，外頭卻只剩一截一截的草根。' },
  { id: 'roadside-09', region: 'silver-ridge', url: pic09, at: [642.836, 409.648], reach: 1.5, art: [644.136,409.167], tall: 1.73,
    action: '問守山人', look: '「山羌叫起來像狗。我頭一次聽到，還揹著半袋米滿山找我家的狗。」' },
  { id: 'roadside-10', region: 'silver-ridge', url: pic10, at: [607.368, 365.899], reach: 1.5, art: [608.668,364.985], tall: 1.62,
    action: '看屋簷下的冰柱', look: '朝南的屋簷正滴著水。屋子轉個角，冰柱還有一根手指那麼長。' },
  // 低語林
  { id: 'roadside-11', region: 'whisperwood', url: pic11, at: [555.234, 786.52], reach: 1.5, art: [556.034,785.418], tall: 1.66,
    action: '看露出來的竹編牆', look: '一塊泥皮剝落了，底下的竹片一橫一直，編法跟你家的菜籃一樣。', note: '臺江一帶曾有「扛厝走溪流」的生活記憶。水患來時，人們會合力搬移竹籠厝。路旁露出來的牆是洛恩的房子。若要搬一間屋，你會先找哪幾個人來幫忙？', source: 'https://the.nmth.gov.tw/nmth/zh-tw/Special/SpecialDetail/1f317b78-c5dd-4ae3-bf83-65bfd7c585a7' },
  { id: 'roadside-12', region: 'whisperwood', url: pic12, at: [506.146, 777.600], reach: 1.5, art: [505.396,776.301], tall: 1.58,
    action: '問揹紙的學徒', look: '「下雨我先把斗篷給紙穿。我淋溼了能烤火，這一疊淋溼了，回去得一張張揭開。」', note: '埔里手工造紙業的發展，跟當地取得原料和水源的條件有關。學徒拿斗篷護紙是虛構的。造紙時要用水，送紙時卻怕水，想想看為什麼。', source: 'https://ws.th.gov.tw/002/TH/tjpdf20241015/var/www/html/new_site/05publish/03publishquery/02journal/tj/401061215.pdf' },
  { id: 'roadside-13', region: 'whisperwood', url: pic13, at: [478.502, 776.791], reach: 1.5, art: [478.602,775.621], tall: 1.1,
    action: '看樹蔭下的蜂箱', look: '一隻蜜蜂擠進小洞，兩條後腿上各掛著一團黃粉。下一隻帶回來的卻是橘紅色的。' },
  { id: 'roadside-14', region: 'whisperwood', url: pic14, at: [415.264, 768.537], reach: 1.5, art: [416.364,767.575], tall: 1.46,
    action: '看屋角的老樹根', look: '樹根從兩塊磚頭中間鑽出來。後來補上的磚，特地替它留了個半圓的缺口。' },
  { id: 'roadside-15', region: 'whisperwood', url: pic15, at: [352.45, 709.216], reach: 1.5, art: [353.75,708.835], tall: 1.73,
    action: '問刻偶師傅', look: '「這塊木頭上有個節疤。你說，把它刻成鼻子好，還是留給他當一顆大鈕扣？」' },
  { id: 'roadside-16', region: 'whisperwood', url: pic16, at: [286.001, 729.265], reach: 1.5, art: [285.001,728.381], tall: 0.72,
    action: '看修橋的竹片', look: '剖開的竹片攤在路邊，長短分成兩堆。短的那堆旁邊，擺了一張編到一半的小凳子。' },
  { id: 'roadside-17', region: 'whisperwood', url: pic17, at: [173.087, 868.11], reach: 1.5, art: [171.887,867.429], tall: 1.73,
    action: '問裝訂書本的師傅', look: '「屋簷下這串線，是我拿來縫書的。昨天少了一截，今早才在燕子窩外頭看見線頭。」' },
  // 風切高原
  { id: 'roadside-18', region: 'windcut', url: pic18, at: [636.504, 781.028], reach: 1.5, art: [635.004,780.164], tall: 2.12,
    action: '看山口的風旗', look: '兩面小旗一面指東，一面指西。靠近石牆的那一面，還不時繞著旗杆打轉。', note: '金門氣象站把測風的儀器架得比附近樹木高，減少樹林對觀測的影響。路邊的兩面旗是想像的。你會把風旗掛在牆邊，還是空曠的山口？', source: 'https://etour.cwa.gov.tw/guide_inpage.php?stn_id=17&floor_id=21&spot_id=34' },
  { id: 'roadside-19', region: 'windcut', url: pic19, at: [659.127, 765.455], reach: 1.5, art: [658.127,764.574], tall: 1.73,
    action: '問趕羊人', look: '「一隻、兩隻……怪了，又少一隻。你幫我看看，我這件斗篷後頭是不是多了四條腿？」' },
  { id: 'roadside-20', region: 'windcut', url: pic20, at: [711.314, 732.623], reach: 1.5, art: [709.798,731.748], tall: 1.87,
    action: '看霧裡的集水網', look: '沒有下雨，細網上卻全是水珠。兩顆碰在一起，順著線滾進底下的竹槽。' },
  { id: 'roadside-21', region: 'windcut', url: pic21, at: [830.746, 652.182], reach: 1.5, art: [829.447,651.432], tall: 1.55,
    action: '聽竹管裡的風', look: '三根竹管排在樁上。風一吹，短的那根先尖尖地叫了一聲，長的那根才嗡嗡地響起來。' },
  { id: 'roadside-22', region: 'windcut', url: pic22, at: [855.59, 617.995], reach: 1.5, art: [854.19,617.614], tall: 1.73,
    action: '問修鈴師傅', look: '「這顆鈴裡塞了羊毛。那頭小羊一睡著，我就替牠娘塞上，省得一低頭吃草就把孩子吵醒。」' },
  { id: 'honey-wagon', region: 'windcut', url: pic23, at: [912.499, 598.473], reach: 1.5, art: [912.499,597.341], tall: 1.56,
    action: '看追花的蜂車', look: '小木車上放著三個蜂窩，蜜蜂進進出出。車上貼著一張字條：「山下的花謝了，山上的花才剛開。我去問路，馬上回來。請不要敲蜂窩，牠們已經搬了一整天的家，很累。」', note: '臺灣的龍眼和荔枝是重要蜜源。南北花期有先後，蜂農會跟著花期搬動蜂箱。想像自己要推著蜂車趕路。上一處剛開完花，下一站要找什麼？', source: 'https://www.moa.gov.tw/ws.php?id=2505439' },
  { id: 'roadside-24', region: 'windcut', url: pic24, at: [989.027, 601.784], reach: 1.5, art: [989.027,600.604], tall: 1.4,
    action: '看斷崖邊的箭頭', look: '箭頭是用小石頭排的。旁邊還有一支更小的箭頭，指著一個剛冒出土的菇傘。' },
  { id: 'roadside-25', region: 'windcut', url: pic25, at: [1016.508, 471.786], reach: 1.5, art: [1018.008,472.005], tall: 1.73,
    action: '問守夜的牧人', look: '「你找星塔？白天看山尖，晚上看那顆不動的星。底下那盞晃來晃去的，是我弟弟提的燈。」' },
  // 舊河原
  { id: 'roadside-26', region: 'old-riverbed', url: pic26, at: [637.082, 803.572], reach: 1.5, art: [637.082,802.388], tall: 1.72,
    action: '看石柱上的水痕', look: '最高的那條刻線比你還高。刻線旁邊畫了一艘小船，船就停在一扇窗戶前面。' },
  { id: 'roadside-27', region: 'old-riverbed', url: pic27, at: [686.526, 810.485], reach: 1.5, art: [686.626,809.304], tall: 1.73,
    action: '問補網人', look: '「你看這排藍線。那天我補網補到一半，線用光了，只好拆掉自己一隻袖口。」' },
  { id: 'roadside-28', region: 'old-riverbed', url: pic28, at: [716.11, 813.603], reach: 1.5, art: [716.11,812.435], tall: 1.44,
    action: '看舊渡船的木牌', look: '牌上刻著「一車兩枚，徒步一枚」。有人在底下添了一行小字，「抱在懷裡的雞呢？」', note: '大甲溪曾設義渡，讓搭船過溪的人免付渡資。木牌上的價錢是洛恩的。要是乘客不用付錢，誰來付船夫的工錢？', source: 'https://dcollection.lib.thu.edu.tw/wp-content/uploads/2024/12/第46期館刊54-63.pdf' },
  { id: 'roadside-29', region: 'old-riverbed', url: pic29, at: [760.498, 825.246], reach: 1.5, art: [761.298,824.265], tall: 1.73,
    action: '問巡堤人', look: '「從前這邊是河心。你看那戶人家門口，現在拿來拴牛的鐵環，以前是拴船的。」', note: '國立臺灣歷史博物館所在的地方，曾是臺江內海的一部分。河流改道，水域與陸地的分界也跟著改變。拴船的鐵環變成牛繩環，是巡堤人的回憶。這一帶還可能留下什麼舊物？', source: 'https://the.nmth.gov.tw/nmth/zh-tw/Special/SpecialDetail/1f317b78-c5dd-4ae3-bf83-65bfd7c585a7' },
  { id: 'roadside-30', region: 'old-riverbed', url: pic30, at: [873.98, 1028.299], reach: 3.6, art: [872.28,1028.854], tall: 1.85,
    action: '看鐘架上的繩結', look: '鐘繩被人挽起來，繫在木柱上。底下有一行小字寫著「今天請敲旁邊的木板」。' },
  { id: 'roadside-31', region: 'old-riverbed', url: pic31, at: [895.094, 1109.171], reach: 1.5, art: [896.594,1108.89], tall: 1.73,
    action: '問榨糖的師傅', look: '「孩子最愛守著這口鍋。等我把糖倒完，他們就拿竹片來刮鍋底。」' },
  { id: 'roadside-32', region: 'old-riverbed', url: pic32, at: [937.081, 1170.262], reach: 1.5, art: [937.956,1168.746], tall: 1.46,
    action: '看翻過來的門牌', look: '正面只有一個數字。背面倒擠得很，刻著一棵樹、兩間屋子，還有一條通往井邊的小路。' },
  { id: 'roadside-33', region: 'old-riverbed', url: pic33, at: [969.594, 1219.942], reach: 1.5, art: [970.994,1219.761], tall: 1.73,
    action: '問修路的石匠', look: '「這塊石頭得翻過來鋪。你看，底下還留著人家刻的姓。朝上擺，過幾年就給踩平了。」' },
  // 三燈灣
  { id: 'roadside-34', region: 'three-lamps', url: pic34, at: [594.924, 847.184], reach: 1.5, art: [593.324,847.658], tall: 1.58,
    action: '看成捆的燈架', look: '每捆竹架都綁著一小截不同顏色的布。紅布那捆還掛著一把畫了魚的紙扇。' },
  { id: 'roadside-35', region: 'three-lamps', url: pic35, at: [593.431, 894.889], reach: 1.5, art: [595.181,894.889], tall: 1.58,
    action: '問賣燈的婆婆', look: '「這盞鯉魚燈賣不掉啦。孫子天天來替牠取個新名字，我哪捨得賣？」' },
  { id: 'roadside-36', region: 'three-lamps', url: pic36, at: [590.571, 922.402], reach: 1.5, art: [588.771,922.657], tall: 1.85,
    action: '看送貨的牛車', look: '車輪上纏了一圈舊草繩。輪子一轉，石板上只剩下沙沙的聲音。' },
  { id: 'roadside-37', region: 'three-lamps', url: pic37, at: [586.414, 1006.581], reach: 1.5, art: [587.914,1007.1], tall: 1.73,
    action: '問挑鹽人', look: '「空擔子也會響。你聽，這頭是竹籃碰扁擔，那頭是我午飯的碗。」' },
  { id: 'roadside-38', region: 'three-lamps', url: pic38, at: [590.057, 1057.419], reach: 1.5, art: [588.557,1057.791], tall: 1.24,
    action: '看鹽田的水門', look: '木門只開了窄窄一條縫。海水慢慢漫過一格田，旁邊那格已經白得像撒了霜。', note: '臺南北門的井仔腳瓦盤鹽田鋪著碎瓦缸片。把海水引進來，利用日曬讓鹽結晶。回頭看水門。鹽田的水慢慢變少時，留在瓦片上的白色顆粒是什麼？', source: 'https://www.swcoast-nsa.gov.tw/zh-tw/attraction/details/369' },
  { id: 'roadside-39', region: 'three-lamps', url: pic39, at: [598.345, 1150.615], reach: 1.5, art: [599.945,1150.515], tall: 1,
    action: '看測深繩', look: '繩上每隔一段就打了個結。水手把繩子收上來，最末端的鉛塊底下還黏著灰色的泥。' },
  { id: 'roadside-40', region: 'three-lamps', url: pic40, at: [607.504, 1209.426], reach: 1.5, art: [609.304,1208.996], tall: 1.9,
    action: '問掌舵的船員', look: '「岸上那兩棵樹要是疊成一棵，就該轉舵了。我爹教我的時候，樹還沒屋頂高呢。」' },
  { id: 'roadside-41', region: 'three-lamps', url: pic41, at: [585.55, 1298.2], reach: 1.5, art: [584.25,1297.426], tall: 1.42,
    action: '看海上的浮標', look: '一隻燕鷗站在浮標上。浮標跟著浪上下搖，牠的頭倒一直朝著同一個方向。' },
  { id: 'roadside-42', region: 'three-lamps', url: pic42, at: [529.037, 1348.628], reach: 1.5, art: [527.537,1347.68], tall: 1.84,
    action: '問補帆的水手', look: '「這塊紅布本來是我的褲管。現在岸上的人一看見這塊補丁，就知道是哪艘船回來了。」' },
  { id: 'roadside-43', region: 'three-lamps', url: pic43, at: [514.885, 1404.648], reach: 3.6, art: [515.585,1403.415], tall: 0.89,
    action: '看船上的信筒', look: '筒口封著蠟，蠟上壓了一片小小的貝殼。船長腰帶上那一片，邊緣也剛好缺了一角。' },
  { id: 'roadside-44', region: 'three-lamps', url: pic44, at: [591.107, 1447.727], reach: 1.5, art: [592.707,1446.818], tall: 1.97,
    action: '問領港員', look: '「退潮時那排黑石頭會露出來。小時候我以為島會長大，還天天來量。」', note: '澎湖西嶼曾有一座七級石塔，夜裡點燈替船隻指路。後來才在這裡另建鐵造燈塔。七層石塔的航路是虛構的。假如夜裡只看得到一道光，船員還需要知道什麼？', source: 'https://www.motcmpb.gov.tw/Lighthouse/Detail/d793b0f1-7230-48a8-9a7a-c0ca4b2fccb8?SiteId=1&NodeId=50091' },
  { id: 'roadside-45', region: 'three-lamps', url: pic45, at: [613.552, 1475.879], reach: 1.5, art: [615.252,1475.409], tall: 2.1,
    action: '看潮塔的舊梯子', look: '最下面三階全是白色的小藤壺。再往上一階，才看得清石匠刻的花紋。' },
  // 玻璃匠村支路
  { id: 'roadside-46', region: 'glass', url: pic46, at: [581.752, 825.745], reach: 1.5, art: [580.252,825.025], tall: 1.6,
    action: '看燭芯晾架', look: '一排棉線垂在架子上，底下各墜著一顆小石子。風把它們吹得互相碰來碰去。' },
  { id: 'roadside-47', region: 'glass', url: pic47, at: [551.014, 864.359], reach: 1.5, art: [549.814,863.678], tall: 1.73,
    action: '問送蠟的養蜂人', look: '「這一塊是春天收的。聞聞看，還有一點龍眼花的味道。」' },
  { id: 'roadside-48', region: 'glass', url: pic48, at: [522.702, 901.083], reach: 1.5, art: [521.702,900.29], tall: 0.69,
    action: '看沾滿蠟的木杓', look: '杓柄上凝著一層層的蠟。最外面是白的，磕掉一小塊的地方，露出裡面一圈紅。' },
  { id: 'roadside-49', region: 'glass', url: pic49, at: [471.102, 954.579], reach: 1.5, art: [469.902,953.898], tall: 1.73,
    action: '問推砂車的工匠', look: '「走這段坡我最怕打噴嚏。手一鬆，砂子可比我先到村子裡。」' },
  { id: 'roadside-50', region: 'glass', url: pic50, at: [432.169, 986.106], reach: 1.5, art: [431.369,985.146], tall: 0.8,
    action: '看裝碎玻璃的木箱', look: '三只蓋好的木箱，各嵌了一小片玻璃作記號。一片綠，一片褐，還有一片像結了冰的水。' },
  { id: 'roadside-51', region: 'glass', url: pic51, at: [395.411, 1019.576], reach: 1.5, art: [394.211,1018.895], tall: 1.73,
    action: '問送窗子的師傅', look: '「我走了半天，背上那扇窗子才走到這裡。你倒好，已經從窗子裡看見村子了。」' },
  { id: 'roadside-52', region: 'glass', url: pic52, at: [367.82, 1041.89], reach: 1.5, art: [369.42,1043.27], tall: 1.6,
    action: '看掛在樹上的玻璃珠', look: '陽光穿過玻璃珠，在石牆上留下幾個亮點。葉子一動，亮點就跟著跑。' },
  // 騎士校場支路
  { id: 'roadside-53', region: 'school', url: pic53, at: [635.065, 831.545], reach: 1.5, art: [636.265,830.664], tall: 1.73,
    action: '看路旁的習字板', look: '「橋」字旁邊畫了一座橋。寫到下一個「轟」字，底下就擠了三輛小車。' },
  { id: 'roadside-54', region: 'school', url: pic54, at: [672.49, 866.025], reach: 1.5, art: [673.79,865.599], tall: 1.58,
    action: '問送書的學徒', look: '「這本書明明薄得很，怎麼愈送愈重？喔，我妹妹又把石頭夾進去當書籤了。」' },
  { id: 'roadside-55', region: 'school', url: pic55, at: [716.166, 934.96], reach: 1.5, art: [717.466,934.482], tall: 0.74,
    action: '看量距繩', look: '兩根木樁間拉了一條繩。大結中間有九個小結，第一個大結旁綁著一截紅線。' },
  { id: 'roadside-56', region: 'school', url: pic56, at: [731.149, 983.365], reach: 1.5, art: [732.649,983.384], tall: 1.73,
    action: '問回程的馬伕', look: '「牠每回走到這裡就要停。以前這兒有個賣紅蘿蔔的攤子，三年前就搬走啦。」' },
  { id: 'roadside-57', region: 'school', url: pic57, at: [743.998, 1014.262], reach: 1.5, art: [745.598,1014.348], tall: 1.62,
    action: '看草靶上的補丁', look: '靶心是新補的，邊上卻有個小洞。一隻麻雀正從裡面抽出一根稻草。' },
  { id: 'roadside-58', region: 'school', url: pic58, at: [756.018, 1059.927], reach: 1.5, art: [757.418,1059.646], tall: 1.73,
    action: '問擦盾牌的見習騎士', look: '「盾牌擦得夠亮，就看得見後面的人。我剛才就是這樣逮到偷吃我點心的傢伙。」' },
  // 三燈港沿岸
  { id: 'roadside-59', region: 'three-lamps', url: pic59, at: [552.787, 1115.83], reach: 1.5, art: [552.487,1114.679], tall: 0.83,
    action: '看船匠的木樣', look: '彎木板上排著許多小孔。船匠把它翻過來，船身另一邊也能照著鑽。' },
  { id: 'white-claw', region: 'three-lamps', url: pic60, at: [504.909, 1157.145], reach: 1.5, art: [503.809,1156.195], tall: 1.5,
    action: '看白夾子的螃蟹', look: '木牌上畫著一隻小螃蟹。牠一邊的夾子很小，另一邊又大又白，好像在跟人招手。旁邊有船員留下的一行字：「a white claw」。claw 是夾子，white 是白色。', note: '在香山濕地的泥灘上，臺灣招潮蟹的雄蟹有時會把洞裡的泥堆在洞口，堆成一座小煙囪。看見小泥塔就遠遠觀察，不要挖洞。只看螯的顏色，還不能確定是哪一種蟹。', source: 'https://ssw.hccg.gov.tw/animals/13' },
  { id: 'roadside-61', region: 'three-lamps', url: pic61, at: [473.349, 1185.379], reach: 1.5, art: [472.349,1184.595], tall: 0.72,
    action: '看潮池邊的石頭', look: '石縫裡有一朵小花。浪退下去，花瓣全縮了回去，只留下一團溼答答的紅色小球。' },
  { id: 'roadside-62', region: 'three-lamps', url: pic62, at: [428.787, 1219.36], reach: 1.5, art: [428.187,1218.279], tall: 1.73,
    action: '問巡蚵棚的人', look: '「掛蚵殼的繩子是我綁的。專挑一條繫上紅布，船一轉彎，先找那條就行了。」', note: '臺灣養蚵的方法跟水深和海底的情況有關。較淺處常見平掛式，較深處可以用垂下式。紅布是遊戲裡的記號。從遠處看，這裡的蚵串是橫著排，還是往下垂？', source: 'https://www.moa.gov.tw/ws.php?id=2512025' },
  { id: 'roadside-63', region: 'three-lamps', url: pic63, at: [388.977, 1239.579], reach: 1.5, art: [388.377,1238.534], tall: 0.85,
    action: '看漂來的浮球', look: '浮球上烙著一彎月亮。旁邊那艘小船的船頭，也畫著一彎一模一樣的月亮。' },
  { id: 'roadside-64', region: 'three-lamps', url: pic64, at: [321.885, 1244.439], reach: 1.5, art: [322.285,1243.258], tall: 1.73,
    action: '問牽船的漁人', look: '「上岸要是找不著我的鞋，就往船底看。我家的狗最會替我收東西。」' },
  { id: 'roadside-65', region: 'three-lamps', url: pic65, at: [299.908, 1227.901], reach: 1.5, art: [301.108,1227.197], tall: 1.32,
    action: '看遮住的燈籠', look: '燈罩朝海的那面多縫了一層厚布。走到背面，才看見一小圈暖黃的光。' },
  { id: 'roadside-66', region: 'three-lamps', url: pic66, at: [260.345, 1136.012], reach: 1.5, art: [259.045,1136.281], tall: 1.23,
    action: '問看鳥的孩子', look: '「我以為牠們在水裡找掉下去的湯匙。等牠抬頭，我才看到湯匙就長在牠臉上！」' },
  { id: 'roadside-67', region: 'three-lamps', url: pic67, at: [287.999, 1096.408], reach: 1.5, art: [287.299,1095.433], tall: 0.75,
    action: '看蘆葦編的籃子', look: '籃底墊著厚厚的蘆葦葉。裡面六只玻璃杯，各自睡在一個小格子裡。' },
  // 梨坡關至灰渡
  { id: 'roadside-68', region: 'old-riverbed', url: pic68, at: [956.173, 1004.098], reach: 1.5, art: [956.273,1002.884], tall: 1.62,
    action: '看缺了一行字的里程碑', look: '石面上還有兩個釘孔。正好放得下一塊木牌的地方，顏色比四周淺了一點。' },
];
