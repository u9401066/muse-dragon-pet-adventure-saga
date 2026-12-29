import type { Card } from './rules.ts';
import { sites } from '../../../docs/ruins090/sites.json';
// 長、寬、高為試放估值。地面深度投影 0.55，腳點在占地中心。
export const cards:Card[]=[
 {id:'door',image:'draft/door',foot:[.5,.5565],metres:{width:2.4,depth:3.5,height:.245},
  solid:true,light:null,variants:{},review:'試放／門／01',region:'月牙荒地',era:'古文明',space:'室外',
  habitats:['岩坡','草原','乾坡'],minWeight:.25,slopeDeg:8,water:[12,4096],road:[296.5,373],repeat:{limit:1,gap:600}},
 {id:'tickle',image:'draft/wall',foot:[.5,.9055],metres:{width:3.8,depth:.72,height:1.7},
  solid:true,light:null,variants:{},review:'試放／牆／01',region:'七井礦場',era:'古文明',space:'室外',
  habitats:['山地','乾坡','岩坡'],minWeight:.25,slopeDeg:24,water:[15,4096],road:[18,370],repeat:{limit:1,gap:640}},
];
export function record(key:string) {
  const card=cards.find(c=>c.id===key||sites.find(s=>s.id===c.id)?.name===key);
  if(!card)throw Error('請選 door 或 tickle');
  return {card,site:sites.find(s=>s.id===card.id)!};
}
