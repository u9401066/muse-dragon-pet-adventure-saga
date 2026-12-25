/**
 * 步伐：把一張立牌拆成走路的八格，不必另外畫圖。
 * 側面讓兩條腿以髖部為軸前後擺；正面與背面交換前後腳；龍的前後腿輪流踏。
 * 步伐依走過的距離推進，腳不會在地上打滑。
 */
import type Phaser from 'phaser';

export const FRAMES = 8;
interface Build {
  /** 衣襬下緣：以下是看得到的腿（0 頭頂、1 腳底） */
  hem: number;
  /** 髖部，腿擺動的軸心 */
  hip: number;
  /** 兩腿的分界（0 左、1 右），只有側面用 */
  mid: number;
  /** 原圖兩腳張開的程度（佔寬度） */
  reach: number;
  /** 腿往衣服裡多藏一截，免得露出縫；長裙要留 0，不然會扯到裙襬 */
  lap: number;
  beast?: boolean;
}
const PERSON: Build = { hem: 0.68, hip: 0.5, mid: 0.5, reach: 0.38, lap: 0.04 }, DRAGON: Build = { hem: 0.66, hip: 0.56, mid: 0.5, reach: 1, lap: 0.04, beast: true };
/** 希爾薇的長裙與披風 */
const SKIRT: Partial<Build> = { hem: 0.84, hip: 0.6, mid: 0.52, reach: 0.3, lap: 0 };
/** 衣服長短不同的人 */
const BUILDS: Readonly<Record<string, Partial<Build>>> = {
  player: { hem: 0.765, hip: 0.56, mid: 0.5, reach: 0.27, lap: 0.01 }, 'npc-martha': { hem: 0.89, hip: 0.6, lap: 0, reach: 0.24 }, 'npc-tilly': { hem: 0.82, hip: 0.6, lap: 0, reach: 0.27 },
  'npc-hank': { hem: 0.675, hip: 0.55, lap: 0, reach: 0.31 }, 'npc-anno': { hem: 0.565, hip: 0.53, lap: 0, reach: 0.31 }, 'npc-shipwright': { hem: 0.8, hip: 0.6, lap: 0, reach: 0.27 },
  sylvie: SKIRT, 'road-3': SKIRT, 'road-3-coat': SKIRT, 'road-3-helm': SKIRT,
  dragon: { hip: 0.55 }, juvenile: { hem: 0.7, hip: 0.5, reach: 0.55 },
};
/** 量過衣襬、走得出步伐的人；其他人仍用左右輕晃 */
export const canStride = (who: string): boolean => who in BUILDS;
export const buildOf = (who: string): Build => ({ ...(who === 'dragon' || who === 'juvenile' ? DRAGON : PERSON), ...BUILDS[who] });

/** 某一格兩條腿的角度（弧度，正數往前）、抬腳與身體起伏 */
export function pose(frame: number): { lead: number; trail: number; leadUp: number; trailUp: number; bob: number; turn: 1 | -1 } {
  const a = (frame / FRAMES) * Math.PI * 2, up = (s: number) => Math.max(0, s);
  // 往前擺的那條腿要抬起來；兩腿交會時身體最高
  return { lead: Math.cos(a), trail: -Math.cos(a), leadUp: up(-Math.sin(a)), trailUp: up(Math.sin(a)), bob: Math.abs(Math.sin(a)), turn: Math.sin(a + 0.01) > 0 ? 1 : -1 };
}
/** 走過的距離換成第幾格；cycle 是走完左右各一步的長度 */
export const frameAt = (distance: number, cycle: number): number => Math.floor((((distance / cycle) % 1) + 1) % 1 * FRAMES) % FRAMES;

interface Box { x: number; y: number; w: number; h: number }
const boxes = new Map<string, Box>();
export const forgetBounds = (key: string) => { boxes.delete(key); };
function boxOf(key: string, img: CanvasImageSource, w: number, h: number): Box {
  const kept = boxes.get(key); if (kept) return kept;
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const g = el.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data; let l = w, r = 0, t = h, b = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (px[(y * w + x) * 4 + 3]! > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  const box = { x: l, y: t, w: r - l + 2, h: b - t + 2 }; boxes.set(key, box); return box;
}

const PAD = 14;
/** 有側面或背面圖的人才走得出步伐；第一次用到才畫，之後重複使用 */
export function strides(textures: Phaser.Textures.TextureManager, key: string): string | null {
  const name = `${key}~walk`;
  if (textures.exists(name)) return name;
  const actor = key.replace(/^party-.*-(dragon|juvenile|sylvie)(?=-side$|-back$|$)/, '$1').replace(/-(side|back)$/, '');
  if (!canStride(actor) || !textures.exists(key)) return null;
  const src = textures.get(key).getSourceImage() as HTMLImageElement, W = src.width, H = src.height, side = key.endsWith('-side');
  const b = boxOf(key, src, W, H), fw = b.w + PAD * 2, fh = b.h + PAD, build = buildOf(actor);
  const el = document.createElement('canvas'); el.width = fw * FRAMES; el.height = fh;
  const g = el.getContext('2d')!; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < FRAMES; i++) {
    g.save(); g.beginPath(); g.rect(i * fw, 0, fw, fh); g.clip(); g.translate(i * fw + PAD, PAD / 2);
    (build.beast ? drawBeast : side ? drawSide : drawFront)(g, src, b, build, pose(i), side);
    g.restore();
  }
  const tex = textures.addCanvas(name, el)!;
  // 格子裡只存身體附近的像素，但對齊方式和原圖完全一樣
  for (let i = 0; i < FRAMES; i++) tex.add(i, 0, i * fw, 0, fw, fh)!.setTrim(W, H, b.x - PAD, b.y - PAD / 2, fw, fh);
  return name;
}

