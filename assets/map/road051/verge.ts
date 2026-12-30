import { spans } from '../../../src/engine/bridges.ts';
import type { LandUse } from './land-use.ts';
import { roped } from '../../../src/engine/laid.ts';
import { snowCover } from '../../../src/engine/landform/snow.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { HALF, SCALE as S, sample, type Lines, type Realm } from '../../../src/engine/realm.ts';
import type { Term } from '../../../src/engine/weather.ts';
import type { Art, Growth } from '../../../src/ui/world/land.ts';
import { forestBelt } from '../../maps/turns/stand.ts';
import { crossingLayers } from '../crossings070/layer.ts';
import { sun } from '../daylight/sun.ts';
import { lyingOn } from '../daylight/weather.ts';
import { storyBend } from './bends.ts';
import { habitatMix } from './mix.ts';
import { relicsOf, sitesOf, walkOf } from './observations.ts';
import { driftAt, pickHerb } from './transition.ts';

export type SamplePoint = { x: number; y: number; nx: number; ny: number; n: number };
export interface Verge {
  X: number; Y: number; tile: number; art: Art;
  road: Lines; trail: Lines; white: Term; use: LandUse;
}
type Clump = Growth & { frame?: number };
const { abs, hypot, min, max, floor } = Math;
const smooth = (t:number) => t*t*(3-2*t);
function surroundings(r: Realm, { X, Y, tile, road, trail, use }: Verge) {
  const {near,byDitch,nearMarker,clearOfTrees,farms,places,pools,wild,shore}=use;
  const sites = places.filter(q => near(q.site.x,q.site.y,480) && r.spots.includes(q.spot))
    .map(q => ({spot:q.spot,site:q.site,path:storyBend(r,q)}));
  const marks = [...sitesOf(r), ...walkOf(r).stops].map(s => s.mark);
  marks.push(...relicsOf(r).map(s => s.at), ...r.barriers.map(s => s.at));
  const local = marks.filter(([u,v]) => near(u*S,v*S,150));
  const works = crossingLayers.get(r);
  const clear = works?.clearance(X-64,Y-64,tile+128);
  const bridges = works ? [] : spans(r).filter(b => near(b.x,b.y,b.span/2+180));

  // 以整張透明圖的外接圓擋掉岔路、回頭彎與水面。車轍最外側在路心 28 像素內。
  function fits(x: number, y: number, radius: number, creep: number, key: string) {
    const u = x/S, v = y/S, room = radius/S;
    if (!near(x,y,radius+3) || byDitch(x,y) || nearMarker(u,v)) return false;
    if (road.near(u,v,HALF.road+(radius-creep)/S) ||
        trail.near(u,v,HALF.trail+(radius-min(6,creep))/S)) return false;
    if (!r.dryLand(u,v,room) || inCreek(u,v,room) || roped(r.barriers,u,v)) return false;
    if (clearOfTrees && !clearOfTrees(x,y,2*radius,key)) return false;
    if (clear && !clear({x,y:y+radius,w:radius*2.5,h:max(35,radius*2)})) return false;
    if (bridges.some(b => abs((x-b.x)*b.c+(y-b.y)*b.s)<b.span/2+radius+12 &&
        abs((y-b.y)*b.c-(x-b.x)*b.s)<86+radius)) return false;
    if (local.some(([a,b]) => hypot(x-a*S,y-b*S)<46+radius)) return false;
    if (pools.some(p => (p.x-x)**2+(p.y-y)**2 < (radius+p.radius+4)**2)) return false;
    for (const { spot, site, path } of sites) {
      if (hypot(x-spot.at[0]*S,y-spot.at[1]*S)<31+radius ||
          (abs(x-site.x)<site.width/2+radius && y>site.y-site.width-radius && y<site.y+radius+5) ||
          path.some(p => (p.x-x)**2+(p.y-y)**2 < (radius+p.radius+2)**2)) return false;
    }
    return !farms.some(p => abs(p.x-x)<p.rx+radius+12 && abs(p.y-y)<p.ry+radius+20);
  }
  return { wild, shore, fits };
}

