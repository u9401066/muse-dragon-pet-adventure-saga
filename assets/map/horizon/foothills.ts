import { stampTree } from './grove.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { partKey, swatch } from '../../../src/ui/world/board.ts';
import { outcrop, outskirts } from './terrain.ts';
import { edgesOf, townKey, towns } from '../millstone/scenery.ts';
import { scaledTree, streetRoot } from '../millstone/contact.ts';
import { frosted, frosty } from '../verge/frost.ts';
import { cleared } from '../streets/index.ts';
import { BED, SIDE, SKYLINE } from './bounds.ts';

/** 中景的視差以地圖中央為基準。北側出口左右留一段固定的空隙，
 * 即使在鏡頭最左或最右的位置，樹冠仍然不會跨過出城的路。 */
export const RISE = 106, DRIFT = 38;
const apron = SIDE * TILE + DRIFT;
export const traverse = (centre: number, width: number, still: boolean) =>
  -apron + (still ? 0 : Math.max(-DRIFT, Math.min(DRIFT, (centre - width / 2) * .26)));

export function ridgeWidth(zone: Zone) {
  return zone.rows[0]!.length * TILE + 2 * apron;
}

const landscapes = {
  everlight: {
    trees: ['camphor', 'cypress', 'rain-tree'], rocks: 'marble',
    roofs: ['home', 'bakery', 'candles'], fog: '#eed6ac',
    villages: [.09, .23, .61, .79, .96],
  },
  millstone: {
    trees: ['camphor', 'rain-tree', 'fern-tree'], rocks: 'marble',
    roofs: ['rose', 'vacant'], fog: '#f3e2b6', villages: [.07, .74],
  },
  'three-lamps-harbor': {
    trees: ['camphor', 'fern-tree'], rocks: 'basalt',
    roofs: ['fisher', 'quayinn'], fog: '#bcd9d5', villages: [.17, .84],
  },
};

export const onRoute = (id: string): id is keyof typeof landscapes => Object.hasOwn(landscapes, id);

