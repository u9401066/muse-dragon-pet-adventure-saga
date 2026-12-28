import grid from './drainage.json';
import { decodeSteps } from './steps.ts';
import kingdom from '../../content/maps/kingdom.json';

// 首格、細分坡向、末格集水面積與年平均流量、下游。0 至 4 為河段表，5 入鏡湖，6 直接入海。
const w=kingdom.size[0]!;
export function inferredStreams() {
  return (grid as [number,string,number,number,number][]).map(([first,dirs,area,flow,sink])=>{
    const path=decodeSteps(first%w+.5,Math.floor(first/w)+.5,dirs);
    return {path,area,flow,sink};
  });
}
