import { PER_METER } from '../scale.ts';
import a from './villager-apron.webp';
import as from './villager-apron-side.webp';
import ab from './villager-apron-back.webp';
import f from './villager-flax.webp';
import fs from './villager-flax-side.webp';
import fb from './villager-flax-back.webp';
import i from './villager-indigo.webp';
import is from './villager-indigo-side.webp';
import ib from './villager-indigo-back.webp';
import o from './villager-ochre.webp';
import os from './villager-ochre-side.webp';
import ob from './villager-ochre-back.webp';
import wool from '../prop-sheep-gray.webp';
import type { ZoneObject } from '../../../src/content/schema.ts';

// 戴帽子的旅人只露背影。獨立登記後，對話時轉身也不會露出正臉。
export const neighbours = {
  apron: [a,as,ab], flax: [f,fs,fb], indigo: [i,is,ib], ochre: [o,os,ob], ewe: [wool], traveller: [ib],
} as const;

// 同一人物在不同鎮沿用同一套衣著。此表只處理尚未畫專屬立牌的配角。
const cast: Record<string,string> = {
  伊達阿嬤:'granny-wa', 歐珀:'granny-ink', 看鍋婆婆:'wind-granny', 披著毛線披肩的太太:'granny-wa',
  哈爾:'dugan', 赫姆:'ewan', 老狗:'king-dog', 埃德:'ruben', 拉斯:'indigo', 尼可:'flax',
  多姆:'barney', 愛爾莎:'apron', 露西:'luca', 老漁夫:'old-fisher', 海瑟:'apron',
  佩里:'window-boy', 佩格:'apron', 歐黛:'marin', 裴兒:'ochre', 奧托:'indigo',
  皮亞:'apron', 里歐:'flax', 尤安:'bill', 艾文:'anno', 莉茲:'emma', 送命令的騎士:'torben',
  維達:'flory', 洗衣服的太太:'pena', 煮湯的太太:'bess', 羅恩:'barlow',
  佛列:'hunt', 珂拉:'apprentice', 奧斯卡:'barney', 提燈的人:'barney', 紙坊師傅:'ewan',
  扛木頭的船工:'bruno', 趕柴車的叔叔:'barlow', 喝茶的人:'percy', 等路的人:'percy',
  莉絲:'peggy', 康拉的媽媽:'mona', 小蘆:'pearl', 補衣服的女人:'pearl', 小水手:'window-boy',
  牧場的男孩:'bill', 路過的女人:'mona', 約恩:'old-courier', 圈長們:'granny-wa',
  來聽消息的人:'pearl', 羅倫:'torben', 六口人家的爸爸:'barney',
  唱歌的女孩:'ochre', 排隊的小女孩:'braid-girl', 綁辮子的女孩:'braid-girl',
  牧場的大嬸:'apron', 撿羊毛的女孩:'ochre', 來玩的牧場孩子:'braid-girl',
  趕車的大叔:'barlow', 第十七圈的圈長:'hunt', 第六十二圈的圈長:'mona', 第六十三圈的圈長:'ewan', 米羅:'bruno', 磨刀的蓓塔:'emma', 阿福的太太:'pena', 戴草帽的老先生:'old-fisher', 佩格揹來的老婆婆:'granny-ink',
  杜克:'ferryman', 席妮:'pena', 戴夫:'barlow', 凱雅:'emma', 新來的燒水工:'barlow', 做起司的一家:'bess', 守路的人:'hunter', 戴帽子的人:'traveller', 伙房的大嬸:'bess', 送紙來的阿姨:'apron',
  戴皮帽的人:'hunt', 守牌子的人:'flax',
  康妮:'mona', 伍德:'percy', 卡斯帕:'dugan', 法蘭:'old-courier', 羅莎:'braid-girl', 騎驢子的醫生:'traveller', 木匠:'ewan', 送牛奶的阿嬤:'granny-wa', 桃麗:'tilda',
  芙洛阿嬤:'granny-wa', 羅比:'window-boy', 艾佛:'dugan', 席格:'barlow', 餵雞的小貴:'toby', 蓋文:'ewan', 安妮:'braid-girl', 安琪:'braid-girl', 莎莉:'pena', 迷路的人:'percy', 培恩:'percy', 諾恩:'traveller', 葛萊:'hunt', 奧利:'nida', 鋪路的大鬍子:'bigg', 吉博:'bigg', 洛倫:'flax', 路克:'cobbler', 波莉:'emma', 傑普:'shipwright',
  // 長明城三個城區的新人物，專屬立牌還沒畫好以前先借這些（docs/npc-list.md）
  寶琳:'emma', 南恩:'bess', 提姆:'bill', 戈登:'old-fisher', 漢森:'dugan', 柏妮:'apron', 蓓絲:'granny-wa', 尤金:'barlow', 諾兒:'braid-girl',
  魯夫:'old-courier', 海倫:'marin', 妮爾:'ochre', 裘蒂:'mona', 柏德:'ferryman', 貝蒂:'pena', 傑可:'window-boy',
  伯恩:'barlow', 埃德的新幫手:'dugan', 培登:'dugan', 提默:'danny', 歐利:'danny', 米米:'braid-girl', 皮恩:'old-fisher', 嘉黛:'emma',
  葛楚:'emma', 黛娜:'marin', 葛雅阿嬤:'granny-ink', 丹尼的太太:'pena', 海妮:'mona', 尼諾:'window-boy', 老漁夫的太太:'bess',
  奧拉夫:'dugan', 奈達:'pena', 班吉:'bill', 畢利:'bill', 跳地圖的孩子:'window-boy',
  // 登記了自己的代號，專屬立牌還沒畫好。原本借 clerk、shepherd 的樣子，性別對不上的換成對得上的
  潮塔的採買:'torben', 喬安:'peggy', 諾頓:'ewan', 趕驢的人:'hunt', 補靴子的老兵:'old-courier',
};
const role: Record<string,string> = {
  man:'flax', woman:'apron', elder:'indigo', sailor:'shipwright', girl:'ochre', boy:'bill',
  smith:'cobbler', messenger:'apprentice', copyist:'apprentice', hunter:'hunter',
  sheepdog:'king-dog', sheep:'ewe', innkeeper:'innkeeper', shipwright:'shipwright',
};
export function neighbour(o: ZoneObject) {
  const original = o.sprite.split('|')[0]!;
  if (o.kind !== 'npc' || /-(blank|restored)$/.test(original)) return;
  const id = cast[o.name] ?? role[original];
  if (id) return 'npc-' + id;
}

