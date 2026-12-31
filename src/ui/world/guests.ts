import blackBear from '../../../assets/map/fauna087/black-bear.webp';
import sika from '../../../assets/map/fauna087/sika.webp';
import civet from '../../../assets/map/fauna087/civet.webp';
import farmlandFrog from '../../../assets/map/fauna087/farmland-frog.webp';
import salamander from '../../../assets/map/fauna087/salamander.webp';
import fishOwl from '../../../assets/map/fauna087/fish-owl.webp';
import greyFacedBuzzard from '../../../assets/map/fauna087/grey-faced-buzzard.webp';
import nightjar from '../../../assets/map/fauna087/nightjar.webp';
import swallow from '../../../assets/map/fauna087/swallow.webp';
import teaLeafhopper from '../../../assets/map/fauna087/tea-leafhopper.webp';
import honeybees from '../../../assets/map/fauna087/honeybees.webp';
import dwarfCrow from '../../../assets/map/fauna087/dwarf-crow.webp';
import aquaticFirefly from '../../../assets/map/fauna087/aquatic-firefly.webp';
import blackWingedFirefly from '../../../assets/map/fauna087/black-winged-firefly.webp';
import spoonbill from '../../../assets/map/fauna087/spoonbill.webp';
import fiddler from '../../../assets/map/fauna087/fiddler.webp';
import hermitCrabs from '../../../assets/map/fauna087/hermit-crabs.webp';
import oyster from '../../../assets/map/fauna087/oyster.webp';
import anemones from '../../../assets/map/fauna087/anemones.webp';
import milkfish from '../../../assets/map/fauna087/milkfish.webp';
import greenTurtle from '../../../assets/map/fauna087/green-turtle.webp';
import humpbackDolphin from '../../../assets/map/fauna087/humpback-dolphin.webp';
import { sample, SCALE, type Realm, type Pt } from '../../engine/realm.ts';
import type { Term } from '../../engine/weather.ts';
import type { Growth } from './land.ts';
import type { Animal } from '../nature/sightings.ts';
import { inCreek } from '../../engine/landform/streams.ts';
import { habitatAt, habitatElevation } from '../../engine/landform/ecology.ts';
import { foodAt } from '../../../assets/map/road051/visitors.ts';
import { habitatMix } from '../../../assets/map/road051/mix.ts';
import { whiteOn, lyingOn } from '../../../assets/map/daylight/weather.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { tideAt } from './tides.ts';

export const guests = {
  'black-bear':{art:blackBear,w:38,h:28},
  'sika':{art:sika,w:31,h:28},
  'civet':{art:civet,w:29,h:15},
  'farmland-frog':{art:farmlandFrog,w:18,h:14},
  'salamander':{art:salamander,w:19,h:10},
  'fish-owl':{art:fishOwl,w:21,h:25},
  'grey-faced-buzzard':{art:greyFacedBuzzard,w:32,h:20},
  'nightjar':{art:nightjar,w:22,h:12},
  'swallow':{art:swallow,w:22,h:15},
  'tea-leafhopper':{art:teaLeafhopper,w:12,h:9},
  'honeybees':{art:honeybees,w:13,h:11},
  'dwarf-crow':{art:dwarfCrow,w:16,h:14},
  'aquatic-firefly':{art:aquaticFirefly,w:15,h:15},
  'black-winged-firefly':{art:blackWingedFirefly,w:15,h:15},
  'spoonbill':{art:spoonbill,w:29,h:23},
  'fiddler':{art:fiddler,w:15,h:12},
  'hermit-crabs':{art:hermitCrabs,w:15,h:12},
  'oyster':{art:oyster,w:19,h:15},
  'anemones':{art:anemones,w:18,h:14},
  'milkfish':{art:milkfish,w:23,h:12},
  'green-turtle':{art:greenTurtle,w:27,h:19},
  'humpback-dolphin':{art:humpbackDolphin,w:36,h:17},
} as const satisfies Partial<Record<Animal,{art:string;w:number;h:number}>>;
export type Guest = keyof typeof guests;
export const isGuest = (key:string):key is Guest=>Object.hasOwn(guests,key);

