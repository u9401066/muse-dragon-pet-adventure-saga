import type { Zone } from '../../../src/content/schema.ts';
import type { SaveData } from '../../../src/save/types.ts';

type Progress = Pick<SaveData['progress'], 'story' | 'flags'>;
export const icons = ['bread','soup','light','bell','rope','grain','letters','book','sign','stones','boots','birds'] as const;
type Icon = typeof icons[number];
type Result = readonly [Icon, string];
type Rule = {
  id: string; from: string; to: string; object: string;
  endings: Record<string, Result>;
  after?: string;
};

// 文案初稿供 Claude 校訂。回程須先親眼見到去程，且沿用同一次選擇。
export const routes: Rule[] = [
  { id:'count', from:'ch-g3-millstone-wall', to:'three-lamps-harbor', object:'crates', endings:{
    'seventy-six':['grain','石磨鎮來的麥袋上，縫了七十六針。最後一針，用的是紅線。'],
    'fourth-count':['book','貨單上，三行數字都劃掉了。第四行旁邊，兩個人一起蓋了手印。'],
  }},
  { id:'bowl', from:'ch-g3-harbor-bowl', to:'millstone', object:'count-desk', endings:{
    'lamp-at-door':['light','從港邊捎來的燈掛在屋簷下。燈底下，第四個碗還空著。'],
    'dinner-at-pier':['bell','桌腳旁邊多了一個船鐘。港邊開飯的時候敲一下，鎮上的人也跟著敲。'],
  }},
  { id:'road', from:'ch-g3-missing-sign', to:'chime-watch', object:'post-stone', endings:{
    'sixth-sign':['sign','旅店寄來第六支路標的拓本。哨兵照著它，刻了一支指回旅店的。'],
    'sign-by-window':['letters','窗邊木牌上的字，被人抄在紙上，一路帶上了山。'],
  }},
  { id:'chime', from:'ch-g3-eleventh-chime', to:'crossroads-inn', object:'post', endings:{
    'tap-for-eleven':['bell','趕車人學了哨塔的規矩。數到十一，就用指節輕輕敲車鈴。'],
    'cup-and-note':['letters','有人把哨塔的紙條抄了一份，也用倒扣的杯子壓著。'],
  }},
  { id:'guest', from:'ch-g3-never-out', to:'everlight', object:'city-well', endings:{
    'tea-first':['light','城門換了夜班，爐火還留著。東境來的人說，水要一直燒著。'],
    'griffin-first':['grain','一袋麥子旁，多了一大盤肉。東境送來的名冊上，獅鷲也算一個。'],
  }},
  { id:'share', from:'q3-eight-homes', to:'crossroads-inn', object:'window-bench', endings:{
    'count-them-in':['bread','石磨鎮送來的餅，連今晚還沒到的客人也算進去了。'],
    'just-knocking':['boots','窗下有一排沾著麥粉的腳印。送餅的人一間一間敲門，先問問看。'],
  }},
  { id:'return-basket', after:'share', from:'q3-eight-homes', to:'millstone', object:'thomas', endings:{
    'count-them-in':['letters','昨晚最後來的客人吃到了餅。你看，他在籃底寫了自己的名字。'],
    'just-knocking':['bread','剛才有人敲門。我開門一看，旅店把籃子送回來了，裝滿了熱餅！'],
  }},
  { id:'level', from:'m3-stone-measure', to:'seven-wells', object:'ore-cart', endings:{
    'small-three':['stones','車板上有人用粉筆畫了石磨鎮的石斗，旁邊寫著：「裝滿了，要刮平。」推車的人每一車都照著做。'],
  }},
  { id:'fourth', from:'q3-fourth-bell', to:'east-post', object:'stone-table', endings:{
    'bell-soup':['soup','第四聲鐘響的時候，哨兵也學港邊的人，替繞遠路的人留了一碗。'],
    'bell-barrels':['rope','從港口運來的紅桶都到了。這捆繩子，剛好打了六個結。'],
  }},
  { id:'horse', from:'q3-first-errand', to:'three-lamps-harbor', object:'hank', endings:{
    'say-the-place':['letters','我才喊了聲「岔路旅店」，那匹馬就叼著回信跑了！'],
    'knows-the-road':['boots','我還在穿鞋，送信的馬已經自己找到了回旅店的路。'],
  }},
  { id:'ribbon', from:'m3-eleventh-ring', to:'east-post', object:'post-flag', endings:{
    'ribbon-cut':['bell','旗桿上也掛了響亮的銅鈴，鈴舌上的布剪得乾乾淨淨。'],
    'ribbon-untied':['rope','有人照哨塔捎來的法子，解開五圈布。整條都還好好的。'],
    'ribbon-loosened':['birds','旗旁的小鈴裹了兩圈布。風來了，枝頭的麻雀還睡著。'],
  }},
  { id:'edge', from:'m3-four-small-things', to:'everlight', object:'bell', endings:{
    'edge-sign':['sign','早課鐘下，立著一塊從東境帶回來的木牌。「這裡，本來有名字。」'],
    'edge-bell':['bell','大鐘停了，還有一聲細細的響。那是從東境來的小鈴。'],
  }},
  { id:'fog-bell', from:'m3-lamps-by-turns', to:'evening-bell', object:'ship-bell', endings:{
    'ring-first':['sign','三燈港的船捎來一塊木片，照你刻的那一塊再刻一次：「起霧，先敲鐘。」就掛在晚鐘旁邊。'],
    'who-sees-rings':['bell','晚鐘號也學了三燈港的規矩。誰先看見起霧，誰就去敲鐘，不用等人來叫。'],
  }},
  { id:'way', from:'ch-g3-missing-sign', to:'parchment-mill', object:'mill-sign', endings:{
    'sixth-sign':['sign','柱子上多了一行字：「不會走，先問一聲。」趕驢的人說，是跟岔路旅店的路標學的。'],
    'sign-by-window':['letters','木牌下面多了一塊空木片，旁邊擺著四根釘子。趕驢的人說，旅店窗邊也有一塊，在等人寫字。'],
  }},
  { id:'shells', from:'ch-g4-grass-boat', to:'cloud-pasture', object:'trough', endings:{
    'twenty-strokes':['stones','木槽旁邊多了一小籃河蚌殼，是從舊渡口撿回來的。籃子上寫著：「給羊聞一聞，牠們說不定認得。」'],
  }},
  { id:'oiled', from:'m4-extra-boots', to:'old-ferry', object:'soldier-fire', endings:{
    'boots-oiled':['boots','火堆旁邊多了一雙舊靴子，剛上過油，鞋帶是新的。雲上牧場託車子送來的，說給腳溼的人穿。'],
  }},
  { id:'cuts', from:'ch-g5-silent-granary', to:'thunder-cliff', object:'cliff-seat', endings:{
    'five-cuts':['grain','穀窖送上山的糧袋，封口別著一片木頭。摸得到五道刀痕。'],
    'cold-soup':['soup','送糧人把湯盅裹了三層羊毛。這一次，爬到崖上還冒著熱氣。'],
  }},
  { id:'store', from:'ch-g5-silent-granary', to:'north-store', object:'measure-stand', endings:{
    'five-cuts':['grain','量糧的斗旁邊多了一根木棍，刻著五道刀痕。送空糧袋下山的人說，照山上那張椅子刻的。'],
    'cold-soup':['soup','有人把山上帶下來的湯放在石臺上。底下壓著一張紙：「涼了也要喝。」'],
  }},
  { id:'slip', from:'ch-g5-cliff-line', to:'silent-granary', object:'door-book', endings:{
    'empty-box':['book','崖上的天氣抄進了倉門簿。看不準的那一天，框還空著。'],
    'eleventh-slip':['letters','從雷痕崖寄下來的第十一張紙，夾在今天的糧單裡。'],
  }},
  { id:'words', from:'ch-g5-missing-word', to:'turnback-reef', object:'west-lamp', endings:{
    'held-lamp':['light','書庫送來一盞提燈。燈柄磨亮了，夜裡有人提著它走到礁石邊。'],
    'waste-basket':['book','燈下的小冊子，用書庫字紙簍裡撿回的紙縫成。背面寫滿了漲潮和退潮的時間。'],
  }},
  { id:'tide', from:'ch-g5-low-tide', to:'sealed-library', object:'reading-tree', endings:{
    'sat-all-night':['light','礁邊人送來一盞長明燈。樹下有人讀了一夜，天亮才把書闔上。'],
    'read-it-to-me':['birds','有人把礁邊的故事念出聲。第二天，連麻雀也飛回這根枝頭等著聽。'],
  }},
  { id:'river', from:'ch-g5-river-moved', to:'turnback-reef', object:'stop-boat', endings:{
    'ten-years-only':['sign','渡船旁照東橋的樣子立了牌子。十年之後，得再看一次水路。'],
    'ask-the-riverside':['stones','東橋來的工匠沿岸問了一圈。每問到一處暗礁，就添一顆石頭。'],
  }},
  { id:'cat-seat', from:'m4-white-line', to:'tide-tower', object:'small-boat', endings:{
    'next-boat':['rope','船頭多了一塊小墊子，上面黏著貓毛。蒂莉說，晚鐘號的船來過一趟，貓坐了一個位子，誰也沒有趕牠。'],
    'cat-waits':['rope','船頭多了一塊小墊子。蒂莉聽說有一隻貓在岸上等過一趟，就先替牠留好位子。'],
  }},
  { id:'riverside', from:'ch-g5-river-moved', to:'road-tower', object:'rest-well', endings:{
    'ten-years-only':['letters','井邊釘著一張去回頭礁的小圖，角落寫著：「最多用十年。」有人在下面記了今年的年份。'],
    'ask-the-riverside':['letters','井邊釘著一張去回頭礁的小圖，角落寫著：「先問河邊的人。」紙邊被很多手摸得起毛。'],
  }},
  { id:'ladles', from:'q5-three-ladles', to:'east-bridge', object:'dry-ferry', endings:{
    'fifteen-lines':['book','渡口也用了穀窖的分湯簿。數到第十五行，墨跡還亮著。'],
    'ask-first':['soup','從穀窖來的人放下湯杓。輪到誰，就先問他今天餓不餓。'],
  }},
  { id:'dog', from:'q5-king-retires', to:'turnback-reef', object:'old-dog', endings:{
    'rule-crossed':['letters','國王的規矩傳到了海邊。第三條劃掉了，老狗在紙上睡得正熟。'],
    'rule-answered':['boots','老狗身邊多了一雙小靴子。崖上有人接班，礁邊也有了。'],
  }},
  { id:'card', from:'q5-dragon-card', to:'everlight', object:'board', endings:{
    'honest-form':['book','書庫送來新的借書單。第九欄，有個孩子老老實實填了「會」。'],
    'new-question':['letters','布告板上貼了書庫的新問題。「你打算怎麼小心？」底下畫了一雙洗乾淨的手。'],
  }},
  { id:'write', from:'q5-dragon-writes', to:'thunder-cliff', object:'forecast-board', endings:{
    'kept-close':['letters','記天氣的人學了書庫的法子，替同伴收好那張差點吹走的紙。'],
    'twelve-sheets':['book','十二張紙釘在一起。漏記的那一天，照書庫的約定，誰也沒補。'],
  }},
  { id:'rest', from:'m5-still-holding', to:'silent-granary', object:'keeper-seat', endings:{
    'all-twelve-read':['letters','東橋寄來十二條告示的抄本。讀完最後一條，看門人便靠在石墩上睡著了。'],
    'soup-first':['soup','從東橋送來的湯喝完了。空碗旁，看門人的手終於鬆開了。'],
  }},
  { id:'back-to-bridge', after:'rest', from:'m5-still-holding', to:'east-bridge', object:'board-lantern', endings:{
    'all-twelve-read':['birds','穀窖的回信只有一句。「他也睡著了。」麻雀把信角踩出兩朵小花。'],
    'soup-first':['grain','穀窖回送了一袋麥子。橋邊的鍋子咕嘟咕嘟，又能多煮一鍋了。'],
  }},
  { id:'winter', from:'m5-same-winter', to:'everlight', object:'bran', endings:{
    'what-happened-next':['book','你問後來呢？這本簿子每天都多一行。今天這行，留給你。'],
    'one-more-bowl':['soup','長桌邊多擺一個碗，是那年冬天學來的。你看，今天又有人坐下了。'],
  }},
  { id:'stand', from:'m5-why-not-grab', to:'scale-tower', object:'queue-rope', endings:{
    'where-to-stand':['letters','繩子上夾著穀窖寄來的紙：兩千個人，要站在哪裡看？底下留了一大塊空白，等人來寫。'],
    'not-the-keys':['grain','穀窖把帳本抄了一份，掛在繩子上。最後一行寫著：鑰匙還在他身上，記得問他。'],
  }},
  { id:'under-door', from:'m5-is-there-wind', to:'star-tower', object:'letter-box', endings:{
    'paper-under-door':['letters','你去年沒有投進木箱，直接把紙推進了門縫。她撿起來了，現在拿它當書籤。'],
    'question-in-the-book':['book','你去年的問題沒有投進木箱，是夾在席恩的抄本裡。她讀到了，現在拿它當書籤。'],
  }},
  { id:'long-dark', from:'m5-how-long-dark', to:'greyford', object:'lamp-tower', endings:{
    'signed-his-name':['light','燈臺門邊釘著哈維船長寫的紙：「I counted seven.」我數到七。下面有一行新的字：「我在岸上，也數到七。尼可。」'],
    'count-it-yourself':['light','回頭礁那張紙抄了一份，釘在燈臺門邊。No 的後面有七個點，每一個都被人用手指按過。'],
   }},
  { id:'high-window', from:'m5-window-room', to:'book-tower', object:'oak-gap', endings:{
    'he-will-wait':['light','從石頭上看過去，最上面那扇窗開著一條縫。去年他說，窗子會一直開著。'],
    'said-i-wanted-to':['letters','石頭底下壓著一張紙，字很整齊，是賽勒斯寫的。「從這裡看窗子，看得最清楚。」'],
  }},
  { id:'last-soup', from:'q5-three-ladles', to:'tower-square', object:'soup-line', endings:{
    'fifteen-lines':['soup','鍋子旁邊貼著胡戈那十五行規矩。今天人多，前面十四行都來不及看，蘿絲用炭筆圈了最後一行：「看他還回來的碗。」'],
    'ask-first':['soup','十個拿湯勺的人，都先問一句：「今天餓不餓？」這一句是胡戈教的，從穀窖一路傳到塔門口。'],
  }},
  { id:'nineteen-marks', from:'m6-question-day', to:'everlight-tower', object:'east-lookout', endings:{
    'nineteen-months':['book','梯子旁邊的牆上，有人用粉筆畫了十九條線，過一個月就擦掉一條。底下寫著：「手指不夠數，畫在這裡。」'],
  }},
  { id:'one-more-place', from:'m6-beside-the-gate', to:'pear-pass', object:'cook-pot', endings:{
    'beside-the-gate':['soup','長桌邊多擺了一個新碗，碗底有一條很小的紅線。媽媽託補給車送來的，指名要給希爾薇。'],
  }},
  { id:'left-side', from:'m6-thirty-nine', to:'late-pear', object:'pear-stand', endings:{
    'thirty-nine':['boots','攤子左邊空著一塊。雅各說，他擺桌子都這樣擺，要讓隔壁過路。他看看隔壁那扇門，又把桌子挪開一點。'],
  }},
];

