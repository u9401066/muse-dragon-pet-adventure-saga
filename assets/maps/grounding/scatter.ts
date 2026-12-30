import type Phaser from 'phaser';
import { sample } from '../../../src/engine/realm.ts';
import { fixedCanvas } from '../../map/kingdom048/edge.ts';

type Image=Phaser.GameObjects.Image;
interface Site {key:string;x:number;y:number}
type Cell={image:Image;site:Site;x:number;y:number;w:number;h:number;animal:boolean};

// 將兩軸各十九、二十位交錯混合，仍可反推原座標。避免大量草石擠到同一個 32 位種子。
// 位置從勘地取，不能從坡面投影、行走或飛行後的畫面位置取。
export function specimen(x:number,y:number){
  const u=Math.round(x*8),v=Math.round(y*8);
  const a=u^(Math.imul(v,0x75bd1)&524287);
  const b=v^(Math.imul(a,0x95db9)&1048575);
  return a*1048576+b;
}

/** 低草按根部抽側芽，碎石另配小塊。動物保留身體和腳，背部的毛色、胸羽因個體有別。
 * 不改地圖格、腳點、標籤、陰影或碰撞。這一層只在長出地磚時合成。 */
function compose(g:CanvasRenderingContext2D,c:Cell){
  const {image,site,w,h,animal}=c;
  const pic=image.texture.getSourceImage() as HTMLCanvasElement|HTMLImageElement;
  const id=specimen(site.x,site.y),x=Math.floor(id/1048576),y=id%1048576;
  const a=x/524288,b=y/1048576,t=(n:number)=>sample(x,y,n);
  const stone=/rock|basalt|crag/.test(site.key), herb=/^(reed|fern|lily|tea)$/.test(site.key);
  const foot=h*image.originY, root=w*image.originX;
  g.save();g.translate(c.x,c.y);
  if(herb||stone){
    // 一叢可長出一到兩簇不同高度的側枝，中心主株保留花與果實。
    const k=.69+a*.27, main=.78+b*.22;
    for(let i=0;i<(t(3)<.48?1:2);i++){
      const left=(i===0)!==(t(4)<.5),scale=.18+t(7+i)*.31;
      const sw=scale*w,sh=minH(scale*(stone?.88:1.26));
      g.drawImage(pic,left?0:w-sw,foot-sh*image.originY,sw,sh);
    }
    const skew=(t(1)-.5)*(1-k)*.82;
    g.save();g.translate(root,foot);g.transform(k,0,skew*w/h,main,0,0);
    g.drawImage(pic,-root,-foot,w,h);g.restore();
    function minH(k:number){return Math.min(h,h*k);}
  }else{
    const width=animal?.91+.09*a:.86+.14*a,height=animal?.94+.06*b:.93+.07*b;
    g.drawImage(pic,root*(1-width),foot*(1-height),w*width,h*height);
  }
  // 僅著色在原有輪廓上。色差限制在材料的受光範圍，保留物種辨識特徵。
  g.globalCompositeOperation='source-atop';
  g.fillStyle=stone?'#4d5942':animal?'#714728':herb?(a>.5?'#d5b345':'#204935'):'#8a592f';
  g.globalAlpha=.03+.12*t(10);g.fillRect(0,0,w,h);
  const patches=animal?6:3;
  g.fillStyle=t(22)>.5?'#ffe5ac':'#3e2a1d';
  for(let n=0;n<patches;n++){
    g.globalAlpha=.06+t(23+n)*.18;
    g.beginPath();
    g.ellipse((.18+.64*t(31+n))*w,(.29+.42*t(40+n))*h,
      (.025+.09*t(56+n))*w,(.025+.055*t(72+n))*h,t(81+n)*Math.PI,0,Math.PI*2);
    g.fill();
  }
  g.restore();
}

let serial=0;
/** 同磚小物合成透明圖集，顯示物仍是一件一筆。走離該磚即釋放，動物只在首次現身時製圖。 */
export class Scatter {
  private cells:Cell[]=[];
  add(image:Image,site:Site,animal=false){
    const w=Math.ceil(Math.min(image.width,image.displayWidth*2));
    const h=Math.ceil(Math.min(image.height,image.displayHeight*2));
    if(w>=2&&h>=2&&w<=508&&h<=508)this.cells.push({image,site,w,h,animal,x:0,y:0});
  }
  finish(){
    const cells=this.cells;
    if(!cells.length)return;
    cells.sort((a,b)=>b.h-a.h);
    const pages:Cell[][]=[];
    let x=2,y=2,row=0;
    for(const c of cells){
      if(x+c.w+2>512){x=2;y+=row+4;row=0;}
      if(y+c.h+2>512){x=2;y=2;row=0;}
      if(x===2&&y===2)pages.push([]);
      c.x=x;c.y=y;x+=c.w+4;row=Math.max(row,c.h);
      pages[pages.length-1]!.push(c);
    }
    for(const group of pages){
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(...group.map(c=>c.x+c.w+2));
      canvas.height=Math.max(...group.map(c=>c.y+c.h+2));
      const g=canvas.getContext('2d');if(!g)continue;
      g.imageSmoothingQuality='medium';
      for(const c of group)compose(g,c);
      const textures=group[0]!.image.scene.textures,id='scatter-'+(++serial);
      fixedCanvas(textures,id,canvas);
      if(!textures.exists(id))continue;
      const page=textures.get(id);
      let count=group.length;
      const drop=()=>{if(--count===0&&textures.exists(id))textures.remove(id);};
      for(const [i,c] of group.entries()){
        const {image}=c;
        const {displayWidth:w,displayHeight:h,originX:ox,originY:oy}=image;
        page.add(String(i),0,c.x,c.y,c.w,c.h);
        image.setTexture(id,String(i)).setOrigin(ox,oy).setDisplaySize(w,h);
        image.once('destroy',drop);
      }
    }
  }
}

/** 畫在地面上的扁石、禾束和菜堆。位置以世界座標取樣，不讓同一件橫跨兩磚時錯開。
 * 畫筆的原點先移到腳下。作物旁邊再疊小捆，不另外建立任何紋理。 */
export function stampDetail(g:CanvasRenderingContext2D,pic:HTMLImageElement,key:string,
  x:number,y:number,w:number,h:number) {
  const id=specimen(x,y);
  const a=Math.floor(id/1048576), b=id%1048576, otter=key==='otter';
  if(key==='grain'||key==='roots') {
    const r=.42+.26*sample(a,b,7);
    g.drawImage(pic,sample(a,b,9)<.5?-w*.59:w*(.59-r),-r*h,r*w,r*h);
  }
  const amount=otter?.06:.19;
  g.transform(1-amount*a/524288,0,(sample(a,b,11)-.5)*amount,1-amount*b/1048576,0,0);
  g.drawImage(pic,-w/2,-h,w,h);
}
