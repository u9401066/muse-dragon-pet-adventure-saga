import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';

/** 地板原圖在兩側與門檻留下深色空間。只補 W 格的牆體，保留原圖內圈的石邊。 */
export function masonry(g: CanvasRenderingContext2D, zone: Zone, textures: Phaser.Textures.TextureManager) {
  const rows = zone.rows, h = rows.length * TILE, w = rows[0]!.length * TILE;
  const pattern = (key: string, base: string, scale: number) => {
    if (!textures.exists(key)) return base;
    const img = textures.get(key).getSourceImage() as CanvasImageSource;
    const p = g.createPattern(img, 'repeat');
    if (!p) return base;
    p.setTransform(new DOMMatrix().scale(scale)); return p;
  };
  const stone = pattern('ground-flag', '#69584a', .32);
  const oak = pattern('ground-plank', '#754728', .3);
  const rim = (x: number, y: number, a: number, b: number) => {
    g.fillStyle = oak; g.fillRect(x,y,a,b);
    g.fillStyle = '#29160bc4'; g.fillRect(x,y,a,b);
    g.fillStyle = '#dda7698a'; g.fillRect(x,y,a,1); g.fillRect(x,y,1,b);
    g.fillStyle = '#120e09'; g.fillRect(x,y+b-2,a,2); g.fillRect(x+a-2,y,2,b);
  };
  g.save();
  const door = rows.at(-1)!.indexOf('D') * TILE;
  const wall = h - TILE + 13;
  g.beginPath();
  g.rect(0,0,TILE-13,wall); g.rect(w-TILE+13,0,TILE-13,wall);
  // 換馬亭等非矩形房間。內凹處只補牆心，保留與地面相鄰的石框。
  for (let r = 2; r < rows.length-1; r++) for (let c = 1; c < rows[r]!.length-1; c++) {
    if (rows[r]![c] !== 'W') continue;
    const left = rows[r]![c-1] === 'W' ? 0 : 13;
    const right = rows[r]![c+1] === 'W' ? 0 : 13;
    const foot = rows[r+1]![c] === 'W' ? 0 : 13;
    g.rect(c*TILE+left,r*TILE,TILE-left-right,TILE-foot);
  }
  if (door >= 0) {
    g.rect(0,wall,door-5,h-wall);
    g.rect(door+TILE+5,wall,w-door-TILE-5,h-wall);
  }
  g.clip();
  g.fillStyle = stone; g.fillRect(0,0,w,h);
  g.fillStyle = '#180f0ab8'; g.fillRect(0,0,w,h);
  for (const edge of [TILE-22,w-TILE+13]) rim(edge,0,9,h);
  for (let y = 0; y < wall; y += 94) for (const x of [0,w-36]) rim(x,y,36,9);
  rim(0,wall,w,7); rim(0,h-8,w,8);
  for (const x of [door-13,door+TILE+5]) rim(x,wall,8,h-wall);
  for (let x=16;x<w;x+=45) {
    g.fillStyle='#1b120c'; g.fillRect(x,wall+7,1,h-wall-15);
    g.fillStyle='#c6a06e55'; g.fillRect(x+1,wall+7,1,h-wall-15);
  }
  g.restore();

  // 補後牆側柱與樑下的環境遮光，向下淡出到原有石牆。
  for (const x of [TILE-13, w-TILE]) rim(x,0,13,2*TILE);
  const dim = g.createLinearGradient(0,0,0,35);
  dim.addColorStop(0,'#180d06b8'); dim.addColorStop(1,'#180d0600');
  g.fillStyle=dim; g.fillRect(0,0,w,35);
}
