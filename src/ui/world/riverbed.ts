export { paintTarn } from './tarn.ts';
import { channels, creekHalf, feeders } from '../../engine/landform/streams.ts';
import { tributaries } from '../../engine/landform/tributaries.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { curve } from './meander.ts';
import type { Art } from './land.ts';
import { HALF, Lines, sample, SCALE as S, type Realm } from '../../engine/realm.ts';

type Paint=CanvasRenderingContext2D;
type Wash=(x:number,y:number,a:number,b:number,color:string,alpha:number)=>void;
const {sin,cos,PI}=Math;
const stones=['#7c7667','#928668','#a6997e','#776758','#9b8f83','#65746b'];

// 小灘的圓礫、泥沙與青苔。透明邊能疊到不同底色，沿岸交錯，手機重用同八張小圖。
const patches=new Map<number,HTMLCanvasElement>();
export function gravel(seed:number) {
  const known=patches.get(seed);
  if(known)return known;
  const image=document.createElement('canvas');
  image.width=128; image.height=64;
  const g=image.getContext('2d')!;
  g.translate(64,32); g.scale(2,2);
  const tone=g.createRadialGradient(0,0,0,0,0,15);
  tone.addColorStop(0,seed%3?'#bea979e0':'#79804bd0');
  tone.addColorStop(.52,'#b09360a9');tone.addColorStop(1,'#968a5c00');
  g.save();g.scale(2,1);g.fillStyle=tone;g.fillRect(-16,-16,32,32);g.restore();
  for(let i=0;i<65;i++) {
    const t=(j:number)=>sample(i,seed,j+216);
    const u=t(1)*PI*2,r=Math.sqrt(t(2)),x=28*r*cos(u),y=12*r*sin(u);
    const w=.45+(1-r*.62)*t(3)**2*4, h=w*(.45+.45*t(4)),turn=t(5)-.5;
    const oval=(a:number,b:number,size:number,ink:string)=>{
      g.beginPath();g.ellipse(a,b,w*size,h*size,turn,0,2*PI);g.fillStyle=ink;g.fill();
    };
    oval(x+.45,y+.8,1.18,'#4233218f');
    oval(x,y,1,stones[Math.floor(t(6)*stones.length)]!);
    oval(x-w*.18,y-h*.28,.63,'#fff2d063');
  }
  patches.set(seed,image);
  return image;
}

// 每隔一公里估河床縱坡和岸高，使用既有棲地格。只在鋪地磚時取值，不逐幀載入高程模型。
// 地形格的精度不足以推定單一懸崖，有連續落差才表現急流，湖面不畫。
export function flowAt(x:number,y:number,a:number){
  const u=2*cos(a),v=2*sin(a);
  const before=habitatElevation(x-u,y-v),after=habitatElevation(x+u,y+v);
  return Math.min(1,Math.max(0,(before-after-16)/64));
}

// 水流在露出水面的岩塊前方堆高，繞過兩側後在下游碎成白沫。
function riffle(g:Paint,n:number,half:number,current:number) {
  const seed=(j:number)=>sample(n,951,j);
  if(seed(1)>.55*current)return;
  const tall=Math.min(14,.46*half)*(.34+.66*seed(2));
  g.save();g.translate(0,(seed(3)-.5)*half*.82);
  g.scale(tall/10,tall*(.67+seed(4)*.42)/10);
  g.fillStyle='#0524386f';g.beginPath();g.moveTo(-5,-7);g.lineTo(9,-6);g.lineTo(14,6);g.lineTo(-2,10);g.fill();
  g.fillStyle='#3e5353';g.beginPath();g.moveTo(-5,-3);g.lineTo(-2,-9);g.lineTo(3,-7);
  g.lineTo(5,5);g.lineTo(-1,8);g.lineTo(-6,3);g.closePath();g.fill();
  g.fillStyle='#938d7b';g.beginPath();g.moveTo(-5,-2);g.lineTo(-1,-8);g.lineTo(3,3);
  g.lineTo(-3,5);g.closePath();g.fill();
  for(const side of [-1,1]){
    g.strokeStyle='#eeffeaaa';g.lineWidth=.85+seed(6+side)*.6;
    g.beginPath();g.moveTo(-6,side);g.lineTo(-3,side*9);
    g.quadraticCurveTo(2,side*11,(9+seed(11+side)*9),side*(7+seed(14+side)*7));g.stroke();
  }
  for(let i=0;i<15;i++){
    const u=6+seed(40+i)*17,v=(seed(60+i)-.5)*20;
    g.fillStyle=i%3?'#e1ffefc0':'#bcf5f675';g.fillRect(u,v,seed(80+i)*6+1,seed(100+i)+.6);
  }
  g.restore();
}

