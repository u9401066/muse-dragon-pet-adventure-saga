import { deckScale } from './deck.ts';
import type Phaser from 'phaser';
import { sample } from '../../../src/engine/realm.ts';
import type { bridgeSites } from '../../../src/engine/bridges.ts';
import { fixedCanvas } from '../kingdom048/edge.ts';

type Crossing=ReturnType<typeof bridgeSites>[number];
type Paint=CanvasRenderingContext2D;
type Pictures=Record<string,HTMLImageElement>;
const {abs,cos,sin,ceil,max,min,PI}=Math;

// 板材、柱頭、翼牆、欄間距、輪痕深度。橋長、方向、通行寬度仍由遊戲的橋址決定。
// 柱頭用材依當地工作與濕度選，舊渡口和聽雨橋都用耐水木料，護岸做法不同。
const styles:Record<string,readonly [number,number,number,number,number]>={
  paper:[3,0,2,56,.24],rain:[1,1,0,60,.35],tea:[0,2,0,51,.29],
  persimmon:[3,2,1,63,.42],arch:[0,3,2,58,.45],ferry:[1,0,2,70,.33],
  bell:[2,2,0,74,.34],study:[0,1,2,49,.26],'grain-cart':[0,0,1,59,.94],
  wheel:[2,1,0,53,.59],confluence:[1,1,2,48,.36],'rice-husk':[0,3,1,60,.54],
  reed:[1,0,0,49,.28],'south-inn':[3,1,1,46,.39],'ridge-ford':[2,0,3,52,.32],
};
export function joinery(b:Crossing){
  const a=Math.atan2(sin(b.angle),cos(b.angle));
  const angle=abs(a)>PI/2?a-Math.sign(a)*PI:a;
  const stone=b.gate.material==='stone';
  const [timber,post,bank,bay,wear]=styles[b.gate.id]??[1,stone?3:0,2,60,.3];
  const half=b.span/2+5, width=stone?44:41;
  const radius=ceil(abs(cos(angle))*(half+42)+abs(sin(angle))*(width+51)+14);
  const rise=ceil(abs(sin(angle))*(half+42)+abs(cos(angle))*(width+51)+42);
  return {angle,stone,timber,post,bank,wear,half,width,radius,rise,
    bays:max(2,Math.round(b.span/bay)),seed:(b.x|0)*31+(b.y|0)};
}

function shade(g:Paint,x:number,y:number,w:number,h:number,ink:string){
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,ink);grad.addColorStop(1,'#251b1000');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
}

/** 橋軸是局部 x，立柱永遠向螢幕上方長。橋面和前欄分開，人物走在兩者之間。
 * 材料沒到齊時保留原橋。單座只在視野外圈製作，遠離後連兩張畫布一起回收。 */
