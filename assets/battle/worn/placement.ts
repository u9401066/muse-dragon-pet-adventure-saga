import { walkingHead } from '../../map/party/head.ts';
import { fitHelm } from './headwear.ts';
import { inherits } from './templates.ts';
import saved from './pins.ts';

export type Mount = {x:number; y:number; width:number; angle:number; originX:number; originY:number};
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
  const side=face==='-side', back=face==='-back', moving=frame>=0;
  const t=frame*Math.PI/4, sway=moving?Math.cos(t):0, drop=moving?Math.sin(t*2)*2:0;
  const at=(x:number,y:number,width:number,angle=0)=>({x,y,width,angle,originX:.5,originY:.5});
  if(slot==='helm') {
    const head = walkingHead(actor, face, frame);
    // 正背圖在同一個方格內對準額頭 (64,88)，含髮頭寬 78，皆以 128 為準。
    if(head && paired && !side)
      return {...head, originY:88/128, width:head.width*128/78};
    return head && fitHelm(id, head);
  }
  if(slot==='weapon')return at(side?111:back?146:90,(back?108:155)+drop,99,back?-.2:side?-1.25:2.65);
  if(slot==='shield')return at(side?128+sway*10:back?123:161,(back?99:124)+drop,68,side?-.18+sway*.12:.04);
  if(slot==='charm')return back?undefined:at(side?148:128,82+drop,19);
  const small=actor==='dragon', bob=moving?Math.sin(frame*Math.PI/2)*(small?1:2):0;
  const x=!side?128:moving?(small?151:187):(small?140:162);
  const y=(moving&&side?small?172:114:small?174:112)+bob;
  if(slot==='cape')return at(side?x-(moving?small?15:23:small?12:28):x,y+(small?5:12),(small?37:72)*((inherits(id) ?? id) === 'guard-scarf' ? .72 : 1));
  if(back)return;
  if(slot==='bell')return at(x+(side?small?9:18:0),y+(small?12:21),small?17:31);
  return at(side?(moving?small?152:193:small?156:198):128,(small?moving&&side?143:151:side?53:65)+bob,small?20:37);
}