// 沿正式道路、溪岸、冰斗湖與航線勘查。座標固定，四季共用，玩家可依手札回到原處。
// 林下不挖樹。新地標或跨河動線佔去空間時，讓出該處，保留其餘觀察點。
export const haunts: Record<Guest,readonly Pt[]> = {
  'salamander':[[762.33,378.63],[773.76,378],[770.88,375.09],[763.28,375.58]],
  'fiddler':[[1075.28,1039.27],[1075.16,1043.93],[1077.17,1043.94],[1069.72,1038.87],[1081.1,1043.77],[1065.33,1037.52]],
  'spoonbill':[[983.24,1052.19],[1064.05,1038.26],[1052.02,1039.52],[1002.68,1054.06],[1015.09,1047.88],[980.84,1057.72],[1000.75,1049.43]],
  'fish-owl':[[444.86,458.77],[430.55,499.78],[437.34,485.9],[628.73,495.39],[445.84,471.12],[626.69,479.43],[450.63,442.1]],
  'farmland-frog':[[838.75,901.5],[839.5,901.75],[837.75,905.75],[838.75,905.75],[876.5,1031.77],[541.66,880.82],[670.17,754.28],[200.29,846.01],[870.84,1018.62],[189.95,848.6],[348,693.95],[345.46,699.31]],
  'aquatic-firefly':[[278.33,1084.56],[320.73,1088.92],[335.85,1020.13],[287.87,1002.61],[243.93,1059.85],[274.88,1007.81],[234.78,1031.65],[300.36,1007.59]],
  'black-bear':[[488.44,547.11],[588.59,470.96],[586.53,479.69],[561.88,305.43],[487.7,552.27]],
  'sika':[[747.9,699.12],[908.53,601.15],[853.87,616.42],[1003.3,435.89],[1019.78,484.72],[985.62,604.37],[1009.16,599.17],[1009.45,457.38],[1018.54,532.38]],
  // 春秋沿乾燥山稜過境。夜鷹另選泥岩谷口與沙丘背風面，避開潮線。
  'grey-faced-buzzard':[[940.37,603.84],[647.57,411.75],[1019.31,495.74],[904.29,596.95],[1007.27,446.39],[970.23,601.78],[1014.42,458.2],[1016.42,580.57],[461.71,511.66],[608.14,469.33]],
  'nightjar':[[873.15,961.27],[890.49,1002.2],[891.87,1039.23],[575.49,654.93],[869.31,896.5],[801.82,664.42],[949.47,1192.89],[973.45,1172.42],[534,1170],[555,1137]],
  'green-turtle':[[574.22,1307.28],[529.59,1413.27],[549.39,1327.91],[550.95,1426.31],[602.25,1459.47],[596.17,1135.85],[595.57,1149.68]],
  'milkfish':[[536.96,1418.73],[597.47,1461.08],[541.75,1422.24],[547.34,1419.97],[557.72,1325.08],[526.51,1406.65],[593.97,1457.59],[578.67,1310.97],[573.75,1314.56]],
  'humpback-dolphin':[[556.05,1423.12],[593.97,1456.27],[579.25,1302.32],[522.75,1405.37],[578.67,1309.65],[573.75,1313.24],[598.89,1455.24]],
  'hermit-crabs':[[1031.41,1291.34],[592.86,1528.83],[602.45,1115.35],[613.5,1466.66],[679.29,1530.57],[790.7,1207.42],[860.48,1225.23]],
  'oyster':[[628.63,1123.55],[1103.36,1109.06],[608.05,1117.51],[818.76,1199.06],[701.65,1173.18],[714.93,1194.9],[717.09,1206.56],[1088.5,1203.52],[587.48,1139.36],[661.65,1149.8]],
  'anemones':[[761.73,1225.7],[1082.31,1252.4],[867.8,1233.9],[1073.68,1270.32],[891.12,1236.35],[925.48,1270.18],[1050.05,1300.14]],
  'black-winged-firefly':[[473.97,738.58],[471.48,773.39],[281.81,730.61],[154.01,882.5],[514.82,568.47],[271.65,741.3],[203.87,841.13],[393.1,758.16],[431.8,771.27],[247.14,779.99],[175.28,869.2],[367.65,737.89],[821.37,656.08],[483.97,780.43],[321.16,687.41],[454.17,778.75]],
  'civet':[[475.67,729.82],[157.33,878.7],[270.7,748.52],[461.7,773.93],[384.72,744.25],[356.22,710.79],[251.11,782.43],[237.61,788.64],[172.41,871.97],[402.05,757.96],[527.16,570.14],[412.68,772.16],[285.69,726.18],[220.62,811.58]],
  'dwarf-crow':[[276.13,743.59],[153.47,888.06],[477.82,734.37],[266.06,755.82],[349.26,708.3],[301.28,712.63],[418.46,767.81],[480.2,779.58],[463.81,759.05],[148.64,901.3],[176.73,860.35],[314.59,695.96],[292.39,727.32],[222.54,817.28]],
  // 春夏白天，家燕在港邊和島岸追蟲，也會飛過林邊茶園。
  'swallow':[[497.01,1159.16],[875.93,1041.46],[626.28,800.14],[554.01,932.44],[746.12,785.45],[347.7,1253.66],[624.73,825.75],[431.78,1215.51],[1000.69,1153.98],[729.25,711.68],[382.69,1240.17],[584.1,1006.33],[588.88,942.49],[490.39,707.84],[643.97,843.93],[728.88,983.9],[724.52,817],[683.62,812.4],[383.93,1030.9],[751.72,891.46],[609.1,750.4],[570.51,844.64],[588.37,1119.23],[539.43,1414.31],[607.06,1471.59],[210.97,824.48]],
  'honeybees':[[750.4,885.6],[630.69,825.04],[376.57,1029.88],[732.24,1080.9],[565.88,622.45],[748.95,792.19],[329.88,1250.57],[538.23,929.67],[591.91,1087.75],[616.35,799.86],[672.25,758.45],[589.08,1019.76],[734.5,986],[589.82,726.37]],
  'tea-leafhopper':[[211.71,823.2],[604.72,806.68]],
};

