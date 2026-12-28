import type { Term } from '../../../assets/map/daylight/calendar.ts';
import { sample } from '../../engine/realm.ts';

type Paint = CanvasRenderingContext2D;
const { sin } = Math;

// 番薯葉從葉柄向兩側展開。先填陰影，再用葉脈方向分成明暗兩面。
function vineLeaf(g:Paint,x:number,y:number,size:number,angle:number,young:boolean) {
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(size,size);
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(-.34,-.52,-.87,.02,-.55,.53);
  g.lineTo(0,1.19);
  g.bezierCurveTo(.06,.74,.92,.38,.5,-.12);
  g.quadraticCurveTo(.25,-.37,0,0);
  g.fillStyle=young?'#567c2d':'#304a1b';g.fill();
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(-.34,-.52,-.87,.02,-.55,.53);
  g.lineTo(0,1.19);
  g.fillStyle=young?'#9ec64a':'#728832';g.fill();
  g.beginPath();g.moveTo(0,0);g.lineTo(-.06,.74);
  g.lineWidth=.08;g.strokeStyle='#b3c56ca6';g.stroke();
  g.restore();
}

/** 番薯種在高畦，葉柄沿著藤蔓排開。收成時留下部分未挖的植株，冬季乾地覆草。 */
export function rootsBed(g:Paint,seed:number,term:Term,dry:boolean) {
  g.lineCap='round';
  for (let row=0;row<5;row++) {
    const edge=(x:number)=>19*row-42+5*sin(seed+x/42+row*.2);
    const path = new Path2D();
    for (let a=-98;a<=48;a+=4) path.lineTo(a,edge(a));
    for(const [dy,width,color] of [[6,14,'#3922138f'],[2,12,dry?'#9a643a':'#8d5432'],[0,7,dry?'#cb945d':'#b87848']] as const){
      g.save();g.translate(0,dy);g.lineWidth=width;g.strokeStyle=color;g.stroke(path);g.restore();
    }
    const n=term==='summer'?27:term==='first'?17:10;
    for(let k=0;k<n;k++) {
      const t=sample(seed,k,row), a=-96+143*k/n+t*4, b=edge(a);
      if (term==='winter') {
        g.strokeStyle=dry?'#ddbf76c9':'#6e432e97';g.lineWidth=1.3;
        g.beginPath();g.moveTo(a,b-2);g.lineTo(a+6+t*6,b+1);
        if(dry) { g.moveTo(a+3,b+3);g.lineTo(a+10,b-3); }
        g.stroke();
      } else if (term==='first' && k>=9+row) {
        // 翻鬆的土上露出帶尖端、兩頭細的紅皮塊根。
        g.fillStyle='#4d301eac';g.beginPath();g.ellipse(a,b,6,3.6,0,0,Math.PI*2);g.fill();
        if(t<.35) continue;
        g.save();g.translate(a,b-1);g.rotate(t-.5);
        g.fillStyle='#a7462b';g.beginPath();g.ellipse(0,0,5,2.3,0,0,Math.PI*2);g.fill();
        g.strokeStyle='#ed9667';g.lineWidth=1.1;g.beginPath();g.moveTo(-3,-1);g.lineTo(.6,-1.5);g.stroke();g.restore();
      } else {
        const size=(term==='second'?3.6:term==='summer'?8:6)+2.5*t;
        g.strokeStyle='#43551c';g.lineWidth=1.5;
        g.beginPath();g.moveTo(a,b+1);g.lineTo(a+1,b-3);g.lineTo(a+6,b-3+t*4);g.stroke();
        vineLeaf(g,a+1,b-3,size,t*.75-2.3,term==='second'||k%5===1);
        vineLeaf(g,a,b-2,size*.84,t*.85+.72,term==='second'||k%4===1);
      }
    }
  }
}

const grass = {
  second:['#737634','#b8c65d',5],
  summer:['#43632b','#b1c657',10],
  first:['#82622c','#ebc870',12],
  winter:['#766043','#c5ac7a',4],
} as const;

/** 山坡上的牧草隨溫度轉青、結穗、枯黃，羊群沿用原來的落點。 */
export function meadow(g:Paint,seed:number,term:Term) {
  const [shade,light,h] = grass[term];
  const base=new Path2D(), blades=new Path2D(), grain=new Path2D();
  for(let k=0;k<250;k++) {
    const a=sample(seed,k,20)*220-110,b=sample(seed,k,21)*116-58;
    if ((a/110)**2+(b/58)**2>1) continue;
    const n=h*(.45+sample(seed,k,22)*.75);
    base.moveTo(a-3,b-n*.6); base.lineTo(a,b); base.lineTo(a+2,b-n);
    blades.moveTo(a,b); blades.lineTo(a-1,b-n*.93);
    if (term==='first' && k%3===1) { grain.moveTo(a+2,b-n);grain.lineTo(a+4,b-n-4); }
  }
  g.lineWidth=2;g.strokeStyle=shade;g.stroke(base);
  g.lineWidth=1;g.strokeStyle=light;g.stroke(blades);
  if(term==='first'){g.lineWidth=2.4;g.stroke(grain);}
}
