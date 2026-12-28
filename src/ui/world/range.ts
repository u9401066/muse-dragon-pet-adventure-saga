import { sun } from '../../../assets/map/daylight/sun.ts';
import { snowCover } from './vegetation.ts';
// 高程格只負責遠近、日照與岩色。山腳實際可走到哪裡仍以 Realm 的岩面為準。
import { habitatElevation as metres, annualRain } from '../../engine/landform/ecology.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import { cleftEnds } from '../../engine/landform/school.ts';
import type { Art } from './land.ts';

export const ledges = ['range-snow','range-forest','range-slate','range-ochre'] as const;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const step=32;
type Brush=CanvasRenderingContext2D;

export function strata(x:number,y:number) {
  const z=metres(x,y);
  if(snowCover(x,y,z,sun.term)>.5)return ledges[0];
  if(z>=1900)return ledges[2];
  const rain=annualRain(x,y);
  if(rain>=1250)return ledges[1];
  return rain<940 || (x>800 && y<870) ? ledges[3] : ledges[2];
}

// 每塊地磚在外圈多取一排，相鄰圖塊的紋理和投影共用世界座標。
// 用四鄰算朝向、凹凸，另取西北坡算山腳陰影，平原保留草色。
export function hillshade(g:Brush,mask:HTMLCanvasElement,r:Realm,X:number,Y:number,size:number) {
  const n=size/step+3;
  mask.width=mask.height=n;
  const pen=mask.getContext('2d')!, patch=pen.createImageData(n,n), rgba=patch.data;
  const cliffs=r.cliffs.near((X+size/2)/S,(Y+size/2)/S,10);
  const solid=new Uint8Array(n*n);
  let count=0;
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(X+(i-1)*step)/S,y=(Y+(j-1)*step)/S;
    const z=metres(x,y),w=metres(x-2,y),e=metres(x+2,y),s=metres(x,y+2),a=metres(x,y-2);
    const rise=(e-w)*.57+(s-a)*.82;
    const hollow=(w+e+a+s)*.25-z;
    const shade=clamp((metres(x-4,y-5)-z-66)/230);
    const relief=r.massif(x,y);
    const wall=(relief>.5 || cliffs && r.cliffs.near(x,y,.81)) && r.ground(x,y)==='^';
    if(wall){solid[k]=255;count++;}
    const light=Math.tanh(rise/124)*.26-Math.tanh(hollow/36)*.15-shade*.2-relief*.14;
    const p=k*4;
    rgba[p]=light>0?255:22;
    rgba[p+1]=light>0?235:32;
    rgba[p+2]=light>0?185:53;
    rgba[p+3]=Math.min(140,Math.abs(light)*255);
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
export function escarpment(g:Brush,mask:HTMLCanvasElement,layer:HTMLCanvasElement,art:Art,X:number,Y:number,size:number){
  const b=layer.getContext('2d')!,pad=(layer.width-size)/2;
  b.save();
  b.resetTransform();
  b.globalCompositeOperation='source-over';
  b.globalAlpha=1;
  b.clearRect(0,0,layer.width,layer.height);
  b.translate(pad-X,pad-Y);

  for(let j=Math.floor((Y-46)/92);j<=Math.ceil((Y+size+245)/92);j++){
    const base=j*92, offset=sample(j,2,478)*348;
    for(let i=Math.floor((X-offset-390)/348);i<=Math.ceil((X+size-offset+390)/348);i++){
      const n=sample(i,j,171),x=i*348+offset,y=base+54*sample(i,j,165);
      const key=strata(x/S,y/S),img=art[key];
      if(!img?.naturalWidth || x<X-390 || x>X+size+390 || y<Y-39 || y>Y+size+245)continue;
      const w=564+172*n, h=106+85*sample(i,j,24);
      b.save();
      b.translate(x,y);
      b.scale(sample(i,j,82)<.5?-1:1,1);
      b.rotate((sample(i,j,63)-.5)*.17);
      b.drawImage(img,-w/2,-h,w,h);
      const foot=b.createRadialGradient(0,0,0,0,0,h*.51);
      foot.addColorStop(0,'#16213069');foot.addColorStop(1,'#16213000');
      b.globalCompositeOperation='source-atop';
      b.fillStyle=foot;
      b.scale(4,1);b.fillRect(-h,-h,h*2,h);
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

export function shelf(g:Brush,art:Art,x:number,y:number,w:number,h:number,angle:number,flip:boolean) {
  const key=strata(x/S,y/S), img=art[key];
  if(!img?.naturalWidth)return;
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(flip?-1:1,1);
  g.save();g.scale(w,h);
  const shade=g.createRadialGradient(0,0,0,0,0,.53);
  shade.addColorStop(0,'#221b16ed');shade.addColorStop(.64,'#392e1f87');shade.addColorStop(1,'#372f1d00');
  g.fillStyle=shade;g.fillRect(-.55,-.55,1.1,1.1);
  g.drawImage(img,-.5,-.89,1,1);
  g.restore();
  // 山腳細碎的崩積岩與草叢遮住石層的平底，雪線以上不長草。
  for(let i=0;i<12;i++){
    const t=(n:number)=>sample(Math.round(x)+i,Math.round(y),n+56);
    const a=(i+t(1))/12-.5, b=.13+t(2)*.12;
    const sprig=key!=='range-snow' && t(3)<(key==='range-forest'?.48:.2);
    const chip=art[sprig?(key==='range-forest'?'fern':'reed'):t(4)<.5?'rock-a':'rock-b'];
    if(!chip?.naturalWidth)continue;
    const width=Math.min(40,w*(.042+t(5)*.115)), height=width*chip.naturalHeight/chip.naturalWidth;
    g.drawImage(chip,a*w-width/2,b*h-height,width,height);
  }
  g.restore();
}

// 外口接向東南方的谷壁，內口接向西北。岩脈僅延伸到石臺後側。
export function cleftRim(g:Brush,art:Art,X:number,Y:number,size:number) {
  for(const [k,[u,v]] of cleftEnds.entries()){
    const d=k?-1:1, x=u*S,y=v*S;
    if(x<X-350 || x>X+size+350 || y<Y-330 || y>Y+size+330)continue;
    shelf(g,art,x+d*128,y+d*55-42,324,107,d*.18,k===1);
    shelf(g,art,x+d*90,y+d*14-69,263,91,.33,k===0);
  }
}
