import { radiance, SkyPlate } from './sky.ts';
import { sun } from './sun.ts';

const windows: Record<string, [number, number][]> = {
  mill: [[-.28,.23],[.03,.23],[-.13,.62]],
  ivyinn: [[-.17,.22],[.22,.22],[-.16,.57],[.22,.57],[-.44,.35]],
  quayinn: [[-.13,.24],[.15,.24]],
  binder: [[-.2,.22]],
  'prop-lamp-lit': [[0,.69]],
};

export class RoadLight {
  private sky = new SkyPlate();
  private pool = radiance(true);
  private torch = radiance(false);

  /** 與長路共用繪圖迴圈，不另排計時器。 */
  step(ms: number, still: boolean, held: boolean) {
    this.sky.refresh(sun.step(ms, still, held || document.hidden));
  }

  light(g: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number) {
    const spots = windows[id], { lamps } = this.sky.light;
    if (!spots || !lamps) return;
    g.save(); g.globalAlpha = lamps; g.globalCompositeOperation = 'lighter';
    for (const [dx,dy] of spots) g.drawImage(this.pool, x + w * dx - 35, y - h * dy - 35, 70, 70);
    g.restore();
  }

  wash(g: CanvasRenderingContext2D, left: number, top: number, w: number, h: number, x: number, y: number) {
    const { dawn, dusk, night } = this.sky.light;
    if (!night && !dawn && !dusk) return;
    g.drawImage(this.sky.canvas, left, top, w, h);
    g.save(); g.globalAlpha = night * .79; g.globalCompositeOperation = 'lighter';
    g.drawImage(this.torch, x - 103, y - 106, 206, 172);
    g.restore();
  }
}
