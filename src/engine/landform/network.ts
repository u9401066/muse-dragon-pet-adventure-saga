import grid from './drainage.json';
import type { Pt } from '../realm.ts';
import kingdom from '../../content/maps/kingdom.json';

// 首格、八鄰格步向、末格集水面積與年平均流量、下游。0 至 4 為河段表，5 入鏡湖，6 直接入海。
const w=kingdom.size[0]!, step=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
export function inferredStreams() {
  return (grid as [number,string,number,number,number][]).map(([first,dirs,area,flow,sink])=>{
    const point=(p:number):Pt=>[p%w+.5,Math.floor(p/w)+.5];
    const path=[point(first)];
    let p=first;
    for(const digit of dirs) { p+=step[Number(digit)]!; path.push(point(p)); }
    return {path,area,flow,sink};
  });
}
