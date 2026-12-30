import { forestBelt, germination } from '../../../assets/maps/turns/stand.ts';
import { forestSoil, sourceHeight } from '../../../assets/maps/grounding/community.ts';
import { forestFloor, undergrowth } from '../../../assets/maps/grounding/understory.ts';
import { paintContact } from '../../../assets/maps/grounding/contact.ts';
import { rootOf } from '../../../assets/maps/grounding/forest.ts';
import { fieldScenery, relicsOf, walkOf } from '../../../assets/map/road051/observations.ts';
import { curvedLines } from '../../../assets/map/road051/bends.ts';
import { routeFlora } from '../../../assets/map/road051/flora.ts';
import { habitatMix, pickPlant } from '../../../assets/map/road051/mix.ts';
import { crossingLayers } from '../../../assets/map/crossings070/layer.ts';
import { lyingOn, pinsOn, skyAt, snowOn } from '../../../assets/map/daylight/weather.ts';
import { sedimentTile, soilBrush } from './substrate.ts';
import { schoolBeds, schoolRuns } from '../../engine/landform/school-wash.ts';
import { giants, trailClearing, clearOfTrees } from './exploration.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { foreshore, strand } from './foreshore.ts';
import { clearsYard, drawHinterland, hinterland, workYards } from './hinterland.ts';
import { paintShoals, shoals } from './shoals.ts';
import { paintBends } from './meander.ts';
import { outfall } from '../../engine/landform/channel.ts';
import { cascades, riverEdge } from './gorge.ts';
import { animalArt, animalAt, animalBand, roadsideAnimals, nearMarker } from './fauna.ts';
import { hillshade, escarpment, uphill, shelf, cleftRim } from './range.ts';
import { cleftEnds, northLookout, school, schoolGate } from '../../engine/landform/school.ts';
import { byDitch, fieldCorner } from './field-corner.ts';
import { habitatElevation, sedimentAt } from '../../engine/landform/ecology.ts';
import { snowTerm } from '../../engine/weather.ts';
import { buried, canopy, standForWinter, crownHeight, groundCover, snowCover, vegetationAt } from './vegetation.ts';
import { raft } from '../../engine/landform/cape-journey.ts';
import { reefs } from '../../engine/landform/reefs.ts';
import { paintIsland } from './island.ts';
import { onIsland } from '../../engine/landform/island.ts';
import { riparian } from './riparian.ts';
import { outletPath, outletHalf } from '../../engine/landform/outlet.ts';
import { shallows, mouth, paintTarn, sourceBanks } from './riverbed.ts';
import { paintBridgeBanks } from './bridge-banks.ts';
import { without } from '../../engine/laid.ts';
import { grownOver, paintBarriers, paintCulverts, paintOldRoads } from './old-roads.ts';
import { tributaries } from '../../engine/landform/tributaries.ts';
import { channels, creekHalf, feeders, inCreek } from '../../engine/landform/streams.ts';
import { reachAt } from '../../engine/landform/river.ts';
import { flush } from '../../../assets/runtime/slices.ts';
import { spans } from '../../../assets/map/kingdom048/segments.ts';
import { stationPaths } from '../../../assets/map/banks054/stations.ts';
import { showsPunt, stopGround } from '../../../assets/map/banks054/stops.ts';
import { storyGround } from '../../../assets/map/banks054/banks.ts';
import { cluster, hill, nearRoute } from '../../../assets/map/road051/bank.ts';
import { shoulders } from '../../../assets/map/road051/shoulder.ts';
import { nativeSpan } from '../../../assets/maps/turns/roadside.ts';
import { bridgeSites } from '../../engine/bridges.ts';
import { crowdedBy, halo, spaced } from '../../../assets/maps/turns/planting.ts';
/**
 * 王國的地面：依真實地形一塊一塊畫出來。筆法沿用 Codex 的長路（assets/maps/expedition/terrain.ts），
 * 五區的色調依位置慢慢交融，沒有接縫。只畫貼著地面的東西；會擋到人的樹石由 scatter 列出，交給場景依前後排好。
 */
import { cultivated, plotsAt, terraces } from '../../../assets/maps/route-land/fields.ts';
import { slopes, footing } from '../../../assets/maps/grounding/soil.ts';
import { court, jetty, type Entrance } from '../../../assets/maps/station-fit/court.ts';
import { HALF, sample, SCALE, Lines, type Pt, type Realm } from '../../engine/realm.ts';

import { LOOK, type Look } from './land-art.ts';

export type Art = Record<string, HTMLImageElement>;
export const TILE = 512;
const S = SCALE, PAD = 2, { abs, cos, floor, hypot, max, min, sin, PI } = Math;
type Paint = CanvasRenderingContext2D;

/** 附近的折線段，換算成像素；離這一塊太遠的不必描 */
function strokes(lines: Lines, X: number, Y: number, pad: number, closed = false, only?: number): Path2D {
  const p = new Path2D(), [l, t, r, b] = [(X - pad) / S, (Y - pad) / S, (X + TILE + pad) / S, (Y + TILE + pad) / S], inside = (q: Pt) => q[0] > l && q[0] < r && q[1] > t && q[1] < b;
  for (const line of lines.lines) {
    if (only !== undefined && line !== lines.lines[only]) continue;
    // 北徑一段可長過整塊地磚。兩端都在磚外也要畫穿過的線段。
    const crosses = (a: Pt, d: Pt) => !(a[0]<l && d[0]<l || a[0]>r && d[0]>r || a[1]<t && d[1]<t || a[1]>b && d[1]>b);
    let pen = false;
    for (let i = 0; i < line.length + (closed ? 1 : 0); i++) {
      const q = line[i % line.length]!, keep = inside(q) || (i > 0 && crosses(q,line[i - 1]!)) || (i + 1 < line.length && crosses(q,line[i + 1]!));
      if (!keep) { pen = false; continue; }
      if (pen) p.lineTo(q[0] * S, q[1] * S); else p.moveTo(q[0] * S, q[1] * S);
      pen = true;
    }
  }
  return p;
}
const outline = (lines: Lines): Path2D => { const p = new Path2D(); for (const l of lines.lines) { l.forEach((q, i) => (i ? p.lineTo(q[0] * S, q[1] * S) : p.moveTo(q[0] * S, q[1] * S))); p.closePath(); } return p; };

export interface Growth { key: string; x: number; y: number; w: number; h: number; flip: boolean; under?: true }

export class Ground {
  private shore: Path2D | null = null;
  private patterns = new Map<string, CanvasPattern>();
  private mask = document.createElement('canvas');
  private layer = document.createElement('canvas');
  readonly crossings: ReturnType<typeof bridgeSites>;
  readonly entries: Entrance[] = [];
  readonly docks: { x:number; y:number }[] = [];
  constructor(readonly realm: Realm, private art: Art, readonly density = 1) { this.crossings = crossingLayers.has(realm) ? [] : bridgeSites(realm); this.layer.width = this.layer.height = TILE + PAD * 2; }

