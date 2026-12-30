import type Phaser from 'phaser';
import { fixedCanvas } from '../kingdom048/edge.ts';
import { TURN } from './sun.ts';

type Image = Phaser.GameObjects.Image;
let serial = 0;

/** 地面換季時，保留眼前的一小塊舊地景。新磚仍分幀畫，畫好後整片一起融雪，
 * 不能逐塊消失。跟著世界走，人物、河面、樹冠都照常更新。 */
export class SeasonGround {
  private old?: { picture: Image; id: string; textures: Phaser.Textures.TextureManager; wait: string[]; time: number };

  begin(scene: Phaser.Scene, tiles: ReadonlyMap<string, Image>, wait: string[],
    x: number, y: number, w: number, h: number, density: number) {
    const pad = 100, width = w + 2*pad, height = h + 2*pad;
    // 一張暫用圖，RGBA 最多 6 MiB。寬螢幕拉遠也不擴大預算。
    const ratio = Math.min(density, 1536/Math.max(width,height), Math.sqrt(1536*1024/(width*height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(width*ratio); canvas.height = Math.floor(height*ratio);
    const paint = canvas.getContext('2d');
    if (!paint) { this.clear(); return; }
    paint.scale(canvas.width/width, canvas.height/height);
    const draw = (img: Image) => {
      const dx = img.x - x + (width - img.displayWidth)/2, dy = img.y - y + (height - img.displayHeight)/2;
      if (dx >= width || dy >= height || dx + img.displayWidth <= 0 || dy + img.displayHeight <= 0) return;
      paint.globalAlpha = img.alpha;
      paint.drawImage(img.texture.getSourceImage() as HTMLCanvasElement, dx, dy, img.displayWidth, img.displayHeight);
    };
    for (const img of tiles.values()) draw(img);
    // 連續讀過兩個天氣轉折，從剛才看到的畫面接著畫。
    if (this.old) { draw(this.old.picture); this.clear(); }
    paint.globalAlpha = 1;
    paint.globalCompositeOperation = 'destination-in';
    for (const side of [true,false]) {
      const edge = paint.createLinearGradient(0,0,side ? width : 0,side ? 0 : height);
      const margin = pad/(side ? width : height);
      edge.addColorStop(0,'transparent'); edge.addColorStop(margin,'black');
      edge.addColorStop(1-margin,'black'); edge.addColorStop(1,'transparent');
      paint.fillStyle = edge; paint.fillRect(0,0,width,height);
    }
    const id = 'season-ground-' + ++serial;
    fixedCanvas(scene.textures, id, canvas);
    if (!scene.textures.exists(id)) return;
    const picture = scene.add.image(x,y,id).setDisplaySize(width,height).setDepth(-9.98);
    this.old = { picture, id, textures: scene.textures, wait, time: 0 };
  }

  step(dt: number, stale: ReadonlySet<string>) {
    const old = this.old;
    if (!old) return;
    if (!old.time && old.wait.some(k=>stale.has(k))) return;
    old.time += Math.min(75,dt);
    const t = Math.min(1,old.time/TURN);
    if (t === 1) this.clear();
    else old.picture.setAlpha(1-t*t*(3-2*t));
  }

  clear() {
    if (!this.old) return;
    const { picture, id, textures } = this.old;
    delete this.old;
    picture.destroy();
    if (textures.exists(id)) textures.remove(id);
  }
}
