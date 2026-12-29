import type { Gully, Reach } from '../span080/sheet.ts';
import { SCALE, length, sample, type Realm } from '../../../src/engine/realm.ts';
import { shallows } from '../../../src/ui/world/riverbed.ts';

type Paint = CanvasRenderingContext2D;
export type SpanArt = Readonly<Record<string,HTMLImageElement|undefined>>;
const {abs,sin,cos,min,max,round,floor,ceil}=Math;

// 僅作用在地磚上。斜橋在路心取九個斷面，落腳線仍走原路，弧度不夠一塊石板時直接畫直橋。
export function ordinate(b:Reach, x:number) {
  if(!b.offsets) return 0;
  const d=min(8,max(0,4+x*8/b.beam)),i=min(7,floor(d));
  return b.offsets[i]!*(i+1-d)+b.offsets[i+1]!*(d-i);
}
/** 以實際畫出的橋板、跳板或首尾踏石找落腳線。橋邊的欄繩與樁頭不算底寬。 */
export function bridgeEnd(b:Reach, sign:number) {
  const stepping = b.kind==='broken' || b.kind==='ford', ferry = b.kind==='ferry';
  const n = max(3,ceil(b.beam/26)), gap = b.beam/n;
  const u = sign * (b.beam/2 + (ferry ? 34 : stepping ? gap*.15 : 0));
  const v = stepping ? ordinate(b,sign*(b.beam-gap)/2) + (sign>0 && n%2===0 ? 4 : -4) : ordinate(b,u);
  const c = cos(b.angle), s = sin(b.angle);
  return { x:b.at[0]*SCALE+c*u-s*v, y:b.at[1]*SCALE+s*u+c*v,
    angle:b.angle+(sign<0?Math.PI:0), width:stepping?24:ferry?48:b.lane+14 };
}

export function frame(g:Paint,b:Reach) {
  g.translate(b.at[0]*SCALE,b.at[1]*SCALE);
  g.rotate(b.angle);
}
// 中線與水寬直接使用通行資料。石岸向外淡去，接到真河的溝口只消去石岸，保留水色。
export function swale(g:Paint,b:Gully,art:SpanArt,realm:Realm) {
  const {path,half}=b, first=path[0]!, last=path.at(-1)!, w=half*2*SCALE;
  const seed=round(first[0]*29+first[1]*39), ditch=b.id==='stele'||b.id==='pear-stone';
  g.save();
  const bed=new Path2D();
  for(const [x,y] of path)bed.lineTo(x*SCALE,y*SCALE);
  g.lineJoin='round';
  g.lineCap='round';
  const bands=[
    ['#42362248',w+12],['#92785298',w+8],['#dec898ad',w+4],
    ['#6eaaa2ff',w],['#316e7680',w*.68],
  ] as const;
  for(const [color,size] of bands){
    const l=g.createLinearGradient(first[0]*SCALE,first[1]*SCALE,last[0]*SCALE,last[1]*SCALE);
    const clear=color.slice(0,7)+'00';
    l.addColorStop(0,clear);
    l.addColorStop(.12,color);
    l.addColorStop(.88,color);
    l.addColorStop(1,b.mouth&&size<=w?color:clear);
    g.lineWidth=size;g.strokeStyle=l;g.stroke(bed);
  }
  // 與遊戲支流共用碎礫、水紋與落差起沫的算法。
  const wash=(x:number,y:number,u:number,v:number,ink:string,alpha:number)=>{
    g.save();g.translate(x,y);g.scale(u,v);
    const light=g.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,ink);light.addColorStop(1,ink+'00');
    g.globalAlpha*=alpha;g.fillStyle=light;g.fillRect(-1,-1,2,2);
    g.restore();
  };
  // 沿每段等距分布，不在地磚邊界重新擲點。岸石與蘆草朝向畫面上方。
  const total=length(path)*SCALE;
  let from=0;
  for(let j=1;j<path.length;j++){
    const [x,y]=path[j-1]!, [u,v]=path[j]!;
    const size=Math.hypot(u-x,v-y)*SCALE, angle=Math.atan2(v-y,u-x);
    const c=cos(angle),s=sin(angle);
    for(let i=ceil(from/5);i*5<from+size;i++){
      const draw=(k:number)=>sample(seed,i,k);
      const t=i*5, d=t-from;
      const cx=x*SCALE+d*c,cy=y*SCALE+d*s;
      g.globalAlpha=min(1,t/48,(total-t)/48);
      if(i%3===0)shallows(g,realm,wash,cx,cy,seed+i,angle,w/2,false,ditch?0:undefined);
      const side=draw(4)<.5?-1:1;
      if(!ditch&&sin(t*.07+side*seed)+draw(6)<.6)continue;
      const offset=side*(w*.54+draw(5)*(ditch?4:9)),X=cx-s*offset,Y=cy+c*offset;
      const rock=art[draw(7)>.43?'rock-a':'rock-b'],r=3+(ditch?9:15)*draw(8)**3;
      g.fillStyle=draw(9)<.5?'#57453273':'#bba67996';
      g.beginPath();g.ellipse(X,Y,r*.7,r*.36,draw(8)*.4,0,7);g.fill();
      if(rock?.naturalWidth&&r>6)g.drawImage(rock,X-r/2,Y-r*.5,r,r*.72);
      const herb=art['reed'];
      if(draw(10)<.14&&herb?.naturalWidth)g.drawImage(herb,X-11,Y-16,24,19);
    }
    from+=size;
  }
  g.restore();
}