  private grid(X: number, Y: number, step: number, pad: number, draw: (x: number, y: number, t: (n: number) => number, i: number, j: number) => void): void {
    for (let j = floor((Y - pad) / step); j * step <= Y + TILE + pad; j++) for (let i = floor((X - pad) / step); i * step <= X + TILE + pad; i++) {
      const t = (n: number) => sample(i, j, step * 77 + n); draw((i + t(1)) * step, (j + t(2)) * step, t, i, j);
    }
  }
  /** 離城鎮與故事地標夠遠，才長東西 */
  private open(u: number, v: number, room: number): boolean {
    return !this.realm.stops.some((s) => abs(s.at[0] - u) < 7 + room && v - s.at[1] > -6.5 && v - s.at[1] < 3.5 + room) && !this.realm.spots.some((s) => abs(s.at[0] - u) < 2.6 + room && abs(s.at[1] - 0.8 - v) < 2.4 + room) && !this.realm.stations.some((s) => abs(s.at[0] - u) < 4.6 + room && v - s.at[1] > -5.2 && v - s.at[1] < 1.4 + room);
  }
  /** 腳印在這一塊裡的樹、岩與動物。會遮住人，所以不畫進地面 */
  scatter(i: number, j: number, keep?: (g: Growth) => boolean): Growth[] {
    const X = i * TILE, Y = j * TILE, out: Growth[] = [], put = (key: string, x: number, y: number, h: number, flip: boolean) => { const img = this.art[key]; if (img?.naturalWidth) {
      // 積雪過半，嫩的花草就不長了（docs/sky.md「積雪」）
      if (buried(key,x,y)) return;
      // 校場內保留平地，北壁內的哨樓和南門旁的水尺都要看得見。
      if (h > 50 && x/S > school[0]-16 && x/S < school[0]+8) {
        const u=x/S,v=y/S;
        if (hypot(u-school[0],v-school[1]) < 5.6) return;
        // 哨塔前的足跡和樹冠都要讓開，留出看得見隊伍的通道。
        if (abs(u-schoolGate[0]-1.5)<4 && abs(v-schoolGate[1]-1)<5) return;
        if (abs(u-northLookout[0])<5.5 && abs(v-northLookout[1])<4) return;
      }
      if(h>50 && x/S>737 && x/S<759 && y/S>1069 && y/S<1090 &&
         cleftEnds.some(([u,v])=>abs(u-x/S)<3 && abs(y/S-v-.3)<3.6)) return;
      // 雪線上的孤峰圖有平底，改由地磚連續岩脊和風積雪呈現。
      if (/^(snow-rock|crag|basalt)$/.test(key) && habitatElevation(x/S,y/S)>2800 && this.art['range-snow']?.naturalWidth)return;
      // 積雪的樹梢畫得較厚，樹根與鄰株的間隔全年沿用常態圖。換季只換上葉相。
      const bare=key==='fir-snow'?'fir':key==='rain-tree-winter'?'rain-tree':key;
      const size=this.art[bare]?.naturalWidth ? this.art[bare]! : img;
      h = nativeSpan(h,sourceHeight(bare,size.height));
      out.push({ key, x, y, h, w: (h * size.width) / size.height, flip });
    } };
    const fields = plotsAt(this.realm, X-350, Y-350, TILE+700);
    const yards=hinterland(this.realm,X-350,Y-350,TILE+700);
    fields.push(...yards);
    const mine = (x: number, y: number) => !byDitch(x,y) && x >= X-halo && x < X + TILE + halo && y >= Y-halo && y < Y + TILE + halo;
    // 屋後的防風林或岩坡用當地樹種。樹腳必須在屋後，樹冠仍交給道路淨空檢查。
    for (const { base } of this.entries) {
      if (!base || Math.abs(base.x - X - TILE / 2) > TILE / 2 + base.width + 60 + halo || Math.abs(base.y - Y - TILE / 2) > TILE / 2 + 220 + halo) continue;
      for (const side of [-1, 1]) for (let n = 0; n < 3; ++n) {
        const t = (k: number) => sample(Math.round(base.x) + side, Math.round(base.y) + n, k);
        const x = base.x + side * (base.width * .43 + (n - 1) * 66 + 32 * t(1));
        const y = base.y - 66 - 95 * t(2);
        if (!mine(x, y) || !this.realm.dryLand(x / S, y / S, 1.2)) continue;
        const look = vegetationAt(this.realm,x/S,y/S);
        if (!look.trees.length || inCreek(x/S,y/S,1.2)) continue;
        if (this.realm.ground(x/S,y/S)==='^') continue;
        const z=habitatElevation(x/S,y/S), key=canopy(look,z,t(3),t(7),snowOn(sun,x/S,y/S,z));
        put(standForWinter(key,x/S,y/S,z), x, y, /rock|basalt|crag/.test(key) ? 72 + t(4) * 64 : crownHeight(key,z,110+t(4)*115), side < 0);
      }
    }
    // 岸邊留給低矮的河岸植被。以世界座標判斷，避免相鄰圖塊對同一棵樹取捨不同。
    const onBank = (u: number, v: number, room: number) => {
      return inCreek(u,v,room) || this.realm.rivers.near(u, v, HALF.river + room);
    };
    this.grid(X, Y, 88, halo, (x, y, t) => {
      if (!mine(x, y) || cultivated(fields, x, y)) return;
      const u = x / S, v = y / S, g = this.realm.ground(u, v);
      if (onIsland(u,v) || onBank(u, v, 1.4)) return;
      if (g === '^') {
        // 讓雪岩與坡腳碎石收住山壁邊緣。峭壁不放直立的樹。
        if(t(9)>.33)return;
        const nearFoot=this.realm.ground(u,v+1)!=='^';
        if(!nearFoot && t(9)>.11)return;
        return put(t(4)<.5?'rock-a':'rock-b',x,y,nearFoot?22+t(5)*29:17+t(5)*16,t(6)>.5);
      }
      if ((g !== '.' && g !== 't') || !this.open(u, v, 0.8)) return;
      const verge = this.realm.verge(u, v, 3), look = vegetationAt(this.realm,u,v);
      if (!look.trees.length) return;
      const z=habitatElevation(u,v), snow=snowOn(sun,u,v,z);
      let key=canopy(look,z,t(8),t(7),snow);
      const stone=/rock|basalt|crag/.test(key);
      // 保留榕樹、紅檜、撞月樹和林線針葉的原生樹叢。只混植次生林，再依新樹高檢查淨空。
      let density=look.dense;
      if (!stone && verge>.45 && verge<3 && (key==='camphor'||key==='rain-tree'||key==='fern-tree'||key==='cypress')) {
        // 用無積雪的植被權重選常年主樹，再依當下的天氣掛雪。低草照舊隨季節更新。
        const mix=habitatMix(this.realm,u,v,'first',0);
        const weight=Math.min(.82,(3-verge)*.62);
        density+=(mix.density-density)*weight;
        if(t(15)<weight){
          const choice=pickPlant(mix,'tree',t(16));
          if(choice && this.art[choice]?.naturalWidth){
            key=choice==='fir'||choice==='fir-snow' ? (snow>t(7)*.5?'fir-snow':'fir') : choice;
          }
        }
      }
      key=standForWinter(key,u,v,z);
      const tall=stone?56+t(9)*74:crownHeight(key,z,132+t(9)*112);
      if (stone && (uphill(this.realm,u,v) || t(12)<.54)) return;
      if (verge < 0.45 + (tall / S) * 0.22 || t(3) > (stone ? density*(.36+forestBelt(x,y)) : germination(x,y,density,forestBelt(x,y))) || !this.realm.dryLand(u, v, 0.55)) return;
      put(key, x, y, tall, t(6) > 0.5);
    });
    // 林地的樹根可能在下一塊地磚，樹冠卻在鳥獸正前方。只多看一圈稀疏的動物候選點。
    // 晝夜共用林間空隙，入夜換動物時不用抽掉大樹。
    const clearing: Growth[] = [];
    const observed:Growth[]=[];
    // 見聞只在建磚時放一次。降雪後保留可辨認的岩塊。
    for(const {key,mark:[u,v],h} of walkOf(this.realm).stops){
      if(!mine(u*S,v*S))continue;
      const count=out.length;
      put(buried(key,u*S,v*S)?'rock-b':key,u*S,v*S,h,false);
      if(out.length>count)observed.push(out[count]!);
    }
    for(const {key,at:[u,v],h} of relicsOf(this.realm)){
      if(!mine(u*S,v*S))continue;
      const count=out.length;
      put(key,u*S,v*S,h,false);
      if(out.length>count)observed.push(out[count]!);
    }
    for (const a of fieldScenery(this.realm,X,Y,TILE)) {
      const {key,x,y,w,h,flip}=a;
      if(w){
        const host={key,x,y,w,h,flip};
        clearing.push(host);
        if(mine(x,y))out.push(host);
      }else if(mine(x,y)){
        const count=out.length;
        const winter=key==='rain-tree' && sun.term==='winter' && this.art['rain-tree-winter']?.naturalWidth;
        // 蜂車沿著花期走，冬季仍能找到花田的草叢。
        const stalk=a.ref==='honeybees' && sun.term==='winter';
        put(stalk?'reed':winter?'rain-tree-winter':key,x,y,h,flip);
        if(out.length>count)observed.push(out[count]!);
      }
    }
    for (const a of roadsideAnimals(X,Y,TILE)) {
      if (byDitch(a.x,a.y) || cultivated(fields,a.x,a.y) || !this.open(a.x/S,a.y/S,.5)) continue;
      clearing.push(a);
      if(mine(a.x,a.y)) out.push(a);
    }
    this.grid(X, Y, 238, 350, (x, y, t) => {
      if (t(3) > .65 || y < Y-350 || y > Y+TILE+halo+70 || x < X-350 || x > X+TILE+350 ||
          byDitch(x,y) || cultivated(fields, x, y)) return;
      let u=x/S, v=y/S;
      // 太貼路肩的動物沿道路法線退半格，移動後再驗棲地、乾岸與見聞淨空。
      const margin=this.realm.verge(u,v,2);
      if (margin < .6) return;
      if (margin < 1.1) {
        const road=this.realm.roads.near(u,v,2), trail=this.realm.trails.near(u,v,2);
        const nearest=road && road.d-HALF.road===margin ? road : trail;
        if (!nearest) return;
        u+=(u-nearest.at[0])*.5/nearest.d;
        v+=(v-nearest.at[1])*.5/nearest.d;
        x=u*S; y=v*S;
        if(this.realm.verge(u,v,2)<1 || byDitch(x,y) || cultivated(fields,x,y))return;
      }
      const g=this.realm.ground(u,v);
      if ((g !== '.' && g !== 't') || !this.open(u, v, 0.5)) return;
      if(inCreek(u,v,.6) || !this.realm.dryLand(u,v,.6))return;
      const a=animalAt(this.realm,u,v,t(4));
      if(!a || nearMarker(u,v))return;
      if(a.key==='magpie' && !out.some(p=>p.h>75 && !/rock|basalt|crag/.test(p.key) && hypot(p.x-x,p.y-y)<116))return;
      const host={...a,x,y,flip:t(5)>.5};
      for (const bird of animalBand(this.realm,host,(a,b)=>!byDitch(a,b) && !cultivated(fields,a,b) && this.open(a/S,b/S,.5))) {
        // 隨機鳥群避開見聞標記，固定的生態觀察點仍保留。
        if (observed.some(q=>crowdedBy(q,bird))) continue;
        if (animalArt[bird.key]) clearing.push(bird);
        if (mine(bird.x,bird.y)) out.push(bird);
      }
    });
    // 百合從原圖單獨繪製，避免先縮進土面、坡度投影再縮放。每一塊最多幾叢。
    this.grid(X, Y, 106, halo, (x,y,t) => {
      if (!mine(x,y) || t(3) > .46 || cultivated(fields,x,y)) return;
      const u = x/S, v = y/S;
      const margin = this.realm.verge(u,v,4);
      if (margin < .95 || margin > 3.15 || !this.open(u,v,.25)) return;
      const l = vegetationAt(this.realm,u,v);
      if (!l.low.includes('lily') || inCreek(u,v,.54) || !this.realm.dryLand(u,v,.54)) return;
      const ground = this.realm.ground(u,v);
      if (ground === '.' || ground === 't') put('lily',x,y,23+t(5)*10,t(6)>.5);
    });
    // 用原始透明素材一次繪製，避免先烘進 1 倍地板、經坡度與相機再次取樣。
    this.grid(X,Y,61,halo,(x,y,t) => {
      if (!mine(x,y) || t(3) > .45 || cultivated(fields,x,y)) return;
      const u=x/S, v=y/S, margin=this.realm.verge(u,v,5);
      if (margin < .35 || onBank(u, v, .75) || this.realm.fade(u,v) > .02 || !this.open(u,v,.15)) return;
      const look = vegetationAt(this.realm,u,v);
      if (!look.low.length) return;
      const key = look.low[Math.floor(t(5)*look.low.length)]!;
      if (key === 'lily' || t(3) > .17 + .43*forestBelt(x,y)*look.lush) return;
      const terrain = this.realm.ground(u,v);
      if (terrain !== '.' && terrain !== 't') return;
      const height = (key.startsWith('rock') ? 11 : 19) + t(6)*11;
      const img = this.art[key];
      if (!img?.naturalWidth || margin*S < 6 + Math.hypot(height,height*img.width/img.height/2)) return;
      put(key,x,y,height,t(7)<.5);
    });
    // 全部大道及小徑。以圖塊半對角加路肩距離粗篩，不看玩家鏡頭。
    const reach = Math.SQRT2*(TILE/2+halo)/S + 3.3;
    if (this.realm.verge((X+TILE/2)/S,(Y+TILE/2)/S,reach) < reach) this.grid(X, Y, 49, halo, (x, y, t) => {
      if (!mine(x,y) || t(3) > .65 || cultivated(fields,x,y)) return;
      const plant = cluster(this.realm, x, y, key => {
        const img = this.art[key];
        return img?.naturalWidth ? img.width / img.height : 0;
      });
      if (plant && this.open(x/S, y/S, .2)) put(plant.key, x, y, plant.size, plant.flip);
    });
    out.push(...riparian(this.realm,X,Y,TILE,halo,this.art,(x,y,h)=>this.open(x/S,y/S,h/S) && !cultivated(fields,x,y)));
    const props=workYards(yards,this.art);
    out.push(...props);
    const trail=trailClearing(X,Y,TILE);
    // 手札提到的位置保留原景物。只避開一般散景，不移動屋舍、工作物或鳥獸。
    const candidates=observed.length ? out.filter(p=>observed.includes(p)||animalArt[p.key]||props.includes(p)||
      !observed.some(q=>crowdedBy(q,p))) : out;
    const plants=routeFlora(this.realm,this.art,spaced(trail || yards.length ? candidates.filter(tree=>
      (!trail || clearOfTrees(tree.x,tree.y,tree.h,tree.key)) && (!yards.length || clearsYard(yards,tree))) : candidates,X,Y,TILE),observed.length ? props.concat(observed) : props);
    const clear = crossingLayers.get(this.realm)?.clearance(X,Y,TILE);
    const visible = clear ? plants.filter(clear) : plants;
    const spacedOut = !clearing.length ? visible : visible.filter(tree=>tree.h<42 || !clearing.some(a=>
      tree.y>=a.y && tree.y-a.y<tree.h+12 && abs(tree.x-a.x)<(tree.w+a.w)*.5+7));
    // 屋舍與任務地標先挑出畫面上能保留的樹，再替這些樹配蕨葉、茶叢和芒草。
    const stand = keep ? spacedOut.filter(keep) : spacedOut;
    const low=undergrowth(this.realm,this.art,stand,out,X,Y,TILE,(x,y,room)=>
      !byDitch(x,y) && !cultivated(fields,x,y) && this.open(x/S,y/S,room/S) &&
      (!trail || clearOfTrees(x,y,room,'fern')) &&
      (!clear || clear({x,y,w:room*2,h:Math.max(35,room)})));
    return low.length ? stand.concat(keep ? low.filter(keep) : low) : stand;
  }

