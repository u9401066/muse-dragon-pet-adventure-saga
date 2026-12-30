import { lines, type WalkLine } from './walk-lines.ts';
import { atVisit, siteIds, watchIds } from '../../../assets/map/road051/observations.ts';
import { vergeNote } from './verge-notes.ts';
import { relicIds, relicNote } from './relics.ts';
import { traces } from '../world/old-shores.ts';
import { seasons, type Term } from '../../../assets/map/daylight/calendar.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import gravel from '../../../assets/map/relief080/gravel.webp';
import silt from '../../../assets/map/relief080/silt.webp';
import wetSand from '../../../assets/nature074/plates/tide-sand.webp';
import cairn from '../../../assets/map/prop-cairn.webp';
import camphor from '../../../assets/map/millstone/camphor.webp';
import rice from '../../../assets/map/millstone/rice.webp';
import radish from '../../../assets/items/item-grown-radish.webp';
import grain from '../../../assets/map/millstone/grain.webp';
import tea from '../../../assets/map/millstone/tea.webp';
import sheep from '../../../assets/map/prop-sheep-gray.webp';
import roots from '../../../assets/items/item-grown-sweet-potato.webp';
import type { Realm } from '../../engine/realm.ts';
import { still } from '../motion.ts';
import { giants } from '../world/exploration.ts';
import { farmPlaces, farmReading, farmNames, type Crop } from '../world/hinterland.ts';
import { pictures } from './pictures.ts';

export const topics=['田裡','海邊','河邊','大樹','古地景','沿路生態','尋古','路上的故事'] as const;
export type Choice = {label:string;retry?:string;record?:string};
export type Study = {prompt:string;choices:Choice[]};
export type Note = {
  id:string; kind:typeof topics[number]; group:string; action:string; name:string; url?:string|undefined;
  look:string; inspect:string; note:string; remark?:{title:string;text:string;sources?:string[]}|undefined;
  profile?:WalkLine; study?:Study|undefined; returnVisit?:string;
};

// 只在田裡看得到這樣東西的時候配圖。剛插秧的田不能先拿出一大捆成熟的稻穗。
const cropArt:Record<Crop,Partial<Record<Term,string>>>={
  wheat:{first:grain},radish:{first:radish},rice:{first:rice},roots:{first:roots},
  tea:{second:tea,summer:tea},pasture:{first:sheep,winter:sheep,second:sheep,summer:sheep},
};
const cropClue={
  麥田:'田邊的草倒向一邊，好像有人剛走過去。你蹲下來，看看田裡今天是什麼樣子。',
  蘿蔔田:'哨站後面有一排排土堆。你沿著土堆中間的溝，走到田邊。',
  稻田:'田埂上有兩排小腳印。一排沿著田埂走，另一排走了幾步就拐進田裡。是誰的腳印呢？',
  茶園:'一排排茶樹橫著繞過山坡。你站到田頭，順著最靠近腳邊的那一排望過去。',
  番薯田:'田裡的土堆成一長條一長條。兩條土堆中間有一條窄窄的溝，一直通到田邊。',
  牧草地:'風一吹，草坡上就分出了深淺兩色。羊走過的地方，草比旁邊短了一截。',
};

