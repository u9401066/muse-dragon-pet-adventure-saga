// 離線驗稿。量取幾何本身，對照第一版；不改任何行走資料。
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {length, type Pt} from '../../../src/engine/realm.ts';
import {world, distance, unit, write} from '../../../assets/map/roads074/audit/routes.ts';
import {point} from '../../../assets/map/roads074/audit/story.ts';

interface Draft {id:number;name:string;path:Pt[];section:number[][]}
const paths:Draft[]=JSON.parse(readFileSync(import.meta.dir+'/draft.json','utf8'));
const csv='assets/map/roads074/audit/draft.csv';
const rows=(s:string)=>s.trim().split('\n').slice(1).map(line=>line.replaceAll('"','').split(','));
const previous=rows(process.argv[2] ? readFileSync(process.argv[2],'utf8') :
  execFileSync('git',['show','8b914ac18f4bb755429755a174994a04a4ec891b:'+csv],{encoding:'utf8'}));
const next=rows(readFileSync(csv,'utf8'));
const at=(id:number)=>paths[id-1]!.path, km=(id:number)=>length(at(id))*unit;
const peak=(id:number)=>Number(next[id-1]![4]);
function check(good:boolean,note:string){if(!good)throw Error(note);}
check(paths.length===101 && next.length===101 && previous.length===97,'路線筆數已變，請核對差異的分段方式');
for(const {name,id,path,section} of paths){
  const line=next[id-1]!,total=length(path)*unit;
  check(+line[0]! ===id && line[1]===name && Math.abs(total-Number(line[3]))<=.00051 &&
    Math.abs(total-section.at(-1)![0]!)<=.00051,name+' 的 JSON 和里程剖面不符');
  check(peak(id)<=10 && +line[9]! ===0 && ([21,93].includes(id)||+line[8]! ===0),name+' 超過 10% 或越過水面');
}
function sample(id:number,reverse=false,limit=Infinity){
  const path=reverse?[...at(id)].reverse():at(id), step=.025;
  const pts:Pt[]=[];
  let done=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,span=distance(a,b)*unit;
    while(pts.length*step<=Math.min(limit,done+span)){
      const t=(pts.length*step-done)/span;
      pts.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    done+=span;
  }
  return pts;
}
for(const [id,lo,hi] of [[12,120,150],[14,160,195],[15,30,75]] as const){
  const [x,y]=point('岔路旅店');
  const angles=sample(id,false,5).slice(40).map(([a,b])=>(Math.atan2(a-x,y-b)*180/Math.PI+360)%360);
  const min=Math.min(...angles),max=Math.max(...angles);
  console.log(id,'旅店外 1～5 公里方位角',min.toFixed(2),max.toFixed(2));
  check(min>=lo && max<=hi,'方向重疊 '+id);
}
const clearance=Math.min(...sample(12).map(p=>distance(p,point('學徒庭'))))*unit;
console.log('第五號路離學徒庭最近',clearance.toFixed(3),'公里');
check(clearance>=6 && km(12)<=128 && peak(12)<=8,'第五號路離學徒庭過近、過長或過陡');
for(const d of [4,74])console.log(d,'公里',sample(12)[40*d]);
for(const id of [23,36]){
  const gaps=sample(id,id===23,id===23?40:Infinity).map(p=>(world.coast.near(...p,80)?.d??80)*unit).sort((a,b)=>a-b);
  const median=gaps[Math.floor(gaps.length/2)]!,rate=gaps.filter(g=>g<=1).length/gaps.length;
  console.log(id,'離岸中位公里、貼岸比例',median.toFixed(3),(rate*100).toFixed(2)+'%');
  check(id===23 ? median<=1 && Math.abs(km(id)-130)<5 : rate>=.8 && km(id)<=135,'濱海條件未達標 '+id);
}
check(km(25)>=143 && km(25)<=145,'東橋至路塔里程');
check(km(29)>=47.5 && km(29)<=48.5,'北岸至灰渡里程');
check(km(99)>=40 && km(99)<=60 && peak(99)<=8,'運礦道坡度或里程');
check([18,19,20,32].every(id=>peak(id)<=8),'東境或北境有陡段');
check(sample(19).every(p=>world.rivers.near(...p,.12)?.line!==1),'舊渡口方向越過灰河');
check(sample(32,false,1).at(-1)![1]<334 && km(32)>=30 && km(32)<=35,'封閉舊徑未先行向北');
const key=(p:Pt)=>p.join(',');
for(const [a,b,min] of [[8,10,12],[11,10,12],[14,7,24],[17,95,10],[19,95,7],[20,95,30],[21,36,30],[22,23,10],[22,24,10],[12,26,6],[30,7,64],[16,94,32],[23,25,18]] as const){
  const e=new Set(at(a).slice(1).flatMap((p,i)=>[key(p)+'/'+key(at(a)[i]!),key(at(a)[i]!)+'/'+key(p)]));
  const shared=at(b).slice(1).reduce((sum,p,i)=>sum+(e.has(key(p)+'/'+key(at(b)[i]!))?distance(p,at(b)[i]!)*unit:0),0);
  console.log(a,b,'共線',shared.toFixed(3));
  check(shared>=min,'共線太短 '+a+' 與 '+b);
}
const notes:Record<number,string>={
  6:'末彎移向鞍部，望塔點另見通視表',8:'北倉以北併入 10 號，開到塔為分期方案',9:'開到塔為分期方案',10:'開到塔為分期方案',11:'北倉以北併入 10 號',
  12:'第五號路分期方案，東南出旅店，南繞學徒庭，與 26 號共用灰河橋',14:'經燭匠街，南接 7 號，不進長明城',
  15:'東北出旅店後接山腳運糧道',16:'沿 15 號到旅店轉往抄紙橋',17:'牧場前併入舊聯絡道',
  18:'風口循東坡下山',19:'留在灰河東岸',20:'避長陡坡，牧場後沿舊路',
  21:'從西岸岔口接海岸大道，船程另計',22:'共用王城河口渡船',23:'共用河口渡船，港東貼海，路塔前併入 25 號',
  24:'共用王城河口渡船',25:'東橋以南不再折返',26:'第一版大路改編 27 號，本線改走南側',27:'沿用第一版 26 號，舊 27 號取消',
  29:'避開反覆過溪段',30:'併入 7 號南段',32:'先北行至松林候選地，封閉',
  34:'共用 10 號',36:'只計海岸大道，玻璃匠村段另列 98 號',95:'奉茶橋下移，接星塔新末彎',
  96:'僅列北段，向南的封閉舊路另列 100 號',98:'拆自 36 號',99:'新線，碼頭候選地在墨水河東岸',100:'拆自 96 號，封閉',101:'新線，接 21 與 91 號',
};
write('draft-changes','序,第二版路線,第一版同序公里,第二版公里,里程差公里,第一版最大縱坡%,第二版最大縱坡%,說明',
  next.map((line,i)=>{
    const prior=previous[i];
    return [i+1,line[1]!,prior?.[3]??'—',line[3]!,prior?(Number(line[3])-Number(prior[3])).toFixed(3):'—',prior?.[4]??'—',line[4]!,notes[i+1]??'沿用'];
  }));