// 分汊處兩條水道平行時，最近的線可能正是自己，仍要看另一側的河床。
const forks=new WeakMap<Realm,Map<number,Lines>>();
function otherRiver(r:Realm,index:number) {
  let lines=forks.get(r);
  if (!lines) forks.set(r,lines=new Map());
  let remaining=lines.get(index);
  if (!remaining) {
    remaining=new Lines(r.rivers.lines.filter((_,i)=>i!==index));
    lines.set(index,remaining);
  }
  return remaining;
}

// 只讓朝向另一條水道的岸讓開。用圖塊外緣檢查，避免長岩壁跨過窄支流。
// 水面沿原本的河心線及半寬，通行與橋位都不跟著改。
export function bankOpening(r:Realm,x:number,y:number,pad:number,own?:Realm['rivers'],index?:number) {
  const u=x/S,v=y/S, d=pad/S;
  const main=own===r.rivers && index!==undefined ? otherRiver(r,index) : r.rivers;
  if (main.near(u,v,HALF.river+d)) return true;
  const brook=channels.near(u,v,1+d);
  if (brook && (own!==channels || brook.line!==index) && brook.d<creekHalf[brook.line]!+d) return true;
  const arm=feeders.near(u,v,1+d);
  return !!arm && (own!==feeders || arm.line!==index) && arm.d<tributaries[arm.line]!.half+d;
}

// 每條走過的河只存一列轉向強度。按實際里程在測點間內插，長河段也能漸變。
const bends=new WeakMap<Lines['lines'][number],Float32Array>();
function curvature(path:Lines['lines'][number],i:number,x:number,y:number) {
  let turns=bends.get(path);
  if(!turns) {
    turns=new Float32Array(path.length);
    for(let j=1;j<path.length-1;j++) {
      const bend=curve(path[Math.max(0,j-2)]!,path[j]!,path[Math.min(j+2,path.length-1)]!);
      turns[j]=bend.side*Math.min(1,bend.turn*3);
    }
    bends.set(path,turns);
  }
  const [a,b]=path[i]!, [u,v]=path[i+1]!;
  const t=Math.min(1,Math.hypot(x/S-a,y/S-b)/(Math.hypot(u-a,v-b)||1));
  return turns[i]!*(1-t)+turns[i+1]!*t;
}

