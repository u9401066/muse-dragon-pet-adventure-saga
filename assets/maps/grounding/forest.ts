import type Phaser from 'phaser';
import { fixedCanvas } from '../../map/kingdom048/edge.ts';
import { paintContact, type Surface } from './contact.ts';

type Textures = Phaser.Textures.TextureManager;
type Kind = 'tree' | 'stone' | 'grass' | 'prop';
type Root = readonly [kind: Kind, width: number, center: number, bottom: number];
// 依原圖下緣實體像素量根寬、中心與落點（全幅比例）。相機縮放、坡度和風擺都不重算。
const bases: Readonly<Record<string, Root>> = {
  banyan: ['tree', .64, .54, .96], camphor: ['tree', .41, .46, .97], cypress: ['tree', .54, .36, .97],
  'red-cypress': ['tree', .52, .54, .97], 'rain-tree': ['tree', .34, .49, .97], 'rain-tree-winter': ['tree', .34, .49, .97],
  taiwania: ['tree', .61, .51, .96], 'fern-tree': ['tree', .18, .52, .97], juniper: ['tree', .67, .5, .855],
  fir: ['tree', .6, .47, .94], 'fir-snow': ['tree', .2, .51, .98],
  crag: ['stone', .75, .42, .96], basalt: ['stone', .74, .5, .93], 'snow-rock': ['stone', .69, .56, .96],
  'rock-a': ['stone', .7, .51, .94], 'rock-b': ['stone', .79, .49, .94],
  lily: ['grass', .41, .48, .96], fern: ['grass', .58, .46, .94], tea: ['grass', .28, .51, .96], reed: ['grass', .45, .31, .95],
};
const prop: Root = ['prop', .71, .5, .96];
export const rootOf = (key: string): Root => bases[key] ?? prop;

// 原來沒有腳影的低草、小石，用原尺寸將薄影烘到圖腳。原圖和腳影一起翻轉，只佔一張立牌。
// 與路旁固定地標、鳥的棲石分開命名，避免同一張原圖被錯套兩次。
export const UNDER = 'land-low-';
export function mountLow(textures: Textures, id: string, img: HTMLImageElement) {
  const key = id.slice(UNDER.length), [kind, fraction, center, bottom] = rootOf(key);
  const canvas = document.createElement('canvas'), w = img.naturalWidth, h = img.naturalHeight;
  // 陰影左右各伸出根寬的 .84 倍。兩側補等寬，翻轉時原來的中心和腳點不移動。
  const width = w * fraction;
  const extra = Math.max(0, Math.ceil(width * .84 - Math.min(center, 1-center) * w + 1));
  const below = Math.max(0, Math.ceil(Math.min(width * .28, 48) - (1-bottom) * h + 1));
  canvas.width = w + 2 * extra; canvas.height = h + below;
  const ctx = canvas.getContext('2d')!;
  paintContact(ctx, { x: extra + w * center, y: h * bottom, width, kind,
    surface: kind === 'stone' ? 'stone' : key === 'reed' ? 'wet' : 'grass', strength: .76 });
  ctx.drawImage(img, extra, 0);
  fixedCanvas(textures, id, canvas);
}
// Canvas 縮小離屏畫布時只做雙線性取樣。草石的細葉會閃，限定這一筆調整，之後還原。
type DrawLow = (renderer: Phaser.Renderer.Canvas.CanvasRenderer, sprite: Phaser.GameObjects.Image,
  camera: Phaser.Cameras.Scene2D.Camera, parent: Phaser.GameObjects.Components.TransformMatrix) => void;
const softLow = new WeakMap<DrawLow, DrawLow>();
function smoothLow(draw: DrawLow): DrawLow {
  return function (renderer, sprite, camera, parent) {
    const ctx = renderer.currentContext, before = ctx.imageSmoothingQuality;
    if (before !== 'low') return draw.call(sprite, renderer, sprite, camera, parent);
    ctx.imageSmoothingQuality = 'medium';
    try { draw.call(sprite, renderer, sprite, camera, parent); } finally { ctx.imageSmoothingQuality = before; }
  };
}
export function lowSize(tree: Phaser.GameObjects.Image, h: number, source: HTMLImageElement) {
  const image = tree as Phaser.GameObjects.Image & { renderCanvas?: DrawLow };
  if (image.renderCanvas && tree.scene?.game?.renderer && 'currentContext' in tree.scene.game.renderer) {
    const draw = image.renderCanvas;
    if (!softLow.has(draw)) softLow.set(draw, smoothLow(draw));
    image.renderCanvas = softLow.get(draw)!;
  }
  return tree.setOrigin(.5, .97 * source.naturalHeight / tree.height).setScale(h / source.naturalHeight).setDepth(-6);
}

// 既有林地的腳影改讀同一張小圖集。每格四周保留透明邊，樹根位在地磚邊界也不裁切。
// 林下圖與腳影共用圖集和物件，離場和其他大地圖貼圖一起回收。
export const ROOTS = 'forest-contact';
const layers = ['tree', 'stone', 'grass', 'prop'] as const;
const soils = ['grass', 'sand', 'stone', 'soil', 'snow', 'wet'] as const;
const W = 100, H = 36, ROOT = 56;
const BW=208,BH=104,top=H*soils.length;
export function* mountForest(textures: Textures, litter?:HTMLImageElement): Generator<void> {
  const canvas = document.createElement('canvas');
  canvas.width = litter ? BW*3 : W*layers.length; canvas.height = top+(litter?BH*4:0);
  const ctx = canvas.getContext('2d')!;
  for (const [col, kind] of layers.entries()) for (const [row, surface] of soils.entries()) {
    paintContact(ctx, { x: (col+.5)*W, y: (row+.5)*H, width: ROOT, kind, surface, seed: col+row });
    yield;
  }
  // 一次畫一列，十二格的素材四邊保留取樣空隙。用原圖的蕨葉、枯枝與苔石接回樹根。
  if(litter) for(let row=0;row<4;row++){
    for(let col=0;col<3;col++){
      const x=col*BW,y=top+row*BH;
      paintContact(ctx,{x:x+BW*.5,y:y+BH*.75,width:BW*.49,kind:'tree',surface:row===3?'wet':'soil',seed:col+row});
      ctx.drawImage(litter,col*256,row*128+(row===1?8:0),256,row===1?120:128,x+2,y+2,BW-4,BH-4);
    }
    yield;
  }
  fixedCanvas(textures, ROOTS, canvas);
  const atlas = textures.get(ROOTS);
  if(litter)for(let row=0;row<4;row++)for(let col=0;col<3;col++)
    atlas.add('bed/'+row+'/'+col,0,col*BW,top+row*BH,BW,BH);
  for (const [col, kind] of layers.entries()) for (const [row, surface] of soils.entries())
    atlas.add(kind + '/' + surface, 0, col*W, row*H, W, H);
}
export function forestFoot(scene: Phaser.Scene, x: number, y: number, width: number, kind: Kind, surface: Exclude<Surface,'wood'>, flip: boolean,
    bed?:{row:number;col:number;span:number}) {
  if(bed){
    const name='bed/'+bed.row+'/'+bed.col;
    if(scene.textures.get(ROOTS).has(name))
      return scene.add.image(x,y,ROOTS,name).setOrigin(.5,.75).setScale(bed.span/BW).setFlipX(flip).setDepth(-5);
  }
  return scene.add.image(x, y, ROOTS, kind + '/' + surface).setScale(width / ROOT).setFlipX(flip).setDepth(-5);
}
