import type { Zone } from '../../../src/content/schema.ts';
import { groundAt, TILE } from '../../../src/engine/map.ts';
import { surface } from '../terrain048/terrain.ts';

/** 只選已有道路中，石板接上泥路的位置。橋面、岸邊、牆腳都不跨越。 */
export function joins(zone: Zone) {
  const seams: { x: number; y: number; turn: number }[] = [];
  const road = (c: number, r: number) => {
    const t = zone.rows[r]?.[c];
    return t === '=' || t === ':' ? groundAt(zone,c,r) : null;
  };
  for (let r=0; r<zone.rows.length; r++) for (let c=0; c<zone.rows[r]!.length; c++) {
    if (road(c,r) !== 'dirt') continue;
    for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]] as const) {
      const next = road(c+dx,r+dy);
      if (next === 'flag' || next === 'cobble') {
        seams.push({ x: (c+.5+dx/2)*TILE, y: (r+.5+dy/2)*TILE, turn: Math.atan2(dy,dx) });
      }
    }
  }
  return seams;
}

/** 在地面烘焙時加入踩鬆的碎石。每處固定種子，重進場景不換位置。 */
export function softenJoins(g: CanvasRenderingContext2D, zone: Zone) {
  const dirt = surface(zone, zone.rows.length).is('dirt');
  for (const {x,y,turn} of joins(zone)) {
    // 改鋪泥地的幾格沒有石板邊
    if (dirt(Math.floor((x+Math.cos(turn)*TILE/2)/TILE), Math.floor((y+Math.sin(turn)*TILE/2)/TILE))) continue;
    let seed = x * 167 + y;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    g.save(); g.translate(x,y); g.rotate(turn);
    const dust = g.createRadialGradient(0,0,1,0,0,24);
    dust.addColorStop(0,zone.ground === 'snow' ? '#ccd2da6b' : '#9d774a67');
    dust.addColorStop(1,'#ad926000');
    g.fillStyle = dust; g.fillRect(-24,-24,48,48);
    for (let i=0; i<25; i++) {
      const u = 5-random()*18, v = random()*42-21, radius = (.5+random()*2.2)*(u+22)/22;
      g.fillStyle = '#32271888'; g.beginPath(); g.ellipse(u,v,radius+.4,radius*.7+.4,0,0,Math.PI*2); g.fill();
      g.fillStyle = i%2 ? '#c4b59dbc' : '#978d7bec';
      g.beginPath(); g.ellipse(u-.3,v-.3,radius,radius*.68,0,0,Math.PI*2); g.fill();
    }
    g.restore();
  }
}
