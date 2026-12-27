import { headland, PASS, SPUR, passes, foothills, hillsOf, ridgeWidth, RISE, traverse } from './foothills.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { partKey } from '../../../src/ui/world/board.ts';
import { NORTH, SKYLINE } from './bounds.ts';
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
  // 同一幅畫換取景中心。原圖留在原地區圖包，後續章節讀取同一個網址。
  'book-tower': [library,.17], 'parchment-mill': [library,.78],
  'everlight-tower': [crown,.25], 'tower-square': [crown,.56],
  'everlight-market': [crown,.72], 'everlight-eastgate': [crown,.86], 'everlight-oldwall': [crown,.12],
  'cloud-pasture': [chime,.68], 'late-pear': [inn,.72], 'pear-pass': [post,.64],
  'old-ferry': [bridge,.68], 'road-tower': [inn,.46], 'scale-tower': [mill,.63],
  'seven-wells': [post,.85], 'evening-bell': [port,.69], 'lamp-harbor-quay': [port,.58], 'lamp-harbor-hill': [port,.24], 'tide-tower': [reef,.82],
  greyford: [snow,.72], 'north-store': [snow,.45], 'star-tower': [cliff,.63],
};

/** 霧帶順著林冠高低消散。只在進城時畫一次。 */
function soften(img: HTMLImageElement) {
  // 山腳現在另有一層林帶。保留山形的坡度，讓遠方屋脊從林冠上方露出。
  const extra = 44;
  const el=document.createElement('canvas'), w=el.width=img.width, h=el.height=img.height+extra;
  const g=el.getContext('2d')!;
  // 任務欄後的天色從原畫上緣延展，底下的地標維持比例。
  const sky = 110;
  let y = 0;
  for (let i=0; i<sky; i++) {
    const next = i+1 + Math.round(extra*(1-(1-(i+1)/sky)**2));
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

export function mountVista(scene: Phaser.Scene, zone: Zone, dpr: number, props: Props, _legacyDepth?: number) {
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
  // 遠景只佔北側場外最上面的五格，落腳在地圖以北三格；中間那三格蓋得到背景房屋。
  // 地板在 -10，山林、屋頂和所有人都在遠景之前。
  // 水平方向保留緩慢的視差，垂直方向交給相機，沿側邊或南門走時不會再浮上來。
  const foot=-SKYLINE*TILE, height=(NORTH-SKYLINE)*TILE;
  const img=scene.add.image(0,foot-height,key).setDepth(-9).setOrigin(0).setScrollFactor(0,1);
  const land = hillsOf(zone);
  const still = (scene.sys.settings.data as { still?: boolean } | undefined)?.still ?? false;
  const ridge = land ? scene.add.image(0, foot - RISE, props.make('ridge-' + zone.id, () => foothills(zone, scene.textures, dpr)))
    .setOrigin(0).setDepth(-8.9).setDisplaySize(ridgeWidth(zone), RISE) : undefined;
  if (scene.textures.exists(partKey(zone.id, 0))) {
    for (const centre of passes(zone)) {
      const key = props.make('north-bend-' + zone.id + '-' + centre, () => headland(scene.textures, zone, centre, width));
      scene.add.image(centre, foot - PASS, key).setOrigin(.5, 0).setDepth(-8.8).setDisplaySize(SPUR, PASS);
    }
  }
  let lastWidth = -1, lastX = NaN;
  const update=()=>{
    const w=scene.scale.width/dpr;
    if (lastWidth === w && (still || lastX === cam.worldView.centerX)) return;
    if (lastWidth !== w) img.setDisplaySize(Math.max(w+2,height*img.width/img.height), height);
    lastWidth = w;
    lastX = cam.worldView.centerX;
    const span=img.displayWidth;
    const pos = still ? .5 : cam.worldView.centerX / width;
    if (ridge) ridge.x = traverse(cam.worldView.centerX, width, still);
    const pan=Math.min(span-w,Math.max(0,span*focus-w*.39+(pos-.5)*Math.min(width*.39,span*.46)));
    img.setX((scene.scale.width-w)/2-pan);
  };
  update();
  scene.events.on('postupdate',update);
  scene.events.once('shutdown',()=>scene.events.off('postupdate',update));
  return img;
}
