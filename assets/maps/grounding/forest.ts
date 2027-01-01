import { footprints } from './variants.ts';
import type Phaser from 'phaser';
import { sample } from '../../../src/engine/realm.ts';
import { fixedCanvas } from '../../map/kingdom048/edge.ts';
import { paintContact, type Surface } from './contact.ts';

type Textures = Phaser.Textures.TextureManager;
type Kind = 'tree' | 'stone' | 'grass' | 'prop';
type Root = readonly [kind: Kind, width: number, center: number, bottom: number];
// 依原圖下緣實體像素量根寬、中心與落點（全幅比例）。相機縮放、坡度和風擺都不重算。
const bases: Readonly<Record<string, Root>> = {
  crag: ['stone', .75, .42, .96], basalt: ['stone', .74, .5, .93], 'snow-rock': ['stone', .69, .56, .96],
  'rock-a': ['stone', .7, .51, .94], 'rock-b': ['stone', .79, .49, .94],
  lily: ['grass', .41, .48, .96], fern: ['grass', .58, .46, .94], tea: ['grass', .28, .51, .96], reed: ['grass', .45, .31, .95],
};
const treeRoots:Record<string,Root>=Object.fromEntries(Object.entries(footprints).map(([key,foot])=>[key,['tree',...foot] as const]));
const prop: Root = ['prop', .71, .5, .96];
export const rootOf = (key: string): Root => treeRoots[key] ?? bases[key] ?? prop;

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
const BW=208,BH=104,top=H*layers.length;
// 圖格右邊是坡下。積葉、苔痕從主根分岔，坡上留空透出底土。只在建立圖集時畫。
function forestMat(ctx:CanvasRenderingContext2D,x:number,y:number,row:number,col:number){
  const moss=row===3, earth=['#564226','#805524','#5d4932','#405027'][row]!;
  const seed=row*3+col;
  ctx.save();
  ctx.translate(x+BW*.5,y+BH*.75);
  for(let i=0;i<4;i++){
    const u=-34+i*32, v=-7+sample(seed,i,9)*13;
    ctx.save();ctx.translate(u,v);ctx.scale(29+sample(seed,i,7)*10,10+sample(seed,i,8)*6);
    const patch=ctx.createRadialGradient(0,0,0,0,0,1);
    patch.addColorStop(0,earth+'86');patch.addColorStop(.54,earth+'48');patch.addColorStop(1,earth+'00');
    ctx.fillStyle=patch;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  // 路旁的薄葉留一點迎光邊。背陽溼地的苔斑較圓，松針則短而細。
  for(let i=0;i<21;i++){
    const t=(k:number)=>sample(seed,i,810+k);
    const u=12+80*t(0), v=(i%3?12:-6)+8*(t(1)-.5)+3*Math.sin(u*.08+col);
    const w=1.5+3*t(2),h=w*(moss?.55:row===2?.14:.33), angle=t(3)-.5;
    ctx.fillStyle=moss?'#657338b8':t(4)<.4?'#795129c9':'#ac7c36bb';
    ctx.beginPath();ctx.ellipse(u,v,w,h,angle,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=moss?'#c2ca77a3':'#e5c174a3';
    ctx.fillRect(u-w*.7,v-h*.82,w,.8);
  }
  ctx.restore();
}
export function* mountForest(textures: Textures, litter?:HTMLImageElement): Generator<void> {
  if (textures.exists(ROOTS)) return;
  const canvas = document.createElement('canvas');
  // 六種地表橫排，和三欄林床對齊。圖格大小不變，少上傳 72 列空白。
  canvas.width = litter ? BW*3 : W*soils.length; canvas.height = top+(litter?BH*4:0);
  const ctx = canvas.getContext('2d')!;
  for (const [row, kind] of layers.entries()) for (const [col, surface] of soils.entries()) {
    paintContact(ctx, { x: (col+.5)*W, y: (row+.5)*H, width: ROOT, kind, surface, seed: col+row });
    yield;
  }
  // 一次畫一列，十二格的素材四邊保留取樣空隙。用原圖的蕨葉、枯枝與苔石接回樹根。
  if(litter) for(let row=0;row<4;row++){
    for(let col=0;col<3;col++){
      const x=col*BW,y=top+row*BH;
      forestMat(ctx,x,y,row,col);
      ctx.drawImage(litter,col*256,row*128+(row===1?8:0),256,row===1?120:128,x+2,y+2,BW-4,BH-4);
      // 落葉也在樹根底下。腳點以下只剩四分之一格，收窄到外緣仍留兩像素。
      paintContact(ctx,{x:x+BW*.5,y:y+BH*.75,width:BW*.41,kind:'tree',surface:row===3?'wet':'soil',seed:col+row,strength:.74});
    }
    yield;
  }
  // 換場中途直接讀檔時，另一個場景可能已經備好這一張。
  if (textures.exists(ROOTS)) return;
  fixedCanvas(textures, ROOTS, canvas);
  const atlas = textures.get(ROOTS);
  if(litter)for(let row=0;row<4;row++)for(let col=0;col<3;col++)
    atlas.add('bed/'+row+'/'+col,0,col*BW,top+row*BH,BW,BH);
  for (const [row, kind] of layers.entries()) for (const [col, surface] of soils.entries())
    atlas.add(kind + '/' + surface, 0, col*W, row*H, W, H);
}
export function forestFoot(scene: Phaser.Scene, x: number, y: number, width: number, kind: Kind, surface: Exclude<Surface,'wood'>, flip: boolean,
    bed?:{row:number;col:number;span:number;fall?:number;tilt?:number}) {
  if(bed){
    const name='bed/'+bed.row+'/'+bed.col;
    if(scene.textures.get(ROOTS).has(name))
      return scene.add.image(x,y,ROOTS,name).setOrigin(.5,.75).setScale(bed.span/BW)
        .setFlipX(bed.fall?bed.fall<0:flip).setRotation(bed.tilt??0).setDepth(-5);
  }
  return scene.add.image(x, y, ROOTS, kind + '/' + surface).setScale(width / ROOT).setFlipX(flip).setDepth(-5);
}
