import { sun } from '../../../assets/map/daylight/sun.ts';
import { snowOn } from '../../../assets/map/daylight/weather.ts';
// 高程格只負責遠近、日照與岩色。山腳實際可走到哪裡仍以 Realm 的岩面為準。
import { habitatElevation as metres, annualRain } from '../../engine/landform/ecology.ts';
import { lowestSnow } from '../../engine/landform/snow.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import { cleftEnds } from '../../engine/landform/school.ts';
import type { Art } from './land.ts';

export const ledges = ['range-snow','range-forest','range-slate','range-ochre'] as const;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const step=32;
type Brush=CanvasRenderingContext2D;
const snowDepth=(x:number,y:number,z:number)=>snowOn(sun,x,y,z);

export function strata(x:number,y:number,snowAt=snowDepth) {
  const z=metres(x,y);
  if(snowAt(x,y,z)>.5)return ledges[0];
  if(z>=1900)return ledges[2];
  const rain=annualRain(x,y);
  if(rain>=1250)return ledges[1];
  return rain<940 || (x>800 && y<870) ? ledges[3] : ledges[2];
}

// 每塊地磚在外圈多取一排，相鄰圖塊的紋理和投影共用世界座標。
// 用四鄰算朝向、凹凸，另取西北坡算山腳陰影，平原保留草色。
export function hillshade(g:Brush,mask:HTMLCanvasElement,r:Realm,X:number,Y:number,size:number,snowAt=snowDepth) {
  const n=size/step+3;
  mask.width=mask.height=n;
  const pen=mask.getContext('2d')!, patch=pen.createImageData(n,n), rgba=patch.data;
  const solid=new Uint8Array(n*n);
  const light=new Float32Array(n*n);
  let count=0;
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(X+(i-1)*step)/S,y=(Y+(j-1)*step)/S;
    const z=metres(x,y),w=metres(x-2,y),e=metres(x+2,y),s=metres(x,y+2),a=metres(x,y-2);
    const rise=(e-w)*.57+(s-a)*.82;
    const hollow=(w+e+a+s)*.25-z;
    const shade=clamp((metres(x-4,y-5)-z-66)/230);
    const relief=r.massif(x,y);
    // 山壁只畫在走不上去的地方；緩坡的高山走得上去，只有陰影和岩色
    const wall=r.crag(x,y) && r.ground(x,y)==='^';
    if(wall){solid[k]=255;count++;}
    light[k]=Math.tanh(rise/124)*.26-Math.tanh(hollow/36)*.15-shade*.2-relief*.14;
    // 先存雪量，等鄰格判斷完再上色。地磚只留下環境光，早晚的天色由天空層統一處理。
    if(relief || z>=lowestSnow)rgba[k*4]=255*snowAt(x,y,z);
  }
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const p=k*4;
    const snow=rgba[p]!/255;
    // 兩側夾著岩壁的槽底比開闊雪面暗。鄰格含跨磚的一圈，不另外查碰撞。
    const edge=solid[k] ? 0 : ((i?solid[k-1]!:0)+(i+1<n?solid[k+1]!:0)
      +(solid[k-n]??0)+(solid[k+n]??0))/255;
    const lit=light[k]!-Math.min(.28,edge*(.09+.055*snow));
    rgba[p]=lit>0?255:22+21*snow;
    rgba[p+1]=lit>0?235+14*snow:32+32*snow;
    rgba[p+2]=lit>0?185+54*snow:53+48*snow;
    rgba[p+3]=Math.min(140,Math.abs(lit)*255);
  }
  pen.putImageData(patch,0,0);
  g.save();
  g.imageSmoothingQuality='low';
  g.drawImage(mask,X-step*1.5,Y-step*1.5,n*step,n*step);
  g.restore();
  if(!count)return false;
  for(let k=0;k<n*n;k++)rgba[k*4+3]=solid[k]!;
  pen.putImageData(patch,0,0);
  return true;
}

// 近景的山腳落在不可走的岩面，遠排以冷色退後。列的起點和岩壁高低固定在世界上。
// 和底色共用暫存畫布，烘入地磚後不留額外的 GPU 紋理。呼叫前不可讓其它地磚改寫 mask。
export function escarpment(g:Brush,mask:HTMLCanvasElement,layer:HTMLCanvasElement,art:Art,X:number,Y:number,size:number,snowAt=snowDepth){
  const b=layer.getContext('2d')!,pad=(layer.width-size)/2;
  b.save();
  b.resetTransform();
  b.globalCompositeOperation='source-over';
  b.globalAlpha=1;
  b.clearRect(0,0,layer.width,layer.height);
  b.translate(pad-X,pad-Y);

  // 岩面下方還有斜放的陰影，跨磚時預留投影和每列最多 54 像素的落差。
  for(let j=Math.floor((Y-122)/92);j<=Math.ceil((Y+size+245)/92);j++){
    const base=j*92, offset=sample(j,2,478)*348;
    for(let i=Math.floor((X-offset-390)/348);i<=Math.ceil((X+size-offset+390)/348);i++){
      const n=sample(i,j,171),x=i*348+offset,y=base+54*sample(i,j,165);
      if(x<X-390 || x>X+size+390 || y<Y-68 || y>Y+size+245)continue;
      const key=strata(x/S,y/S,snowAt),img=art[key];
      if(!img?.naturalWidth)continue;
      const w=564+172*n, h=w*img.naturalHeight/img.naturalWidth;
      b.save();
      b.translate(x,y);
      b.scale(sample(i,j,82)<.5?-1:1,1);
      b.rotate((sample(i,j,63)-.5)*.17);
      b.drawImage(img,-w/2,-h,w,h);
      b.translate(0,-h*.16);
      b.scale(w*.48,h*.38);
      const foot=b.createRadialGradient(0,0,0,0,0,1);
      foot.addColorStop(0,key==='range-snow'?'#344a6c82':'#16213075');
      foot.addColorStop(1,'#16213000');
      b.globalCompositeOperation='source-atop';
      b.fillStyle=foot;
      b.fillRect(-1,-1,2,2);
      b.restore();
    }
  }
  b.globalCompositeOperation='destination-in';
  b.imageSmoothingQuality='low';
  b.drawImage(mask,X-step*1.5,Y-step*1.5,mask.width*step,mask.height*step);
  b.restore();
  g.drawImage(layer,X-pad,Y-pad);
}