type Pose = ReturnType<typeof pose>;
/**
 * 一條腿：以髖部的高度為準往前後斜推，越靠近腳推得越多；抬腳時從衣襬往下縮短。
 * 用斜推而不用旋轉，衣襬那一列就不會裂開，腳底也一直平貼地面。
 */
function leg(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, x: number, w: number, top: number, hip: number, push: number, up: number, dim = false): void {
  const s = push / (b.h - hip), z = 1 - up * 0.2;
  g.save(); g.transform(1, 0, s, z, -s * hip, top * (1 - z));
  if (dim) g.filter = 'brightness(0.8)';
  g.drawImage(src, b.x + x, b.y + top, w, b.h - top, x, top, w, b.h - top);
  g.restore();
}
/** 原圖的一塊，以 (px, py) 為軸轉動、縮短 */
function limb(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, from: [x: number, y: number, w: number, h: number], px: number, py: number, turn: number, up: number, dim = false): void {
  g.save(); g.translate(px, py); g.rotate(turn); g.scale(1, 1 - up * 0.13); g.translate(-px, -py);
  if (dim) g.filter = 'brightness(0.78)';
  g.drawImage(src, b.x + from[0], b.y + from[1], from[2], from[3], from[0], from[1], from[2], from[3]);
  g.restore();
}
function drawSide(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, k: Build, p: Pose): void {
  const hem = b.h * k.hem, hip = b.h * k.hip, mid = b.w * k.mid, top = hem - b.h * k.lap, lift = -p.bob * b.h * 0.012;
  // 原圖是兩腳張到最開的樣子：從圖上量出角度，再依格子收回來
  // 兩條腿長得一樣，在中間交會時換手畫，就不必把一條腿推過整個身體
  const push = b.w * k.reach * (1 - Math.abs(p.lead)), far = p.lead > 0, back = p.turn > 0 === p.lead > 0;
  g.translate(0, lift);
  const rear = () => leg(g, src, b, 0, mid, top, hip, push, back ? p.bob : 0, far), fore = () => leg(g, src, b, mid, b.w - mid, top, hip, -push, back ? 0 : p.bob, !far);
  if (far) { rear(); fore(); } else { fore(); rear(); }
  g.drawImage(src, b.x, b.y, b.w, hem, 0, 0, b.w, hem);
}
function drawFront(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, k: Build, p: Pose): void {
  const hem = b.h * k.hem, top = hem - b.h * k.lap, flip = p.lead < 0, squash = 0.9 + 0.1 * Math.abs(p.lead), lift = -p.bob * b.h * 0.008;
  g.save(); g.translate(b.w / 2, hem); g.scale(flip ? -1 : 1, squash); g.translate(-b.w / 2, -hem);
  g.drawImage(src, b.x, b.y + top, b.w, b.h - top, 0, top, b.w, b.h - top); g.restore();
  g.translate(0, lift); g.transform(1, 0, p.lead * 0.022, 1, -p.lead * 0.022 * hem * 0.6, 0);
  g.drawImage(src, b.x, b.y, b.w, hem, 0, 0, b.w, hem);
}
function drawBeast(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, k: Build, p: Pose, side: boolean): void {
  if (!side) return drawFront(g, src, b, { ...k, hem: 0.72 }, p);
  const hem = b.h * k.hem, hip = b.h * k.hip, cut = b.w * k.mid, top = hem - b.h * 0.04;
  g.translate(0, -p.bob * b.h * 0.03);
  limb(g, src, b, [0, top, cut, b.h - top], b.w * 0.36, hip, p.trail * 0.13 * k.reach, p.trailUp * 0.9);
  limb(g, src, b, [cut, top, b.w - cut, b.h - top], b.w * 0.7, hip, -p.lead * 0.2 * k.reach, p.leadUp * 1.2);
  g.translate(b.w / 2, hem); g.rotate(p.lead * 0.018); g.translate(-b.w / 2, -hem);
  g.drawImage(src, b.x, b.y, b.w, hem, 0, 0, b.w, hem);
}

/** 換上這一格；沒有步伐可用時回傳 false，由呼叫的人改用原本的搖晃 */
export function stepTo(img: Phaser.GameObjects.Image, key: string, frame: number): boolean {
  const name = strides(img.scene.textures, key);
  if (!name) return false;
  img.setTexture(name, frame);
  return true;
}
