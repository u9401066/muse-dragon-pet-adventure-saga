import type { Zone } from '../../../src/content/schema.ts';
import { Wildlife } from './wildlife.ts';
import { Landscape, type Scenery } from '../../../src/ui/world/fx/landscape.ts';
import type { Weather } from '../../../src/engine/weather.ts';
import { Seasonal, sites } from './scenery.ts';
import { lampsByKey } from '../../maps/boroughs/index.ts';
import { StationLayer } from '../../maps/station-life/layer.ts';
import type Phaser from 'phaser';
import type { Lights } from '../../../src/ui/world/air.ts';
import { plate, radiance, SkyPlate } from './sky.ts';
import { daylight, sun } from './sun.ts';
import { NightLight, type Lamp } from '../../../src/ui/world/fx/night.ts';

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
  private landscape?: Landscape;
  scenery?: Scenery;
  get shafts() { return this.landscape?.lit ?? false; }
  private frame = plate();
  private last = { x: -999, y: -999, w: 0, h: 0 };
  private tint: Image;
  private torch: Image;
  private texture: Phaser.Textures.CanvasTexture;
  private pools = new Map<Image, Image | undefined>();
  /** 支援 WebGL 時由這裡算燈光；沒有就照舊用小畫布挖洞 */
  private rich: NightLight | null;
  /** 上一格是不是華麗版。換了版本，小畫布上的洞也要跟著換 */
  private wasRich = false;
  private lampsOn = false;
  /** 誰會被路燈照出影子 */
  bodies: readonly Image[] = [];
  /** 時間停住了：城裡的魚、蝴蝶和鳥跟著停 */
  halted = false;
  /** 天色蓋得多濃。站在雲海上面時空氣乾淨，淡一點 */
  veil = 1;

  constructor(private scene: Phaser.Scene, private still: boolean, party: Position, lights?: Lights, zone?: string, town?: Zone) {
    const key = lights ? 'zone-sky' : 'kingdom-sky';
    this.texture = scene.textures.addCanvas(key, this.frame)!;
    this.rich = NightLight.make(scene, key, lights ? 90002 : 89995);
    if (this.rich) this.landscape = new Landscape(scene, still, town);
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

  /** 會映在水面上的燈 */
  gleams() {
    if (this.sky.light.lamps <= .05 || !this.rich?.on) return [];
    return [...this.pools.keys()].filter(i => i.alpha > .02).map(i => ({ x: i.x, y: i.y + i.displayHeight * .5, r: 150 }));
  }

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

  update(dt: number, party: Position, held: boolean, sky?: Weather) {
    const paused = held || document.hidden;
    this.season?.update(sun.term, dt, paused);
    const hour = sun.step(dt, this.still, paused);
    this.stations?.update(hour, dt, paused);
    this.wildlife?.update(hour, dt, paused || this.halted);
    const cam = this.scene.cameras.main;
    const fresh = this.sky.refresh(hour);
    // 小天空在正午合併多個色階，光束仍要依太陽實際位置移動。
    if (sky && this.scenery) this.landscape?.update(this.scenery, sky, daylight(hour), this.veil, party.y, dt, paused);
    const { lamps, night, dawn, dusk } = this.sky.light;
    const rich = this.rich?.on ? this.rich : null, dim = night + dawn + dusk > 0;
    const swapped = !!rich !== this.wasRich;
    this.wasRich = !!rich;
    this.tint.setAlpha(this.veil);
    this.rich?.image.setAlpha(this.veil);
    this.tint.setVisible(dim && !rich).setPosition(cam.width / 2, cam.height / 2)
      .setDisplaySize(cam.width / cam.zoom + 2, cam.height / cam.zoom + 2);
    this.torch.setPosition(party.x, party.y - 19).setAlpha(night * (rich ? .12 : .25));

    // 讓隊伍周圍保有原圖對比。鏡頭跟上後，走路也不重畫這張小圖。
    const w = cam.width / cam.zoom, h = cam.height / cam.zoom, view = cam.worldView;
    const x = party.x - view.x, y = party.y - view.y - 19;
    // WebGL 用著色器移動燈光，底圖只有天色。省電版才需要在畫布上跟著人和窗戶挖洞。
    if (fresh || swapped || (!rich && night > 0 && (this.stations?.moved(view.x, view.y) || w !== this.last.w || h !== this.last.h ||
        Math.abs(x - this.last.x) > 8 || Math.abs(y - this.last.y) > 8))) {
      this.last = { x, y, w, h };
      const g = this.frame.getContext('2d')!, size = this.frame.width;
      g.clearRect(0, 0, size, size);
      g.drawImage(this.sky.canvas, 0, 0);
      if (w && h && night > 0 && !rich) {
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
    // 日出熄燈一次就夠，新掛的路燈本來就透明。
    if (lamps > 0 || this.lampsOn) for (const [img, owner] of this.pools) {
      const visible = Math.max(0, Math.min(1, (img.y - edge) / 32));
      const alpha = lamps * .71 * visible * (owner?.alpha ?? 1);
      if (img.alpha !== alpha) img.setAlpha(alpha);
    }
    this.lampsOn = lamps > 0;
    if (rich && dim) {
      // 光落在牆腳前的地上，不是停在窗子的高度
      const lit: Lamp[] = lamps > .01 ? [...this.pools.keys()].filter(i => i.alpha > .02).map(i => ({ x: i.x, y: i.y + i.displayHeight * .55, r: 52 + i.displayWidth * 1.05, k: Math.min(1, i.alpha * 1.5) })) : [];
      rich.cast(this.bodies, lit, lamps);
      if (night > .02) lit.push({ x: party.x, y: party.y - 8, r: 165, k: .95 });
      rich.update(lit, night, lamps, party, this.still, fresh || swapped);
    } else rich?.hide();
    if (!rich) this.rich?.hide();
    return lamps;
  }
}
