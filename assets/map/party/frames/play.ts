import type Phaser from 'phaser';
import type { View } from '../appearance.ts';
import { cycles } from './files.ts';
import { canWarm } from '../../../runtime/media.ts';
import { still } from '../../../../src/ui/motion.ts';

/** 原畫以角色腳點配準。只為當前穿戴、實際朝向製作貼圖。 */
export const size = 256, count = 8, columns = 4;
const rows = count / columns;
type Brush = CanvasRenderingContext2D;
type Read = (url: string) => Promise<HTMLImageElement>;
type Attach = (g: Brush, frame: number) => void;
type Cell = { sheet: HTMLCanvasElement; w: number; h: number; left: number; top: number };
type Pose = { fetch?: () => void; /** 圖還在路上 */ coming?: boolean; cell?: Cell; paint?: () => Cell };
const poses = new WeakMap<CanvasImageSource, Pose>();

/** 不保留每格留白。依角色分配裁切框，武器和翅尖也在框內。 */
export function bounds(actor: string) {
  const tiny = actor === 'dragon', wide = actor === 'juvenile';
  const w = tiny ? 144 : wide ? 232 : 200, h = tiny ? 128 : 232;
  // 可拆的高盔和紅纓留到頂，原畫鞋底最深在 228，沿用相同大小的貼圖。
  const top = actor === 'sylvie' || actor === 'road-3-coat' ? 0 : 12;
  return { w, h, left: (size-w)/2, top: tiny ? 124 : wide ? 20 : top };
}
function draw(source: HTMLImageElement, actor: string, paint: Attach): Cell {
  const { w,h,left,top } = bounds(actor);
  const sheet = document.createElement('canvas');
  sheet.width = w * columns; sheet.height = h * rows;
  const g = sheet.getContext('2d')!;
  for (let i=0; i<count; i++) {
    const col = i%columns, row = Math.floor(i/columns);
    g.save();
    g.translate(col*w - left, row*h - top);
    g.beginPath(); g.rect(left,top,w,h); g.clip();
    g.drawImage(source, col*size + left, row*size + top, w,h, left,top,w,h);
    paint(g,i);
    g.restore();
  }
  return { sheet, w, h, left, top };
}

/** 各方向獨立完成，網路慢或單張缺圖時保留原步態。舊存檔的圖不會寫到新的立牌上。 */
export function prepare(standing: HTMLCanvasElement, actor: string, face: View, read: Read, attach: Attach) {
  const file = cycles[actor]?.[face === '' ? 0 : face === '-side' ? 1 : 2];
  if (!file) return;
  const pose: Pose = {};
  // 換裝時先不抓圖。走到那個方向才抓，或站著沒事時由 drawAhead 一次抓一張；沒有跟在身邊的同伴不必讀圖。
  pose.fetch = () => {
    pose.coming = true;
    void read(file).then(img => {
      if (img.width === size*columns && img.height === size*rows) pose.paint = () => draw(img,actor,attach);
    }).catch(() => { /* 保留原步態，下次裝備或讀檔時重試 */ }).finally(() => { pose.coming = false; });
  };
  poses.set(standing,pose);
}

/** 減少動態時不下載；中途改回來，下一次起步就會去抓 */
function ready(standing: CanvasImageSource) {
  if (still()) return undefined;
  const pose = poses.get(standing);
  if (pose?.fetch) { pose.fetch(); delete pose.fetch; }
  if (pose?.paint) {
    pose.cell = pose.paint();
    delete pose.paint;
  }
  return pose?.cell;
}

export const drawnKey = (key: string) => key + '~drawn~walk';
export function drawnFrames(textures: Phaser.Textures.TextureManager, key: string) {
  const name = drawnKey(key);
  if (textures.exists(name)) return name;
  const cell = ready(textures.get(key).getSourceImage() as CanvasImageSource);
  if (!cell) return null;
  const {sheet,w,h,left,top} = cell;
  const tex = textures.create(name, sheet);
  if (!tex) return null;
  tex.add('__BASE', 0, 0, 0, sheet.width, sheet.height);
  for (let i=0; i<count; i++)
    tex.add(i,0,i%columns*w,Math.floor(i/columns)*h,w,h)!.setTrim(size,size,left,top,w,h);
  return name;
}

/**
 * 站著沒事時先準備這個方向：圖到了就畫好；還沒抓的，網路好才抓，前一張到了再抓下一張。
 * 回傳 true 表示這一輪有事在做，先不要看下一個方向。
 */
export function drawAhead(textures: Phaser.Textures.TextureManager, key: string): boolean {
  if (still() || textures.exists(drawnKey(key))) return false;
  const pose = poses.get(textures.get(key).getSourceImage() as CanvasImageSource);
  if (pose?.paint) return !!drawnFrames(textures, key);
  if (pose?.coming) return true;
  if (!pose?.fetch || !canWarm()) return false;
  drawnFrames(textures, key);
  return true;
}

/** 長路用 Canvas，與 Phaser 共用圖格。原點在腳底，先由場景處理向左翻面。 */
export function drawRoadFrame(g: Brush, standing: CanvasImageSource, distance: number, cycle: number, scale: number) {
  const cell = ready(standing);
  if (!cell) return false;
  const i = Math.floor(Math.abs(distance) * count / cycle) % count;
  const {sheet,w,h,left,top} = cell;
  g.drawImage(sheet,i%columns*w,Math.floor(i/columns)*h,w,h,(left-128)*scale,(top-226)*scale,w*scale,h*scale);
  return true;
}
