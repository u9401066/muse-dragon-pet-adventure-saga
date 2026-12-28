import type { Data } from './build.ts';
import { plates } from './plates.ts';
declare const atlas:Data;
type Pair=readonly [number,number];
type Scale=[number,string][];
const canvas=document.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
const main=document.querySelector('main')!,sel=document.querySelector('select')!,out=document.querySelector('output')!;
const bytes=(key:string)=>Uint8Array.from(atob(atlas.bytes[key]!),x=>x.charCodeAt(0)).buffer;
const z=new Uint16Array(bytes('z')),cover=new Uint8Array(bytes('cover')),basin=new Uint8Array(bytes('basin')),weather=new Int16Array(bytes('weather'));
const paper='#fbf5e6',ink='#17393a',oak='#834222',green='#176965',gold='#b78349',blue='#176580',wine='#9f361f';
const elev:Scale=[[0,'#81b89e'],[500,'#c0ca8d'],[1000,'#eed89e'],[2000,'#c58c60'],[3500,'#925f50'],[5000,'#b5acb0'],[6200,'#fffcf3']];
const temp:Scale=[[-24,'#594681'],[-10,'#5f79ae'],[0,'#88bec5'],[5,'#cdd6ac'],[10,'#f2cf84'],[13,'#e39158'],[16,'#ac4931']];
const rain:Scale=[[450,'#b9794c'],[700,'#e0ba7c'],[950,'#f4e8b0'],[1250,'#9ec796'],[1600,'#4faca4'],[2100,'#377aa3'],[2900,'#47487a']];
const runoff:Scale=rain.map(([,c],i)=>[[200,350,500,750,1000,1400,2200][i]!,c]);
const slope:Scale=[[0,'#719e85'],[5,'#a5c398'],[10,'#e3d797'],[20,'#dda668'],[35,'#bc7050'],[60,'#8d423c'],[100,'#482a43']];
const seasonal:Scale=rain.map(([,c],i)=>[[100,160,220,300,400,550,820][i]!,c]);
const basins=['#aebe7a','#d89471','#7cc1be','#a8a0c1','#d47f8c','#dfbf75','#e6ddbf'];
const mouths=['墨水河','灰河','王城河','入湖分流','出湖河','鏡湖湖岸','直接入海'];
const globalNames=['銀脊主峰','冰斗湖','衡塔','北倉鎮','無聲穀窖','七井礦場','石磨鎮','風鈴哨塔','星塔','三燈港','灰渡','長明城','潮塔','書塔','雲上牧場','路塔'];
function text(s:string,x:number,y:number,n:number,color=ink,weight=450,align:CanvasTextAlign='left',halo=false){
  ctx.font=weight+' '+n+'px "'+(weight>=600?'Noto Serif CJK TC':'Noto Sans CJK TC')+'","Noto Sans CJK JP",sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';
  if(halo){ctx.strokeStyle='#fff7deed';ctx.lineWidth=5;ctx.strokeText(s,x,y);}
  ctx.fillStyle=color;ctx.fillText(s,x,y);
}
function line(points:readonly Pair[],c:string,w=1,d:number[]=[]){
  ctx.beginPath();for(const p of points)ctx.lineTo(...p);
  ctx.setLineDash(d);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([]);
}
function box(x:number,y:number,w:number,h:number,c:string){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function dot(x:number,y:number,n:number,c:string){ctx.beginPath();ctx.arc(x,y,n,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function flow(a:Pair,b:Pair,c:string){
  ctx.save();ctx.translate(...b);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  line([[-8,-5],[0,0],[-8,5]],c,2.7);ctx.restore();
}
function scaleColor(scale:Scale){
  return Array.from({length:1024},(_,i)=>{
    const value=scale[0]![0]+i/1023*(scale.at(-1)![0]-scale[0]![0]);
    let j=1;while(j<scale.length-1&&value>scale[j]![0])j++;
    const [v,c]=scale[j-1]!,[u,d]=scale[j]!,t=(value-v)/(u-v);
    return [1,3,5].map(k=>parseInt(c.slice(k,k+2),16)*(1-t)+parseInt(d.slice(k,k+2),16)*t);
  });
}
const rgb=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const regions=basins.map(rgb);
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const weatherIndex=(x:number,y:number)=>(Math.floor(y/4)*300+Math.floor(x/4))*7;
const worldIndex=(x:number,y:number)=>Math.floor(y)*1200+Math.floor(x);
function raster(index:number,season:number,v:readonly number[],scale:Scale){
  const [a,b,width]=v as [number,number,number];
  const sheet=document.createElement('canvas'),w=index===5?600:1200;
  sheet.width=w;sheet.height=w*1.4;
  const cx=sheet.getContext('2d')!,image=cx.createImageData(w,sheet.height),pixels=image.data;
  const swatch=scaleColor(scale),lo=scale[0]![0],span=scale.at(-1)![0]-lo;
  const sample=(x:number,y:number)=>z[worldIndex(clamp(x,0,1199),clamp(y,0,1679))]!;
  for(let j=0;j<sheet.height;j++)for(let i=0;i<w;i++){
    const x=a+(i+.5)*width/w,y=b+(j+.5)*width/w,p=worldIndex(x,y),q=4*(j*w+i);
    if(cover[p]!<2){
      const lake=cover[p]===1;
      const k=lake?0:Math.sin(i*.035+j*.02)*2+Math.cos(i*.07+j*.01)*1.4;
      pixels[q]=lake?44:34+k;pixels[q+1]=lake?136:85+k;pixels[q+2]=lake?156:100+k;pixels[q+3]=255;continue;
    }
    const dx=(sample(x+1,y)-sample(x-1,y))/500,dy=(sample(x,y+1)-sample(x,y-1))/500;
    const shade=(1.0+(dx+dy)*1.25)/Math.sqrt(1+5*(dx*dx+dy*dy));
    const sun=clamp(1+(shade-1)*(((index>=2&&index<=5)||index>10) ? .36 : .75),.48,1.25);
    const m=weatherIndex(x,y);
    const value=index===12?100*Math.hypot(dx,dy):index===11?weather[m+2]!:index===3?weather[m]!/10:index===4?weather[m+1]!:index===5?weather[m+3+season]!:z[p]!;
    const col=index===2?regions[basin[p]!]!:swatch[clamp(Math.round((value-lo)*1023/span),0,1023)]!;
    for(let k=0;k<3;k++)pixels[q+k]=(index===1?col[k]!*.42+[218,220,192][k]!*.58:col[k]!)*sun;
    pixels[q+3]=255;
  }
  cx.putImageData(image,0,0);return sheet;
}
const variants:Record<number,string[]>={
  6:['銀脊主峰','冰斗湖','衡塔','北倉鎮','無聲穀窖','七井礦場','石磨鎮','長明城'],
  7:['七井礦場','礦露頭勘查','上坡井區勘查','洗礦回水勘查','爐場勘查'],
  8:['七井礦場','礦露頭勘查','爐場勘查','炭林勘查中心'],
  9:['北倉鎮','衡塔','北倉坑口勘查','北倉爐場勘查'],10:['長明城','七井礦場','石磨鎮','無聲穀窖','北倉鎮','衡塔','銀脊主峰']
};
const offsets:Record<string,Pair>={'銀脊主峰':[-12,-17],'北倉爐場勘查':[-12,6],'北倉鎮':[12,10],'衡塔':[-12,-13],'上坡井區勘查':[-13,-12],'七井礦場':[-13,-7],'雲上牧場':[-12,0],'路塔':[-12,0],'星塔':[-12,0],'灰渡':[-12,0],'冰斗湖':[12,-22],'炭林勘查中心':[-12,12]};
const cargo=[
  [-10,'#673537',6,[],'礦石鐵器下山'],[0,'#09735d',3.5,[],'返程載麥上山'],[10,'#243e98',3.5,[8,4],'另派糧車下山'],
] as const;
function map(index:number,season:number,x:number,y:number,w:number,scale:Scale){
  const page=plates[index]!, [a,b,size]=page.view,s=w/size;
  const xy=([u,v]:Pair):Pair=>[(u-a)*s,(v-b)*s];
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,w*1.4);ctx.clip();
  ctx.drawImage(raster(index,season,page.view,scale),0,0,w,w*1.4);
  ctx.save();ctx.scale(w/1200,w/1200);
  for(const c of atlas.terrain[index]!){
    const major=c.meters%(page.interval!*4)===0;
    ctx.strokeStyle=major?'#5535249c':'#6341205d';ctx.lineWidth=(major?1.45:.78)*1200/w;ctx.stroke(new Path2D(c.path));
  }
  ctx.restore();
  if(index===8)for(const [u,v] of atlas.cells){const [l,t]=xy([u-.5,v-.5]);box(l,t,s+.2,s+.2,'#287149bf');}
  // 只在遠離地名的主等高線上標高程，保留細線給讀圖練習。
  if(page.interval){
    const occupied:Pair[]=(variants[index]??globalNames).map(name=>xy(atlas.sites.find(p=>p.name===name)!.p));
    for(const c of [...atlas.terrain[index]!].reverse()){
      if(c.meters%(page.interval*(size>100?4:2))!==0)continue;
      let used=0;
      for(const m of c.path.matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/g)){
        const u=Number(m[1])*w/1200,v=Number(m[2])*w/1200;
        if(u<50||v<80||u>w-80||v>w*1.4-108||occupied.some(([l,t])=>Math.abs(u-l)<155&&Math.abs(v-t)<66))continue;
        const angle=Math.atan2(+m[4]!-Number(m[2]),+m[3]!-Number(m[1]));
        if(Math.abs(Math.cos(angle))<.6)continue;
        ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan(Math.tan(angle)));
        text(String(c.meters),0,0,15,'#614027',500,'center',true);ctx.restore();
        occupied.push([u,v]);
        if(++used>=3)break;
      }
    }
  }
  const polylines=(paths:readonly (readonly Pair[])[],color:string,width:number,dash:number[]=[],arrows=false)=>{
    for(const path of paths){
      if(size<1200&&!path.some(([u,v])=>u>=a-10&&u<a+size+10&&v>=b-10&&v<b+size*1.4+10))continue;
      const points=path.map(xy);line(points,color,width,dash);
      if(arrows){
        let prev=points[0]!;
        for(const p of points)if(Math.hypot(p[0]-prev[0],p[1]-prev[1])>85){flow(prev,p,color);prev=p;}
      }
    }
  };
  if(size===1200)polylines(atlas.coast,'#e8e0af',index===5?.75:1.9);
  if([1,2,6,7,8,9].includes(index))polylines(atlas.inferred,'#126682a8',size<100?2.1:.85,size<100?[7,5]:[3,2]);
  if(index!==5){
    polylines(atlas.minor,blue,index===1?2.1:1.2);
    polylines(atlas.study,'#0b718a',size<100?3.1:2,[6,3]);
    polylines(atlas.rivers,index===1?'#024666':blue,index===1?4:2.3,[],index===1);
  }
  if(index>=6&&index<10){
    polylines(atlas.routes.map(u=>u.path),paper,6.1);
    polylines(atlas.routes.map(u=>u.path),wine,3.3);
  }
  if(index===10){
    // 三趟車共用原車道。圖上的平行線只為辨明方向。
    const road=atlas.routes.flatMap(r=>r.path.map(xy));
    for(const [offset,color,weight,dashes] of cargo){
      const lane=road.map(([u,v],i):Pair=>{
        const [p,q]=road[Math.max(0,i-5)]!,[x,y]=road[Math.min(road.length-1,i+5)]!;
        const dist=Math.hypot(x-p,y-q)||1;
        return [u-offset*(y-q)/dist,v+offset*(x-p)/dist];
      });
      if(offset!==0)lane.reverse();
      line(lane,paper,weight+2);line(lane,color,weight,[...dashes]);
      let prev=lane[0]!;
      for(const p of lane)if(Math.hypot(p[0]-prev[0],p[1]-prev[1])>67){
        ctx.save();ctx.translate(...p);ctx.rotate(Math.atan2(p[1]-prev[1],p[0]-prev[0]));
        line([[-10,-6],[0,0],[-10,6]],paper,6);line([[-10,-6],[0,0],[-10,6]],color,3.6);ctx.restore();prev=p;
      }
    }
  }
  if(index===6){
    polylines([atlas.northDetour],'#583f32',2,[6,5]);
    const top=xy([654.6,393.8]),base=xy([639.88,404.84]);
    line([top,base],paper,6);line([top,base],wine,3);flow(top,base,wine);
    text('雪坡',top[0]+10,top[1]-8,21,ink,600,'left',true);
  }
  if(index===7||index===8){
    polylines(atlas.lines,'#9b3525',2.4,[8,6],true);
    const p=xy([450,520]);ctx.beginPath();ctx.arc(...p,s*4,0,2*Math.PI);ctx.strokeStyle=ink;ctx.lineWidth=1.4;ctx.stroke();
  }
  if(index===9){
    const p=xy([587,337]);ctx.beginPath();ctx.arc(...p,s*4,0,2*Math.PI);ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
    text('往無聲穀窖',592,1140,22,ink,600,'left',true);
  }
  if(index===5){
    box(12,12,92,42,paper);text(['春','夏','秋','冬'][season]+'季',58,34,23,ink,650,'center');
  }
  if(index===1||index===2){
    for(const [name,x,y] of [['墨水河',240,798],['灰河',892,931],['王城河',622,900],['鏡湖',222,1056]] as const)
      text(name,x*s,y*s,22,'#164966',650,'center',true);
  }
  for(const name of variants[index]??(index===5?['北倉鎮','三燈港']:globalNames)){
    const site=atlas.sites.find(p=>p.name===name)!;
    const [u,v]=xy(site.p),[dx,dy]=offsets[name]??[12,-8],special=name.includes('勘查');
    const label=(name==='爐場勘查'?'小修補爐勘查':name).replace('勘查中心','候選區').replace('勘查','候選地')+
      ([6,7,9,10].includes(index)?' '+Math.round(site.z)+' m':'');
    const n=index===5?15:index<6?18:22;
    const left=u+dx<0||u+dx+label.length*n>w&&dx>0||dx<0&&u>label.length*n;
    dot(u,v,7,paper);dot(u,v,5,special?gold:wine);
    text(label,u+(left?-12:12),v+dy,n,ink,650,left?'right':'left',true);
  }
  if(index!==5){
    const len=page.scale*4*s;
    box(18,w*1.4-66,len+40,50,'#fbf5e6e8');
    text(page.scale+' 公里',38+len/2,w*1.4-50,17,ink,550,'center');
    box(38,w*1.4-36,len,6,ink);box(38+len*.5,w*1.4-35,len*.5-1,4,paper);
    box(w-64,18,46,85,'#fbf5e6e8');text('北',w-41,38,19,ink,650,'center');
    line([[w-41,91],[w-41,57]],ink,3);flow([w-41,91],[w-41,57],ink);
  }
  ctx.restore();ctx.strokeStyle='#a38350';ctx.lineWidth=1.7;ctx.strokeRect(x,y,w,w*1.4);
}
const symbols:Record<number,string[]>={
  1:['#024666 三河與出入湖河','#176580 八條支流','#0b718a 六條勘查水線',`#49879a 推估溪段 ${atlas.inferred.length.toLocaleString('zh-TW')} 段`],
  2:mouths.map((m,i)=>basins[i]+' '+m),
  7:['#b78349 勘查點','#9f361f 糧車道','#176580 推估溪線','#9b3525 地表水流'],
  8:['#287149 候選輪伐區','#9f361f 糧車道','#176580 推估溪線','#9b3525 地表水流'],
  9:['#176580 排水谷線','#9f361f 糧車道','#49879a 推估溪線','#17393a 鎮心一公里圈']
};
function paragraph(value:string,y:number,width:number,n:number,c:string){
  ctx.font='450 '+n+'px "Noto Sans CJK TC","Noto Sans CJK JP",sans-serif';
  let row='';
  for(const token of value.match(/[0-9.,%°−]+[C]?|./gu)!){
    if(ctx.measureText(row+token).width>width&&!/^[，。、？：]/.test(token)){
      text(row,992,y,n,c);y+=n*1.6;row='';
    }
    row+=token;
  }
  text(row,992,y,n,c);return y;
}
function paint(index:number){
  ctx.setTransform(1.5,0,0,1.5,0,0);ctx.lineJoin='round';ctx.lineCap='round';
  box(0,0,1580,1440,paper);box(0,0,1580,9,green);
  const page=plates[index]!,scale=index===3?temp:index===4?rain:index===5?seasonal:index===11?runoff:index===12?slope:elev;
  text('洛恩王國環境誌　　／　　銀脊的糧與火',46,53,26,ink,650);
  text('地理勘查稿　 ·　王國曆 428 年',941,53,20,oak,450,'right');
  const grid=index===5;
  if(grid)for(let i=0;i<4;i++)map(index,i,44+i%2*456,88+Math.floor(i/2)*638,444,scale);
  else map(index,0,44,88,900,scale);
  text('圖版　'+String(index+1).padStart(2,'0')+'　 /　 '+page.tag,992,108,23,green,650);
  text(page.title,990,181,48,ink,650);
  line([[992,239],[1526,239]],gold,2);
  text(page.legend,992,281,23,ink,600);
  const legend=symbols[index];
  if(legend)legend.forEach((entry,i)=>{
    const x=992+i%2*274,y=328+Math.floor(i/2)*37,c=entry.slice(0,7),name=entry.slice(8);
    if(index===2||name.includes('候選輪'))box(x,y-9,28,18,c);
    else if(name.includes('勘查點')||name.includes('圈'))dot(x+13,y,7,c);
    else line([[x,y],[x+32,y]],c,4,/推估|勘查|水流|排水/.test(name)?[6,5]:[]);
    text(name,x+44,y,20,ink);
  });
  else {
    const lo=scale[0]![0],span=scale.at(-1)![0]-lo;
    const grad=ctx.createLinearGradient(992,0,1526,0);
    for(const [v,c] of scale)grad.addColorStop((v-lo)/span,c);
    ctx.fillStyle=grad;ctx.fillRect(992,318,534,27);
    for(const [v] of scale)text(String(v),992+534*(v-lo)/span,366,17,ink,500,'center');
  }
  if(index===6)text('紅實線　糧道　　　褐虛線　繞山舊徑',992,419,20,oak);
  if(index===10)cargo.forEach(([,color,weight,dashes,label],i)=>{
    const x=992+i*182;
    line([[x,418],[x+38,418]],color,weight,[...dashes]);
    text(label,x+45,418,18,color,600);
  });
  if([7,8].includes(index))text('深色圓圈　七井礦場中心一公里範圍',992,419,20,oak);
  if(index===5)text('各幅上北下南　　圖幅寬 300 公里',992,419,20,oak);
  page.notes.forEach(([title,body],j)=>{
    const y=486+227*j;
    text('0'+(j+1),992,y,22,oak,650);text(title,1044,y,28,green,650);
    if(paragraph(body,y+52,522,23,ink)>y+206)throw Error('圖說過長 '+title);
  });
  box(974,1176,570,172,'#e6e8d5');box(974,1176,5,172,green);
  text('換你讀圖',992,1211,22,green,650);paragraph(page.question,1260,514,23,ink);
  line([[44,1374],[1540,1374]],'#af9974',1.3);
  text('王國地形  c284aca3　　地形每格 250 公尺　 ·　氣候每格 1 公里　 ·　候選地尚未設置',45,1406,19,ink);
  text('環境誌　 /　 '+(index+1)+'　—　'+plates.length,1533,1406,19,oak,550,'right');
  canvas.dataset.page=String(index);
}
for(const [i,page] of plates.entries())sel.add(new Option(String(i+1).padStart(2,'0')+'　'+page.title,String(i)));
let zoom=1;
function layout(scale=zoom){
  zoom=clamp(scale,1,7);
  canvas.style.width=Math.floor(Math.min(main.clientWidth,main.clientHeight*1580/1440)*zoom)+'px';
  canvas.style.height='auto';
}
function show(){
  out.textContent='點地圖查海拔與氣候。讀圖時可按＋放大，再滑動查看。';
  paint(sel.selectedIndex);layout(1);main.scrollTo(0,0);
}
canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect(),page=plates[sel.selectedIndex]!;
  let i=(e.clientX-b.left)*1580/b.width-44,j=(e.clientY-b.top)*1440/b.height-88;
  const small=sel.selectedIndex===5,season=small?Math.floor(i/456)+2*Math.floor(j/638):0,w=small?444:900;
  if(i<0||j<0||i>900||j>1260)return;
  if(small){i%=456;j%=638;if(i>w||j>w*1.4)return;}
  const [a,d,size]=page.view,x=a+i*size/w,y=d+j*size/w,p=worldIndex(x,y),q=weatherIndex(x,y);
  if(x>=1200||y>=1680)return;
  const shown=variants[sel.selectedIndex]??(small?['北倉鎮','三燈港']:globalNames);
  const gap=(v:Data['sites'][number])=>Math.hypot(v.p[0]-x,v.p[1]-y);
  const local=atlas.sites.filter(v=>shown.includes(v.name)&&gap(v)<12*size/w).sort((l,r)=>gap(l)-gap(r))[0];
  const where=local?local.name+'　':'';
  if(!cover[p]&&!local){out.textContent='海面';return;}
  const z0=local?.z??z[p]!,c=local?.mean??weather[q]!/10,mm=small?local?.seasons[season]??weather[q+3+season]!:local?.rain??weather[q+1]!;
  out.textContent=where+'（'+(local?.p??[x,y]).map(n=>n.toFixed(1)).join('，')+'）　海拔 '+Math.round(z0).toLocaleString('zh-TW')+' 公尺　年均 '+c.toFixed(1)+'°C　'+(small?['春','夏','秋','冬'][season]+'季':'全年')+'降水 '+Math.round(mm)+' 毫米'+(sel.selectedIndex===11?'　全年流出的水折合 '+Math.round(local?.runoff??weather[q+2]!)+' 毫米':'')+(sel.selectedIndex===2?'　'+mouths[basin[local?worldIndex(...local.p):p]!]:'');
};
sel.onchange=show;
document.querySelector<HTMLButtonElement>('#more')!.onclick=()=>layout(zoom*1.45);
document.querySelector<HTMLButtonElement>('#less')!.onclick=()=>layout(zoom/1.45);
document.querySelector<HTMLButtonElement>('#fit')!.onclick=()=>layout(1);
window.onresize=()=>layout();show();
