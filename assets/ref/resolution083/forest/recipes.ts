// 只計畫分件，不能推論出圖品質。每一筆配方均須經原畫、接點、去重及場景驗收才可加入遊戲。
import { sample } from '../../../../src/engine/realm.ts';

export const kit=['幹根','頂冠','左側枝','右側枝','前景枝層'] as const;
const kinds={
  banyan:'闊葉',camphor:'闊葉','rain-tree':'闊葉','fern-tree':'蕨冠',
  cypress:'塔冠','red-cypress':'塔冠',taiwania:'塔冠',fir:'塔冠',juniper:'風剪',
} as const;
export type Key=keyof typeof kinds;
export type Recipe={trunk:number;top:number;left:number;right:number;front:number};
const mass=[0,1,1,2,2,3,3] as const;
const capacity=[0,8,8,9,9,10,10] as const;
// 輕重為畫面占比的草稿級距，並非木材承載力。右側分件另畫，左右對換仍只算一次。
function fits(key:Key,r:Recipe) {
  const {trunk,top,left,right,front}=r;
  const load=mass[top]!+mass[left]!+mass[right]!+mass[front]!;
  if(load>capacity[trunk]!)return false;
  // 斷梢要露出，細幹不能被厚葉完全蓋住。
  if(top===1&&front>=5)return false;
  if(trunk<=2&&front===6)return false;
  switch(kinds[key]){
    case '蕨冠':return top!==5||front<4; // 保留頂端的捲葉
    case '塔冠':return !(top===5&&Math.max(left,right)===5); // 留出主梢
    case '風剪':return !(front>=5&&Math.min(left,right)>=3); // 保留迎風側的缺口
    case '闊葉':return front!==5||top!==5;
  }
}
export function proposals(key:Key) {
  if(!Object.hasOwn(kinds,key))throw Error('請先補樹種的分件規格 '+key);
  const pool:Recipe[]=[];
  for(let trunk=1;trunk<=6;trunk++)for(let top=1;top<=5;top++)
    for(let a=1;a<=5;a++)for(let b=a+1;b<=5;b++)for(let front=1;front<=6;front++){
      // 成對的幹形分別向兩邊伸展，輕枝留在短側。相同側枝、左右互換不重計。
      const [left,right]=trunk%2?[a,b]:[b,a];
      const r={trunk,top,left:left!,right:right!,front};
      if(fits(key,r))pool.push(r);
    }
  return pool;
}
// 工單依原畫方向列出左右欄。只有查重時才將兩側排序。
export function partsOf(r:Recipe){
  return [r.trunk,r.top,r.left,r.right,r.front] as const;
}
export function signature(r:Recipe) {
  return [r.trunk,r.top,Math.min(r.left,r.right),Math.max(r.left,r.right),r.front].join('-');
}
// 首批一千個樣式打散，避免按流水號先畫完同一棵樹的六百種變化。
export function shortlist(key:Key,count=1000) {
  const candidates=proposals(key);
  if(candidates.length<count)throw Error(key+' 可用的規劃組合不足');
  const seed=[...key].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0),0);
  return candidates.map((recipe,index)=>({recipe,rank:sample(index,seed,37)}))
    .sort((a,b)=>a.rank-b.rank).slice(0,count).map(r=>r.recipe);
}
