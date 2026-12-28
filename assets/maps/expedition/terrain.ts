/** 沿途地貌。以世界座標分塊，區塊外的樹冠、水線和光影也參與繪製，平移時不會跳動。 */
import { roadY, branches, WIDTH } from './route.ts';
import { frame, drizzle, soar, butterflies, type Detail } from './eco/air.ts';
import { afloat, parr } from './eco/water.ts';

type Paint = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
const SIZE = 512, PAD = 2;
const zones = [
  { floor:'snow', tint:'#8ea8bf47', shade:'#455b774f', light:'#fffdf159', road:'#d8d6c2ad', dust:'#f6faf4', edge:'#596879', water:'#5593a4',
    canopy:['fir-snow','snow-rock','fir-snow','fir','snow-rock'], low:['rock-b','rock-a','reed'] },
  { floor:'grass', tint:'#16442e82', shade:'#122d224f', light:'#c6cc6359', road:'#83643c47', dust:'#ecdb8b', edge:'#483a21', water:'#427f73',
    canopy:['camphor','fern-tree','cypress','taiwania','fern-tree','rain-tree'], low:['tea','fern','fern','lily'] },
  { floor:'grass', tint:'#b7773285', shade:'#65462c4f', light:'#ffdd8059', road:'#e3bc704f', dust:'#ffe5ae', edge:'#6a4228', water:'#598a8e',
    canopy:['cypress','basalt','crag','fir'], low:['reed','reed','reed','lily','rock-a'] },
  { floor:'grass', tint:'#7f723e57', shade:'#3543224f', light:'#f1d77459', road:'#bd783348', dust:'#f6d696', edge:'#694731', water:'#4c8381',
    canopy:['rain-tree','camphor','rain-tree','cypress'], low:['tea','reed','lily','rock-a','fern'] },
  { floor:'dirt', tint:'#fff0bc67', shade:'#8865324f', light:'#fff4ca59', road:'#b4753848', dust:'#fff0bd', edge:'#835838', water:'#22748a',
    canopy:['basalt','cypress','fern-tree','basalt','crag'], low:['reed','fern','lily','rock-b'] },
];

const foothill = { ...zones[1]!, tint:'#84993739', shade:'#48501a58',light:'#edd37157',
  canopy:['camphor','cypress','rain-tree','fir','crag'],low:['fern','tea','reed','lily','rock-b'] };
const snowline=(x:number)=>clamp((x-3100)/2250);
const stationX=(x:number)=>Math.round(x*3/WIDTH)*WIDTH/3;
// 每一格各自取樣，向左折返、跨越快取邊線都取到同一組數字。
function sample(x: number, y: number, seed: number) {
  let a = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ seed;
  a = Math.imul(a ^ a >>> 16, 0x7feb352d);
  a = Math.imul(a ^ a >>> 15, 0x846ca68b);
  return ((a ^ a >>> 16) >>> 0) / 4294967296;
}
const sq = (a: number) => a*a;
const clamp = (x: number) => Math.max(0,Math.min(1,x));
const { sin, cos, abs, floor, ceil } = Math;

// 河心、潮線、橋頭共用同一套座標。山區在崖口上游收束，下游再舒展。
// 舊河原北流入主河，三燈灣南流入海，其他小溪順坡向南。
export function crossings(r:number, left:number, right:number) {
  const list:number[]=[];
  for (let n=floor(left/2400); n<=floor(right/2400); n++) {
    const cx = n*2400 + 1570 + 645*sample(n,r,111);
    if (cx>=left && cx<=right && abs(cx-stationX(cx))>285 && (r===1 || r===3 || sample(n,r,152)<.55)) list.push(cx);
  }
  return list;
}
function hasFalls(r:number,cx:number) {
  return (r===0 && floor(cx/2400)%2===0) || (r===1 && floor(cx/2400)%4===1);
}
function channel(r:number,cx:number,y:number){
  const v=y-roadY(r,cx);
  const bend=hasFalls(r,cx) && v<0 ? clamp((-v-225)/110) : clamp(abs(v)/160);
  return cx+bend*(54*sin(v/132)+8*sin(v/35)+30*sin(y/94+cx));
}
function coastAt(r:number,x:number) {
  const t=roadY(r,x), side=r===4?1:-1;
  let depth=181+46*sin(x/307)+28*sin(x/104)+12*cos(x/24);
  for(const p of branches(r)) {
    const inner=side*(p.y-t);
    if(inner>0 && abs(p.x-x)<420)
      depth+=Math.max(0,inner+125-depth)*sq(cos((p.x-x)*Math.PI/840));
  }
  return t+side*depth;
}

const turn=Math.PI*2;
function ellipse(g:Paint,x:number,y:number,rx:number,ry:number,fill:string){
  g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,turn);g.fill();
}

