import type Phaser from 'phaser';
import { PER_METER } from '../scale.ts';

/** 街屋沿用原來的透明輪廓、尺寸和門檻。只在貼圖登記、拼屋時上色。 */
type Picture = HTMLImageElement | HTMLCanvasElement;

// 八張正面稿的瓦口或挑樓下緣。只在挑出的那段牆面投影，座標採原圖像素。
const overhang: Readonly<Record<string, readonly [number, number, number]>> = {
  'city/front-a': [9, 136, 278], 'city/front-b': [12, 152, 277],
  'city/front-c': [80, 210, 215], 'city/front-d': [15, 87, 267],
  'ridge/front-a': [72, 187, 251], 'ridge/front-b': [36, 138, 251],
  'ridge/front-c': [65, 248, 223], 'ridge/front-d': [16, 95, 269],
};

function print(img: Picture, paint: (g: CanvasRenderingContext2D) => void) {
  const paper = document.createElement('canvas');
  paper.width = img.width;
  paper.height = img.height;
  const g = paper.getContext('2d')!;
  g.drawImage(img, 0, 0);
  paint(g);
  return paper;
}

/** 左上方的天光只擦亮屋瓦。牆角轉進巷子，木樑下方和接地的石砌牆腳吃不到天光。 */
export function modelHouse(g: CanvasRenderingContext2D, art: string) {
  const { width, height } = g.canvas;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 1;
  const eave = overhang[art];
  if (eave) {
    const [left, y, right] = eave;
    const shade = g.createLinearGradient(0, y - 3, 0, y + 30);
    shade.addColorStop(0, '#ffe6ae00');
    shade.addColorStop(.08, '#ffdf9e38');
    shade.addColorStop(.15, '#17142366');
    shade.addColorStop(1, '#16182a00');
    g.fillStyle = shade;
    g.fillRect(left, y - 3, right - left, 33);
  }
  g.scale(width, height);
  const roof = g.createLinearGradient(0, 0, .14, 1);
  roof.addColorStop(0, '#ffe2a944');
  roof.addColorStop(.3, '#ffdfa50b');
  roof.addColorStop(.5, '#30243400');
  roof.addColorStop(.88, '#201d2514');
  roof.addColorStop(1, '#15162068');
  g.fillStyle = roof;
  g.fillRect(0, 0, 1, 1);
  // 山牆轉折取自原稿。翻面時側牆、簷下陰影也跟著翻。
  const corner = art === 'city/side-a' ? .49 : art === 'city/side-b' ? .56 :
    art === 'ridge/side-a' ? .57 : art === 'ridge/side-b' ? .67 : 0;
  const wall = g.createLinearGradient(0, 0, 1, 0);
  if (corner) {
    wall.addColorStop(corner - .04, '#ffd79a00');
    wall.addColorStop(corner, '#ffd79a1c');
    wall.addColorStop(corner + .025, '#161b2c52');
    wall.addColorStop(1, '#10192782');
  } else {
    wall.addColorStop(0, '#201b2625');
    wall.addColorStop(.21, '#241c1c00');
    wall.addColorStop(.58, '#241c1c00');
    wall.addColorStop(1, '#11182851');
  }
  g.fillStyle = wall;
  g.fillRect(0, 0, 1, 1);
  g.restore();
}

/** 直接掛到場景的原畫在上傳前做一次。拼起來的空屋和借用的民房另在原有的拼圖畫布上做。 */
export function streetPicture(key: string, img: Picture): Picture {
  if (!/^street-(?:ridge|city)\/(?:front-|side-|row-|alley|shed|back-|far|empty-)/.test(key) ||
      key.startsWith('street-ridge/empty-')) return img;
  return print(img, g => modelHouse(g, key.slice(7)));
}

/** 城北場外的後排與山腳相接。屋簷留暖光，低處接山嵐。近處同款的房子仍用原來的顏色。 */
export function distantHouse(img: Picture, snow: boolean): HTMLCanvasElement {
  return print(img, g => {
    g.globalCompositeOperation = 'source-atop';
    const air = g.createLinearGradient(0, 0, img.width * .18, img.height);
    air.addColorStop(0, snow ? '#dfeef64d' : '#e1daba3b');
    air.addColorStop(.53, snow ? '#a2bbcf57' : '#91a6ae55');
    air.addColorStop(.94, snow ? '#52688164' : '#435e6673');
    air.addColorStop(1, '#26334061');
    g.fillStyle = air;
    g.fillRect(0, 0, img.width, img.height);
  });
}

type Image = Phaser.GameObjects.Image;
// Canvas 不能像 WebGL 一樣逐頂點調透明度。從第一道分枝往下分段疊回原圖，
// 最深處是根盤或門檻，淡出與復原都由同一張前景圖的不透明度帶動。
const fade = [.23, .35, .49, .76] as const;

/** 只在有人經過時借用同一張原圖的下段。剪下的部分排在人物腳點後方，
 * 不在碰撞、遮擋或日照清單再登記一次，也不為每棵樹預留另一張貼圖。 */
export class StreetBases {
  private readonly slices: { source: Image; part: Image }[] = [];
  private used = 0;

  show(img: Image, tree: boolean) {
    // 南門兩塔、魚市和可穿過的屋棚各自已有分層。城外遠屋不立門牆。
    if (img.isCropped || img.y <= 0 || !img.visible || img.alpha >= 1) return;
    const rise = img.displayHeight * img.originY;
    const keep = tree ? rise * .29 : Math.min(rise * .48, 2.22 * PER_METER);
    // 第一片頂端再往後留鞋底和腳邊光圈的餘裕。站在這一段的人永遠畫在它前面。
    const depth = Math.max(-3, Math.min(img.depth, img.y - keep - 8));
    for (let i=0; i<fade.length; i++) {
      let slice = this.slices[this.used];
      // 根心和屋基不動。換成合成樹形、還原備圖或改借給另一棟時才重切。
      if (!slice || slice.source !== img || slice.part.frame !== img.frame) {
        const part = slice?.part ?? img.scene.add.image(img.x, img.y, img.texture.key);
        if (part.frame !== img.frame) part.setTexture(img.texture.key);
        const cut = Math.round((rise - keep * (1 - i * (tree ? .13 : .07))) / img.scaleY);
        part.setPosition(img.x, img.y).setOrigin(img.originX, img.originY)
          .setScale(img.scaleX, img.scaleY).setFlipX(img.flipX).setDepth(depth)
          .setCrop(0, cut, img.width, img.height - cut);
        slice = this.slices[this.used] = { source: img, part };
      }
      this.used++;
      const { part } = slice, alpha = (1 - img.alpha) * fade[i]!;
      if (part.alpha !== alpha) part.setAlpha(alpha);
      if (part.tintTopLeft !== img.tintTopLeft) part.setTint(img.tintTopLeft);
    }
  }

  /** 退回樹形備圖或換掉任務建物時，不留下指向舊材質的立牌。 */
  finish() {
    while (this.slices.length > this.used) this.slices.pop()!.part.destroy();
    this.used = 0;
  }
}
