import type Phaser from 'phaser';
import type { Shadows } from '../route-depth/shadows.ts';
import type { Sight } from '../../maps/station-fit/sight.ts';
import { frames, overlook, sheet, stalls } from './layout.ts';
import url from '../../maps/depth/watch-hill.webp';

type Image = Phaser.GameObjects.Image;
type Load = (url:string)=>Promise<HTMLImageElement>;
let reserve: { image?:HTMLImageElement; promise:Promise<HTMLImageElement|null> } | undefined;

/** 外城那一張的網址 */
export { url as terraceUrl };
/** 城內與城外共用解碼。若載不到裝飾，原來的城門仍可顯示與通行。 */
export function prepareTerrace(inside:boolean,load:Load) {
  if(!inside){reserve=undefined;return;}
  if(reserve) return;
  const promise=load(url).catch(()=>null);
  reserve={promise};
  void promise.then(image=>{ if(image && reserve?.promise===promise) reserve.image=image; });
}
export function takeTerrace(load:Load) {
  const ready=reserve;
  reserve=undefined;
  return ready?.image ?? ready?.promise ?? load(url).catch(()=>null);
}

export function terrace(scene:Phaser.Scene,gate:Image,shadows:Shadows,
  shade:(scene:Phaser.Scene,width:number)=>Image,still:boolean,late:boolean) {
  const tex=scene.textures.get(sheet);
  for(const [id, [x,y,w,h]] of Object.entries(frames)) if(!tex.has(id)) tex.add(id,0,x,y,w,h);
  const {x,y,depth}=gate;
  const image=(id:keyof typeof frames,dx:number,dy:number,z:number)=>scene.add.image(x+dx,y+dy,sheet,id)
    .setOrigin(.5,1).setDepth(z).setName('watch-'+id);
  const ridge=image('ridge',0,-259,depth-2).setScale(461/frames.ridge[2]);
  const roofs=image('roofs',0,-207,depth-1).setScale(482/frames.roofs[2]);
  // 門檻藏入拱門下緣，碎石在八芒星前收尾。只鋪地面，人物與攤車的腳影留在上方。
  const sill=image('threshold',0,55,-7).setScale(207/frames.threshold[2]);
  const front:Image[]=[ridge,roofs], parts:Image[]=[ridge,roofs,sill];
  // 以原有的臺灣杉與樟樹遮住屋群兩端的基線，樹根藏在城牆後方。
  for(const [id,dx,dy,h] of [["taiwania",-226,-151,155],["camphor",220,-133,168],["cypress",242,-145,124],["camphor",-238,-111,143]] as const) {
    const key="land-"+id;
    if(!scene.textures.exists(key)) continue;
    const crown=scene.add.image(x+dx,y+dy,key).setOrigin(.5,.97).setDepth(depth-.5).setFlipX(dx>0);
    parts.push(crown.setScale(h/crown.height));
    front.push(crown);
  }
  for(const item of stalls) {
    const actor=image(item.id,item.x,item.y,y+item.y-1)
      .setOrigin(.5,item.foot).setScale(item.h/frames[item.id][3]);
    const contact=shade(scene,item.width).setPosition(actor.x,actor.y-1).setDepth(actor.depth-.1);
    shadows.track(actor,item.id==='guard'?'folk':'verge');
    parts.push(contact,actor);front.push(actor);
  }
  let fade=late && !still?0:1, last=-1;
  function tint(alpha:number) {
    if (last===alpha) return;
    last=alpha;
    for (const part of parts) part.setAlpha(alpha);
    ridge.setAlpha(alpha*.86);
  }
  tint(gate.alpha*fade);
  return {
    parts,
    update(sight:Sight) {
      const cam=scene.cameras.main, box=cam.worldView;
      if(!box.width || !box.height) return;
      const dx=box.x+box.width/2-x, dy=box.y+box.height/2-y;
      if(Math.abs(dx)>box.width/2+375 || dy>box.height/2+65 || dy< -box.height/2-470) return;
      const pose=overlook(dx,dy,still);
      ridge.setPosition(x+pose.ridgeX,y+pose.ridgeY);
      roofs.setPosition(x+pose.roofsX,y+pose.roofsY);
      if(fade<1) fade=Math.min(1,fade+Math.min(50,scene.game.loop.delta)/320);
      tint(gate.alpha*fade*fade*(3-2*fade));
      for (const who of front) sight.check(who);
    }
  };
}
