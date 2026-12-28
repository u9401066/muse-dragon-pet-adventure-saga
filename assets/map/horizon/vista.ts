import { headland, PASS, SPUR, passes, foothills, hillsOf, ridgeWidth, RISE, traverse } from './foothills.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { partKey } from '../../../src/ui/world/board.ts';
import { NORTH, SKYLINE } from './bounds.ts';
import { vistas } from './vistas.ts';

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

/** 天色、山腳林帶、北口坡道，一次一張。進場以前先備好（ZoneScene.adorn），進場那一格就只要掛上。坡道要抄一段路面，得排在地面後面 */
export function* paintVista(textures: Phaser.Textures.TextureManager, zone: Zone, dpr: number, props: Props): Generator<void> {
  if (!vistas[zone.id]) return;
  const source = 'town-sky-' + zone.id, key = 'vista-' + zone.id;
  if (!textures.exists(key)) {
    if (!textures.exists(source)) return;
    props.make(key, () => soften(textures.get(source).getSourceImage() as HTMLImageElement));
    yield;
  }
  if (hillsOf(zone)) { props.make('ridge-' + zone.id, () => foothills(zone, textures, dpr)); yield; }
  if (!textures.exists(partKey(zone.id, 0))) return;
  for (const centre of passes(zone)) {
    props.make(bend(zone, centre), () => headland(textures, zone, centre, zone.rows[0]!.length * TILE));
    yield;
  }
}
const bend = (zone: Zone, centre: number) => 'north-bend-' + zone.id + '-' + centre;

export function mountVista(scene: Phaser.Scene, zone: Zone, dpr: number, props: Props, _legacyDepth?: number) {
  const view = vistas[zone.id];
  if (!view) return;
  const [,focus] = view, key='vista-'+zone.id, cam=scene.cameras.main;
  const width=zone.rows[0]!.length*TILE;
  // 隨地區圖包載入。烘好後用 Props 管理遠景，在真正離開城鎮時一起釋放。
  const source = 'town-sky-' + zone.id;
  for (const _ of paintVista(scene.textures, zone, dpr, props)) { /* 還沒備好的現在補上 */ }
  if (!scene.textures.exists(key)) return;
  if (scene.textures.exists(source)) scene.textures.remove(source);
  // 遠景只佔北側場外最上面的五格，落腳在地圖以北三格；中間那三格蓋得到背景房屋。
  // 地板在 -10，山林、屋頂和所有人都在遠景之前。
  // 水平方向保留緩慢的視差，垂直方向交給相機，沿側邊或南門走時不會再浮上來。
  const foot=-SKYLINE*TILE, height=(NORTH-SKYLINE)*TILE;
  const img=scene.add.image(0,foot-height,key).setDepth(-9).setOrigin(0).setScrollFactor(0,1);
  const still = (scene.sys.settings.data as { still?: boolean } | undefined)?.still ?? false;
  const ridge = hillsOf(zone) ? scene.add.image(0, foot - RISE, 'ridge-' + zone.id)
    .setOrigin(0).setDepth(-8.9).setDisplaySize(ridgeWidth(zone), RISE) : undefined;
  if (scene.textures.exists(partKey(zone.id, 0))) {
    for (const centre of passes(zone)) {
      scene.add.image(centre, foot - PASS, bend(zone, centre)).setOrigin(.5, 0).setDepth(-8.8).setDisplaySize(SPUR, PASS);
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