  /** 畫一塊地面，邊緣多畫 PAD 像素，拼起來沒有縫 */
  tile(i: number, j: number): HTMLCanvasElement {
    const draft = this.layers(i, j);
    let part = draft.next();
    while (!part.done) part = draft.next();
    return part.value;
  }

  /** 只有 el 與 g 隨筆畫跨幀。共用的 mask、layer 必須在同段內建好並貼完，
   * 這樣縮放或轉向時就能插隊製作另一塊前景地磚。
   * term：照哪一季畫作物。平常就是現在這一季；開存檔以前先備地磚時，故事的季節還沒換上，要另外給。 */
  *layers(i: number, j: number, background = false, term = sun.term): Generator<void, HTMLCanvasElement> {
    // 道路、田埂、石縫直接在高密度畫布落筆。柔邊遮罩仍共用原尺寸的暫存畫布。
    const el = document.createElement('canvas'); el.width = el.height = (TILE + PAD * 2) * this.density;
    const g = el.getContext('2d', { alpha: false })!, X = i * TILE, Y = j * TILE, realm = this.realm;
    g.scale(this.density, this.density);
    g.translate(PAD - X, PAD - Y); g.lineJoin = g.lineCap = 'round';
    const x0 = X - PAD, y0 = Y - PAD, full = TILE + PAD * 2, rect = () => g.fillRect(x0, y0, full, full);
    const texture = (key: string, base: string): string | CanvasPattern => { let p = this.patterns.get(key); if (!p && this.art[key]?.naturalWidth) { p = g.createPattern(this.art[key]!, 'repeat')!; this.patterns.set(key, p); } return p ?? base; };
    const washes = new Map<string, CanvasGradient>();
    const wash = (x: number, y: number, a: number, b: number, color: string, alpha: number) => {
      if (x + a < x0 || x - a > x0 + full || y + b < y0 || y - b > y0 + full) return;
      // 同磚的漸層用單位圓繪製，色階相同即可重用，形狀仍由下方的縮放決定。
      const ink = color + floor(alpha * 255).toString(16).padStart(2, '0');
      let v = washes.get(ink);
      if (!v) {
        v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        v.addColorStop(0, ink); v.addColorStop(1, color + '00');
        washes.set(ink, v);
      }
      g.save(); g.translate(x, y); g.scale(a, b); g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    const stamp = (key: string, x: number, y: number, w: number, h: number, flip: boolean) => {
      const img = this.art[key]; if (!img?.naturalWidth || x + w < x0 || x - w > x0 + full || y < y0 || y - h > y0 + full || buried(key,x,y)) return;
      g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(img, -w / 2, -h, w, h); g.restore();
    };
    const line = (p: Path2D, color: string | CanvasPattern, width: number) => { g.lineWidth = width; g.strokeStyle = color; g.stroke(p); };

    // ── 地面：先抓一張 64 像素一格的地貌分布，放大後當作柔邊的遮罩 ──
    // 田跟著季節走，雪線跟著故事走：秋天就下雪的那一年，山上先白
    const white=snowTerm(term,pinsOn(sun)), cover=(u:number,v:number)=>groundCover(realm,u,v,white,lyingOn(sun,u,v));
    const N = 10, step = TILE / 8, near: number[][] = [];
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) near.push(cover((X + (a - 0.5) * step) / S, (Y + (b - 0.5) * step) / S));
    const spread = (paint: (w: number[], k: number) => readonly [number, number, number, number]) => {
      this.mask.width = this.mask.height = N; const m = this.mask.getContext('2d')!, d = m.createImageData(N, N);
      near.forEach((w, k) => { const c = paint(w, k); d.data.set([c[0], c[1], c[2], c[3] * 255], k * 4); }); m.putImageData(d, 0, 0);
    };
    const place = (h: Paint) => { h.imageSmoothingEnabled = true; h.imageSmoothingQuality = 'high'; h.drawImage(this.mask, X - step, Y - step, N * step, N * step); };
    g.fillStyle = texture('ground-grass', '#839053'); rect();
    for (const [index, key] of [[0, 'ground-snow'], [4, 'ground-dirt']] as const) {
      if (!near.some((w) => w[index]! > 0.12)) continue;
      const h = this.layer.getContext('2d')!; h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, full, full); h.translate(PAD - X, PAD - Y);
      spread((w) => [0, 0, 0, min(1, max(0, (w[index]! - 0.12) * 1.7)) * (index === 4 ? 0.82 : 1)]); h.globalCompositeOperation = 'source-over'; place(h);
      h.globalCompositeOperation = 'source-in'; h.fillStyle = texture(key, index ? '#e3c988' : '#d1dce5'); h.fillRect(x0, y0, full, full); h.globalCompositeOperation = 'source-over';
      g.drawImage(this.layer, x0, y0);
    }
    spread((w) => { const a = w.reduce((s, n, k) => s + n * LOOK[k]!.tint[3], 0), c = [0, 1, 2].map((q) => w.reduce((s, n, k) => s + n * LOOK[k]!.tint[q]! * LOOK[k]!.tint[3], 0) / (a || 1)); return [c[0]!, c[1]!, c[2]!, a]; });
    place(g);
    if (background) flush(el);
    // 去雪後露出的岩層與高山草坡，沿用同一張柔邊遮罩。
    if(Y<650*S) {
      spread((w,k)=>{
        const z=habitatElevation((X+(k%N-.5)*step)/S,(Y+(floor(k/N)-.5)*step)/S);
        const stone=min(1,max(0,(z-3250)/750));
        return [166-32*stone,150-28*stone,88+30*stone,(1-w[0]!)*.78*min(1,max(0,(z-2950)/550))];
      });
      place(g);
    }