const tidal = new Set<Guest>(['hermit-crabs','oyster','anemones']);
const swimming = new Set<Guest>(['milkfish','green-turtle','humpback-dolphin']);
const flying = new Set<Guest>(['swallow','grey-faced-buzzard','honeybees','dwarf-crow','aquatic-firefly','black-winged-firefly']);
const social = new Set<Guest>(['sika','spoonbill','swallow','milkfish','honeybees','dwarf-crow','aquatic-firefly','black-winged-firefly']);
const halo = (key:Guest)=>key==='aquatic-firefly'||key==='black-winged-firefly';
type Site = {key:Guest; x:number; y:number};
const indexed = new Map<number,Map<string,Site[]>>();
function findSites(i:number,j:number,tile:number){
  let byTile=indexed.get(tile);
  if(!byTile){
    byTile=new Map();
    for(const key of Object.keys(haunts) as Guest[]) for(const [u,v] of haunts[key]){
      const x=u*SCALE, y=v*SCALE;
      const k=Math.floor(x/tile)+'/'+Math.floor(y/tile);
      const group=byTile.get(k)??[];
      group.push({key,x,y});
      byTile.set(k,group);
    }
    indexed.set(tile,byTile);
  }
  return byTile.get(i+'/'+j);
}

function habitat(r:Realm,key:Guest,u:number,v:number){
  if(r.fade(u,v)>.1 || r.verge(u,v,1)<.9)return false;
  if(tidal.has(key))return !r.isLand(u,v) && !!r.coast.near(u,v,.65);
  if(swimming.has(key))return !r.isLand(u,v) && !r.coast.near(u,v,1.5) && r.ground(u,v)==='b';
  const ground=r.ground(u,v);
  if((ground!=='.'&&ground!=='t') || !r.dryLand(u,v,.5) || inCreek(u,v,.5))return false;
  const site=habitatAt(r,u,v).id;
  if(key==='fiddler'||key==='spoonbill')return site==='mudflat'||site==='marsh';
  if(key==='salamander')return habitatElevation(u,v)>2000;
  if(key==='black-bear')return site==='cloud';
  if(key==='fish-owl')return site==='ravine';
  return true;
}