// 四村石橋下是短乾床。只鋪砂礫與卵石，避開通往第二村的小徑。
function gravel(g:Paint,b:Reach,art:SpanArt) {
  const h=b.lane/2+64;
  g.save();
  g.rotate(b.flow-b.angle);
  const soil=g.createLinearGradient(-h,0,h,0);
  soil.addColorStop(0,'#98775100');soil.addColorStop(.35,'#78624acb');
  soil.addColorStop(.65,'#78624acb');soil.addColorStop(1,'#98775100');
  g.fillStyle=soil;g.beginPath();g.ellipse(0,0,h,17,0,0,7);g.fill();
  for(let i=0;i<72;i++){
    const x=(sample(i,901,0)*2-1)*h,y=(sample(i,901,1)-.5)*31;
    const rock=art[i%2?'rock-a':'rock-b'], w=4+sample(i,901,2)*13;
    g.globalAlpha=min(1,(h-abs(x))/24);
    g.fillStyle=i%3?'#625240a9':'#ccb993';
    g.beginPath();g.ellipse(x,y,w*.53,w*.29,0,0,7);g.fill();
    if(rock?.naturalWidth&&w>8)g.drawImage(rock,x-w/2,y-w*.52,w,w*.7);
  }
  g.restore();
}
// 挖路面的遮罩留在道路的圖層內，避免原有泥路蓋到橋底與兩座斷橋的踏石。
export function cutDeck(g:Paint,b:Reach) {
  if(b.drain!==undefined)return;
  const h=b.beam/2-(b.kind==='ferry'?28:11);
  const shape=new Path2D();
  shape.rect(-h,-b.lane*.5-26,h*2,b.lane+52);
  const mask=new Path2D();
  const origin=g.getTransform().inverse().transformPoint({x:0,y:0});
  mask.rect(origin.x-2,origin.y-2,g.canvas.width+4,g.canvas.height+4);
  mask.addPath(shape,new DOMMatrix().translate(b.at[0]*SCALE,b.at[1]*SCALE).rotate(b.angle*180/Math.PI));
  g.clip(mask,'evenodd');
}

function shadow(g:Paint,x:number,y:number,w:number,h:number) {
  g.save();g.translate(x,y);g.scale(w,h);
  const l=g.createRadialGradient(0,0,0,0,0,1);
  l.addColorStop(0,'#170e09ac');l.addColorStop(1,'#170e0900');
  g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
}
// 橋面可以斜，石墩、欄柱和碑仍垂直向上。底部對水面或橋腳。
function post(g:Paint,art:SpanArt,b:Reach,key:string,x:number,y:number,w:number) {
  const image=art['span-'+key];
  if(!image?.naturalWidth)return;
  g.save();g.translate(x,y);g.rotate(-b.angle);
  const h=w*image.height/image.width;
  shadow(g,0,-1,w*.88,w*.29);
  g.drawImage(image,-w/2,-h*.97,w,h);g.restore();
}

function stepping(g:Paint,b:Reach,a:SpanArt) {
  const image=a['span-ford'], n=max(3,ceil(b.beam/26));
  const gap=b.beam/n;
  if(b.kind==='broken')for(const side of [-1,1]){
    const x=side*b.beam*.24;
    post(g,a,b,'pier',x,ordinate(b,x)-b.lane*.82,30);
    post(g,a,b,'pier',x+9,ordinate(b,x)+b.lane*1.24,22);
  }
  const c=image?.naturalWidth?image.naturalWidth/3:0;
  for(let i=0;i<n;i++){
    const x=gap*(i-(n-1)/2),y=ordinate(b,x)+(i%2?1:-1)*4;
    shadow(g,x+1,y+5,gap*.85,13);
    if(image&&c)g.drawImage(image,i%3*c,0,c,image.height,x-gap*.65,y-12,gap*1.3,24);
    else {g.fillStyle='#8a8072';g.beginPath();g.ellipse(x,y,gap*.55,10,0,0,7);g.fill()}
  }
}

