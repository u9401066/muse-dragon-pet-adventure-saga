import type Phaser from 'phaser';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { stopped } from '../../../assets/map/daylight/weather.ts';
import { spans } from '../../../assets/map/kingdom048/segments.ts';
import { moonPhase } from '../../engine/heavens.ts';
import { sample, SCALE as S, type Realm } from '../../engine/realm.ts';
import { coastalWater, shoreAt } from './foreshore.ts';
import { hold } from './link.ts';

const { PI, sin, cos, min, max, abs }=Math;

/** 與小天空共用遊戲時辰和真實月相。月、日兩個半日潮疊加，朔望相加、上下弦相消。
 * 依五年級〈退潮〉的潮汐牌，朔望正午大退潮，傍晚六點滿潮。這是洛恩的相對水位，不能當成現實潮汐表。 */
export function tideAt(hour=sun.now,phase=moonPhase(new Date())) {
  const solar=(hour-6)*PI/6, lunar=solar-4*PI*phase;
  const level=.5+.36*cos(lunar)+.14*cos(solar);
  const rising=.36*sin(lunar)+.14*sin(solar)<0;
  const stage=level<=.32?'low':level>=.68?'high':rising?'rising':'falling';
  return {level,stage,phase} as const;
}

type View=Pick<Phaser.Geom.Rectangle,'x'|'y'|'right'|'bottom'>;
type Ink=Phaser.GameObjects.Graphics;
type Point={x:number;y:number;dx:number;dy:number;shelf:number;seed:number};
type Strip={a:Point;b:Point};

/** 以原岸線為高潮邊界，緩坡進退較遠。海側淺水線到陸岸的距離，單位為畫面像素。 */
export function waterline(level:number,shelf:number) {
  const f=min(1,max(0,(level-.05)/.77));
  return 4+(57-13*shelf)*(1-f*f*(3-2*f));
}

// 沿用地磚的折線索引。只在鏡頭快走出暫存區、縮放或退霧時重找岸線。
// 兩段共用端點法向，浪頭在轉角不會裂開。港口、陸橋和河口跟著原來的靜態地磚留白。
export function tidalStrips(r:Realm,v:View) {
  const strips:Strip[]=[];
  // 內陸不必為潮水建立整條海岸的取樣索引。
  const reach=(Math.hypot(v.right-v.x,v.bottom-v.y)*.5+210)/S;
  if(!r.coast.near((v.x+v.right)/(2*S),(v.y+v.bottom)/(2*S),reach))return strips;
  for(const block of spans(r.coast,78)) {
    if(block.right<v.x-210 || block.left>v.right+210 || block.bottom<v.y-210 || block.top>v.bottom+210)continue;
    const line=r.coast.lines[block.line]!;
    const point=(i:number):Point|undefined=>{
      const [x,y]=line[i]!;
      if(x*S<v.x-300 || x*S>v.right+300 || y*S<v.y-300 || y*S>v.bottom+300 || r.fade(x,y)>0)return;
      const [a,b]=line[(i+line.length-1)%line.length]!, [u,w]=line[(i+1)%line.length]!;
      const angle=Math.atan2(w-b,u-a), edge=shoreAt(r,x,y,angle);
      if(!edge)return;
      const dx=-sin(angle)*edge.sea,dy=cos(angle)*edge.sea;
      if(![.08,1.85].every(d=>coastalWater(r,x+dx*d,y+dy*d,edge.bay)))return;
      return {x:x*S,y:y*S,dx,dy,shelf:edge.shelf,seed:sample(i,block.line,864)};
    };
    let a=point(block.first-1);
    for(let i=block.first;i<block.end+(block.end===line.length?1:0);i++) {
      const b=point(i%line.length);
      if(a && b && a.dx*b.dx+a.dy*b.dy>.8)strips.push({a,b});
      a=b;
    }
  }
  return strips;
}

const waterDepth = 97;