/** 每十像素的全路取樣同時供車轍和草石使用。地磚烘好後不留立牌、碰撞或逐幀工作。 */
export function vergePlants(r: Realm, view: Verge, roads: SamplePoint[], trails: SamplePoint[]) {
  const out: Clump[] = [];
  if (!roads.length && !trails.length) return out;
  const { wild, shore, fits } = surroundings(r,view);
  for (const small of [false,true]) {
    const half = (small ? HALF.trail : HALF.road)*S;
    for (const {x,y,n,nx,ny} of small ? trails : roads) {
      // 兩側錯開取樣。沿路每百像素取一個保水樣點，在兩點間平滑過渡。
      const side = n%2 ? -1 : 1, t = (k: number) => sample(n,side,(small ? 9270 : 9230)+k);
      const a = x+side*nx*(half+17), b = y+side*ny*(half+17);
      const open = wild(a,b);
      if (!open) continue;
      const center = (n-4.5)/10, i = floor(center), blend = smooth(center-i);
      const moisture = (1-blend)*sample(i,side,9251)+blend*sample(i+1,side,9251);
      const belt = forestBelt(a,b), patch = .64*moisture+.36*belt;
      // 城門和田埂內部維持淨空。才離開田界的地方先長一段短草，離城遠才有高芒。
      const fringe = smooth(min(1,open*4));
      if (t(0) >= (.28+.87*patch)*(.68+.32*open)*fringe*(small ? 1.2 : 1)) continue;
      const u = a/S, v = b/S;
      if (!r.dryLand(u,v,.1) || inCreek(u,v,.1)) continue;
      // 先按夏天的地貌決定長草、露岩的位置，再讓當季積雪蓋住。若直接拿冬天的植被
      // 機率抽籤，被雪埋住的每叢草都會變成一顆石頭，剛好沿取樣線排成一列。
      const { plants, lush, weights, elevation, rain } = habitatMix(r,u,v,'summer');
      const snow = snowCover(u,v,elevation,view.white,lyingOn(sun,u,v));
      const sea = max(shore(a,b),weights.海岸,weights.沙丘);
      const wet = max(weights.河岸,weights.溼地,weights.溪谷);
      const stone = max(sea,wet*.72,weights.岩坡,weights.乾坡,weights.雪地);
      const shade = max(weights.森林,weights.霧林);
      const pebble = t(1)<.5 ? 'rock-a' : 'rock-b';
      // 雨水足的低地，背風的草叢裡也留得住落葉。海砂與林線以上只用原本的棲地權重。
      const damp = min(1,max(0,(rain-870)/600),max(0,(2400-elevation)/600))*(1-sea)*patch;
      const sum = plants.reed+plants.fern+plants.tea+plants.lily;
      const green = t(3)<(.36+.48*lush)*(1-.55*stone)*min(1,sum/.18);
      const drift = green ? driftAt(a,b) : 0;
      const herb = green ? pickHerb(view.art,plants,elevation,rain,wet,sea,belt,drift,t(2)) : undefined;
      const slip = (t(4)-.5)*17;
      const place = (key: string, height: number, gap: number, along: number, flip: boolean, frame?: number) => {
        const image = view.art[key];
        if (!image?.naturalWidth || !image.naturalHeight) return;
        const h = min(height,image.naturalHeight/2);
        if (snow>0) {
          // 草尖比地上的落葉晚埋，矮小的碎石最先被雪蓋住。
          const tip = frame!==undefined ? .1 : key==='reed' ? 1 : key.startsWith('rock-') ? .88 : .5;
          const exposed = min(1,h/13)*(.62+.38*t(height<13 ? 24 : 25));
          if (snow >= tip*exposed) return;
        }
        const w = h*(frame===undefined ? image.naturalWidth/image.naturalHeight : 2);
        const radius = hypot(w,h)/2;
        // 僅細葉和碎石能進入路緣。最遠的一片葉也須落在沿路取樣預留的 104 像素內。
        const creep = gap<0 ? (small ? 6 : 8) : 0;
        const d = half+radius+gap;
        if (hypot(d,along)+radius>100) return;
        const px = x+nx*side*d-ny*along, py = y+ny*side*d+nx*along;
        if (!fits(px,py,radius,creep,key)) return;
        const clump: Clump = {key,x:px,y:py+h/2,w,h,flip};
        if (frame!==undefined) clump.frame = frame;
        out.push(clump);
      };
      const litter = (.33+.47*max(shade,wet,damp))*(1-.72*sea)*min(1,max(0,(3400-elevation)/400));
      if (t(5)<litter && snow<.1) {
        const row = t(6)<wet ? 3 : t(7)<weights.冷杉林 ? 2 : t(8)<max(shade,damp) ? 0 : 1;
        place('ground-litter',14+t(9)*9,1+t(10)*6,slip,t(11)<.5,row*3+floor(t(12)*3));
      }
      const size = herb ? (herb==='tea' ? 20 : herb==='fern' ? 16 : 10)+t(13)*(7+6*open) : 7+t(13)*10;
      place(herb ?? pebble,size,2+15*t(14),slip,t(15)<.5);
      // 土邊只留碎石。靠草坡的一側用同一叢的適性另挑一株矮草，避免成對複製主株。
      if (t(16)<.42+.57*patch) {
        const edge = t(17)<(small ? .62 : .37);
        const key = !edge && herb && t(18)>.26+stone*.4 ?
          pickHerb(view.art,plants,elevation,rain,wet,sea,belt,drift,t(26),herb) ?? herb :
          t(19)<.5 ? 'rock-a' : 'rock-b';
        place(key,5+8*t(20),edge ? -1-(small ? 5 : 7)*t(21) : 1+8*t(21),slip+(t(22)<.5?-1:1)*(9+8*t(23)),t(15)>=.5);
      }
    }
  }
  return out.sort((a,b) => Number(b.frame!==undefined)-Number(a.frame!==undefined) || a.y-b.y);
}
