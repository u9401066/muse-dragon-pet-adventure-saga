/** 固定物件與地表相接的薄層，隨地磚烘焙。座標是底邊中心，寬度量樹根、牆腳或橋端。
 * 地形投影、遠距陰影和碰撞仍由各場景負責。跨磚須傳相同的世界種子，不用磚內座標取亂數。 */
export type Surface = 'grass' | 'sand' | 'stone' | 'snow' | 'wood' | 'soil' | 'wet';
export type ContactKind = 'tree' | 'stone' | 'house' | 'prop' | 'bank' | 'grass';
export type Foot = { x: number; y: number; width: number; kind: ContactKind; surface: Surface; seed?: number; strength?: number };
/** 本色、受光細節、暗部與縫隙。石板與木地板沒有草和泥，積雪保留冷色反光。 */
const palette: Record<Surface, readonly [string, string, string, string]> = {
  grass: ['#74612e', '#dac673', '#454827', '#241d13'],
  sand:  ['#bf935b', '#ffe1a3', '#916537', '#472b1a'],
  stone: ['#87705b', '#ddc59a', '#5f5246', '#241e1a'],
  snow:  ['#9cb4c4', '#fffef5', '#7285a2', '#293547'],
  wood:  ['#94643e', '#eab878', '#694025', '#27180f'],
  soil:  ['#936639', '#ebba77', '#6a4828', '#2b1d10'],
  wet:   ['#65553b', '#d5d6ac', '#3f4934', '#1e231c'],
};

// 預繪的小片沿地面壓扁。寬 1.68 倍、高 .56 倍，最外圍留透明邊供相鄰圖塊裁切。
const W = 192, H = 64, MAX = 48;
const stamps = new Map<string, HTMLCanvasElement>();
function make(doc: Document, kind: ContactKind, surface: Surface, variant: number) {
  const tile = doc.createElement('canvas');
  tile.width = W; tile.height = H;
  const g = tile.getContext('2d')!;
  const [dust, light, dark, shade] = palette[surface];
  const wall = kind === 'house' || kind === 'bank', hard = surface === 'stone' || surface === 'wood';
  const ground = surface === 'grass' || surface === 'soil' || surface === 'wet';
  const foliage = kind === 'grass', tree = kind === 'tree';
  let state = 181 + variant * 37 + kind.charCodeAt(0) * 113;
  const roll = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  g.translate(W / 2, H / 2);
  const wash = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, color); fade.addColorStop(.45, color + '8a'); fade.addColorStop(1, color + '00');
    g.fillStyle = fade; g.globalAlpha = alpha; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  // 覆土外緣左右不對稱，避免每棵樹腳下一圈等寬的深色光暈。
  if (!hard) for (let i = 0; i < 7; i++) {
    wash((i - 3) * 17, roll() * 9 - 3, 24 + 13 * roll(), 8 + roll() * (wall ? 4 : 12), roll() < .58 ? dust : dark, .17 + roll() * .14);
  }
  // 接地寬在這張小圖裡約 114 像素。地面吃不到的天光在腳邊最深，
  // 往外很快變淡。只做下方的遮光，隨日照轉動的長影交給場景。
  const cool = surface === 'snow' ? '#425475' : ground ? '#162524' : '#282329';
  if (wall) {
    // 門檻下留連續的細縫，橋臺兩端和石牆轉角各自壓住地面。
    wash(0, 2, 91, 15, cool, .43);
    for (const side of [-1, 1]) {
      wash(side * 44, 1, 31, 11, shade, .48);
      wash(side * 26, 0, 40, 4, shade, .77);
      if (kind === 'bank') wash(side * 50, 2, 13, 8, cool, .43);
    }
  } else {
    // 縫隙間露出細根、石塊與土粒，草葉篩進來的天光較多。
    wash(0, 2, 84, foliage ? 14 : 21, cool, foliage ? .23 : .46);
    wash(0, -1, 64, tree ? 13 : 9, shade, foliage ? .33 : .62);
    for (let i = -2; i <= 2; i++) {
      const x = i * 21 + (roll() - .5) * 9;
      wash(x, roll() * 5 - 2, 19 + roll() * 9, 4 + roll() * 5, shade, foliage ? .34 : .59);
    }
  }
  // 樹根往兩側鑽入土層，岸地、石牆和碎石根部有小面積受光點。
  if (tree && !hard) for (let i = -1; i <= 1; i++) {
    const x = i * (39 + roll() * 13) + 11 * roll(), y = 8 + roll() * 9;
    wash(x * .78, y * .67, 22, 9, cool, .34);
    g.fillStyle = shade; g.globalAlpha = .24; g.beginPath();
    g.moveTo(i * 9 - 6, -2); g.quadraticCurveTo(x * .62, y * .35, x, y);
    g.quadraticCurveTo(x * .6 + 5, y * .23, i * 9 + 8, -3); g.fill();
  }
  const count = hard ? 9 : wall ? 34 : 23;
  for (let i = 0; i < count; i++) {
    const x = (roll() - .5) * 142;
    const spread = wall ? 9 : 19, y = 1 + roll() * spread * (1 - Math.abs(x) / 105);
    const r = .8 + roll() * (kind === 'bank' ? 3.9 : hard ? 1.6 : 2.9);
    g.globalAlpha = .18 + roll() * .32;
    g.fillStyle = dark; g.beginPath(); g.ellipse(x, y, r, r * .48, roll() - .5, 0, Math.PI * 2); g.fill();
    g.fillStyle = light; g.fillRect(x - r * .65, y - r * .56, r, r * .26);
    if (ground && (tree || foliage || kind === 'stone' || kind === 'bank') && roll() < .32) {
      g.globalAlpha = .45;
      g.fillStyle = roll() < .4 ? light : dark;
      g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + roll() * 9 - 5, y - 3 - roll() * 8); g.lineTo(x + 1, y); g.fill();
    }
  }
  return tile;
}

/** 一次 drawImage，不建立場景物件。色片共用，RGBA 上限 2.25 MiB，不隨地圖大小成長。 */
export function paintContact(ctx: CanvasRenderingContext2D, foot: Foot): void {
  const { x, y, width, kind, surface, seed = 0, strength = 1 } = foot;
  if (!(width > 0 && strength > 0) || !Number.isFinite(x + y + width)) return;
  const variant = Math.abs(Math.trunc(seed)) % 3, key = kind + '/' + surface + variant;
  let stamp = stamps.get(key);
  if (!stamp) {
    const doc = ctx.canvas?.ownerDocument ?? (typeof document !== 'undefined' ? document : undefined);
    if (!doc) return;
    if (stamps.size >= MAX) stamps.delete(stamps.keys().next().value!);
    stamps.set(key, stamp = make(doc, kind, surface, variant));
  }
  const a = ctx.globalAlpha, h = Math.min(width * .56, kind === 'house' ? 64 : 96);
  ctx.globalAlpha = a * Math.min(1, strength);
  ctx.drawImage(stamp, x - width * .84, y - h / 2, width * 1.68, h);
  ctx.globalAlpha = a;
}
