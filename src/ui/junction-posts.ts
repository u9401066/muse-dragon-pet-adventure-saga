import { sluiceAt } from './world/field-corner.ts';
import sluice from '../../assets/map/roads074/posts/sluice.webp';
import tea from '../../assets/map/roads074/posts/tea-stop.webp';
import type { RoadPage } from './realm.ts';

// 兩條路接起來才會遇到的長空檔。看圖的腳點和走路時按下去的地方分開。
export const junctionPosts: RoadPage[] = [{
  id:'pond-board', region:'old-riverbed', at:[837.47,900.16], art:[...sluiceAt],
  url:sluice, reach:1.6, tall:1.28,
  name:'少了一塊板的水門', action:'看看水門旁的木板', topic:'放水進田',
  look:'幼龍咬著木板的一角，想把它塞回槽裡。「先別！」田裡有人朝你們揮揮手。你低頭一看，水正從缺口流進秧苗間。',
  note:'臺灣有些農田也用木板調節水量。把板子往上拉一點，水就能從底下流出去。想把水留在埤塘裡，該怎麼放這塊板？',
},{
  id:'tea-bowls', region:'windcut', at:[705.93,736.25], art:[703.6,734.95],
  url:tea, reach:1.6, tall:2.74,
  name:'倒扣的茶碗', action:'到岔路邊的茶棚歇腳', topic:'誰來奉茶？',
  look:'桌上幾只碗都倒扣著，摸起來還有點溫。你朝田裡喊了一聲「謝謝」，遠遠的，有人舉起斗笠揮了兩下。',
  note:'臺灣有些路邊會擺一壺茶，讓過路人自己倒來喝。你看這座茶棚搭在岔路口。從哪幾個方向來的人，都能在這裡歇腳？',
}];
