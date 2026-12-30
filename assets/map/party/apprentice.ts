/** 黃斗篷學徒。與立牌相同的 512×768 座標，(256,722) 是地面。
 * 頭、書、背袋與衣襬從同一個視角取樣，永遠不左右交換。 */
import type Phaser from 'phaser';
import type { View } from './appearance.ts';
import { PERSON_FOOT } from '../scale.ts';

export const stride = 48, frames = 24;
const w = 120, h = 216, left = 196, top = 538, cols = 6;
type Brush = CanvasRenderingContext2D;
type Source = HTMLImageElement | HTMLCanvasElement;
const sheets = new WeakMap<Source, HTMLCanvasElement>();

export const childFrame = (distance: number) => Math.floor(Math.abs(distance) * frames / stride) % frames;

/** 支撐期內，腳相對骨盆向後移動。屈膝、提踵後才換另一腳；縱向依俯視角縮短投影。 */
export function ankle(i: number, right: boolean, face: View) {
  const t = ((i + (right ? frames / 2 : 0)) % frames) / frames;
  const swing = Math.max(0, t * 2 - 1);
  const reach = t <= .5 ? 1 - t * 4 : -Math.cos(swing * Math.PI);
  const up = Math.sin(Math.PI * swing);
  const side = face === '-side', back = face === '-back';
  return {
    x: side ? 73 + reach * 38 : 75 + (right ? 9 : -9),
    y: 185 - up * (side ? 12 : 10) + (side ? 0 : (back ? -1 : 1) * reach * 19 - 3),
    knee: side ? 14 * up : 0, pitch: side ? up * (.55 - swing * .8) : 0,
    reach, up,
  };
}

// 肩、髖、膝、靴的運動分開。褲管沿髖膝連線，靴底在支撐期貼平；腿根藏在衣襬內。
function paint(g: Brush, img: Source, face: View, i: number) {
  const side = face === '-side', back = face === '-back';
  const bob = -3.4 * Math.sin(i * Math.PI / 12) ** 2;
  const leg = (right: boolean) => {
    const { x, y, knee, pitch, up } = ankle(i, right, face);
    const hip = side ? 73 : 75 + (right ? 7 : -7), rise = 113 + bob;
    const boot = y - 21;
    const kx = (hip + x) / 2 + knee, ky = rise + (boot - rise) * .54 - up * 4;
    function bone(ax: number, ay: number, bx: number, by: number, width: number) {
      g.save(); g.translate(ax, ay); g.rotate(-Math.atan2(bx - ax, by - ay));
      const len = Math.hypot(bx-ax,by-ay);
      g.beginPath(); g.moveTo(-width/2,0); g.quadraticCurveTo(0,-8,width/2,0);
      g.lineTo(width/2,len); g.quadraticCurveTo(0,len+8,-width/2,len); g.closePath(); g.clip();
      // 最長一步連接縫約 45.2 像素，兩倍畫素顯示時需取足 23 像素的褲管。
      g.drawImage(img, 181 + (side ? 76 : back ? 62 : 66), 536 + (side ? 128 : back ? 142 : 133),
        15, 23, -width / 2, -4, width, len + 9);
      g.restore();
    }
    bone(hip,rise,kx,ky,18);
    bone(kx,ky,x,boot,15);
    g.save(); g.translate(x,boot); g.rotate(pitch);
    const bx = side ? 81 : back ? 60 : 66;
    g.drawImage(img,181+bx,536+160,side ? 30 : 15,26,side ? -6 : -7.5,-5,side ? 30 : 15,26);
    g.restore();
  };
  const rightFirst = side ? false : (i < 6 || i >= 18) !== back;
  leg(rightFirst); leg(!rightFirst);
  g.save(); g.translate(0,bob);
  // 肩膀順著踏步輕轉，髖部中心不橫移。
  const twist = Math.sin(i * Math.PI / 12) * (side ? .012 : .022);
  g.transform(1,0,twist,1,-113*twist,0);
  // 披風下緣繞過原來重疊的兩條腿，背面保留包包在左邊。
  g.beginPath(); g.moveTo(0,0); g.lineTo(150,0); g.lineTo(150,153);
  if (back) { g.lineTo(94,146); g.lineTo(78,139); g.lineTo(64,137); g.lineTo(49,146); }
  else if (side) { g.lineTo(110,146); g.lineTo(101,117); g.lineTo(85,113); g.lineTo(58,127); g.lineTo(51,147); }
  else { g.lineTo(97,145); g.lineTo(93,122); g.lineTo(64,117); g.lineTo(62,145); }
  g.lineTo(0,150); g.closePath(); g.clip();
  g.drawImage(img,181,536,150,155,0,0,150,155); g.restore();
}
export function apprenticeSheet(img: Source, face: View) {
  if (img.width !== 512 || img.height !== 768) return;
  const known = sheets.get(img);
  if (known) return known;
  const el = document.createElement('canvas');
  el.width = w * cols; el.height = h * frames / cols;
  const g = el.getContext('2d');
  if (!g) return;
  for (let i=0; i<frames; ++i) {
    const x=i%cols*w, y=Math.floor(i/cols)*h;
    g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
    g.translate(x+181-left,y+536-top);
    paint(g,img,face,i); g.restore();
  }
  sheets.set(img,el);
  return el;
}

export function apprenticeFrames(t: Phaser.Textures.TextureManager, key: string, name: string) {
  const sheet = apprenticeSheet(t.get(key).getSourceImage() as Source, key.slice(6) as View);
  if (!sheet) return;
  const tex = t.create(name,sheet);
  if (!tex) return;
  tex.add('__BASE',0,0,0,sheet.width,sheet.height);
  for (let i=0;i<frames;i++) tex.add(i,0,i%cols*w,Math.floor(i/cols)*h,w,h)!.setTrim(512,768,left,top,w,h);
  return name;
}

export function apprenticeRoad(g: Brush, img: Source, face: View, distance: number, scale: number) {
  const sheet = apprenticeSheet(img,face);
  if (!sheet) return false;
  const i = childFrame(distance);
  g.drawImage(sheet,i%cols*w,Math.floor(i/cols)*h,w,h,(left-256)*scale,(top-768*PERSON_FOOT)*scale,w*scale,h*scale);
  return true;
}
