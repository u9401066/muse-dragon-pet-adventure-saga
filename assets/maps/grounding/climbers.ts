import { sample, type Realm } from '../../../src/engine/realm.ts';
import { companionsAt, type Companions } from './companions.ts';

type Brush = CanvasRenderingContext2D;
type Axis = readonly [number, number, number, number, number];
// 各圖由下往上，在畫布高度 90%、82%、74%、66%、58% 量主幹橫座標（百分比）。
// 樹根偏心與樹幹彎向不一定相同。沿用原圖方向，最後才隨整棵樹一起翻面。
const trunks:Readonly<Record<string,Axis>>={
  'banyan':[49,48,48,53,53], 'form-banyan':[39,39,38,43,44], 'form-banyan-3':[44,44,45,44,44],
  'form-banyan-4':[39,39,38,43,50], 'form-banyan-5':[47,50,50,52,47],
  'form-banyan-6':[71,74,68,74,61], 'form-banyan-7':[47,45,45,36,32],
  'stems-0.webp':[47,46,48,54,54], 'stems-1.webp':[51,49,49,48,50],
  'stems-2.webp':[49,49,49,49,49], 'stems-3.webp':[47,56,56,46,51],
  'stems-4.webp':[47,50,50,44,47], 'stems-5.webp':[51,50,50,50,50],
  'stems-6.webp':[52,54,50,55,50], 'stems-7.webp':[52,49,48,50,52],
  'camphor':[45,43,43,47,45], 'form-camphor':[43,43,42,43,45],
  'form-camphor-3':[48,48,47,47,48], 'form-camphor-4':[44,45,46,38,35], 'form-camphor-5':[62,60,60,51,61],
  'rain-tree':[49,48,52,53,58], 'form-rain-tree':[44,43,41,46,54], 'form-rain-tree-3':[47,50,49,60,70],
  'form-rain-tree-4':[73,76,76,67,66], 'form-rain-tree-5':[51,50,49,50,38],
  'fern-tree':[49,49,49,49,49], 'form-fern-tree':[47,46,45,45,48],
  'form-fern-tree-3':[49,49,49,49,49], 'form-fern-tree-4':[47,46,45,45,48],
  'form-fern-tree-5':[72,75,78,77,76], 'form-fern-tree-6':[51,49,49,49,50],
  'cypress':[49,47,45,54,48], 'form-cypress':[49,48,48,48,48], 'form-cypress-3':[50,48,45,49,46],
  'form-cypress-4':[49,48,48,48,48], 'form-cypress-5':[53,50,50,47,49], 'form-cypress-6':[60,56,58,50,49],
  'red-cypress':[48,47,52,48,45], 'form-red-cypress':[54,46,41,37,43],
  'form-red-cypress-3':[48,47,50,47,42], 'form-red-cypress-4':[54,46,41,37,42],
  'taiwania':[50,51,50,51,52], 'form-taiwania':[51,53,53,53,53],
  'form-taiwania-3':[50,51,51,48,51], 'form-taiwania-4':[51,53,53,53,53],
};
export function trunkFor(id:string) {
  if (id==='form-autumn'||id==='form-winter') return trunks['form-rain-tree'];
  if (id==='form-leaf') return trunks['rain-tree'];
  return trunks[id.replace(/-(leaf|winter|summer|second|first)$/,'')];
}

// 葉片畫在單株既有的近景畫布。以樹高 200 為單位，脈線、受光面、背光面一起縮放。
const ink = [
  ['#30351b','#526021','#819238','#c0b957'],
  ['#394420','#637226','#99a640','#d2d775'],
  ['#213418','#3d5521','#647f31','#abd158'],
  ['#2a411d','#556c2a','#88a344','#c6d16b'],
] as const;

function blade(g:Brush,x:number,y:number,angle:number,length:number,width:number,hue:number,notch=false) {
  const p=ink[hue]!;
  g.save();
  g.translate(x,y); g.rotate(angle); g.scale(width,length);
  g.beginPath();g.moveTo(0,0);
  if (notch) {
    g.bezierCurveTo(-.7,.13,-.56,1.16,-.22,.96);
    g.quadraticCurveTo(-.1,.92,0,.68);
    g.bezierCurveTo(.34,1.5,.76,.35,0,0);
  } else {
    g.bezierCurveTo(-.69,.3,-.28,.82,.15,1);
    g.bezierCurveTo(.37,.69,.6,.26,0,0);
  }
  g.fillStyle=p[0]; g.fill();
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(-.44,.23,-.44,.64,notch ? -.25:.15,notch ? .94:.97);
  g.quadraticCurveTo(notch?0:-.03,.54,0,0);g.fillStyle=p[2];g.fill();
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.41,.27,.4,.65,notch ? .22:.15,.98);
  g.quadraticCurveTo(-.09,.44,0,0);g.fillStyle=p[1];g.fill();
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.17,.45,notch ? -.21:.06,.83);
  g.quadraticCurveTo(-.23,.44,0,0);g.fillStyle=p[3];g.fill();g.restore();
}

