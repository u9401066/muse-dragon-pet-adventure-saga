/** 巡路鎮民。量的是去掉透明邊後的畫面，長袍只動露出的靴子。 */
interface Fit {
  height: number; // 原畫可見像素，不含透明邊
  hem: number;    // 正背面擺動起點（身高比例）
  half: number;   // 側身站立時腳心距離的一半（像素）
  split: number;  // 側身左右腳分界（寬度比例）
  staff?: 'right' | 'middle';
}
const fit = (height: number, hem: number, half: number, split = .5, staff?: Fit['staff']): Fit =>
  ({ height, hem, half, split, ...(staff ? { staff } : {}) });
const cuts: Record<string,Fit> = {
  anno: fit(227,.62,43), apron: fit(203,.92,0), bess: fit(207,.92,30,.61),
  bill: fit(177,.67,28), 'braid-girl': fit(166,.9,24), bram: fit(161,.69,22),
  bruno: fit(225,.79,0,.5,'right'), cian: fit(229,.89,36), conrad: fit(212,.75,0),
  dorn: fit(230,.73,37), dorrie: fit(159,.67,25), dugan: fit(234,.77,34),
  ewan: fit(218,.78,0), ferryman: fit(218,.68,45,.5,'middle'), flax: fit(213,.66,0),
  glenn: fit(227,.87,37,.57), indigo: fit(207,.71,0), marin: fit(211,.92,31,.57),
  mira: fit(173,.72,26), molly: fit(206,.92,32,.58), nisha: fit(173,.78,25),
  ochre: fit(163,.9,0), pip: fit(168,.71,26), rose: fit(205,.91,34),
  ruben: fit(219,.77,34), shepherd: fit(205,.92,31,.54), shipwright: fit(211,.77,37),
};
const folk = new Map(Object.entries(cuts).map(([id, value]) => ['npc-' + id, value]));
export const fitOf = (body: string) => folk.get(body);
export const STEPS = 12;
// 前半週期右腳著地，腳掌相對身體等速往後。左腳在空中，下一步交換。
export function phase(frame: number) {
  const t = (frame % (STEPS / 2)) / (STEPS / 2);
  const lift = Math.sin(t * Math.PI);
  return { t, lift, right: frame < STEPS / 2, plant: 1 - 2*t };
}
function reach(c: Fit) {
  // 靴子重疊的原畫依露出腿長限制步幅，避免長裙下伸出整條腿。
  return c.half || c.height * (c.hem >= .88 ? .092 : .134);
}
export function cycle(c: Fit, scale: number, horizontal: boolean) {
  return (horizontal ? 4*reach(c) : c.height * (c.hem >= .88 ? .46 : .55)) * scale;
}
export function advance(turns: number, distance: number, body: string, scale: number, dx: number, dy: number) {
  const c = fitOf(body);
  const length = c ? cycle(c, scale, Math.abs(dx) > Math.abs(dy)*.9) : 46;
  return (turns + distance / length) % 1;
}
export function footFrame(body: string, turns: number) {
  const count = fitOf(body) ? STEPS : 8;
  return Math.round(turns * count) % count;
}
type Box = { x: number; y: number; w: number; h: number };
/** 只在第一次用到這個方向時畫到共用圖集。鞋底落地時固定在原來的基線。
 * 側身原畫有的已跨步，有的兩腳重疊。後者從同一隻鞋分出遠腳。
 * 船槳和手杖另保留中央或外側的原畫，不跟著鞋子掃動。 */
export function paint(g: CanvasRenderingContext2D, src: CanvasImageSource, b: Box, c: Fit,
                      side: boolean, back: boolean, frame: number, quiet = false) {
  const { t, lift, right, plant } = phase(frame);
  const { w,h } = b, cut = Math.round(h*c.hem), boot = h-cut;
  const sway = quiet || side ? 0 : Math.sin(frame*2*Math.PI/STEPS)*h*.013;
  const bob = quiet ? 0 : h * .012 * lift;
  const span = reach(c), mid = Math.round(w*(side ? c.split : .5));
  const left = side && c.staff==='middle' ? Math.round(w*.39) : mid;
  const end = side && c.staff==='right' ? Math.round(w*.85) : w;
  const start = side && c.staff==='middle' ? Math.round(w*.54) : mid;
  const liftBy = Math.min(boot*.39, h*.047)*lift;
  function foot(front: boolean, raised: boolean, shift: number) {
    const full = side && !c.half;
    const x = full || !front ? 0 : start;
    const width = (full || front ? end : left) - x;
    // 正背面把支撐腳從靠鏡頭那端慢慢收到身後，避免兩腳平貼原圖滑動。
    // 轉折時前後腳交換，長裙限制鞋尖露出的範圍。
    const depth = side ? 0 : (back ? -1 : 1)*plant*Math.min(boot*.15,h*.044);
    const amount = raised ? liftBy + depth : -depth;
    // 長裙只露鞋尖，不能把鞋子當小腿斜推。讓鞋口在裙襬下平移。
    const slide = side && c.hem >= .87 ? shift*.94 : 0;
    const sx = (shift-slide-sway)/boot, sy = 1-amount/boot;
    g.save();
    // 留一小段接縫藏在衣襬底下，靴子最高點跟著身體移動。
    g.transform(1,0,sx,sy,sway+slide-sx*cut,cut*(1-sy));
    if (side && front !== right) g.globalAlpha = .92;
    g.drawImage(src,b.x+x,b.y+cut-1,width,boot+1,x,cut-1,width,boot+1);
    g.restore();
  }
  if (side) {
    // 原畫的前腳與後腳在交會時換用另一隻鞋；支撐腳的世界座標不變。
    const cross = t >= .5;
    const push = span*Math.abs(plant)-c.half;
    const rear = () => foot(false,!cross,-push);
    const fore = () => foot(true,cross,push);
    if (right !== cross) { rear(); fore(); } else { fore(); rear(); }
    const strip = (x: number,width: number) => g.drawImage(src,b.x+x,b.y+cut-1,width,boot+1,x,cut-1,width,boot+1);
    if (left<start) strip(left,start-left);
    if (end<w) strip(end,w-end);
  } else {
    const up = right !== back;
    foot(false, up, up ? -sway*.5 : 0);
    foot(true, !up, up ? 0 : -sway*.5);
  }
  g.drawImage(src,b.x,b.y,w,cut, sway,-bob,w,cut+bob);
}
