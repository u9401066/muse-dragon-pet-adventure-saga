import { schoolFork } from '../../../src/engine/landform/school-road.ts';
import { school } from '../../../src/engine/landform/school.ts';
/** 離線複算。bun assets/map/roads074/cape-survey.ts */
import { roadTower, coastWalks, straight, throughVillage, stoneBridge } from '../../../src/engine/landform/cape-journey.ts';
import { length, type Pt } from '../../../src/engine/realm.ts';
import { drainage } from '../height074/runoff.ts';
import { world, z, unit, distance } from './audit/routes.ts';

export function* walk(path:readonly Pt[], metres=25) {
  let km=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,d=distance(a,b)*unit,n=Math.ceil(d*1000/metres);
    for(let j=1;j<=n;j++){
      const at:Pt=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
      yield {at,km:km+d*j/n,step:d/n};
    }
    km+=d;
  }
}

// 由路塔往回驗。先試較遠的格點，找得到障礙就不必逐格掃。
function seesTower(p:Pt) {
  const m=distance(roadTower,p)*unit*1000,n=Math.ceil(m/25);
  const top=z(...roadTower)+15,eye=z(...p)+1.6;
  const blocked=(i:number)=>{
    const u=i/n,x=roadTower[0]+(p[0]-roadTower[0])*u,y=roadTower[1]+(p[1]-roadTower[1])*u;
    return z(x,y)+m*m*u*(1-u)/12742000 >= top+(eye-top)*u;
  };
  for(let i=10;i<n;i+=10)if(blocked(i))return false;
  for(let i=1;i<n;i++)if(i%10 && blocked(i))return false;
  return true;
}

export function sightChanges(path:readonly Pt[]){
  let visible=false;
  const changes=[];
  for(const {at,km} of walk(path)){
    const now=seesTower(at);
    if(now!==visible)changes.push({at,km,visible:now});
    visible=now;
  }
  return changes;
}

export function survey(path:readonly Pt[]){
  let peak=0,wet=0,prev=z(...path[0]!);
  for(const {at,step} of walk(path,5)){
    const h=z(...at);
    peak=Math.max(peak,Math.abs(h-prev)/(step*10));
    if(!world.isLand(...at)||world.isLake(...at)||world.rivers.near(...at,.45))wet+=step;
    prev=h;
  }
  return {km:length(path)*unit,peak,wet};
}

// 獨立比較回程。不把近路填進去程路網，避免在封路解除前抄近路。
export function homeward(){
  const road=world.ways[3]!.pts,castle:Pt=[600,800];
  const join=road.findIndex(([x,y])=>x>=950&&y>=1189);
  if(join<0)throw Error('月牙荒地附近路線有變，請重新量回程');
  const trunk=world.route(castle,school);
  const fork=trunk.findIndex(p=>distance(p,schoolFork)<.01);
  if(fork<0 || distance(trunk.at(-1)!,school)>.1)throw Error('校場南口未接回城內');
  // 進校場才沿溪岸往北。回城在南口外轉西，免得把進出山谷的里程多算兩遍。
  const link:Pt[]=[schoolFork,[766,1145],[777,1146],[795,1187],[838,1192],[882,1170],[928,1176],[950,1189],...road.slice(join)];
  const inbound=link.reverse();
  const candidate=[...inbound,...trunk.slice(0,fork).reverse()];
  return {candidate,branch:[...inbound,...trunk.slice(fork+1)],current:world.route(roadTower,castle)};
}

if(import.meta.main){
  const {detour,unsealed}=coastWalks(world.ways[3]!.pts);
  for(const path of [detour,unsealed,straight,throughVillage])console.log(survey(path));
  console.log('視線轉折',sightChanges(detour));
  const {candidate,branch,current}=homeward();
  console.log('現行導航、南口外岔路直接回城各幾公里',length(current)*unit,length(candidate)*unit);
  console.log('路塔到校場',survey(branch));
  drainage(1,({w,count,runoff,area})=>{
    const index=([x,y]:Pt)=>Math.floor(y)*w+Math.floor(x);
    const b=index(stoneBridge);
    console.log('橋下集水平方公里、年均流量估計 m³/s',count[b]!*area,runoff[b]!/31557.6);
    for(const [name,path] of Object.entries({北繞上岸:detour,近路上岸:unsealed,路塔回校場:branch})){
      console.log(name);
      console.log('途經集水達 12 平方公里的格子，合併相鄰格，保留集水面積最大處');
      let end=-1;
      const crossings:{km:number;at:Pt;area:number;flow:number}[]=[];
      for(const {at,km} of walk(path)){
        const size=count[index(at)]!*area;
        if(size<12)continue;
        const flow=runoff[index(at)]!/31557.6;
        const last=crossings.at(-1);
        if(!last || km-end>.375)crossings.push({km,at,area:size,flow});
        else if(size>last.area)Object.assign(last,{km,at,area:size,flow});
        end=km;
      }
      console.log(crossings);
    }
  });
}