// 水簾背後的斷層、石壁與潭底只畫一次。瀑頂在原點，落差 116。
const DROP=116, LIP=222;
function rockFace(g:Paint,images:Art,snow:boolean,cx:number,cy:number) {
  g.save();g.translate(cx,cy-LIP);
  const ledge=images[snow?'snow-rock':'crag'];
  const stone=images['rock-b'];
  const ink=g.createLinearGradient(0,0,0,DROP);
  ink.addColorStop(0,'#73797c');ink.addColorStop(.53,'#293441');ink.addColorStop(1,'#10263c');
  g.fillStyle=ink;g.fillRect(-55,0,110,DROP);
  for(const d of [-1,1]){
    if(ledge?.naturalWidth){
      g.save();g.scale(d,1);
      g.drawImage(ledge,15,d<0?-77:-53,146,d<0?194:170);
      g.drawImage(ledge,96,2,109,105);
      // 在內崖以岩紋剖面接過水簾邊，避免小石頭等間距排列。
      g.beginPath();g.moveTo(36,-1);g.lineTo(99,-1);g.lineTo(98,110);g.lineTo(43,110);
      for(let i=11;i>=0;i--) g.lineTo(29+sample(i,d,42)*12,i*10);
      g.closePath();g.clip();
      g.drawImage(ledge,5,-61,125,196);
      g.fillStyle='#19334b48';g.fillRect(30,-1,64,115);
      g.restore();
    }

  }
  const pool=g.createRadialGradient(0,DROP-12,10,0,DROP,64);
  pool.addColorStop(0,'#b3eeed');pool.addColorStop(.6,'#65c2c6b0');pool.addColorStop(1,'#78d4d900');
  g.fillStyle=pool;g.fillRect(-64,DROP-36,128,97);
  // 深淺交錯、分股的瀑面。
  const sheet=g.createLinearGradient(0,-6,0,DROP);
  sheet.addColorStop(0,'#bee7e6');sheet.addColorStop(.04,'#efffff');
  sheet.addColorStop(.25,'#74abbc');sheet.addColorStop(.67,'#b0d5df');
  sheet.addColorStop(1,'#e4fbff');
  for(let i=-43;i<=43;i++) {
    const u=i*.92, bottom=i*1.06+sin(i*2.3)*2;
    g.globalAlpha=.47+.48*sample(i,4,99);
    g.strokeStyle=i%15===2?'#396675':sheet;g.lineWidth=1+2*sample(i,7,92);
    g.beginPath();g.moveTo(u,-7*sample(i,6,23));
    g.bezierCurveTo(i*.68,18,i*.79,65,bottom,DROP+sin(i)*6);g.stroke();
  }
  g.globalAlpha=1;
  for(const d of [-1,1]) for(let i=0;i<7;i++){
    const x=d*(41+sample(i,d,5)*26),y=DROP-2+sample(i,d,1)*22;
    const w=9+sample(i,d,98)*13;
    if(stone?.naturalWidth)g.drawImage(stone,x-w/2,y-w*.6,w,w*.65);
  }
  g.restore();
}

function cascade(g:Paint,cx:number,cy:number,t:number,low:boolean){
  g.save();g.translate(cx,cy-LIP);
  // 以加速曲線帶動瀑絲，石隙間留下暗部。
  g.strokeStyle='#f5ffff';g.lineCap='round';
  for(let i=0;i<(low?16:48);i++){
    const f=(sample(i,1,93)+t*(1.06+sample(i,7,34)*.7))%1;
    const x=(sample(i,8,81)-.5)*77;
    const y=DROP*(.22*f+.78*f*f);
    g.globalAlpha=.26+.53*sin(f*Math.PI);
    g.lineWidth=.7+sample(i,2,97)*2;
    g.beginPath(); g.moveTo(x*(.88+.25*f*f),y);
    g.lineTo(x*(.88+.27*f*f),Math.min(DROP,y+5+19*f));g.stroke();
  }
  g.translate(0,DROP);
  // 潭水的扁圓波逐漸順著下游散去。
  for(let i=0;i<4;i++){
    const a=(t*.67+i*.25)%1;
    g.globalAlpha=(1-a)*.74;g.lineWidth=1.3;
    g.beginPath();g.ellipse(0,a*16,31+a*17,7+a*8,0,.43+a*.5,2.93-a*.68);g.stroke();
  }
  // 外側的泡沫朝潭口散開。細珠的拋物線在潭面結束。
  for(let i=0;i<(low?12:42);i++){
    const a=sample(i,1,13),f=(sample(i,0,22)+t*(1.1+a))%1;
    const u=(sample(i,3,33)-.5)*90, v=sample(i,6,47)*12-6;
    g.globalAlpha=.74-.42*f;
    ellipse(g,u,v+f*8,3+6*f,2+3*a,'#f3ffff');
    ellipse(g,u*(1+f*.33),v-(45+61*a)*f*(1-f),1,1.45,'#ffffff');
  }
  g.globalAlpha=1;
  // 岩壁上的飛沫沿風向散開。降階時兩股霧仍覆蓋左右兩側。
  const plumes=low?2:7;
  for(let i=0;i<plumes;i++){
    const f=(i/plumes+t*.47)%1;
    const wind=8+7*sin(t*.8+cx);
    const x=((i+.5)/plumes-.5)*84+sin(t*1.7+i)*7+wind*f*f,y=2-f*37;
    const mist=g.createRadialGradient(x,y,0,x,y,19+17*f);
    mist.addColorStop(0,'#f7ffff');mist.addColorStop(1,'#ecfdff00');
    g.globalAlpha=.52*sin(f*Math.PI);g.fillStyle=mist;g.fillRect(x-38,y-38,76,76);
  }
  g.restore();
}