/** 依河心弧長取樣。世界座標決定砂洲、淺灘和明暗，分塊畫時不能在接縫換亂數。 */
export function shallows(g:Paint,r:Realm,wash:Wash,x:number,y:number,n:number,a:number,half:number,lake=false,slope?:number,own?:Realm['rivers'],index?:number,segment?:number) {
  const dx=-sin(a),dy=cos(a),small=half<32;
  const bend=!lake && own && index!==undefined && segment!==undefined
    ? curvature(own.lines[index]!,segment,x,y) : 0;
  const current=lake?0:slope===undefined?flowAt(x/S,y/S,a):Math.max(0,Math.min(1,(slope-.012)/.042));
  const elevation=habitatElevation(x/S,y/S);
  const deep=half*(.12*sin(n*.27)+.05*sin(n*.82)-.29*bend);
  wash(x+dx*deep,y+dy*deep,half*.82,half*.83,elevation>900?'#0d3655':'#123d50',.32+.28*current);
  for(const sign of [-1,1]) {
    const t=(k:number)=>sample(n,sign,164+k);
    const inside=Math.max(0,bend*sign), outside=Math.max(0,-bend*sign);
    const bar=inside*(.74+.20*sin(n*.22)+.06*t(0));
    const edge=half*(1-.21*bar)+sin(n*.38+sign)*2+3*t(2)-1.5;
    const u=x+sign*dx*edge,v=y+sign*dy*edge;
    if(lake && r.isLake(u/S,v/S))continue;
    if(own && bankOpening(r,u,v,small?14:23,own,index)) {
      // 支流與主槽交會，抹開兩種水色。圓弧筆端收在水內；對岸只留淺灘。
      const wet=r.rivers.near(u/S,v/S,HALF.river-.08);
      if(wet || bankOpening(r,u,v,0,own,index)) {
        wash(u,v,small?20:29,small?20:29,'#41898b',.76);
        continue;
      }
      if (bankOpening(r,u,v,12,own,index)) continue;
    }
    if(r.verge(u/S,v/S,1.6)<.4)continue;
    const rise=habitatElevation(x/S+sign*dx*3,y/S+sign*dy*3)-elevation;
    const ledge=Math.min(1,Math.max(.88*outside,(rise-14)/84));
    if(ledge>.05) {
      // 陡岸投影落在水面內側，坡腳留窄窄的亮邊。岩壁立牌另由 riparian 依腳點排序。
      wash(u-sign*dx*half*.25,v-sign*dy*half*.25,half*.53,half*.56,'#092435',.62*ledge);
      wash(u,v,27,20,'#322e2c',.66*ledge);
    }
    const inlet=.45+.35*sin(n*.37+sign)+.2*t(1);
    const dist=sign*half*(inlet*.38+.18*bar);
    wash(u-dx*dist,v-dy*dist,small?11:24,small?11:23,elevation>900?'#a1e9ec':t(4)<.6?'#9ecdb1':'#73b9ac',.55-.41*ledge);
    wash(u,v,16+inlet*10,14+inlet*9,elevation>1700?'#585d64':t(5)<.45?'#5b6533':'#a48d57',.62-.4*ledge);
    if(t(6)<.17+.31*outside-.17*inside)continue;
    const size=(small ? .52 : .74)+inlet*.37;
    g.save();g.translate(u,v);g.rotate(a+t(7)*.28-.14);
    // 沖積灘往下游拖長，外彎露出窄岩腳。湖邊砂礫聚散，留出草泥間的水色。
    const spread=lake ? .49+.77*inlet : 1+.72*bar-.45*outside;
    g.scale(size*(1+.22*bar),size*spread);
    g.drawImage(gravel(Math.floor(t(8)*8)),-32+6*bar,-16,64,32);
    g.restore();
  }
  if(lake) return;
  // 水面短紋沿水流彎曲，與會移動的亮點分開。水紋只在畫地磚時產生一次。
  g.save(); g.translate(x,y);g.rotate(a);
  if(current>0 && r.verge(x/S,y/S,2)>.95)riffle(g,n,half,current);
  for(let i=0;i<(small?3:7);i++){
    const v=(sample(n,i,274)-.5)*half*1.19+deep*.78;
    const u=(sample(n,i,275)-.5)*22, l=3+sample(n,i,276)*12;
    g.beginPath();g.moveTo(u-l/2,v);g.quadraticCurveTo(u,v+sin(n+i)*1.2,u+l/2,v+bend*1.6);
    g.lineWidth=.6+sample(n,i,277)*.75;
    g.strokeStyle=sample(n,i,278)<.4?'#183b4682':'#ecffed72';g.stroke();
  }
  g.restore();
}

/** 溪口覆蓋圓形筆端與橫過水面的岸線，順著河段漸寬，接回原有海色與湖色。 */
export function mouth(g:CanvasRenderingContext2D, path:readonly (readonly [number,number])[], half:number, sea:boolean) {
  const [x,y]=sea ? path.at(-1)! : path[0]!;
  const [a,b]=sea ? path.at(-2)! : path[1]!;
  g.save();
  g.translate(x*S,y*S);
  g.rotate(Math.atan2(y-b,x-a));
  const h=half*S;
  // 重疊的橢圓逐漸沒入湖海，邊緣不可留下筆直的色塊。
  for(const offset of [0,.63,1.22]) {
    g.save();
    g.translate(offset*h,0);
    g.scale(h*(sea?1.86:1.52),h*(.99+offset*.2));
    const blend=g.createRadialGradient(0,0,0,0,0,1);
    blend.addColorStop(0,'#417f81');
    blend.addColorStop(.57,'#428285');
    blend.addColorStop(.8,'#4c9598bd');
    blend.addColorStop(1,'#66a3a400');
    g.fillStyle=blend;g.globalAlpha=offset>1 ? .64 : 1;
    g.fillRect(-1,-1,2,2);g.restore();
  }
  if(!sea) {
    // 鏡湖出流沿本地負 x 軸，水流從寬湖收束。軟邊水色穿過原本筆直的交界，
    // 碎浪從兩側的淺灘匯入主槽，留下透得出湖底的空隙。
    g.save();g.scale(h,h);
    const pool=g.createRadialGradient(-.62,.08,0,-.62,.08,1.53);
    pool.addColorStop(0,'#195469ed');pool.addColorStop(.59,'#26687599');pool.addColorStop(1,'#31797900');
    g.scale(1.65,.62);g.fillStyle=pool;g.fillRect(-2.2,-1.5,3.2,3.2);
    g.restore();
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const t=(k:number)=>sample(j,side,877+k);
        const x=h*(.19-j*.58),y=side*h*(.81+.08*t(1)+.09*sin(j+side));
        g.save();g.translate(x,y);g.rotate(side*(j===0?.55:.15*t(2)));
        g.drawImage(gravel(Math.floor(8*t(3))),-21,-11,42,22);
        g.restore();
      }
      for(let j=0;j<11;j++){
        const u=h*(sample(j,side,231)*2.8-1.38),v=side*h*(.42+sample(j,side,233)*.21);
        const len=12+22*sample(j,side,234);
        g.beginPath();g.moveTo(u,v*(1+.21*u/h));
        g.quadraticCurveTo(u-len*.48,v*.92,u-len,v*.83);
        g.strokeStyle=j%3?'#d2efda78':'#193e4998';g.lineWidth=.7+sample(j,side,235);g.stroke();
      }
    }
  }
  g.lineWidth=1;
  for(let n=0;n<34;n++) {
    const u=(sample(n,1,23)-.45)*4*h,v=(sample(n,4,17)-.5)*h*1.6;
    g.strokeStyle=n%3?'#b1d9c553':'#16454e52';
    g.beginPath();g.moveTo(u,v);g.lineTo(u+6+sample(n,2,11)*13,v+v*.035);g.stroke();
  }
  g.restore();
}

