import { latLon } from '../map.ts';
import kingdom from '../../content/maps/kingdom.json';
import type { Field } from './index.ts';

const geo={ geo:kingdom.geo, center:{...kingdom.center, at: kingdom.center.at as [number,number]} };
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));

/** 王國氣候草案。西風為主，夏天也有東南方海風。以附近山勢估算迎風抬升與背風減雨。 */
export function climate(field:Field,x:number,y:number) {
  const {lat}=latLon(geo,[x,y]), z=field.elevation(x,y);
  const wind=(dx:number,dy:number)=>{
    const up=(km:number)=>field.elevation(x+dx*km/geo.geo.kmPerUnit,y+dy*km/geo.geo.kmPerUnit);
    const near=up(6), mid=up(15), far=up(30);
    const rise=Math.max(0,z-(near+mid)/2), barrier=Math.max(0,near-z,mid-z,.6*(far-z));
    return clamp(1+.00062*rise-.00034*barrier,.42,2.45);
  };
  const west=wind(-1,0), sea=wind(.8,.6);
  // 春夏秋冬的低地基準降水與兩個來風方向的權重。降雪折成等量的水。
  const seasons=[280*(west*.8+sea*.2),350*(west*.3+sea*.7),310*(west*.6+sea*.4),240*west];
  const rain=seasons.reduce((a,b)=>a+b,0);
  const mean=13-(lat-42)*.75-z*.006;
  const runoff=rain*clamp(.5+(13-mean)*.012+(rain-1180)*.00012,.25,.83);
  return {lat,mean,seasons,rain,runoff,west,sea};
}
