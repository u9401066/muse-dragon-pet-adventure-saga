import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import { approaches } from '../../../src/engine/creeks.ts';
import { tarnBank, tarnCenter } from '../../../src/engine/landform/alpine.ts';
import { habitatMix, terrainSlope } from '../../map/road051/mix.ts';
import { annualRain, habitatElevation, sedimentAt, type Habitat } from '../../../src/engine/landform/ecology.ts';
import type { Growth } from '../../../src/ui/world/land.ts';
import type { Term } from '../../map/daylight/calendar.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';

import { roadCrowns } from './road-crowns.ts';
import { contour } from './soil.ts';
import { footprints, shapes } from './variants.ts';

// 圖鍵、季節圖與根盤由同一份製圖表產生。生態規則始終用樹種鍵。
export const crowns:Readonly<Record<string,{name:string;high?:boolean}>>={
  banyan:{name:'榕樹'},camphor:{name:'樟樹'},'rain-tree':{name:'臺灣欒樹'},
  'fern-tree':{name:'樹蕨'},cypress:{name:'扁柏'},'red-cypress':{name:'紅檜',high:true},
  taiwania:{name:'臺灣杉',high:true},fir:{name:'冷杉',high:true},juniper:{name:'圓柏',high:true},
};
export const species=(key:string)=>key==='fir-snow'?'fir':key.replace(/-winter$/,'');
export const forms=Object.keys(footprints).filter(key=>key.startsWith('form-'));
export const highForms=new Set<string>();
for(const [key,list] of Object.entries(shapes))if(crowns[key]?.high){
  for(const {art,winter} of list)for(const id of [art,winter])if(id?.startsWith('form-'))highForms.add(id);
}
// 每種保留基本外觀。低地額外的樹形等確定附近種到才讀，山區與冬枝另有分區。
export const extraForms = new Set(Object.entries(shapes).flatMap(([key,list])=>
  crowns[key]?.high ? [] : list.flatMap(({art,green},i)=>[
    ...(i>=2?[art]:[]), ...(green?[green]:[]),
  ])));
export const seasonalForms=forms.filter(key=>key.endsWith('-winter'));
// 欒樹以故事季節換葉，樟樹看當地積雪，冷杉由林線決定是否披雪。
export function formKey(key:string,term?:Term,slot=1,winter?:string){
  const profile=shapes[species(key)]?.[slot];
  if(!profile)return;
  if(profile.winter&&(winter||key==='fir-snow'||key.endsWith('-winter')||(key==='rain-tree'&&term==='winter')))return profile.winter;
  if(profile.green&&(term==='second'||term==='summer'))return profile.green;
  return profile.art;
}
export const formRoot=(form:string)=>footprints[form];
// 第一株與原本季節圖繼續使用通用貼圖路徑。
export function alternative(key:string,term:Term|undefined,winter?:string,slot=1){
  const id=formKey(key,term,slot,winter);
  return id===key||id===winter?undefined:id;
}
// 畫得更細不會讓舊有的植株佔地或長高。
const designHeight:Readonly<Record<string,number>>={juniper:159,cypress:324,'fern-tree':324,banyan:271,'fir-snow':324,camphor:316,taiwania:424,fir:228,'red-cypress':294,'rain-tree':320,'rain-tree-winter':320};
export function sourceHeight(key:string,h:number){return Math.min(h,designHeight[key]??h);}
export const beds=['闊葉林下','向陽林緣','針葉林下','溪畔苔石'] as const;
type Bed=0|1|2|3;
// 裸岩、海水與沙丘不強塞林下植物。表內數字對應原畫的列；混生帶仍可依樹種換成針葉。
export const habitatBed={
  sea:null,shore:null,stream:3,ravine:3,marsh:3,mudflat:null,silt:null,badland:null,dune:null,
  scrub:2,alpine:null,frost:null,fir:2,cloud:0,pasture:1,dry:1,grove:0,meadow:1,
} satisfies Record<Habitat['id'],Bed|null>;

