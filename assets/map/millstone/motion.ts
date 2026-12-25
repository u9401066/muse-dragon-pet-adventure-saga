import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { TILE } from '../../../src/engine/map.ts';

/** 跟著場景一起釋放。只用少數共用貼圖，減少動態時不建立動畫。 */
export class StreetMotion {
  private wheel?: {house: Phaser.GameObjects.Image; disk: Phaser.GameObjects.Image};
  private haze: Phaser.GameObjects.Image[] = [];
  private glints: Phaser.GameObjects.Ellipse[] = [];
  private tracks: Phaser.GameObjects.Ellipse[] = [];
  private index = 0;
  private last?: {x:number; y:number};

  constructor(scene: Phaser.Scene, private zone: Zone) {
    if (zone.ground === 'snow') {
      for (let j=0;j<12;j++) this.tracks.push(scene.add.ellipse(0,0,4,8,0x647082).setDepth(-8).setAlpha(0));
    }
    // 海霧與崖霧留在地面，角色、門和標記都在上方。
    const sea = zone.water==='sea', cliff = zone.water==='mist';
    if (sea || cliff) {
      for (let j=0;j<8;j++) {
        const col = sea ? 2+(j*7)%17 : 19+(j%3);
        const row = sea ? 17+(j*3)%11 : 2+j*3;
        this.haze.push(scene.add.image(col*TILE,row*TILE,'air','puff')
          .setDisplaySize(sea?246:170,sea?48:114).setDepth(-5).setAlpha(.14));
      }
    }
    if (!cliff) for (const [r,row] of zone.rows.entries()) for(let c=0;c<row.length;c++) {
      if(row[c]!=='~' || (c*7+r*11)%3!==0) continue;
      this.glints.push(scene.add.ellipse((c+.5)*TILE,(r+.5)*TILE,12,1.2,0xe6f9ea).setDepth(-7));
    }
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

  update(t:number, dt:number, x:number, y:number, restored:boolean): void {
    if(this.wheel && restored) {
      const {house,disk}=this.wheel;
      disk.setVisible(house.visible && house.alpha>.98).setTint(house.tintTopLeft);
      disk.rotation += dt*.00036;
    }
    this.haze.forEach((im,j)=>im.setOrigin(.5+.18*Math.sin(j*3+t*.00026),.5).setAlpha(.17+.08*Math.sin(j+t*.00073)));
    this.glints.forEach((im,j)=>im.setAlpha(.22+.21*Math.sin(t*.0017+j*2)).setScale(1+.56*Math.sin(j+t*.002),1));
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
