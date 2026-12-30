import { sourceHeight } from '../../../assets/maps/grounding/community.ts';
import { approaches, type Bed } from '../../engine/creeks.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { spans } from '../../../assets/map/kingdom048/segments.ts';
import { nativeSpan } from '../../../assets/maps/turns/roadside.ts';
import { habitatElevation } from '../../engine/landform/ecology.ts';
import { tributaries } from '../../engine/landform/tributaries.ts';
import { snowOn } from '../../../assets/map/daylight/weather.ts';
import { vegetationAt } from './vegetation.ts';
import { channels, creekHalf, feeders, inCreek } from '../../engine/landform/streams.ts';
import { HALF, SCALE as S, sample, type Realm } from '../../engine/realm.ts';
import type { Art, Growth } from './land.ts';

const gap = 36;
const height = (key: string, t: number) =>
  key.startsWith('rock-') ? 11 + t * 11 :
  21 + t * 15;

/** 河岸散景。輸入、回傳及 open 都是世界像素。跨磚候選交給 scatter 的 spaced 去重。 */
export function riparian(r: Realm, X: number, Y: number, tile: number, halo: number,
  art: Art, open: (x: number, y: number, room: number) => boolean): Growth[] {
  const out: Growth[] = [];
  const left = X - halo, right = X + tile + halo, top = Y - halo, bottom = Y + tile + halo;
  // 河心到樹腳最多半河寬 + 圖幅半對角 + 岸上退距 + 半棵樹高，另留縱向抖動。
  const pad = 256;
  // 路尾劇情另有手工鋪的河口、濕地與引道，沒有收在主河線內。
  // 只有選出第一個候選點時才收集這一小塊可能壓到的圖幅。
  let local: Bed[] | undefined;
  function besideStory(x: number, y: number, room: number) {
    if (!local) {
      local = [];
      for (const place of approaches(r)) {
        for (const line of [place.bed,place.path]) for (const b of line) {
          const reach = b.radius + pad;
          if (b.x >= left-reach && b.x <= right+reach && b.y >= top-reach && b.y <= bottom+reach) local.push(b);
        }
      }
    }
    return local.some(b => (b.x-x)**2 + (b.y-y)**2 < (b.radius+room+8)**2);
  }
  for (const water of [r.rivers, channels, feeders]) {
    const creek = water !== r.rivers;
    for (const block of spans(water, gap)) {
      if (block.right < left-pad || block.left > right+pad || block.bottom < top-pad || block.top > bottom+pad) continue;
      const k = block.line, points = water.lines[k]!;
      const half = (water === feeders ? tributaries[k]!.half : creek ? creekHalf[k]! : HALF.river) * S;
      const lake = !creek && k === water.lines.length-1;
      let { rest, n } = block;
      for (let j = block.first; j < block.end; j++) {
        const a = points[j-1]!, b = points[j]!;
        const len = Math.hypot(b[0]-a[0], b[1]-a[1]) * S;
        for (; rest < len; rest += gap, n++) {
          const dx = (b[0]-a[0])*S/len, dy = (b[1]-a[1])*S/len;
          const px = a[0]*S + dx*rest, py = a[1]*S + dy*rest;
          if (px < left-pad || px > right+pad || py < top-pad || py > bottom+pad) continue;
          for (let side = -1; side <= 1; side += 2) {
            // 每段分別抽兩岸的疏密，留下整段空灘。小溪偏碎石，湖灣的芒草較成片。
            const id = (water === feeders ? 900 : creek ? 500 : 100) + k*2 + side;
            const patch = sample(Math.floor(n/6),id,437);
            if (sample(n,id,438) > .10 + .73*patch*patch) continue;
            const t = sample(n,id,439);
            // 河心是水，不能拿來選草。先在同側灘地挑種類，量完圖幅再驗真正的落腳處。
            const bank=side*(half+26);
            const options = vegetationAt(r,(px-dy*bank)/S,(py+dx*bank)/S,sample(n,id,446)).low;
            if (!options.length) continue;
            // 陡岸才有伸入谷中的大石，低地彎岸留下草灘。
            const bed=habitatElevation(px/S,py/S);
            const rise=habitatElevation(px/S-dy*side*3,py/S+dx*side*3)-bed;
            const shelf=rise>42 && t<Math.min(.68,rise/150);
            const key = shelf ? (snowOn(sun,px/S,py/S,bed)>.5?'snow-rock':t<.24?'crag':'basalt') : creek && t < .32 ? (t < .16 ? 'rock-a' : 'rock-b') :
              lake && options.includes('reed') && t < .36 ? 'reed' :
              options[Math.floor(sample(n,id,441)*options.length)]!;
            const img = art[key];
            if (!img?.naturalWidth || !img.naturalHeight) continue;
            const h = nativeSpan(shelf?42+sample(n,id,442)*37:height(key,sample(n,id,442)),sourceHeight(key,img.naturalHeight));
            const w = h*img.naturalWidth/img.naturalHeight;
            const room = Math.hypot(w,h)/2 + 3;
            const offset = side*(half + room + 3 + sample(n,id,443)*21);
            const along = (sample(n,id,444)-.5)*21;
            const x = px + dx*along - dy*offset, cy = py + dy*along + dx*offset, y = cy + h/2;
            if (x < left || x >= right || y < top || y >= bottom) continue;
            // 以圖幅外接圓檢查另一岸、彎道、匯流和橋頭。以樹腳排序，保留路肩。
            const u = x/S, v = cy/S, margin = room/S;
            if (!r.dryLand(u,v,margin) || inCreek(u,v,margin) ||
                r.verge(u,v,4) < margin+.45 || r.bridges.some(b => (u-b.at[0])**2+(v-b.at[1])**2 < (margin+3.25)**2) ||
                !open(x,cy,room) || !open(x,y,room) || besideStory(x,cy,room)) continue;
            const g = r.ground(u,y/S);
            if (g !== '.' && g !== 't') continue;
            out.push({ key, x, y, w, h, flip: sample(n,id,445) < .5 });
          }
        }
        rest -= len;
      }
    }
  }
  return out;
}
