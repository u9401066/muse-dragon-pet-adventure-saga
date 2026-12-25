import type Phaser from 'phaser';

const frames = 9;
type Image = Phaser.GameObjects.Image;

/** 沿用目前穿著的側面立牌。頸根與腿關節分開轉動，依照原畫量出的高度留住腳點。 */
function paint(g: CanvasRenderingContext2D, src: HTMLImageElement | HTMLCanvasElement,
  foot: number, tall: boolean, bow: number) {
  const h = tall ? 192 : 90, w = tall ? 186 : 76;
  const left = (src.width - w) / 2, top = foot - h;
  const bend = Math.max(0, bow), hip = h * .65, knee = h * .81;
  const lower = h * .16 * bend;
  const neckX = w * (tall ? .77 : .73), neckY = h * (tall ? .34 : .38);
  const pad = 12;
  const part = (x: number, y: number, right: number, bottom: number) =>
    g.drawImage(src, left + x, top + y, right - x, bottom - y, x, y, right - x, bottom - y);
  g.save();
  g.translate(-w / 2, -h);
  // 大腿繞髖向前收，踝關節往回折，腳掌仍踩在原處。
  const inwards = bend * h * .045;
  g.save();
  g.translate(0, hip + lower);
  g.transform(1, 0, inwards / (knee - hip), 1 - lower * .45 / (knee - hip), 0, 0);
  g.translate(0, -hip);
  part(-pad, hip - 3, w + pad, knee + 2);
  g.restore();
  g.save();
  g.translate(0, h);
  g.transform(1, 0, -inwards / (h - knee), 1 - lower * .55 / (h - knee), 0, 0);
  g.translate(0, -h);
  part(-pad, knee - 1, w + pad, h + 3);
  g.restore();
  // 胸腹及翼面不變形。頸部繞圍巾上緣轉動，低頭時鼻尖往前探。
  g.translate(0, lower);
  const cut = (tall ? .645 : .59) * w;
  const crest = h * (tall ? .15 : .20);
  part(-pad, crest, cut, hip + 1);
  part(cut, neckY - 2, w + pad, hip + 1);
  g.translate(neckX, neckY);
  g.rotate(bow * (bow < 0 ? .28 : .74));
  g.translate(-neckX, -neckY);
  part(-pad, -pad, w + pad, crest + 1);
  part(cut, crest, w + pad, neckY + 3);
  g.restore();
}

/** 一次只快取一套姿勢。換裝後即使圖名一樣也會依新的畫布重建。 */
export class Poses {
  private source?: Phaser.Textures.Texture;
  private readonly key: string;
  constructor(private scene: Phaser.Scene) {
    this.key = 'pet-pause-' + scene.scene.key;
    scene.events.once('shutdown', () => this.drop());
  }
  private drop() {
    const bank = this.scene.textures;
    if (bank.exists(this.key)) bank.remove(this.key);
  }
  set(img: Image, side: string, tall: boolean, bow: number) {
    const textures = this.scene.textures;
    if (!textures.exists(side)) return;
    const source = textures.get(side);
    if (this.source !== source) {
      this.drop();
      const src = source.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const fw = tall ? 256 : 128, fh = tall ? 224 : 120;
      const foot = Math.round(src.height * img.originY);
      const sheet = document.createElement('canvas');
      sheet.width = fw * 3; sheet.height = fh * 3;
      const g = sheet.getContext('2d');
      if (!g) return;
      for (let i = 0; i < frames; i++) {
        const x = i % 3 * fw, y = Math.floor(i / 3) * fh;
        g.save(); g.beginPath(); g.rect(x, y, fw, fh); g.clip();
        g.translate(x + fw / 2, y + fh - 5);
        paint(g, src, foot, tall, i < 2 ? (i - 2) / 2 : (i - 2) / 6);
        g.restore();
      }
      const atlas = textures.addCanvas(this.key, sheet);
      if (!atlas) return;
      for (let i = 0; i < frames; i++) atlas.add(String(i), 0, i % 3 * fw, Math.floor(i / 3) * fh, fw, fh)!
        .setTrim(src.width, src.height, (src.width - fw) / 2, foot - fh + 5, fw, fh);
      this.source = source;
    }
    const frame = String(2 + Math.round(bow * (bow < 0 ? 2 : 6)));
    if (img.texture.key !== this.key || img.frame.name !== frame) img.setTexture(this.key, frame);
  }
}
