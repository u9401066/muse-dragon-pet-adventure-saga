import { recordOf, type FieldSite, type stages } from '../../../assets/map/road051/observations.ts';
import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import type { Note, Study } from './field-notes.ts';
import { entries, type Entry } from './entries.ts';
import { more } from './more.ts';
import { pictures } from './pictures.ts';

const guide=new Map<string,Entry>([...entries,...more].map(e=>[e.id,e]));

// 王國只交代耳聞和眼前的線索。臺灣物種另在小註附圖對照，不把猜測算成目擊。
const clues:Record<string,[string,string,string]>={
 'east-gate':['枝頭的小燈籠','守門人從帽簷上取下一個薄薄的小燈籠。輕輕一搖，裡頭有顆小東西在滾。','他掀開三片薄殼，一顆黑種子滾到掌心。'],
 'mill-river-3':['披著蛇皮的樹','溪邊那棵樹長滿了鱗片。有一片還連著一截枯葉。','枯葉的柄正好嵌進那個三角形。往上找，樹頂還有一支捲起來的嫩葉。'],
 'pass-east-1':['坡上的狗叫聲','坡上傳來一聲短短的「汪」。趕車人低頭瞧了瞧，老黃狗還在車底打盹。','路邊留下兩瓣細蹄印。你比了比，老黃狗一腳踩下去，印子大多了。'],
 'pass-east-2':['石縫裡的果殼','山路拐了個彎，石縫裡盡是咬碎的硬果殼。','樹下也有。你留在車道上看。光憑這些殼，還猜不出昨晚有誰來過。'],
 'haul-road-1':['合起來的三顆心','車輪印中間有一小片草。車夫說，傍晚回來時，三顆心會靠在一起。','他拿手比給你看，三根指頭像葉片一樣慢慢垂下來。'],
 'tower-hill':['霧裡的長尾巴','守塔人說，霧裡有一把長長的黑白扇子，會自己過馬路。','他在泥上畫了一隻山鳥。最後畫尾羽，一筆畫到了你的鞋尖。'],
 'cloud-road-3':['草坡上的缺口','牧人補好了石牆，菜圃裡的嫩葉又少了一截。這回牆倒是好好的。','你沿著蹄印看。牆這邊兩個印子，隔了好大一步，下一對已經在菜圃裡。'],
 'pasture-cliff':['貼地的竹林','你蹲在草坡上躲風，膝旁一根細莖也跟著彎下來。摸一摸，有一節、一節的硬骨頭。','掀開一片葉子，底下還有好多根。站在遠處，整坡看起來像一片草。'],
 'cliff-star-1':['不拍翅膀的旅客','哨兵用指頭在空中畫圈。他說上回有十幾隻大鳥，就這樣一圈比一圈高。','離開山頭前，鳥群才往同一邊滑出去。你把牠們繞圈的地方畫在山脊旁。'],
 'cliff-star-2':['風口最後一棵樹','草坡上有棵針葉樹。從這裡望過去，稜線上好像一棵樹也沒有。','轉過岩角，背風的凹處又冒出幾個樹尖。你在手札上把林子的邊畫彎了一點。'],
 'oak':['樹梢的長尾巴','樹梢晃了一下，長尾巴掃過枝頭。你還沒數完，後面那根樹枝又彈了起來。','你挑定兩棵樹中間的空隙，等鳥兒一隻隻飛過去再數。'],
 'ferry-pass-1':['礫灘上的花紋','船夫指著河灘，要你站在路上猜猜看，哪一塊小石頭會眨眼。','灰褐色的斑點混在碎石裡。船夫把扁擔往肩上一靠，領你繞回大路。'],
 'ferry-pass-2':['樹上的半顆果子','果農在枝頭找到半顆咬過的果子，底下的籬笆卻連一根都沒歪。','隔壁樹的藤條垂到果樹上。小偷要是會爬樹，走這條路就行了。'],
 'pass-spur':['岔路口的三顆心','關口的草裡插了根短木枝。守門人說，他早晚換班，都要來數一數旁邊有幾顆心。','認準那根木枝。三片心形的小葉子，都連在同一根葉柄上。'],
 'harbor-road-1':['花田的信差','一隻蜂鑽進花裡，過了一會兒又飛遠了。你要怎麼跟同伴說，這叢花在哪裡？','你用鞋尖在土上畫了個箭頭。還得再畫點什麼，才知道要走多遠呢？'],
 'pear-village':['田埂上的耳朵','梨農在泥地上畫了兩隻貓耳朵，各點了一個白點。「這是從背後看的。」','你翻到圖鑑裡的貓，先看耳背，再看額頭。梨農畫的白點在哪裡？'],
 'west-coast-1':['搬家的螺殼','沙地上有一條細細的拖痕，盡頭是一個歪倒的小螺殼。','你退開幾步。殼口探出一對細腳，小屋子又往前挪了。'],
 'bay-road':['有刺的草帽','撐船的阿姨的草帽破了一道口。她說，補帽子的材料，長在迎風的那一面。','她從籃底抽出一條長葉，兩側都剪過了。再看看沒剪過的葉緣，排著一列小刺。'],
 'shore-2':['屋簷下的泥碗','送信人說，前頭客棧有戶老房客，房子缺了角，自己銜泥回來補。','他在手心捏了一個半圓。舊泥乾得發白，新補上的一圈還是深色的。'],
 'gate-road':['長到地上的鬍子','城門旁那棵樹底下，兩根柱子粗細不同。你仰起頭，怎麼都連到同一根樹枝上？','旁邊還有細細的鬚垂在半空。有一根才剛碰到泥土。'],
 'pier-lane':['殼串往哪掛','碼頭上晾著兩串穿了洞的舊殼。漁人問，水只到膝蓋，這麼長的一串該怎麼掛？','他把兩頭分別綁上木樁，殼串便橫了過來。換到水深的地方呢？'],
 'dry-road-1':['水邊的細針','你從岸上挑一塊大石頭，朝水邊望過去。那一排細細的綠針長到哪裡就停了？','你在紙上拉一條線，一端畫石頭，另一端畫水。細針最密的地方，先點上一排小點。'],
 'scale-north':['小蹄印去哪了','上坡的腳印走到樹影底下就斷了。山裡的嚮導叫你先不要追。','你站著等了一會兒。遠處有一聲像狗叫的聲音，草梢朝坡上晃了兩下。'],
 'ring-south':['林下的小燈','巡夜的騎士說，他曾在這裡熄了提燈，看見草葉間也亮起一盞盞小燈。','他把提燈罩住，指給你看當時站的地方。路邊的落葉厚得能蓋住鞋尖。'],
 'village-12':['敲出來的布','村口有人攤開一塊布。你找了半天，找不到一條交叉的線。','她拿出一小片泡軟的樹皮，用木槌輕敲。原本窄窄的一條，慢慢攤寬了。'],
 'north-bank-west':['有刺的早餐','「早餐加了什麼？」採葉人指了指籃子。幾片嫩葉下面，藏著一根帶刺的枝條。','她撥開葉子，煎蛋裡那股香味又冒了出來。你把枝上的刺也畫進手札。'],
 'north-bank-east':['染匠的藍手指','染匠的指甲縫都是藍的，背簍裡卻滿滿一簍綠葉。','染匠把袖口翻過來，露出一小塊沒染到的白布。「得先把這些葉子泡進水裡。」'],
};