// 暫借立牌的正面實際圖高，去除透明留白後以原畫像素計。只在對應借圖仍有效時換算。
const pixels: Readonly<Record<string,number>> = {
  apron:210, flax:222, indigo:214, ochre:168, 'granny-wa':189, 'granny-ink':195,
  'wind-granny':192, dugan:234, marin:211, 'old-courier':212, ruben:220, barney:212,
  luca:202, 'old-fisher':212, 'window-boy':174, bill:177, anno:227, emma:209,
  torben:224, flory:209, pena:207, bess:207, barlow:225, hunt:225,
  apprentice:192, ewan:218, bruno:225, percy:221, peggy:207, mona:207,
  pearl:207, 'braid-girl':166, ferryman:218, hunter:220, shipwright:211, cobbler:154,
  innkeeper:218,
};
const metres: Readonly<Record<string,number>> = {
  伙房的大嬸:1.60, 老水手:1.68, 練字的老先生:1.76, 路過的女人:1.72,
  提水的小學徒:1.3, 送紙來的阿姨:1.65, 掃落葉的老先生:1.62, 艾咪:1.52, 維達:1.6, 牧場的大嬸:1.61,
  撿羊毛的女孩:1.31, 韋德:1.75, 哈爾:1.76, 羅恩:1.68, 席拉:1.66, 愛爾莎:1.72,
  伊達阿嬤:1.48, 琪拉:1.24, 佛列:1.88, 哥文:1.64, 尤安:1.32, 尤安的母親:1.74,
  多姆:1.72, 補衣服的女人:1.67, 萊諾:1.76, 莉茲:1.62, 卡洛:1.66, 尼可:1.76,
  拉斯:1.74, 喝茶的人:1.74, 奧托:1.6, 來聽消息的人:1.6, 埃德:1.73, 葛瑞:1.67,
  佩格:1.7, 珂拉:1.56, 約恩:1.68, 莉絲:1.58, 皮亞:1.63, 雅各:1.66,
  歐珀:1.54, 露西:1.63, 裴兒:1.24, 路易:1.92, 歐黛:1.68, 來玩的牧場孩子:1.2,
  海瑟:1.65, 紙坊師傅:1.72, 守路的人:1.77, 洗衣服的太太:1.57, 踩石頭的女孩:1.35, 送命令的騎士:1.75,
  趕車的大叔:1.7, 第十七圈的圈長:1.74, 第六十二圈的圈長:1.75,
  扛空袋子的叔叔:1.76, 排隊的小女孩:1.18, 煮湯的太太:1.6, 羅倫:1.82, 赫姆:1.66, 艾文:1.72,
  六口人家的爸爸:1.78, 數井的女孩:1.18, 米菈的媽媽:1.62, 趕柴車的叔叔:1.74, 賣熱栗子的女孩:1.36, 披著毛線披肩的太太:1.58,
  奧斯卡:1.74, 扛木頭的船工:1.8, 戴皮帽的人:1.80, 守牌子的人:1.73, 從河對岸來的太太:1.63, 數海鷗的女孩:1.24, 里歐:1.8,
  巴納比:1.85, 洛可:1.68, 杜克:1.76, 伊蒂:1.42, 小水手:1.46, 牧場的男孩:1.25,
  小學徒:1.3, 佩里:1.45, 小蘆:1.67, 提燈的人:1.74, 等路的人:1.74, 看鍋婆婆:1.52,
  康妮:1.63, 伍德:1.7, 卡斯帕:1.88, 法蘭:1.66, 羅莎:1.29, 騎驢子的醫生:1.72, 木匠:1.76, 送牛奶的阿嬤:1.52, 桃麗:1.61,
  葛楚:1.63, 黛娜:1.57, 葛雅阿嬤:1.5, 丹尼的太太:1.6, 海妮:1.66, 尼諾:1.05, 老漁夫的太太:1.58, 伊戈:1.68, 保羅:1.76, 喬迪:1.4,
  嘉黛:1.7, 皮恩:1.7, 奧拉夫:1.82, 奈達:1.6, 班吉:1.36, 畢利:1.36, 跳地圖的孩子:1.48,
  潮塔的採買:1.74, 喬安:1.6, 諾頓:1.72, 趕驢的人:1.7,
};
export function neighbourScale(o: ZoneObject, body: string): number | undefined {
  if (neighbour(o) !== body) return;
  const height = o.id === 'ed7' ? 1.70 : metres[o.name];
  const size = pixels[body.slice(4)];
  if (height && size) return height * PER_METER / size;
}
