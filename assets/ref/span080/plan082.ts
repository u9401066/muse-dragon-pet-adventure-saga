/** 試接 #222 留言 8171682767 的增量。規劃三表仍由 Claude 發布，已換表時直接讀上游。 */
import layout from './changes082.ts';
import * as r from '../../../docs/roads080/routes.json';
import * as b from '../../../docs/roads080/bridges.json';
import * as c from '../../../docs/roads080/crossings.json';

type Road=typeof r.roads[number];
type Method='span'|'ford'|'broken'|'ferry'|'culvert'|'slab'|'none';
type Placement={build:Method;water:'game'|'gully'|'';movedTo?:string};
type Bridge=typeof b.bridges[number]&Placement;
type Drain=typeof b.culverts[number]&Placement;

function updated(s:Road):Road {
  const id=s.id;
  const full=layout.full[id as keyof typeof layout.full];
  if(full)return {...s,...full};
  const edit=layout.splice[id as keyof typeof layout.splice];
  if(!edit)return s;
  const find=(p:number[])=>s.pts.findIndex(v=>v[0]===p[0]&&v[1]===p[1]);
  const start=find(edit.after),end=edit.before?find(edit.before):s.pts.length;
  if(start<0||end<=start)throw Error('找不到試接端點 '+id);
  return {...s,...('to'in edit?{to:edit.to}:{}),km:edit.km,pts:[...s.pts.slice(0,start+1),...edit.pts,...s.pts.slice(end)]};
}
const adopted=r.roads.some(s=>s.id==='pass-spur');
const spur=r.roads.find(s=>s.id==='pass-bridge')!;
export const roads:Road[]=adopted?r.roads:[...r.roads.map(updated),{...spur,...layout.full['pass-spur'],id:'pass-spur',straightKm:.85,kind:'支路',bridges:[],story:[],oldIds:[],note:'關下往梨坡關'}];
export const forks=c.forks.map(f=>({...f,mouth:layout.mouths[f.id as keyof typeof layout.mouths]??f.mouth}));
export const stations=c.stations;
export const {barriers,journeys,oldSaves,moveTraces,moveSights}=r;
const stream=new Set('bay-mouth fifth-long study arch tea rain bell pear-gate ferry gale-span reed confluence paper ridge-ford grain-cart upper-royal south-inn persimmon grey-rope rice-husk wheel second-arch gale-03'.split(' '));
const ford=new Set(['small-11','north-brook','gale-01','gale-02','gale-03']);
// 只有這份試鋪採用 125 m 排水線與路心的交點。正式三表出版後自動退出。
const meeting:Record<string,{at:number[];kmAlongRoad:number}>={
  'reed-isle':{at:[900.25,1193.526],kmAlongRoad:43.365},
  'post-gate':{at:[783.437,839.437],kmAlongRoad:40.443},
  oyster:{at:[483.58,1207.08],kmAlongRoad:42.290},
};
function bridge(p:typeof b.bridges[number]):Bridge{
  const build:Method=ford.has(p.id)?'ford':p.id==='grey-rope'?'ferry':p.id==='fifth-long'||p.id==='fifth-short'?'broken':'span';
  const update=layout.bridges[p.id as 'bell'|'stele'];
  return {...p,...update,...meeting[p.id],build,water:p.id==='story-stone'?'':stream.has(p.id)?'game':'gully'};
}
function crossing(id:'millbrook-ford'|'second-ford',i:number,name:string):Bridge {
  const site=layout.bridges[id],road=roads.find(r=>r.id===site.road)!;
  return {...b.culverts[i-1]!,...site,id,name,status:'新的',opens:road.opens,rank:'踏石',widthFrom:'原涵洞表',roadName:road.name,angleDeg:0,zMid:0,build:'ford',water:'game'};
}
export const bridges:Bridge[]=b.bridges.some(p=>p.id==='second-ford')?b.bridges as Bridge[]:
  [...b.bridges.map(bridge),crossing('millbrook-ford',17,'石磨溪踏石'),crossing('second-ford',23,'第二村溪踏石')];
const skip=new Set([1,16,18,19,22,26,27,28,31,33,37,39,43,44,46,47,49,50,54,55,57,65,69,70,72,73,74,75]);
export const culverts:Drain[]=b.culverts.map((v,k)=>{
  if('build'in v)return v as Drain;
  const i=k+1;
  if(i===17||i===23)return {...v,build:'none',water:'',movedTo:i===17?'millbrook-ford':'second-ford'};
  if(i===2||i===3)return {...v,build:'culvert',water:'gully'};
  if(i===6||i===10)return {...v,build:'ford',water:i===6?'gully':'game'};
  return {...v,build:skip.has(i)?'none':'slab',water:''};
});