    yield;
    // 大片暈染的圓心可能在隔壁地磚。沿用同一格的地貌色，不能夾到這邊的邊界。
    const outer=new Map<number,number[]>();
    const at = (x:number,y:number) => {
      const a=floor((x-X)/step)+1, b=floor((y-Y)/step)+1;
      if(a>=0 && a<N && b>=0 && b<N) return near[b*N+a]!;
      const key=b*64+a;
      let mix=outer.get(key);
      if(!mix) {
        mix=cover((X+(a-.5)*step)/S,(Y+(b-.5)*step)/S);
        outer.set(key,mix);
      }
      return mix;
    };
    const lookAt = (x: number, y: number, t: number): Look => { const w = at(x, y); let s = 0; for (let k = 0; k < 6; k++) if ((s += w[k]!) > t) return LOOK[k]!; return LOOK[5]!; };
    const here = lookAt(X + TILE / 2, Y + TILE / 2, 0.5);
    this.grid(X, Y, 118, 275, (x, y, t) => { if(abs(x-X-TILE/2)>TILE/2+275 || abs(y-Y-TILE/2)>TILE/2+132)return; const l = lookAt(x, y, t(8)); wash(x, y, 124 + t(3) * 147, 53 + t(4) * 106, t(5) > 0.55 ? l.shade : l.light, 0.3); });
    this.grid(X, Y, 54, 84, (x, y, t) => { const l = lookAt(x, y, t(8)); wash(x, y, 28 + t(5) * 55, 18 + t(6) * 26, t(7) > 0.63 ? l.light : l.shade, 0.28); });
    // 山腳的碎石坡，往山裡越來越深
    this.grid(X, Y, 46, 110, (x, y, t) => { if (realm.massif(x / S, y / S) > 0.3 + t(3) * 0.2) wash(x, y, 56 + t(4) * 40, 40 + t(5) * 22, at(x, y)[0]! > 0.4 ? '#5c6c80' : '#5a5346', 0.4); });

