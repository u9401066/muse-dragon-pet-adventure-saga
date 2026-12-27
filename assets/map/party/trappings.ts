import type { Mount } from '../../battle/worn/placement.ts';
import { inherits } from '../../battle/worn/templates.ts';

/** 256 方格內的領扣、額心。第一組是站姿，之後八步。背面只量頸後領口。 */
type Point = readonly [x: number, y: number];
type Step = readonly [...Point, ...Point];
type Cycle<T> = readonly [T, T, T, T, T, T, T, T, T];
type Anchors = { front: Cycle<Step>; side: Cycle<Step>; back: Cycle<Point> };
const dragon: Anchors = {
  front: [
    [130,180,128,153], [128,180,128,153], [129,179,128,154], [129,180,128,153], [129,178,128,152],
    [129,180,128,153], [130,180,129,153], [130,181,129,154], [128,181,128,154],
  ],
  side: [
    [149,181,150,146], [156,186,158,150], [157,184,158,149], [158,184,159,148], [158,180,159,146],
    [156,185,158,149], [158,184,159,148], [160,187,159,151], [157,186,158,150],
  ],
  back: [[128,172],[128,172],[127,172],[127,169],[127,169],[127,169],[129,170],[127,172],[127,171]],
};
const juvenile: Anchors = {
  front: [
    [139,125,130,59], [135,127,127,60], [138,129,129,62], [136,130,128,62], [137,125,128,59],
    [135,127,129,60], [138,125,128,59], [137,128,129,61], [138,127,129,60],
  ],
  side: [
    [196,126,192,52], [204,134,202,58], [203,134,202,58], [203,134,202,58], [207,133,204,57],
    [204,135,203,58], [205,134,202,58], [204,135,202,58], [206,133,204,57],
  ],
  back: [[127,96],[132,100],[133,102],[132,100],[131,99],[132,102],[134,99],[135,100],[131,102]],
};

/** 背向看不到胸鈴或額帶。側向披風掛在右上領扣，直式披風與圍巾從頸根垂下。 */
export function walkingTack(actor:string, face:string, frame:number, slot:'cape'|'bell'|'crest', id:string):Mount|undefined {
  const small=actor==='dragon', anchors=small?dragon:actor==='juvenile'?juvenile:undefined;
  if(!anchors)return;
  const i=frame+1, side=face==='-side', back=face==='-back';
  const views=side?anchors.side:anchors.front;
  const pose=views[i] ?? views[0];
  const [x,y]=back?(anchors.back[i] ?? anchors.back[0]):pose;
  const item=inherits(id) ?? id;
  const at=(x:number,y:number,width:number,angle=0,originX=.5,originY=.5)=>({x,y,width,angle,originX,originY});
  if(slot==='cape'){
    const center=side?x:back?x:x-(small?1:9);
    if(item==='guard-scarf')return at(center-(side?(small?5:10):0),y-(small?3:7),small?29:55,side ? .1 : 0,.50,.26);
    if(side)return at(x,y,small?42:80,-.08,.87,.38);
    // 直式圖的領口不一定在正中央，取領口而非下襬對準背脊。
    const bias = item==='sail-cape' ? .64:
      ['wool-cape','no-hiding-cape','oat-sack-cape','oilcloth-cape','never-rained-cape','thunderfeather-cape'].includes(item) ? .62 : .5;
    return at(center,y-(back?0:small?5:12),back ? (small ? 43 : 79) : (small ? 50 : 88),0,back ? bias : .5,item==='fog-rope-cape' ? .36 : .2);
  }
  if(back)return;
  if(slot==='bell')return at(x,y,small?13:24,0,.5,.12);
  const [, ,hx,hy]=pose;
  if(item==='wind-feather-crest')return at(hx,hy,small?14:25,side ? .19 : 0,side ? .65 : .5,.43);
  const raised=['nodding-crest','spoonbill-crest','no-glow-crest','worn-quill-crest'].includes(item);
  return at(hx,hy-(raised ? (small ? 3 : 7) : (small ? 1 : 2)),small?17:31,side ? .19 : 0,.5,.56);
}
