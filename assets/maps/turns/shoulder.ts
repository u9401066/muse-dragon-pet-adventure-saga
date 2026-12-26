import type { Zone } from '../../../src/content/schema.ts';
import { standTiles, TILE } from '../../../src/engine/map.ts';

const isRoad = (tile?: string) => tile === '=' || tile === ':' || tile === 'B';

/** 主路的內角、出入口、人物與互動物四周留空。低草只在路邊落腳。 */
export function vergeOf(zone: Zone) {
  const reserved = new Set<string>([zone.spawn.join()]);
  for (const o of zone.objects) {
    for (const p of o.path ?? []) reserved.add(p.join());
    if (o.kind === 'building' && !o.door) continue;
    for (const p of standTiles(o)) reserved.add(p.join());
  }
  for (const exit of zone.exits ?? []) reserved.add(exit.at.join());
  return (c: number, r: number) => {
    const l = zone.rows[r]?.[c-1], right = zone.rows[r]?.[c+1];
    const t = zone.rows[r-1]?.[c], b = zone.rows[r+1]?.[c];
    if (reserved.has(c+','+r) || [l,right,t,b].includes('B') ||
        [l,right,t,b].filter(isRoad).length > 1) return 0;
    if ([l,right,t,b].some(isRoad)) return 17;
    return 40;
  };
}

/** 在泥土和草地交界做淺溝，頭尾漸收，不在轉角、橋頭或路面畫一道硬線。 */
export function bank(g: CanvasRenderingContext2D, c: number, r: number, side: number, snow: boolean) {
  const x = c*TILE+TILE/2, y = r*TILE+TILE/2, t = (c*19+r*13+side*7)%11;
  g.save();
  g.translate(x,y); g.rotate(side*Math.PI/2);
  const wash = g.createLinearGradient(0,-24,0,24);
  wash.addColorStop(0,'#33210c00');
  wash.addColorStop(.37,snow?'#60779c4a':'#3d271950');
  wash.addColorStop(1,'#33210c00');
  g.fillStyle = wash;
  g.beginPath(); g.moveTo(24,-24);
  g.quadraticCurveTo(25 + t*.4,1,24,24);
  g.quadraticCurveTo(35 + t*.4,0,24,-24);
  g.fill();
  g.fillStyle = snow?'#fcfaff94':'#f9da9370';
  for (let i=0; i<5; i++) {
    const v = ((i*13+t*5)%32)-16;
    g.fillRect(28 + Math.cos(v*.43)*2,v,1+(t+i)%3,.8);
  }
  g.restore();
}
