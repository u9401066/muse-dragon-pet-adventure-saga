import type { Emitter, LightSource } from './locations.ts';
import { plate, radiance } from '../../map/daylight/sky.ts';
import type { Light } from '../../map/daylight/sun.ts';

type Paint = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const turn = PI * 2;
const phase = (t: number) => t - Math.floor(t);

/** 薄霧的邊緣只烘一次，與燈暈一樣在所有小站間共用。 */
function vapour() {
  const c = plate(64), p = c.getContext('2d')!;
  const fill = p.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, '#fffdf5c4');
  fill.addColorStop(.46, '#f2f6ff69');
  fill.addColorStop(1, '#e7ecef00');
  p.fillStyle = fill;
  p.fillRect(0, 0, 64, 64);
  return c;
}

function oval(g: Paint, x: number, y: number, w: number, h: number, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, turn);
  g.fill();
}

/** 在寬度 320 的等比座標上畫。所有週期取自同一個行走時鐘，鏡頭切換不重播。 */
export class Brushes {
  private smoke = vapour();
  private dot = radiance(true);
  private halo = radiance(false);

  shine(g: Paint, height: number, source: LightSource, t: number, sky: Light, still: boolean) {
    const [kind, u, v, reach] = source;
    const fire = kind === 'brazier' || kind === 'ember';
    if (!sky.lamps && !fire) return;
    const a = t * 3.8 + u * .17;
    const intensity = (still ? 1 : .96 + .033 * sin(a) + .023 * sin(a * 2.2)) *
      (fire ? .38 + sky.lamps * .62 : sky.lamps);
    const size = reach * 3.2, x = u * 3.2, y = v * height / 100;
    g.save();
    g.translate(x, y);
    g.globalCompositeOperation = 'lighter';
    const alpha = g.globalAlpha * intensity;
    g.globalAlpha = alpha * .72;
    g.drawImage(this.halo, -size, -.91 * size, size * 2, 1.95 * size);
    const glow = kind === 'window' ? .49 : .31;
    g.globalAlpha = alpha * (kind === 'window' ? .49 : .93);
    g.drawImage(this.dot, -size * glow, -size * glow, size * glow * 2, size * glow * 2);
    if (kind === 'brazier') {
      const sway = still ? 0 : sin(a) + .75 * sin(a * 3.8);
      g.globalAlpha = alpha * .9;
      g.fillStyle = '#ffc03a';
      g.beginPath();
      g.moveTo(-4, 4);
      g.bezierCurveTo(-6, -3, sway * 3, -7, sway, -13);
      g.bezierCurveTo(2, -7, 9, 1, 3, 4);
      g.fill();
      g.fillStyle = '#fff5ca';
      oval(g, 0, 1, 2.4, 4.2);
    }
    g.restore();
  }

  move(g: Paint, height: number, item: Emitter, seconds: number, sky: Light, low: boolean) {
    const [kind, u, v, extent] = item;
    const span = 3.2 * extent, t = seconds + u * .053 + v * .14;
    const alpha = g.globalAlpha;
    g.save();
    g.translate(u * 3.2, v * height / 100);
    if (kind === 'steam' || kind === 'mist') {
      const mist = kind === 'mist';
      for (let i = 0; i < (low ? 4 : 8); i++) {
        const p = phase(t / (mist ? 10 : 3.6) + i * .375);
        const size = span * (mist ? .73 : .18 + p * .59);
        const x = mist ? span * (p - .5) : span * (.12 * p + .065 * sin(i * 1.3 + 7 * p));
        const y = mist ? 4 * sin(9 * p + i) : -span * p;
        g.globalAlpha = alpha * sin(PI * p) * (mist ? .19 : .48) * (1 - sky.night * .55);
        const h = size * (mist ? .31 : 1.21);
        g.drawImage(this.smoke, x - size / 2, y - h / 2, size, h);
      }
    } else if (kind === 'drip') {
      const p = phase(t * .62);
      g.fillStyle = '#d9f9ff';
      g.globalAlpha = alpha * .83;
      if (p < .77) {
        oval(g, 0, span * (p / .77) ** 2, 1.25, 1.4 + p * 2);
      } else {
        const radius = 8 * (p - .77) / .23;
        g.strokeStyle = '#d1f3ed';
        g.lineWidth = .95;
        g.beginPath();
        g.ellipse(0, span, radius, radius * .3, 0, 0, turn);
        g.stroke();
      }
    } else if (kind === 'ripple' || kind === 'surf' || kind === 'current') {
      const surf = kind === 'surf', current = kind === 'current';
      for (let i = 0; i < (low ? 3 : 7); i++) {
        const p = phase(t / (current ? 1.12 : 3.4) + i * .39);
        const x = (phase(i * .62) - .5) * span * .87;
        const y = current ? p * span * .8 : sin(i * 8.3) * 4 + (surf ? -8 : 2.5) * p;
        g.globalAlpha = alpha * (.68 - .25 * sky.night) * sin(PI * p);
        g.strokeStyle = surf ? '#fbfffb' : '#cffaff';
        g.lineWidth = surf ? 1.7 : 1.05;
        g.beginPath();
        if (current) {
          g.moveTo(x, y);
          g.quadraticCurveTo(x - 3, y + 3, x + 1, y + 7);
        } else {
          const start = i % 2 ? .25 : PI + .2;
          g.ellipse(x, y, span * (.035 + p * .14), 1.1 + 2.6 * p, 0, start, start + 2.3);
        }
        g.stroke();
      }
    } else if (kind === 'bees') {
      g.globalAlpha = alpha * (1 - sky.night);
      for (let i = 0; i < (low ? 1 : 3); i++) {
        const a = t * 1.35 + i * 4;
        const x = span * .42 * sin(a), y = span * .24 * cos(2.1 * a) + 3 * sin(7 * a);
        g.fillStyle = '#291808';
        oval(g, x, y, 2.7, 1.7, .3 * cos(a));
        g.fillStyle = '#ecad32';
        oval(g, x, y, 1.1, 1.6);
        g.fillStyle = '#fffee6d8';
        oval(g, x + .8, y - 2, 1.6, 2 + sin(17 * t), .65);
      }
    } else {
      const snow = kind === 'snow', dry = kind === 'sand';
      for (let i = 0; i < (low ? 3 : snow ? 17 : 8); i++) {
        const p = phase(t / (dry ? 3 : 6.5 + i % 3) + i * .618);
        const x = span * (dry ? p - .5 : phase(i * .34) - .4) + 10 * sin(p * 9 + i);
        const y = dry ? 6 * sin(i + p * 5) : p * span;
        g.globalAlpha = alpha * sin(PI * p) * (dry ? .46 : .85);
        g.fillStyle = snow ? '#f4faff' : dry ? '#ffe2a7' : i % 2 ? '#c6903a' : '#8a912a';
        oval(g, x, y, dry ? 4 : snow ? 1.6 : 3.3, dry ? .67 : 1.4, dry ? -.1 : p * 10 + i);
      }
    }
    g.restore();
  }
}
