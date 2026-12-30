import { sample, SCALE, type Realm } from '../../../src/engine/realm.ts';
import { habitatMix, terrainSlope } from '../../map/road051/mix.ts';
import { annualRain, type Habitat } from '../../../src/engine/landform/ecology.ts';
import type { Growth } from '../../../src/ui/world/land.ts';
import type { Term } from '../../map/daylight/calendar.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';

import { roadCrowns } from './road-crowns.ts';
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

// 北半球，濕潤的背陽坡比較能留住蕨葉。平地不論坡向，針葉林、裸岩和水濱各自保留原來的限制。
// 數值只調林下圖的混生機率與範圍，樹的位置、樹高、季節和碰撞不變。
export function hillside(r:Realm,u:number,v:number){
  const {slope,south}=terrainSlope(r,u,v);
  const steep=Math.min(1,slope/.22);
  const exposure=steep*south;
  const wet=Math.max(0,Math.min(1,(annualRain(u,v)-850)/1200-exposure*.32));
  return {steep,exposure,wet};
}
export function bedding(r:Realm,key:string,at:Habitat['id']|'snow',x:number,y:number,w:number,h:number,col?:number) {
  if(at==='snow'||key==='fir-snow'||key.endsWith('-winter')||!crowns[key])return;
  let row:Bed|null=habitatBed[at];
  if(row===null)return;
  if(row!==3 && (key==='fir'||key==='juniper'||key==='taiwania'||key==='red-cypress'))row=2;
  const a=Math.round(x),b=Math.round(y),u=x/SCALE,v=y/SCALE;
  // 繪圖用實際樹根中心。連同蕨葉及碎石末端一起退到路肩與水線外。
  const {steep,wet,exposure}=hillside(r,u,v);
  const roll=sample(a,b,716);
  // 向陽的闊葉林緣混入乾落葉，水足的背陰坡留蕨叢，溪邊保留苔石。
  if(row===0&&roll<steep*(.16+.28*Math.max(0,exposure))*(1-wet))row=1;
  else if(row===1&&at!=='dry'&&roll<steep*wet*.52)row=0;
  else if(row===2&&at==='cloud'&&roll<steep*wet*.3)row=0;
  const spread=1-steep*(.22-.17*wet);
  const desired=Math.min(104,spread*Math.max(w*.82,h*.54)*(1+.27*sample(a,b,711)));
  const room=r.verge(u,v,2)*SCALE-10;
  const span=Math.min(desired,room*1.64);
  if(span<32)return;
  const radius=.61*span/SCALE;
  if(!r.dryLand(u,v,radius)||inCreek(u,v,radius))return;
  return {row,col:col??Math.floor(sample(a,b,714)*3),span};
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
  const room=.56*span/SCALE;
  if(!r.dryLand(u,v,room)||inCreek(u,v,room)||r.isLake(u,v))return;
  // 取常年棲地。積雪已計入上面的地表遮罩，換季不會把溪畔的石頭換成落枝。
  const {weights:w,elevation:z}=habitatMix(r,u,v,'summer');
  if(Math.max(w.海岸,w.沙丘,w.外海,w.岩坡)>.72||z>3400)return;
  const bank=Math.max(w.河岸,w.溪谷,w.溼地);
  const row=t(12)<bank ? 3 : t(14)<w.冷杉林 ? 2 : t(11)<strength ? 0 : 1;
  if(row===3)wash(x,y,span*.65,span*.28,'#354821',strength*.48);
  ctx.save();
  ctx.globalAlpha=.27+strength*.50;
  // 斷續的落枝順坡錯開。大樹腳下的立葉另畫，不把同一片樹影印在地磚上。
  ctx.translate(x,y);ctx.rotate((t(6)-.5)*.55);
  if(t(7)<.5)ctx.scale(-1,1);
  ctx.drawImage(litter,Math.floor(t(13)*3)*256,row*128+10,256,117,-span/2,-span*.18,span,span*.36);
  ctx.restore();
}
