import { natureText } from './reading-nature.ts';
import { shoreText } from './reading-shore.ts';
import { trialLines } from './trials.ts';
import { gentle } from './mode.ts';

// 不靠名字推測未知對手的長相。新加入的對手先以紡車代替，待看過圖再登記。
export const familiar = new Set([
  'stone-ox','parchment-wyvern','straw-guard','cairn-hound','grain-measure','loose-page',
  'fog-bell','chest-mimic','prow-siren','hollow-armor','half-thunderbird','chained-tome',
  'lost-courier-horse','lost-courier-horse-grey','tankard-imp','windless-griffin','torn-banner',
  'bridge-colossus','beam-giant','scraped-sheep','waiting-boots','scale-sentinel','star-hound',
  'quill-harpy','tide-choir','last-footprint','pass-latch','absent-slip','door-keeper','nodding-gavel','leaning-wall',
  'decoy-duck','weathercock','boundary-stone','curl-fern','sled-deer','snow-gauge','lost-punt',
  'bell-wether','stray-chart','lone-plough','cape-watcher','blank-signpost','still-well','loose-paver',
]);
export function gentleBody(_id: string) { return 'chest-mimic-restored'; }
const words: [string,string][] = [
  ['跟不上就急得撞人','跟不上就急得團團轉'],['跳下來追人','跳下來跟著人走'],
  ['誰靠近就先撞誰','有人一靠近就往旁邊挪'],['誰擋路就撞誰','有人擋路也停不下來'],
  ['見人就敲','敲著路邊的雪'],['就滑過去硬要把他撈上船','就趕緊滑過去接他'],
  ['誰擋路就頂開','沿路叮噹響'],['看見人就蓋在他臉上，要他認','攤開來給路過的人認'],
  ['誰擋著就頂開','連院子也犁了一遍'],['硬要拉去靠岸','忙著招呼人靠岸'],
  ['拖著石圈追過來','拖著石圈跟過來'],['誰踩上來，就把誰掀倒','有人踩上來就晃來晃去'],
  ['擋住貼地滑撞','擋住貼地滑行'],['擋住靠岸猛撞','擋住靠岸的浪花'],
  ['住在舊書裡的蟲。蠹念ㄉㄨˋ','替舊書拂去灰塵的小刷子，有一根中空的刷柄。'],
  ['蹲在屋簷或門樓上的怪獸石像','立在城門邊，替行人照路的小石塔。'],
  ['「碰！」木門整扇飛了出來，一頭石頭做的大牛衝上大街。','木門嘎吱一響，一頭石頭做的大牛踏上了大街。'],
  ['錫杯怪','小錫杯'],['書要咬人時','大書快闔上時'],
  ['石牛衝得太快。擋住衝撞','石磨越轉越快。擋住石磨快轉'],
  ['騎士突刺時露出稻草','騎士揮旗時露出稻草'],
  ['盔甲舉劍時，胸前露出空隙。牠蓄力或劈下時','盔甲敬禮時，胸前露出空隙。牠蓄力或行禮時'],
  ['石堆犬一口氣衝下山','石堆犬一口氣跑下山'],['牠每次衝完','牠每次跑完'],
  ['雷鳥先閃光才打雷','雷鳥先展翅才打雷'],['擋住旋牌衝撞','擋住旋牌翻轉'],
  ['戰旗大喊一聲以後','戰旗點完名以後'],
  ['牠怕橋掉下來，橫掃以前要先把橋扛穩。蓄力那題答對，橫掃只剩六成力氣','牠要先把橋扛穩，才接得上兩岸。蓄力那題答對，合橋只剩六成力氣'],
  ['石像鬼撲下後要爬回屋簷','石塔放完大招，城門就會打開'],
  ['書蠹吞字時肚子會亮','書刷掃過書頁時，刷毛會亮'],
  ['牠在城門上蹲了三百年','牠在這裡站了三百年'],
  ['石像鬼收起翅膀，蹲回屋簷上。牠想起自己要守什麼了，還往旁邊移了一步，讓你走過去。','石塔上的燈亮了。牠想起自己要守的是哪扇門，替你把門打開。'],
  ['連自己都縫進網子裡了，誰靠近牠就夾誰','連提把都纏住了'],
  ['補網蟹把木梭遞給你，用鉗子指一指漁網的角落','一把木梭從補網籃裡滑出來，落在漁網的一角'],
  ['牠是書庫裡的蟲，本來只吃書上的灰塵，替大家把書打掃乾淨。現在牠忘了自己該吃什麼，把字也吃進肚子裡了。','書庫裡有一把小刷子，專門掃去書上的灰塵。今天牠一刷，連字也跟著不見了。'],
  ['肚子裡的字全部飛回書上。書蠹打了一個小小的嗝，趴在闔起來的書上睡著了。','小刷子抖了抖，字全落回原來的地方。牠靠著書背睡著了。'],
  ['追著舊燈的船燈蛾','忘了燈語的船燈'],['牠的翅膀一格亮、一格暗','牠的燈罩一格亮、一格暗'],
  ['大蛾停在燈座旁邊，翅膀上的格子','船燈停在岸邊，燈罩上的格子'],
  // 四年級〈大蛾請假的那一晚〉：請假的是忘了燈語後來上班的那盞船燈
  ['大蛾的觸角','小船燈的提把'],['大蛾翅膀上的','小船燈罩子上的'],['大蛾停在最高的那顆石頭上。牠的翅膀整個打開','小船燈停在最高的那顆石頭上。牠的燈罩整個打開'],
  ['有一隻蛾','有一盞小船燈'],['畫一隻蛾','畫一盞小船燈'],['大蛾','小船燈'],['The moth is not here.','The little boat lamp is not here.'],
  ['spiders','geckos'],
  ['空盔甲','守候的盔甲'],['寶箱怪','老寶箱'],['酒杯小妖','小酒杯'],
  ['石像鬼','守門石塔'],['墨漬鬼影','墨水瓶'],['補網蟹','補網籃'],['吃字的書蠹','把字掃走的書刷'],
  ['書蠹','書刷'],['船燈蛾','船燈'],['水蛇','河鯉'],['藤壺騎士','潮汐騎士'],
  ['結了一張小小的蜘蛛網','牽著一根細絲'],['一張小小的蜘蛛網，蜘蛛就坐在正中央','一根細絲，上面掛著一點鹽'],
  ['蜘蛛網沒有破','細絲沒有斷'],['槳上結著蜘蛛網','兩支槳之間還牽著細絲'],
  ['我以為是蜘蛛','我以為是多出來的線'],['像一隻踩到線的蜘蛛','像一團打結的線'],
  ['都結了蜘蛛網','都積了灰'],['結了蜘蛛網','積了灰'],['都有蜘蛛網了','都積了一層灰了'],
  ['茶樹上的小蜘蛛','茶樹上的小幫手'],['看到小蜘蛛','看到這些小幫手'],['捕食小綠葉蟬的蜘蛛','捕食小綠葉蟬的天敵'],
  ['a spider that has walked over the thread','a tangle of thread'],['a spider web','a fine thread'],['have spider webs','are dusty'],
  // 四年級〈達克門口最小的靴子〉〈小龍要養一朵雲〉
  ['住了一隻蜘蛛！很大！有毛！','住了一隻壁虎！很大！眼睛很圓！'],['A big spider lives in there! It has hair!','A big gecko lives in there! It has big eyes!'],['Where is the spider?','Where is the gecko?'],['There is no spider.','There is no gecko.'],
  ['結在鈴鐺旁邊的那張蜘蛛網最奇怪','掛在鈴鐺旁邊的那片細絲最奇怪'],["a spider's web",'a net of fine thread'],['蜘蛛沒有追，也沒有罐子。為什麼它的網子','細絲沒有追，也沒有罐子。為什麼它'],['蜘蛛網黏黏的','細絲黏黏的'],['頭上頂著一片蜘蛛網','頭上頂著一團灰塵'],
  ['蜘蛛網','細絲'],['蛛網','細絲'],['蜘蛛','壁虎'],['蛛絲','細線'],
];
export function gentleText(text: string): string {
  if (!gentle()) return text;
  const line = trialLines.get(text);
  if (line) return line;
  text = shoreText(natureText(text));
  for (const [from,to] of words) if (text.includes(from)) text = text.replaceAll(from,to);
  return text.replace(/蛛/g,'紡車');
}
export function gentleName(id: string, name: string) {
  if (!gentle()) return name;
  if (/蛛|spider|arachnid|tarantula/i.test(id+' '+name)) return '紡車';
  return gentleText(name);
}

