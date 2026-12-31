/**
 * 背景房屋（docs/world-scale.md 第四節第 3、4 層）：看得到、進不去。
 * 不登記成物件，所以沒有光環、點不到、也不會被當成目標；門窗是暗的，顏色比能進去的房子淡一點。
 */
import type Phaser from 'phaser';
import type { Zone } from '../../content/schema.ts';
import { kindOf } from '../../engine/streets.ts';
import { borrowed, drawn, overgrown } from '../../../assets/map/streets/catalog.ts';
import { streetOf } from '../../../assets/map/streets/index.ts';
import { distantHouse, modelHouse } from '../../../assets/map/streets/facades.ts';
import { lentKeys, townKey } from '../../../assets/map/millstone/scenery.ts';
import { objectsOf, TILE } from '../../engine/map.ts';
import { quests } from '../content.ts';
import { frosted } from '../../../assets/map/verge/frost.ts';
import { bodyOf, spriteOf, type Props } from './props.ts';

/** 每個邏輯像素兩個圖片像素，和正式圖的規格一樣 */
const FINE = 2;
type Scene = Pick<Phaser.Scene, 'textures'>;
const shut = (code: string, snow: boolean) => `street-${code}-shut${snow ? "~snow" : ""}`;
/** 烘好的圖腳底在哪裡；從屋裡走回街上時圖還在，不必再烘 */
const feet = new Map<string, number>();
/** 每一張有哪些煙囪：離中央幾像素、離腳底多高。只有時間停住的鎮會在上面畫煙 */
const flues = new Map<string, [number, number][]>();

/** 熄燈：把透著火光的窗戶壓成深色的玻璃，窗格還看得到 */
function snuff(g: CanvasRenderingContext2D, w: number, h: number): void {
  const paper = g.getImageData(0, 0, w, h), d = paper.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]!, b = d[i + 2]!, v = d[i + 1]!, warm = r - b;
    if (r < 178 || warm < 84 || v < 88 || v > r * 0.93) continue;
    const k = Math.min(1, (warm - 84) / 40), glass = 24 + v * 0.2;
    d[i] = r + (glass - r) * k; d[i + 1] = v + (glass + 5 - v) * k; d[i + 2] = b + (glass + 12 - b) * k;
  }
  g.putImageData(paper, 0, 0);
}

/** 把暫借的一到三間房子、或空屋和它門前的草拼成一張，熄燈、降飽和度 */
function bake(scene: Scene, props: Props, code: string, snow: boolean): { key: string; foot: number } {
  if (scene.textures.exists(shut(code, snow)) && feet.has(code)) return { key: shut(code, snow), foot: feet.get(code)! };
  const parts = (overgrown[code] ?? borrowed[code]!).map((p) => {
    const look = props.look(townKey(p.src, snow)), img = scene.textures.get(look.key).getSourceImage() as HTMLImageElement, k = look.scale * (p.k ?? 1);
    return { p, img, w: img.width * k, h: img.height * k, foot: look.foot, flue: look.spots.chimney?.map((v) => v * (p.k ?? 1)) };
  });
  const half = Math.max(...parts.map(({ p, w }) => Math.abs(p.x ?? 0) + w / 2)), rise = Math.max(...parts.map(({ p, h, foot }) => (p.lift ?? 0) + h * foot)), dip = Math.max(...parts.map(({ p, h, foot }) => h * (1 - foot) - (p.lift ?? 0)), 0);
  const key = props.make(shut(code, snow), () => {
    const el = document.createElement('canvas'); el.width = Math.ceil(half * 2 * FINE); el.height = Math.ceil((rise + dip) * FINE);
    const g = el.getContext('2d')!;
    const put = ({ p, img, w, h, foot }: (typeof parts)[number]) => {
      const one = document.createElement('canvas'); one.width = Math.ceil(w * FINE); one.height = Math.ceil(h * FINE);
      const q = one.getContext('2d', { willReadFrequently: !!p.lit })!;
      q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, one.width, one.height);
      if (p.lit) snuff(q, one.width, one.height);
      g.save(); g.translate((half + (p.x ?? 0)) * FINE, (rise - (p.lift ?? 0) - h * foot) * FINE);
      if (p.flip) g.scale(-1, 1);
      g.drawImage(one, -one.width / 2, 0); g.restore();
      one.width = 0;
    }, wild = !!overgrown[code];
    // 空屋只有房子褪色，門前的草還是活的
    for (const part of wild ? parts.slice(0, 1) : parts) put(part);
    // 淡一點、灰一點，孩子才不會一間一間試著開門
    const veil = document.createElement('canvas'); veil.width = el.width; veil.height = el.height;
    const v = veil.getContext('2d')!; v.drawImage(el, 0, 0); v.globalCompositeOperation = 'source-in'; v.fillStyle = '#6e6962'; v.fillRect(0, 0, el.width, el.height);
    g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.42; g.drawImage(veil, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = wild ? 0.3 : 0.14; g.drawImage(veil, 0, 0);
    veil.width = 0;
    if (kindOf(code).tall > 2) modelHouse(g, code);
    if (wild) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; for (const part of parts.slice(1)) put(part); }
    return el;
  });
  feet.set(code, rise / (rise + dip));
  flues.set(code, parts.flatMap(({ p, flue }) => (flue ? [[(p.x ?? 0) + flue[0]! * (p.flip ? -1 : 1), flue[1]! + (p.lift ?? 0)]] : [])));
  return { key, foot: feet.get(code)! };
}

