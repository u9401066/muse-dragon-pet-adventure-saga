import type Phaser from 'phaser';
import { fixedCanvas } from '../kingdom048/edge.ts';

type Image = Phaser.GameObjects.Image;
const key = 'threshold-shade';
/** 牆腳、桌腳和物件壓在地面的暗部。一天中不隨太陽轉動，退場由 StreetSet 一起卸下。 */
export function contact(body:Image, house:boolean, room:boolean) {
  const {scene,displayWidth:w,displayHeight:h} = body;
  if (h < 12 || w < 12) return;
  if (!scene.textures.exists(key)) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 32;
    const g = c.getContext('2d')!;
    g.scale(1,.25);
    const wash = g.createRadialGradient(64,64,0,64,64,64);
    wash.addColorStop(0,'rgba(30,17,8,.84)');
    wash.addColorStop(.5,'rgba(36,21,11,.53)');
    wash.addColorStop(1,'rgba(38,23,12,0)');
    g.fillStyle=wash; g.fillRect(0,0,128,128);
    fixedCanvas(scene.textures,key,c);
  }
  const depth = Math.min(house ? 38 : 24, Math.max(7, h*.25));
  const shade = scene.add.image(body.x,body.y-depth*.09,key)
    .setDisplaySize(w*(house ? 1.22 : 1.12),depth)
    .setDepth(-3).setAlpha(house ? .62 : room ? .55 : .42);
  body.once('destroy',()=>{if(shade.scene)shade.destroy();});
}
