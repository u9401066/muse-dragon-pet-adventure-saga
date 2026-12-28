import type Phaser from 'phaser';
import type { Freshet, PaintCurrent } from '../../../assets/map/kingdom048/current.ts';
import { type Water, type Weather } from '../../../assets/map/kingdom048/runoff.ts';
import { sample, SCALE } from '../../engine/realm.ts';

type Ink = Phaser.GameObjects.Graphics;

/** 跟著河床的動態水色，畫在橋板和人物下方。每次只記住隊伍旁邊的水況。 */
export class RiverLayer implements Freshet {
  private distance = 9*SCALE;
  private local: Water | undefined;
  private flood = 0;
  constructor(private g:Ink, readonly clock:Weather, private party:{x:number;y:number}, readonly still:boolean) {}

  reset() {
    this.distance = 9*SCALE;
    this.local = undefined;
  }

  get water() { return this.local; }

  paint: Freshet['paint'] = ({x,y,dx,dy,length,half}, water) => {
    const d=Math.hypot(x-this.party.x,y-this.party.y);
    if (d<this.distance) { this.distance=d; this.local=water; }
    const { level, flood }=water, g=this.g;
    this.flood=flood;
    // 豐水時主槽變寬；山洪夾帶泥沙。每筆的尖端藏進前後河段，避免彎處出現方角。
    const n=sample(x,y,127), l=length*.5, tip=l+Math.min(l*.7,half*.48);
    const w=half*(.26+.54*level+.08*n), u=-dy*w, v=dx*w;
    const a=x-dx*l, b=y-dy*l, c=x+dx*l, e=y+dy*l;
    const ribbon=(tone:number, alpha:number) => {
      g.fillStyle(tone,alpha).beginPath().moveTo(x-tip*dx,y-tip*dy)
        .lineTo(a-u,b-v).lineTo(c-u,e-v).lineTo(x+tip*dx,y+tip*dy)
        .lineTo(c+u,e+v).lineTo(a+u,b+v).closePath().fillPath();
    };
    ribbon(0x0c505e,.13+.16*level);
    if (flood>.01) {
      // 濁水帶灰綠，兩側留一線反光，中間按河段的流向拉出長紋。
      ribbon(0x536d60,.73*flood);
      g.lineStyle(1.5,0xc7e3d5,.48*flood).beginPath();
      for (const side of [-.92,.92]) {
        g.moveTo(a+u*side,b+v*side).lineTo(c+u*side,e+v*side);
      }
      const shift=.6*(n-.5);
      g.moveTo(x-dx*l*.74+u*shift,y-dy*l*.74+v*shift)
       .lineTo(x+dx*l*.66+u*(shift+.08),y+dy*l*.66+v*(shift+.08)).strokePath();
    }
    // 枯水時靠岸的碎礫露出水面，位置固定，隨水漲逐漸隱沒。
    if (level<.63) {
      const side=n>.5?1:-1, fade=(.63-level)*1.9;
      for(let j=0;j<3;j++) {
        const h=side*half*(.48+.32*sample(x,y,j)), r=half*(.043+.08*sample(x,y,j+3));
        const px=x+dx*l*(j-1)*.67-dy*h, py=y+dy*l*(j-1)*.67+dx*h;
        g.fillStyle(0x17393b,fade).fillEllipse(px,py+r*.36,2*r,1.32*r,8);
        g.fillStyle(j===1?0xb9a989:0x9c9178,fade).fillEllipse(px,py,1.92*r,1.19*r,8);
      }
    }
  };

  crest: PaintCurrent = ({dx,dy,radius,foam},x,y,light) => {
    const g=this.g, surge=this.flood;
    const w=radius*Math.min(1,.75+.25*light), u=-dy*w, v=dx*w;
    const a=x-dx*2, b=y-dy*2;
    g.lineStyle(2.8,0x12394c,.19*light).beginPath().moveTo(a-u,b-v).lineTo(a+u,b+v).strokePath();
    g.lineStyle(1.3+.6*foam+surge,0xe6fff9,(.38+.28*foam)*light).beginPath()
      .moveTo(a-u,b-v).lineTo(x,y).lineTo(a+.63*u,b+.63*v);
    if (foam+surge>.4) g.moveTo(x-5*dx,y-5*dy).lineTo(x+.86*u-7*dx,y+.86*v-7*dy);
    g.strokePath();
    if (surge>.12) {
      g.fillStyle(0xfffae8,.78*light*surge);
      for(let j=1;j<=3;j++) {
        const k=sample(j,radius,83)-.5;
        g.fillCircle(x+u*k-dx*j*3,y+v*k-dy*j*3,1+j*.26);
      }
    }
  };
}

/** 記住上次畫的是哪一塊。讀故事時雨停著不動，手機轉向、鏡頭移了，才知道要照新的範圍補畫 */
export class Framed {
  private x=NaN; private y=0; private width=0; private height=0;
  moved({ x, y, width, height }: Phaser.Geom.Rectangle): boolean {
    if (x===this.x && y===this.y && width===this.width && height===this.height) return false;
    this.x=x; this.y=y; this.width=width; this.height=height;
    return true;
  }
}

/** 陣雨取代飛絮，用原有畫筆一次描完雨絲。 */
export function shower(g:Ink, view:Phaser.Geom.Rectangle, t:number, rain:number) {
  const w=view.width+32,h=view.height+32;
  g.fillStyle(0x12283c,.16*rain).fillRect(view.x,view.y,view.width,view.height);
  g.lineStyle(1.25,0xe4fbff,.56*rain).beginPath();
  for(let i=0;i<60;i++) {
    const depth=.61+.62*sample(i,9,43), drop=t*441*depth;
    const x=view.x-16+(sample(i,9,44)*w+.24*drop)%w;
    const y=view.y-16+(sample(i,9,45)*h+drop)%h;
    g.moveTo(x,y).lineTo(x+3*depth,y+12.5*depth);
  }
  g.strokePath();
}