/** 地圖以外往北的房子也要排在地面前面，所以深度壓在一小段裡 */
const depthOf = (y: number): number => (y > 8 ? y - 8 : -3 + y / 1000);

/** 借來的圖到齊了沒有，或已經拼好了 */
const ready = (scene: Scene, art: string, snow: boolean): boolean => !!(overgrown[art] ?? borrowed[art])?.every((p) => scene.textures.exists(townKey(p.src, snow)) || scene.textures.exists(shut(art, snow)));
/** 專屬的圖直接用，不必拼 */
const own = (art: string) => (overgrown[art] ? undefined : drawn[art]);
/** 只替北方整棟都在場外的屋子加山嵐，後排共用，離城由 Props 收回。 */
const distant = (scene: Scene, props: Props, key: string, snow: boolean) => scene.textures.exists(key)
  ? props.make(key + '~haze', () => distantHouse(scene.textures.get(key).getSourceImage() as HTMLImageElement, snow))
  : key;
/** 進場以前先把要拼的房子拼好，一次一間 */
export function* bakeAhead(scene: Scene, zone: Zone, props: Props): Generator<void> {
  const { houses } = streetOf(zone.id), snow = zone.ground === 'snow';
  const rear = new Set(houses.filter(({ art, at }) => at[1] + kindOf(art).size[1] <= 0).map(h => h.art));
  for (const art of new Set(houses.map((h) => h.art))) {
    const mine = own(art);
    if (mine ? !scene.textures.exists(`street-${art}`) : !ready(scene, art, snow)) continue;
    let key = mine ? `street-${art}` : bake(scene, props, art, snow).key;
    if (!mine) yield;
    if (snow) { key = white(scene, props, key, !kindOf(art).tall); yield; }
    if (rear.has(art) && kindOf(art).tall > 2) { distant(scene, props, key, snow); yield; }
  }
}
/** 積了雪的城：草皮、菜圃和屋腳的蕨撒上雪 */
const white = (scene: Scene, props: Props, key: string, flat: boolean): string => (scene.textures.exists(key) || scene.textures.exists(key + '~frost') ? props.make(key + '~frost', () => frosted(scene.textures.get(key).getSourceImage() as HTMLImageElement, flat ? 'plot' : 'foot')) : key);

/** 立起這個地區的背景房屋，回傳煙囪口的位置：[左右, 上下, 前後]。stand 由場景提供：登記色調、投影與走到後面會變透明；flat 是貼在地上的田圃，兩樣都不要 */
export function raise(scene: Scene, zone: Zone, props: Props, stand: (key: string, x: number, y: number, scale: number, foot: number, flat: boolean) => Phaser.GameObjects.Image): [number, number, number][] {
  const { houses } = streetOf(zone.id), smoke: [number, number, number][] = [];
  for (const { art, at: [c, r], flip } of houses) {
    const mine = own(art);
    if (!mine && !ready(scene, art, zone.ground === 'snow')) continue;
    const { key, foot } = mine ? { key: `street-${art}`, foot: mine.foot } : bake(scene, props, art, zone.ground === 'snow'), { size: [w, d], tall } = kindOf(art), y = (r + d) * TILE;
    const sheet = zone.ground === 'snow' ? white(scene, props, key, !tall) : key;
    stand(y <= 0 && tall > 2 ? distant(scene, props, sheet, zone.ground === 'snow') : sheet, (c + w / 2) * TILE, y, mine?.scale ?? 1 / FINE, foot, !tall).setFlipX(!!flip).setDepth(tall ? depthOf(y) : -3.5);
    for (const [dx, up] of mine ? [] : flues.get(art) ?? []) smoke.push([(c + w / 2) * TILE + (flip ? -dx : dx), y - up, depthOf(y)]);
  }
  return smoke;
}
/** 烘好以後就用不到的原圖，拿掉才不會多佔貼圖記憶體。這個地區的任務與房間也會用到的留著 */
export function giveBack(scene: Scene, zone: Zone): void {
  const lent = lentKeys(zone.id).map(key => townKey(key, zone.ground === 'snow'));
  if (!lent.length) return;
  const mine = new Set([...objectsOf(zone), ...quests.filter((q) => q.zone === zone.id).flatMap((q) => q.adds ?? [])].flatMap((o) => [o.sprite, spriteOf(o), bodyOf(o)]));
  for (const key of lent) if (!mine.has(key) && (!drawn[key.slice(7)] || overgrown[key.slice(7)])) for (const k of [key, `${key}~entry`]) if (scene.textures.exists(k)) scene.textures.remove(k);
}
