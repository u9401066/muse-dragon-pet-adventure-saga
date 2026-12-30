import type { Zone } from '../../../src/content/schema.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import { vergeOf } from '../../maps/turns/shoulder.ts';
import { edgesOf, towns } from '../millstone/scenery.ts';
import { SKYLINE } from '../horizon/bounds.ts';
import { plotsOf, yardsOf } from '../streets/index.ts';

type Wash = (x: number, y: number, a: number, b: number, color: string) => void;
type Stamp = (key: string, x: number, y: number, width: number, foot: number, flip: boolean, col?:number, row?:number) => void;

/** 延伸鏡頭邊界，保持原有道路、水面和出口寬度。只在烘製地面時呼叫。 */
export function fringe(g: CanvasRenderingContext2D, zone: Zone, north: number, south: number, wash: Wash, stamp: Stamp, side=0) {
  const art = towns[zone.id];
  if (!art) return;
  const { rows } = zone, w = rows[0]!.length, h = rows.length;
  const snowy = zone.ground === 'snow', harbour = zone.water === 'sea';
  const at = (c: number, r: number) => rows[Math.max(0, Math.min(h-1, r))]![c] ?? '';
  const road = (t: string) => t === '=' || t === ':' || t === 'B';
  const edges = edgesOf(zone).filter(k => k !== 'lily');
  let seed = 183 + w * h;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (ids: string[]) => ids[Math.floor(rnd()*ids.length)]!;
  const limit = vergeOf(zone);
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
      wash(x+31,y+20,86,45,snowy?'#7f93b52e':'#1d291b4c');
      // 樹石之間露出矮蕨與岩層，地面遮色留薄，避免山腳形成整條暗帶。
      if (r >= 0 && r < h && !road(at(c,r-1)) && at(c,r-1) !== '.' && (c*3+r*5)%7 < 4) {
        const bed = snowy ? art.ledges?.at(-1) : edges[(c+r)%edges.length];
        if (bed) stamp(bed,x-5,y+11,snowy ? 41 : 21+(r+c)%14,.94,!!((r+c)%2),c,r);
      }
      continue;
    }
    if (t !== '.' && t !== '=') continue;
    if (rnd() < .25) wash(x, y, 68+rnd()*40, 25+rnd()*28, snowy?'#65749132':t==='.'?'#405a205e':'#7d482a36');
    if (t !== '.' || busy.has(c+','+r)) continue;
    const cap = r < 0 || r >= h ? 40 : limit(c, r);
    if (!cap) continue;
    const edge = Math.min(c,w-1-c,r,h-1-r);
    const rock = [at(c-1,r),at(c+1,r),at(c,r-1),at(c,r+1)].some(v=>v==='#'||v==='T');
    const shoulder = road(at(c-1,r)) ? -1 : road(at(c+1,r)) ? 1 : 0;
    if (!rock && edge >= 4 && !shoulder) continue;
    if (rnd() > (edge < 1 ? .88 : rock ? .62 : .29)) continue;
    const px = x + shoulder*7 + rnd()*10-5, py = y+9+rnd()*10;
    wash(px,py,38,18,snowy?'#6c80a836':'#2b3b19a6');
    if (edges.length) stamp(pick(edges),px,py,Math.min(cap,17+rnd()*(snowy?8:19)),.94,rnd()<.5);
    if (cap > 17 && !snowy && rock && edges.length) stamp(pick(edges),px+15,py+5,14+rnd()*10,.94,rnd()<.5);
    for (let i=0; i<20; i++) {
      const u=px+rnd()*38-19, v=py+rnd()*16-7;
      g.fillStyle = snowy ? '#60708577' : '#3a3010a8';
      g.beginPath(); g.ellipse(u,v,1.8,.85,rnd()*2,0,2*Math.PI); g.fill();
      g.fillStyle = snowy ? '#fcfdffec' : i%3 ? '#dfb85aab' : '#e0df87cc';
      g.fillRect(u-1,v-1,1.6,.8);
    }
  }

  // 蓋了背景房屋的格子不長樹；房子前面兩列只留矮草，免得樹梢被牆腳切斷。
  const plots = plotsOf(zone.id), yards = yardsOf(zone.id);
  // 以原圖的出入口、河道和崖線往外續畫。錯開林層，讓樹梢跨過原本的硬邊。
  const cold = zone.water === 'mist';
  // 雪地走進樹林，影子是淡淡的藍，不是黑的
  const dark = snowy ? '#8296b6' : harbour ? '#0b3441' : '#122615';
  for (let r=-north; r<h+south+2; r++) for (let c=-side; c<w+side; c++) {
    const flank = c<0 || c>=w;
    if (!flank && r>=0 && r<h) continue;
    const col = Math.max(0,Math.min(w-1,c));
    const t = at(col,r), x = (c+.5)*T, y = (r+.5)*T;
    if (t==='~') {
      if (cold) {
        wash(x+12,y+9,84,59,'#f9fafd9b');
        wash(x-8,y-11,66,38,'#859aba75');
      } else {
        wash(x,y,65,51,harbour?'#1251699e':'#20666587');
        if (harbour) for(let i=0;i<4;i++) {
          const u=x+rnd()*46-23,v=y+rnd()*42-21;
          g.strokeStyle='#e0f8ee70';
          g.beginPath(); g.moveTo(u,v); g.quadraticCurveTo(u+7,v-3,u+18,v); g.stroke();
        }
      }
      continue;
    }
    if (road(t)) continue;
    const shoulder = flank ? road(at(col,r-1)) || road(at(col,r+1)) : road(at(c-1,r)) || road(at(c+1,r));
    const near = (flank && (c===-1 || c===w)) || r===h || r===h+1;
    const px=x+(rnd()-.5)*23, py=y+8+rnd()*24;
    if (t==='.' && shoulder) continue;
    wash(px,py,73,59,snowy?(r+c&1?'#e6edf57a':'#8fa3c23a'):'#152c17cf');
    const stone = t==='#' && art.rock && rnd()<.46;
    const key = stone ? (art.ledges && rnd()<.75 ? pick(art.ledges) : art.rock!) : pick(art.trees);
    // 高樹錯開，樹下穿插蕨類和矮石。維持原本抽樣順序，不挪動其他路肩植栽。
    const size=shoulder ? 38+rnd()*14 : near && !flank ? 44+rnd()*25 : 67+rnd()*48;
    const under = !stone && !shoulder && (Math.abs(c*31+r*13) % 7 < 2);
    const low = snowy ? art.ledges?.[0] : edges[0];
    const span = key === 'taiwania' && !flank ? size*.8 : size;
    const flip=rnd()<.5, foot=r<0?Math.min(py,0):py, yard=yards.has(c+','+r);
    // 靠近遠山落腳處的樹矮一點，樹梢才不會被山腳的林帶蓋住。
    const room=r<0 && r>=-SKYLINE ? foot+SKYLINE*T+30 : Infinity;
    if (plots.has(c+','+r)) { if (edges.length && rnd()<.51) { pick(edges); rnd(); rnd(); } continue; }
    if (yard && low) stamp(low,px,py,snowy ? 36 : 22+(c*7+r*3&7),.96,flip,c,r);
    else stamp(under && low ? low : key,px,foot,Math.min(room/1.3,under && low ? (snowy ? 58 : 34) : span),.96,flip,c,r);
    if (edges.length && rnd()<.51) stamp(pick(edges),px+17,py+3,20+rnd()*18,.94,rnd()<.5);
  }
  // 以連續的陰影收邊，不在四角疊上直角圖框。
  const left=-side*T, right=(w+side)*T, top=-north*T, bottom=(h+south)*T;
  for (const [x,y,u,v] of [[left-24,0,46,0],[right+24,0,w*T-46,0],[0,top,0,32],[0,bottom,0,h*T-26]] as const) {
    const grad = g.createLinearGradient(x,y,u,v);
    grad.addColorStop(0,dark+(snowy?'7a':'9c')); grad.addColorStop(1,dark+'00');
    g.fillStyle=grad; g.fillRect(left,top,right-left,bottom-top);
  }
}