export function addGuests(r:Realm,i:number,j:number,tile:number,out:Growth[],clear:(g:Growth)=>boolean){
  const points=findSites(i,j,tile);
  if(!points)return;
  for(const {key,x,y} of points){
    const {w,h}=guests[key];
    const seed=sample(Math.round(x),Math.round(y),590);
    const flip=seed>.5;
    // 同伴只往同一塊地磚內的空處走，不跨越岸線、路肩或別的觀察點。
    const band=social.has(key);
    const total=band?(halo(key)?4:2):1;
    const pollinator=key==='honeybees'||key==='dwarf-crow';
    const food=pollinator?foodAt(habitatMix(r,x/SCALE,y/SCALE,whiteOn(sun),lyingOn(sun,x/SCALE,y/SCALE))):undefined;
    for(let n=0;n<total;n++){
      const angle=seed*Math.PI*2+n*2.4;
      const stride=n===0?0:w+10+(n-1)*4;
      const px=x+Math.cos(angle)*stride,py=y+Math.sin(angle)*stride;
      if(Math.floor(px/tile)!==i || Math.floor(py/tile)!==j)continue;
      const g={key,food,x:px,y:py,w:n?w*.87:w,h:n?h*.87:h,flip,flock:band?{seed,delay:.52*n}:undefined};
      if(!habitat(r,key,px/SCALE,py/SCALE)||!clear(g)||
        out.some(t=>Math.abs(t.x-px)<(t.w+g.w)*.5+3 && t.y-py<t.h+2 && t.y-py>-g.h)){
        if(!n)break;
        continue;
      }
      out.push(g);
    }
  }
}

/** 入夜、換季與漲潮都只改活動狀態，沿用原有淡出。潮間帶每次只在鏡頭靠近時查潮。 */
export function visiting(key:Guest,hour:number,term:Term,rough:boolean,seed:number){
  const noon=Math.abs(hour-12),day=noon<5.6+.8*seed;
  const warm=term==='second'||term==='summer';
  if(tidal.has(key)||key==='fiddler')return !rough&&(key!=='fiddler'||day)&&tideAt(hour).level<.48;
  if(key==='sika')return noon>3.1+seed && noon<8.6;
  if(key==='black-bear')return day;
  if(key==='civet')return !day;
  if(rough)return false;
  switch(key){
    case 'fish-owl': case 'nightjar': return !day;
    case 'farmland-frog':return !day && warm;
    case 'salamander':return !day && term==='summer';
    case 'black-winged-firefly':case 'aquatic-firefly':return !day && warm && hour>16 && hour<22.5;
    case 'swallow':case 'tea-leafhopper':return warm && day;
    case 'spoonbill':return !warm && day;
    case 'grey-faced-buzzard':return (term==='first'||term==='second') && day;
    case 'dwarf-crow':case 'honeybees':return day && term!=='winter';
    default:return day;
  }
}

type Pose={x:number;y:number;alpha:number;rotation:number;flipX:boolean};
// 將足影、離地高度和雙翼的轉向分開。只改圖像，不加入碰撞，也不挪動存檔的初見位置。
export function stir(key:Guest,img:Pose,shade:Pose,x:number,y:number,t:number,flip:boolean,alert:number){
  const sign=flip?1:-1;
  if(key==='oyster'||key==='anemones')return;
  if(flying.has(key)||swimming.has(key)){
    const fly=flying.has(key);
    const insect=fly&&key!=='swallow'&&key!=='grey-faced-buzzard';
    const step=t*(insect?2.5:fly?1.7:1.1);
    const stride=key==='milkfish'?8+alert*12:insect?7:12;
    img.x=shade.x=x+sign*Math.sin(step)*stride;
    img.y=y-(fly?(insect?9:21):1)-Math.sin(step*2)*(fly?4:1);
    img.flipX=flip!==(Math.cos(step)<0);
    img.rotation=Math.cos(step*2)*.11;
    shade.alpha*=fly?.28:.6;
    if(halo(key)){
      img.alpha*=.77+.23*Math.cos(t*4);
      shade.alpha=0;
    }
    return;
  }
  if(key==='farmland-frog'||key==='tea-leafhopper'||key==='fiddler'||key==='hermit-crabs'){
    const beat=(t+40)%8,step=Math.min(1,beat%4*3);
    img.x=shade.x=x+sign*6*(beat>4?1-step:step);
    img.flipX=flip!==(beat>4);
    if(key==='farmland-frog'||key==='tea-leafhopper')img.y=y-20*step*(1-step);
    return;
  }
  img.rotation=sign*(.014*Math.sin(t*3)+.12*Math.max(0,Math.cos(t*1.7))**6*(1-alert)-alert*.08);
}