// 隨流而下的短線落在同一條河心曲線上，避開橋面及岩岸。
function current(g:Paint,r:number,cx:number,Y:number,h:number,t:number,low:boolean){
  const cy=roadY(r,cx),fall=hasFalls(r,cx),d=r===3?-1:1, f=(y:number)=>channel(r,cx,y);
  const slope=(roadY(r,cx+50)-roadY(r,cx-50))/100;
  const angle=Math.atan(slope);
  const gap=54/Math.cos(angle);
  const delta=coastAt(r,cx);
  if(r===0 && cx>4800 && cy+145>Y && cy+90<Y+h){
    parr(g,f(cy+125)-4,cy+125,t+cx,low);
    if(!low)parr(g,f(cy+113)+14,cy+113,t+2+cx,false);
  }
  g.strokeStyle='#d9ffff';g.lineCap='round';
  for(let i=0;i<6;i+=low?2:1){
    const speed=28+sample(i,r,34)*24;
    const move=t*speed*d+sample(i,1,87)*47;
    for(let k=floor((Y-move-32)/50);k<=(Y+h-move+32)/50;k++){
      const y=k*50+move;
      if(fall && y<cy-LIP+DROP+14 && y>cy-LIP-20)continue;
      const x=(i-2.5)*9+sin(k+i+t)*3;
      const head=f(y)+x, len=6+sample(i,k,11)*11;
      if(abs(y-cy-slope*(head-cx))<gap+len+9)continue;
      if((r===3 || r===4) && (y-delta)*d>0)continue;
      g.globalAlpha=.21+.21*cos(t*2+i+y/33);g.lineWidth=.78+sample(i,k,45);
      g.beginPath();g.moveTo(head,y);
      g.quadraticCurveTo(f(y+len/2)+x+sin(t+i),y+len/2,f(y+len)+x,y+len);g.stroke();
    }
  }
  if(abs(cy-Y-h/2)<h/2+250){
    // 橋墩兩側逆向迴旋，平移後再裁掉橋面的投影。
    g.save();g.translate(cx,cy);g.rotate(angle);
    g.beginPath();g.rect(-88,d===1?53:-128,176,75);g.clip();
    const base=f(cy+d*(gap+10))-cx;
    for(const s of [-1,1]){
      const x=(d*gap*slope+base)*Math.cos(angle)+s*17;
      g.globalAlpha=.95;
      ellipse(g,x,d*55,6.1,2.8,'#b5dee5');
      ellipse(g,x,d*53,4.3,5,'#483933');
      for(let i=0;i<5;i++){
        const j=(t*.92+i*.2)%1;
        g.globalAlpha=.68*(1-j);g.lineWidth=1.4-j*.6;
        g.beginPath();
        g.ellipse(x-s*4*j,d*(60+17*j),5+j*8,2+j*6,angle*.3,s*d*t*2+i,s*d*t*2+i+4.2);g.stroke();
      }
    }
    g.restore();
    if(fall) cascade(g,cx,cy,t,low);
  }
}

// 一波進灘，一波回退。浪尖亮度隨水深衰減，河口留出進水道。
function shoreline(g:Paint,r:number,X:number,Y:number,w:number,h:number,t:number,bridges:number[]) {
  const tide=r===4, d=tide?1:-1;
  const rim=new Path2D(),foam=new Path2D();
  let connect=false;
  const surge=tide?8*sin(t*1.28):0;
  for(let x=floor(X/5)*5-10;x<X+w+12;x+=5) {
    const y=coastAt(r,x);
    if(y<Y-60 || y>Y+h+60 || bridges.some(cx=>abs(x-channel(r,cx,y))<40)) {
      connect=false;continue;
    }
    const v=sin(x/37+t*1.5), noise=sin(x/7+t*1.7)*1.7;
    const a=y+d*((tide?8:21)+surge+3*v+noise);
    if(connect) rim.lineTo(x,a);else rim.moveTo(x,a);
    connect=true;
    const z=a+d*(17+6*v+sin(x/22-t*2)*4);
    if(cos(x/27-t*1.6)>.06) {foam.moveTo(x-3,z+noise);foam.lineTo(x+4,z);}
  }
  g.globalAlpha=1;g.strokeStyle=tide?'#e5fff960':'#e5fff927';g.lineWidth=tide?10:3;g.stroke(rim);
  if(tide){g.strokeStyle='#fcfff9b8';g.lineWidth=2;g.stroke(rim);}
  g.strokeStyle='#dbfff6a6';g.lineWidth=1.4;g.stroke(foam);
}

