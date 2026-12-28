import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import gravel from '../../../assets/map/relief080/gravel.webp';
import silt from '../../../assets/map/relief080/silt.webp';
import cairn from '../../../assets/map/prop-slip-cairn.webp';
import rice from '../../../assets/map/millstone/rice.webp';
import radish from '../../../assets/items/item-grown-radish.webp';
import grain from '../../../assets/map/millstone/grain.webp';
import tea from '../../../assets/map/millstone/tea.webp';
import sheep from '../../../assets/map/prop-sheep-gray.webp';
import roots from '../../../assets/items/item-grown-sweet-potato.webp';
import type { Realm } from '../../engine/realm.ts';
import { giants } from '../world/exploration.ts';
import { farmAt } from '../world/hinterland.ts';
import { pictures } from './pictures.ts';

export type Note = {id:string; group:string; action:string; name:string; url:string; look:string; inspect:string; note:string};
const cropArt={ 麥田:grain, 蘿蔔田:radish, 稻田:rice, 茶園:tea, 牧草地:sheep, 番薯田:roots };
const cropClue={
  麥田:'草帶旁有一把彎彎的鐮刀。你從田邊望過去，想看看這時候的麥田長什麼樣子。',
  蘿蔔田:'哨站後面有一排排土堆。你沿著土堆中間的溝，走到田邊。',
  稻田:'田埂上有兩排小腳印。一排沿著田埂走，另一排走了幾步就拐進田裡。你也跟著低頭看。',
  茶園:'一排排茶樹橫著繞過山坡。你站到田頭，順著最靠近腳邊的那一排望過去。',
  番薯田:'土堆一壟接一壟。兩道土壟中間，有一條窄窄的溝，一直通到田邊。',
  牧草地:'風一吹，草坡上就分出了深淺兩色。羊走過的地方，草比旁邊短了一截。',
};

const water={
  low:['低潮','浪退得遠，岩縫裡剩下一窪窪水。','有個螺殼逆著水爬上石頭。仔細看，殼底下伸出好幾隻腳。','大片溼沙露了出來，幾道細水一路彎到海裡。','一小道沙脊把水分開了。兩道水繞了一圈，又匯在一起。'],
  rising:['漲潮','剛才還分開的兩個小水窪，讓一道浪接了起來。','浪退下去，兩窪水之間還留著一條水路。站在高處等一等，看看下一道浪到哪裡。','浪一道一道推上來，沙上的白沫越來越靠近岸。','先找一塊露在沙上的石頭當記號。隔一會兒再看，水邊離它近了多少？'],
  high:['高潮','浪蓋過了低處的礁石，只看得見幾個深色的尖角。','岩窪還在，只是整片泡在海水裡。等水退了，再從岸上找找看。','水淹到沙灘上緣，剛才的細水溝都看不見了。','坡度緩的沙灘，水位只要升高一點，浪就能往岸上多走好遠。'],
  falling:['退潮','一塊黑石頭慢慢露出水面，水沿著石縫往下滴。','海水流回去了，低窪裡還盛著水。低潮時留在礁石上的小水池，就叫潮池。','一排碎貝殼留在沙上，離浪花越來越遠。','海水退去時，沙裡的水還在往外滲。看看細細的水路從哪裡開始。'],
} as const;

// 只讀存檔識別碼內的觀察時相，回頭翻手札不重跑今天的潮位與季節。
export function fieldNote(r:Realm,id:string):Note|undefined {
  if (!id.startsWith('field-')) return;
  const [,kind,tag,n,term]=id.split('-');
  if(kind==='farm' && tag && n && term && Object.hasOwn(seasons,term)) {
    const f=farmAt(r,Number(tag)/100,Number(n)/100,term as Term);
    if(!f)return;
    const places=f.name==='稻田'?r.stations:r.stops;
    const nearest=places.reduce((a,b)=>Math.hypot(a.at[0]-f.at[0],a.at[1]-f.at[1]) < Math.hypot(b.at[0]-f.at[0],b.at[1]-f.at[1])?a:b);
    return {id,group:'farm-'+tag+'-'+n,name:nearest.name+'附近的'+f.name+'・'+seasons[term as Term].name,
      url:cropArt[f.name],action:'看看'+f.name,look:cropClue[f.name],inspect:'走到田邊看',note:f.stage+'。'+f.note};
  }
  if((kind==='rock' || kind==='beach') && tag && Object.hasOwn(water,tag)) {
    const row=water[tag as keyof typeof water], rock=kind==='rock';
    return {id,group:kind,name:(rock?'岩岸':'沙灘')+'・'+row[0],url:rock?pictures['hermit-crabs']!:pictures.fiddler!,
      action:rock?'在岸上看潮池':'看看沙灘上的水線',look:rock?row[1]:row[3],inspect:'留在岸上細看',note:rock?row[2]:row[4]};
  }
  if(kind==='silt'||kind==='gravel'){
    const sand=kind==='silt';
    return {id,group:'river',name:sand?'下游的沙洲':'河心的礫洲',url:sand?silt:gravel,
      action:'看河水怎麼繞過去',look:'一片葉子漂到河心，忽然打了個轉。再往下游看，水面上有兩道長長的白紋。',
      inspect:'沿著白紋往下看',note:sand?'白紋繞過一片細沙，在沙洲尖尖的尾端合在一起。下游坡度小，水流慢下來，連細沙也能沉下來。':'河心露出一堆圓石。水從兩邊繞過去，在石堆後面又合成一股。水大時，這些石頭也可能被沖走。'};
  }
  const tree=giants.find(a=>a.id===tag);
  if(!tree || !tag)return;
  const {name,metres,rain,toward}=tree;
  if(kind==='trail')return {id,group:tag,name:name+'的石堆',action:'找找林裡的石堆',url:cairn,
    look:'石堆上擱了一小截杉枝。你沿著枝頭望過去，林子裡還有一堆。',inspect:'順著杉枝看',
    note:'從大道往'+toward+'走，沿著小石堆找。最後一堆石頭後面，有棵樹高出整片林子。'};
  if(kind==='tree')return {id,group:tag,name:name+'的撞月樹',action:'抬頭看撞月樹',url:pictures.taiwania!,
    look:tag==='mist'?'你靠著樹根仰起頭。霧散了一會兒，旁邊幾棵樹的樹梢都露了出來。這一棵呢？你得再往後退幾步。':'一根小枝掉在蕨葉上。小樹的葉子細細長長，這根枝條上的葉子卻一片貼著一片。你抬頭找它從哪裡掉下來。',
    inspect:tag==='mist'?'退幾步看樹冠':'比一比兩種葉子',
    note:(tag==='mist'?'魯凱族有「撞到月亮的樹」的說法。臺灣大安溪上游曾量到一棵高 84.1 公尺的臺灣杉。':'小棵臺灣杉的葉子細長，長大後的葉子像鱗片，緊貼著小枝。只靠一片葉子，真容易認錯。')+
    '洛恩的撞月樹以臺灣杉為原型。這片山地霧林，海拔約 '+metres+' 公尺，年雨量約 '+rain+' 毫米。'};
}
