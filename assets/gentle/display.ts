import { gentle } from './mode.ts';

// 不靠名字推測未知對手的長相。新加入的對手先以紡車代替，待看過圖再登記。
export const familiar = new Set([
  'stone-ox','parchment-wyvern','straw-guard','cairn-hound','grain-measure','loose-page',
  'fog-bell','chest-mimic','prow-siren','hollow-armor','half-thunderbird','chained-tome',
  'lost-courier-horse','lost-courier-horse-grey','tankard-imp','windless-griffin','torn-banner',
  'bridge-colossus','beam-giant','scraped-sheep','waiting-boots','scale-sentinel','star-hound',
  'quill-harpy','tide-choir','last-footprint','pass-latch','absent-slip','door-keeper','nodding-gavel','leaning-wall',
]);
export function gentleBody(_id: string) { return 'chest-mimic-restored'; }
const words: [string,string][] = [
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
  ['空盔甲','守候的盔甲'],['寶箱怪','老寶箱'],['酒杯小妖','小酒杯'],
  ['石像鬼','守門石塔'],['墨漬鬼影','墨水瓶'],['補網蟹','補網籃'],['吃字的書蠹','把字掃走的書刷'],
  ['書蠹','書刷'],['船燈蛾','船燈'],['水蛇','河鯉'],['藤壺騎士','潮汐騎士'],
  ['結了一張小小的蜘蛛網','牽著一根細絲'],['一張小小的蜘蛛網，蜘蛛就坐在正中央','一根細絲，上頭掛著一點鹽'],
  ['蜘蛛網沒有破','細絲沒有斷'],['槳上結著蜘蛛網','兩支槳之間還牽著細絲'],
  ['我以為是蜘蛛','我以為是多出來的線'],['像一隻踩到線的蜘蛛','像一團打結的線'],
  ['都結了蜘蛛網','都積了灰'],['結了蜘蛛網','積了灰'],['都有蜘蛛網了','都積了一層灰了'],
  ['茶樹上的小蜘蛛','茶樹上的小幫手'],['看到小蜘蛛','看到這些小幫手'],['捕食小綠葉蟬的蜘蛛','捕食小綠葉蟬的天敵'],
  ['a spider that has walked over the thread','a tangle of thread'],['a spider web','a fine thread'],['have spider webs','are dusty'],
  ['蜘蛛網','細絲'],['蛛網','細絲'],['蜘蛛','壁虎'],['蛛絲','細線'],
];
export function gentleText(text: string): string {
  if (!gentle()) return text;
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
