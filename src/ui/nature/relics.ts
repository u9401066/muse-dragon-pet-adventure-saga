import wood from '../../../assets/map/rock-a.webp';
import carving from '../../../assets/map/traces/map-carved.webp';
import shell from '../../../assets/maps/stations/seashell-pass.webp';
import bank from '../../../assets/map/relief080/cut-bank.webp';
import dog from '../../../assets/map/traces/yellow-dog.webp';
import ledge from '../../../assets/map/rock-b.webp';
import type { Note } from './field-notes.ts';

// 借用山口、河岸和狗的原畫。畫的是看線索的地方，不拿猜出來的古獸當圖鑑。
type Page=Omit<Note,'id'|'group'|'kind'>;
const sites:Record<string,Page>={
  'field-relic-wood':{
    name:'劈不開的柴',url:wood,action:'看看樹下那塊石頭',
    look:'一個砍柴的叔叔坐在樹下磨斧頭。「我爺爺在這裡劈過一回柴，斧頭缺了個角。瞧，柴還在。」他用鞋尖撥開落葉，露出半截褐色的石頭。',
    inspect:'蹲下來看斷面',
    study:{prompt:'斷面上一圈又一圈，看起來像木頭。你還想看哪裡？',
      choices:[{label:'看看側面有沒有順著樹幹長的紋路'},
        {label:'借斧頭劈劈看',retry:'叔叔一把將斧頭收到身後。「家裡剩這一把了！」'}]},
    note:'側面有一條條細紋，繞過一個小小的枝節。叔叔拍拍身旁的石頭。「爺爺常說，這是林子裡最老的一截柴。」你把枝節和斷面畫在同一頁，旁邊寫了個問號。',
    remark:{title:'木頭也能變成化石嗎？',text:'樹幹埋進泥沙裡，水把礦物質帶進木頭的細縫。時間久了，礦物質慢慢填進去，還可能取代原來的木頭。這樣留下來的木化石，有時連細小的構造都看得見。光看石頭上的圈圈，還不能斷定它是木化石。',
      sources:['https://www.nps.gov/pefo/learn/nature/petrified-wood.htm']},
  },
  'field-relic-carving':{
    name:'少了一截的鹿角',url:carving,action:'看看岩角的刻痕',
    look:'一隻鹿從石頭上探出頭來。你眨眨眼，原來是刻在岩面上的。牠左邊的角缺了一截，旁邊正好有一塊碎石。',
    inspect:'順著鹿角找過去',
    study:{prompt:'碎石上也有一道淺淺的線。它原本接在鹿角上嗎？',
      choices:[{label:'看兩道線是不是一樣白',retry:'岩石上新崩掉的一角也白白的。再靠近一點，線是怎麼刻出來的？'},
        {label:'側著頭，看看線裡的小凹點'}]},
    note:'鹿角是好多個小凹點排成的。碎石上那一道摸起來平平的，白紋一路通到石頭背面。日頭往西斜，樹影爬上岩面，剛好替鹿添了一大叢角。',
    remark:{title:'石頭上的畫',text:'有人拿硬石頭在岩面上一下一下敲，敲出一排淺坑，連起來就成了線。岩刻有好多種做法。想把圖案帶回家，可以畫在手札裡，別在原來的線上補刻喔。故事裡的鹿是低語林的傳說。',
      sources:['https://www.nps.gov/petr/learn/historyculture/what.htm']},
  },
  'field-relic-shell':{
    name:'石板背面的小扇子',url:shell,action:'看石匠翻石板',
    look:'石匠翻過一塊舊鋪路石，背面有一把小扇子，扇骨從殼頂一路排到邊上。「還有海的味道呢。」他一笑，從斗篷裡拿出半條鹹魚。',
    inspect:'翻開山口的畫',
    study:{prompt:'畫裡的殼圓得像錢。想知道這座山裡也有扇子嗎？',
      choices:[{label:'看車上運來的石板',retry:'一整車都有！可惜車子昨晚才到。這批石頭是從哪裡運來的呢？'},
        {label:'順著山壁看過去'}]},
    note:'山壁上也有扇子。有的只剩凹進去的印子，沿著同一層石頭，排了好幾步遠。「那塊石板是我搬來的，」石匠說，「這座山我可搬不動。」',
    remark:{title:'海底的沙怎麼上了山？',
      text:'臺灣的雪山山脈有一種砂岩，裡面有圓圓的貨幣石。這種化石是淺海裡小生物的殼。那裡的沙從前在海底，後來大地慢慢隆起，才到了山上。小扇子是故事裡添的。遇見化石，拍張照，留在原地給下一個人看。',
      sources:['https://www.ysnp.gov.tw/StaticPage/Geology','https://www.micropress.org/micropen2/articles/2/3/33643_articles_article_file_2344.pdf']},
  },
  'field-relic-tooth':{
    name:'畫在帽子裡的山',url:bank,action:'看牧羊人畫山',
    look:'牧羊人正在帽子裡畫山。「沒帶紙。」他說。帽子裡的山一座接一座，頂上全是平的。他朝河對岸指了指。',
    inspect:'站在高處順著杖尖看',
    study:{prompt:'岸上有個東西像一截大牙，上頭一排磨平的稜。回學舍找老師以前，再畫點什麼？',
      choices:[{label:'連露出它的那層土一起畫'},{label:'把帽子裡的山再畫大一點',retry:'稜線畫得好清楚。可老師要是問起這東西埋在哪裡呢？'}]},
    note:'深色的土夾在兩層碎石中間，大牙就露在深色那道細縫裡。牧羊人把帽子一戴，笑了。「走吧，這下連我頭上的山都有個住址了。」',
    remark:{title:'河岸裡的化石',
      text:'臺南左鎮的菜寮溪一帶，出土過古代大象、鹿和鱷魚的化石。水會沖開泥土，也會把東西搬到下游。找到一截牙，還得查查它怎麼到了那裡。雨後溪水漲得快，想看化石，可以到左鎮化石園區去。',
      sources:['https://www.twreporter.org/a/bookreview-long-time-no-see','https://news.ltn.com.tw/news/Tainan/breakingnews/4643503']},
  },
  'field-relic-ledge':{
    name:'獵人的屋頂',url:ledge,action:'聽獵人說起避雨的地方',
    look:'獵人說，他祖父小時候下大雨，都躲在龍肚子底下。山壁攔腰凹了進去，頂上有幾道彎彎的白紋，比一把長劍還長。',
    inspect:'從路邊看白紋',
    study:{prompt:'獵人說，那是龍胸前一根根彎彎的骨頭。有一條白紋一直彎到岩角後面。你想再找找什麼？',
      choices:[{label:'照著傳說補一雙翅膀',retry:'獵人看了一會兒。「祖父說牠會游水，沒提過牠會飛呀。」'},
        {label:'看白紋有沒有連到一節節的背骨'}]},
    note:'轉過岩角，那幾道白紋就斷了。你在畫旁邊寫下「獵人的祖父躲過雨的地方」。旁邊空了一大塊，留著下回再畫。',
    remark:{title:'傳說裡的動物',
      text:'有人猜，獅鷲的故事是看了原角龍的化石才想出來的。英國的研究者比對化石出土的地方、古畫和古書，發現這個說法缺少證據。兩樣東西看起來像，還得問問講故事的人有沒有機會見過那些骨頭。',
      sources:['https://www.port.ac.uk/news-events-and-blogs/news/new-study-finds-dinosaur-fossils-did-not-inspire-the-mythological-griffin']},
  },
  'field-relic-track':{
    name:'古道上的第四步',url:dog,action:'聽石板底下的腳步聲',
    look:'見習騎士的水囊破了，水流進古道上一個個小坑。咚、咚、咚！整排石板往前挪，第四塊卻往回撞。一隻黃狗的後腳卡在石縫裡。',
    inspect:'看狗腳邊的小水窪',
    study:{prompt:'左腳、右腳、左腳。騎士抱住狗。怎麼讓石板分開？',
      choices:[{label:'吸乾第四個腳印裡的水',record:'field-relic-track-dry'},
        {label:'在路旁接著踏出左腳',retry:'連踩兩次左腳，這條路就要跳起來了！'},
        {label:'在路旁接著踏出右腳',record:'field-relic-track-step'}]},
    note:'石板側邊還有工匠夾石頭的方洞。誰先走過，後來又是誰把石頭鑿下來鋪成了路？',
    remark:{title:'腳印也能變成化石',
      text:'動物在軟泥裡踩出腳印。泥印要是保存下來，泥沙後來又變成岩石，我們還能看出牠怎麼走。這種留下活動痕跡的化石叫生痕化石。添水就會走的石板，只有故事裡才有。',
      sources:['https://www.nps.gov/zion/learn/nature/fossil-footprints.htm']},
  },
};

