// 路口若屬於兩條路，先替這些樹挑形。每條路分別記錄，整批輸出後不依進場次序抽籤。
import {hash,shape,type Recipe} from './tree.ts';

export interface Plot { id:number; x:number; y:number; old:number }
export interface Path {name:string; trees:Plot[]}

export function assign(paths:Path[],stock:Recipe[]){
  const index=new Map<number,{tree:Plot;paths:number[];near:Set<number>}>();
  const states=paths.map(()=>({used:new Set<number>(),tops:new Set<number>()}));
  for(const [p,path] of paths.entries())for(const [i,tree] of path.trees.entries()){
    let node=index.get(tree.id);
    if(!node)index.set(tree.id,node={tree,paths:[],near:new Set()});
    if(node.paths.includes(p))throw Error('重複計入同一樹位');
    node.paths.push(p);
    for(const other of path.trees.slice(Math.max(0,i-5),i)){
      node.near.add(other.id);index.get(other.id)!.near.add(tree.id);
    }
  }
  // 相鄰地磚或分岔後仍能回望的樹也納入。使用整個區域的座標，不以地磚為界。
  const nodes=[...index.values()].sort((a,b)=>b.paths.length-a.paths.length||a.tree.id-b.tree.id);
  const result=new Map<number,number>(), counts=stock.map(()=>0);
  const cells=new Map<string,Plot[]>();
  for(const {tree,paths,near} of nodes){
    const x=Math.floor(tree.x/420),y=Math.floor(tree.y/420);
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
      for(const b of cells.get(i+'/'+j)??[]){
        if((b.x-tree.x)**2+(b.y-tree.y)**2<=420**2)near.add(b.id);
      }
    }
    const cell=x+'/'+y;
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell)!.push(tree);
    const adjacent=[...near].flatMap(id=>result.has(id)?[stock[result.get(id)!]!]:[]);
    let best=Infinity,selected=-1;
    const start=hash(tree.id)%stock.length;
    for(let n=0;n<stock.length;n++){
      const i=(n+start)%stock.length,r=stock[i]!,key=shape(r);
      if(paths.some(p=>states[p]!.used.has(i)))continue;
      let cost=counts[i]!*400+paths.filter(p=>states[p]!.tops.has(key)).length*5000;
      for(const b of adjacent){
        if(r[0]===b[0])cost+=8;
        if(r[1]===b[1])cost+=15;
        for(const j of [2,3])if(r[j]===b[2]||r[j]===b[3])cost+=2;
        if(shape(b)===key)cost+=5000;
      }
      if(cost<best){selected=i;best=cost;if(!best)break}
    }
    if(selected<0)throw Error('沿線不重複樹形已用盡，須補畫');
    result.set(tree.id,selected);counts[selected]!++;
    for(const p of paths){
      states[p]!.used.add(selected);states[p]!.tops.add(shape(stock[selected]!));
    }
  }
  return result;
}
