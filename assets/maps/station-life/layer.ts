import type Phaser from 'phaser';
import { StationLife } from './index.ts';
import { locations } from './locations.ts';

type Image = Phaser.GameObjects.Image;
interface Sheet {
  id: string;
  img: Image;
  texture: Phaser.Textures.CanvasTexture;
  pad: number;
  painted: boolean;
  hour: number;
}

/** 與 Country.raise 同一批掛載、回收。不在每張地形圖烘進燈光，也不另開遊戲時鐘。 */
export class StationLayer {
  private readonly nearby = new Map<Image, Sheet | null>();
  private readonly life = new StationLife();
  private elapsed = 0;
  private lastX = Infinity;
  private lastY = Infinity;
  private lit = 0;
  /** 鏡頭跟著走時隊伍相對位置不變，窗光仍須跟著屋子走。 */
  moved(x: number, y: number) {
    let count = 0;
    for (const sheet of this.nearby.values()) if (sheet?.img.visible && locations[sheet.id]!.lights.length) count++;
    if (this.lit === count && (!count || Math.hypot(x - this.lastX, y - this.lastY) < 3)) return false;
    this.lastX = x; this.lastY = y; this.lit = count;
    return true;
  }

  constructor(private scene: Phaser.Scene, private still: boolean) {
    const added = (owner: Image) => {
      const key = owner.texture?.key;
      if (!key?.startsWith('land-st-') || !Object.hasOwn(locations, key.slice(8))) return;
      this.nearby.set(owner, null);
      owner.once('destroy', () => this.remove(owner));
    };
    scene.events.on('addedtoscene', added);
    scene.events.once('shutdown', () => {
      scene.events.off('addedtoscene', added);
      for (const owner of this.nearby.keys()) this.remove(owner);
    });
  }

  private remove(owner: Image) {
    const sheet = this.nearby.get(owner);
    this.nearby.delete(owner);
    if (!sheet) return;
    sheet.img.destroy();
    this.scene.textures.remove(sheet.texture.key);
  }

  private make(owner: Image): Sheet {
    const id = owner.texture.key.slice(8);
    const width = Math.min(384, Math.round(owner.displayWidth)), pad = Math.ceil(width * .16);
    const height = Math.round(width * owner.displayHeight / owner.displayWidth);
    const texture = this.scene.textures.createCanvas('station-life-' + id, width + pad * 2, height + pad * 2)!;
    const img = this.scene.add.image(0, 0, texture.key).setOrigin(0).setVisible(false);
    const sheet = { id, texture, img, pad, painted: false, hour: -1 };
    this.nearby.set(owner, sheet);
    return sheet;
  }

  /** 夜幕在窗格與提燈附近變薄，保留主景筆觸。和隊伍的火光合繪在同一張低解析色層。 */
  pools(g: CanvasRenderingContext2D, left: number, top: number) {
    for (const [owner, sheet] of this.nearby) {
      if (!sheet?.img.visible || !owner.visible || !owner.alpha) continue;
      for (const [, u, v, extent] of locations[sheet.id]!.lights) {
        const x = owner.x + (u / 100 - owner.originX) * owner.displayWidth - left;
        const y = owner.y + (v / 100 - owner.originY) * owner.displayHeight - top;
        const radius = Math.max(18, Math.min(64, extent * owner.displayWidth / 82));
        const pool = g.createRadialGradient(x, y, 0, x, y, radius);
        pool.addColorStop(0, '#000e'); pool.addColorStop(.35, '#0008'); pool.addColorStop(1, '#0000');
        g.globalAlpha = owner.alpha;
        g.fillStyle = pool;
        g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      }
    }
  }

  update(hour: number, ms: number, paused: boolean) {
    if (!this.nearby.size) return;
    const view = this.scene.cameras.main.worldView;
    const low = this.scene.game.loop.actualFps < 40;
    this.life.frame({ hour, ms, still: this.still, paused, low });
    if (!paused) this.elapsed += Math.min(ms, 100);
    const due = this.elapsed >= (low ? 84 : 50);
    if (due) this.elapsed = 0;
    for (const [owner, existing] of this.nearby) {
      const w = owner.displayWidth, h = owner.displayHeight;
      const x = owner.x - owner.originX * w, y = owner.y - owner.originY * h;
      const pad = w * .16;
      if (!owner.visible || !owner.alpha || w <= 0 || h <= 0 || x + w + pad < view.x ||
          x - pad > view.right || y + h + pad < view.y || y - pad > view.bottom) {
        existing?.img.setVisible(false);
        continue;
      }
      const sheet = existing ?? this.make(owner);
      const { img, texture, pad: p } = sheet;
      const width = texture.width - p * 2, height = texture.height - p * 2;
      const sx = w / width, sy = h / height;
      // 光與主體共用深度和避讓透明度，永遠留在戰爭迷霧、站名和操作層之下。
      img.setPosition(x - sx * p, y - sy * p).setScale(sx, sy).setAlpha(owner.alpha);
      if (img.depth !== owner.depth) img.setDepth(owner.depth);
      const changed = Math.abs(hour - sheet.hour) > .06;
      if (!sheet.painted || !img.visible || changed || (!paused && due && !this.still)) {
        const g = texture.context;
        g.clearRect(0, 0, texture.width, texture.height);
        this.life.paint(g, sheet.id, p, p, width, height);
        texture.refresh();
        img.setVisible(true);
        sheet.painted = true;
        sheet.hour = hour;
      }
    }
  }
}