// 相鄰地磚不用等彼此載入。邊緣的第一株依樹種和所在區域挑樹形，隔壁從另一張起頭。
// 四乘四地磚換一次起頭圖，不讓整片山林共用同一套排列。離開接縫保留原有的取樣。
const treeKinds=Object.keys(crowns);
const seeds=new Map(treeKinds.map((k,i)=>[k,718+i]));
function firstForm(g:Growth,span:number) {
  const i=Math.floor(g.x/span),j=Math.floor(g.y/span);
  const edge=Math.min(g.x-i*span,(i+1)*span-g.x,g.y-j*span,(j+1)*span-g.y);
  if(edge>span/4)return sample(Math.round(g.x),Math.round(g.y),718)<.5;
  const phase=sample(Math.floor(i/4),Math.floor(j/4),seeds.get(species(g.key))!)<.5;
  return phase!==Boolean((i+j)&1);
}

// 同一塊地的樹先過路寬、遮擋與間距檢查，再按座標順序配樹形。只在現有空間內縮放。
// 跨磚不依載入順序，首棵依世界座標抽取。相鄰磚邊界的重複也交給離線巡檢量。
export function localForms(tile:readonly Growth[],term:Term|undefined,span:number) {
  const batch=tile.filter(g=>formKey(g.key,term))
    .sort((a,b)=>a.y-b.y||a.x-b.x);
  const picked=new Map<Growth,{slot:number;col:number}>();
  for(const [i,g] of batch.entries()){
    const a=Math.round(g.x),b=Math.round(g.y),key=species(g.key),list=shapes[key]!;
    const start=Number(firstForm(g,span));
    // 樹蕨只有一個葉輪，四塊地磚的交會處很容易看出同一張圖。
    // 各磚可獨立算出靠角落的優先冠形，遇到同磚鄰株仍以錯開為先。
    const corner=key==='fern-tree'&&Math.abs(g.x/span-Math.round(g.x/span))<.2
      &&Math.abs(g.y/span-Math.round(g.y/span))<.2;
    const preferred=corner ? (Math.floor(g.x/span)&1)*4+(Math.floor(g.y/span)&1) : undefined;
    const costs=list.map(({family})=>Number(preferred===undefined ? (family&1)!==start : preferred!==family));
    // 相同冠形即使接了另一副根盤，行走時仍容易認成同一棵。先錯開樹冠，再選幹根。
    for(let j=i-1;j>=0;j--){
      const q=batch[j]!;
      if(g.y-q.y>310)break;
      if(species(q.key)!==key)continue;
      const d=(q.x-g.x)**2+(q.y-g.y)**2;
      if(d>=310**2)continue;
      const n=picked.get(q)!.slot;
      for(let k=0;k<list.length;k++)if(list[k]!.family===list[n]!.family){
        costs[k]=costs[k]!+(k===n?12:8)*(2-d/310**2);
      }
    }
    let slot=Math.floor(sample(a,b,7181)*list.length);
    for(let j=1,first=slot;j<list.length;j++){
      const k=(first+j)%list.length;
      if(costs[k]!<costs[slot]!)slot=k;
    }
    // 三種林下構圖先避開同樹形的近鄰，再避開別種樹下剛用過的圖。雪地仍由 bedding 留白。
    const cost=[0,0,0];
    for(let j=i-1;j>=0;j--){
      const q=batch[j]!;
      if(g.y-q.y>245)break;
      const d=(q.x-g.x)**2+(q.y-g.y)**2;
      if(d>245**2)continue;
      const other=picked.get(q)!;
      const weight=q.key!==g.key?1:other.slot===slot?16:4;
      cost[other.col]=cost[other.col]!+weight*(2-d/245**2);
    }
    const seed=Math.floor(sample(a,b,714)*3);
    let col=seed;
    for(let k=1;k<3;k++){
      const option=(seed+k)%3;
      if(cost[option]!<cost[col]!)col=option;
    }
    picked.set(g,{slot,col});
  }
  return picked;
}

// 先完成整塊林地的取樣，再換掉沿路會撞形的樹。遠處換了一株，不能連帶改變同磚的其他樹。
// 同一個路口從哪邊來都只有一副幹冠，換季仍由原本的樹種選擇葉相。
export function formsFor(tile:readonly Growth[],term:Term|undefined,span:number) {
  const picked=localForms(tile,term,span);
  for(const [tree,choice] of picked){
    const entry=roadCrowns.get(Math.round(tree.y)*100000+Math.round(tree.x));
    if(entry===undefined)continue;
    const key=species(tree.key), slot=entry%10;
    if(treeKinds[Math.floor(entry/10)]===key && shapes[key]?.[slot])choice.slot=slot;
  }
  return picked;
}