type SeasonHints=Record<Term,string>;
const hints:Record<Exclude<FieldSite['zone'],'tide'>,SeasonHints>={
 hill:{first:'秋風吹過山腰，乾葉在石頭上打轉。',winter:'山背擋住了冷風，轉過彎，披風又被扯了一下。',second:'山坳裡的嫩葉先冒出頭。',summer:'午後的雲影慢慢爬上坡。'},
 river:{first:'溪岸的枯葉卡在草根間。',winter:'風從水面吹上來，岸邊的草沙沙響。',second:'水邊有新芽從舊葉底下鑽出來。',summer:'你留在高岸上，看水面映著一朵大雲。'},
 grass:{first:'風一陣一陣吹，坡上的草分成好幾層。',winter:'枯草倒向同一邊，岩角背後還留著一小叢綠。',second:'坡上有深淺兩種綠，向陽的地方先換了顏色。',summer:'草坡上，一片雲影跑得比馬還快。'},
 edge:{first:'風把乾葉推到路邊。',winter:'疏疏的枝影落在路上。',second:'草尖上還掛著水珠。',summer:'草叢裡的蟲聲忽然停了。'},
};
const shore:Record<typeof stages[number],[string,string]>={
 low:['低潮','水退得遠，露出一大片溼地。'],rising:['漲潮','水一道道往岸上推，你往高處退了幾步。'],
 high:['滿潮','水快蓋過岸邊的石頭了。'],falling:['退潮','水慢慢往外退，石頭上多出一條深色的溼痕。'],
};