function flow(g:Paint,r:number,x:number,y:number,w:number,h:number,t:number,low:boolean) {
  const rivers=crossings(r,x-152,x+w+152);
  if(r<3 && !rivers.length)return;
  g.save();
  if(r>=3) shoreline(g,r,x,y,w,h,t,rivers);
  for(const cx of rivers) current(g,r,cx,y,h,t,low);
  g.restore();
}

function paint(g: Paint, r: number, X: number, Y: number, images: Art) {
  const z = zones[r]!, road = (x:number) => roadY(r,x);
  const ends = branches(r).filter(p => abs(p.x-X-SIZE/2) < SIZE/2+720);
  const startX = X-12, startY = Y-12, endX = X+SIZE+12, endY = Y+SIZE+12;
  const bridges=crossings(r,X-630,X+SIZE+630);
  const stream=(cx:number,y:number)=>channel(r,cx,y);
  const coast=r===4,river=r===3,side=coast?1:-1;
  // 在世界座標上混合雪線。若按分塊原點挑整組顏色，草地、車轍與溪水會在第八塊同步變色。
  const biome=(x:number,n:number)=>r===0 && n>=snowline(x)?foothill:z;
  const ink=(key:'edge'|'road'|'dust'|'water',alpha='')=>{
    if(r!==0 || startX>=5350) return z[key]+alpha;
    if(endX<=3100) return foothill[key]+alpha;
    const mix=g.createLinearGradient(3100,0,5350,0);
    mix.addColorStop(0,foothill[key]+alpha); mix.addColorStop(1,z[key]+alpha);
    return mix;
  };
  const bank=(x:number)=>coastAt(r,x);
  const wet = (x:number,y:number,margin=0) =>
    ((coast || river) && (y-bank(x))*side > -margin) ||
    bridges.some(cx=>abs(x-stream(cx,y)) < 47+margin);
  const near = (x:number,y:number,dx:number,dy:number) => {
    const station=stationX(x);
    if(abs(x-station)<dx+145 && abs(y-road(station)+110)<dy+132)return true;
    for (const p of ends) {
      if (abs(p.x-x)>dx+91) continue;
      if (abs(p.x-x)<dx+80 && abs(p.y-y)<dy+88) return true;
      const t=road(p.x);
      if (abs(p.x-x)<dx+30 && y>Math.min(t,p.y)-dy-26 && y<Math.max(t,p.y)+dy+26) return true;
    }
    return abs(y-road(x)) < 49 + dy + dx*.54;
  };
  const stamp = (key:string,x:number,y:number,w:number,h:number,flip=false) => {
    if (x+w/2<startX || x-w/2>endX || y<startY || y-h>endY) return;
    const img=images[key];
    if (!img?.naturalWidth) return;
    if (flip) { g.save(); g.translate(x,y); g.scale(-1,1); g.drawImage(img,-w/2,-h,w,h); g.restore(); }
    else g.drawImage(img,x-w/2,y-h,w,h);
  };
  const wash=(x:number,y:number,a:number,b:number,color:string)=>{
    if (x+a<startX || x-a>endX || y+b<startY || y-b>endY) return;
    g.save(); g.translate(x,y); g.scale(a,b);
    const v=g.createRadialGradient(0,0,0,0,0,1);
    v.addColorStop(0,color); v.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=v; g.fillRect(-1,-1,2,2); g.restore();
  };
  const texture=(key:string,base:string)=>images[key]?.naturalWidth ? g.createPattern(images[key]!,'repeat') ?? base : base;
  const grid=(step:number,pad:number,paint:(x:number,y:number,t:(i:number)=>number)=>void)=>{
    for(let j=floor((Y-pad)/step);j*step<=endY+pad;j++) for(let i=floor((X-pad)/step);i*step<=endX+pad;i++) {
      const t=(n:number)=>sample(i,j,r*271+step*77+n);
      paint((i+t(1))*step,(j+t(2))*step,t);
    }
  };
  const rect=()=>g.fillRect(startX,startY,SIZE+24,SIZE+24);
  g.fillStyle=texture('ground-'+z.floor,['#d1dce5','#78985b','#bfa55e','#a79f6d','#e3c988'][r]!);
  rect(); g.fillStyle=z.tint; rect();
  if(r===0 && X<5600) {
    const alpine=zones[0]!;
    g.fillStyle=texture('ground-grass','#839053');rect();g.fillStyle=foothill.tint;rect();
    // 同一條雪線同時控制地面、樹種和降雪，以世界位置取樣，避免瓦片硬切。
    g.save();g.fillStyle=texture('ground-snow','#d1dce5');
    for(let i=X-12;i<endX;i+=8){
      g.globalAlpha=snowline(i);g.fillRect(i,startY,8,SIZE+24);
    }
    const mist=g.createLinearGradient(3100,0,5350,0);
    mist.addColorStop(0,'#8ea8bf00');mist.addColorStop(1,alpine.tint);
    g.globalAlpha=1;g.fillStyle=mist;rect();g.restore();
  }
  grid(118,275,(x,y,t)=>wash(x,y,124+t(3)*147,53+t(4)*106,t(5)>.55?biome(x,t(9)).shade:biome(x,t(9)).light));
  grid(54,84,(x,y,t)=>wash(x,y,28+t(5)*55,18+t(6)*26,t(7)>.63?biome(x,t(9)).light:biome(x,t(9)).shade));
  const path=(vertical:boolean,from:number,to:number,step:number,f:(s:number)=>number)=>{
    const p=new Path2D();
    for(let s=floor(from/step)*step;s<=to+step;s+=step) {
      if (vertical) p.lineTo(f(s),s); else p.lineTo(s,f(s));
    }
    return p;
  };
  const line=(p:Path2D,color:string|CanvasPattern|CanvasGradient,width:number)=>{
    g.lineWidth=width; g.strokeStyle=color; g.stroke(p);
  };
  g.lineJoin='round'; g.lineCap='round';
  // 碎浪、潮線與水面的反光。橫向河流只繪鏡頭看得見的岸。
  const sea=coast || river;
  for (const cx of bridges) {
    const water=path(true,startY-160,endY+160,9,y=>stream(cx,y)+3*sample(y,cx,17));
    line(water,'#382c1b61',115); line(water,'#ab9777',103); line(water,'#dfd7b3',96);
    line(water,ink('water'),89);
    // 深淺沿河床漸變，窄石灘的碎色打散岸線。
    for(let width=86;width>7;width-=6)line(water,'#15384e16',width);
    for(let y=floor((startY-96)/8)*8;y<endY+96;y+=8){
      const x=stream(cx,y);
      wash(x+sin(y/47)*18,y,39,49,sample(y,r,6)>.5?'#20617e38':'#a0d1b339');
      for(const d of [-1,1]){
        const n=sample(y,d,180);
        wash(x+d*(35+n*16),y,7+n*14,5+n*15,n<.44?'#10283394':'#f3edd787');
        for(let j=0;j<5;j++){
          const seed=sample(y+j,d,329);
          ellipse(g,x+d*(43+seed*16),y+j*1.8,seed*2+.7,seed*1.4+.4,seed<.5?'#3e443e57':'#f3e6c475');
        }
      }
    }
  }
  if (sea) {
    const rim=path(false,startX-150,endX+150,7,x=>bank(x)+sample(x,r,2)*8);
    const bottom=side>0?endY+1000:startY-1000;
    rim.lineTo(endX+170,bottom); rim.lineTo(startX-170,bottom); rim.closePath();
    line(rim,'#60461f4a',36); line(rim,'#efe2b7ad',19);
    g.fillStyle=z.water; g.fill(rim);
    g.save(); g.clip(rim);
    for(let width=148;width>8;width-=7)line(rim,'#98d7c31c',width);
    line(rim,'#b1dacdaa',32); line(rim,'#fffae85e',7);
    grid(91,175,(x,y,t)=>wash(x,y,107+t(3)*65,47,t(4)>.45?'#10384b85':'#6dbfbc80'));
    g.restore();
    // 讓支流穿過沙洲，水紋延續至出海口。
    for (const cx of bridges) {
      let mouth=bank(cx);
      for(let i=0;i<3;i++) mouth=bank(stream(cx,mouth));
      for(let k=-2;k<3;k++) {
        const y=mouth+k*19;
        wash(stream(cx,y),y,61,49,z.water+'e8');
      }
    }
  }
  if (sea || bridges.length) {
    grid(14,41,(x,y,t)=>{
      if(!wet(x,y,-8)) return;
      g.fillStyle=t(3)<.4?'#183f4e4c':'#f0fff766';
      g.fillRect(x-6,y,1+t(4)*12,.4+t(5)*1.1);
      if (t(6)>.89) g.fillRect(x-2,y+3,1+8*t(7),.7);
    });
    // 置入河床石礫與溪岸草叢，比單一色帶更能表現水流出處。
    for (const cx of bridges) for(let y=Y-50;y<endY+50;y+=31) {
      const v=floor(y/31)*31;
      for (const d of [-1,1]) {
        if (sample(v,d,68)<.25) continue;
        const b=v+sample(v,d,36)*21;
        const a=stream(cx,b)+d*(45+sample(v,d,51)*11);
        if ((sea && (b-bank(a))*side>0) || abs(road(a)-b)<53) continue;
        const width=21+sample(v,d,44)*22;
        if (r===0 && sample(v,d,74)<snowline(a)) stamp(sample(v,d,14)>.7?'rock-a':'rock-b',a,b,width*.6,width*.35,d<0);
        else {
          stamp('rock-a',a,b,width*.52,width*.26,d<0);
          if (sample(v,d,83)>.47) stamp(coast?'reed':'fern',a+d*4,b+2,width*.49,width*.46,d<0);
        }
      }
    }
    if (sea) for(let x=startX-70;x<=endX+70;x+=32) {

      const u=x+sample(x,r,48)*20,y=bank(u);
      if (bridges.some(cx=>abs(u-stream(cx,y))<50)) continue;
      if (sample(x,r,77) < (coast ? .38 : .83)) stamp(coast?'tideline':sample(x,r,15)>.5?'bank-b':'bank-a',u,y+9,84,23,sample(x,r,32)>.5);
    }
  }
  // 泥路與輪跡。先畫所有路肩再覆路面，讓交叉口沒有封口線。
  const primary=path(false,startX-90,endX+90,7,x=>road(x)+sample(x,r,174)*2);
  const lanes=[{p:primary,width:78}];
  for(const e of ends){
    const p=new Path2D(), entry=road(e.x);
    p.moveTo(e.x,entry);
    for(let n=1;n<=38;n++) {
      const a=n/38;
      p.lineTo(e.x+sin(a*Math.PI*2)*4+sin(a*Math.PI*8), entry+(e.y-entry)*a);
    }
    lanes.push({p,width:45});
  }
  const soil=texture('ground-dirt','#c39a6d');
  for(const l of lanes) { line(l.p,ink('edge','34'),l.width+14); line(l.p,ink('edge','74'),l.width+5); }
  for(const l of lanes) line(l.p,soil,l.width);
  for(const l of lanes) line(l.p,ink('road'),l.width);
  for(const l of lanes) line(l.p,ink('dust','24'),l.width*.58);
  // 草叢切進路肩，車轍兩側隱約可見散落碎石。
  for(let x=X-36;x<=endX+36;x+=12) {
    const u=floor(x/12)*12;
    if (ends.some(e=>abs(u-e.x)<46) || bridges.some(cx=>abs(u-cx)<88)) continue;
    const mid=road(u),slope=(road(u+15)-road(u-15))/30;
    for(const d of [-1,1]){
      const a=sample(u,d,83), v=mid+d*(41*Math.hypot(1,slope)+7*a);
      if(a<.33) {
        const {low}=biome(u,sample(u,d,552)),key=low[floor(sample(u,d,551)*low.length)]!;
        const w=7+sample(u,d,45)*15;
        stamp(key,u,v+w*.33,w,w*.73,d===1);
      }
      if (a>.72) wash(u,v,19,8,biome(u,a).edge+'69');
    }
  }
  for(const k of [-1,1]) {
    const rut=path(false,startX-40,endX+40,12,x=>road(x)+k*(16+sin(x/105)*1.6)+sample(x,r,841)*1.2);
    line(rut,ink('edge','23'),4); line(rut,ink('dust','42'),1);
  }
  grid(8,10,(x,y,t)=>{
    let edge=abs(abs(y-road(x))-40);
    for(const e of ends) if(abs(x-e.x)<40 && (y-e.y)*(y-road(e.x))<=0)
      edge=Math.min(edge,abs(abs(x-e.x)-23));
    if(edge>10 && (t(3)<.8||abs(y-road(x))>34))return;
    const w=.45+t(4)*2.5;
    g.fillStyle=biome(x,t(6)).edge+'6d';g.beginPath();g.ellipse(x,y,w,.64*w,t(5),0,Math.PI*2);g.fill();
    g.fillStyle=biome(x,t(6)).dust+'aa';g.fillRect(x-w*.6,y-.5*w,w,1);
  });
  for(const cx of bridges){
    const cy=road(cx);
    if (hasFalls(r,cx)) rockFace(g,images,r===0 && snowline(cx)>.5,cx,cy);
    g.save();g.translate(cx,cy);g.rotate(Math.atan((road(cx+50)-road(cx-50))/100));
    // 柱腳從橋底深入水面。畫在橋圖後面，水花的位置與柱腳對齊。
    const d=river?-1:1,angle=Math.atan((road(cx+50)-road(cx-50))/100),gap=54/Math.cos(angle);
    const offset=stream(cx,cy+d*(gap+10))-cx;
    for(const s of [-1,1]){
      const x=(d*gap*Math.tan(angle)+offset)*Math.cos(angle)+s*17;
      g.fillStyle='#483933';g.fillRect(x-4,d===1?9:-55,8,46);
      g.fillStyle='#9e7850';g.fillRect(x-3,d===1?9:-55,2,46);
    }
    const img=images[r%2?'stone-bridge':'rope-bridge'];
    if(img?.naturalWidth) g.drawImage(img,-105,-105*img.height/img.width,210,210*img.height/img.width);
    g.restore();
  }
  // 林間隙地、迎風岩脊、溪谷與海岸。樹根在南面的樹後畫，讓樹冠保有前後層次。
  const belt=(x:number,y:number)=> .54+.22*sin(x/156+y/227)+.15*cos(x/81-y/62)+.1*sin(x/314+r);
  const density=[.78,.98,.27,.56,.37][r]!;
  grid(20,42,(x,y,t)=>{
    if(t(3)>.58 || wet(x,y,7) || near(x,y,0,0))return;
    const a=t(4)*8+3;
    g.strokeStyle=t(5)>.52?biome(x,t(9)).dust+'91':biome(x,t(9)).edge+'63';g.lineWidth=.9;
    g.beginPath();
    for(let k=0;k<4;k++){
      const u=x+k*2;
      g.moveTo(u,y);g.quadraticCurveTo(u+k,y-a*.6,u+(r===2?9:0)+k*2-3,y-a*t(6+k));
    }
    g.stroke();
  });
  grid(46,70,(x,y,t)=>{
    if (t(3)>.11+belt(x,y)*.75 || wet(x,y,9) || near(x,y,6,11)) return;
    const {low}=biome(x,t(9)),key=low[floor(t(4)*low.length)]!;
    const w=9+t(5)*(key.startsWith('rock')?12:r===2?41:31);
    stamp(key,x,y,w,key.startsWith('rock') ? w*.6 : w*.85,r!==2&&t(6)>.55);
  });
  grid(88,270,(x,y,t)=>{
    const giant = t(4)<.1 && (r===0||r===2);
    const trees=r===0?(t(9)<snowline(x)?zones[0]!:foothill):z;
    const key=giant?(trees===zones[0]?'snow-rock':'crag'):trees.canopy[floor(t(5)*trees.canopy.length)]!;
    const target=giant?196:key.includes('rock')||key==='basalt'||key==='crag'?57+t(6)*74:133+t(6)*115;
    const ratio=(images[key]?.naturalWidth||0)/(images[key]?.naturalHeight||1) || .86;
    const w=Math.min(238,target*ratio),h=w/ratio;
    if (sea && [-.42,0,.42].some(f=>((y-(river?h*.91:0))-bank(x+f*w))*side > -12)) return;
    if(bridges.some(cx=>hasFalls(r,cx) && abs(x-cx)<w/2+61 && y>road(cx)-275 && y-h<road(cx)-74))return;
    if(t(3)>density*(.34+belt(x,y)) || wet(x,y,w*.25) || near(x,y-h*.46,w*.41,h*.46))return;
    wash(x+w*.1,y-2,w*.74,w*.24,'#1f1c17b3');
    stamp(key,x,y,w,h,t(7)>.52);
  });
  // 間歇出現的林緣動物，停在草地上，不作戰鬥遭遇。
  if(r===1 || r===3) grid(287,70,(x,y,t)=>{
    if (t(3)<.46 || wet(x,y,32) || near(x,y,20,15) || abs(road(x)-y)>195) return;
    if (t(4)>.5) stamp('night-heron',x,y,30,40,t(5)>.5);
    else stamp('leopard-cat',x,y,48,37,t(5)>.5);
  });
}

