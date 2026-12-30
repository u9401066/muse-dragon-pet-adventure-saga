import type {Realm} from '../../../src/engine/realm.ts';
import type {Point} from '../../../src/engine/walls.ts';
import type {Growth} from '../../../src/ui/world/land.ts';
import type {Fixture, Mark} from '../../../src/ui/world/survey.ts';
import {treeClearance} from './access.ts';
import {MAX_FOOTPRINT_RADIUS,blockedByFootprints,footprint,footprintStep,type Footprint} from './footprint.ts';

/** 只收實際畫出的物件。磚被重排或卸載時，阻擋也同時更新。 */
export class SceneryPassage {
  private readonly tiles=new Map<string,Footprint[]>();
  private readonly nearby:Footprint[]=[];
  constructor(private readonly span:number,private readonly realm:Realm,private readonly marks:readonly Mark[]){}

  register(key:string,layout:readonly Growth[],drawn:readonly unknown[],fixtures:readonly Fixture[]){
    const feet:Footprint[]=[];
    for(let i=0;i<layout.length;i++){
      if(!drawn[i])continue;
      const g=layout[i]!,f=footprint(g);
      if(f&&treeClearance(g,fixtures,this.realm,this.marks))feet.push(f);
    }
    if(feet.length)this.tiles.set(key,feet);
    else this.tiles.delete(key);
  }
  drop(key:string){this.tiles.delete(key)}
  clear(){this.tiles.clear();this.nearby.length=0}

  // 每步只查線段涵蓋的磚和最多一次繞行的餘量。保留既有地形、屋牆、橋梁及渡船判定。
  avoid(from:Readonly<Point>,to:Point,allowed:(p:Point)=>boolean):Point {
    if(!this.tiles.size||from.x===to.x&&from.y===to.y)return to;
    const list=this.nearby;
    list.length=0;
    const pad=MAX_FOOTPRINT_RADIUS*2;
    const left=Math.floor((Math.min(from.x,to.x)-pad)/this.span),right=Math.floor((Math.max(from.x,to.x)+pad)/this.span);
    const top=Math.floor((Math.min(from.y,to.y)-pad)/this.span),bottom=Math.floor((Math.max(from.y,to.y)+pad)/this.span);
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      const cell=this.tiles.get(i+'/'+j);
      if(cell)for(const f of cell)list.push(f);
    }
    if(!list.length||!blockedByFootprints(list,from.x,from.y,to.x,to.y))return to;
    return footprintStep(list,from.x,from.y,to.x-from.x,to.y-from.y,(_x,_y,x,y)=>allowed({x,y}));
  }
}
