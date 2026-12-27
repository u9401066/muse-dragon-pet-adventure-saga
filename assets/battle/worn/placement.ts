import { carry, type Wrist } from './grip.ts';
import { walkingHead } from '../../map/party/head.ts';
import { fitHelm } from './headwear.ts';
import { walkingArms } from '../../map/party/arms.ts';
import { walkingTack } from '../../map/party/trappings.ts';
import { fitBlade, fitShield } from './blade.ts';
import saved from './pins.ts';

export type Mount = {x:number; y:number; width:number; angle:number; originX:number; originY:number; wrist?:Wrist};
export type Shift = {x:number; y:number; scale:number; turn:number};
export type PinFile = Record<string, Record<string,Shift>>;
export const equipped:PinFile = saved;
export const zero:Shift = {x:0,y:0,scale:100,turn:0};
export function adjust(point:Mount, shift?:Shift):Mount {
  return !shift ? point : {...point, x:point.x+shift.x, y:point.y+shift.y,
    width:point.width*shift.scale/100, angle:point.angle+shift.turn*Math.PI/180};
}

export type Layer = 'helm'|'weapon'|'shield'|'charm'|'cape'|'crest'|'bell';
export const walkingKey=(actor:string,face:string)=>'walk-'+actor+(face||'-front');

/** 地圖校正量套在每一格原有的動作上，仍保留擺臂與振翅的位移。 */
export function stepMount(actor:string, face:string, frame:number, slot:Layer, id:string, paired=false):Mount|undefined {
  if(slot==='helm') {
    const head = walkingHead(actor, face, frame);
    // 正背圖在同一個方格內對準額頭 (64,88)，含髮頭寬 78，皆以 128 為準。
    if(head && paired && face !== '-side')
      return {...head, originY:88/128, width:head.width*128/78};
    return head && fitHelm(id, head);
  }
  if(slot==='cape' || slot==='crest' || slot==='bell')
    return walkingTack(actor, face, frame, slot, id);
  const arm = walkingArms(actor, face, frame, slot);
  if(!arm) return;
  if(slot==='shield') return fitShield(id,arm);
  if(slot==='charm') return arm;
  const { angle, handle, width, turn } = carry(id,face,arm);
  const m = fitBlade(id,{...arm,width,angle});
  const grip = angle-m.angle;
  return { ...m, wrist:{x:arm.x,y:arm.y,turn},
    originX:m.originX-handle*Math.cos(grip)/m.width, originY:m.originY-handle*Math.sin(grip)/m.width };
}
