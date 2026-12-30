import { texture } from '../terrain048/terrain.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

// 只取實景量過、塔身窄於地籍的地點。留出中間的門和兩側可走的地磚。
export const courts: Readonly<Record<string, Record<string, number>>> = {
  'book-tower': { 'stair-tower':98 },
  everlight: { tower:117, palace:327 }, 'everlight-tower': { 'ever-tower':117, 'palace-7':327 }, 'tower-square': { 'last-tower':117, 'palace-7':327 },
  'chime-watch': { 'watch-tower':170 }, 'north-store': { 'scale-tower':173 },
  'scale-tower': { 'tower-door':173 },
  greyford: { 'bell-tower7':180, 'lamp-tower':180 }, 'turnback-reef': { lighthouse:180 },
};

export function footings(zone:Zone) {
  const plan=courts[zone.id];
  if (!plan) return [];
  return zone.objects.flatMap(o=>{
    const span=plan[o.id];
    if(!span || !o.size || o.kind!=='building')return [];
    const [c,r]=o.at,[w,h]=o.size;
    if(w*TILE<=span || !Array.from({length:h},(_,i)=>zone.rows[r+i]?.slice(c,c+w)).every(row=>row==='H'.repeat(w)))return [];
    return [{id:o.id,x:c*TILE,y:r*TILE,width:w*TILE,height:h*TILE,wing:(w*TILE-span)/2}];
  });
}

/** 石砌院落在地面建好時一次烘入；側牆向後退，前緣只蓋到原本不能走的格子。 */
export function drawCourts(g:CanvasRenderingContext2D,zone:Zone,textures:Phaser.Textures.TextureManager) {
  if (!courts[zone.id] || !textures.exists('stone-wall'))return;
  const wall=textures.get('stone-wall').getSourceImage() as HTMLImageElement;
  for (const {x,y,width,height,wing} of footings(zone)) {
    g.save();
    g.translate(x,y);
    g.beginPath();g.rect(0,0,width,height);g.clip();
    if(textures.exists('ground-flag')) {
      const stone=textures.get('ground-flag').getSourceImage() as HTMLImageElement;
      // 沿用街上的石板尺度和透視，寬敞的宮殿院落也不把一張石紋橫向拉長。
      g.fillStyle=texture(g,{img:stone,unit:4},1,.84);
      g.fillRect(0,0,width,height);
    }
    for(const side of [1,-1]){
      g.save();
      if(side<0){g.translate(width,0);g.scale(-1,1)}
      const w=wing+23;
      const shade=g.createLinearGradient(0,0,w,0);
      shade.addColorStop(0,'#201b18a8');shade.addColorStop(.16,'#80684a42');shade.addColorStop(1,'#2c2115d8');
      g.fillStyle=shade;g.fillRect(0,0,w,height);
      // 矮牆頂面沿側邊退至塔後，轉角以同一材質收頭。
      const h=w*wall.height/wall.width;
      g.fillStyle='#2b1c13a8';g.fillRect(2,0,10,height);
      for(let i=0;i<height;i+=24)g.drawImage(wall,0,0,wall.width*.22,wall.height*.46,1,i,10,24);
      g.drawImage(wall,0,-1,w,h);
      g.drawImage(wall,0,height-h,w,h);
      g.restore();
    }
    g.restore();
  }
}
