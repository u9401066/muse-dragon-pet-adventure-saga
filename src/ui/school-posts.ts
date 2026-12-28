import relay from '../../assets/map/roads074/posts/school-relay.webp';
import north from '../../assets/map/roads074/posts/north-watch.webp';
import south from '../../assets/map/roads074/posts/south-watch.webp';
import { northLookout, schoolGate } from '../engine/landform/school.ts';
import type { RoadPage } from './realm.ts';

export const schoolPosts: RoadPage[] = [{
  id:'school-relay',region:'school',at:[738.048,1128.512],art:[740.5,1126.9],url:relay,reach:1.6,tall:3.35,
  name:'校場外的驛站',action:'看看馬槽旁的蹄印',topic:'怎麼繞這麼大一圈？',
  look:'馬槽邊有一串小蹄印。車伕拍拍小馬的脖子。「頭一回來，我到了北邊山腳就下車牽牠走。誰知道還有這麼遠！」',
  note:'從驛站沿路往東南走，繞過山腳再往北，就能從南門進谷。翻開等高線圖，找找看，馬車為什麼得繞過西邊那道山壁？',
},{
  id:'school-north',region:'school',at:[...northLookout],art:[northLookout[0]-2.2,northLookout[1]-.5],url:north,reach:1.7,tall:4.8,
  name:'環形谷北哨',action:'抬頭看看哨樓',topic:'北哨望得見哪裡？',
  look:'守哨的騎士從樓上探出頭來。「上面風好大！我幫你看著南邊，馬車一進谷，我就知道了。」',
  note:'北哨背後是整面岩壁。站在樓上往南看，馬車剛進谷，守哨的騎士就能看見。',
},{
  // 哨樓立在水溝東岸，不壓在溝上。石像鬼蹲在大門上頭，照皮普的信（r5-002）；這張圖只畫哨樓，還沒有牠
  id:'school-south',region:'school',at:[...schoolGate],art:[schoolGate[0]+3.85,schoolGate[1]],url:south,reach:1.7,tall:4.6,
  name:'環形谷南門',action:'比一比石柱上的水痕',topic:'南哨的警鐘',
  look:'石柱上有一條泥印，比你的膝蓋還高。守哨的人說：「上回水漲到這裡，我就敲鐘，叫他們把馬牽到高處去。」\n大門上頭蹲著一隻石像鬼，嘴裡還有一小撮草。「下大雨的時候，牠的口水可以噴到那塊石頭！」',
  note:'南門是馬車進出環形谷唯一的路。路在西邊，水溝在東邊。從草場流下來的雨水穿過南口，往海邊去。大門頂上的雨水，就從石像鬼嘴裡排出來。你會把馬廄蓋在哪裡？',
}];
