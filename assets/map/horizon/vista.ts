import { DRIFT, headland, PASS, SPUR, passes, foothills, hillsOf, ridgeWidth, RISE, traverse } from './foothills.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { partKey } from '../../../src/ui/world/board.ts';
import { lively } from '../../../src/ui/world/fx/level.ts';
import { NORTH, SKYLINE } from './bounds.ts';
import { vistas } from './vistas.ts';

/** 霧帶順著林冠高低消散。只在進城時畫一次。 */
function soften(img: HTMLImageElement) {
  // 長卷按原畫貼上，避開逐行放大造成的橫紋。下緣等到街道底圖接上來才淡出。
  const el=document.createElement('canvas'), w=el.width=img.width, h=el.height=img.height;
  const g=el.getContext('2d')!;
  g.drawImage(img,0,0);
  g.globalCompositeOperation='destination-out';
  const mist=g.createLinearGradient(0,0,0,h);
  mist.addColorStop(0,'#ffffff00'); mist.addColorStop(.84,'#ffffff00');
  mist.addColorStop(.91,'#ffffff52'); mist.addColorStop(.982,'white');
  for(let x=0;x<w;x+=3) {
    const y=h*(.008*Math.sin(x*.017)+.006*Math.sin(x*.031)+.003*Math.cos(x*.11));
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

/** 靠近城北時逐步多看兩格，腳下和操作列至少再留一個人的高度。
 * 跟隨位置只看地點與畫面大小，手機自動改用省電時鏡頭不會突然移動。 */
export function northOffset(y: number, height: number, below: number): number {
  const room = Math.max(0, Math.min(2 * TILE, height / 2 - 35 - below - 64));
  const t = Math.max(0, Math.min(1, (10 * TILE - y) / (7 * TILE)));
  return 35 + room * t * t * (3 - 2 * t);
}

/** 鏡頭跟上隊伍、在城邊停穩後才有這一幀的視野。只動原來的兩張圖，坡道仍固定在城門。 */
function followVista(scene: Phaser.Scene, width: number, focus: number, still: boolean,
  img: Phaser.GameObjects.Image, ridge?: Phaser.GameObjects.Image) {
  const cam = scene.cameras.main, north = -NORTH * TILE, foot = -SKYLINE * TILE;
  const anchor = traverse(0, width, true);
  let lastW = 0, lastX = NaN, lastY = NaN, lastPixels = 0;
  let centre = 0, travel = 0, room = 0, deep = false;
  const align = () => {
    const { width: w, centerX: x, y } = cam.worldView;
    if (!w || (lastW > 0 && y >= foot)) return;
    const resize = lastW !== w || lastPixels !== cam.width;
    const rich = !still && lively(), reset = resize || rich !== deep;
    if (!reset && (still || (x === lastX && (!deep || y === lastY)))) return;
    deep = rich;
    if (resize) {
      lastW = w;
      lastPixels = cam.width;
      img.setScale(Math.max(.5, (w + 2) / img.width));
      const span = img.displayWidth, spare = Math.max(0, span - w - 2);
      // 遠山只走路面的 16%。左右各留一個像素，長卷接近邊緣也還能平順跟隨。
      travel = Math.min(width * .16, spare);
      centre = (cam.width - w) / 2 - Math.max(1 + travel / 2, Math.min(1 + spare - travel / 2, span * focus - w * .39));
      room = Math.max(0, foot - north - img.displayHeight);
    }
    if (reset || x !== lastX) {
      lastX = x;
      if (deep) {
        const side = Math.max(-1, Math.min(1, 2 * x / width - 1));
        img.x = centre - side * travel / 2;
        // 林帶快過遠山，靠城邊時緩緩收住，兩側的留白永遠在北口安全範圍內。
        if (ridge) ridge.x = anchor + DRIFT * side * (1.5 - .5 * side * side);
      } else {
        // 省電沿用原來的水平移動。減少動態時固定在長卷的主景。
        const span = img.displayWidth, pos = still ? .5 : x / width;
        const pan = span * focus - w * .39 + (pos - .5) * Math.min(width * .39, span * .46);
        img.x = (cam.width - w) / 2 - Math.min(span - w, Math.max(0, pan));
        if (ridge) ridge.x = traverse(x, width, still);
      }
    }
    if (reset || (deep && y !== lastY)) {
      lastY = y;
      // 只利用山腳後方原有的霧帶，長卷上緣不露底，下緣不越過城外林帶。
      const past = Math.max(0, y - north);
      img.y = deep && room ? north + room * (1 - Math.exp(-.65 * past / room)) : Math.min(north, foot - img.displayHeight);
    }
  };
  // 平移或暫停跟隨時 Phaser 不送 followupdate，在同一幀的 prerender 補一次。
  let followed = false;
  const follow = () => { followed = true; align(); };
  const draw = () => { if (!followed) align(); followed = false; };
  cam.on('followupdate', follow);
  cam.on('prerender', draw);
  scene.events.once('shutdown', () => {
    cam.off('followupdate', follow);
    cam.off('prerender', draw);
  });
}

export function mountVista(scene: Phaser.Scene, zone: Zone, dpr: number, props: Props, _legacyDepth?: number) {
  const view = vistas[zone.id];
  if (!view) return;
  const [,focus] = view, key='vista-'+zone.id;
  const width=zone.rows[0]!.length*TILE;
  // 隨地區圖包載入。烘好後用 Props 管理遠景，在真正離開城鎮時一起釋放。
  const source = 'town-sky-' + zone.id;
  for (const _ of paintVista(scene.textures, zone, dpr, props)) { /* 還沒備好的現在補上 */ }
  if (!scene.textures.exists(key)) return;
  if (scene.textures.exists(source)) scene.textures.remove(source);
  // 遠景貼齊場外北緣，原畫高 354 像素，按兩倍密度顯示 177，比距離地面起點的三格多 33。
  // 地板在 -10，山林、屋頂和所有人都在遠景之前。
  // 林帶和坡道下緣固定在城外，沿側邊或南門走時不會浮上街道。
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
  followVista(scene, width, focus, still, img, ridge);
  return img;
}
