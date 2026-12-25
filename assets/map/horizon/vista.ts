import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import mill from './millstone.webp';
import port from './three-lamps-harbor.webp';
import snow from './silent-granary.webp';
import cliff from './thunder-cliff.webp';
import crown from './everlight.webp';
import library from './sealed-library.webp';
import inn from './crossroads-inn.webp';
import chime from './chime-watch.webp';
import post from './east-post.webp';
import bridge from './east-bridge.webp';
import reef from './turnback-reef.webp';

// 每張長卷選一處主景，避開右上角的地圖。
export const vistas: Record<string, [string, number]> = {
  millstone: [mill,.28], 'three-lamps-harbor': [port,.39], 'silent-granary': [snow,.29],
  'thunder-cliff': [cliff,.38], everlight: [crown,.36], 'sealed-library': [library,.33],
  'crossroads-inn': [inn,.28], 'chime-watch': [chime,.32], 'east-post': [post,.30],
  'east-bridge': [bridge,.5], 'turnback-reef': [reef,.4],
};

/** 霧帶順著林冠高低消散。只在進城時畫一次。 */
function soften(img: HTMLImageElement) {
  const el=document.createElement('canvas'), w=el.width=img.width, h=el.height=img.height+134;
  const g=el.getContext('2d')!;
  // 任務欄後的天色從原畫上緣延展，底下的地標維持比例。
  const sky = 72;
  let y = 0;
  for (let i=0; i<sky; i++) {
    const next = i+1 + Math.round(134*(1-(1-(i+1)/sky)**2));
    g.drawImage(img,0,i,w,1,0,y,w,next-y);
    y=next;
  }
  g.drawImage(img,0,sky,w,img.height-sky,0,y,w,img.height-sky);
  g.globalCompositeOperation='destination-out';
  const mist=g.createLinearGradient(0,0,0,h);
  mist.addColorStop(0,'#ffffff00'); mist.addColorStop(.68,'#ffffff00');
  mist.addColorStop(.81,'#ffffff52'); mist.addColorStop(.95,'white');
  for(let x=0;x<w;x+=3) {
    const y=h*(.024*Math.sin(x*.017)+.018*Math.sin(x*.031)+.007*Math.cos(x*.11));
    g.save(); g.translate(0,y); g.fillStyle=mist; g.fillRect(x,-h,3,h*3); g.restore();
  }
  return el;
}

export function mountVista(scene: Phaser.Scene, zone: Zone, dpr: number, props: Props, depth = 95001) {
  const view = vistas[zone.id];
  if (!view) return;
  const [,focus] = view, key='vista-'+zone.id, cam=scene.cameras.main;
  const width=zone.rows[0]!.length*TILE;
  // 隨地區圖包載入。烘好後用 Props 管理遠景，在真正離開城鎮時一起釋放。
  const source = 'town-sky-' + zone.id;
  if (!scene.textures.exists(key)) {
    if (!scene.textures.exists(source)) return;
    props.make(key,()=>soften(scene.textures.get(source).getSourceImage() as HTMLImageElement));
  }
  if (scene.textures.exists(source)) scene.textures.remove(source);
  const img=scene.add.image(0,0,key).setDepth(depth).setOrigin(0).setScrollFactor(0);
  const update=()=>{
    const w=scene.scale.width/dpr, h=scene.scale.height/dpr;
    // 越接近外沿，越能看見遠方。走回街內，遠景隨鏡頭退到任務欄後。
    const frame=cam.worldView;
    const edge=Math.min(frame.left, width-frame.right, frame.top, zone.rows.length*TILE-frame.bottom);
    const rise=Math.min(1,Math.max(0,(edge+90)/162));
    const height=Math.min(270,h*.312), span=Math.max(w+2,height*img.width/img.height);
    const pos=cam.worldView.centerX/width;
    const pan=Math.min(span-w,Math.max(0,span*focus-w*.39+(pos-.5)*Math.min(width*.39,span*.46)));
    const inset=rise*height*.64;
    img.setDisplaySize(span,height).setPosition((scene.scale.width-w)/2-pan,(scene.scale.height-h)/2-inset);
  };
  update();
  scene.events.on('postupdate',update);
  scene.events.once('shutdown',()=>scene.events.off('postupdate',update));
  return img;
}
