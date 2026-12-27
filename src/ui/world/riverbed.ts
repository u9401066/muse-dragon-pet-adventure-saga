import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';

type Paint=CanvasRenderingContext2D;
type Wash=(x:number,y:number,a:number,b:number,color:string,alpha:number)=>void;
const {sin,cos,PI}=Math;
const stones=['#7c7667','#928668','#a6997e','#776758','#9b8f83','#65746b'];

// 小灘的圓礫、泥沙與青苔。透明邊能疊到不同底色，沿岸交錯，手機重用同八張小圖。
const patches=new Map<number,HTMLCanvasElement>();
function gravel(seed:number) {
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

/** 依河心弧長取樣。世界座標決定砂洲、淺灘和明暗，分塊畫時不能在接縫換亂數。 */
export function shallows(g:Paint,r:Realm,wash:Wash,x:number,y:number,n:number,a:number,half:number,lake=false) {
  const dx=-sin(a),dy=cos(a),small=half<32;
  const deep=.23*half*sin(n*.27)+.09*half*sin(n*.82);
  wash(x+dx*deep,y+dy*deep,half*.82,half*.83,'#123d50',.32);
  for(const sign of [-1,1]) {
    const t=(k:number)=>sample(n,sign,164+k);
    const edge=half+sin(n*.38+sign)*2+3*t(2)-1.5;
    const u=x+sign*dx*edge,v=y+sign*dy*edge;
    if(lake && r.isLake(u/S,v/S))continue;
    if(r.verge(u/S,v/S,1.6)<.4)continue;
    const inlet=.45+.35*sin(n*.37+sign)+.2*t(1);
    const dist=sign*half*inlet*.38;
    wash(u-dx*dist,v-dy*dist,small?11:24,small?11:23,t(4)<.6?'#9ecdb1':'#73b9ac',.55);
    wash(u,v,16+inlet*10,14+inlet*9,t(5)<.45?'#5b6533':'#a48d57',.62);
    if(t(6)<.17)continue;
    const size=(small ? .52 : .74)+inlet*.37;
    g.save();g.translate(u,v);g.rotate(a+t(7)*.35-.175);g.scale(size,size);
    g.drawImage(gravel(Math.floor(t(8)*8)),-32,-16,64,32);
    g.restore();
  }
  if(lake) return;
  // 水面短紋沿水流彎曲，與會移動的亮點分開。水紋只在畫地磚時產生一次。
  g.save(); g.translate(x,y);g.rotate(a);
  for(let i=0;i<(small?3:7);i++){
    const v=(sample(n,i,274)-.5)*half*1.55;
    const u=(sample(n,i,275)-.5)*22, l=3+sample(n,i,276)*12;
    g.beginPath();g.moveTo(u-l/2,v);g.quadraticCurveTo(u,v+sin(n+i)*2,u+l/2,v);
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
  g.lineWidth=1;
  for(let n=0;n<34;n++) {
    const u=(sample(n,1,23)-.45)*4*h,v=(sample(n,4,17)-.5)*h*1.6;
    g.strokeStyle=n%3?'#b1d9c553':'#16454e52';
    g.beginPath();g.moveTo(u,v);g.lineTo(u+6+sample(n,2,11)*13,v+v*.035);g.stroke();
  }
  g.restore();
}
