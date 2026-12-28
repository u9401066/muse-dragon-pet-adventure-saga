import type Phaser from 'phaser';
import { ShoreMotion } from '../motion/shore.ts';
import type { Zone } from '../../../src/content/schema.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { TILE } from '../../../src/engine/map.ts';

/** 跟著場景一起釋放。只用少數共用貼圖，減少動態時不建立動畫。 */
export class StreetMotion {
  private wheel?: {house: Phaser.GameObjects.Image; disk: Phaser.GameObjects.Image};
  private shore: ShoreMotion;
  private tracks: Phaser.GameObjects.Ellipse[] = [];
  private index = 0;
  private last?: {x:number; y:number};

  constructor(scene: Phaser.Scene, private zone: Zone) {
    if (zone.ground === 'snow') {
      for (let j=0;j<12;j++) this.tracks.push(scene.add.ellipse(0,0,4,8,0x647082).setDepth(-8).setAlpha(0));
    }
    this.shore = new ShoreMotion(scene, zone);
  }

  mill(scene: Phaser.Scene, props: Props, house: Phaser.GameObjects.Image): void {
    const key = props.make('town-wheel',()=>{
      const el=document.createElement('canvas');el.width=el.height=210;
      const g=el.getContext('2d')!;
      g.beginPath();g.arc(105,105,104,0,Math.PI*2);g.clip();
      g.drawImage(house.texture.getSourceImage() as HTMLImageElement,482,450,210,210,0,0,210,210);
      return el;
    });
    this.wheel={house,disk:scene.add.image(house.x+50.75,house.y-34.76,key).setScale(.25).setDepth(house.depth+.1).setVisible(false)};
  }

  update(t:number, dt:number, x:number, y:number, restored:boolean, halt=false): void {
    if(this.wheel && restored) {
      const {house,disk}=this.wheel;
      disk.setVisible(house.visible && house.alpha>.98).setTint(house.tintTopLeft);
      if(!halt) disk.rotation += dt*.00036;
    }
    this.shore.update(dt, x, y, restored, halt);
    if(!this.tracks.length) return;
    for(const print of this.tracks) if(print.alpha) print.setAlpha(Math.max(0,print.alpha-dt*.00006));
    if(!this.last){this.last={x,y};return;}
    const dx=x-this.last.x,dy=y-this.last.y,dist=Math.hypot(dx,dy);
    if(dist<16) return;
    this.last={x,y};
    if(this.zone.rows[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]!=='.') return;
    const side=(this.index%2?3:-3)/dist;
    this.tracks[this.index]!.setPosition(x+dy*side,y-dx*side).setRotation(Math.atan2(-dx,dy)).setAlpha(.42);
    this.index=(this.index+1)%this.tracks.length;
  }
}