// 路肩的芒穗由同一陣風先後壓低。固定在世界座標，避開橋、岔路、驛站與雪線。
function verge(g:Paint,r:number,left:number,w:number,t:number,low:boolean) {
  const gap=47, bridges=crossings(r,left-164,left+w+164), ends=branches(r);
  g.save();
  g.lineCap='round';
  for(let i=floor(left/gap)-1; i<=ceil((left+w)/gap); i++) {
    if(low && i%2)continue;
    const x=i*gap+sample(i,r,89)*25;
    if((r===0 && x>=4096) || abs(x-stationX(x))<168 || bridges.some(b=>abs(b-x)<120)
      || ends.some(e=>abs(e.x-x)<82))continue;
    const side=sample(i,r,17)>.5?1:-1, y=roadY(r,x)+side*(45+sample(i,r,16)*8);
    const gust=sin(t*2.4-x/77+y/180)+.42*sin(5*t-x/54);
    const lean=(r===2?7:3)+(r===2?4:2)*gust;
    const high=11+sample(i,r,94)*11;
    for(let k=-3;k<=3;k++){
      const u=x+k*2, h=high*(.75+sample(i,k,51)*.36)-abs(k)*1.8;
      const tip=u+lean+k*1.8, v=y-h+abs(lean)*.16;
      g.lineWidth=k%2?1.35:1;
      g.strokeStyle=k%2?'#364122b5':'#a8a154de';
      g.beginPath();g.moveTo(u,y);g.quadraticCurveTo(u+k*.5,y-h*.72,tip,v);g.stroke();
      if(k%2===0) {
        g.strokeStyle=r===1?'#c4c989bc':'#ffe8adce';
        g.lineWidth=1.7;g.beginPath();g.moveTo(tip,v);g.lineTo(tip+lean*.22+1,v-3);g.stroke();
      }
    }
  }
  g.restore();
}