const water={
  low:['低潮','浪退得遠，岩縫裡剩下一窪窪水。','有個螺殼逆著水爬上石頭。仔細看，殼底下伸出好幾隻腳。','大片溼沙露了出來，幾道細水一路彎到海裡。','一小道沙脊把水分開了。兩道水繞了一圈，又匯在一起。'],
  rising:['漲潮','兩個小水窪本來分開，一道浪打上來，把它們連在一起了。','浪退下去，兩個水窪中間還留著一條水路。站在高的地方看，下一道浪會到哪裡？','浪一道一道推上來，沙上的白沫越來越靠近岸。','站到乾的沙子上，找一塊石頭當記號。等一下再看，海水離石頭近了多少？'],
  high:['高潮','浪蓋過了低處的礁石，只看得見幾個深色的尖角。','小水窪還在，只是泡在海水底下。等水退了，再站在岸上找找看。','海水淹到沙灘最上面，剛才的細水溝都看不見了。','沙灘很平，海水只要高一點點，浪就會往岸上跑好遠。'],
  falling:['退潮','一塊黑石頭慢慢露出水面，水沿著石縫往下滴。','海水流回去了，石頭凹下去的地方還有水。退潮以後留在礁石上的小水池，就叫潮池。','一排碎貝殼留在沙上，離浪花越來越遠。','海水退去時，沙裡的水還在往外滲。看看細細的水路從哪裡開始。'],
} as const;
const tideRemark={title:'到海邊看潮水',text:'海水會漲會退，主要是月亮在拉。在臺灣的海邊玩，要先查漲潮和退潮的時間，跟大人一起去。海水開始漲，就往岸上走，不要背對著浪。'};

// 0.8.0 試作版用土地座標當旗標。只為舊手札保留當時的對照，不查現行地圖、不回寫存檔。
const oldFields:Record<string,string>={
  'hundred-ponds-rice':'83933-90442',
  'thousand-steps-rice':'53700-58900',
  'everlight-wheat':'60400-80900 59600-81800 59600-82100',
  'everlight-roots':'58900-79500 58950-79500',
  'practice-wheat':'69800-89600 70000-89550',
  'practice-roots':'69100-90300',
  'glass-lake-roots':'33600-106600',
  'lantern-street-roots':'50200-91500',
  'millstone-wheat':'57600-62300 58600-64800 58650-64850',
  'millstone-roots':'56800-61400 56700-61300',
  'seven-wells-roots':'44800-53000',
  'crossroads-inn-roots':'42200-77600 42400-77800',
  'crossroads-inn-tea':'45500-76700',
  'parchment-mill-tea':'34400-70200 34400-70250',
  'sealed-library-tea':'23100-80900',
  'book-tower-tea':'14400-89600',
  'chime-watch-pasture':'77400-67900 75000-69500 77500-67750 75150-69350',
  'cloud-pasture-pasture':'87400-60900 88800-59500 88800-59400',
  'thunder-cliff-pasture':'101400-58000 101300-58100',
  'east-post-radish':'80900-83700',
  'old-ferry-roots':'86700-96500 86800-96900',
  'east-bridge-wheat':'88100-106100 88100-105800',
  'east-bridge-roots':'89000-108800 89000-108750',
  // 北邊那塊後來往北挪到 59350-109550；舊的 59300-109700 要留著，寫過的手札才讀得到
  'three-lamps-harbor-roots':'59300-109700 58100-110400 59350-109550',
  'castle-north-wheat':'60911-78774 60780-78143 60517-77458 61559-77537 60625-76920 61460-76334 60499-75044 60309-74451',
  'castle-north-tea':'61506-76946 60671-75665 61448-74481 59207-73243 57221-71396 57992-70814 57094-70169 58263-69464 58300-68778 57465-68838 57677-67447 57762-66792 58650-66794 58709-66175 58815-65504',
  'castle-south-wheat':'59435-82586 59266-83139 60086-83758 59023-84328 59024-85075 59935-85655 59803-86336 59590-87612 58767-88235 58958-88901 59818-89517 59744-90151 59536-90705 58616-91409 59598-91349 59594-92032 59267-93272 58316-93311 59144-93878 59204-95096 59273-97019',
  'castle-south-tea':'59090-83706 58806-86936 58834-90079 59494-92587 58262-93917 59448-98938',
};

/** 舊存檔按田塊座標記，新存檔按地區、作物和季節記。 */
export function oldFarmIds() {
  return Object.entries(oldFields).flatMap(([group,points])=>points.split(' ').flatMap(point=>
    Object.keys(seasons).map(term=>({from:'field-farm-'+point+'-'+term,to:'field-farm-'+group+'-'+term}))));
}

