import { paceOf, sample, SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import { widthOf } from '../../maps/station-fit/frame.ts';
import { sizes } from '../../maps/station-fit/sizes.ts';
import { setback } from '../../maps/station-fit/verge.ts';

type Paint = CanvasRenderingContext2D;
// 主景的落腳處，以圖寬為單位。水邊從岸上進站，避開橋洞、筏頭和蚵架。
const thresholds: Record<string, number> = {
  'thousand-steps': -.22, 'smoking-vale': .25, 'swaying-bridge': -.32, 'seashell-pass': .16,
  'green-bamboo': .26, 'oldest-tree': .28, 'gold-lily-slope': .31, 'marble-gorge': -.24,
  'lights-out-hill': .14, 'hundred-ponds': .25, 'moon-gullies': -.15, 'oyster-racks': .32,
  'hanging-pencils': .24, 'spoonbill-marsh': -.31,
};
const sand = new Set(['melon-sandbar','dark-beach','long-net-beach','oyster-racks','hanging-pencils']);
// 主景內已有溪水、潮泥或池塘。只延伸近岸一小圈淺灘，不在通行區另畫一條河。
const shallows: Record<string, number> = {
  'green-bamboo': -.07, 'marble-gorge': .06, 'hundred-ponds': -.14,
  'oyster-racks': -.18, 'hanging-pencils': -.12, 'spoonbill-marsh': .09,
};

function dab(g: Paint, x: number, y: number, w: number, h: number, ink: string) {
  g.save(); g.translate(x,y); g.scale(w,h);
  const color = g.createRadialGradient(0,0,0,0,0,1);
  color.addColorStop(0, ink); color.addColorStop(1, ink.slice(0,7)+'00');
  g.fillStyle = color; g.fillRect(-1,-1,2,2); g.restore();
}

/** 只烘進地面圖磚。與 Country.pitch 共用落點快取，沿路肩漸淡。 */
export function stationPaths(g: Paint, realm: Realm, X: number, Y: number, tile: number) {
  for (const s of realm.stations) {
    const x = s.at[0]*S, y = s.at[1]*S;
    if (s.isle || x < X-900 || x > X+tile+900 || y < Y-900 || y > Y+tile+900) continue;
    const w = widthOf(s.id), [iw,ih] = sizes['st-'+s.id] ?? [256,190];
    const [a,b] = setback(realm, x, y, w, ih*w/iw, false);
    const dx = a + (thresholds[s.id] ?? 0)*w - x, dy = b + 6 - y;
    const soil = sand.has(s.id) ? '#d6ae77' : '#b99568';
    g.save();
    const edge = shallows[s.id];
    if (edge !== undefined) {
      const cx = a + edge*w, span = Math.min(112, w*.31);
      for (let i=-8; i<=8; i++) {
        const u = cx + span*i/8, v = b - 5 + Math.sin(i*.74)*5;
        if (realm.verge(u/S,v/S,2)*S < 39) continue;
        dab(g,u,v,38,27,'#877052bc');
        dab(g,u,v-3,29,17,'#527a76d1');
        g.fillStyle = '#d6ebd394'; g.fillRect(u-9,v+sample(i,x,2)*8,6+sample(i,y,3)*12,1);
      }
    }
    const n = Math.ceil(Math.hypot(dx,dy)/7);
    for (let i=1; i<=n; i++) {
      const t = i/n, u = x + dx*t*(2-t), v = y + dy*t + 28*t*(1-t);
      const ground = realm.ground(u/S,v/S);
      if (ground === 'b' || !paceOf(ground)) break;
      const room = realm.verge(u/S,v/S,2)*S;
      if (room <= 4) continue;
      g.globalAlpha = Math.min(1, (room-4)/30);
      const noise = (k: number) => sample(Math.round(x)+i,Math.round(y),k);
      dab(g,u,v,28+noise(1)*9,22+noise(2)*8,soil+'89');
      for (let j=0;j<3;j++) {
        const px = u + (noise(3+j)-.5)*36, py = v + (noise(6+j)-.5)*20;
        const r = 1.2 + noise(9+j)*3;
        g.beginPath(); g.ellipse(px,py,r,r*.6,noise(12+j)-.5,0,Math.PI*2);
        g.fillStyle = '#644c3482'; g.fill();
        g.fillStyle = '#f6d8a69e'; g.fillRect(px-r*.65,py-r*.54,r*1.3,1);
      }
    }
    g.restore();
  }
}