export function buildSpan(b:Crossing,art:Pictures){
  const {angle:a,stone,timber,post,bank,wear,half:H,width:W,radius,rise,bays,seed}=joinery(b);
  const blocks=art['span-masonry'], wood=art['span-lumber'], arch=art['stone-bridge'];
  if(!blocks?.naturalWidth || !(stone?arch:wood)?.naturalWidth)return;
  const make=()=>{
    const el=document.createElement('canvas');
    el.width=radius*4;el.height=rise*4;
    const g=el.getContext('2d')!;
    g.scale(2,2);g.translate(radius,rise);g.rotate(a);
    return g;
  };
  const g=make(),front=make(), roll=(k:number)=>sample(seed,137,k);
  // 畫布的上方固定指向天空，u、v 為踏面座標，z 為高度。
  const lift=(ctx:Paint,u:number,v:number,z:number)=>{ctx.translate(u,v);ctx.rotate(-a);ctx.translate(0,-z);};
  const point=(u:number,v:number,z:number)=>[u-z*sin(a),v-z*cos(a)] as const;
  const strip=(ctx:Paint,id:number,u:number,v:number,w:number,h:number,flip=false)=>{
    ctx.save();lift(ctx,u,v,0);if(flip)ctx.scale(-1,1);
    const d=blocks!.width/4;
    ctx.drawImage(blocks!,(id%4)*d,id<4?24:319,d,id<4?267:111,-w/2,-h+1,w,h);
    ctx.restore();
  };
  // 開口沿溪保留。投影在水面和兩岸上逐漸散開，沒有跨河的一整塊實心橋基。
  shade(g,12*sin(a),12*cos(a),H+26,W+36,'#19160ee0');
  if(!stone){
    g.save();g.translate(...point(0,0,-10));
    g.fillStyle='#1e201c4a';g.fillRect(-H+3,-W,2*H-6,2*W);g.restore();
  }
  for(const side of [-1,1])for(const end of [-1,1]){
    const k=5+end*3+side;
    const u=end*(H-5+roll(k+66)*8),v=side*(W+(stone ? side>0?16:-1 : 10)+roll(k+97)*6);
    shade(g,u,v,35,25,'#292011db');
    const reverse=cos(a)*end-sin(a)*side<0;
    strip(g,4+bank,u,v,26+roll(k)*13,12+roll(27+k)*9,reverse);
    // 同樣的翼牆在溪側露出，靠岸一端有崩落的石塊與草根。
    for(let i=0;i<6;i++){
      const img=art[i%2?'rock-a':'rock-b'];
      if(!img?.naturalWidth)continue;
      const w=5+roll(i*k+103)*12;
      g.save();lift(g,u+end*(roll(k*12+i)-.46)*38,v+side*(roll(90+k+i)-.22)*19,-2);
      g.drawImage(img,-w/2,-w*.37,w,w*.56);g.restore();
    }
  }
  // 梁側厚度沿垂直方向投影，輪跡在橋面上，車道不跟著換寬。
  if(!stone)for(let drop=7;drop>=1;drop-=2){
    g.fillStyle=drop>6?'#342519':drop>2?'#57412f':'#33291d';
    g.fillRect(-H+drop*sin(a),-W+drop*cos(a),2*H,2*W);
  }
  if(stone){
    // 拱腹在水面上方，原來的石欄保留，兩端加橋柱和各地的護腳石。
    const img=arch!;
    const x=-H-4,span=2*H+8;
    g.drawImage(img,x,-51,span,135);
    // 拱洞保留原圖透明處。僅將近側欄牆覆到人物前面，不讓石橋上方的地面蓋住鞋子。
    front.save();front.beginPath();front.moveTo(x,24);
    front.quadraticCurveTo(0,-4,-x,24);front.lineTo(-x,87);front.lineTo(x,87);
    front.clip();front.drawImage(img,x,-51,span,135);front.restore();
  }else{
    const img=wood!,sw=img.width,sh=img.height/4;
    const len=min(sw-4,H*2*(timber===2?3.45:2.55));
    g.drawImage(img,2+(sw-len-4)*roll(13),sh*timber+3,len,sh-6,-H,-W,2*H,2*W);
    for(const side of [-1,1]){
      const edge=side*(W-4);
      g.fillStyle='#3c241d';g.fillRect(-H,edge-3,H*2,6);
      g.fillStyle='#876440';g.fillRect(-H,edge-2,H*2,3);
      g.fillStyle='#d4b57f';g.fillRect(-H,edge-2,H*2,.8);
    }
  }
  for(const side of [-1,1]){
    const at=side*14, dark=wear*(side===1?.67:.4);
    const rut=g.createLinearGradient(0,at-5,0,at+5);
    rut.addColorStop(0,'#6e533200');rut.addColorStop(.31,'rgba(235,196,137,'+dark*.29+')');
    rut.addColorStop(.54,'rgba(49,29,14,'+dark*.58+')');rut.addColorStop(1,'#86512200');
    g.fillStyle=rut;
    for(let u=-H-1,i=0;u<H;i++,u+=6){
      g.globalAlpha=.56+.44*roll(508+i);
      g.fillRect(u,at-5,min(6,H-u+1),10);
    }
    g.globalAlpha=1;
    // 泥土帶上橋的方向沿著車轍。鋪面向兩邊散開，保留腳下可讀的平整區。
    const apron=g.createLinearGradient(side*(H-15),0,side*(H+23),0);
    apron.addColorStop(0,'#92714400');apron.addColorStop(.4,'#b8945f97');apron.addColorStop(1,'#c3a46b00');
    g.fillStyle=apron;g.fillRect(side*H-15,-W+4,30,2*W-8);
    for(let n=0;n<84;n++){
      const k=n*4+(side+1)*210;
      const u=side*(H-9+roll(k)*29),v=(roll(k+1)*2-1)*(W-3);
      const r=.25+roll(k+2)**3*(abs(v)>26?2.6:1.2);
      g.fillStyle=roll(k+3)>.47?'#3b261d70':'#ffe1a86e';
      g.beginPath();g.ellipse(u,v,r,r*.6,roll(k)*3,0,7);g.fill();
    }
    if(stone)continue;
    const ctx=side<0?g:front;
    const edge=side*(W-2),dx=(2*H-7)/bays;
    for(let i=0;i<=bays;i++){
      const u=3.5-H+i*dx,end=!i||i===bays;
      const size=end?18:11,top=end?31:21;
      shade(g,u+4*sin(a),edge+5*cos(a),size*1.1,9,'#1f180ec4');
      strip(ctx,post,u,edge,size,top);
      if(!i)continue;
      // 下垂的纜繩有亮側與背光面。接近直向時仍讓繩索貼在立柱外側。
      for(const z of [9,17]){
        ctx.beginPath();ctx.moveTo(...point(u-dx,edge,z));
        ctx.quadraticCurveTo(...point(u-dx/2,edge,z-4-roll(i)*4),...point(u,edge,z));
        ctx.strokeStyle='#462e1a';ctx.lineWidth=3.1;ctx.stroke();
        ctx.strokeStyle='#b48b50';ctx.lineWidth=1.75;ctx.stroke();
        ctx.strokeStyle='#f5d799';ctx.lineWidth=.8;ctx.setLineDash([1,2.4]);ctx.stroke();ctx.setLineDash([]);
      }
    }
  }
  return {base:g.canvas,front:front.canvas};
}