// 勘地留的是以腳點為中心的空間。歪幹樹按較遠的樹冠邊界縮放，翻面時仍踩在原位。
export function fitForm(g:Growth, img:{width:number;height:number}, key?:string) {
  const [,center,foot]=footprints[key??g.key]??[1,.5,.97];
  const dx=(center-.5)*(g.flip?-1:1);
  const k=Math.min(g.w/(1+2*Math.abs(dx))/img.width,g.h/img.height,.5);
  const w=img.width*k,h=img.height*k;
  return {w,h,x:g.x-dx*w,foot};
}

// 北半球，溼潤的背陽坡比較能留住蕨葉。平地不論坡向，針葉林、裸岩和水濱各自保留原來的限制。
// 數值只調林下圖的混生機率與範圍，樹的位置、樹高、季節和碰撞不變。
const unit=(n:number)=>Math.max(0,Math.min(1,n));
export function hillside(r:Realm,u:number,v:number,rain=annualRain(u,v)){
  const {slope,south}=terrainSlope(r,u,v);
  const steep=Math.min(1,slope/.22);
  const exposure=steep*south;
  const wet=unit((rain-850)/1200-exposure*.32);
  return {steep,exposure,wet};
}

// 根盤、落枝、伴生草共用一份常年環境。大坡向控制日照，小窪地沿著地表明暗的起伏保水。
// 地貌混合可以跨過泥灘和沙丘的邊緣，真正落腳時仍以這一點的土質為準。
export function forestPatch(r:Realm,x:number,y:number,canopy?:number){
  const u=x/SCALE,v=y/SCALE;
  const mix=habitatMix(r,u,v,'summer'),w=mix.weights;
  const soil=sedimentAt(r,u,v,mix.elevation);
  if(soil&&soil!=='marsh')return;
  const {steep,wet,exposure}=hillside(r,u,v,mix.rain);
  const bank=Math.max(w.河岸,w.溼地);
  const hollow=.5-contour(x,y)/19.5;
  const shade=unit(.16+.52*(canopy??w.森林)+.23*w.森林-.4*exposure);
  const damp=unit(.78*wet+.28*shade+.17*w.霧林+.58*bank+.52*hollow);
  return {mix,bank,shade,damp,steep,exposure};
}

// 闊葉林裡的天窗留枯葉，檜木與臺灣杉腳下則交雜針葉和陰生蕨。溪畔苔石順河岸往林內漸稀。
function litterRow(p:NonNullable<ReturnType<typeof forestPatch>>,roll:number,key?:string):Bed {
  const {bank,shade,damp,mix}=p,w=mix.weights;
  const conifer=key==='taiwania'||key==='red-cypress'||key==='cypress';
  const shore=bank*(.55+.45*damp);
  const moss=damp*damp*(.17+.24*w.霧林);
  const needle=Math.max(w.冷杉林,conifer ? (key==='cypress' ? .46 : .83)*(1-.55*damp) : 0);
  const fern=unit(.08+.45*shade+.62*damp-.55*w.乾坡);
  if(roll<shore)return 3;
  const inland=(roll-shore)/(1-shore);
  if(inland<needle)return 2;
  const leaf=(inland-needle)/(1-needle);
  if(leaf>=1-moss)return 3;
  return leaf<(1-moss)*fern?0:1;
}

// 除了主河和支流，冰斗湖與故事水面也要讓開整幅枝葉。故事河床沿用已算好的圓盤，
// 依 landUse 的海灣、池溪範圍略過遠處的地標，避免每株都掃過全圖的水線。
export function dryForest(r:Realm,x:number,y:number,radius:number){
  const u=x/SCALE,v=y/SCALE,room=radius/SCALE;
  if(!r.dryLand(u,v,room)||inCreek(u,v,room))return false;
  // 冰斗湖岸相鄰取樣點相距不到 .4 格，向外多留半個間距。
  if(Math.abs(u-tarnCenter[0])<6&&Math.abs(v-tarnCenter[1])<5&&
    tarnBank.some(([a,b])=>(u-a)**2+(v-b)**2<(room+.2)**2))return false;
  for(const {site,bed,ditch,inlet} of approaches(r)){
    if(ditch||!bed.length)continue;
    const reach=inlet?2100:1100;
    if(Math.abs(x-site.x)>reach||Math.abs(y-site.y)>reach)continue;
    for(const p of bed)if((x-p.x)**2+(y-p.y)**2<(radius+p.radius+4)**2)return false;
  }
  return true;
}

