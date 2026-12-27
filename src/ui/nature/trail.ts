import { observations } from './marks.ts';
import { entries } from './entries.ts';
import type { RoadPage } from '../realm.ts';

// 圖牌上畫的是旅人的見聞。別把現實的物種分布、棲地範圍當作王國的調查紀錄。
const byRoute: Record<string, readonly [string,string][]> = {
  grain: [
    ['muntjac','運糧的車夫說，林子裡有狗叫，回頭只看見一對小小的角。你湊近木牌，畫裡那頭公鹿正豎著耳朵。'],
    ['paper-mulberry','路邊的圖畫了兩片葉子，一片像手套，一片像顆心。沿著葉柄往回找，竟然連著同一根枝條。'],
    ['civet','山腳下的果農在牌子上畫了一張臉。月光底下，那道白線從鼻尖一直亮到額頭。'],
    ['tree-fern','貨袋擱在樹蔭下。朝上看，樹頂伸出一圈大羽毛，中間幾根還捲著，像牧羊人的杖頭。'],
  ],
  wax: [
    ['swallow','燭商把攤子往外挪了半步。屋簷下的泥窩邊，兩隻燕子剪刀似的尾巴一閃，又飛出去了。'],
    ['sorrel','攤販畫了三顆小小的心，尖端碰在一起。你在石縫裡找到了，三顆心長在同一根細柄上。'],
  ],
  tea: [
    ['banyan','茶棚旁邊垂著好多細繩。賣茶的阿姨指著一根粗的說，這根小時候也那麼細，後來就長進土裡了。'],
    ['rain-tree','圖上有一串粉紅色的小燈籠。茶農撿起一個已經變褐的，輕輕一剝，幾粒黑種子就掉進掌心。'],
    ['black-winged-firefly','圖上的孩子把提燈遮住，路邊的草叢就亮起一點，又一點。茶園這條路，天黑了也有人在趕路。'],
  ],
  pond: [
    ['aquatic-firefly','守水人畫了兩幅圖，一幅在水裡，一幅在天上。他說：「水裡那隻是牠小時候，飛起來的是牠長大以後。」'],
    ['fish-owl','守塘人說，昨晚有隻大鳥站在水邊，一動也不動。他打了個呵欠，再睜開眼，大鳥腳爪裡已經抓著一條魚。'],
    ['crow-butterflies','木牌上有一片深色的翅膀。畫師在翅膀邊添了一筆紫，說要等陽光照過來才看得見。'],
  ],
};

export const natureId = (id:string) => 'nature-'+id;
export function onTheRoad(pictures:Readonly<Record<string,string>>):RoadPage[] {
  const count = new Map<string,number>();
  return observations.map(({route,at,art})=>{
    const i=count.get(route)??0;
    count.set(route,i+1);
    const [id,look]=byRoute[route]![i]!;
    const e=entries.find(e=>e.id===id)!;
    const url=pictures[id]!;
    return {id:natureId(id),region:route,name:e.name+'觀察牌', action:'讀'+e.name+'觀察牌',look,topic:e.name,
      note:e.fact, url,at,art,tall:null,reach:2.4};
  });
}