// 主河線只從能辨識出河槽的地方畫起。把圓形筆端藏進岩腳，讓上游水從礫石間露出。
// 第四條是分汊，第五條是湖岸。兩者沿用原來的匯流與岸線。
export function sourceBanks(g:Paint,r:Realm,X:number,Y:number,tile:number,art:Art){
  const radius=HALF.river*S, pad=radius+116;
  for(let k=0;k<3;k++){
    const channel=r.rivers.lines[k];
    if(!channel?.[1])continue;
    const [u,v]=channel[0]!, [a,b]=channel[1];
    const x=u*S,y=v*S;
    if(x<X-pad||x>X+tile+pad||y<Y-pad||y>Y+tile+pad)continue;
    if(r.verge(u,v,5)<pad/S||r.bridges.some(({at})=>Math.hypot(at[0]-u,at[1]-v)<5))continue;
    const upstream=Math.atan2(v-b,u-a);
    const spring=art['range-spring'];
    if(spring?.naturalWidth) {
      const w=k===0?204:k===1?174:188;
      g.save();g.translate(x,y);g.rotate((Math.atan2(b-v,a-u)-PI/2)*.45);
      g.scale(k===2?-1:1,1);
      g.drawImage(spring,-w*.5,-w*.56,w,w*.75);
      g.restore();
      continue;
    }
    g.save();g.translate(x,y);
    const stones:{px:number;py:number;w:number;key:string}[]=[];
    for(let i=-12;i<=12;i++){
      const t=(j:number)=>sample(i+12,k,312+j);
      const theta=upstream+i*PI/24;
      const reach=radius+3+9*(t(1)-.5);
      const dx=cos(theta),dy=sin(theta);
      g.save();g.translate(dx*reach,dy*reach);g.rotate(theta+PI/2);
      g.drawImage(gravel(Math.floor(t(2)*8)),-25,-16,50,32);g.restore();
      const core=Math.max(0,1-Math.abs(i)/11);
      const w=11+(9+24*core)*t(3);
      const dist=reach-2-15*core*t(4);
      stones.push({px:dx*dist,py:dy*dist+w*.3,w,key:t(5)<.48?'rock-a':'rock-b'});
    }
    stones.sort((a,b)=>a.py-b.py);
    for(const {px,py,w,key} of stones){
      const img=art[key];
      if(!img?.naturalWidth)continue;
      const h=w*img.naturalHeight/img.naturalWidth;
      g.fillStyle='#13272354';g.beginPath();g.ellipse(px,py-1,w*.48,h*.17,0,0,PI*2);g.fill();
      g.drawImage(img,px-w/2,py-h,w,h);
    }
    // 細白水紋沿第一段河槽向下游散開，不把未量測的上游另畫成瀑布。
    g.rotate(upstream+PI);
    for(let i=0;i<36;i++){
      const d=sample(i,k,363);
      const spread=(sample(i,k,364)-.5)*(18+d*26);
      g.fillStyle=i%3?'#daf5efa6':'#24445680';
      g.fillRect(-radius*.65+38*d,spread,1+sample(i,k,365)*7,1);
    }
    g.restore();
  }
}
