import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { towns } from '../millstone/scenery.ts';

type Wash = (x: number, y: number, a: number, b: number, color: string) => void;
type Stamp = (key: string, x: number, y: number, width: number, foot: number, flip: boolean) => void;

/** 延伸鏡頭邊界，保持原有道路、水面和出口寬度。只在烘製地面時呼叫。 */
export function fringe(g: CanvasRenderingContext2D, zone: Zone, north: number, south: number, wash: Wash, stamp: Stamp) {
  const art = towns[zone.id];
  if (!art) return;
  const { rows } = zone, w = rows[0]!.length, h = rows.length;
  const snowy = zone.ground === 'snow', harbour = zone.water === 'sea';
  const at = (c: number, r: number) => rows[Math.max(0, Math.min(h-1, r))]![c] ?? '';
  const road = (t: string) => t === '=' || t === ':' || t === 'B';
  const edges = art.edges.filter(k => k !== 'lily');
  let seed = 183 + w * h;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (ids: string[]) => ids[Math.floor(rnd()*ids.length)]!;
  const busy = new Set(zone.objects.map(o => o.at.join(',')));
  for (const {at} of zone.exits ?? []) busy.add(at.join(','));
  busy.add(zone.spawn.join(','));

  // 坡地有深淺不同的斑塊。迎光面保留原有底色，樹下向右落陰。
  for (let r = -north; r < h + south; r++) for (let c = 0; c < w; c++) {
    const t = at(c,r), x = (c+.5)*T, y = (r+.5)*T;
    if (t === '~') {
      if (harbour && r >= h) wash(x, y, 51, 48, '#15516a9e');
      continue;
    }
    if (t === '#' || t === 'T' || t === 'H') {
      wash(x+31,y+20,86,45,snowy?'#27395a6b':'#1d291b70');
      continue;
    }
    if (t !== '.' && t !== '=') continue;
    if (rnd() < .25) wash(x, y, 68+rnd()*40, 25+rnd()*28, snowy?'#65749132':t==='.'?'#405a205e':'#7d482a36');
    if (t !== '.' || busy.has(c+','+r)) continue;
    const edge = Math.min(c,w-1-c,r,h-1-r);
    const rock = [at(c-1,r),at(c+1,r),at(c,r-1),at(c,r+1)].some(v=>v==='#'||v==='T');
    const shoulder = road(at(c-1,r)) ? -1 : road(at(c+1,r)) ? 1 : 0;
    if (!rock && edge >= 4 && !shoulder) continue;
    if (rnd() > (edge < 1 ? .88 : rock ? .62 : .29)) continue;
    const px = x + shoulder*7 + rnd()*10-5, py = y+9+rnd()*10;
    wash(px,py,38,18,snowy?'#4a598c47':'#2b3b19a6');
    if (edges.length) stamp(pick(edges),px,py,17+rnd()*(snowy?8:19),.94,rnd()<.5);
    if (!snowy && rock && edges.length) stamp(pick(edges),px+15,py+5,14+rnd()*10,.94,rnd()<.5);
    for (let i=0; i<20; i++) {
      const u=px+rnd()*38-19, v=py+rnd()*16-7;
      g.fillStyle = snowy ? '#60708577' : '#3a3010a8';
      g.beginPath(); g.ellipse(u,v,1.8,.85,rnd()*2,0,2*Math.PI); g.fill();
      g.fillStyle = snowy ? '#fcfdffec' : i%3 ? '#dfb85aab' : '#e0df87cc';
      g.fillRect(u-1,v-1,1.6,.8);
    }
  }

  // 場外樹冠有的低、有的高。錯開相鄰樹種與岩塊，避開路心，在邊界收暗。
  for (const [first,end] of [[-north,0],[h,h+south]] as const) {
    if (end <= first) continue;
    g.save();
    // 南緣第一排保留整片樹冠。窄樹與路肩交錯，避免沿地圖邊界齊頭裁斷。
    const last = first < 0 ? end : end + 2;
    for (let r=first; r<last; r++) for (let c=0; c<w; c++) {
      const t = at(c,r), nextToRoad = road(at(c-1,r)) || road(at(c+1,r));
      if (road(t) || t==='~') continue;
      if (t==='.' && rnd() < (nextToRoad ? .95 : .29)) continue;
      const x=(c+.5)*T + (rnd()-.5)*19, y=(r+.88)*T+rnd()*24;
      const rock = t==='#' && art.rock && rnd()<.66;
      const key = rock ? art.rock! : pick(art.trees);
      const near = r === h || r === h+1;
      const size = near ? 46 + rnd()*26 : (nextToRoad ? 57 : rock ? 91 : 78) + rnd()*(nextToRoad ? 21 : 55);
      if (r<0) wash(x,y,71,58,snowy?'#65728ab0':'#1f371bd4');
      stamp(key,x,first<0?Math.min(y,-1):y,size,.96,rnd()<.5);
    }
    const grad = g.createLinearGradient(0,first*T,0,end*T);
    const dark = harbour && first>0 ? '#0929379c' : snowy?'#1c2a5080':'#13231080';
    grad.addColorStop(0,first<0?dark:'transparent');
    grad.addColorStop(1,first<0?'transparent':dark);
    g.fillStyle = grad; g.fillRect(0,first*T,w*T,(end-first)*T);
    g.restore();
  }
}
