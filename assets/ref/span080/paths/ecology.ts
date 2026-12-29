/** 🔒 離線逐段檢查，執行與讀表方法見 ecology.md。全程以公尺累計路程，座標維持地圖單位。 */
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, writeSync } from 'node:fs';
import { roads } from '../../../../docs/roads080/routes.json';
import { bridges, culverts } from '../../../../docs/roads080/bridges.json';
import { forks, stations } from '../../../../docs/roads080/crossings.json';
import shape from '../../../../src/content/maps/kingdom-shape.json';
import { kingdom, terrain } from '../../../../src/ui/content.ts';
import { stations as original } from '../../../../src/ui/realm.ts';
import { HALF, Lines, Realm, SCALE, length, paceOf, type Pt, type Shape } from '../../../../src/engine/realm.ts';
import { waterAt } from '../../../../src/engine/creeks.ts';
import { heights } from '../../../../src/engine/landform/index.ts';
import { habitatAt } from '../../../../src/engine/landform/ecology.ts';
import { groundCover } from '../../../../src/ui/world/vegetation.ts';
import { habitatMix } from '../../../map/road051/mix.ts';

const { abs, ceil, hypot, max, min } = Math;
const unit = kingdom.geo.kmPerUnit * 1000;
const gap = 25, jump = 0.2;
const fmt = (n:number, digits=3) => n.toFixed(digits);
const km = (m:number) => fmt(m/1000,5);
const loc = (p:Pt) => p.map(x=>fmt(x,4)).join('／');
const d = (a:Pt,b:Pt) => hypot(b[0]-a[0],b[1]-a[1]);
const between = (a:Pt,b:Pt,t:number):Pt => [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
function point(p:number[]):Pt {
  assert(p.length===2 && p.every(Number.isFinite),'地圖座標有誤');
  return [p[0]!,p[1]!];
}

const open = roads.filter(r=>r.openKey!=='NEVER' && r.level!=='水路').map(r=>({...r,pts:r.pts.map(point)}));
assert(open.length && new Set(open.map(r=>r.id)).size===open.length,'陸路段號重複或空白');
type Road = typeof open[number];
const category = (trail:boolean) => new Lines(open.filter(t=>(t.level==='小徑')===trail).map(t=>t.pts));
// 與 walk.ts 相同的隔離試接。路邊故事的溪床會快取，需在看第一條溪以前換好路口與小站。
const realm = new Realm(kingdom,shape as unknown as Shape,terrain,original,r=>{
  Object.assign(r,{
    roads:category(false), trails:category(true), bridges:[], crossroads:[],
    spots:forks.map(f=>({region:kingdom.regions.findIndex(q=>q.name===f.region),fork:f.fork,mouth:point(f.mouth),at:point(f.at)})),
    stations:r.stations.map(s=>({...s,at:point(stations.find(q=>q.id===s.id)!.at)})),
  });
  return waterAt(r);
}).retreat(Infinity);
const creek = waterAt(realm), field = heights();
const water = (p:Pt) => !realm.isLand(...p)?'海':realm.isLake(...p)?'湖':realm.rivers.near(...p,HALF.river)?'幹流或湖岸':creek(...p)?'溪或池':'';
const sites = [...bridges.map(b=>({...b,p:point(b.at)})),
  ...culverts.map((c,i)=>({...c,p:point(c.at),id:'C'+String(i+1).padStart(2,'0')}))];

// 折點不可省略。兩次取樣共用同一個里程系，投影不使用舊表的公里位置。
type Dot = {p:Pt,m:number};
function lineOf(road:Road) {
  const legs:{a:Pt,b:Pt,m:number,size:number}[]=[];
  let total=0;
  for(let i=1;i<road.pts.length;i++){
    const a=road.pts[i-1]!,b=road.pts[i]!,size=d(a,b)*unit;
    if(!size)continue;
    legs.push({a,b,m:total,size});
    total+=size;
  }
  assert(total>0 && abs(total-length(road.pts)*unit)<1e-6,road.id+' 路長有誤');
  function samples(perUnit:number){
    const out:Dot[]=[{m:0,p:legs[0]!.a}];
    for(const {a,b,m,size} of legs) {
      const n=ceil(d(a,b)*perUnit);
      for(let i=1;i<=n;i++)out.push({m:m+size*(i/n),p:i===n?b:between(a,b,i/n)});
    }
    return out;
  }
  const marks=sites.filter(s=>s.road===road.id).map(s=>{
    let best=Infinity,m=0,p=s.p;
    for(const leg of legs){
      const {a,b,size}=leg,dx=b[0]-a[0],dy=b[1]-a[1];
      const t=min(1,max(0,((s.p[0]-a[0])*dx+(s.p[1]-a[1])*dy)/(dx*dx+dy*dy)));
      const hit=between(a,b,t),dist=d(hit,s.p);
      if(dist<best){ best=dist; p=hit; m=leg.m+t*size; }
    }
    return {m,p,id:s.id,river:s.river};
  }).sort((a,b)=>a.m-b.m);
  return {total,marks,samples};
}

// 同一棲地可兼有多種地貌。獨立適性用最大分量差，互斥地色用總變差，不用第一名換人當作瞬切。
type Values = Readonly<Record<string,number>>;
function check(v:Values,normalized:boolean,p:Pt){
  const values=Object.values(v);
  assert(values.length && values.every(n=>Number.isFinite(n)&&n>=-1e-8&&n<=1+1e-8),'權重超界 '+loc(p));
  if(normalized)assert(abs(values.reduce((a,b)=>a+b,0)-1)<1e-6,'地表未正規化 '+loc(p));
}
function changes(a:Values,b:Values) {
  let delta=0,key='',sum=0;
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
    const n=abs((a[k]??0)-(b[k]??0));
    sum+=n;
    if(n>delta){delta=n;key=k;}
  }
  return {delta,key,tv:sum/2};
}
function scene(p:Pt) {
  const mix=habitatMix(realm,...p,'first');
  check(mix.weights,false,p);
  check(mix.ground,true,p);
  check(mix.plants,false,p);
  check({density:mix.density,lush:mix.lush},false,p);
  const tone=groundCover(realm,...p,'first'), winter=groundCover(realm,...p,'winter');
  for(const row of [tone,winter]){
    assert(row.every(n=>n>=-1e-8 && n<=1+1e-8) && abs(row.reduce((a,b)=>a+b,0)-1)<1e-6,'地磚色盤有誤 '+loc(p));
  }
  return {p,mix,tone,winter,woods:realm.isWoods(...p),name:habitatAt(realm,...p).name,base:realm.biomes(...p)};
}
type Scene = ReturnType<typeof scene>;
function compare(a:Scene,b:Scene) {
  const weights=changes(a.mix.weights,b.mix.weights), ground=changes(a.mix.ground,b.mix.ground);
  const plants=changes(a.mix.plants,b.mix.plants);
  const density=abs(a.mix.density-b.mix.density), lush=abs(a.mix.lush-b.mix.lush);
  const tv=(x:number[],y:number[])=>x.reduce((s,v,i)=>s+abs(y[i]!-v),0)/2;
  const base=tv(a.base,b.base),tone=tv(a.tone,b.tone),winter=tv(a.winter,b.winter);
  const top=max(weights.delta,ground.tv,plants.delta,density,lush,tone,winter);
  const key=top===weights.delta?'棲地 '+weights.key:top===ground.tv?'地表 '+ground.key:top===plants.delta?'植被 '+plants.key:top===density?'疏密':top===lush?'草叢':top===tone?'地磚':'冬季地磚';
  // 彎道外側兩點可能距離更長。超過 25 公尺按實際距離折算，不放大內側的短步。
  const factor=min(1,gap/(unit*d(a.p,b.p)));
  return {key,score:top*factor,base:base*factor,tone:tone*factor,winter:winter*factor,delta:weights.delta*factor,tv:ground.tv*factor};
}

