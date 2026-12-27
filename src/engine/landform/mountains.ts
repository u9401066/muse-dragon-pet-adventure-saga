import type { Pt } from '../realm.ts';
import { groups } from '../../content/peak-groups.ts';
import survey from './summits.json';
import { heights } from './index.ts';
import { islandPeak } from './island.ts';

const sites=new Map(survey.map(p=>[p.at.join(),p]));
export const ranges=groups.map(group=>({
  ...group,
  peaks:group.points.map(([x,y,label])=>{
    const at:Pt=[x,y], site=sites.get(at.join());
    if(!site)throw Error('請重查山頂位置 '+label);
    return {at,label,saddle:site.saddle as Pt|null,higher:site.higher as Pt|null};
  })
}));
export function nearestPeak([x,y]:Pt,reach=7){
  let best;
  for(const group of ranges)for(const peak of group.peaks){
    const distance=Math.hypot(peak.at[0]-x,peak.at[1]-y);
    if(distance<=reach){best={group,peak};reach=distance;}
  }
  return best;
}

export function reliefOf(peak:typeof ranges[number]['peaks'][number]){
  const field=heights(), altitude=field.elevation(...peak.at);
  const base=peak.saddle ? field.elevation(...peak.saddle) : 0;
  const lake=peak.at[0]===islandPeak[0] && peak.at[1]===islandPeak[1];
  return {altitude,base,rise:altitude-base,lake};
}

export type Summit=typeof ranges[number]['peaks'][number];
const byPoint=new Map(ranges.flatMap(g=>g.peaks.map(p=>[p.at.join(),p] as const)));

/** 只留指定海拔以上的地面。鞍部也在這個高度以上時，兩邊的峰才連成一塊。 */
export function above(peak:Summit,level:number) {
  const {elevation}=heights();
  if (elevation(...peak.at)<level)return;
  // 湖底高程尚未勘測。降到湖面以下時也不能把水當成島與陸地間的鞍部。
  if(peak.at[0]===islandPeak[0] && peak.at[1]===islandPeak[1]) return peak;
  while(peak.higher && peak.saddle && elevation(...peak.saddle)>=level){
    peak=byPoint.get(peak.higher.join())!;
  }
  return peak;
}