// 風向不因鏡頭改變。用世界座標循環，玩家暫停時不建立背景計時器。
function atmosphere(g:Paint,r:number,x:number,y:number,w:number,h:number,time:number,low:boolean){
  const wind=[12,8,98,41,23][r]!,fall=[31,-2,8,11,12][r]!;
  const color=['#fff','#f7f6a1','#ffebbf','#dfa346','#f8f4df'][r]!;
  const count=Math.min(low?12:54,ceil(w*h/(r===0?8200:19000)));
  const travel=(v:number,base:number,size:number)=>v-floor((v-base+8)/(size+16))*(size+16);
  g.save();g.fillStyle=color;
  for(let i=0;i<count;i++){
    const phase=sample(i,r,13)*100,depth=.56+sample(i,r,19)*.7;
    const u=travel(sample(i,r,41)*4423+depth*time*wind+sin(time+phase)*10,x,w);
    const v=travel(sample(i,r,72)*3523+depth*time*fall+cos(phase+time*.73)*6,y,h);
    g.globalAlpha=(.55+.29*sin(phase+time*1.8))*(r===4 ? .52 : r===0?snowline(u):.92);
    g.beginPath();
    if(r<=1) g.arc(u,v,1.45*depth,0,Math.PI*2);
    else g.ellipse(u,v,(r===2?5:3)*depth,depth,.6*sin(phase+time*2),0,Math.PI*2);
    g.fill();
  }
  g.restore();
}

