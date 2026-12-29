import type { Reach } from '../span080/sheet.ts';
import { SCALE, sample } from '../../../src/engine/realm.ts';

type Paint = CanvasRenderingContext2D;
export type SpanArt = Readonly<Record<string,HTMLImageElement|undefined>>;
const {abs,sin,cos,min,max,round,floor,ceil}=Math;

// 僅作用在地磚上。斜橋在路心取九個斷面，落腳線仍走原路，弧度不夠一塊石板時直接畫直橋。
export function ordinate(b:Reach, x:number) {
  if(!b.offsets) return 0;
  const d=min(8,max(0,4+x*8/b.beam)),i=min(7,floor(d));
  return b.offsets[i]!*(i+1-d)+b.offsets[i+1]!*(d-i);
}
export function frame(g:Paint,b:Reach) {
  g.translate(b.at[0]*SCALE,b.at[1]*SCALE);
  g.rotate(b.angle);
}
// 小溪只補橋旁能看見的一段。溝口以細礫散開，不能看見切成一條直線的頭尾。
export function swale(g:Paint,b:Reach,art:SpanArt) {
  if(!b.bend)return;
  g.save();
  g.translate(b.at[0]*SCALE,b.at[1]*SCALE);
  // 沒畫出泥路的草原與廢道仍有土覆蓋溝身。由兩側涵口的壓頂收邊。
  if(b.id==='drain-43'||b.id==='drain-65'){
    const land=new Path2D(),soil=new Path2D();
    land.rect(-1000,-1000,2000,2000);
    soil.rect(-b.beam,-b.lane/2,b.beam*2,b.lane);
    land.addPath(soil,new DOMMatrix().rotate(b.angle*180/Math.PI));
    g.clip(land,'evenodd');
  }
  if(b.id==='drain-47'||b.id==='drain-50'){
    // 灰渡兩條岸溝流入同一條河，在近岸停住，攔掉對岸多出來的石堤。
    const mouth=new Path2D();
    const dx=(1006.94-b.at[0])*SCALE,dy=(1007.04-b.at[1])*SCALE;
    const bank=new Path2D();bank.rect(-900,-950,1800,920);
    mouth.addPath(bank,new DOMMatrix().translate(dx,dy).rotate(-.644*180/Math.PI));
    g.clip(mouth);
  }
  g.rotate(b.flow);
  const [left,right]=b.bend;
  const w=b.width, half=Math.min(152,42+b.lane*.52/Math.abs(Math.sin(b.angle-b.flow)));
  const len=half+(b.id==='stele'||b.id==='pear-stone'?126:292);
  const seed=round(b.at[0]*29+b.at[1]*39);
  const side=(x:number)=>{
    const t=max(0,(abs(x)-half)/(len-half));
    const v=min(1,max(0,(abs(x)-half*.55)/95));
    const n=sin(x*.034+seed)*.63+sin(x*.015+seed*.3)+sin(x*.076+seed)*.19;
    return (x<0?left:right)*t*t + n*min(18,w*.72)*v;
  };
  const bed=new Path2D();
  for(let x=-len;x<=len+3;x+=4)bed.lineTo(x,side(x));
  for(const [color,size] of [['#52402558',w+17],['#b09870be',w+11],['#574736c4',w+5],['#476667ee',w+1],['#699889ff',w*.76],['#84a99d9e',w*.47]] as const){
    const l=g.createLinearGradient(-len,0,len,0);
    l.addColorStop(0,color.slice(0,7)+'00');l.addColorStop(.25,color);l.addColorStop(.75,color);l.addColorStop(1,color.slice(0,7)+'00');
    g.strokeStyle=l;g.lineWidth=size;g.lineJoin='round';g.stroke(bed);
  }
  // 轉折內側多碎石、外側留深色水邊。位置穩定，不按磚塊重新擲點。
  for(let i=0;i<145;i++){
    const draw=(k:number)=>sample(seed,i,k);
    const x=(draw(1)*2-1)*len, y=side(x);
    g.globalAlpha=min(1,(len-abs(x))/(len*.3));
    if(i%4===0){
      g.fillStyle='#d2e6d251';
      g.beginPath();g.ellipse(x,y+(draw(2)-.5)*w*.67,draw(3)*3+.5,.7,side(x+1)-y,0,7);g.fill();
    }
    const sign=draw(4)<.5?-1:1;
    const edge=y+sign*(w*.54+draw(5)*9);
    if(sin(x*.07+sign*seed)+draw(6)<0)continue;
    const rock=art[draw(7)>.43?'rock-a':'rock-b'],size=3+15*draw(8)**3;
    g.fillStyle=draw(9)<.5?'#57453273':'#bba67996';
    g.beginPath();g.ellipse(x,edge,size*.7,size*.36,draw(8)*.4,0,7);g.fill();
    if(rock?.naturalWidth&&size>6)g.drawImage(rock,x-size/2,edge-size*.5,size,size*.72);
    const herb=art['reed'];
    if(draw(10)<.14&&herb?.naturalWidth)g.drawImage(herb,x-11,edge-16,24,19);
  }
  g.restore();
}
// 挖路面的遮罩留在道路的圖層內，避免原有泥路蓋到橋底與兩座斷橋的踏石。
export function cutDeck(g:Paint,b:Reach) {
  if(b.kind==='drain')return;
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
export function drawSpan(g:Paint,b:Reach,art:SpanArt,progress=0) {
  g.save();frame(g,b);
  if(b.kind==='broken'||b.kind==='ford')stepping(g,b,art);
  else if(b.kind==='ferry')ferry(g,b,art,progress);
  else {
    const stone=b.kind==='stone'||b.kind==='causeway',h=b.beam/2,w=b.lane/2+7;
    const n=b.id==='bay-mouth'?4:b.kind==='causeway'?3:b.kind==='pile'?2:1;
    shadow(g,2,10,h+22,w+26);
    const arch=art['span-arch'];
    for(let i=0;i<n;i++){
      const u=i*b.beam/n-h,v=u+b.beam/n;
      if(arch?.naturalWidth && stone && cos(b.angle)>.25){
        g.save();g.translate(u,w-8+ordinate(b,u));
        g.transform(1,(ordinate(b,v)-ordinate(b,u))/(v-u),sin(b.angle),cos(b.angle),0,0);
        g.drawImage(arch,0,0,v-u+1,min(31,(v-u)*.45+8));g.restore();
      }
      if(i>0||!stone){
        post(g,art,b,stone?'pier':'pile',u,w+ordinate(b,u)+14,stone?21:14);
      }
    }
    deck(g,b,art,stone?b.kind:'wood',-h,-w,b.beam,2*w);
    fence(g,b,art,stone,-1,w-5);fence(g,b,art,stone,1,w-3);
    if(b.id==='stele')post(g,art,b,'marker',-h-15,-w-6,31);
  }
  g.restore();
}
