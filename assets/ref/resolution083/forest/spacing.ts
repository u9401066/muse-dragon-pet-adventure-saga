/** 用固定道路和棲地樣本看樹群。這裡量的是遊戲世界距離，不當作真實森林株距。 */
import {readFileSync,writeFileSync} from 'node:fs';
import {inspect} from '../wild/survey.ts';
import {SCALE as S} from '../../../../src/engine/realm.ts';
import {TILE,type Growth} from '../../../../src/ui/world/land.ts';
import {crowns,species} from '../../../maps/grounding/community.ts';
import {sun} from '../../../map/daylight/sun.ts';
import {habitatAt} from '../../../../src/engine/landform/ecology.ts';

const {world,plan,fixtures}=inspect();
const read=(name:string)=>readFileSync(import.meta.dir+'/'+name+'-first.tsv','utf8').trim().split('\n').slice(1)
  .map(row=>row.split('\t')[1]!.split(',').map(Number) as [number,number]);
const points=[...read('views'),...read('biomes')];
type Tree=Growth&{foot:number};
const season=process.argv[2]??'first';
if(season!=='first'&&season!=='summer'&&season!=='second'&&season!=='winter')throw Error('季節錯誤');
sun.term=season;
const radius=320;
const tiles=new Map<string,Tree[]>();
function tile(i:number,j:number){
  const key=i+'/'+j;
  let t=tiles.get(key);
  if(!t){
    t=plan.sow(key,fixtures).filter(g=>crowns[species(g.key)]).map(g=>({...g,foot:g.y-plan.relief.lift(g.x,g.y)}));
    tiles.set(key,t);
  }
  return t;
}
const stats=()=>({windows:0,empty:0,count:0,dense:0,regular:0,near:[] as number[],pairs:0,touch:0,root:0,hidden:0});
const groups=new Map<string,ReturnType<typeof stats>>();
const group=(name:string)=>{if(!groups.has(name))groups.set(name,stats());return groups.get(name)!};
const hotspots:string[]=[];
const samples:{area:string;x:number;y:number;trees:number[][];touch:number;roots:number;over:number;regular:boolean}[]=[];
for(const [u,v] of points){
  const x=u*S,y=v*S,near:Tree[]=[];
  for(let i=Math.floor((x-2*radius)/TILE);i<=Math.floor((x+2*radius)/TILE);i++)
    for(let j=Math.floor((y-2*radius)/TILE);j<=Math.floor((y+2*radius)/TILE);j++)near.push(...tile(i,j));
  const inside=near.filter(g=>Math.abs(g.x-x)<=radius&&Math.abs(g.y-y)<=radius);
  const area=habitatAt(world,u,v).name;
  const groupsHere=[group('全域'),group(area)];
  for(const a of groupsHere){
    a.windows++;a.empty+=Number(!inside.length);a.count+=inside.length;a.dense+=Number(inside.length>=8);
  }
  const local:number[]=[];
  let roots=0,over=0,touch=0;
  for(const [i,t] of inside.entries()){
    let best=radius;
    for(const b of near)if(b!==t)best=Math.min(best,Math.hypot(b.x-t.x,b.y-t.y));
    local.push(best);
    for(const b of inside.slice(i+1)){
      const dx=t.x-b.x,dy=t.foot-b.foot,w=t.w+b.w,h=t.h+b.h;
      const gap=Math.hypot(dx/(w*.37),(dy-(t.h-b.h)*.62)/(h*.29));
      const root=Math.hypot(dx/Math.min(85,w*.18),dy/Math.min(62,h*.13))<1;
      const stacked=gap<.45;
      if(root)roots++;
      if(stacked)over++;
      if(gap<1)touch++;
      for(const a of groupsHere){
        a.pairs++;a.touch+=Number(gap<1);a.root+=Number(root);a.hidden+=Number(stacked);
      }
    }
  }
  const avg=local.reduce((a,b)=>a+b,0)/local.length;
  const cv=Math.sqrt(local.reduce((a,b)=>a+(b-avg)**2,0)/local.length)/avg;
  const regular=local.length>=6&&!local.includes(radius)&&cv<.13;
  samples.push({area,x:u,y:v,touch,roots,over,regular,trees:inside.map(t=>[t.x-x,t.y-y,t.foot-y,t.w,t.h].map(Math.round))});
  if(roots||over||regular||touch>=10)hotspots.push([u,v,area,inside.length,touch,roots,over,Number(regular)].join('\t'));
  for(const a of groupsHere){a.near.push(...local);a.regular+=Number(regular)}
}
const report=['區域\t樣區\t株次\t空窗\t八株以上\t最近鄰P10\tP50\tP90\t近距未滿80\t遠距220以上\t冠交疊對\t根擠壓對\t冠重合對\t過整齊疑點'];
for(const [name,s] of groups){
  const d=s.near.sort((a,b)=>a-b),p=(n:number)=>d[Math.floor(n*d.length)]?.toFixed(1)??'—';
  report.push([name,s.windows,s.count,s.empty,s.dense,p(.1),p(.5),p(.9),d.filter(v=>v<80).length,d.filter(v=>v>=220).length,s.touch,s.root,s.hidden,s.regular].join('\t'));
}
const output=process.argv[3];
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(samples));
if(output){
  writeFileSync(output+'.tsv',report.join('\n')+'\n');
  writeFileSync(output+'-check.tsv',['格X\t格Y\t區域\t樹\t冠交疊對\t根擠壓對\t冠重合對\t過整齊疑點',...hotspots,''].join('\n'));
}
console.log(report.filter(s=>/全域|闊葉|疏林|霧林/.test(s)).join('\n'));

if(group('全域').root||group('全域').hidden)process.exitCode=1;