/** 以本地物種接到遠山。雪線下露出岩層，海岬透出潮霧，山腰混著臺灣杉與闊葉林。 */
export function hillsOf(zone: Zone) {
  const art = towns[zone.id];
  if (!art || !/[T#]/.test(zone.rows[0]!)) return;
  if (onRoute(zone.id)) return landscapes[zone.id];
  const fog = zone.ground === 'snow' ? '#d6e4f2' : zone.water === 'sea' ? '#bcdbdf'
    : zone.water === 'mist' ? '#d2dbe8' : '#eddfb8';
  return { trees: art.trees, rocks: art.ledges?.[0] ?? art.rock, fog, villages: [], roofs: [] };
}

function picture(textures: Phaser.Textures.TextureManager, id: string, zone: Zone) {
  const key = townKey('town-' + id, zone.ground === 'snow');
  if (!textures.exists(key)) return;
  const img = textures.get(key).getSourceImage() as HTMLImageElement;
  return zone.ground === 'snow' && frosty(zone.id, id) ? frosted(img) : img;
}

// 全幅山稜共用座標，兩端不動。兩道起伏的斜率和至多 .49，因此任兩株的
// 水平間距維持原本的 .51 至 1.49 倍。前排樹和後排樹錯開，留下大小不同的林隙。
export function ridgeSpacing(zone:Zone,front:boolean){
  const span=ridgeWidth(zone), turn=2*Math.PI/span;
  let n=0;
  for(const ch of zone.id)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
  const phase=n%631*.01+(front ? 1.86 : 0);
  const wave=(length:number,strength:number,p:number)=>{
    const speed=turn*Math.max(1,Math.round(span/length)), origin=Math.sin(p);
    return (x:number)=>(Math.sin(speed*x+p)-origin)*strength/speed;
  };
  const slope=wave(337,.34,phase), hollow=wave(143,.15,2.63*phase);
  return (x:number)=>x+slope(x)+hollow(x);
}

type Stamp=(id:string,x:number,y:number,w:number,flip?:boolean)=>void;
// 實際畫圖和離線巡檢共用這個順序。山村在兩道林帶之間，霧只蓋住後面那道。
export function ridgeStamps(zone:Zone,palette:NonNullable<ReturnType<typeof hillsOf>>,draw:Stamp,mist:()=>void){
  const width=ridgeWidth(zone);
  const roofs = palette.roofs;
  let seed = 731;
  if (!onRoute(zone.id)) for (const ch of zone.id) seed = Math.imul(seed, 31) + ch.charCodeAt(0);
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const at = (x: number) => 68 + 12 * Math.sin(x / 82) + 7 * Math.cos(x / 47);
  const trees = palette.trees;
  const rear=ridgeSpacing(zone,false), front=ridgeSpacing(zone,true);
  for (let x = 0; x <= width; x += 14 + rnd() * 11) {
    const px=rear(x);
    draw(trees[Math.floor(rnd() * trees.length)]!, px, at(px), 19 + rnd() * 19, rnd() > .5);
  }
  for (const v of palette.villages) {
    const mid = apron + (width - 2 * apron) * v;
    for (let j = 0; j < (zone.id === 'everlight' ? 5 : 3); j++) {
      const x = mid + (j - 1) * 17;
      draw(roofs[j % roofs.length]!, x, at(x) + 6 + rnd() * 8, 22 + rnd() * 14);
    }
  }
  mist();
  for (let x = 0; x < width + 36; x += 24 + rnd() * 18) {
    if (palette.rocks && rnd() > .27) draw(palette.rocks, x, at(x) + 31, 53 + rnd() * 24, rnd() < .5);
    const px=front(x-13);
    draw(trees[Math.floor(rnd() * trees.length)]!, px, at(px+13) + 20 + rnd() * 12, 19 + rnd() * 30, rnd() > .5);
  }
}

/** 由遠而近畫背光的小聚落、稜線和靠近街道的樹梢。只用這座城已載入的原畫。
 * 整條山脊烘在一張窄帶，底端接地，既不延伸到場內，也不需要逐格重繪。 */
export function foothills(zone: Zone, textures: Phaser.Textures.TextureManager, dpr: number) {
  const canvas = document.createElement('canvas');
  const width = ridgeWidth(zone);
  // 林帶只是一條窄圖。直接從本地樹石按相機倍率畫，寬城保留 4096 的單張上限。
  const scale = Math.min(4096 / width, 2, Math.max(1.25, dpr));
  canvas.width = Math.ceil(scale * width);
  canvas.height = Math.ceil(scale * RISE);
  const g = canvas.getContext('2d')!;
  g.scale(scale, scale);
  g.imageSmoothingQuality = 'high';
  const palette = hillsOf(zone);
  if (!palette) return canvas;
  let mark=0;
  function draw(id: string, x: number, y: number, w: number, flip = false) {
    const site=mark++;
    const img = picture(textures, id, zone);
    if (!img) return;
    w = Math.min(w,(y - 2) * img.width / img.height);
    const h = w * img.height / img.width;
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    stampTree(g,img,w,h,1,id,zone.id,'ridge',site,0,scale);
    g.restore();
  }
  ridgeStamps(zone,palette,draw,()=>{
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = palette.fog + '59';
    g.fillRect(0, 0, width, RISE);
    g.globalCompositeOperation = 'source-over';
  });
  g.globalCompositeOperation = 'source-atop';
  const haze = g.createLinearGradient(0, 0, 0, RISE);
  haze.addColorStop(0, palette.fog + '52');
  haze.addColorStop(.63, palette.fog + '26');
  haze.addColorStop(1, zone.ground === 'snow' ? '#7d92b441' : '#1a342941');
  g.fillStyle = haze;
  g.fillRect(0, 0, width, RISE);
  g.globalCompositeOperation = 'destination-out';
  const blend = g.createLinearGradient(0, RISE - 34, 0, RISE);
  blend.addColorStop(0, '#0000');
  blend.addColorStop(1, '#000');
  g.fillStyle = blend;
  g.fillRect(0, 0, width, RISE);
  for (const gap of openings(zone.rows[0]!)) {
    const left = apron + gap.left, right = apron + gap.right;
    const mist = g.createLinearGradient(left - TILE, 0, right + TILE, 0);
    const feather = TILE / (right - left + 2 * TILE);
    mist.addColorStop(0, '#0000');
    mist.addColorStop(feather, '#000');
    mist.addColorStop(1 - feather, '#000');
    mist.addColorStop(1, '#0000');
    g.fillStyle = mist;
    g.fillRect(0, 0, width, RISE);
  }
  return canvas;
}

export function openings(row: string) {
  return [...row.matchAll(/[=:B~]+/g)].map(({ index, 0: run }) => ({
    left: index! * TILE - DRIFT, right: (index! + run.length) * TILE + DRIFT,
  }));
}

// 逐鎮量過晴天和積雪的投影，超出西、東、南界最多 71、134、46 像素。
// 多留兩個遮罩像素給取樣，保持四的倍數，分磚時與舊地面的像素對齊。
export const shadeBounds = (zone: Zone) => ({
  x: -80, y: 0, width: zone.rows[0]!.length*TILE + 80 + 144, height: zone.rows.length*TILE + 56,
});

/** 以幹根落腳線為斜影的原點。翻面只改水平軸，投影方向仍朝右下。 */
export function streetShadow(tree: ReturnType<typeof scaledTree>, height: number) {
  const dy = (streetRoot(tree.id)[3] - .96) * height;
  const lean = -.42, fall = -.19;
  return [tree.flip ? -1 : 1, 0, lean, fall, tree.x - lean*dy, tree.y + (1-fall)*dy] as const;
}

/** 午後斜光和屋脊投影同向。用四分之一解析度合併枝葉輪廓，
 * 林緣疏密跟著原本的樹形走，兩株樹的陰影相疊也不會變成黑塊。 */
export function canopyShade(g: CanvasRenderingContext2D, town: Zone, textures: Phaser.Textures.TextureManager) {
  const zone = cleared(town);
  const art = towns[zone.id];
  if (!art || !zone.rows.some(row => /[T#]/.test(row))) return;
  const {x,y,width:w,height:h} = shadeBounds(zone);
  const mask = document.createElement('canvas');
  mask.width = w / 4;
  mask.height = h / 4;
  const ink = mask.getContext('2d')!;
  ink.scale(.25, .25);
  ink.translate(-x, -y);
  for (const [r, row] of zone.rows.entries()) {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '#' && row[c] !== 'T') continue;
      const shape = outcrop(zone, c, r);
      if (!shape || !art.trees.some(id => id === shape.id)) continue;
      const src = picture(textures, shape.id, zone);
      if (!src) continue;
      const tree = scaledTree(zone, shape, src, 'street');
      const height = tree.width * src.height / src.width;
      ink.save();
      ink.transform(...streetShadow(tree,height));
      stampTree(ink,src,tree.width,height,.96,tree.id,zone.id,'street',c,r,.25);
      ink.restore();
    }
  }
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = zone.ground === 'snow' ? '#3a4d7038' : '#17231c50';
  ink.fillRect(x, y, w, h);
  g.save();
  g.imageSmoothingEnabled = true;
  g.drawImage(mask, x, y, w, h);
  g.restore();
}

/** 只接上真實道路，河面和雲海保留開口。岔路旅店的兩個北口各有一段。 */
export function passes(zone: Zone) {
  return [...zone.rows[0]!.matchAll(/[=:B]+/g)].map(m => (m.index! + m[0].length / 2) * TILE);
}

export function passStamps(zone:Zone,centre:number,width:number,stamp:Stamp,road:(harbour:boolean,bend:number)=>void){
  const art = towns[zone.id]!, harbour = zone.id === 'three-lamps-harbor';
  const rock = art.ledges?.[0] ?? art.rock ?? art.trees[0]!;
  const bank = edgesOf(zone).find(k => k !== 'lily')!;
  const bend = harbour || centre < width / 2 ? 1 : -1;
  if (harbour) {
    stamp('basalt', -42, -14, 103);
    stamp('basalt', 46, -14, 97, true);
    stamp('tideline', 0, -38, 151);
  } else {
    stamp(rock, -56, -23, 101);
    stamp(rock, 54, -19, 91, true);
  }
  road(harbour,bend);
  if (harbour) {
    stamp('camphor', 24, -41, 28);
    stamp('fern', 35, -39, 18);
    stamp('camphor', -25, -32, 42);
    stamp('fisher', -12, -20, 43);
    stamp('quayinn', 58, -27, 49);
    stamp('fern-tree', 72, -12, 32);
    stamp('basalt', -66, -8, 89);
    stamp('basalt', 68, -9, 79, true);
    stamp('reed', -39, -16, 20);
    stamp('fern', 47, -16, 20);
  } else {
    // 先讓坡頂的林叢遮住道路遠端，近處以當地岩塊、蕨類與蘆葦收路肩。
    stamp(rock, bend*50, -52, 36);
    stamp(art.trees[0]!, bend*49, -53, 33);
    stamp(art.trees.at(-1)!, -bend*7, -43, 46, true);
    stamp(rock, -bend*42, -17, 65);
    stamp(art.trees[0]!, -bend*62, -22, 64);
    stamp(art.trees.at(-1)!, bend*70, -25, 56, true);
    stamp(rock, bend*67, -10, 60, true);
    stamp(bank, bend*44, -30, 20);
    stamp(bank, -bend*34, -13, 27, true);
  }
}

/** 從地面取路與路肩共三格，往上收窄轉入屋後或山坳。跟街道對齊，不隨遠山移動。 */
export const SPUR = 240, PASS = 94;
export function headland(textures: Phaser.Textures.TextureManager, zone: Zone, centre: number, width: number) {
  const el = document.createElement('canvas');
  el.width = SPUR * 2;
  el.height = PASS * 2;
  const g = el.getContext('2d')!;
  g.scale(2, 2);
  g.imageSmoothingQuality = 'high';
  g.translate(SPUR / 2, PASS);
  let mark=0;
  const stamp = (id: string, x: number, y: number, w: number, flip = false) => {
    const site=mark++;
    const img = picture(textures, id, zone);
    if (!img) return;
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    w = Math.min(w,(PASS + y - 2) * img.width / img.height);
    const h = w * img.height / img.width;
    stampTree(g,img,w,h,1,id,zone.id,'pass',centre,site,2);
    g.restore();
  };
  passStamps(zone,centre,width,stamp,(harbour,bend)=>{
    const run = harbour ? 47 : 64;
    // 遠景腳邊往上取一段路面。地面切成幾塊，先抄成一小張再斜著收窄。
    const { scale: s, parts } = outskirts(zone), foot = (BED - SKYLINE) * TILE;
    const ground = swatch(parts, i => textures.get(partKey(zone.id, i)).getSourceImage() as HTMLCanvasElement,
      Math.round((centre + (SIDE - 1.5) * TILE) * s), Math.round((foot - run) * s), Math.round(TILE * 3 * s), Math.ceil((run + 1) * s));
    for (let i = 0; i < 2 * run; i++) {
      const t = i / (2 * run), w = TILE * 3 * (.13 + t * .87);
      const offset = bend * (harbour ? 27 : 44) * (1-t) ** 2;
      g.drawImage(ground, 0, i / 2 * s, ground.width, s, offset - w / 2, -run + i / 2, w, .5);
    }
    ground.width = 0;
  });
  const light = g.createLinearGradient(0, -PASS, 0, 0);
  const fog = hillsOf(zone)?.fog ?? '#d2ebe9';
  light.addColorStop(0, fog + 'a8');
  light.addColorStop(.65, fog + '1a');
  light.addColorStop(1, fog + '00');
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = light;
  g.fillRect(-SPUR / 2, -PASS, SPUR, PASS);
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, -PASS, 0, 0);
  fade.addColorStop(0, '#000');
  fade.addColorStop(.23, '#0000');
  fade.addColorStop(.72, '#0000');
  fade.addColorStop(1, '#000');
  g.fillStyle = fade;
  g.fillRect(-SPUR / 2, -PASS, SPUR, PASS);
  return el;
}
