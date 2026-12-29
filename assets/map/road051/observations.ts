import { SCALE as S, type Realm, type Pt } from '../../../src/engine/realm.ts';
import type { Term } from '../daylight/calendar.ts';

/** at 是路上的觀察位置，mark 是乾地上的景物。圖鑑物種不一定會現身，岩岸可以只見棲地。 */
export interface FieldSite {
  road:string; ref:string; zone:'edge'|'hill'|'grass'|'river'|'tide';
  at:Pt; mark:Pt; key:string; h:number; w?:number;
}
export const sites:readonly FieldSite[]=[
  {road:'east-gate',ref:'rain-tree',zone:'edge',at:[607.18297,800.02312],mark:[607.20794,797.08323],key:'rain-tree',h:120},
  {road:'mill-river-3',ref:'tree-fern',zone:'river',at:[579.48632,646.07961],mark:[576.54702,646.01512],key:'fern-tree',h:106},
  {road:'pass-east-1',ref:'muntjac',zone:'hill',at:[618.91125,458.84000],mark:[617.30369,456.37842],key:'muntjac',h:27,w:28},
  {road:'pass-east-2',ref:'black-bear',zone:'hill',at:[634.19571,452.60607],mark:[632.91632,449.95905],key:'rock-a',h:37},
  {road:'haul-road-1',ref:'sorrel',zone:'hill',at:[588.96625,341.38125],mark:[587.81132,343.01408],key:'fern',h:24},
  {road:'tower-hill',ref:'mikado',zone:'hill',at:[567.40000,303.52375],mark:[565.62276,304.44104],key:'mikado',h:19,w:28},
  {road:'cloud-road-3',ref:'sika',zone:'grass',at:[846.02864,622.12477],mark:[844.82461,619.44263],key:'rock-b',h:31},
  {road:'pasture-cliff',ref:'arrow-bamboo',zone:'grass',at:[927.97365,600.82462],mark:[927.91095,597.88528],key:'reed',h:33},
  {road:'cliff-star-1',ref:'grey-faced-buzzard',zone:'grass',at:[1014.76875,583.68375],mark:[1011.83036,583.58645],key:'rock-a',h:25},
  {road:'cliff-star-2',ref:'fir',zone:'grass',at:[1010.58795,462.00182],mark:[1008.64201,461.53996],key:'fir',h:113},
  {road:'oak',ref:'blue-magpie',zone:'edge',at:[618.74167,802.91250],mark:[619.66931,800.12268],key:'magpie',h:18,w:18},
  {road:'ferry-pass-1',ref:'nightjar',zone:'edge',at:[868.00000,964.61458],mark:[870.50000,964.61458],key:'rock-b',h:26},
  {road:'ferry-pass-2',ref:'civet',zone:'edge',at:[873.96250,993.88783],mark:[876.75024,992.95397],key:'camphor',h:109},
  {road:'harbor-road-1',ref:'honeybees',zone:'edge',at:[603.03906,807.80281],mark:[605.94682,807.36862],key:'lily',h:27},
  {road:'pear-village',ref:'leopard-cat',zone:'edge',at:[894.50250,999.88000],mark:[894.50250,996.94000],key:'leopard-cat',h:19.5,w:25},
  {road:'west-coast-1',ref:'hermit-crabs',zone:'tide',at:[544.91062,1164.80375],mark:[543.97053,1163.03847],key:'rock-a',h:19},
  {road:'bay-road',ref:'screw-pine',zone:'tide',at:[613.06625,1115.82063],mark:[613.68367,1113.91831],key:'basalt',h:52},
  {road:'shore-2',ref:'swallow',zone:'edge',at:[721.55864,1156.70614],mark:[720.68068,1153.90029],key:'reed',h:29},
  {road:'gate-road',ref:'banyan',zone:'edge',at:[761.59921,1146.69237],mark:[758.81008,1145.76266],key:'banyan',h:126},
  {road:'pier-lane',ref:'oyster',zone:'tide',at:[702.96667,1162.32861],mark:[700.46961,1162.20730],key:'rock-b',h:23},
  {road:'dry-road-1',ref:'spike-rush',zone:'river',at:[636.22287,1115.97894],mark:[633.79554,1114.32012],key:'reed',h:29},
  {road:'scale-north',ref:'muntjac',zone:'hill',at:[600.13107,379.36393],mark:[602.79224,378.11421],key:'muntjac',h:27,w:28},
  {road:'ring-south',ref:'black-winged-firefly',zone:'edge',at:[609.60750,809.11625],mark:[607.23311,808.05688],key:'fern',h:25},
  {road:'village-12',ref:'paper-mulberry',zone:'edge',at:[996.57250,1244.16813],mark:[996.48434,1241.22945],key:'rain-tree',h:98},
  {road:'north-bank-west',ref:'prickly-ash',zone:'edge',at:[872.41430,982.11050],mark:[874.64627,984.02411],key:'lily',h:28},
  {road:'north-bank-east',ref:'indigo',zone:'edge',at:[998.51250,1004.35875],mark:[995.93230,1004.03848],key:'fern',h:32},
];

export const stages=['low','rising','high','falling'] as const;
export const terms:readonly Term[]=['first','winter','second','summer'];
export const phases=(s:FieldSite)=>s.zone==='tide'?stages:terms;
export const siteId=(s:FieldSite,time:string)=>'field-verge-'+s.road+'-'+time;
const records=new Map(sites.flatMap(s=>phases(s).map(time=>[siteId(s,time),{site:s,time}] as const)));
export const recordOf=(id:string)=>records.get(id);
export const siteIds=[...records.keys()];

// 每次建路網只篩一次。若沿用舊地圖，只在路心與物件都還相符的地方開放。
const installed=new WeakMap<Realm,{step:number;roads:ReadonlySet<string>|undefined;list:readonly FieldSite[]}>();
export function selectSites(r:Realm,roads?:ReadonlySet<string>) {
  const list=sites.filter(({road,at,mark})=>
    (!roads||roads.has(road)) && r.verge(...at)<=0 && r.verge(...mark)>=1 &&
    r.dryLand(...mark,.65) && ['.','t'].includes(r.ground(...mark)));
  installed.set(r,{step:r.faded,roads,list});
  return list;
}
export function sitesOf(r:Realm) {
  // 退霧會直接更新原本的 Realm，不能把初次出城時還在白霧裡的觀察點永遠排除。
  const active=installed.get(r);
  return active && active.step===r.faded ? active.list : selectSites(r,active?.roads);
}
export function observationAt(r:Realm,x:number,y:number,term:Term,tide:()=>typeof stages[number]) {
  for (const s of sitesOf(r)) {
    if(Math.abs(x-s.at[0])>1.4 || Math.hypot(x-s.at[0],y-s.at[1])>1.4)continue;
    if(!r.fade(...s.mark)&&!r.fade(...s.at))return siteId(s,s.zone==='tide'?tide():term);
  }
}

// 只在地磚產生時配景，讓隔壁地磚也能避開前景。鳥獸留給原有的日夜和足跡機制。
export function fieldScenery(r:Realm,X:number,Y:number,tile:number) {
  const out=[];
  for(const s of sitesOf(r)){
    const x=s.mark[0]*S,y=s.mark[1]*S;
    if(x<X-350 || x>=X+tile+350 || y<Y-350 || y>=Y+tile+350 || r.fade(...s.mark))continue;
    out.push({...s,x,y,flip:s.mark[0]>s.at[0]});
  }
  return out;
}