    if (background) flush(el);
    yield;
    slopes(g, this.mask, X, Y, TILE);
    // 林地的腐植土從樹間一直延伸到路肩。與地形同一遮罩，路、水和耕田在這一層上開出去。
    if(this.art['ground-humus']?.naturalWidth && near.some(w=>w[1]!>.06)){
      const h=this.layer.getContext('2d')!;
      h.save();h.resetTransform();h.clearRect(0,0,full,full);h.translate(PAD-X,PAD-Y);
      spread((w,k)=>{
        const x=X+(k%N-.5)*step, y=Y+(floor(k/N)-.5)*step;
        return [0,0,0,.83*forestFloor(w,forestBelt(x,y),x,y)];
      });
      h.globalCompositeOperation='source-over';place(h);
      h.globalCompositeOperation='source-in';h.fillStyle=texture('ground-humus','#604d2f');
      h.fillRect(x0,y0,full,full);h.restore();
      g.drawImage(this.layer,x0,y0);
    }
    const litter=this.art['ground-litter'];
    if(litter?.naturalWidth)this.grid(X,Y,82,122,(x,y,t)=>{
      const strength=forestFloor(at(x,y),forestBelt(x,y),x,y);
      if(strength>.01)forestSoil(g,litter,wash,x,y,t,strength,realm);
    });

    if (nearRoute(realm, X, Y, TILE, 164)) this.grid(X, Y, 134, 164, (x, y) => hill(realm, x, y, lookAt(x, y, .5), wash));
    const fields = plotsAt(realm, X, Y, TILE);
    if(sedimentTile(X,Y,TILE)) {
      this.grid(X,Y,47,110,soilBrush(g,realm,term,wash,stamp,(u,v)=>skyAt(sun,u,v).water));
    }
    terraces(g, this.layer, fields, this.art,term);
    fieldCorner(g, this.layer, this.art, X, Y, TILE,term);
    const yards=hinterland(realm,X,Y,TILE);
    drawHinterland(g,this.layer,yards,this.art,term);
    fields.push(...yards);