type Pair=Phaser.GameObjects.Image[];
export class BridgeViews {
  private mounted=new Map<Crossing,{parts:Pair;keys:string[];ready:boolean}>();
  constructor(private scene:Phaser.Scene,private crossings:Crossing[],private art:Pictures){}
  private remove(b:Crossing){
    const old=this.mounted.get(b);
    if(!old)return;
    old.parts.forEach(p=>p.destroy());
    for(const key of old.keys)if(this.scene.textures.exists(key))this.scene.textures.remove(key);
    this.mounted.delete(b);
  }
  stream(x:number,y:number,w:number,h:number){
    for(const b of this.crossings){
      const d=max(abs(b.x-x)-w/2,abs(b.y-y)-h/2)-b.span/2;
      const have=this.mounted.get(b);
      if(d>560){if(have)this.remove(b);continue;}
      if(d>360||have?.ready)continue;
      const stone=b.gate.material==='stone';
      if(have && (!this.art['span-masonry'] || !this.art[stone?'stone-bridge':'span-lumber']))continue;
      const deck=buildSpan(b,this.art), {scene}=this;
      if(!deck && have)continue;
      this.remove(b);
      const parts:Pair=[],keys:string[]=[];
      if(deck){
        for(const layer of ['base','front'] as const){
          const key='crossing-'+b.gate.id+'-'+layer;
          fixedCanvas(scene.textures,key,deck[layer]);
          keys.push(key);
          parts.push(scene.add.image(b.x,b.y,key).setScale(.5).setDepth(layer==='base'?-7:b.y+b.span/2+50));
        }
      }else{
        const id=stone?'arch-span':'wood-span';
        if(!scene.textures.exists(id))continue;
        parts.push(scene.add.image(b.x,b.y,id).setRotation(joinery(b).angle).setScale(deckScale(stone,b.span),.5).setDepth(-7));
      }
      this.mounted.set(b,{parts,keys,ready:!!deck});
    }
  }
  clear(){for(const b of this.mounted.keys())this.remove(b);}
}
