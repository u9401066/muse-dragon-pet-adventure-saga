import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { houses } from '../quarters090/b/sheet.ts';

import { paint as upper } from './upper.ts';
import { paint as coast } from './coast.ts';
import { paint as inland } from './inland.ts';

export function paintDistrict(g:CanvasRenderingContext2D,z:Zone){
  for(const paint of [paintMill,paintSnow,upper,coast,inland]) {g.save();paint(g,z);g.restore()}
}

// 只在已封閉的建築格內補地面。水槽沿屋背通入涵洞，不另設阻擋或穿越街道。
function race(g: CanvasRenderingContext2D, winter: boolean) {
  g.fillStyle = winter ? '#918f8970' : '#62492d60';
  g.fillRect(0, 0, 4*TILE, 2*TILE);
  // 左右兩座水車方向相反。
  if (winter) { g.translate(4*TILE, 0); g.scale(-1, 1); }
  const path = new Path2D();
  path.moveTo(20, 86);
  path.lineTo(20, 34);
  path.quadraticCurveTo(20, 19, 38, 19);
  path.lineTo(166, 19);
  g.lineCap = 'round';
  for (const [width, color] of [
    [35, '#3928204f'], [31, '#58483c'], [28, winter ? '#d3cec4' : '#bfaa8c'],
    [21, '#635449'], [17, winter ? '#48616a' : '#286361'], [11, winter ? '#69838a' : '#478987'],
  ] as const) {
    g.strokeStyle = color; g.lineWidth = width; g.stroke(path);
  }
  g.lineWidth = 1.3;
  for (let x = 34; x < 158; x += 13) {
    g.fillStyle = '#44332899';
    g.fillRect(x, 4, 1, 5); g.fillRect(x + 6, 29, 1, 5);
    g.fillStyle = winter ? '#eff5ef92' : '#d4fae180';
    g.fillRect(x - 4, 15 + x%8, 3 + x%7, 1.3);
  }
  // 上游的短木蓋，水路在底下轉入暗渠。
  for (let x = 144; x < 178; x += 8) {
    g.fillStyle = '#402e21'; g.fillRect(x, 1, 8, 36);
    g.fillStyle = winter ? '#ae9880' : '#997251'; g.fillRect(x, 1, 7, 34);
    g.fillStyle = winter ? '#ecebe1' : '#c9a87a'; g.fillRect(x, 1, 1.5, 33);
    g.fillStyle = '#3d3124'; g.fillRect(x + 3, 5, 2, 2); g.fillRect(x + 3, 31, 2, 2);
  }
}

function paintMill(g: CanvasRenderingContext2D, z: Zone) {
  const keys = houses[z.id];
  if (!keys) return;
  for (const o of z.objects) {
    const key = keys[o.id];
    if (o.kind !== 'building' || !o.size || !key) continue;
    const [w, h] = o.size;
    if (key === 'qb-balance') {
      // 方塔的拱內是通透的。門洞深處較暗，石階往廣場漸亮。
      g.save();
      g.translate((o.at[0]+w/2)*TILE, (o.at[1]+h)*TILE);
      const shade = g.createLinearGradient(0, -78, 0, 0);
      shade.addColorStop(0, '#140f0f');
      shade.addColorStop(.78, '#382a23');
      shade.addColorStop(1, '#897668');
      g.fillStyle = shade; g.fillRect(-26, -78, 52, 78);
      for (const y of [-11, -6, -1]) {
        g.fillStyle = '#413025'; g.fillRect(-23, y, 46, 2);
        g.fillStyle = '#ccba9a'; g.fillRect(-23, y-1, 46, 1);
      }
      g.restore();
    } else if (key === 'qb-winter-mill' || key === 'qb-paper-mill') {
      g.save();
      g.translate(o.at[0]*TILE, o.at[1]*TILE);
      g.beginPath(); g.rect(0, 0, w*TILE, h*TILE); g.clip();
      race(g, key === 'qb-winter-mill');
      g.restore();
    }
  }
}

// 足跡從門檻轉向街面，雪壓低的一側留一道亮邊。只畫在靜態地面，不加物件。
function tracks(g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) {
  const steps = Math.ceil((Math.abs(dx) + dy) * TILE / 13);
  for (let i = 0; i < steps; i++) {
    const t = (i + .5) / steps;
    const side = i % 2 ? -1 : 1;
    const angle = Math.atan2(dy * (1 - t), dx * t);
    const px = (x + dx * t*t) * TILE - side * 3 * Math.sin(angle);
    const py = (y + dy * t*(2 - t)) * TILE + side * 3 * Math.cos(angle);
    g.save();
    g.translate(px, py);
    g.rotate(angle + side * .1);
    for (const offset of [1, 0]) {
      g.fillStyle = offset ? '#ffffff9a' : '#44516c58';
      g.beginPath();
      g.ellipse(1.6, offset, 3.3, 2.1, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(-4.8, offset - 1.8, 2.4, 3.6);
    }
    g.restore();
  }
}

function paintSnow(g: CanvasRenderingContext2D, z: Zone) {
  if (z.id !== 'star-tower') return;
  for (const o of z.objects) {
    if (o.kind !== 'building' || !o.size) continue;
    const x = o.at[0] + o.size[0]/2, y = o.at[1] + o.size[1] + .11;
    if (o.id === 'barrel-shop') tracks(g, x, y, 2.5, .78);
    if (o.id === 'fire-hut') tracks(g, x, y, -6.5, .85);
    if (o.id === 'market-house') tracks(g, x, y, -2.5, .63);
  }
}
