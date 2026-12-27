import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import atlas from './river-life.webp';

type Site = {x:number; y:number; kind:0|1|2; span:number};
const key='town-river-life';
/** 一座城最多三處。溪魚只待在連續明水，避開橋與岸；鳳蝶只用沒有擺物件的草地。 */
export function habitats(zone: Zone): Site[] {
  const result: Site[] = [];
  const rows = zone.rows;
  const near = (x:number,y:number) => zone.objects.some(o => {
    const [w,h]=o.size ?? [1,1];
    return x>=o.at[0]-1 && x<o.at[0]+w+1 && y>=o.at[1]-1 && y<o.at[1]+h+1;
  });
  let pool=0,bank: Site|undefined, grove:Site|undefined;
  for(let y=1;y<rows.length-1;y++){
    const line=rows[y]!;
    for(const m of line.matchAll(/~{3,}/g)){
      const cells=m[0].length;
      if(cells>pool) {pool=cells;bank={x:(m.index!+cells/2)*TILE,y:(y+.5)*TILE,kind:2,span:Math.min(105,(cells-1)*TILE/2)};}
    }
    if (!grove && zone.ground!=='snow') {
      for(const m of line.matchAll(/\.{3,}/g)){
        const x=m.index!+Math.floor(m[0].length/2);
        if (!near(x,y)) {grove={x:(x+.5)*TILE,y:(y+.5)*TILE,kind:1,span:28};break;}
      }
    }
  }
  if (bank) result.push(bank);
  if (grove) result.push(grove);
  if (rows.some(line=>line.includes('T')) && zone.ground!=='snow')
    result.push({x:rows[0]!.length*TILE/2,y:Math.max(3,zone.spawn[1]-3)*TILE,kind:0,span:rows[0]!.length*TILE/2+80});
  return result;
}

export class Wildlife {
  private age=0;
  private alive=true;
  private actors: (Site & {img:Phaser.GameObjects.Image})[]=[];
  constructor(scene:Phaser.Scene, zone:Zone) {
    const sites=habitats(zone);
    if (!sites.length) return;
    const tex=scene.textures;
    scene.events.once('shutdown',()=>{
      this.alive=false; this.actors.length=0;
      if (tex.exists(key)) tex.remove(key);
    });
    void loadImage(atlas).then(image=>{
      if (!this.alive || image.width!==640 || image.height!==336) return;
      const sheet=tex.addImage(key,image);
      if(!sheet)return;
      for(let i=0;i<12;i++)sheet.add(i,0,(i%4)*160,Math.floor(i/4)*112,160,112);
      for(const site of sites){
        const {kind,x,y}=site;
        const img=scene.add.image(x,y,key,kind*4).setVisible(false)
          .setDepth(kind===0?80000:kind===1?y+9:1).setScale(kind===0?.26:kind===1?.115:.14);
        this.actors.push({...site,img});
      }
    }).catch(()=>{ /* 圖未載入時仍可走動。 */ });
  }
  update(hour:number,dt:number,paused:boolean){
    if (paused || !this.actors.length) return;
    this.age+=Math.min(60,dt);
    const t=this.age/1000;
    for(const {img,x,y,kind,span} of this.actors){
      const phase=(t%26)/9;
      const alpha=Math.min(1,(hour-6)/2,(18-hour)/2);
      const show=alpha>0 && (kind!==0 || phase<1);
      if(!show) { if(img.visible)img.setVisible(false);continue; }
      const f=kind*4+Math.floor(this.age/(kind===0 ? 95 : kind===1 ? 115 : 175))%4;
      if(Number(img.frame.name)!==f)img.setFrame(f);
      const a=t*(kind===1?1.13:.69);
      img.setVisible(true).setAlpha((kind===2?.56:1)*alpha);
      if(kind===0)img.setPosition(x+(phase*2-1)*span,y-36*Math.sin(phase*Math.PI)+4*Math.sin(6*t));
      else img.setFlipX(Math.cos(a)<0).setPosition(x+Math.sin(a)*span,y+(kind===1?12:4)*Math.sin(a*2.6));
    }
  }
}