function wash(g:Ink, strips:Strip[], level:number) {
  // 水色分成 25 階，WebGL 能重用同一批漸層色帶；白沫的位置仍連續移動。
  const strength=Math.round(24*min(1,max(0,(level-.12)/.56)))/24;
  const ramp=[
    {color:0x8ecfbb,alpha:.9},
    {color:0x459b9b,alpha:.97,offset:.28},
    {color:0x38878d,alpha:.95,offset:.72},
    {color:0x26798b,alpha:.1*strength},
  ];
  // 端頭沿用淺灘的色帶，接縫的每一點都有相同水深。向碼頭方向縮成四分之一橢圓，
  // 不用單一水色蓋掉水深漸層。兩種繪圖模式都用同一筆徑向漸層。
  function tip(p:Point,x:number,y:number,d:number,tx:number,ty:number) {
    const side = p.dx*ty - p.dy*tx < 0 ? -1 : 1;
    g.save().translateCanvas(x,y).rotateCanvas(Math.atan2(p.dy,p.dx))
      .scaleCanvas(waterDepth-d,side*32).fillRadialGradient(0,0,0,1,ramp)
      .fillRect(0,0,1,1).restore();
  }
  for(const [i,{a,b}] of strips.entries()) {
    const da=waterline(level,a.shelf)+2*a.seed,db=waterline(level,b.shelf)+2*b.seed;
    const x=a.x+da*a.dx,y=a.y+da*a.dy,u=b.x+db*b.dx,v=b.y+db*b.dy;
    const endX=a.x+waterDepth*a.dx,endY=a.y+waterDepth*a.dy,farX=b.x+waterDepth*b.dx,farY=b.y+waterDepth*b.dy;
    // 相鄰水色在岸線方向各留半像素，避免 Canvas 反鋸齒露出下層的黑色礁縫。
    const pad=.5/max(1,Math.hypot(u-x,v-y)),dx=(u-x)*pad,dy=(v-y)*pad;
    g.fillLinearGradient((x+u)/2,(y+v)/2,(endX+farX)/2,(endY+farY)/2,ramp)
      .beginPath().moveTo(x-dx,y-dy).lineTo(u+dx,v+dy)
      .lineTo(farX+dx,farY+dy).lineTo(endX-dx,endY-dy).closePath().fillPath();
    // 在碼頭和河口前收住浪頭，水色沿岸淡去，避免水線留下筆直的截面。
    const prev=strips[i-1]?.b,next=strips[i+1]?.a;
    if(prev?.x!==a.x || prev.y!==a.y) tip(a,x,y,da,-dx,-dy);
    if(next?.x!==b.x || next.y!==b.y) tip(b,u,v,db,dx,dy);
  }
  // 每段近浪兩頭接在潮線，細白沫隨波峰分開。只在推進遊戲時間時改畫。
  for(const {a,b} of strips) {
    const da=waterline(level,a.shelf)+2*a.seed,db=waterline(level,b.shelf)+2*b.seed;
    const x=a.x+da*a.dx,y=a.y+da*a.dy,u=b.x+db*b.dx,v=b.y+db*b.dy;
    const dx=(a.dx+b.dx)*.5,dy=(a.dy+b.dy)*.5;
    const hump=1+4*a.seed;
    g.lineStyle(1.6+2.3*b.seed,0xf5ffed,.41+.45*a.seed).beginPath().moveTo(x,y);
    for(let i=1;i<=7;i++) {
      const f=i/7,k=sin(f*PI)*(hump+1.6*sin(i*4+b.seed*7));
      g.lineTo(x+(u-x)*f+dx*k,y+(v-y)*f+dy*k);
    }
    g.strokePath();
    // 白沫聚成不等長的細弧，跟著世界座標取樣。站著看潮水時，浪頭不會隨幀跳動。
    g.lineStyle(.8+1.2*a.seed,0xf8fff5,.42+.5*b.seed).beginPath();
    const count=1+Math.floor(4*b.seed);
    for(let i=0;i<count;i++) {
      const roll=(j:number)=>sample(a.x,a.y,i*13+j);
      const f=(i+.6*roll(1))/count, len=(.11+.23*roll(2))/count;
      const k=sin(f*PI)*hump+2+8*roll(3);
      const px=x+(u-x)*f+dx*k,py=y+(v-y)*f+dy*k;
      const ex=(u-x)*len, ey=(v-y)*len;
      g.moveTo(px,py).lineTo(px+ex*.4-dx*.48,py+ey*.4-dy*.48).lineTo(px+ex,py+ey);
    }
    g.strokePath();
  }
}

export class Tides {
  private next=0;
  private last=Infinity;
  /** 時間停住時的水位，走出範圍才放開 */
  private held?:number|undefined;
  private box?:View;
  private stops?:Realm['stops'];
  private strips:Strip[]=[];
  get visible() { return this.strips; }
  private ink?:Ink;
  constructor(private scene:Phaser.Scene,private realm:Realm,private still:boolean) {}

  update(time:number,v:View) {
    if(time<this.next || hold.on || document.hidden)return;
    this.next=time+(this.still?300:125);
    const box=this.box;
    if(!box || this.stops!==this.realm.stops || abs(box.x-v.x)>80 || abs(box.y-v.y)>80 ||
        abs(box.right-v.right)>80 || abs(box.bottom-v.bottom)>80) {
      this.box={x:v.x,y:v.y,right:v.right,bottom:v.bottom};
      this.stops=this.realm.stops;
      this.strips=tidalStrips(this.realm,v);
      this.last=Infinity;
      if(!this.strips.length)this.ink?.clear();
    }
    if(!this.strips.length)return;
    const halt=stopped(sun,(v.x+v.right)/(2*S),(v.y+v.bottom)/(2*S));
    this.held=halt ? this.held??tideAt().level : undefined;
    const level=this.held??tideAt().level;
    if(abs(level-this.last)<.002)return;
    this.last=level;
    this.ink??=this.scene.add.graphics().setDepth(-9);
    wash(this.ink.clear(),this.strips,level);
  }
}