export function bedding(r:Realm,key:string,at:Habitat['id']|'snow',x:number,y:number,w:number,h:number,col?:number) {
  if(at==='snow'||key==='fir-snow'||key.endsWith('-winter')||!crowns[key])return;
  if(habitatBed[at]===null)return;
  const a=Math.round(x),b=Math.round(y),u=x/SCALE,v=y/SCALE;
  const room=r.verge(u,v,2)*SCALE-10;
  // 圖幅高是寬的一半，腳點在高度的四分之三，最遠的角距根心 5/8 幅寬。
  const limit=Math.min(104,room/.625,Math.max(w*.9,h*.62));
  if(limit<32)return;
  const patch=forestPatch(r,x,y);
  if(!patch)return;
  const {damp,steep}=patch;
  // 先限制圖幅再變化覆蓋，避免大樹一律長出同寬的根盤。
  const span=limit*(.66+.22*sample(a,b,711)+.12*damp)*(1-steep*(.2-.15*damp));
  if(span<32)return;
  if(!dryForest(r,x,y,.625*span))return;
  const row=key==='fir'||key==='juniper'||at==='scrub'?2:litterRow(patch,sample(a,b,716),key);
  // 大坡採同一份棲地高程，平地改看腳邊土丘。坡下積葉朝低處翻面，
  // 以根心為軸略微順坡，保留立葉朝上與原本的 5/8 淨空半徑。
  const east=steep>.12 ? (habitatElevation(u-4,v)-habitatElevation(u+4,v))/100
    : contour(x-28,y)-contour(x+28,y);
  const fall=Math.abs(east)<.12?0:Math.sign(east);
  const tilt=fall*patch.exposure*(.08+.06*damp);
  return {row,col:col??Math.floor(sample(a,b,714)*3),span,fall,tilt};
}

// 先鋪林床再畫田地、水面和車道。用同一片地表的混合權重，沒有沿道路另造的一排樹。
export function humus(cover:readonly number[],belt:number) {
  const [snow,wood,,,sand]=cover;
  return Math.min(1,Math.max(0,(wood!-.06)*1.4))*Math.max(0,1-snow!-sand!)*(.55+.45*belt);
}

export function forestSoil(ctx:CanvasRenderingContext2D,litter:HTMLImageElement,
  wash:(x:number,y:number,w:number,h:number,color:string,alpha:number)=>void,
  x:number,y:number,t:(n:number)=>number,strength:number,r:Realm) {
  if(strength<=.01)return;
  wash(x,y,75+t(8)*43,40+t(9)*30,t(5)<.62?'#453522':'#243922',strength*.5);
  if(t(3)>strength*.68)return;
  // 路和水稍後才蓋上來。用整片枝葉的外接圓量退距，避免碎枝切在路邊。
  const u=x/SCALE,v=y/SCALE;
  const span=Math.min(38+60*t(4),(r.verge(u,v,2)*SCALE-10)/.56);
  if(span<30)return;
  if(!dryForest(r,x,y,.56*span)||r.isLake(u,v))return;
  // 取常年棲地。積雪已計入上面的地表遮罩，換季不會把溪畔的石頭換成落枝。
  const patch=forestPatch(r,x,y);
  if(!patch)return;
  const {mix:{weights:w,elevation:z},damp,exposure}=patch;
  if(Math.max(w.海岸,w.沙丘,w.外海,w.岩坡)>.72||z>3400)return;
  const row=litterRow(patch,t(12));
  if(row===3)wash(x,y,span*.65,span*.28,'#354821',strength*.48);
  ctx.save();
  ctx.globalAlpha=.27+strength*.50;
  // 斷續的落枝順坡錯開。大樹腳下的立葉另畫，不把同一片樹影印在地磚上。
  ctx.translate(x,y);ctx.rotate((t(6)-.5)*.45+.23*exposure);
  if(t(7)<.5)ctx.scale(-1,1);
  const height=span*(.27+.12*damp+.05*t(11));
  ctx.drawImage(litter,Math.floor(t(13)*3)*256,row*128+10,256,117,-span/2,-height/2,span,height);
  ctx.restore();
}