// 只比較剛才看到的位置、動作和食物。不必認得物種，猜過可以再試。
function compare(prompt:string,answer:string,other:string,retry:string,second=false):Study {
  const choices=[{label:answer},{label:other,retry}];
  return {prompt,choices:second?choices.reverse():choices};
}
const studies:Record<string,Study>={
  honeybees:compare('從蜂巢往東有三片花田。你畫了往東的箭頭，還少什麼？','在箭頭旁寫下要走幾步','塗上花瓣的顏色','三片田都是白花。要走到第一片，還是再往前走一段呢？',true),
  sorrel:compare('怎麼知道那三顆心到了晚上藏在哪裡？','早晚畫下同一根葉柄','每天找一片最大的葉子畫','這邊的葉子大得多。換了一棵，還認得原來那三顆心嗎？'),
  civet:compare('籬笆上沒有腳印。果農想畫一條能偷吃到果子的路。','從隔壁樹的藤條畫過去','從地上畫到籬笆的缺口','籬笆是新編的，連個小洞也沒有。再抬頭看看。'),
  mikado:compare('守塔人說，那把扇子鑽進了草叢。在哪裡能看清尾巴有多長？','從路上看林子邊的空地','往樹頂上找','他用手比了比，扇尖低得快擦到地面了。',true),
  muntjac:compare('坡上有嫩葉被咬去半截。想看看是哪一種腳踩過，該畫下什麼？','葉子底下那幾個小印子','樹梢上的果子','果子還在枝頭上。低處的葉子少了，泥地上還留著印子。',true),
  'blue-magpie':compare('這棵樹裡藏了幾條長尾巴？','挑兩棵樹間的空隙，數飛過去的鳥','數數搖晃的樹枝','風一吹，整棵樹都動了！試試找個不會被葉子遮住的地方。'),
  'black-bear':compare('趕車人只在白天走這段路。他能替整座山作證嗎？','只記下走過的時辰和見到的果殼','寫下這裡沒有熊','果殼是什麼時候咬碎的？他夜裡沒走過這裡呀。',true),
  'leopard-cat':compare('要替梨農補畫白點，想先看看圖裡的哪一面？','轉過頭去的耳朵','露出斑點的尾巴','尾巴也有斑點。梨農畫的兩個小三角在哪裡呢？'),
  'black-winged-firefly':compare('騎士說小燈的主人小時候住在林子底下。清掃馬道時，哪裡留給牠們？','路旁樹下的落葉','水槽底下的沙','有的螢火蟲小時候住水裡。騎士說的這一種，住在樹底下。',true),
  sika:compare('牧人想護住菜，又要讓坡上的鹿能下去喝水。籬笆畫在哪裡？','圍著菜圃畫一圈','沿著水邊圍起來','鹿要喝水，還得再翻一道牆。想想看，牧人要護住的是什麼？'),
  'spike-rush':compare('過些日子水漲了。想看綠針的邊界有沒有移動，再從哪裡開始畫？','從原來那塊大石頭畫過去','挑一塊離水最近的石頭','水邊的石頭換了。兩張畫要從哪裡開始疊在一起比呢？',true),
};
const light:Record<string,string>={day:'白天',night:'夜裡',snow:'雪地',rain:'下雨',wet:'霧氣和水珠'};
function reading(ref:string,time:string,watch:string,look:string,note:string):[string,string] {
  const night=watch==='night',rain=watch==='rain',snow=watch==='snow';
  switch(ref){
    case 'honeybees':
      return [snow || time==='winter'?'蜂農帶來一張圖，指著田裡的枯莖。「天暖了，這裡又會開滿白花。」':
        night?'花田靜了下來，蜂農點了盞燈，在紙上畫出蜂巢的位置。':
        rain?'雨把花朵壓低了。蜂農躲在車棚下，攤開花田的地圖。':look,
        '你在第三片田旁畫了朵白花，從蜂巢一路數過去，再把步數記下來。蜂農說，蜂回巢後，能把方向和距離跳給同伴看。'];
    case 'sorrel':
      return [look+(snow?'雪蓋住路肩，石縫裡還露出一根葉柄。':night?'你得從旁邊看，才數得清。':'從上面看，一眼就能數出三顆。'),
        note+(snow?'等雪化了，還能再找這一根。':night?'三片小葉子都垂了下來。':'三片小葉子正往三個方向張開。')];
    case 'civet':
      return [rain?'雨打落一顆咬過的果子。樹幹上爬著兩隻蝸牛，底下的籬笆還是好好的。':
        night?'果樹上的藤條晃了兩下，半顆果子掉到籬笆裡。果農把燈放低，留在路邊聽。':look,note+(rain?'果農拿筆在蝸牛旁也點了一下。「說不定還有第二道菜。」':'')];
    case 'mikado':
      return [look+(watch==='wet'?'霧氣浮在草尖，路肩印出細細的爪痕。':night?'他說要等天亮，才看得清林邊的路。':snow?'他指著林子邊一小塊沒積雪的地方。':''),
        note+'「下次雨剛停時，記得看看林子邊。」'];
    case 'black-bear':
      return [look+(snow?'雪把底下的印子遮住了。':night?'你在燈下只看得見腳邊一小片。':''),
        note+(time==='first'||time==='winter'?'這陣子滿地都是堅果，趕車人也想知道夜裡誰來吃。':'新落下的果子很少，這些舊殼又是什麼時候留下的呢？')];
    case 'blue-magpie':
      return [night||rain?'送信人指著樹梢。「上回一根長尾巴剛掃過樹梢，後面那根樹枝又彈了起來。」':look,
        night||rain?'你記下兩棵樹間的空隙。'+(rain?'下回挑個晴天，':'下回挑白天，')+'再來數一數。':note];
    case 'black-winged-firefly':
      return [look+(rain?'雨水順著樹幹流進落葉堆。':night?'你們也把燈罩了起來。':'這會兒天還亮著，草叢裡連一點光也找不到。'),
        '你把馬道的邊線畫在落葉旁。騎士收起掃帚，讓那一層厚厚的落葉留在樹下。'];
    case 'leopard-cat':
      return [look+(rain?'雨水流進田埂的小洞，腳印已經糊成一片。':night?'田埂上沙沙一響，一隻田鼠鑽進草裡。':''),
        '你在紙的一面畫耳背，點上兩個白點。另一面畫額頭，加上兩道白線。梨農把畫翻過來。「下回牠回頭，我就看得懂這一面了。」'];
    case 'muntjac':
      return [look+(snow?'蹄印陷進雪裡，一路通往背風處。':night?'燈光只照到兩瓣很小的蹄印。':''),
        '兩個細蹄印並在一起，跟狗掌印的形狀差得遠。你把一截缺了葉的嫩枝畫在旁邊，留在路上聽。'];
  }
  return [look,note];
}

export function vergeNote(id:string):Note|undefined {
  const rec=recordOf(id);
  if(!rec)return;
  const {site:s,time,watch}=rec,e=guide.get(s.ref)!,[title,clue,result]=clues[s.road]!;
  const [look,note]=watch?reading(s.ref,time,watch,clue,result):[clue,result];
  const [when,hint]=s.zone==='tide'?shore[time as typeof stages[number]]:
    [seasons[time as Term].name,hints[s.zone][time as Term]];
  return {id,kind:'沿路生態',group:'verge-'+s.road,name:title+'・'+when+(watch?'・'+light[watch]:''),
    action:'看看'+title,look:(watch && watch!=='day'?'':hint)+look,inspect:'翻圖找線索',url:pictures[e.id],note,
    study:studies[s.ref],
    remark:{title:'臺灣的自然觀察・'+e.name,text:e.fact+e.observe,sources:[e.source]}};
}
