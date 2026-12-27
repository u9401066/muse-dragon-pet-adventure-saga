import type Phaser from 'phaser';
import { PERSON_FOOT } from '../scale.ts';
import { STEPS } from './step.ts';
import bram from './bram.webp';
import rose from './rose.webp';
import glenn from './glenn.webp';

const sheets = new Map([
  ['npc-bram', { url: bram, w: 124, h: 176 }],
  ['npc-rose', { url: rose, w: 164, h: 220 }],
  ['npc-glenn', { url: glenn, w: 188, h: 240 }],
]);
const views = ['-side', '', '-back'];
const columns = 6;
const suffix = '~folk~walk';
const requested = new WeakSet<Phaser.Textures.Texture>();
type Manager = Phaser.Textures.TextureManager;

// 一人一張，轉角共用。用立牌本身辨識這次進城，離城後才回來的圖不能掛到下一場。
export function requestWalk(textures: Manager, body: string, read: (url: string) => Promise<HTMLImageElement>) {
  const spec = sheets.get(body);
  if (!spec || !textures.exists(body)) return;
  const base = textures.get(body);
  if (requested.has(base)) return;
  requested.add(base);
  const {url,w,h} = spec;
  void read(url).then(image => {
    if (image.width !== w*columns || image.height !== h*views.length ||
        !textures.exists(body) || textures.get(body) !== base) return;
    const {width,height} = base.getSourceImage();
    const atlas = textures.addImage(body+suffix, image);
    if (!atlas) return;
    const x = (width-w)/2, y = Math.round(height*PERSON_FOOT)-h+5;
    for (let i=0; i<columns*views.length; i++) {
      atlas.add(i,0,i%columns*w,Math.floor(i/columns)*h,w,h)!.setTrim(width,height,x,y,w,h);
    }
  }).catch(() => { /* 這次留在共用步態，下次進城再試。 */ });
}

const byView = new Map([...sheets.keys()].flatMap(body =>
  views.map((view,row) => [body+view, {name:body+suffix, offset:row*columns}] as const)));

// 取用同一個步伐相位，載入完成後不從第一步重播。
export function useWalk(img: Phaser.GameObjects.Image, view: string, phase: number) {
  const entry = byView.get(view);
  if (!entry || !img.scene.textures.exists(entry.name)) return false;
  const frame = entry.offset + Math.floor(phase*columns/STEPS);
  if (img.texture.key !== entry.name || Number(img.frame.name) !== frame) img.setTexture(entry.name,frame);
  return true;
}

export function standingView(key: string, frame: string | number) {
  return key.endsWith(suffix)
    ? key.slice(0,-suffix.length) + views[Math.floor(Number(frame)/columns)]
    : key.replace(/(?:~quiet)?~walk$/, '');
}

export function releaseWalk(textures: Manager, body: string) {
  if (sheets.has(body) && textures.exists(body+suffix)) textures.remove(body+suffix);
}
