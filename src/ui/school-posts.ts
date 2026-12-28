import relay from '../../assets/map/roads074/posts/school-relay.webp';
import north from '../../assets/map/roads074/posts/north-watch.webp';
import south from '../../assets/map/roads074/posts/south-watch.webp';
import { schoolGate, southGate } from '../engine/landform/school.ts';
import type { RoadPage } from './realm.ts';

export const schoolPosts: RoadPage[] = [{
  id:'school-relay',region:'school',at:[766.59,1087.4],art:[763.85,1088.45],url:relay,reach:1.6,tall:3.35,
  name:'校場外的驛站',action:'看看馬槽旁的蹄印',topic:'雨水往哪裡流？',
  look:'馬槽邊有一串小蹄印。淺溝裡漂著幾根稻草，慢慢往校場那頭打轉。',
  note:'沿著水溝往南走，會經過草靶和一排斷了的石拱。下回雨停了，看看操場哪一側的水溝還有水在流。',
},{
  id:'school-north',region:'school',at:[...schoolGate],art:[763.45,1070.5],url:north,reach:1.7,tall:4.8,
  name:'環形谷北哨',action:'看看大門上的石像鬼',topic:'隕石坑的缺口',
  look:'石像鬼蹲在大門上，張著嘴，嘴裡還有一小撮草。守哨的騎士說：「牠在守門。下大雨的時候，牠的口水可以噴到那塊石頭！」',
  note:'屋頂的雨水從石像鬼嘴裡排出來。抬頭看看，兩邊的岩壁在這裡斷開，馬車正好能從北邊進谷。',
},{
  id:'school-south',region:'school',at:[...southGate],art:[772.3,1130],url:south,reach:1.7,tall:4.6,
  name:'環形谷南哨',action:'比一比石柱上的水痕',topic:'隕石坑的排水口',
  look:'石柱上有一條泥印，比你的膝蓋還高。守哨的人說：「上回水漲到這裡，我就敲鐘，叫他們把馬牽到高處去。」',
  note:'從草場流下來的水穿過南口，一路往海邊去。你會把馬廄蓋在溝底，還是旁邊的高地？',
}];