export type Echo = { flag: string; object: string; icon: Icon; text: string; read: boolean };
export function echoes(z: Zone, p: Progress): Echo[] {
  if (!p.story[z.story]?.ending) return [];
  const result: Echo[] = [];
  for (const r of routes) {
    if (r.to !== z.id) continue;
    const ending = p.story[r.from]?.ending;
    if (!ending || (r.after && !p.flags.includes('echo:'+r.after+':'+ending))) continue;
    const choice = Object.hasOwn(r.endings, ending) && r.endings[ending];
    if (!choice || !z.objects.some(o => o.id === r.object && o.talk)) continue;
    const flag = 'echo:'+r.id+':'+ending;
    result.push({flag, object:r.object, icon:choice[0], text:choice[1], read:p.flags.includes(flag)});
  }
  return result;
}

// 只替換畫面上的外觀。任務完成清單無法區分同一幕的不同結局，直接讀取已存下的結局。
function facades(z: Zone, p: Progress): Zone['objects'] {
  if (z.id !== 'chime-watch' && z.id !== 'east-bridge') return z.objects;
  const bell = p.story['m3-eleventh-ring']?.ending;
  const sign = p.story['q5-three-inn-signs']?.ending;
  const variant = z.id === 'chime-watch'
    ? bell === 'ribbon-loosened' ? 'soft' : bell === 'ribbon-cut' || bell === 'ribbon-untied' ? 'free' : null
    : sign === 'sign-turned-over' ? 'turned' : null;
  if (!variant) return z.objects;
  const id = z.id === 'chime-watch' ? 'watch-tower' : 'bridge-inn';
  return z.objects.map(o => o.id === id ? { ...o, sprite: `detail-${id}-${variant}` } : o);
}

export const remember = (z: Zone, p: Progress) => ({ ...z, objects: facades(z,p), traces: echoes(z,p) });
