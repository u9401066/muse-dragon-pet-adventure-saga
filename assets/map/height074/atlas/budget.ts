// 供劇情、美術與地理誌一起驗收的情境。桶容量、用水、炭耗與年生長量不是劇情定值。
import { cells,charcoal } from './survey.ts';

export function waterDay(bucketLitres:number,share:number) {
  const available=Math.floor(125*share);
  // 第三井停供飲用後專供洗礦。第五、六井調撥的總量不能超過兩口井的當日餘額。
  const demand=290*20;
  const people=Math.ceil(demand/bucketLitres);
  const short=Math.max(0,people-6*available);
  const extra=Math.min(2*available,Math.max(0,6*available-people));
  return {available,people,short,extra,unused:Math.max(0,6*available-people-extra),
    washCap:short?0:available+extra};
}
export const bins=[
  {name:'北倉鎮',people:500,scoops:2,days:90},
  {name:'七井',people:290,scoops:2,days:90},
  {name:'衡塔待發',people:2000,scoops:2,days:90},
  {name:'全國備糧',people:13500,scoops:2,days:9},
  {name:'國一廣場',people:12000,scoops:1.5,days:9}
].map(a=>({...a,bags:a.people*a.scoops*a.days/90}));
const workable=cells.length*6.25*.1;
export const fuel=[[2,8,.2,1],[2,12,.15,.6]].map(([iron,ratio,yieldRate,growth])=>{
  const scenario=charcoal(iron!,ratio!,yieldRate!,growth!);
  return {...scenario,workable,capacity:workable/scenario.area*scenario.iron};
});
if(import.meta.main){
  console.table(bins);console.table(fuel);
  console.table([1,.8,.7].map(q=>waterDay(10,q)));
}
