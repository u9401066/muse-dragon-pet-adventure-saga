import type Phaser from 'phaser';
import type {Light} from '../daylight/sun.ts';

type Image = Phaser.GameObjects.Image;
const key='dappled-crown', width=320, height=208;
export const MAX_SHADES=10;
export const MIN_CROWN_HEIGHT=70;

// 枝葉分成幾團，沿枝梢留透光的小孔。整個野外場景共用一張，換時辰只動位置與濃淡。
function print(scene:Phaser.Scene){
  const paper=scene.game.canvas.ownerDocument.createElement('canvas');
  paper.width=width; paper.height=height;
  const ctx=paper.getContext('2d');
  if(!ctx)return false;
  let seed=71;
  function rnd(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
  ctx.scale(width/2,height/2);
  ctx.translate(1,1);
  const spot=(x:number,y:number,r:number)=>{
    const dark=ctx.createRadialGradient(x,y,0,x,y,r);
    dark.addColorStop(0,'rgba(13,25,34,.69)');dark.addColorStop(.60,'rgba(18,28,36,.54)');
    dark.addColorStop(1,'rgba(28,33,31,0)');
    ctx.fillStyle=dark;
    ctx.fillRect(x-r,y-r,r+r,r+r);
  };
  // 高枝在林緣投下疏影，根心偏暗。把遮光和葉隙留在同一張圖，遠看仍讀得到土色。
  spot(0,0,.94);
  spot(0,-.12,.51);
  for(let j=0;j<31;j++){
    const t=j*2.4, a=Math.sqrt(rnd())*(.60+.14*Math.cos(t*3)), x=Math.cos(t)*a,y=Math.sin(t)*a;
    spot(x,y,.17+.127*rnd());
    ctx.fillStyle='rgba(19,27,24,.51)';
    for(let k=0;k<15;k++){
      ctx.beginPath();
      ctx.ellipse(x+(rnd()-.5)*.43,y+(rnd()-.5)*.45,.017+rnd()*.035,.012+rnd()*.025,rnd()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation='destination-out';
  ctx.fillStyle='rgba(0,0,0,.8)';
  for(let i=0;i<82;i++){
    const x=rnd()*1.64-.82,y=rnd()*1.64-.82;
    for(let j=0;j<4;j++){
      ctx.beginPath();
      ctx.ellipse(x+rnd()*.09,y+rnd()*.09,.01+rnd()*.028,.012+rnd()*.016,rnd()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
  }
  // 樹梢之間的大空隙與沿著葉緣的窄光點一起移動。只在原陰影上開孔，
  // 同一張紋理隨雲量、日照、遮擋一起淡去，夜色裡不留一圈黃光。
  for (let i=0;i<27;i++) {
    const angle=i*2.4, distance=Math.sqrt(rnd())*.66;
    const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.64+rnd()*.35);
    ctx.scale(.08+rnd()*.18,.045+rnd()*.09);
    const gap=ctx.createRadialGradient(0,0,.08,0,0,1);
    gap.addColorStop(0,'#000f');gap.addColorStop(1,'#0000');
    ctx.fillStyle=gap;
    ctx.fillRect(-1,-1,2,2);
    ctx.globalCompositeOperation='source-over';
    const amber=ctx.createRadialGradient(0,0,0,0,0,1);
    amber.addColorStop(0,'#ffe6a05c');amber.addColorStop(1,'#ffde8700');
    ctx.fillStyle=amber;
    ctx.fillRect(-1,-1,2,2);
    ctx.fillStyle='#fff1bac4';
    for (let leaf=0;leaf<5;leaf++) {
      ctx.beginPath();
      ctx.ellipse((rnd()-.5)*1.3,rnd()-.5,.06+rnd()*.13,.08+rnd()*.15,rnd()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  // 末梢超出邊界時讓陰影先退完。避免地表上出現一段筆直的裁切痕。
  const edge=ctx.createRadialGradient(0,0,.57,0,0,.99);
  edge.addColorStop(0,'#000');edge.addColorStop(.62,'#000b');edge.addColorStop(1,'#0000');
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=edge;
  ctx.fillRect(-1,-1,2,2);
  return !!scene.textures.addCanvas(key,paper);
}

/** 樹幹是投影原點，樹冠偏心時也跟著偏。 */
export function crownShade(x:number,y:number,w:number,h:number,anchor:number,light:Light) {
  // 細長針葉樹保留狹長影子。巨木也要讓根心落在影子內，不隨高度無限移遠。
  const side=light.side, low=Math.abs(side);
  const extent=Math.min(448,Math.max(w*1.6,h*.76)*(1+.38*low));
  const offset=(.5-anchor)*w*1.12+side*h*.54;
  const reach=Math.min(h*.31,extent*.32);
  return {x:x+Math.min(extent*.35,Math.max(-extent*.35,offset)),
    y:y+reach*(.24+.22*low),width:extent,
    height:extent*(.62+.09*low), alpha:(1-light.night)*.71};
}

export class CrownShades {
  private pool:Image[]=[];
  constructor(private scene:Phaser.Scene){}
  clear(){
    for(const image of this.pool)image.destroy();
    this.pool.length=0;
    if(this.scene.textures.exists(key))this.scene.textures.remove(key);
  }
  paint(group:ReadonlyMap<Image,string>,view:Phaser.Geom.Rectangle,light:Light,strength:number){
    let n=0;
    if(strength>.01 && light.night<.99)for(const [tree,kind] of group){
      if(kind!=='tree'||!tree.active||tree.alpha<.04||!tree.visible||tree.displayHeight<MIN_CROWN_HEIGHT)continue;
      const shape=crownShade(tree.x,tree.y,tree.displayWidth,tree.displayHeight,tree.originX,light);
      if(shape.x+shape.width/2<view.x||shape.x-shape.width/2>view.right||shape.y+shape.height/2<view.y||shape.y-shape.height/2>view.bottom)continue;
      if(!this.pool[n]){
        if(!n&&!this.scene.textures.exists(key)&&!print(this.scene))return;
        // 和腳影同屬地表，壓在矮草、根盤上面。角色走到樹後不會被另一棵的陰影整身蓋住。
        this.pool.push(this.scene.add.image(0,0,key).setDepth(-4));
      }
      const shadow=this.pool[n++]!;
      // 只在樹蔭更換位置時挑翻面。枝葉迎風擺動不能讓整片投影左右跳。
      shadow.setVisible(true).setPosition(shape.x,shape.y).setDisplaySize(shape.width,shape.height)
        .setFlipX(!!(Math.floor(tree.x)&1)).setFlipY(!!(Math.floor(tree.y)&1))
        .setAlpha(shape.alpha*strength*tree.alpha);
      if(n===MAX_SHADES)break;
    }
    while(n<this.pool.length)this.pool[n++]!.setVisible(false);
  }
}