    yield;
    // 積雪映出坡面的細紋，掩住零星崩積石的底緣。雪線附近按實際高程漸變。
    // 有一點雪就鋪，濃淡全看遮罩。設門檻的話，剛好過門檻的那一塊地磚旁邊會有一條直直的接縫
    const snowy=near.some(w=>w[0]!>.02);
    if(snowy){
      const h=this.layer.getContext('2d')!;
      h.save();h.resetTransform();h.clearRect(0,0,full,full);h.translate(PAD-X,PAD-Y);
      spread(w=>[0,0,0,w[0]!]);
      h.globalCompositeOperation='source-over';place(h);
      h.globalCompositeOperation='source-in';
      h.fillStyle=texture('ground-snow','#e1e6ed');h.fillRect(x0,y0,full,full);h.restore();
      g.save();g.globalAlpha=.68;g.drawImage(this.layer,x0,y0);g.restore();
    }
    if(snowy) this.grid(X,Y,54,100,(x,y,t)=>{
      const u=x/S,v=y/S, z=habitatElevation(u,v);
      const strength=snowCover(u,v,z,white,lyingOn(sun,u,v));
      if(!strength)return;
      const w=18+30*t(5);
      wash(x,y+2,w,16,'#667890',.22*strength);
      wash(x,y-3,w,15,'#fafbfe',.42*strength);
      if(t(4)<.22*strength && realm.verge(u,v,2)>.6){
        const span=18+t(7)*29;
        stamp('rock-b',x,y,span,.43*span,t(1)>.5);
        wash(x-3,y-6,span,.25*span,'#f4fcff',.85*strength);
      }
    });
    if(hillshade(g,this.mask,realm,X,Y,TILE)) escarpment(g,this.mask,this.layer,this.art,X,Y,TILE);
    yield;
    this.grid(X,Y,116,150,(x,y,t)=>{
      const u=x/S, v=y/S, bank=uphill(realm,u,v);
      if(!bank || !this.open(u,v,.45) || cultivated(fields,x,y))return;
      shelf(g,this.art,x,y,bank.width,bank.height,bank.angle,t(3)<.5);
    });
    cleftRim(g,this.art,X,Y,TILE);
    // 樹下的暗色腐植土與落葉跟地形一起投影，跨磚仍在同一處。
    for(const {root:[a,b],key,size,aspect} of giants) {
      const x=a*S,y=b*S;
      if(x<X-163 || x>X+TILE+163 || y<Y-90 || y>Y+TILE+90)continue;
      wash(x,y-4,156,70,'#565237',.83);
      wash(x,y,119,28,'#211b0e',.36);
      for(let n=0;n<31;n++) {
        const d=sample(a,n,608)*2-1, u=x+122*d, v=y+sample(a,n,609)*43-21;
        wash(u,v,19,10,n%4?'#646135':'#473423',.67);
        if(n%3===0)stamp('rock-a',u,v,15+11*sample(a,n,610),12,d>0);
      }
      const [, span, center, bottom] = rootOf(key);
      // 巨木有單獨的腐植土。薄影只落在根盤，入水的部分由下一層岸線收掉。
      paintContact(g, { x: x+(center-.5)*size*aspect, y: y+(bottom-.97)*size,
        width: span*size*aspect, kind: 'tree', surface: 'grass', seed: a+b, strength: .69 });
    }
    // ── 水 ──
    const cx = (X + TILE / 2) / S, cy = (Y + TILE / 2) / S, coast = realm.coast.near(cx, cy, 14), wet = coast || !realm.isLand(cx, cy), water = here.water;
    const deep = LOOK[4]!.water;
    if (wet) {
      const rim = strokes(realm.coast, X, Y, 190, true);
      g.save();
      if (coast) {
        line(rim, '#6f563218', 50); line(rim, '#d7be8836', 31);
        this.shore ??= outline(realm.coast);
        const sea = new Path2D(); sea.rect(x0 - 40, y0 - 40, full + 80, full + 80); sea.addPath(this.shore); g.clip(sea, 'evenodd');
      }
      g.fillStyle = deep; rect();
      for (let width = 300; coast && width > 20; width -= 28) line(rim, '#98d7c316', width);
      this.grid(X, Y, 91, 175, (x, y, t) => wash(x, y, 107 + t(3) * 65, 47, t(4) > 0.45 ? '#10384b' : '#6dbfbc', coast ? 0.3 : 0.4));
      if (coast) { line(rim, '#b1dacd72', 34); line(rim, '#fffae84c', 8); }
      yield;
      this.ripples(g, X, Y);
      const edges=new Map<number,ReturnType<typeof foreshore>>();
      if (coast) this.along(realm.coast,X,Y,78,(x,y,n,a)=>edges.set(n,foreshore(g,realm,x,y,n,a)));
      // 潮坪先鋪滿，再畫潮池和水溝，避免上一塊礁盤被下一筆蓋去一半。
      for (const edge of edges.values()) edge?.details();
      // 只在海角附近的地磚畫。礁群按王國座標固定，相鄰地磚共享浪線和陰影。
      if(cx>1038&&cx<1125&&cy>1204&&cy<1319){
        for(const row of reefs)for(const [u,v,k] of row){
          const x=u*S,y=v*S,w=72*k;
          if(x<X-110||x>X+TILE+110||y<Y-110||y>Y+TILE+110)continue;
          wash(x,y,w*1.25,w*.71,'#61cdbe',.76);
          wash(x,y+4,w*.68,w*.31,'#123f43',.8);
          g.save();
          g.strokeStyle='#fffce9cd';
          g.lineWidth=2;
          for(const r of [.54,.71]){
            g.beginPath();
            g.ellipse(x,y,w*r,w*r*.48,-.13,-.34,2.4);
            g.stroke();
          }
          g.restore();
          stamp('rock-b',x+w*.29,y+w*.12,w*.61,w*.4,true);
          stamp('rock-a',x-w*.13,y+w*.12,w*.9,w*.63,k<.65);
        }
      }
      g.restore();
      // 礁石沿岸線成簇散開，石頭本身維持直立。以整條岸線的編號取樣，換磚仍接得上。
      if (coast) this.along(realm.coast, X, Y, 78, (x, y, n, angle) => {
        const edge=edges.get(n);
        if(edge) strand(g,x,y,n,angle,edge);
        const t = (seed: number) => sample(n, 77, seed);
        if (t(5) > .52 || realm.roads.near(x/S,y/S,2.6)) return;
        const size = 13 + t(6)*24, count = 2 + floor(t(7)*4), drift = (t(8)-.5)*30;
        for (let k=0; k<count; k++) {
          const along = drift + (k-(count-1)/2)*12, across = (t(10+k)-.5)*23;
          const u = x + along*cos(angle) - across*sin(angle), v = y + along*sin(angle) + across*cos(angle);
          const w = size*(.3+.7*t(20+k));
          wash(u,v,w*.72,w*.34,'#233834',.55);
          stamp(t(30+k)<.5?'rock-a':'rock-b',u,v+w*.18,w,w*.59,t(40+k)<.5);
        }
      });
    }
    yield;
    // 沿故道疊柔邊沙洲，使用全線步數取樣，接縫兩側長出同一片泥灘。
    if(realm.dry.near(cx,cy,12))this.along(realm.dry,X,Y,22,(x,y,n,angle)=>{
      const phase=Math.sin(n*.19),w=69+19*phase+9*Math.cos(n*.07);
      const offset=21*Math.sin(n*.29);
      wash(x,y,w,w,'#c4a470',.38);
      wash(x-Math.sin(angle)*offset,y+Math.cos(angle)*offset,w*.53,w*.49,'#725137',.43);
    });
    const lakeGrain = () => this.grid(X, Y, 91, 175, (x, y, t) => wash(x, y, 107 + t(3) * 65, 47, t(4) > 0.45 ? '#15384e' : '#8fd0c0', 0.3));
    // 水面外緣含淺灘，保留橋台、河岸和碰撞範圍。主槽依河段的估計寬度調整。
    const creek=channels.near(cx,cy,10);
    const feeder=() => {
      if(!creek) return;
      for(const [i,half] of creekHalf.entries()) {
        const p=strokes(channels,X,Y,90,false,i), w=half*S*2;
        line(p,'#3a2c204a',w+11); line(p,'#936d49ad',w+7); line(p,'#ddc795a8',w+4);
        line(p,'#558e86',w); line(p,'#17545d4a',w*.73);
      }
      this.along(channels,X,Y,17,(x,y,n,a,k)=>shallows(g,realm,wash,x,y,n,a,creekHalf[k]!*S,false,undefined,channels,k));
    };
    // 在岸邊裁掉伸入海中的河床，保留濁水散入海中的顏色。畫布隨這塊地磚獨立保存。
    if(wet) {
      g.save();
      if(coast)g.clip(this.shore!,'evenodd');
      else {g.beginPath();g.rect(0,0,0,0);g.clip();}
    }
    // 先畫主河兩岸，讓支流的水切開土堤，最後主槽蓋住支流筆端。
    const tributaryBeds=()=> {
      if (!feeders.near(cx,cy,10)) return;
      for(const [i,{half}] of tributaries.entries()){
        const p=strokes(feeders,X,Y,90,false,i), w=half*S*2;
        line(p,'#42362248',w+12); line(p,'#92785298',w+8); line(p,'#dec898ad',w+4);
        line(p,'#6eaaa2',w); line(p,'#316e7680',w*.68);
      }
      this.along(feeders,X,Y,20,(x,y,n,a,k)=>shallows(g,realm,wash,x,y,n,a,tributaries[k]!.half*S,false,undefined,feeders,k));
    }
    if (realm.rivers.near(cx, cy, 12)) {
      const w = HALF.river * S * 2, river = strokes(realm.rivers, X, Y, 150), lake = realm.rivers.lines.at(-1)!, pond = new Path2D();
      const banks = (p: Path2D) => { line(p, '#42362238', w + 20); line(p, '#9278529c', w + 14); line(p, '#dec898ae', w + 8); };
      banks(river); tributaryBeds(); feeder(); line(river, '#709e91', w - 1);
      const tarn = lake.some((q) => abs(q[0] - cx) < 60 && abs(q[1] - cy) < 60);
      if (tarn) { lake.forEach((q, n) => (n ? pond.lineTo(q[0] * S, q[1] * S) : pond.moveTo(q[0] * S, q[1] * S))); pond.closePath(); g.fillStyle = water; g.fill(pond); g.save(); g.clip(pond); lakeGrain(); g.restore(); }
      // 深水用同寬的河段一起描，分塊繪製時只處理碰到畫面的線。
      const runs=new Map<number,Path2D>();
      for(const block of spans(realm.rivers,22)) {
        if(block.line>=4)continue;
        if(block.right<X-90 || block.left>X+TILE+90 || block.bottom<Y-90 || block.top>Y+TILE+90) continue;
        const points=realm.rivers.lines[block.line]!;
        for(let j=block.first;j<block.end;j++) {
          const a=points[j-1]!, b=points[j]!, section=reachAt(block.line,j-1);
          const width=section ? Math.min(104,Math.round((25+8*Math.sqrt(section.width))/4)*4) : 104;
          if(!runs.has(width)) runs.set(width,new Path2D());
          const path=runs.get(width)!;
          path.moveTo(a[0]*S,a[1]*S); path.lineTo(b[0]*S,b[1]*S);
        }
      }
      for(const [width,path] of runs) {
        // 河槽窄時露出冷色深潭，寬緩段混入泥沙的橄欖色，湖面不套河道色。
        const deep=width<64?'#12445996':width<84?'#13627579':'#415f5a48';
        line(path,deep,width);line(path,'#155c7245',width*.67);
      }
      this.along(realm.rivers, X, Y, 22, (x, y, n) => { wash(x, y, 52, 38, sample(n, 6, 9) > 0.5 ? '#20617e' : '#a0d1b3', 0.24); });
      yield;
      this.along(realm.rivers,X,Y,20,(x,y,n,a,k,j)=>shallows(g,realm,wash,x,y,n,a,w/2,k===4,reachAt(k,j)?.slope,realm.rivers,k));
      yield;
      this.along(realm.rivers,X,Y,20,(x,y,n,a,k,j)=>riverEdge(g,realm,this.art,wash,x,y,n,a,k,j));
      paintBends(g,realm,this.art,X,Y,TILE);
      paintShoals(g,realm,this.art,X,Y,TILE);
      sourceBanks(g,realm,X,Y,TILE,this.art);
      cascades(g,realm,X,Y,TILE,this.art,wash);
      if(tarn)this.ripples(g,X,Y,true);
    } else {
      tributaryBeds();
      if (creek) feeder();
      else if (realm.isMirrorLake(cx, cy) || onIsland(cx,cy)) { g.fillStyle = water; rect(); lakeGrain(); this.ripples(g, X, Y); }
    }
    if(wet) {
      g.restore();
      if(coast) {
        for(const path of realm.rivers.lines.slice(0,3)){
          const flow=outfall(realm,path);
          if(flow && abs(flow[1][0]-cx)<11 && abs(flow[1][1]-cy)<11)mouth(g,flow,HALF.river,true);
        }
        for(const [k,path] of feeders.lines.entries()){
          const flow=outfall(realm,path);
          if(flow && abs(flow[1][0]-cx)<9 && abs(flow[1][1]-cy)<9)mouth(g,flow,tributaries[k]!.half,true);
        }
      }
    }
    // 夜泳客的原畫帶著水紋，僅在低地大河水面露頭。留出橋面與渡船航線。
    if (realm.rivers.near(cx,cy,12)) this.grid(X,Y,150,64,(x,y,t)=>{
      if (t(3) > .32) return;
      const u=x/S, v=y/S;
      if (!realm.rivers.near(u,v,.34) || habitatElevation(u,v) >= 900 || !realm.isLand(u,v) ||
          realm.verge(u,v,3)<2 || realm.ground(u,v) !== '~' || !this.open(u,v,.6)) return;
      if (shoals(realm).sites.some(b=>(u-b.x)**2+(v-b.y)**2<6.25)) return;
      const img=this.art.otter;
      if (img?.naturalWidth) stamp('otter',x,y+8,42,42*img.height/img.width,t(4)>.5);
    });
    if (creek) for(const sea of [false,true]) {
      const [u,v]=sea ? outletPath.at(-1)! : outletPath[0]!;
      if (abs(u-cx)<9 && abs(v-cy)<9) mouth(g,outletPath,outletHalf,sea);
    }
    if(abs(cx-raft[0])<9 && abs(cy-raft[1])<9){
      const [x,y]=raft;
      wash(x*S,y*S,68,25,'#508e94',.82);
      wash(x*S,y*S,49,16,'#316977',.54);
    }
    paintTarn(g,X,Y,TILE,this.art);
    paintIsland(g,X,Y,TILE,this.art);
    // 只在谷內地磚烘入淺溝。馬車走西岸，路基覆蓋石涵，淺灘不另設通行關卡。
    if(abs(cx-school[0])<18 && cy>1084 && cy<1158){
      g.save();
      g.lineJoin=g.lineCap='round';
      const ditches=[...schoolBeds.map(points=>({points,size:16,dry:true})),...schoolRuns.map((points,i)=>({points,size:i<3?9:16,dry:false}))].map(({points,size,dry})=>{
        const path=new Path2D();
        for(const [j,[x,y]] of points.entries()){
          if(j)path.lineTo(x*S,y*S);else path.moveTo(x*S,y*S);
        }
        return {path,size,dry};
      });
      // 先把每一段的溝底鋪完再上水，接頭才不會有一圈一圈的邊。
      for(const [color,more] of [['#47322230',10],['#b6a07a',5],['#57594c',1]] as const)for(const {path,size} of ditches)line(path,color,size+more);
      for(const {path,size,dry} of ditches)line(path,dry?'#608b8166':'#608b81',size*(term==='winter'?.37:term==='summer'?.95:.71));
      g.setLineDash([4,31,7,46]);
      for(const {path,dry} of ditches)if(!dry)line(path,'#e8efcf52',1.2);
      g.setLineDash([]);
      // 出了南門，水慢慢滲進礫石地
      const [ex,ey]=schoolRuns.at(-1)!.at(-1)!;
      for(let n=0;n<5;n++){
        const t=sample(n,7,561);
        wash(ex*S+(t-.5)*16,ey*S+n*13,25-n*2,17,'#8d7c59',.62-n*.11);
        const w=11+t*9;
        stamp(t<.5?'rock-a':'rock-b',ex*S+(n%2?1:-1)*(9+t*7),ey*S+n*11+4,w,w*.59,t>.7);
      }
      g.restore();
    }