// 全表只由 --samples 送到標準輸出。專案內的兩份小表須明示 --write 才會更新。
const details=process.argv.includes('--samples');
const csv=(row:(string|number)[])=>row.map(String).map(v=>/[",\r\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')+'\n';
const summary=[['段號','路名','起點','終點','開放','公里','路心樣點','每向步數','雙向步行','低點公尺','高點公尺','最高縱坡%','超8%公里','超10%公里','林內公里','林界次數','路心水面公里','水面段數','表列過水點','垂足碰水','未列水面段','路心地景依初見','路心換類次數','舊地貌最大總變差','棲地分量最大差','地表最大總變差','地磚最大總變差','冬季地磚最大總變差','新最大變化','最大處里程','最大處帶別','最大處座標','最大處項目','新突變步數','過水代號依里程']];
const alerts=[['段號','起點','終點','項目','帶別','自公里','至公里','代表點公里','代表點座標','測值','說明']];
if(details)writeSync(1,'\ufeff'+csv(['段號','公里','帶別','x','y','路心海拔公尺','路心地表縱坡%','生態格高程公尺','雨量毫米','林內','水面','地景','與前點最大差','變化項目','棲地','地表','植被適性','疏密','草叢','地磚配色','冬季地磚配色']));
let steps=0, dots=0, oldChanges=0, newChanges=0, bad=0;
const bands=['路心','左側','右側'] as const;
type Band=typeof bands[number];

for(const road of open) {
  const {samples,marks,total}=lineOf(road);
  const report=(kind:string,band:Band,a:number,b:number,peak:Dot,value:string,note:string)=>{
    alerts.push([road.id,road.from,road.to,kind,band,km(a),km(b),km(peak.m),loc(peak.p),value,note]);
  };
  // 保留實際落腳點。偏離時記下兩頭各自首次失敗的座標，繼續檢查其他道路。
  const foot=samples(SCALE);
  steps+=foot.length-1;
  function walk(dir:1|-1) {
    const start=dir>0?0:foot.length-1;
    let p=foot[start]!.p;
    for(let i=start+dir;i>=0 && i<foot.length;i+=dir) {
      const dot=foot[i]!,q=dot.p,pace=paceOf(realm.ground(...p));
      const next=pace?realm.step(...p,(q[0]-p[0])/pace,(q[1]-p[1])/pace):{x:p[0],y:p[1]};
      p=[next.x,next.y];
      if(d(q,p)>1e-7 || realm.ground(...q)==='b'){
        report(dir===1?'正向受阻':'反向受阻','路心',dot.m,dot.m,dot,realm.ground(...q),'實際落點 '+loc(p));
        return false;
      }
    }
    return true;
  }
  const walked=[walk(1),walk(-1)].every(Boolean);
  if(!walked)bad++;
  // 在乾、溼樣點之間夾取岸界。配對只認同一段且垂足在水面內的橋涵。
  function bank(u:Dot,v:Dot) {
    let a=u,b=v;
    for(let k=0;k<24;k++) {
      const mid={m:(a.m+b.m)/2,p:between(a.p,b.p,.5)};
      if(water(mid.p)) b=mid; else a=mid;
    }
    return a.m;
  }
  let wetLength=0,contacts=0,missing=0;
  const seen=new Set<string>();
  for(let i=0;i<foot.length;i++){
    const first=foot[i]!;
    if(!water(first.p))continue;
    const left=i?bank(foot[i-1]!,first):0;
    while(i+1<foot.length && water(foot[i+1]!.p))i++;
    const right=i+1<foot.length?bank(foot[i+1]!,foot[i]!):total;
    const hits=marks.filter(s=>left<=s.m && s.m<=right);
    contacts++;wetLength+=right-left;
    for(const s of hits)seen.add(s.id);
    if(!hits.length){
      missing++;
      report('未列過水','路心',left,right,first,fmt(right-left,1)+' 公尺',water(first.p));
    }
  }
  for(const s of marks) {
    assert.equal(seen.has(s.id),!!water(s.p),s.id+' 岸界取樣需加密');
    if(!seen.has(s.id))report('垂足無現成水面','路心',s.m,s.m,s,s.id,s.river);
  }

  const path=samples(unit/gap), names=new Set<string>(), trail=road.level==='小徑';
  const offset=(trail?HALF.trail:HALF.road)+1;
  const earlier:Scene[]=[];
  function along(i:number,t:number) {
    if(t<=0)return path[0]!.p;
    if(t>=total)return path.at(-1)!.p;
    while(path[i]!.m>t)i--;
    while(path[i+1]!.m<t)i++;
    const a=path[i]!,b=path[i+1]!;
    return between(a.p,b.p,(t-a.m)/(b.m-a.m));
  }
  let low=Infinity, high=-Infinity, maxGrade=0, over8=0, over10=0, forest=0, edges=0, labels=0;
  let slope:{a:number,peak:Dot,value:number}|undefined;
  let baseMax=0, deltaMax=0, tvMax=0, toneMax=0, winterMax=0, flagged=0, lastHeight=0;
  let largest={score:-1,key:'',band:'',m:0,p:path[0]!.p};
  function endSlope(b:number) {
    if(!slope)return;
    report(slope.value>10?'超過 10%':'超過 8% 至 10%','路心',slope.a,b,slope.peak,fmt(slope.value)+'%', '地表縱坡絕對值，含河床');
    slope=undefined;
  }
  for(const [i,dot] of path.entries()){
    const {p,m}=dot, [x,y]=p, prev=path[i-1], h=field.elevation(x,y);
    assert(Number.isFinite(h),road.id+' 高程有誤 '+loc(p));
    low=min(low,h);high=max(high,h);
    const dist=prev?m-prev.m:0, grade=prev?100*(h-lastHeight)/dist:0, steep=abs(grade);
    lastHeight=h;
    maxGrade=max(maxGrade,steep);
    if(prev && steep>8){
      over8+=dist;
      if(steep>10)over10+=dist;
      if(slope && (slope.value>10)!==(steep>10))endSlope(prev.m);
      if(!slope)slope={a:prev.m,peak:dot,value:0};
      if(steep>slope.value){slope.value=steep;slope.peak=dot;}
    }else endSlope(prev?.m??0);

    // 過彎看前後一格的割線。x 向東、y 向南，左法線為 (dy,-dx)。
    const a=along(i,m-unit),b=along(i,m+unit),norm=d(a,b);
    assert(norm>0,road.id+' 法線不明 '+loc(p));
    for(const [j,band] of bands.entries()) {
      const move=(j===0?0:j===1?offset:-offset)/norm;
      const q:Pt=[x+(b[1]-a[1])*move,y-(b[0]-a[0])*move], current=scene(q), prior=earlier[j];
      const diff=prior?compare(prior,current):null;
      earlier[j]=current;
      if(!j) {
        names.add(current.name);
        if(prior && prior.name!==current.name)labels++;
        if(prior && prior.woods!==current.woods)edges++;
        forest+=dist*(Number(prior?.woods??false)+Number(current.woods))/2;
      }
      if(prior && prev && diff) {
        baseMax=max(baseMax,diff.base);deltaMax=max(deltaMax,diff.delta);tvMax=max(tvMax,diff.tv);
        toneMax=max(toneMax,diff.tone);winterMax=max(winterMax,diff.winter);
        if(diff.score>largest.score)largest={score:diff.score,key:diff.key,band,m,p:q};
        const old=diff.base>=jump, fresh=diff.score>=jump;
        if(old)oldChanges++;
        if(fresh){newChanges++;flagged++;}
        if(old || fresh){
          // 以一公尺重掃跨界處，分辨數十公尺內平滑變色和一步跳色。
          const count=ceil(unit*d(prior.p,q));
          let last=prior, peak=0;
          for(let n=1;n<=count;n++){
            const next=scene(between(prior.p,q,n/count));
            peak=max(peak,compare(last,next).score);
            last=next;
          }
          report(fresh?'新權重急變':'舊地貌急變',band,prev.m,m,{p:q,m},fmt(diff.score,5),
            diff.key+'，地磚差 '+fmt(diff.tone,5)+'，新一公尺最大差 '+fmt(peak,5)+'，舊地貌差 '+fmt(diff.base,5)+'，'+prior.name+' → '+current.name+'，前點 '+loc(prior.p));
        }
      }
      if(details){
        const {elevation,rain,weights,ground,plants,density,lush}=current.mix;
        const values=(v:Values)=>Object.entries(v).map(([k,n])=>k+'='+fmt(n,5)).join(' ');
        writeSync(1,csv([road.id,km(m),band,fmt(q[0],6),fmt(q[1],6),j?'':fmt(h),j||!i?'':fmt(grade),fmt(elevation),fmt(rain),
          Number(current.woods),water(q),current.name,diff?fmt(diff.score,5):'',diff?.key??'',values(weights),values(ground),values(plants),fmt(density,5),fmt(lush,5),current.tone.map(v=>fmt(v,5)).join(' '),current.winter.map(v=>fmt(v,5)).join(' ')]));
      }
    }
  }
  endSlope(total);
  dots+=path.length;
  summary.push([road.id,road.name,road.from,road.to,road.openKey,km(total),String(path.length),String(foot.length-1),walked?'通':'受阻',
    fmt(low,1),fmt(high,1),fmt(maxGrade),km(over8),km(over10),km(forest),String(edges),km(wetLength),String(contacts),String(marks.length),
    String(seen.size),String(missing),[...names].join('、'),String(labels),fmt(baseMax,5),fmt(deltaMax,5),fmt(tvMax,5),fmt(toneMax,5),fmt(winterMax,5),fmt(largest.score,5),
    km(largest.m),largest.band,loc(largest.p),largest.key,String(flagged),marks.map(s=>s.id).join('、')]);
}
for(const [name,rows] of [['ecology.csv',summary],['alerts.csv',alerts]] as const){
  const file=import.meta.dir+'/'+name;
  assert(rows.every(row=>row.length===rows[0]!.length),name+' 欄數不符');
  const text='\ufeff'+rows.map(csv).join('');
  if(process.argv.includes('--write'))writeFileSync(file,text);
  else assert(readFileSync(file,'utf8')===text,name+' 與量測不同，請複查');
  console.error(name,rows.length-1,'筆');
}
console.error(open.length,'段，路心',dots,'點，三帶共',dots*bands.length,'點。單向計',steps,'步，受阻',bad,'段。舊地貌急變',oldChanges,'步，新權重急變',newChanges,'步。');
if(bad)process.exitCode=1;