const oldPlots = new Map(Object.entries(oldFields).flatMap(([key,points])=>points.split(' ').map(at=>[at,key] as const)));
export function currentFarmId(id:string) {
  const old = /^field-farm-([0-9]+-[0-9]+)-([a-z]+)$/.exec(id);
  if (!old) return id;
  const group = oldPlots.get(old[1]!);
  return group ? 'field-farm-'+group+'-'+old[2] : id;
}

function farmPage(id:string):Note|undefined {
  const match=/^field-farm-([a-z0-9-]+)-([a-z]+)$/.exec(currentFarmId(id));
  if(!match || !Object.hasOwn(seasons,match[2]!))return;
  const term=match[2] as Term, group=match[1]!;
  const cut=group.lastIndexOf('-'), place=group.slice(0,cut), crop=group.slice(cut+1) as Crop;
  if(!Object.hasOwn(farmPlaces,place) || !Object.hasOwn(farmNames,crop))return;
  const f=farmReading(place,crop,term);
  return {id:f.id,kind:'田裡',group:'farm-'+group,name:farmPlaces[place]+'的'+f.name+'・'+seasons[term].name,
    url:cropArt[crop][term],action:'看看'+f.name,look:cropClue[f.name],inspect:'走到田邊看',note:f.stage+'。'+f.note,
    remark:crop==='wheat'?{title:'臺灣的小麥',text:'麵粉就是小麥磨成的。臺灣的小麥多半在秋冬播種，隔年春天收割。'}:undefined};
}

// 手札用記錄下來的時節和潮況。固定天色時不請孩子在岸上等潮水變化。
export function fieldNote(_r:Realm,id:string):Note|undefined {
  return readField(id);
}

/** 小龍不在身邊時看的，識別碼多這一截，手札回讀時才不會寫牠在旁邊 */
const ALONE='-alone';
export const fieldId=(id:string,dragon:boolean)=>id.startsWith('field-verge-')?atVisit(id,sun):
  !dragon && traces.some(t=>t.id===id && t.alone)?id+ALONE:id;

