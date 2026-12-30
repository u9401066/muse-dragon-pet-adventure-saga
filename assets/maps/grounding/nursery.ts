import type Phaser from 'phaser';
import { fixedCanvas } from '../../map/kingdom048/edge.ts';
import { growTree } from './growth.ts';

type Image = Phaser.GameObjects.Image;
type View = {x:number;y:number;width:number;height:number};
type Task = {
  image:Image; base:string; species:string; seed:number; rootX:number; foot:number;
  decorate?: (canvas:HTMLCanvasElement)=>void;
  lease?:{id:string;bytes:number}; failed?:boolean;
};

// 王國寬 57,600、高 80,640 像素。每兩像素一格，兩株樹的根心不能長在同一格。
// 高位保留給城鎮與地標。不能用載入順序、季節、朝向當樹號。
export function treeSeed(x:number,y:number){
  return Math.floor(Math.round(y)/2)*32768+Math.floor(Math.round(x)/2);
}

function change(image:Image,id:string){
  const {displayWidth:w,displayHeight:h,originX:x,originY:y}=image;
  image.setTexture(id).setOrigin(x,y).setDisplaySize(w,h);
}

/** 只替近處的整張立牌長出枝冠。樹形預先畫在一張貼圖上，風擺時和普通樹一樣只畫一次。
 * 保留原圖作為缺圖與轉身的備援。只釋放自己建立的貼圖，其他場景仍能使用同一張母圖。 */
export class Nursery {
  private readonly trees=new Set<Task>();
  private bytes=0;
  private serial=0;
  private static next=0;
  private readonly group=++Nursery.next;

  constructor(private scene:Phaser.Scene, private limit=20*1024*1024){}

  register(image:Image,species:string,seed:number,rootX=.5,foot=.95,decorate?:Task["decorate"]) {
    const task:Task={image,base:image.texture.key,species,seed,rootX,foot};
    if(decorate)task.decorate=decorate;
    this.trees.add(task);
    const leave=()=>{
      if(!this.trees.delete(task))return;
      this.release(task);
    };
    image.once('destroy',leave);
    return leave;
  }

  private release(task:Task){
    if(!task.lease)return;
    const {id,bytes}=task.lease;
    if(task.image.active && task.image.texture?.key===id)this.restore(task);
    if(this.scene.textures.exists(id))this.scene.textures.remove(id);
    this.bytes-=bytes;
    delete task.lease;
  }

  private restore(t:Task){
    if(this.scene.textures.exists(t.base))change(t.image,t.base);
  }

  step(view:View){
    if(!view.width||!view.height)return;
    const cx=view.x+view.width/2,cy=view.y+view.height/2;
    let first:Task|undefined,nearest=Infinity,far:Task|undefined,farthest=0;
    for(const tree of this.trees){
      const im=tree.image;
      if(tree.failed || !im.active)continue;
      const dx=im.x-cx,dy=im.y-cy;
      const d=Math.max(Math.abs(dx)-view.width/2-im.displayWidth*.6,
        Math.abs(dy-im.displayHeight*(im.originY-.5))-view.height/2-im.displayHeight*.55);
      if(tree.lease){
        if(d>288)this.release(tree);
        else if(d>farthest){far=tree;farthest=d;}
      }else if(d<156 && d<nearest && im.texture.key===tree.base){
        nearest=d;first=tree;
      }
    }
    if(!first)return;
    const {image,species,seed,rootX,foot}=first;
    const src=image.texture.getSourceImage() as HTMLImageElement|HTMLCanvasElement;
    if(!src?.width||!src.height)return;
    const w=Math.min(src.width,Math.ceil(image.displayWidth*2));
    const h=Math.min(src.height,Math.ceil(image.displayHeight*2));
    if(w<2||h<2)return;
    const bytes=w*h*4;
    if(this.bytes+bytes>this.limit){
      if(nearest>0||!far)return;
      this.release(far);
      if(this.bytes+bytes>this.limit)return;
    }
    const canvas=growTree(src,w,h,species,seed,rootX,foot);
    if(!canvas){first.failed=true;return;}
    first.decorate?.(canvas);
    const id=first.base+'-tree-'+this.group+'-'+(++this.serial);
    fixedCanvas(this.scene.textures,id,canvas);
    if(!this.scene.textures.exists(id)){first.failed=true;return;}
    this.bytes+=bytes;
    first.lease={id,bytes};
    change(image,id);
  }

  snapshot(){
    let ready=0,failed=0;
    for(const t of this.trees){
      if(t.lease)ready++;
      if(t.failed)failed++;
    }
    return {registered:this.trees.size,ready,failed,bytes:this.bytes};
  }

  clear(){
    for(const tree of this.trees)this.release(tree);
    this.trees.clear();
  }
}

// 固定巨木與小站借景各用自己的位置。退霧新增一座聚落不會改變原先的樹號。
export function landmarkSeed(x:number,y:number){
  return 0xd0000000+Math.floor(Math.round(y)/4)*16384+Math.floor(Math.round(x)/4);
}