function deck(g:Paint,b:Reach,a:SpanArt,material:string,x:number,y:number,w:number,h:number) {
  const image=a['span-'+material];
  if(!image?.naturalWidth){g.fillStyle=material==='wood'?'#825637':'#887c68';g.fillRect(x,y,w,h);return}
  const parts=b.offsets?8:1;
  for(let i=0;i<parts;i++){
    const u=x+i*w/parts,r=w/parts,z=ordinate(b,u);
    g.save();g.translate(u,z);g.transform(1,(ordinate(b,u+r)-z)/r,0,1,0,0);
    // 保留橋板原比例，短跨從原畫中央裁，不將十八片木板擠成細線。
    const sw=min(image.width,image.height*w/h*1.1);
    g.drawImage(image,(image.width-sw)/2+i*sw/parts,0,sw/parts,image.height,0,y,r+(i===parts-1?0:1),h);
    g.restore();
  }
}
function fence(g:Paint,b:Reach,a:SpanArt,stone:boolean,side:number,w:number) {
  const img=a[stone?'span-wall':'span-rope'];
  if(!img?.naturalWidth)return;
  const n=max(1,round(b.beam/74)),dx=(b.beam-8)/n;
  const h=stone?18:23;
  for(let i=0;i<n;i++){
    const x=4-b.beam/2+i*dx,yy=ordinate(b,x)+side*w;
    const dy=ordinate(b,x+dx)-ordinate(b,x);
    g.save();g.translate(x,yy);
    // 將欄柱從橋軸旋回畫面的鉛直方向，近乎縱向的橋仍看得到外緣。
    g.transform(1,dy/dx,sin(b.angle)*.87,max(.42,cos(b.angle)),0,0);
    g.drawImage(img,-.06*dx,-h*.97,dx*1.12,h);g.restore();
  }
}
function ferry(g:Paint,b:Reach,a:SpanArt,progress:number) {
  const h=b.beam/2;
  for(const sign of [-1,1]){
    // 內陸側多伸一段跳板，覆蓋彎道末端與浮臺間的灘岸。
    deck(g,b,a,'wood',sign*h-(sign>0?38:34),-24,72,48);
    post(g,a,b,'pile',sign*(h-31),-16,15);
    post(g,a,b,'pile',sign*(h-31),22,14);
  }
  const boat=a['span-ferry'],pos=(min(1,max(0,progress))-.5)*max(0,b.beam-136);
  g.strokeStyle='#4c3521';g.lineWidth=2.5;g.beginPath();g.moveTo(31-h,-36);g.lineTo(pos,-10);g.lineTo(h-31,-36);g.stroke();
  g.strokeStyle='#dabe89';g.lineWidth=1;g.stroke();
  if(boat?.naturalWidth&&progress>=0){
    shadow(g,pos,6,43,16);g.drawImage(boat,pos-41,-13,82,28);
  }
}
export function drawSpan(g:Paint,b:Reach,art:SpanArt,progress=0,sideExit=false) {
  g.save();frame(g,b);
  if(b.kind==='broken'||b.kind==='ford')stepping(g,b,art);
  else if(b.kind==='ferry')ferry(g,b,art,progress);
  else {
    const stone=b.kind==='stone'||b.kind==='causeway',h=b.beam/2,w=b.lane/2+7;
    const n=b.id==='bay-mouth'?4:b.kind==='causeway'?3:b.kind==='pile'?2:1;
    if(b.id==='story-stone')gravel(g,b,art);
    shadow(g,2,10,h+22,w+26);
    // 榕樹橋的故事小徑從橋中間向西岔出，留一段側棧道，近側欄繩必須讓出路口。
    if(sideExit){
      g.save();g.translate(4,w-4);g.rotate(Math.PI/2);
      deck(g,b,art,'wood',0,-24,65,48);
      g.restore();
    }
    const arch=art['span-arch'];
    for(let i=0;i<n;i++){
      const u=i*b.beam/n-h,v=u+b.beam/n;
      if(arch?.naturalWidth && stone && cos(b.angle)>.25){
        g.save();g.translate(u,w-8+ordinate(b,u));
        g.transform(1,(ordinate(b,v)-ordinate(b,u))/(v-u),sin(b.angle),cos(b.angle),0,0);
        g.drawImage(arch,0,0,v-u+1,min(31,(v-u)*.45+8));g.restore();
      }
      if((i>0||!stone)&&(!sideExit||abs(u)>34)){
        post(g,art,b,stone?'pier':'pile',u,w+ordinate(b,u)+14,stone?21:14);
      }
    }
    deck(g,b,art,stone?b.kind:'wood',-h,-w,b.beam,2*w);
    fence(g,b,art,stone,-1,w-5);
    if(sideExit){
      const opening=new Path2D();
      opening.rect(-h-16,-w,h-9,2*w+20);opening.rect(33,-w,h-17,2*w+20);
      g.clip(opening);
    }
    fence(g,b,art,stone,1,w-3);
    if(b.id==='stele')post(g,art,b,'marker',-h-15,-w-6,31);
  }
  g.restore();
}
