import { daylight, type Light } from './sun.ts';

type Paint = CanvasRenderingContext2D;
const SIZE = 128;
export function plate(size = SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
}

/** 用同一張小圖覆蓋視窗。朝陽從東面，晚霞從西面，入夜後上方留一層靛色。 */
function wash(g: Paint, light: Light) {
  const { dawn, dusk, night, side } = light;
  g.clearRect(0, 0, SIZE, SIZE);
  g.save(); g.scale(SIZE, SIZE);
  const sky = g.createLinearGradient(0, 0, 0, 1);
  sky.addColorStop(0, '#0d2146'); sky.addColorStop(.45, '#0b1d40'); sky.addColorStop(1, '#070d23');
  g.globalAlpha = .56 * night;
  g.fillStyle = sky; g.fillRect(0, 0, 1, 1);
  const rim = g.createRadialGradient(.5, .48, .15, .5, .48, .68);
  rim.addColorStop(0, '#09193900'); rim.addColorStop(1, '#040820');
  g.globalAlpha = night * .37;
  g.fillStyle = rim; g.fillRect(0, 0, 1, 1);
  if (dawn + dusk > 0) {
    const warm = g.createRadialGradient(.5 - side * .4, 0, .01, .5 - side * .4, 0, 1.2);
    warm.addColorStop(0, dawn ? '#fff5d5ed' : '#ffda7de0');
    warm.addColorStop(.34, dawn ? '#ffc68ba9' : '#fd7a32b3');
    warm.addColorStop(.67, dawn ? '#faab9531' : '#ad3d592d');
    warm.addColorStop(1, '#36204400');
    g.globalAlpha = dawn * .49 + dusk * .58;
    g.fillStyle = warm; g.fillRect(0, 0, 1, 1);
    const beam = g.createLinearGradient(0, .16, 1, .16 + side * .46);
    for (const [at, a] of [[0,0],[.21,0],[.32,.12],[.34,.01],[.39,.06],[.43,0],[.56,0],[.65,.1],[.69,.01],[.81,.08],[.88,0],[1,0]] as const) {
      beam.addColorStop(at, 'rgba(255,242,186,' + a + ')');
    }
    g.fillStyle = beam; g.fillRect(0, 0, 1, 1);
  }
  g.restore();
}

/** 天色最多每秒重畫八次。白天與深夜相同的色階只畫一次。 */
export class SkyPlate {
  readonly canvas = plate();
  light = daylight(12);
  private last = -1;
  refresh(hour: number) {
    const tick = hour >= 9 && hour <= 15.25 ? 1200 : hour < 4 || hour > 20.25 ? 0 : Math.round(hour * 100);
    if (this.last === tick) return false;
    this.last = tick;
    this.light = daylight(tick / 100);
    wash(this.canvas.getContext('2d')!, this.light);
    return true;
  }
}

export function radiance(lantern: boolean) {
  const el = plate(96), g = el.getContext('2d')!;
  const s = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  s.addColorStop(0, lantern ? '#fff6c4' : '#ffde9a66');
  s.addColorStop(.14, lantern ? '#ffc754b0' : '#ffd59957');
  s.addColorStop(.39, lantern ? '#ff96264f' : '#ffbc6843');
  s.addColorStop(1, '#f9994500');
  g.fillStyle = s; g.fillRect(0, 0, 96, 96);
  return el;
}
