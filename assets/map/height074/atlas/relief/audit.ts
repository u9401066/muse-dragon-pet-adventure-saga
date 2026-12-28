import { heights,type Field } from '../../../../../src/engine/landform/index.ts';
import { realm } from '../../../../../src/ui/realm.ts';
import { preview } from './trial.ts';
import { resolve } from 'node:path';
// 只從指定的試驗目錄載入修彎後的高程，不能意外改寫工作樹。
const dir=process.argv[2];
if(!dir)throw Error('請指定試驗目錄');
const path=resolve(dir,'src/engine/landform/index.ts');
const other:Field=(await import(path)).heights(), current=heights().elevation, r=realm();
// --baseline 指向舊版的工作副本，以現有引擎為複測對象。舊試驗則把補丁套在副本上。
const compare=process.argv.includes('--baseline');
const base=compare?other.elevation:current,trial=compare?current:preview(other);
type Hill=(x:number,y:number)=>number;
const edges:[number,number,number,number][]=[];
const worst=(f:Hill,x:number,y:number,dx:number,dy:number)=>{
  let a=f(x,y),b=f(x+dx,y+dy);
  for(let k=0;k<8;k++){
    dx*=.5;dy*=.5;
    const c=f(x+dx,y+dy);
    if(Math.abs(c-a)>Math.abs(b-c))b=c;
    else {a=c;x+=dx;y+=dy;}
  }
  return {x,y,dx,dy,drop:Math.abs(a-b)};
};
function check(f:Hill){
  const row=new Int32Array(1200),found=[];
  let candidates=0;
  for(let j=0;j<1680;j++){
    for(let i=0;i<1200;i++){
      const x=i+.5,y=j+.5,z=Math.round(f(x,y));
      for(const [dx,dy,other] of [[-1,0,row[i-1]!],[0,-1,row[i]!]] as const){
        if(i===0||j===0||Math.abs(z-other)<35)continue;
        candidates++;
        const p=worst(f,x,y,dx,dy);
        if(p.drop>3)found.push(p);
      }
      row[i]=z;
    }
  }
  console.log('初篩、細查超標',candidates,found.length);
  return found.sort((a,b)=>b.drop-a.drop);
}
const before=check(base), after=check(trial);
for(const {x,y,dx,dy} of before)edges.push([x,y,dx,dy]);
console.log('原超標段最大殘差',Math.max(...edges.map(([x,y,dx,dy])=>Math.abs(trial(x,y)-trial(x+dx,y+dy)))));
const spots=[[465,375],[484,377],[450,355],[405,435],[575,425],[685,295],[805,365],[768,378],[655,395],[587,337],[655,440],[765,690],[985,1245]] as const;
for(const [x,y] of spots)if(Math.abs(base(x,y)-trial(x,y))>(compare ? .02 : .01))throw Error('請核對控制點 '+[x,y]);
if(compare) for(const [x,y] of spots)console.log(x,y,base(x,y).toFixed(2),trial(x,y).toFixed(2));
const L=Math.hypot(296,259)*250;
for(let i=12.5;i<L;i+=12.5){
  const p=i/L;
  if(trial(765+296*p,690+259*p)>=(1-p)*930-i*(L-i)/12742000)throw Error('哨塔視線受阻');
}
const summary=[];
for(const [tag,a,b,w,H] of [['北境',190,145,670,400],['風口',680,620,150,150],['路塔',905,1145,170,170],['主脊',382,310,170,170],['東稜',630,252,200,200]] as const){
  const pre=[],post=[],diffs=[];
  let grade=0;
  for(let y=b;y<=b+H;y++){
    const left=[],right=[];
    for(let x=a;x<=a+w;x++){
      const v=trial(x,y),u=base(x,y);
      left.push(Math.round(u));right.push(Math.round(v));
      if(Math.abs(v-u)>.1)diffs.push(v-u);
    }
    pre.push(left);post.push(right);
  }
  for(const l of r.roads.lines)for(let i=1;i<l.length;i++){
    const [x,y]=l[i-1]!,[u,v]=l[i]!,d=Math.hypot(u-x,v-y),n=Math.ceil(4*d);
    if(x<a||x>a+w||y<b||y>b+H)continue;
    let last=trial(x,y);
    for(let j=1;j<=n;j++){
      const next=trial(x+(u-x)*j/n,y+(v-y)*j/n);
      grade=Math.max(grade,Math.abs(next-last)*.4*n/d);last=next;
    }
  }
  console.log(tag,'車道最大縱坡百分比',grade.toFixed(2),'最低與最高改變',diffs.reduce((a,b)=>Math.min(a,b),0).toFixed(1),diffs.reduce((a,b)=>Math.max(a,b),0).toFixed(1));
  summary.push({tag,a,b,w,H,pre,post});
}
await Bun.write(resolve(dir,'trial.json'),JSON.stringify(summary));
await Bun.write(resolve(dir,'edges.json'),JSON.stringify({before,after}));
if(after.length)console.log('另需複核',after.slice(0,3));
const profiles=before.map(p=>{
  const {x,y,dx,dy}=p;
  const profile=Array.from({length:321},(_,k)=>{
    const i=(k-160)*4, u=x+dx*i,v=y+dy*i;
    return [i*250/256,base(u,v),trial(u,v)];
  });
  return {p,profile,now:Math.abs(trial(x,y)-trial(x+dx,y+dy))};
});
await Bun.write(resolve(dir,'profiles.json'),JSON.stringify(profiles));
if(after.length)process.exitCode=1;
