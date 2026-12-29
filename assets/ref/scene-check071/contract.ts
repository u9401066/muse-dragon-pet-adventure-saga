/** 與引擎共用格距、身高尺、門檻校正和尋路。此模組只在開發機使用。 */
import {readFileSync} from 'node:fs';
import {indoorOffsets} from '../../map/interior/sheet.ts';
import { createHash } from 'node:crypto';
import { TILE, routeTo, approach, gatesOf, roomZone, standTiles } from '../../../src/engine/map.ts';
import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { PER_METER, SHEET_SCALE } from '../../map/scale.ts';
import { facadeSize } from '../../map/ratio048/facades.ts';
import { towns } from '../../map/millstone/scenery.ts';
import { SHEETS, spriteOf, bodyOf } from '../../../src/ui/world/props.ts';
import { relative } from 'node:path';

export const digest = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
export const ruler = { tile: TILE, metre: PER_METER, source: PER_METER/SHEET_SCALE, adult: 1.6, door: 1.9 };
export function anchor(o: ZoneObject) {
  const [w,h] = o.size ?? [1,1], [c,r] = o.at;
  const actor = o.kind === 'npc' || o.kind === 'foe';
  const building = o.kind === 'building';
  const x = (c+w/2)*TILE, base = (r+h)*TILE;
  const y = base + (actor ? 0 : building ? 2 : -3);
  return { x, base, y, depth: actor ? null : y-(building?8:0) };
}
export function texture(o: ZoneObject, zone: string, outdoors: boolean) {
  const house = outdoors && o.kind==='building' && towns[zone]?.houses[o.id];
  const raw = house ? 'town-'+house : o.kind==='npc' ? bodyOf(o) : spriteOf(o);
  const key = SHEETS[raw] ? raw : raw.replace(/-lit$/,'');
  const sheet = SHEETS[key];
  const file = sheet && relative(process.cwd(),sheet.url);
  return { key, sheet, file };
}

export function inspect(z: Zone, room: string|null, images: Map<string,{sha:string,dim?:number[]}>) {
  const map=room?roomZone(z,room):z;
  const path=(goals:[number,number][])=>routeTo(map,(map.spawn[0]+.5)*TILE,(map.spawn[1]+.5)*TILE,goals);
  const gates=gatesOf(z,room).map(g=>{
    const tile=approach(map,g).tile;
    return {id:g.id,at:tile, reachable:path([tile]).length>0};
  });
  const places=map.objects.map(o=>{
    const {key,sheet,file}=texture(o,z.id,!room), image=file?images.get(file):undefined;
    const a=anchor(o);
    // 跟 ZoneScene.stand 共用牆邊的局部校正。碰撞格和門檻不跟著圖移動。
    const [dx,dy]=room&&indoorOffsets[o.id]||[0,0];
    const x=a.x+(key==='town-qf-mill-side'?-34:dx),base=a.base,y=a.y+dy,depth=a.depth===null?null:a.depth+dy;
    const route=path(standTiles(o));
    const [w,h]=image?.dim??[];
    let rect=null;
    if (sheet && w && h && depth!==null) {
      const {width,height,foot}=facadeSize(key,sheet,{width:w,height:h});
      rect={left:x-width/2,top:y-height*foot,width,height,foot};
    }
    return { id:o.id, name:o.name, kind:o.kind, at:o.at, size:o.size??[1,1],key,file:file??null,
      sha:image?.sha??null,x,base,y,depth,rect,stand:route.at(-1)??null,door:o.door?.at };
  });
  return {scene:z.id+'/'+(room??'@'),name:map.name,gates,places,
    signature:digest(JSON.stringify([ruler,map.rows,map.spawn,map.objects,places,gates]))};
}

export function engineSignature(){
  return digest(['assets/map/scale.ts','assets/map/ratio048/facades.ts','src/ui/world/ZoneScene.ts',
  'src/ui/world/walker.ts','src/ui/world/aloft.ts','src/ui/world/ground.ts',
  'assets/map/millstone/streets.ts','assets/map/streets/index.ts',
  'assets/map/rooms069/rooms.ts','assets/map/rooms069/floor.ts','assets/map/terrain048/wood.ts',
  'assets/ref/scene-check071/contract.ts'].map(f=>digest(readFileSync(f))).join());
}
