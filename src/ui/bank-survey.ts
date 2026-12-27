import cairn from '../../assets/map/prop-slip-cairn.webp';
import stone from '../../assets/map/rock-b.webp';
import cart from '../../assets/map/prop-dorn-cart.webp';
import type { RoadPage } from './realm.ts';

// 觀察點放在原有崖壁或支流前的陸地。圖上的斷路是舊便道，沒有新增碰撞或改動車道。
export const bankSurvey: RoadPage[] = [
  {
    id:'bank-ink-scar',region:'silver-ridge',at:[442,451],art:[441.35,451],
    name:'墨水河的崩壁',action:'看崩壁前的石堆',url:cairn,reach:1.6,tall:1.35,
    look:'石堆底下壓著半截木樁。你順著樁上的刻痕往山壁看，碎石把舊路埋住了。另一堆石頭排在哪一邊？',
    topic:'山壁下的新石頭',note:'崩下來的石塊常有尖角，溪裡的石頭一路碰撞，稜角會慢慢磨圓。只看一顆石頭，很難猜出它走了多遠。山壁下還會掉石頭，站在石堆外看就好。',
  },
  {
    id:'bank-saddle-break',region:'silver-ridge',at:[653,539],art:[654.15,539.3],
    name:'北鞍溪的斷岸',action:'看斷岸旁的石塊',url:stone,reach:1.6,tall:1.05,
    look:'左邊聽得見王城河，右邊的水聲卻愈來愈近。一塊帶白紋的石頭旁，兩道車轍斷在半空。舊路的另一頭呢？',
    topic:'兩條溪碰頭的地方',note:'北鞍溪從山裡繞過來，在前面流進王城河。岸腳的土讓水沖走，上面的土撐不住，就會整片塌下去。車夫得回頭找別條路，不能把車趕上懸空的土。',
  },
  {
    id:'bank-wind-cart',region:'windcut',at:[674,696],art:[674.4,696.7],
    name:'風切山溪的空車',action:'看斷路前的空車',url:cart,reach:1.6,tall:1.48,
    look:'車上只剩兩只空木箱。車輪旁有一排腳印，朝來時的方向走。山溪對岸還看得見路，車夫怎麼走了？',
    topic:'一條溪隔開兩段路',note:'這裡的舊便道塌了一截。站在岸上看，對面的路近得很。可是一輛滿載的車要轉身，還得有一塊夠寬的平地。從遠處就看見斷路的記號，車夫才來得及回頭。',
  },
];
