// 僅供離線試鋪。從定案點列取樣，同一彎道換三種底色，並比對整張繪製與分塊繪製。
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { surfaces, lanes, banks } from '../../map/road-surface/sheet.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { SCALE, sample } from '../../../src/engine/realm.ts';
import { roads, signs } from '../../../docs/roads080/routes.json';

const out=process.argv[2];
if (!out) throw Error('請指定試鋪輸出目錄');
mkdirSync(out,{recursive:true});
const tiles={ ...surfaces, meadow:'assets/map/ground-grass.webp', ice:'assets/map/ground-snow.webp' };
const images=Object.fromEntries(Object.entries(tiles).map(([k,p])=>[k,'data:image/webp;base64,'+readFileSync(p).toString('base64')]));
const road=id=>roads.find(r=>r.id===id);
const px=p=>p.map(n=>n*SCALE);
const panel=390;
// 沿整段路累計里程，不能在切塊處重排車痕與草叢。兩邊法線共用相同的弧長。
function section(id,center,level) {
  const r=road(id), profile=lanes[level??r.level];
  if(!profile || r.look==='封住') throw Error('只取開放陸路 '+id);
  const parts=[];
  for(const points of r.drawnParts??[r.pts]) {
    const path=points.map(px), row=[];
    let next=0;
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1], dx=path[i][0]-a, dy=path[i][1]-b, len=Math.hypot(dx,dy);
      for(;next<len;next+=6) row.push([a+dx*next/len,b+dy*next/len]);
      next-=len;
    }
    row.push(path.at(-1));
    const steps=[];
    for (let n=0;n<row.length;n++) {
      const [x,y]=row[n];
      if(Math.max(Math.abs(x-center[0]),Math.abs(y-center[1]))>panel/2+100) continue;
      const [a,b]=row[Math.max(0,n-3)], [c,d]=row[Math.min(row.length-1,n+3)];
      const len=Math.hypot(c-a,d-b);
      const noise=Array.from({length:16},(_,j)=>sample(n,j,469));
      steps.push({x,y,n,nx:(b-d)/len,ny:(c-a)/len,noise});
    }
    if(steps.length)parts.push({steps,...profile});
  }
  return parts;
}
const scenes=[['inn-east',33],['haul-road-2',5],['west-coast-2',126]].map(([id,index])=>{
  const center=px(road(id).pts[index]);
  return {id,center,parts:section(id,center)};
});
const fork=px(signs.find(s=>s.source.startsWith('q4-oar-goes-west ')).at);
scenes.push({id:'fork',center:fork,parts:['post-road','coal-road','post-ferry'].flatMap(id=>section(id,fork,'大道'))});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
  const page=await browser.newPage({viewport:{width:panel,height:panel}});
  const result=await page.evaluate(async ({images,scenes,panel,banks,TILE})=>{
    const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
    const sources={};
    for (const [k,v] of Object.entries(images)) {
      const img=new Image();img.src=v;await img.decode();sources[k]=img;
    }
    // 比較左右、上下接縫與磚內一般相鄰像素的平均色差。
    const seams=[];
    for (const [name,source] of Object.entries(sources)){
      if (name==='meadow'||name==='ice') continue;
      const n=source.width;
      if(n!==256||source.height!==n)throw Error('路磚尺寸錯誤 '+name);
      const brush=canvas(n,n).getContext('2d');brush.drawImage(source,0,0);
      const color=brush.getImageData(0,0,n,n).data;
      for(const axis of ['x','y']){
        let seam=0,rest=0;
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<3;c++){
          const at=u=>color[4*(axis==='x'?y*n+u:u*n+y)+c];
          const delta=Math.abs(at(x)-at((x+n-1)%n));
          if (x===0) seam+=delta; else rest+=delta;
        }
        seams.push({name,axis,ratio:seam*(n-1)/rest});
      }
    }
    function draw(scene,bank,X,Y,w,h){
      const pad=2, el=canvas(w+pad*2,h+pad*2),screen=el.getContext('2d',{alpha:false});
      const road=canvas(el.width,el.height),g=road.getContext('2d');
      screen.translate(pad-X,pad-Y);g.translate(pad-X,pad-Y);
      g.lineJoin=g.lineCap='round';
      const patterns=Object.fromEntries(Object.entries(sources).map(([k,img])=>[k,g.createPattern(img,'repeat')]));
      const fill=(key,alpha)=>{
        screen.fillStyle=patterns[key]??key;screen.globalAlpha=alpha;screen.fillRect(X-pad,Y-pad,w+2*pad,h+2*pad);
      };

      const stroke=(path,key,width,alpha)=>{
        g.globalAlpha=alpha;g.strokeStyle=patterns[key]??key;g.lineWidth=width;g.stroke(path);
      };
      const span=(steps,offset)=>{
        const path=new Path2D();let last=-2;
        for(const p of steps){
          const r=offset(p);
          path[p.n===last+1?'lineTo':'moveTo'](p.x+p.nx*r,p.y+p.ny*r);
          last=p.n;
        }
        return path;
      };
      // 先鋪全部路肩再鋪中心，岔口不會橫過一條草邊。斷續小徑的缺口露出原底。
      const lanes=scene.parts.map(p=>{
        const run=p.steps;
        return {...p,run,path:span(run,()=>0)};
      });
      for(const {path,width,shoulder,run} of lanes){
        for(const [extra,opacity] of [[1.8,.14],[1.32,.26],[.95,.55]]) stroke(path,bank,width+2*shoulder*extra,opacity);
        for (const d of [-1,1]) {
          const edge=span(run,p=>d*(width*.5+shoulder*(.68+p.noise[d+1]*.66)+4*Math.sin(p.n*.22+d)));
          stroke(edge,bank,shoulder*2,.18);
          stroke(edge,bank,shoulder*1.24,.31);
          stroke(edge,bank,shoulder*.65,.46);
        }
      }
      for(const {key,path,width,track,run} of lanes){
        const opacity=track?1:.68;
        stroke(path,key,width+9,.26*opacity);stroke(path,key,width,.58*opacity);
        stroke(path,key,width-8,.78*opacity);stroke(path,'#f1c68e',width-13,key==='avenue'?.13:.19);
        for(const d of [-1,1]){
          const bankLine=span(run,p=>d*(width*.5-2+3.8*Math.sin(p.n*.28+d)+6*(p.noise[12+d]-.5)));
          stroke(bankLine,bank,12,.16);
          stroke(bankLine,bank,6,.32);
        }
        if(key==='cart'){
          const middle=span(run,p=>1.7*Math.sin(p.n*.17));
          stroke(middle,'grass',18,.36);stroke(middle,'grass',11,.72);
          stroke(middle,bank==='snow'?'snow':'meadow',8,bank==='snow'?.61:.32);
          g.fillStyle=patterns[bank==='snow'?'snow':'grass'];g.globalAlpha=.61;
          for(const {x,y,noise} of run){g.beginPath();g.arc(x,y,2+6*noise[9],0,Math.PI*2);g.fill()}
        }
        for(const d of [-1,1]) {
          if(track){
            const rut=p=>d*(track+1.06*Math.sin(p.n*.25+d))+2.1*Math.sin(p.n*.14)+.8*(p.noise[d+6]-.5);
            const groove=span(run,rut), k=key==='avenue'?1:.61;
            stroke(groove,'#643713',13,.18*k);
            stroke(groove,'#442615',5.8,.24*k);
            stroke(span(run,p=>rut(p)+3*Math.sin(.09*p.n)),'#6e401c',3,.26*k);
            g.setLineDash([7,3,17,5,42,12,13,9]);
            stroke(span(run,p=>rut(p)+2.6),'#ffeeae',1.85,.32*k);
            stroke(groove,'#3a2013',2.1,.26*k);
            g.setLineDash([]);
          }
          for(const p of run){
            const n=p.noise,j=d<0?0:6,u=d*(width*.5+n[j]*23-12),x=p.x+u*p.nx,y=p.y+u*p.ny;
            const a=1+4*n[j+2],b=a*.6;
            g.globalAlpha=.13+n[j+3]*.25;g.fillStyle=patterns[n[j+1]>.5?bank:key];
            g.beginPath();g.ellipse(x,y,a*1.58,a*.74,n[j]*Math.PI,0,Math.PI*2);g.fill();
            if(n[j+4]<.55){
              g.globalAlpha=.57;g.fillStyle='#392b19a8';g.beginPath();g.ellipse(x,y,a,b,.37,0,Math.PI*2);g.fill();
              g.fillStyle=bank==='snow'?'#ffffffa1':'#d9bc82af';g.beginPath();g.ellipse(x-.4,y-.9,a*.85,b*.68,.37,0,Math.PI*2);g.fill();
            }
          }
        }
      }
      // 用整路里程決定哪些地方留草。斷點含路肩一起淡出，避免切成硬圓頭。
      if(lanes.every(p=>!p.track)){
        g.globalCompositeOperation='destination-out';g.globalAlpha=1;
        for(const {run,width} of lanes)for(const p of run) {
          const n=p.n%56;
          if(n!==46&&n!==50)continue;
          const r=width*(.94+p.noise[4]*.22);
          const edge=g.createRadialGradient(p.x,p.y,r*.36,p.x,p.y,r);
          edge.addColorStop(0,'#000');edge.addColorStop(.58,'#000b');edge.addColorStop(1,'#0000');
          g.fillStyle=edge;g.fillRect(p.x-r,p.y-r,r*2,r*2);
        }
      }
      fill(bank==='snow'?'ice':'meadow',1);
      fill(bank,bank==='marsh'?.64:.13);
      if(bank==='marsh')fill('#466569',.34);
      screen.globalAlpha=1;screen.drawImage(road,X-pad,Y-pad);
      return el;
    }
    const rows=Object.values(banks), grid=canvas(panel*3,panel*3), proofs=[], checks=[];
    for(const [i,scene] of scenes.entries())for(const [j,bank] of rows.entries()){
      if(i===3&&j!==0)continue;
      const [x,y]=scene.center.map(v=>Math.round(v-panel/2));
      const full=draw(scene,bank,x,y,panel,panel);
      const pieces=canvas(panel,panel), g=pieces.getContext('2d');
      for(let a=Math.floor(x/TILE)*TILE;a<x+panel;a+=TILE)for(let b=Math.floor(y/TILE)*TILE;b<y+panel;b+=TILE){
        g.drawImage(draw(scene,bank,a,b,TILE,TILE),2,2,TILE,TILE,a-x,b-y,TILE,TILE);
      }
      // 同位置比較整張與分塊，量接線兩側四像素的差值。
      const one=full.getContext('2d').getImageData(2,2,panel,panel).data;
      const two=g.getImageData(0,0,panel,panel).data;
      let peak=0,sum=0,count=0;
      for(let u=0;u<panel;u++)for(let v=0;v<panel;v++){
        const near=n=>(n+2)%TILE<4;
        if(!near(x+u)&&!near(y+v))continue;
        for(let c=0;c<3;c++){
          const idx=4*(v*panel+u)+c,diff=Math.abs(one[idx]-two[idx]);
          peak=Math.max(diff,peak);sum+=diff;count++;
        }
      }
      checks.push({id:scene.id,bank,x,y,count,peak,average:count?sum/count:null});
      proofs.push([scene.id+'-'+bank,pieces.toDataURL('image/jpeg',.94)]);
      if(i<3)grid.getContext('2d').drawImage(pieces,i*panel,j*panel);
    }
    proofs.push(['surface',grid.toDataURL('image/jpeg',.94)]);
    return {proofs,checks,seams};
  },{images,scenes,panel,banks,TILE});
  for(const [name,data] of result.proofs)writeFileSync(out+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'));
  writeFileSync(out+'/checks.json',JSON.stringify(result.checks,null,2)+'\n');
  console.table(result.checks);
  console.table(result.seams);
  if(result.seams.some(t=>!Number.isFinite(t.ratio)||t.ratio>1.4))throw Error('週期邊緣色差異常');
  if(result.checks.some(t=>!t.count||t.average>.5))throw Error('分塊接線色差過大或未經過接線');
} finally { await browser.close(); }