    yield;
    const works = crossingLayers.get(realm);
    works?.water(g, this.art, X, Y, TILE);
    // ── 路 ──
    const land = realm.roads.near(cx, cy, 10) || realm.trails.near(cx, cy, 9);
    if (land && !(wet && !coast)) {
      g.save();
      // 航線不是路：海面上不畫泥土
      if (coast && this.shore) g.clip(this.shore);
      works?.mask(g, X, Y, TILE);
      // 橋板下留出水面，斜跨河流時不會在欄杆旁露出一條平行泥路。
      for (const b of this.crossings) {
        if (abs(b.x-X-TILE/2)>TILE/2+210 || abs(b.y-Y-TILE/2)>TILE/2+210) continue;
        const mask = new Path2D();
        mask.rect(x0-1,y0-1,full+2,full+2);
        const deck = new Path2D();
        deck.rect(-b.span*.455,-84,b.span*.91,168);
        mask.addPath(deck,new DOMMatrix().translate(b.x,b.y).rotate(b.angle*180/PI));
        g.clip(mask,'evenodd');
      }
      const lane = curvedLines(this.roadInk(), HALF.road), road = strokes(lane, X, Y, 150), trail = strokes(curvedLines(realm.trails, HALF.trail), X, Y, 110), wide = HALF.road * S * 2, thin = HALF.trail * S * 2, soil = texture('ground-dirt', '#c39a6d'), lanes = [[road, wide], [trail, thin]] as const;
      // 用相同的世界格網替路面上色。相鄰地磚的中心可能分屬森林和草原。
      const tone=(key:'road'|'edge'|'dust',alpha:number)=>{
        const colors=LOOK.map(l=>parseInt(l[key].slice(1),16));
        spread(w=>{
          let r=0,b=0,c=0;
          for(let k=0;k<w.length;k++){
            const v=colors[k]!;
            r+=w[k]!*(v>>16);c+=w[k]!*(v>>8&255);b+=w[k]!*(v&255);
          }
          return [r,c,b,alpha/255];
        });
        const ink=g.createPattern(this.mask,'no-repeat');
        if(!ink?.setTransform)return LOOK[5]![key]+alpha.toString(16).padStart(2,'0');
        ink.setTransform(new DOMMatrix().translate(X-step,Y-step).scale(step));
        return ink;
      };
      const verge = shoulders(g, realm, lookAt, soil, wash);
      this.along(lane, X, Y, 10, verge.collect);
      verge.lay();
      const fringe=tone('edge',28);
      for (const extra of [24, 14, 6]) line(trail, fringe, thin + extra);
      for (const [p, w] of lanes) line(p, soil, w);
      const tint=tone('road',68),dust=tone('dust',32);
      for (const [p, w] of lanes) { line(p, tint, w); line(p, dust, w * .8); }
      yield;
      verge.dress();
      yield;
      this.grid(X, Y, 11, 8, (x, y, t) => {
        const v = realm.verge(x / S, y / S, 0.3); if (v > 0.18 || (v < -0.22 && t(3) < 0.86) || (realm.laid && grownOver(realm, x / S, y / S))) return;
        const here=lookAt(x,y,.5);
        const r = 0.45 + t(4) * 2.5; g.fillStyle = here.edge + '6d'; g.beginPath(); g.ellipse(x, y, r, 0.64 * r, t(5), 0, PI * 2); g.fill(); g.fillStyle = here.dust + 'aa'; g.fillRect(x - r * 0.6, y - 0.5 * r, r, 1);
      });
      g.restore();
    }
    if (realm.laid) paintOldRoads(g, realm, X, Y, TILE, texture('ground-dirt', '#c39a6d'));
    yield;
    if (!works) paintBridgeBanks(g, realm, X, Y, this.art, buried);
    for (const entry of this.entries) if (abs(entry.x / S - cx) < 24 && abs(entry.y / S - cy) < 24 || showsPunt(entry,X,Y,TILE)) {
      court(g, entry, realm);
      stopGround(g, entry, realm);
      footing(entry, realm, LOOK[realm.biomeAt(entry.x / S, entry.y / S, .5)]!, wash, stamp);
    }
    if (land && (realm.isLake(cx, cy) || realm.rivers.near(cx, cy, 10))) this.along(realm.roads, X, Y, 12, (x, y, n, a) => {
      if (realm.isLake(x / S, y / S)) jetty(g, x, y, n, a);
    });


