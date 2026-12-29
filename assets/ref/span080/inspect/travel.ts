import type { journeys } from '../plan082.ts';
// 梨坡關改為支路端點。正式旅程序列換檔後不再插入。
export function segments(j:typeof journeys[number]){
  const ids=j.segments.slice();
  if(j.from==='梨坡關' && ['pass-bridge','pass-gate'].includes(ids[0]!))ids.unshift('pass-spur');
  if(j.to==='梨坡關' && ['ferry-pass-2','pass-gate'].includes(ids.at(-1)!))ids.push('pass-spur');
  return ids;
}
