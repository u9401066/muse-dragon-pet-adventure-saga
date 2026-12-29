import type { ZoneObject } from '../../../src/content/schema.ts';
import type { Sheet } from '../../../src/ui/world/props.ts';
import * as a from './a/sheet.ts';
import * as b from './b/sheet.ts';
import * as c from './c/sheet.ts';

import * as d from './d/sheet.ts';
import * as e from './e/sheet.ts';
import * as f from './f/sheet.ts';
import * as g from './g/sheet.ts';

type Region = {
  art:Record<string,Sheet>;
  houses:Record<string,Record<string,string>>;
  props:Record<string,Sheet>;
};
const parts:Region[]=[a,b,c,d,e,f,{art:{},houses:{},props:g.props}];
export const art:Record<string,Sheet>={'town-qa-wind-wing':a.stairWing};
export const props:Record<string,Sheet>={};
export const houses:Region['houses']={};
// 跨年級的同一棟保留原代號；從北倉看衡塔和走到塔下用同一張原畫。
for (const part of parts) {
  for (const [id,sheet] of Object.entries(part.props)) props['detail-street-'+id]=sheet;
  for (const [id,sheet] of Object.entries(part.art)) {
    const name=id==='qb-balance'?'scaleTower':id==='qa-candles'?'candles':id;
    art['town-'+name]=sheet;
  }
  for(const [zone,buildings] of Object.entries(part.houses)){
    const list=houses[zone]??={};
    for(const [id,key] of Object.entries(buildings)){
      list[id]=key==='qb-balance'?'scaleTower':key==='qa-candles'?'candles':key;
    }
  }
}

export const towerLit=(done:readonly string[])=>done.includes('m6-first-hello');
export const pearDoorOpen=(done:readonly string[])=>done.includes('ch-g7-two-say-the-same');
export function streetDetail(o:ZoneObject,done:readonly string[]){
  if(o.kind!=='clue')return;
  if(o.id==='great-lamp')return towerLit(done)?'town-qc-great-lit':'town-qc-great-dark';
  if(o.id==='trough' && o.name==='羊喝水的木槽')return 'detail-street-sheep-trough';
  const id='detail-street-'+o.id;
  if(props[id])return id;
}