    yield;
    // ── 草與花 ──
    if (!wet || coast) {
      // ground 已排除離路緣不到 0.12 的點，草地所需的 0.1 不必再次搜尋整片道路。
      const clear = (x: number, y: number) => { if (cultivated(fields, x, y)) return false; const c = realm.ground(x / S, y / S); return (c === '.' || c === 't') && !(coast && realm.coast.near(x / S, y / S, 0.5)); };
      const mud=sedimentTile(X,Y,TILE);
      this.grid(X, Y, 26, 42, (x, y, t) => {
        const l = lookAt(x, y, t(9)); if (t(3) > 0.62 * l.lush || !clear(x, y)) return;
        const u=x/S,v=y/S,z=habitatElevation(u,v);
        if(z>=4000 || (snowCover(u,v,z,white,lyingOn(sun,u,v))>t(11)))return;
        if(z>3150 && t(12)<.65)return;
        if(mud && z<280){
          const soil=sedimentAt(realm,u,v,z);
          if(soil && soil!=='marsh' && t(12)<.89)return;
        }
        if(t(14)<.94*forestFloor(at(x,y),forestBelt(x,y),x,y))return;
        const a = t(4) * 8 + 3; g.strokeStyle = t(5) > 0.52 ? l.dust + '62' : l.edge + '4b'; g.lineWidth = 0.9; g.beginPath();
        for (let k = 0; k < 4; k++) { const u = x + k * 1.5, lean = (t(13) - .5) * 9 + (l === LOOK[2] ? 6 : 0);
          g.moveTo(u, y); g.quadraticCurveTo(u + lean * .24, y - a * .53, u + lean + k * 2 - 3, y - a * (.42 + .64*t(6 + k))); }
        g.stroke();
      });
    }
    yield;
    stationPaths(g, realm, X, Y, TILE);
    storyGround(g, realm, X, Y, TILE, texture('ground-dirt', '#c39a6d'), stamp);
    // 舊河原霧邊兩處鹽堆、漂流木用棧板托住，避開交岔的道路。
    for (const dock of this.docks) if (abs(dock.x-X-TILE/2)<TILE/2+110 && abs(dock.y-Y-TILE/2)<TILE/2+100) {
      for (let k=-6; k<=6; k++) jetty(g, dock.x+12*k, dock.y-21, k+6, 0);
    }
    // 接上正式的橋涵圖以後，涵洞由那邊畫，不要疊兩份
    if (realm.laid) { if (!works) paintCulverts(g, realm, X, Y, TILE); paintBarriers(g, realm, X, Y, TILE); }
    works?.finish(g, this.art, X, Y, TILE);
    // 白蝕：地面慢慢退成沒有畫過的紙
    this.grid(X, Y, 40, 90, (x, y, t) => { const f = realm.fade(x / S, y / S); if (f > 0.02) wash(x, y, 70 + t(3) * 24, 58 + t(4) * 18, '#fdf8e8', min(0.96, f * 0.95)); });
    return el;
  }

  /** 要畫出來的路。長滿草的那幾截走得過去，但是不畫；彎角由 curvedLines 修圓 */
  private shown?: Lines;
  private roadInk(): Lines {
    const { realm } = this;
    return this.shown ??= realm.bare.some((s) => s.length) ? new Lines(realm.roads.lines.flatMap((l, n) => (realm.bare[n]?.length ? without(l, realm.bare[n]) : [l]))) : realm.roads;
  }

  /** 沿著附近的折線每隔幾像素走一步；n 是全線的編號，換一塊也不會變 */
  private along(lines: Lines, X: number, Y: number, gap: number, draw: (x: number, y: number, n: number, angle: number, key: number, segment: number) => void): void {
    const pad = lines === this.realm.rivers ? 192 : lines === this.realm.roads ? 104 : 108;
    // 多留一像素容納浮點誤差，入選後仍逐段用原條件判定。
    for (const block of spans(lines, gap)) {
      if (block.right < X - pad - 1 || block.left > X + TILE + pad + 1 || block.bottom < Y - pad - 1 || block.top > Y + TILE + pad + 1) continue;
      const k = block.line, line = lines.lines[k]!;
      let { rest, n } = block;
      for (let i = block.first; i < block.end; i++) {
        const a = line[i - 1]!, b = line[i]!, len = hypot(b[0] - a[0], b[1] - a[1]) * S, far = a[0] * S < X - pad - len || a[0] * S > X + TILE + pad + len || a[1] * S < Y - pad - len || a[1] * S > Y + TILE + pad + len;
        const angle = far ? 0 : Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (; rest < len; rest += gap, n++) if (!far) draw((a[0] + ((b[0] - a[0]) * rest) / len) * S, (a[1] + ((b[1] - a[1]) * rest) / len) * S, n + k * 7919, angle,k,i-1);
        rest -= len;
      }
    }
  }
  private ripples(g: Paint, X: number, Y: number, lakeOnly=false): void {
    this.grid(X, Y, 15, 20, (x, y, t) => {
      if (lakeOnly && !this.realm.isLake(x/S,y/S)) return;
      const c = this.realm.ground(x / S, y / S); if (c !== '~' && c !== 'b') return;
      g.fillStyle = t(3) < 0.4 ? '#183f4e4c' : '#f0fff758'; g.fillRect(x - 6, y, 1 + t(4) * 12, 0.4 + t(5) * 1.1); if (t(6) > 0.9) g.fillRect(x - 2, y + 3, 1 + 8 * t(7), 0.7);
    });
  }
}