// 山蘇的單葉從同一個短根莖長出。幼葉向上，外圈老葉受重力下垂，葉緣和中肋共用曲度。
function rosette(g:Brush,x:number,y:number,rand:(i:number)=>number){
  const size=.69+rand(202)*.48, lean=rand(270)*.44-.22;
  g.save();
  g.translate(x,y);g.scale(size,size);g.rotate(lean);
  g.beginPath();g.ellipse(0,1,6.2,3.4,0,0,Math.PI*2);
  g.fillStyle='#2927149e';g.fill();
  for(let i=0;i<16;i++){
    const age=(i+rand(201+i)*1.3)/17, side=(i%2?1:-1);
    const extent=side*(1+age*(12+rand(221+i)*7)), rise=10+rand(241+i)*9;
    const droop=age*age*(12+rand(261+i)*10);
    const spread=1.13+rand(281+i)*1.03;
    const point=(t:number,margin:number,first=false)=>{
      const bend=.87*t+.13*t*t;
      const r=spread*margin*(1+.12*Math.sin(t*17+i))*Math.sin(t*Math.PI)**.7;
      const u=extent*bend+side*r*(1-1.32*age);
      const v=-rise*t*(1-.56*age)+droop*t*t*t-r*age;
      if(first)g.moveTo(u,v);else g.lineTo(u,v);
    };
    const sunny=rand(i+301)>.54;
    for(const edge of [-1,1]){
      g.beginPath();
      point(0,0,true);
      for(let j=1;j<=10;j++)point(j/10,edge);
      for(let j=9;j>=1;j--)point(j/10,0);
      g.fillStyle=edge===1 ? (sunny?'#8e9a38':'#66782c') : (sunny?'#536627':'#394622');
      g.fill();
    }
    g.beginPath();point(0,0,true);
    for(let j=1;j<10;j++)point(j/10,0);
    g.strokeStyle=sunny?'#cad36ea1':'#a3b85896';g.lineWidth=.56;g.stroke();
  }
  g.restore();
}

/** 地面起攀的一株藤與樹叉萌發的蕨分開抽樣。葉簇沿節位錯開，靠近透光的樹冠才漸密。 */
export function paintClimbers(g:Brush,axis:Axis,plan:Companions){
  const {vine,fern,seed,shade}=plan;
  const scale=g.canvas.height/200, width=g.canvas.width/scale;
  const rand=(i:number)=>sample(seed,i,9503);
  const center=(y:number)=>{
    const t=Math.max(0,Math.min(4,(180-y)/16)), i=Math.min(3,Math.floor(t));
    return (axis[i]!*(1-(t-i))+axis[i+1]!*(t-i))*width/100;
  };
  g.save();g.scale(scale,scale);g.globalAlpha=.86;g.lineCap='round';
  const side=rand(2)<.5?-1:1;
  if(vine){
    const saddle=vine==='saddle', phase=2+rand(3)*5, reach=49+rand(4)*19;
    const axisX=(s:number)=>center(180-s)+side*(2.6*Math.sin(s*.16+phase)+1.6*Math.sin(phase+s*.33));
    // 盤曲的木質莖收在樹皮內，葉尖可探到樹幹之外。不讀回手機上的圖片像素。
    g.save();g.globalCompositeOperation='source-atop';
    const line=(dx:number,dy:number,w:number,color:string)=>{
      g.beginPath();g.moveTo(axisX(0)+dx,180+dy);
      for(let i=2;i<=reach;i+=2)g.lineTo(axisX(i)+dx,180-i+dy);
      g.strokeStyle=color;g.lineWidth=w;g.stroke();
    };
    line(.6,1.4,3.2,'#100c07a6');line(0,0,2.2,'#392e19');line(-.3,-.3,1.1,'#806039');
    line(-.5,-.6,.46,'#c89755');g.restore();
    const creeping=vine==='creeper';
    const count=creeping?17:6+Math.floor(rand(1)*5);
    for(let i=0;i<count;i++){
      const j=i*9+10, t=(i+.3+rand(j)*.58)/count;
      const s=reach*(1-(1-t)**1.55), y=180-s, x=axisX(s);
      const sign=side*(i%2===0?1:-1);
      if(creeping){
        blade(g,x,y,sign*(1.88+rand(j+1)*.84),4.5+rand(j+2)*2,4.2,i%3===0?3:2);
        continue;
      }
      const dx=sign*(1.7+rand(j+1)*3), dy=-1.2-rand(j+2)*3;
      const l=(.6+rand(j+3)*.55)*(.8+t*.35);
      const hue=(shade>.57?2:0)+(rand(j+4)<t*.64?1:0);
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.73,y-3,x+dx,y+dy);
      g.strokeStyle='#39401e';g.lineWidth=.93;g.stroke();
      const angle=sign*(1.14+rand(j+5)*1.2);
      if(saddle) blade(g,x+dx,y+dy,-angle,7.3*l,7.5*l,hue,true);
      else for(let k=-1;k<=1;k++) blade(g,x+dx,y+dy,-angle+k*.93,
        (k?4.6:6.9)*l,3.5*l,k===1?hue^1:hue);
    }
  }
  if(fern){
    const y=126+rand(201)*20;
    rosette(g,center(y)-side*1.4,y,rand);
  }
  g.restore();
}

export function dressTree(canvas:HTMLCanvasElement,r:Realm,key:string,x:number,y:number,form:string){
  const axis=trunkFor(form);
  if(!axis)return;
  const plan=companionsAt(r,key,x,y);
  if(!plan)return;
  const g=canvas.getContext('2d');
  if(g)paintClimbers(g,axis,plan);
}