const pages=new Map<string,HTMLCanvasElement>();
let active:Art|undefined;
/** 離開長路時只清除對應圖集，舊場景延後卸載也不會清到新區。 */
export function releaseTerrain(images:Art):void {
  if(active===images){ pages.clear(); active=undefined; }
}
const label=(r:number,i:number,j:number)=>r+':'+i+':'+j;
function tileAt(region:number,i:number,j:number,images:Art) {
  const k=label(region,i,j);
  let tile=pages.get(k);
  if (!tile) {
    tile=document.createElement('canvas');
    tile.width=tile.height=SIZE+PAD*2;
    const ctx=tile.getContext('2d',{alpha:false})!;
    ctx.translate(PAD-i*SIZE,PAD-j*SIZE);
    paint(ctx,region,i*SIZE,j*SIZE,images);
    if (pages.size>=20) pages.delete(pages.keys().next().value!);
  } else pages.delete(k);
  pages.set(k,tile);
  return tile;
}

// 快到分塊邊緣時，一次只趁空檔多準備一塊。沒有閒置時間 API 的瀏覽器沿用即時繪製。
let pending=false;
function preload(region:number,x:number,y:number,w:number,h:number,images:Art) {
  if (pending || typeof requestIdleCallback==='undefined') return;
  const a=floor((x-75)/SIZE),b=ceil((x+w+75)/SIZE);
  const c=floor((y-75)/SIZE),d=ceil((y+h+75)/SIZE);
  if ((b-a)*(d-c)>20) return;
  for (let i=a;i<b;i++) for(let j=c;j<d;j++) {
    if(pages.has(label(region,i,j))) continue;
    pending=true;
    requestIdleCallback(()=>{
      pending=false;
      if (active===images) tileAt(region,i,j,images);
    });
    return;
  }
}

/** 每幀只貼合可見區塊。保留約二十 MiB 以便回頭，換素材時不沿用舊圖。 */
export function drawTerrain(g:Paint,region:number,x:number,y:number,w:number,h:number,images:Art,still=false,detail:Detail='auto'):void {
  if (images!==active) { pages.clear(); active=images; }
  for (let i=floor(x/SIZE);i<ceil((x+w)/SIZE);i++) for(let j=floor(y/SIZE);j<ceil((y+h)/SIZE);j++) {
    const tile=tileAt(region,i,j,images);
    g.drawImage(tile,PAD,PAD,SIZE,SIZE,i*SIZE,j*SIZE,SIZE,SIZE);
  }
  const { time, low } = frame(g, still, detail);
  flow(g,region,x,y,w,h,time,low);
  afloat(g,region,x,y,w,h,images,sample,coastAt,time,low);
  if(region===1) butterflies(g,x,w,time,low);
  if(region===2) soar(g,x,w,time,low);
  if (!still) {
    verge(g,region,x,w,time,low);
    atmosphere(g,region,x,y,w,h,time,low);
    drizzle(g,region,x,y,w,h,time,low);
  }
  preload(region,x,y,w,h,images);
}
