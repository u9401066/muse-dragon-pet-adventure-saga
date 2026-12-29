import { paintContact } from '../../../assets/maps/grounding/contact.ts';
import { waterAt } from '../../engine/creeks.ts';
import { SCALE as S, type Realm } from '../../engine/realm.ts';

/** x、y 是路面與橋板交接的世界像素，angle 指向陸地。 */
export interface Abutment { x: number; y: number; angle: number; width: number }
type Channel = (x: number, y: number) => boolean;

/** 斜橋常有一角伸到水面上。從中間分別向左、右量乾岸，遇水就收邊。
 * 不用 ground 判斷，因為河上的橋本身也能走。只在地磚烘焙時取樣。 */
export function drySeat(r: Realm, { x, y, angle, width }: Abutment, channel?: Channel) {
  const c = Math.cos(angle), s = Math.sin(angle), wet = waterAt(r);
  const depth = Math.min(10, width * .18);
  const dry = (across: number, along: number) => {
    const u = (x + s * across + c * along) / S, v = (y - c * across + s * along) / S;
    return r.dryGround(u, v, 2 / S) && !wet(u, v) && !channel?.(u, v);
  };
  const clear = (v: number) => dry(v, 0) && dry(v, -depth) && dry(v, depth);
  if (!clear(0)) return;
  const reach = (sign: number) => {
    let span = 0;
    while (span < width * .7 && clear(sign * (span + 5))) span += 5;
    return span;
  };
  return { left: reach(-1), right: reach(1), depth };
}

export function seatBank(g: CanvasRenderingContext2D, r: Realm, foot: Abutment, channel?: Channel, dryBed = false) {
  const room = drySeat(r, foot, channel);
  if (!room) return;
  const { x, y, angle, width } = foot;
  const biome = r.biomeAt(x / S, y / S, .5);
  const surface = dryBed ? 'soil' : biome === 0 ? 'snow' : biome === 4 ? 'sand' : 'wet';
  g.save();
  g.translate(x, y);
  g.rotate(angle - Math.PI / 2);
  g.beginPath();
  g.rect(-room.left, -room.depth, room.left + room.right, room.depth * 2);
  g.clip();
  paintContact(g, { x: 0, y: 0, width, kind: 'bank', surface,
    seed: Math.round(x) * 31 + Math.round(y), strength: .76 });
  g.restore();
}
