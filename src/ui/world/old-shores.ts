import { northLookout } from '../../engine/landform/school.ts';
import type { Pt } from '../../engine/realm.ts';
import gravel from '../../../assets/map/relief080/gravel.webp';
import bank from '../../../assets/map/relief080/cut-bank.webp';
import slab from '../../../assets/map/relief080/slate.webp';
import boulders from '../../../assets/map/relief080/ochre.webp';

// 路旁岩層只供觀察。放在可走的地面，與手札、地圖共用位置和圖，不增加碰撞區。
export const traces: {
  id:string; at:Pt; url:string; width:number; aspect:number;
  name:string; action:string; look:string; inspect:string; note:string;
  remark:{title:string;text:string};
  /** 小龍不在身邊時改說這兩句 */ alone?:{look:string;note:string};
}[]=[
  {id:'field-past-lake',at:[293,1092],url:gravel,width:126,aspect:330/90,
    name:'鏡湖岸上的圓石',action:'看看草裡的石頭',inspect:'沿著石頭排成的線看',
    look:'草裡露出幾顆圓石頭。撥開草，底下還有一整排。',
    note:'石頭沿著山腳轉了個彎。遠處的湖岸也在這裡轉彎，只是比你腳下低了一截。',
    remark:{title:'湖水以前到過這裡嗎？',text:'浪會把石頭推到岸上。湖水退了，一道道石灘可能留在山坡上。溪水也會搬石頭，還得往兩邊找，看看這排石頭能繞多遠。'}},
  {id:'field-past-ferry',at:[876,970],url:bank,width:128,aspect:416/114,
    name:'灰河邊的斷土坡',action:'看看土坡',inspect:'蹲下來看土層',
    look:'一排草根懸在土坡外面。底下的土剝落了，露出一層細沙。',
    note:'細沙下面壓著一層圓石頭。你朝兩邊望了望，這一層一路伸到遠處的草底下。',
    remark:{title:'大水退了，河會留在哪裡？',text:'大水漫過河岸，退水時還可能回到原來的河槽。要是泥沙把老河槽墊高了，水又在低處沖出一條深溝，下一回就可能改走那條溝。'}},
  {id:'field-past-rim',at:[northLookout[0]+4,northLookout[1]],url:slab,width:146,aspect:1088/175,
    name:'北哨旁的亮石板',action:'看看發亮的岩面',inspect:'比一比刮痕的間隔',
    look:'小龍踩上石板。牠抬起左腳，低頭看了好久。',
    note:'石板上有三道長長的刮痕。小龍把腳趾張到最開，整隻腳還是塞得進兩道痕中間。',
    alone:{look:'石板亮亮的，照得出天上的雲。你蹲下來，手指摸到一道淺淺的溝。',note:'石板上有三道長長的刮痕。你把手掌張到最開，還是塞得進兩道痕中間。'},
    remark:{title:'誰在這裡停過？',text:'拖過岩面的石塊也能留下長痕。要是有什麼東西曾在這裡落腳，另一隻腳會踩在哪裡？'}},
  {id:'field-past-valley',at:[638,406],url:boulders,width:119,aspect:1088/180,
    name:'北倉山路上的石坎',action:'朝對面山谷看',inspect:'找找兩道谷底',
    look:'從這塊石頭旁邊望出去，對面山壁上有一道小山谷。奇怪，谷底怎麼停在半山腰？',
    note:'你順著山壁往下看，底下還有一道更寬、更深的谷。兩道谷底之間隔著好大一截。',
    remark:{title:'懸在半山腰的谷',text:'大冰河能把主谷磨得很深，旁邊小冰河磨出的支谷就像懸在上頭。流水下切得快慢不同，也可能留下這種落差。單看一道石坎，還猜不出這裡以前有沒有冰河。'}}
];
