import type { Zone } from '../../../src/content/schema.ts';
import { Wildlife } from './wildlife.ts';
import { Seasonal, sites } from './scenery.ts';
import { lampsByKey } from '../../maps/boroughs/index.ts';
import { StationLayer } from '../../maps/station-life/layer.ts';
import type Phaser from 'phaser';
import type { Lights } from '../../../src/ui/world/air.ts';
import { plate, radiance, SkyPlate } from './sky.ts';
import { daylight, sun } from './sun.ts';

type Image = Phaser.GameObjects.Image;
type Position = { x: number; y: number };
const relief: Record<string, readonly [number, number][]> = {
  // 以立牌中心為橫軸原點，屋腳往上為正，單位是圖幅的比例。
  'relief-lantern': [[.14,.44]],
  'relief-castle': [[.10,.895],[-.067,.19],[.067,.19]],
  'relief-millstone': [[-.123,.327],[.448,.345]],
  ...lampsByKey,
};

/** 遠景與霧仍由地圖自行繪製。色層只佔一個螢幕，任務標記與名牌在上層。 */
export class Outdoors {
  private wildlife?: Wildlife;
  private season?: Seasonal;
  private stations?: StationLayer;
  private horizon: Image | undefined;
  private sky = new SkyPlate();
  private frame = plate();
  private last = { x: -999, y: -999, w: 0, h: 0 };
  private tint: Image;
  private torch: Image;
  private texture: Phaser.Textures.CanvasTexture;
  private pools = new Map<Image, Image | undefined>();

  constructor(private scene: Phaser.Scene, private still: boolean, party: Position, lights?: Lights, zone?: string, town?: Zone) {
    const key = lights ? 'zone-sky' : 'kingdom-sky';
    this.texture = scene.textures.addCanvas(key, this.frame)!;
    this.tint = scene.add.image(0, 0, key).setDepth(lights ? 90002 : 89995).setScrollFactor(0);
    if (!scene.textures.exists('night-lantern')) scene.textures.addCanvas('night-lantern', radiance(true));
    if (!scene.textures.exists('night-torch')) scene.textures.addCanvas('night-torch', radiance(false));
    this.torch = scene.add.image(0, 0, 'night-torch').setDepth(this.tint.depth + 1).setDisplaySize(206, 172).setBlendMode('ADD');
    if (lights) {
      this.relight(lights);
      if (town && !still) this.wildlife = new Wildlife(scene, town);
      if (zone && sites[zone]) this.season = new Seasonal(scene, zone, still, sun.term);
    } else {
      this.stations = new StationLayer(scene, still);
      // 路燈、旅店隨地圖圖塊進出；圖尚未載入時不會有浮在空中的光。
      const seen = (img: Image) => {
        const points = relief[img.texture?.key];
        if (!points) return;
        for (const [dx,dy] of points) {
          const glow = this.lamp(img.x, img.y, 25, img);
          // 立牌掛上後才有最終尺寸。
          const place = () => glow.setPosition(img.x + dx * img.displayWidth, img.y - dy * img.displayHeight);
          scene.events.once('postupdate', place);
          img.once('destroy', () => {
            scene.events.off('postupdate', place);
            this.pools.delete(glow); glow.destroy();
          });
        }
      };
      scene.events.on('addedtoscene', seen);
      scene.events.once('shutdown', () => scene.events.off('addedtoscene', seen));
    }
    scene.events.once('shutdown', () => scene.textures.remove(key));
    this.update(0, party, true);
  }

  /** 城內的燈火隨門窗增減，保持同一張晝夜色層與遠景。 */
  relight(lights: Lights) {
    for (const img of this.pools.keys()) img.destroy();
    this.pools.clear();
    for (const [x,y] of lights.windows) this.lamp(x, y, 28);
    for (const [x,y,r] of lights.fires) this.lamp(x, y, r * .54);
  }

  // 正午沿用同一色階，投影仍需跟著太陽移動。只讀時刻，不推進時間。
  get light() { return daylight(sun.step(0, this.still, true)); }

  setHorizon(horizon: Image | undefined) {
    this.horizon = horizon;
    if (horizon && horizon.depth > this.tint.depth) horizon.setDepth(this.tint.depth - 1);
  }

  lamp(x: number, y: number, radius: number, owner?: Image) {
    const img = this.scene.add.image(x, y, 'night-lantern').setDepth(this.tint.depth + 2)
      .setDisplaySize(radius * 2, radius * 2).setBlendMode('ADD').setAlpha(0);
    this.pools.set(img, owner);
    return img;
  }

  update(dt: number, party: Position, held: boolean) {
    const paused = held || document.hidden;
    this.season?.update(sun.term, dt, paused);
    const hour = sun.step(dt, this.still, paused);
    this.stations?.update(hour, dt, paused);
    this.wildlife?.update(hour, dt, paused);
    const cam = this.scene.cameras.main;
    const fresh = this.sky.refresh(hour);
    const { lamps, night, dawn, dusk } = this.sky.light;
    this.tint.setVisible(night + dawn + dusk > 0).setPosition(cam.width / 2, cam.height / 2)
      .setDisplaySize(cam.width / cam.zoom + 2, cam.height / cam.zoom + 2);
    this.torch.setPosition(party.x, party.y - 19).setAlpha(night * .25);

    // 讓隊伍周圍保有原圖對比。鏡頭跟上後，走路也不重畫這張小圖。
    const w = cam.width / cam.zoom, h = cam.height / cam.zoom, view = cam.worldView;
    const x = party.x - view.x, y = party.y - view.y - 19;
    if (fresh || (night > 0 && (this.stations?.moved(view.x, view.y) || w !== this.last.w || h !== this.last.h ||
        Math.abs(x - this.last.x) > 8 || Math.abs(y - this.last.y) > 8))) {
      this.last = { x, y, w, h };
      const g = this.frame.getContext('2d')!, size = this.frame.width;
      g.clearRect(0, 0, size, size);
      g.drawImage(this.sky.canvas, 0, 0);
      if (w && h && night > 0) {
        g.save(); g.scale(size / w, size / h);
        const glow = g.createRadialGradient(x,y,16,x,y,149);
        glow.addColorStop(0, '#000c'); glow.addColorStop(.53, '#0006'); glow.addColorStop(1, '#0000');
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = glow;
        g.fillRect(0,0,w,h);
        this.stations?.pools(g, view.x, view.y);
        g.restore();
      }
      this.texture.refresh();
    }
    // 遠景蓋住街道時，屋窗也要跟著藏起來。
    const horizon = this.horizon;
    const edge = horizon && horizon.depth >= 0 ? horizon.y - (cam.height - h) / 2 + view.y + horizon.displayHeight * .75 : -Infinity;
    for (const [img, owner] of this.pools) {
      const visible = Math.max(0, Math.min(1, (img.y - edge) / 32));
      img.setAlpha(lamps * .71 * visible * (owner?.alpha ?? 1));
    }
    return lamps;
  }
}
