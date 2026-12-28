import { useWalk } from '../../../assets/map/folk066/originals.ts';
import { fitOf, paint, STEPS } from '../../../assets/map/folk066/step.ts';
import { apprenticeFrames } from '../../../assets/map/party/apprentice.ts';
import { drawnFrames, drawnKey } from '../../../assets/map/party/frames/play.ts';
import { dragonStep } from '../../../assets/map/party/march.ts';
/**
 * 同行角色優先使用八格原畫。其他角色與載圖期間的備援從立牌生成步伐。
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
  'npc-flax': { hem: .66 }, 'npc-indigo': { hem: .71 }, 'npc-apron': { hem: .88, lap: 0 }, 'npc-ochre': { hem: .88, lap: 0 },
  player: { hem: 0.765, hip: 0.56, mid: 0.5, reach: 0.27, lap: 0.01 }, 'npc-martha': { hem: 0.89, hip: 0.6, lap: 0, reach: 0.24 }, 'npc-tilly': { hem: 0.82, hip: 0.6, lap: 0, reach: 0.27 },
  'npc-hank': { hem: 0.675, hip: 0.55, lap: 0, reach: 0.31 }, 'npc-anno': { hem: 0.565, hip: 0.53, lap: 0, reach: 0.31 }, 'npc-shipwright': { hem: 0.8, hip: 0.6, lap: 0, reach: 0.27 },
  sylvie: SKIRT, 'road-3': SKIRT, 'road-3-coat': SKIRT, 'road-3-helm': SKIRT,
  dragon: { hip: 0.55 }, juvenile: { hem: 0.7, hip: 0.5, reach: 0.55 },
};
/** 量過衣襬、走得出步伐的人 */
export const canStride = (who: string): boolean => !!fitOf(who) || who in BUILDS;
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

/** 有側面或背面圖的人才走得出步伐；第一次用到才畫，之後重複使用 */
export function strides(textures: Phaser.Textures.TextureManager, key: string, quiet = false): string | null {
  if (key.startsWith('party-') && textures.exists(key)) {
    const drawn = drawnFrames(textures,key);
    if (drawn) return drawn;
  }
  const name = key + (quiet ? '~quiet~walk' : '~walk');
  if (textures.exists(name)) return name;
  if (/^player(?:-side|-back)?$/.test(key) && textures.exists(key)) return apprenticeFrames(textures, key, name) ?? null;
  const actor = key.replace(/^party-.*-(dragon|juvenile|sylvie)(?=-side$|-back$|$)/, '$1').replace(/-(side|back)$/, '');
  if (!canStride(actor) || !textures.exists(key)) return null;
  const src = textures.get(key).getSourceImage() as HTMLImageElement, W = src.width, H = src.height, side = key.endsWith('-side');
  const build = buildOf(actor), folk = fitOf(actor), count = folk ? STEPS : FRAMES;
  const PAD = build.beast ? 44 : folk && side && !folk.half ? 36 : folk && !side ? 26 : 14;
  const b = boxOf(key, src, W, H), fw = b.w + PAD * 2, fh = b.h + PAD;
  // 少年龍展翼後單行可能超過舊手機的 2048 貼圖上限。
  const columns = folk ? 6 : fw * FRAMES > 2048 ? FRAMES / 2 : FRAMES;
  const el = document.createElement('canvas'); el.width = fw * columns; el.height = fh * count / columns;
  const g = el.getContext('2d')!; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < count; i++) {
    const x = (i % columns) * fw, y = Math.floor(i / columns) * fh;
    g.save(); g.beginPath(); g.rect(x, y, fw, fh); g.clip(); g.translate(x + PAD, y + PAD / 2);
    if (folk) paint(g, src, b, folk, side, key.endsWith('-back'), i, quiet);
    else if (build.beast) dragonStep(g, src, b, side, i, FRAMES);
    else (side ? drawSide : drawFront)(g, src, b, build, pose(i));
    g.restore();
  }
  const tex = textures.create(name, el);
  if (!tex) return null;
  tex.add('__BASE', 0, 0, 0, el.width, el.height);
  // 格子裡只存身體附近的像素，但對齊方式和原圖完全一樣
  for (let i = 0; i < count; i++) tex.add(i, 0, (i % columns) * fw, Math.floor(i / columns) * fh, fw, fh)!.setTrim(W, H, b.x - PAD, b.y - PAD / 2, fw, fh);
  return name;
}

/**
 * 還沒走到那個方向，就先把步伐畫好；回傳 true 是這一次真的畫了一張。
 * 有手繪步伐的旅伴只等原畫，圖還在路上時不畫備援，免得白做一張。
 */