// 車道靠山側露出低矮岩床。用路心到坡腳的實際落差挑位置，河灘和緩坡保持開闊。
// 在步行區只畫貼地的矮層，不能通行的高壁另依碰撞遮罩繪製。
export function uphill(r:Realm,u:number,v:number){
  const hit=r.roads.near(u,v,6);
  if(!hit || hit.d<1.7 || r.verge(u,v,3)<.98)return;
  const [a,b]=hit.at, rise=metres(u,v)-metres(a,b);
  if(rise<32 || !r.dryLand(u,v,1) || r.ground(u,v)==='^')return;
  const side=Math.abs(a-u)/hit.d;
  const width=Math.min(246-102*side,(r.verge(u,v,4)-.38)*2*S);
  if(width<78)return;
  return {width, height:Math.min(width*.34,21+(rise-32)*.44), angle:Math.atan2((a-u)*Math.sign(v-b),Math.abs(v-b))*.28};
}

// 路邊只看得到一截岩面。原圖左右各取一處斷崖，讓邊緣沒入碎石與積雪。
// 依原圖按需留兩小張，原圖卸載時一起回收。四種岩色齊全最多 800 KiB。
const fragments=new WeakMap<HTMLImageElement,HTMLCanvasElement[]>();
function outcrop(img:HTMLImageElement,side:number) {
  let pair=fragments.get(img);
  if(!pair){ pair=[]; fragments.set(img,pair); }
  if(pair[side])return pair[side]!;
  const piece=document.createElement('canvas');
  piece.width=256; piece.height=100;
  const g=piece.getContext('2d')!;
  const span=img.naturalHeight*piece.width/piece.height;
  g.drawImage(img,(side?.71:.34)*img.naturalWidth-span/2,0,span,img.naturalHeight,0,0,piece.width,piece.height);
  g.globalCompositeOperation='destination-in';
  const ends=g.createLinearGradient(0,0,piece.width,0);
  ends.addColorStop(0,'#0000'); ends.addColorStop(.18,'#000'); ends.addColorStop(.79,'#000'); ends.addColorStop(1,'#0000');
  g.fillStyle=ends; g.fillRect(0,0,piece.width,piece.height);
  const toe=g.createLinearGradient(0,68,0,100);
  toe.addColorStop(0,'#000'); toe.addColorStop(1,'#0000');
  g.fillStyle=toe; g.fillRect(0,0,piece.width,piece.height);
  return pair[side]=piece;
}

export function shelf(g:Brush,art:Art,x:number,y:number,w:number,h:number,angle:number,flip:boolean,snowAt=snowDepth) {
  const key=strata(x/S,y/S,snowAt), img=art[key];
  if(!img?.naturalWidth)return;
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(flip?-1:1,1);
  const snow=key==='range-snow';
  const piece=outcrop(img,sample(x,y,41)<.5?0:1);
  const span=Math.min(w,h*piece.width/piece.height);
  g.save();g.scale(span,h*.58);
  const shade=g.createRadialGradient(0,-.06,0,0,-.06,.53);
  shade.addColorStop(0,snow?'#203457cb':'#221b16ed');
  shade.addColorStop(.64,snow?'#43597868':'#392e1f87');
  shade.addColorStop(1,'#372f1d00');
  g.fillStyle=shade;g.fillRect(-.55,-.55,1.1,1.1);
  g.restore();
  const height=span*piece.height/piece.width;
  g.drawImage(piece,-span*.5,-height*.83,span,height);
  // 山腳細碎的崩積岩與草叢遮住石層的平底，雪線以上不長草。
  for(let i=0;i<12;i++){
    const t=(n:number)=>sample(Math.round(x)+i,Math.round(y),n+56);
    const a=(i+t(1))/12-.5, b=.04+t(2)*.19;
    const sprig=!snow && t(3)<(key==='range-forest'?.48:.2);
    const chip=art[sprig?(key==='range-forest'?'fern':'reed'):t(4)<.5?'rock-a':'rock-b'];
    if(!chip?.naturalWidth)continue;
    const width=Math.min(40,w*(.035+t(5)*.11))*(snow?.62:1), height=width*chip.naturalHeight/chip.naturalWidth;
    g.drawImage(chip,a*w-width/2,b*h-height,width,height);
  }
  g.restore();
}

// 外口接向東南方的谷壁，內口接向西北。岩脈僅延伸到石臺後側。
export function cleftRim(g:Brush,art:Art,X:number,Y:number,size:number,snowAt=snowDepth) {
  for(const [k,[u,v]] of cleftEnds.entries()){
    const d=k?-1:1, x=u*S,y=v*S;
    if(x<X-350 || x>X+size+350 || y<Y-330 || y>Y+size+330)continue;
    shelf(g,art,x+d*128,y+d*55-42,324,107,d*.18,k===1,snowAt);
    shelf(g,art,x+d*90,y+d*14-69,263,91,.33,k===0,snowAt);
  }
}
