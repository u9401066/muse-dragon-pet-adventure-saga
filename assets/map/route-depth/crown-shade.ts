import type Phaser from 'phaser';
import type {Light} from '../daylight/sun.ts';

type Image = Phaser.GameObjects.Image;
const key='dappled-crown', width=224, height=144;
export const MAX_SHADES=10;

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
    dark.addColorStop(0,'rgba(23,32,33,.57)');dark.addColorStop(.60,'rgba(24,33,32,.44)');
    dark.addColorStop(1,'rgba(28,33,31,0)');
    ctx.fillStyle=dark;
    ctx.fillRect(x-r,y-r,r+r,r+r);
  };
  spot(0,0,.83);
  for(let j=0;j<31;j++){
    const t=j*2.4, a=Math.sqrt(rnd())*.69, x=Math.cos(t)*a,y=Math.sin(t)*a;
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
  for(let i=0;i<105;i++){
    const x=rnd()*1.64-.82,y=rnd()*1.64-.82;
    for(let j=0;j<4;j++){
      ctx.beginPath();
      ctx.ellipse(x+rnd()*.09,y+rnd()*.09,.01+rnd()*.028,.012+rnd()*.016,rnd()*Math.PI,0,Math.PI*2);
      ctx.fill();
    }
  }
  return !!scene.textures.addCanvas(key,paper);
}

/** 樹幹是投影原點，樹冠偏心時也跟著偏。 */
export function crownShade(x:number,y:number,w:number,h:number,anchor:number,light:Light) {
  const extent=Math.min(410,Math.max(w*1.42,h*.76));
  return {x:x+(.5-anchor)*w*1.22+light.side*h*.32, y:y-h*.19, width:extent,
    height:extent*(.57+.12*Math.abs(light.side)), alpha:(1-light.night)*.62};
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
      if(kind!=='tree'||!tree.active||tree.alpha<.04||!tree.visible||tree.displayHeight<97||
        tree.x<view.x-365||tree.x>view.right+365||tree.y<view.y-150||tree.y>view.bottom+215)continue;
      const shape=crownShade(tree.x,tree.y,tree.displayWidth,tree.displayHeight,tree.originX,light);
      if(shape.x+shape.width/2<view.x||shape.x-shape.width/2>view.right||shape.y+shape.height/2<view.y||shape.y-shape.height/2>view.bottom)continue;
      if(!this.pool[n]){
        if(!n&&!this.scene.textures.exists(key)&&!print(this.scene))return;
        this.pool.push(this.scene.add.image(0,0,key));
      }
      // 深度排在樹幹正後方。走進樹蔭的隊伍、路面和矮草會接到同一片影子。
      const shadow=this.pool[n++]!;
      if(shadow.depth!==tree.depth-.5)shadow.setDepth(tree.depth-.5);
      shadow.setVisible(true).setPosition(shape.x,shape.y).setDisplaySize(shape.width,shape.height)
        .setFlipX(!!(Math.floor(tree.x)&1)).setAlpha(shape.alpha*strength*tree.alpha);
      if(n===MAX_SHADES)break;
    }
    while(n<this.pool.length)this.pool[n++]!.setVisible(false);
  }
}
