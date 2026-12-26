/** 只換敘事裡會對不上立牌的片語。保留海邊實際的蟹群、寄居蟹、鐵匠的鉗子，
 * 也保留「爪痕」「口」兩題的證據。補網籃用兩把木梭，石塔的短腳刻成獸爪形。 */
const scenes: [string, string][] = [
  // 長路上的小螃蟹是真正的潮間帶生物，仍然留在泥灘上。
  ['泥灘上會有一隻小螃蟹，正舉著大螯看你', '泥灘上會有一隻小螃蟹，停下來看看你'],
  ['鼻子上夾著一隻螃蟹', '鼻尖上坐著一隻小螃蟹'],
  // 第四根石樁與十六年後的招呼
  ['螃蟹還來了。謝謝。', '補網籃還來了。謝謝。'],
  ['繩子裡伸出一把大鉗子，緊緊夾著石樁不放', '繩子裡露出一個竹編的提把，緊緊套在石樁上'],
  ['一隻補網蟹', '一個補網籃'],
  ['轉到一半就卡住了，三隻腳朝著天', '轉到一半就卡住了，籃底朝著天'],
  ['那件外套把你的腳都打結了', '那件外套把你的提把纏住了'],
  ['漢克才碰到繩子，鉗子就夾了過來', '漢克才碰到繩子，木梭就彈了起來'],
  ['殼上還剩幾個字，請你念給牠聽', '籃底還剩幾個字，請你念給牠聽'],
  ['我用盾牌擋住那把鉗子', '我用盾牌接住那把木梭'],
  ['牠把腳一隻一隻伸直，抖了抖沙', '牠把提把扶正，抖掉籃子裡的沙'],
  ['用鉗子擋住嘴巴，不好意思地說', '把臉藏在木梭後面，小聲地說'],
  ['補網蟹，你為什麼一直夾著石樁不放呢', '補網籃，你為什麼一直套在石樁上呢'],
  ['補網蟹伸出鉗子，往石樁頂上指', '補網籃拿木梭指著石樁頂上'],
  ['補網蟹橫著走，走得比誰都快', '補網籃一蹦一跳，跑得比誰都快'],
  ['石樁那裡有一隻螃蟹，一直幫你拉著繩子', '石樁那裡有個補網籃，一直幫你拉著繩子'],
  ['那裡有螃蟹？……我一直以為', '那裡有個補網籃？……我一直以為'],
  ['補網蟹高高地舉起一把大鉗子', '補網籃高高舉起木梭'],

  // 補網課裡 D、B 的左右和 C 繩留在老師手裡，都是解題線索。
  ['補網蟹夾住一張大網', '補網籃拉住一張大網'],
  ['老師是一隻很會補網的螃蟹，牠爬上倒扣的木桶', '老師是個會補網的竹籃，牠跳上倒扣的木桶'],
  ['補網蟹舉起左邊的鉗子', '補網籃舉起左邊的木梭'],
  ['牠再舉起右邊的鉗子', '牠再舉起右邊的木梭'],
  ['補網蟹趕快用鉗子夾住最後一根繩子', '補網籃趕快用木梭勾住最後一根繩子'],
  ['放開就沒事了，螃蟹又不怕水', '放開就沒事了，竹籃又不怕水'],
  ['牠把八隻腳全部撐開', '牠把籃底緊緊抵著石板'],
  ['從頭到尾都在老師的鉗子裡', '從頭到尾都勾在老師的木梭上'],
  ['C 繩還在補網蟹的鉗子裡', 'C 繩還勾在補網籃的木梭上'],
  ['補網蟹爬上木桶', '補網籃跳上木桶'],
  ['一直用鉗子擋著嘴巴', '一直拿木梭擋著嘴巴'],

  // 沙城的裁判和退房木牌
  ['一隻不怕水的補網蟹', '一個不怕水的補網籃'],
  ['牠用鉗子在後面刮了一行', '牠用木梭在背面刻了一行'],
  ['說給螃蟹聽，牠會把頭上的碗舉起來', '說給補網籃聽，牠會把頭上的碗舉起來'],
  ['那隻螃蟹到現在還一直要我寫一張紙', '那個補網籃到現在還一直要我寫一張紙'],
  ['沙子裡伸出一把大鉗子', '沙子裡冒出一個竹編的提把'],
  ['綁住城門，又綁住自己的腳', '綁住城門，又綁住自己的提把'],
  ['補網蟹把腳縮起來讓水先過', '補網籃往旁邊挪，讓水先過'],
  ['得意地舉起兩把大鉗子', '得意地揮著兩把木梭'],
  ['現在還沒倒的，只有那隻螃蟹', '現在還沒倒的，只有那個補網籃'],
  ['木牌上多了一行鉗子刮的字', '木牌上多了一行木梭刻的字'],

  // 小石塔的腳印與書庫的排水口
  ['那是一隻小怪獸，跟狗差不多大，背上收著一對小翅膀', '那是座會走路的小石塔，跟狗差不多大，塔底的石腳刻成爪子的形狀'],
  ['小怪獸嚇得用兩隻手摀住嘴巴', '小石塔趕緊用兩隻手摀住嘴巴'],
  ['一隻小石像鬼', '一座小守門石塔'],
  ['那隻小石像鬼', '那座小守門石塔'],
  ['簷角蹲著小石像鬼', '簷角立著小守門石塔'],
  ['小石像鬼蹲在簷角', '小守門石塔站在簷角'],
  ['就是蹲在屋頂上的那種石雕', '就是立在屋頂上的那種石雕'],
  ['簷角石像，任職多年', '簷角石塔，任職多年'],
  ['屋簷上這隻石像鬼', '屋簷上這座守門石塔'],
  ['牠背對著書庫，翅膀張得開開的', '牠背對著書庫，兩側的塔簷高高翹起'],
  ['每一個都有三根爪子', '每一個都有三道石腳留下的爪印'],
  ['石像鬼猛然轉身', '守門石塔轉過身'],
  ['石像鬼收起翅膀，冷靜下來', '守門石塔的燈不再忽明忽暗了'],
  ['石像鬼飛回西邊的簷角', '守門石塔回到西邊的簷角'],

  // 通風井被堵住的原因與擋雪方式
  ['牠的一隻翅膀上積滿了雪，另一隻翅膀底下', '牠一側的塔簷積滿了雪，另一側的塔簷底下'],
  ['井口上蹲著一隻石像鬼，翅膀收得緊緊的', '井口上坐著一座守門石塔，塔底平貼著井口'],
  ['牠的半邊臉已經變成空白，也是一個忘了自己的失名者', '牠塔身上的字已經淡了一半，也是一個忘了自己的失名者'],
  ['牠張開右爪，裡面有幾塊裂開的木牌', '牠打開塔門，裡面有幾塊裂開的木牌'],
  ['牠蹲到井口旁邊，伸出一隻翅膀', '牠站到井口旁邊，把一側的塔簷伸過去'],

  // 界石的位置、薊草刺與彎道的碎石
  ['石像鬼從前蹲的地方', '守門石塔從前站的地方'],
  ['牠還是要自己飛去看一遍', '牠還是要自己過去看一遍'],
  ['石像鬼的翅膀上還插著兩根刺', '守門石塔的塔簷上還掛著兩根刺'],
  ['本來有隻石像鬼蹲在這裡', '本來有座守門石塔立在這裡'],
  ['一隻石像鬼，翅膀上掛滿了刺，牠就是從前蹲在界石上的那一隻', '一座守門石塔，塔簷掛滿了刺，正是從前站在界石上的那一座'],
  ['抖了抖翅膀，薊草刺掉了一地', '抖了抖塔簷，薊草刺掉了一地'],
  ['把牠翅膀上最後一根刺拔掉', '把牠塔簷上最後一根刺拔掉'],
  ['石像鬼照著她的話說了一遍，翅膀總算放了下來', '守門石塔照著她的話說了一遍，總算鬆了一口氣'],
  ['石堆後面蹲著一個有翅膀的東西', '石堆後面有座歪歪的小塔'],
  ['石像鬼蹲在路邊', '守門石塔站在路邊'],
  ['石像鬼每天早上都用翅膀掃一遍', '守門石塔每天早上都拿竹掃帚掃一遍'],
  ['蹲著一塊灰灰的大石頭，那塊石頭竟然有翅膀', '立著一座灰灰的小石塔，那座塔竟然會走路'],
  ['半邊翅膀已經變得像空白的羊皮紙', '半邊塔身已經變得像空白的羊皮紙'],
  ['就繃緊爪子，準備往路上撲', '就急著挪到路中間'],
  ['牠每次撲下來時踢落的', '牠每次急著趕路時踢落的'],
  ['牠張開翅膀，貼著地面，把石頭全推到路邊', '牠拿起竹掃帚，把石頭全掃到路邊'],
  ['所以用翅膀掃地，跟大家說對不起', '所以拿起竹掃帚掃地，跟大家說對不起'],
  ['石像鬼蹲在石堆旁邊', '守門石塔站在石堆旁邊'],
  ['石堆後面蹲著一隻石像鬼，有車來就撲，撲得滿地碎石', '石堆後面有座守門石塔，有車來就急著趕到路中間，踢得滿地碎石'],
  ['一隻石像鬼把頭擠進半開的門縫，身體太大', '一座守門石塔把塔尖探進半開的門縫，塔身太寬'],
  ['守門的石像鬼', '守門石塔'],
  ['石像鬼胸口的字亮了', '守門石塔身上的字亮了'],
  ['一隻石像鬼', '一座守門石塔'],
];