// 僅替換預告文字。預告的時機、傷害、破綻及出題仍由 duel 決定。
const moves: Record<string,readonly [string,string,string]> = {
  'decoy-duck':['點頭','低頭划水','貼地滑行'],
  'weathercock':['拍翅膀','迎風轉身','順風旋轉'],
  'boundary-stone':['挪一步','搖一搖','翻起泥土'],
  'curl-fern':['搖葉子','捲成一團','彈開葉子'],
  'sled-deer':['踏雪','拉緊繩子','雪橇滑過'],
  'snow-gauge':['輕敲雪地','彎下腰','抖落積雪'],
  'lost-punt':['輕拍浪花','收起船板','靠岸的浪花'],
  'bell-wether':['踏步','低頭搖鈴','鈴聲過山'],
  'stray-chart':['紙角翻飛','捲起海圖','海圖攤開'],
  'lone-plough':['鬆土','抬起犁柄','犁到田頭'],
  'cape-watcher':['墊腳看海','招手','海鳥齊飛'],
  'blank-signpost':['指路','張開雙手','轉一大圈'],
  'still-well':['水滴聲','豎耳聽','回聲不斷'],
  'loose-paver':['踏水','搖搖晃晃','石頭排隊'],
  'stone-ox':['踏步','低頭刨地','石磨快轉'],
  'parchment-wyvern':['紙翼搧風','盤旋升空','貼地滑翔'],
  'straw-guard':['踏步','舉旗','揮旗'],
  'cairn-hound':['抬起前腳','抖落碎石','跑下山坡'],
  'grain-measure':['搖動鐵箍','越轉越快','倒出麥粒'],
  'loose-page':['紙頁翻飛','書頁聚攏','群頁飛舞'],
  'fog-bell':['輕敲銅鐘','吸進濃霧','鐘聲回盪'],
  'old-treant':['搖動樹枝','根鬚入土','新葉齊發'],
  'prow-siren':['拍起浪花','深吸一口氣','領航之歌'],
  'hollow-armor':['踏步','立正','騎士行禮'],
  'half-thunderbird':['振翅','展開雙翼','雷聲過山'],
  'lost-courier-horse':['原地踏步','繞圈','旋牌翻轉'],
  'tankard-imp':['碰杯','搖搖晃晃','三杯齊倒'],
  'windless-griffin':['撥動青草','張翼等風','乘風滑翔'],
  'torn-banner':['輕搖旗桿','旗面鼓起','全隊點名'],
  'bridge-colossus':['搖動石橋','扛穩橋面','合橋'],
  'beam-giant':['敲敲石柱','扛起橫梁','礦燈齊亮'],
  'scraped-sheep':['蹭蹭羊毛','氣鼓鼓','滾成一團'],
  'waiting-boots':['輕踏鞋跟','原地踏步','急急趕路'],
  'scale-sentinel':['搖動秤盤','兩盤齊沉','砝碼歸位'],
  'star-hound':['抬起前腳','抬頭認星','追著流星跑'],
  'quill-harpy':['揮筆','蘸滿濃墨','寫滿整頁'],
  'tide-choir':['浪聲拍岸','一起吸氣','滿潮和聲'],
  'last-footprint':['輕踏鞋跟','來回踱步','急行千里'],
  'pass-latch':['搖動鐵環','扣緊兩頭','門閂落定'],
  'absent-slip':['翻動紙張','舉起大印','滿天從缺'],
  'door-keeper':['輕敲門板','門縫透光','大門敞開'],
  'nodding-gavel':['輕敲三下','高高舉起','一槌定案'],
  'leaning-wall':['輕推磚角','排好磚塊','磚牆移位'],
  'gate-gargoyle':['石門一推','點亮塔燈','城門大開'],
  'bookworm':['輕掃書頁','刷毛亮起','落字如雨'],
  'net-crab':['木梭一彈','收緊漁網','撒開漁網'],
  'lamp-moth':['搖動燈罩','亮起燈火','照亮碼頭'],
  'chest-mimic':['輕碰箱蓋','轉動鑰匙','箱蓋彈開'],
  'ink-wraith':['揮毫','蘸滿墨水','潑墨成夜'],
  'river-serpent':['魚尾拍水','逆流而上','乾河起浪'],
  'barnacle-knight':['舉盾向前','盔中湧水','大潮推進'],
  'chained-tome':['書頁拍擊','鎖鏈繃直','大書闔上'],
};
export function shownMoves(id: string, original: {attack:string; charge:string; heavy:string}) {
  if (!gentle()) return original;
  const custom = moves[id];
  if (custom) return {attack:custom[0],charge:custom[1],heavy:custom[2]};
  if (!familiar.has(id)) return {attack:'輕輕一推',charge:'轉動紡輪',heavy:'彩線飛舞'};
  return original;
}