// 兩種救法分頁。回來時先看到後來的事，重讀時仍能試另一種辦法。
const endings:Record<string,{name:string;note:string;returnVisit:string}>={
  'field-relic-track-dry':{name:'溼袖子',
    note:'你用袖子吸乾第四窪水。咚、咚、咚。第四塊沒動。騎士抱起狗，一屁股坐在地上。袖口多了一個白白的腳印。',
    returnVisit:'石匠把第四塊石板轉回來了。見習騎士趴在盾牌上睡著了，換黃狗守在他旁邊。'},
  'field-relic-track-step':{name:'第四聲',
    note:'你在路旁踩下右腳。咚、咚、咚。噗。第四聲輕得像有人在拍枕頭。整排大腳印跟著你拐進草地。騎士把狗抱出來，你一路走到馬槽邊才敢停。',
    returnVisit:'石匠已經轉好了石板。馬槽邊的泥裡，一大一小兩排腳印。小的那一排，最後滑了一跤。'},
};
export const relicIds=[...Object.keys(sites),...Object.keys(endings)];
export function relicNote(id:string):Note|undefined {
  const end=endings[id],group=end?'field-relic-track':id;
  const site=sites[group];
  if(!site)return;
  const page:Note={...site,id,group,kind:'尋古'};
  return end?{...page,...end,name:page.name+'・'+end.name,note:end.note+page.note}:page;
}
