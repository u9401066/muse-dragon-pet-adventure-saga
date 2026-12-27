// 離線查核城門、城外操場與海岬的相對位置。既有目的地只讀。
import { Lines, length, type Pt } from '../../../src/engine/realm.ts';
import { inferredStreams } from '../../../src/engine/landform/network.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { world, z, distance, unit } from '../../../assets/map/roads074/audit/routes.ts';

const dir=process.argv[2];
if(!dir)throw Error('請指定 star-pass 的暫存目錄');
const {water}:{water:Pt[][]}=await Bun.file(dir+'/trial.json').json();
const draft:{path:Pt[]}[]=await Bun.file(import.meta.dir+'/draft.json').json();
const wet=new Lines([...water,...inferredStreams().map(s=>s.path)]);
const planned=new Lines(draft.map(s=>s.path));
function locate(name:string){
  const stop=world.stops.find(s=>s.name===name);
  if(!stop)throw Error(name);
  return stop.at;
}
const city=locate('長明城');
const yard:Pt=[623,816];
const hit=world.roads.near(...yard,4);
const alt=planned.near(...yard,4);
if(!hit||!alt||distance(hit.at,alt.at)>.01)throw Error('兩版路線的接點已變');
const road=world.route(city,hit.at);
const access=[...road,hit.at,yard];
const sites=[locate('學徒庭'),locate('騎士校場'),yard].map((at,i)=>({
  at,km:distance(at,city)*unit,byRoad:length(i===2?access:world.route(city,at))*unit,z:z(...at),
}));
let grade=0;
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const x=yard[0]+i,y=yard[1]+j;
  if(world.isWoods(x,y)||!world.isLand(x,y)||world.isLake(x,y)||wet.near(x,y,1))throw Error('校場需改址');
  grade=Math.max(grade,100*heights().slope(x,y));
}
if(grade>1||hit.d<2)throw Error('坡陡或道路穿過中心區');
const cape:Pt=[1048,1297];
const coast=[[985,1245] as Pt,cape].map(at=>{
  const edge=world.coast.near(...at,60);
  if(!edge||!world.isLand(...at))throw Error('需重查岬角');
  return {at,shore:edge.at,km:edge.d*unit};
});
const report={sites,access,grade,spur:hit.d*unit,coast};
console.log({...report,access:access.length});
await Bun.write(dir+'/sites.json',JSON.stringify(report));
