import { paintContact } from '../../../assets/maps/grounding/contact.ts';
import { waterAt } from '../../engine/creeks.ts';
import { SCALE as S, sample, type Realm } from '../../engine/realm.ts';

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
  const left=reach(-1), right=reach(1);
  // 只沿完整橋板的兩側砌翼牆。跳板與踏石不砌，狹岸獨立縮短。
  // 沿橋向外每 4 像素量一次兩側乾地，離開車行帶後漸向路肩張開。
  const wings:{side:number;length:number}[]=[];
  if(width>=62)for(const side of [-1,1]){
    if((side<0?left:right)<width/2+6)continue;
    let length=0;
    for(let d=0;d<=32;d+=4) {
      const a=width/2+d*.24;
      if(!dry(side*(a-5),d)||!dry(side*(a+6),d))break;
      length=d;
    }
    if(length>=12)wings.push({side,length});
  }
  return { left, right, depth, wings };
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
  const seed=Math.round(x)*31+Math.round(y);
  for(const {side,length} of room.wings){
    g.save();
    g.translate(side*width/2,0);
    g.transform(side,0,side*.24,1,0,0);
    // 外側護腳石漸小，頂面反光沿世界左上方。局部正 y 一律朝岸。
    const light=side*(Math.cos(angle)-Math.sin(angle));
    const shade=g.createLinearGradient(0,0,0,length);
    shade.addColorStop(0,'#211b15bd');shade.addColorStop(1,'#33211700');
    g.fillStyle=shade;g.fillRect(-5,0,11,length);
    for(let d=0;d<length-3;d+=8){
      const h=Math.min(7.6,length-d), w=4.6-2*d/length;
      const u=(sample(seed,side,d)-.5)*1.2;
      g.fillStyle='#413c30';g.fillRect(u-w,d,2*w,h);
      g.fillStyle=biome===0?'#9fa6a6':sample(seed,d,side)<.5?'#8b826c':'#766e5e';
      g.beginPath();g.moveTo(u-w,d+1);g.lineTo(u+w-1,d);g.lineTo(u+w,d+h-2);
      g.lineTo(u-w+1,d+h-1);g.fill();
      g.fillStyle=biome===0?'#f0f4f6ac':'#e9d29b9c';
      g.fillRect(u+light*w*.5-.6,d+1.2,1.2,h*.53);
    }
    g.restore();
  }
  g.beginPath();
  g.rect(-room.left, -room.depth, room.left + room.right, room.depth * 2);
  g.clip();
  paintContact(g, { x: 0, y: 0, width, kind: 'bank', surface,
    seed, strength: .82 });
  g.restore();
}
