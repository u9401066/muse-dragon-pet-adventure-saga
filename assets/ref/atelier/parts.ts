import { stepMount, walkingKey, type Layer, type Mount, type PinFile } from '../../battle/worn/placement.ts';

export const slotNames={weapon:'武器',shield:'盾牌',charm:'胸飾',helm:'頭盔',cape:'龍披肩',bell:'龍鈴',crest:'龍冠'};
export const humans=['road-3-coat','road-3','sylvie','road-3-helm'];
export const dragons=['dragon','juvenile','young','adult','ancient'];
export const names:Record<string,string>={
  'road-3-coat':'旅衣','road-3':'旅衣與雨盔',sylvie:'禮甲','road-3-helm':'禮甲與雨盔',
  dragon:'幼龍',juvenile:'少年龍',young:'青年龍',adult:'成龍',ancient:'古龍',
};
export const isPet=(slot:Layer)=>['cape','bell','crest'].includes(slot);
export const bodies=(slot:Layer,walk:boolean)=>isPet(slot)?dragons.slice(0,walk?2:5):humans.filter(key=>slot!=='helm'||key==='sylvie'||key==='road-3-coat');
export const actions=(slot:Layer)=>isPet(slot)?['idle','breath','hurt']:['idle','windup','attack','guard','hurt'];
export const captions:Record<string,string>={idle:'待機',breath:'吐息',windup:'舉劍',attack:'揮劍',guard:'格擋',hurt:'受擊'};
export const faces=['','-side','-back'];
export type Part={name:string;slot:Layer; blade?:readonly number[]|undefined;points:Record<string,Mount>;clip?:readonly (readonly [number,number])[]|undefined};
export type Parts=Record<string,Part>;
export const limits=(key:string)=>{const d=key.startsWith('walk-')?24:100;return {x:[-d,d],y:[-d,d],scale:[50,160],turn:[-90,90]} as const;};
const object=(v:unknown):v is Record<string,unknown>=>!!v && typeof v==='object' && !Array.isArray(v);
export function pinKeys(part:Part,id:string){
  const keys=Object.keys(part.points);
  for(const actor of bodies(part.slot,true))for(const face of faces){
    if(stepMount(actor,face,-1,part.slot,id))keys.push(walkingKey(actor,face));
  }
  return keys;
}
export function checkPins(input:unknown,parts:Parts):asserts input is PinFile {
  if(!object(input))throw Error('請選擇掛點校正檔');
  for(const [id,poses] of Object.entries(input)){
    if(!Object.hasOwn(parts,id)||!object(poses))throw Error('找不到這件裝備「'+id+'」');
    const part=parts[id]!;
    const keys=new Set(pinKeys(part,id));
    for(const [key,delta] of Object.entries(poses)){
      if(!keys.has(key)||!object(delta)||Object.keys(delta).length!==4)throw Error('掛點欄位或姿勢不符「'+key+'」');
      for(const [k,[lo,hi]] of Object.entries(limits(key))){
        const n=delta[k];
        if(typeof n!=='number'||!Number.isInteger(n)||n<lo||n>hi)throw Error(key+' 的 '+k+' 超出範圍');
      }
    }
  }
}
