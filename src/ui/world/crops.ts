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
export function rootsBed(g:Paint,seed:number,term:Term,dry:boolean,radish:boolean) {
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
        if(dry&&!radish) { g.moveTo(a+3,b+3);g.lineTo(a+10,b-3); }
        g.stroke();
      } else if (term==='first' && k>=9+row) {
        // 翻鬆的土上露出帶尖端、兩頭細的紅皮塊根。
        g.fillStyle='#4d301eac';g.beginPath();g.ellipse(a,b,6,3.6,0,0,Math.PI*2);g.fill();
        if(t<.35) continue;
        g.save();g.translate(a,b-1);g.rotate(t-.5);
        if(radish)g.rotate(1.4);
        g.fillStyle=radish?'#f1efe1':'#a7462b';g.beginPath();g.ellipse(0,0,5,2.3,0,0,Math.PI*2);g.fill();
        g.strokeStyle=radish?'#fff':'#ed9667';g.lineWidth=1.1;g.beginPath();g.moveTo(-3,-1);g.lineTo(.6,-1.5);g.stroke();g.restore();
      } else {
        if (radish) {
          g.save();g.translate(a,b);
          for(let j=-1;j<=1;j++) {
            g.save();g.rotate(.83*j+t*.32);
            g.beginPath();g.ellipse(0,-4,2,term==='second'?3:6,0,0,Math.PI*2);
            g.fillStyle=j?'#41602a':'#8caa43';g.fill();g.restore();
          }
          g.restore();continue;
        }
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

// 大道和城外共用的旱田。田邊草帶和犁溝順著同一條曲線，麥稈前後交疊。
// 每塊田用固定種子，換季只換同一個田界內的作物。
export function wheatBed(g:Paint,seed:number,rx:number,ry:number,term:Term,bundle?:HTMLImageElement) {
  const t=(i:number,j:number)=>sample(seed,i,j);
  const bend=(x:number)=>.1*x*(t(0,1)-.5)+5*sin(seed+x/49);
  const width=rx-13, height=ry-9, skew=t(0,2)*.32-.16;
  const lines=Math.max(6,Math.floor(height/7));
  const edge=new Path2D();
  const band=(x:number)=>height*(1-.09*(x/width)**2);
  const top=(x:number)=>bend(x)-band(x);
  const bottom=(x:number)=>bend(x)+band(x);
  for(let x=-width;x<width;x+=6)edge.lineTo(x,top(x));
  edge.quadraticCurveTo(width+10,top(width)+4,width+4,bend(width));
  edge.quadraticCurveTo(width+3,bottom(width)-4,width-4,bottom(width));
  for(let x=width-4;x>-width;x-=6)edge.lineTo(x,bottom(x));
  edge.quadraticCurveTo(-width-11,bottom(-width),-width,top(-width));
  edge.closePath();
  g.save();
  g.lineCap=g.lineJoin='round';
  g.transform(1,0,skew,1,0,0);
  for(const [dy,w,color] of [[4,12,'#422e1b74'],[2,9,'#58522c'],[0,7,'#939347'],[-2,2,'#c0b160']] as const) {
    g.save();g.translate(0,dy);g.lineWidth=w;g.strokeStyle=color;g.stroke(edge);g.restore();
  }
  g.save();
  g.clip(edge);
  const harvest=term==='first', ripe=term==='summer', seedling=term==='second';
  g.fillStyle=ripe?'#b49037':harvest?'#a4773d':seedling?'#806140':'#775138';g.fill(edge);
  const shade=new Path2D(), straw=new Path2D(), sun=new Path2D(), awn=new Path2D();
  for(let i=0;i<lines;i++) {
    const trough=new Path2D();
    const y=(x:number)=>top(x)+(i+.72)*2*band(x)/lines;
    for(let x=-width-6;x<width+14;x+=6)trough.lineTo(x,y(x));
    g.lineWidth=5;g.strokeStyle='#381c167d';g.stroke(trough);
    g.save();g.translate(0,-4);
    g.lineWidth=2;g.strokeStyle='#eabb7a8c';g.stroke(trough);g.restore();
    for(let x=-width-4,k=0;x<width+5;k++,x+=ripe?2.7:5.2) {
      const z=t(i,k+20), a=x+z*3,b=y(x)+4*t(i,k+210);
      shade.moveTo(a-1,b+1);shade.lineTo(a+4,b+2);
      if(term==='winter') {
        straw.moveTo(a,b-4);straw.lineTo(a+2+z*3,b-5-z);
        continue;
      }
      const h=(.6+.55*z)*(ripe?16:seedling?8:5), lean=ripe?2*sin(x/34+seed)+z:0;
      straw.moveTo(a-2,b-h*.7);straw.lineTo(a,b);straw.lineTo(a+lean,b-h);
      sun.moveTo(a,b);sun.lineTo(a+lean+1.5,b-h*.76);
      if(ripe){
        sun.moveTo(a+lean,b-h);sun.lineTo(a+lean+.5,b-h-4);
        awn.moveTo(a+lean,b-h-3);awn.lineTo(a+lean+1,b-h-7);
      }
    }
  }
  for(const [path,w,col] of [[shade,1.8,'#321c1373'],[straw,1.9,seedling?'#40561b':ripe?'#c98326':harvest?'#cc993f':'#af7f53'],
    [sun,ripe?2:1.4,seedling?'#9abd44':ripe?'#eaba54':'#d6aa56'],[awn,1,'#fff1ad']] as const) {
    g.strokeStyle=col;g.lineWidth=w;g.stroke(path);
  }
  g.restore();
  if(harvest&&bundle?.naturalWidth) {
    for(let i=0;i<3;i++) {
      const h=34+t(i,6)*7,w=h*bundle.width/bundle.height;
      const x=(i-1)*width*.63, y=(t(i,7)-.14)*height;
      g.fillStyle='#38230f75';g.beginPath();g.ellipse(x+2,y,w*.6,5,0,0,Math.PI*2);g.fill();
      g.drawImage(bundle,x-w*.5,y-h,w,h);
    }
  }
  g.restore();
}
