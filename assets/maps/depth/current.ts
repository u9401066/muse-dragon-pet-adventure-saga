import type Phaser from 'phaser';
import { Brushes } from '../../map/motion/brush.ts';
import terrain from '../../../src/content/maps/kingdom-terrain.json';
import layout from './layout.ts';

type Point = [number, number];
// 取自製圖腳本 draw-kingdom.ts 的 rough 結果，含每段的手繪中點。
// 四條現行水道由上游往下游排列，灰河故道保持乾涸。
const rivers: Point[][] = [
  [[455,440],[431.36,493.15],[405,545],[381.58,590.1],[372,640],[345.59,685.35],[318,730],[284.87,760.89],[262,800],[236.94,828.92],[205,850],[175.15,846.46],[150,830],[124.87,845.04],[96,850]],
  [[790,610],[803.89,687.58],[835,760],[856,828.94],[868,900],[864.53,954.97],[862,1010],[889.23,1038.71],[905,1075],[945.08,1065.31],[985,1055],[1037.13,1044.9],[1090,1040]],
  [[620,470],[648.65,535.62],[680,600],[679.28,660.53],[668,720],[681.25,759.38],[690,800],[674.2,853.02],[645,900],[661.45,953.78],[660,1010],[635.39,1071.75],[630,1138]],
  [[318,730],[330,860],[300,960],[300,1010]],
];

// 與底圖相同的 Catmull-Rom。每段截成約 20 單位，水光的長軸與河道相切。
function segments(points: Point[]) {
  const result: { x: number; y: number; dx: number; dy: number; angle: number }[] = [];
  for (let i=0; i<points.length-1; i++) {
    const a=points[Math.max(0,i-1)]!, b=points[i]!, c=points[i+1]!, d=points[Math.min(points.length-1,i+2)]!;
    const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/20);
    const at=(k: 0 | 1,t: number)=>b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*b[k]-a[k]-3*c[k]+d[k])));
    for (let j=0; j<n; j++) {
      const x=at(0,j/n), y=at(1,j/n), dx=at(0,(j+1)/n)-x, dy=at(1,(j+1)/n)-y;
      result.push({x,y,dx,dy,angle: Math.atan2(dy,dx)});
    }
  }
  return result;
}
const channels = rivers.flatMap(segments);
const bridges = layout.crossings as [string, number, number, number, number][];

// 判斷周邊整片水域，避開小島、航線、岸上地標與細河。
function openWater(x: number, y: number) {
  const c=Math.floor(x/terrain.cell), r=Math.floor(y/terrain.cell);
  for (let k=r-1; k<=r+1; k++) {
    if (c<2 || terrain.terrain[k]?.slice(c-2,c+3) !== '~~~~~') return false;
  }
  return true;
}

export class KingdomCurrent {
  private brush: Brushes;
  constructor(private scene: Phaser.Scene, private scale: number) {
    this.brush = new Brushes(scene);
  }
  update(dt: number) {
    const b=this.brush, t=b.begin(dt);
    if (t===undefined) return;
    const view=this.scene.cameras.main.worldView, s=this.scale;
    const l=view.left/s-25, r=view.right/s+25, top=view.top/s-25, bottom=view.bottom/s+25;
    for (const [i,p] of channels.entries()) {
      if (p.x<l || p.x>r || p.y<top || p.y>bottom) continue;
      const u=(i*.687+t*.57)%1;
      const x=p.x+p.dx*u, y=p.y+p.dy*u;
      if (bridges.some(([,cx,cy,w])=>(x-cx)**2+(y-cy)**2<(w*.55)**2)) continue;
      b.put('streak',x*s,y*s,13+i%7,5,.85*Math.sin(u*Math.PI),p.angle);
    }
    for (let j=Math.floor(top/31); j*31<bottom; j++) for (let i=Math.floor(l/42); i*42<r; i++) {
      const phase=i*21+j*37, x=i*42+13*Math.cos(phase), y=j*31+10*Math.sin(phase);
      if (!openWater(x,y)) continue;
      const wave=Math.sin(t*1.7+x/31+y/74);
      b.put(phase%3 ? 'streak' : 'crest',x*s,y*s+wave*5,23+8*Math.sin(phase),8,
        .24+.19*Math.sin(t*1.2+phase),wave*.045);
    }
    b.end();
  }
}