export function readyStride(textures: Phaser.Textures.TextureManager, key: string): boolean {
  if (!textures.exists(key) || textures.exists(drawnKey(key))) return false;
  if (key.startsWith('party-')) return !!drawnFrames(textures, key);
  return !textures.exists(key + '~walk') && !!strides(textures, key);
}

type Pose = ReturnType<typeof pose>;
/**
 * 一條腿：以髖部的高度為準往前後斜推，越靠近腳推得越多；抬腳時從衣襬往下縮短。
 * 用斜推而不用旋轉，衣襬那一列就不會裂開，腳底也一直平貼地面。
 */
function leg(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, x: number, w: number, top: number, hip: number, push: number, up: number, dim = false): void {
  const s = push / (b.h - hip), z = 1 - up * 0.26;
  g.save(); g.transform(1, 0, s, z, -s * hip, top * (1 - z));
  if (dim) g.filter = 'brightness(0.8)';
  g.drawImage(src, b.x + x, b.y + top, w, b.h - top, x, top, w, b.h - top);
  g.restore();
}
function drawSide(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, k: Build, p: Pose): void {
  const hem = b.h * k.hem, hip = b.h * k.hip, mid = b.w * k.mid, top = hem - b.h * k.lap, lift = -p.bob * b.h * 0.012;
  // 原圖是兩腳張到最開的樣子：從圖上量出角度，再依格子收回來
  // 兩條腿長得一樣，在中間交會時換手畫，就不必把一條腿推過整個身體
  const push = b.w * k.reach * (1 - Math.abs(p.lead)), far = p.lead > 0, back = p.turn > 0 === p.lead > 0;
  g.translate(0, lift);
  g.scale(1, 1 - lift / b.h);
  const rear = () => leg(g, src, b, 0, mid, top, k.lap ? hip : top, push, back ? p.bob : 0, far), fore = () => leg(g, src, b, mid, b.w - mid, top, k.lap ? hip : top, -push, back ? 0 : p.bob, !far);
  if (far) { rear(); fore(); } else { fore(); rear(); }
  g.drawImage(src, b.x, b.y, b.w, hem, 0, 0, b.w, hem);
}
function drawFront(g: CanvasRenderingContext2D, src: HTMLImageElement, b: Box, k: Build, p: Pose): void {
  if (!k.lap && k.hem === SKIRT.hem) {
    // 長裙下分腿交替落地，頭髮、劍鞘和披風始終保持同一側。
    const cut = Math.floor(b.h * .88), bob = p.bob * b.h * .015;
    // 原畫兩腳前後重合。取前靴作為步態素材，遠靴先落筆，避免從鞋尖正中切開。
    const half = Math.round(b.h*.039), center = src.width / 2 - b.x;
    for (const sign of p.lead > 0 ? [-1,1] : [1,-1]) {
      const lift = Math.max(0,sign*(p.trailUp-p.leadUp));
      const dx = sign * b.h * (.036 - .01 * p.bob);
      g.drawImage(src, b.x + center - half, b.y + cut, 2*half, b.h - cut,
        center + dx - half, cut - bob - 2, half*2, b.h-cut + bob + 2 - lift*b.h*.06);
    }
    g.translate(0, -bob); g.transform(1, 0, p.lead * .018, 1, -p.lead * .018 * cut, 0);
    g.drawImage(src, b.x, b.y, b.w, cut+1, 0, 0, b.w, cut+1);
    return;
  }
  const hem = b.h * k.hem, top = hem - b.h * k.lap, flip = p.lead < 0, squash = 0.9 + 0.1 * Math.abs(p.lead), lift = -p.bob * b.h * 0.008;
  g.save(); g.translate(b.w / 2, hem); g.scale(flip ? -1 : 1, squash); g.translate(-b.w / 2, -hem);
  g.drawImage(src, b.x, b.y + top, b.w, b.h - top, 0, top, b.w, b.h - top); g.restore();
  g.translate(0, lift); g.transform(1, 0, p.lead * 0.022, 1, -p.lead * 0.022 * hem * 0.6, 0);
  g.drawImage(src, b.x, b.y, b.w, hem, 0, 0, b.w, hem);
}
/** 換上這一格；沒有步伐可用時回傳 false，由呼叫的人保留原來的朝向圖 */
export function stepTo(img: Phaser.GameObjects.Image, key: string, frame: number, quiet = false): boolean {
  if (!quiet && useWalk(img, key, frame)) return true;
  const name = strides(img.scene.textures, key, quiet);
  if (!name) return false;
  if (img.texture.key !== name || Number(img.frame.name) !== frame) img.setTexture(name, frame);
  // 貼上逐格圖後，已沒有角色引用這個方向的臨時步態。
  if (name.endsWith('~drawn~walk') && img.scene.textures.exists(key + '~walk')) img.scene.textures.remove(key + '~walk');
  return true;
}