// 英譯只改這幾幕的稱呼。海邊的生態故事仍然介紹真正的螃蟹。
const translations: [string, string][] = [
  ['It is a crab! It fixes nets.', 'It is a basket! It fixes nets.'],
  ['The coat is eating its legs!', 'The coat is all tangled around its handle!'],
  ['Now all its legs are free.', 'Now its handle is free.'],
  ['Little crab, why do you hold the post?', 'Little basket, why do you hold the post?'],
  ['There is a crab there. It says, you never say hello.', 'There is a basket there. It says, you never say hello.'],
  ['A crab? I thought I was alone.', 'A basket? I thought I was alone.'],
  ['A big crab comes out!', 'A big basket comes out!'],
  ['Is a crab a castle?', 'Is a basket a castle?'],
  ['says the crab.', 'says the basket.'],
  ['look at the crab. Your castle', 'look at the basket. Your castle'],
  ['But the crab is still there!', 'But the basket is still there!'],
  ['The crab is the teacher.', 'The basket is the teacher.'],
  ['The crab says', 'The basket says'],
  ['The crab is still there.', 'The basket is still there.'],
  ['The crab wants to', 'The basket wants to'],
  ['The crab makes', 'The basket makes'],
  ['The crab works fast.', 'The basket works fast.'],
  ['The crab holds on.', 'The basket holds on.'],
  ['The crab comes at night to help.', 'The basket comes at night to help.'],
  ['A stone gargoyle sits on the hole with its wings closed.', 'A stone tower sits on the hole and covers it.'],
  ['It opens its claw. There are broken pieces', 'It opens its door. There are broken pieces'],
  ['keeps the snow out with one wing', 'keeps the snow out with its roof'],
  ['It is saying sorry, too. It is using its wings.', 'It is saying sorry, too. It is using its broom.'],
  ['It is as big as a dog. It has small wings.', 'It is as big as a dog. Its stone feet have little claws.'],
  ['A little stone animal sits there.', 'A little stone tower sits there.'],
  ['The stone beast', 'The stone tower'],
  ['the stone beast', 'the stone tower'],
  ['The gargoyle', 'The stone tower'],
  ['the gargoyle', 'the stone tower'],
  ['Gargoyle!', 'Tower!'],
];

export function shoreText(text: string): string {
  if (/[籃蟹繩鉗夾殼腳網木樁隻爪翅翼鬼塔石簷獸風牠撞沙後堆]/.test(text)) {
    for (const [from, to] of scenes) if (text.includes(from)) text = text.replaceAll(from, to);
  }
  if (/crab|gargoyle|stone beast|stone animal|claw|wing|legs/i.test(text)) {
    for (const [from, to] of translations) if (text.includes(from)) text = text.replaceAll(from, to);
  }
  return text;
}