function readField(id:string,flowing?:boolean):Note|undefined {
  if (!id.startsWith('field-')) return;
  const [,kind,tag]=id.split('-');
  if(kind==='walk'){
    const p=lines[id];
    if(!p)return;
    const {name,look,note,inspect}=p;
    return {id,group:id,kind:'路上的故事',action:'看看'+name,name,look,inspect,note,profile:p,
      remark:{title:'沿路的高低',text:'圖上每一小段是沿路走二百五十公尺，紅點是你停下來的地方。山坡畫得比實際陡，才看得清楚。讀圖時，先看兩邊的地名。'}};
  }
  if(kind==='verge')return vergeNote(id);
  if(kind==='relic')return relicNote(id);
  if(kind==='past'){
    const alone=id.endsWith(ALONE), site=traces.find(t=>t.id===(alone?id.slice(0,-ALONE.length):id));
    return site?{...site,...(alone?site.alone:{}),id,kind:'古地景',group:site.id}:undefined;
  }
  if(kind==='farm')return farmPage(id);
  if((kind==='rock' || kind==='beach') && tag && Object.hasOwn(water,tag)) {
    const row=water[tag as keyof typeof water], rock=kind==='rock';
    const exposed=tag==='low'||tag==='falling';
    let note:string=rock?row[2]:row[4];
    if(!(flowing??sun.advances(still())) && !exposed) {
      if(rock)note='看看礁石上深色的溼痕。剛才的浪花，就打到那裡。';
      else if(tag==='rising')note='看看溼溼的沙到哪裡。剛才的海水，就到過那裡。';
    }
    return {id,kind:'海邊',group:kind,name:(rock?'岩岸':'沙灘')+'・'+row[0],
      url:!rock?wetSand:exposed?pictures['hermit-crabs']:undefined,
      action:rock?(exposed?'在岸上看潮池':'看看礁石邊的海水'):'看看沙灘上的水線',
      look:rock?row[1]:row[3],inspect:'站在岸上仔細看',note,remark:tideRemark};
  }
  if(kind==='silt'||kind==='gravel'){
    const sand=kind==='silt';
    return {id,kind:'河邊',group:'river',name:sand?'下游的沙洲':'河中間的石頭灘',url:sand?silt:gravel,
      action:'看河水怎麼繞過去',look:'一片葉子漂到河中間，忽然打了個轉。再往下游看，水面上有兩道長長的白紋。',
      inspect:'沿著白紋往下看',note:sand?'白紋繞過一片細沙，在沙洲尖尖的尾端合在一起。下游坡度小，水流慢下來，連細沙也能沉下來。':'河中間露出一堆圓石。水從兩邊繞過去，在石堆後面又合成一股。水大時，這些石頭也可能被沖走。',
      remark:sand?undefined:{title:'礫洲',text:'河水把石頭堆成的小島，叫做礫洲。'}};
  }
  const tree=giants.find(a=>a.id===tag);
  if(!tree || !tag)return;
  const {name,toward}=tree, tall=tag==='mist';
  if(kind==='trail') {
    const twig=tall?'杉枝':'樟樹枝';
    return {id,kind:'大樹',group:tag,name:name+'的石堆',action:'找找林裡的石堆',url:cairn,
      look:'石堆上放著一小截'+twig+'。你沿著枝頭望過去，林子裡還有一堆。',inspect:'順著樹枝看',
      note:'從大道往'+toward+'走，沿著小石堆找。最後一堆石頭後面，'+(tall?'有棵樹高出整片林子。':'有棵大樹，枝葉像一把撐開的大傘。')};
  }
  if(kind==='tree')return tall?{id,kind:'大樹',group:tag,name:name+'的撞月樹',action:'抬頭看撞月樹',url:pictures.taiwania,
    look:'你靠著樹根仰起頭。霧散了一會兒，旁邊幾棵樹的樹梢都露了出來。這一棵呢？你要再往後退幾步，才看得到樹頂。',
    inspect:'退幾步看樹冠',note:'這棵樹比旁邊的樹高出一大截，樹頂藏在霧裡。山裡的人叫它撞月樹，說它高得會撞到月亮。',
    remark:{title:'臺灣杉',text:'臺灣真的有這種樹，叫做臺灣杉。魯凱族人叫它「撞到月亮的樹」。大安溪上游有一棵，量到 84.1 公尺，差不多有二十八層樓那麼高。'}
  }:{id,kind:'大樹',group:tag,name:name+'的老樟樹',action:'看看老樟樹',url:camphor,
    look:'樹底下鋪了一地的落葉。風一吹，又有一片落在你的鞋尖上。',inspect:'撿一片落葉',
    note:'樹幹好粗，你們手牽手也圍不住。撿一片落葉揉一揉，有一股涼涼的香味。'};
}

export function fieldIds() {
  return [...Object.keys(lines),...siteIds,...watchIds(),...relicIds,...Object.keys(oldFields).flatMap(key=>Object.keys(seasons).map(term=>'field-farm-'+key+'-'+term)),
    ...Object.keys(water).flatMap(tag=>['field-beach-'+tag,'field-rock-'+tag]),
    'field-silt','field-gravel',...traces.flatMap(t=>t.alone?[t.id,t.id+ALONE]:[t.id]),...giants.flatMap(g=>['field-tree-'+g.id,'field-trail-'+g.id])];
}

/** 供用字檢查逐條讀取全部季節、潮況與靜止畫面的觀察詞句。 */
export function fieldWords() {
  return fieldIds().flatMap(id=>[readField(id,true),readField(id,false)]);
}
