import { SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import { onBridge } from '../../../src/engine/bridges.ts';
import type {Point} from '../../../src/engine/walls.ts';
import type {Growth} from '../../../src/ui/world/land.ts';
import type {Fixture, Mark} from '../../../src/ui/world/survey.ts';
import {treeClearance} from './access.ts';
import {MAX_FOOTPRINT_RADIUS,blockedByFootprints,firstHit,footprint,footprintStep,type Footprint} from './footprint.ts';

const gap=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

/** 只收實際畫出的物件。磚被重排或卸載時，阻擋也同時更新。 */
export class SceneryPassage {
  private readonly tiles=new Map<string,Footprint[]>();
  private readonly fixed=new Set<Footprint>();
  private readonly nearby:Footprint[]=[];
  private bend:{goal:Point; start:Point; way:Point[]}|undefined;
  constructor(private readonly span:number,private readonly realm:Realm,private readonly marks:readonly Mark[]){}

  register(key:string,layout:readonly Growth[],drawn:readonly unknown[],fixtures:readonly Fixture[]){
    this.release();
    const feet:Footprint[]=[];
    for(let i=0;i<layout.length;i++){
      if(!drawn[i])continue;
      const g=layout[i]!,f=footprint(g);
      if(f&&treeClearance(g,fixtures,this.realm,this.marks))feet.push(f);
    }
    if(feet.length)this.tiles.set(key,feet);
    else this.tiles.delete(key);
  }
  // 獨立立牌與地磚的載入時機不同。落腳範圍跟著立牌走，不會被同格重種樹時覆寫。
  standing(tree:Growth,fixtures:readonly Fixture[]){
    const root=footprint(tree);
    if(!root||!treeClearance(tree,fixtures,this.realm,this.marks))return;
    this.fixed.add(root);
    this.release();
    return ()=>{if(this.fixed.delete(root))this.release()};
  }
  drop(key:string){if(this.tiles.delete(key))this.release()}
  clear(){this.tiles.clear();this.fixed.clear();this.nearby.length=0;this.release()}
  release(){this.bend=undefined}

  // 每步只查線段涵蓋的磚和最多一次繞行的餘量。保留既有地形、屋牆、橋梁及渡船判定。
  private collect(from:Readonly<Point>,to:Point,pad:number) {
    const list=this.nearby;
    list.length=0;
    const left=Math.floor((Math.min(from.x,to.x)-pad)/this.span),right=Math.floor((Math.max(from.x,to.x)+pad)/this.span);
    const top=Math.floor((Math.min(from.y,to.y)-pad)/this.span),bottom=Math.floor((Math.max(from.y,to.y)+pad)/this.span);
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      const cell=this.tiles.get(i+'/'+j);
      if(cell)for(const f of cell)list.push(f);
    }
    for(const f of this.fixed)list.push(f);
    return list;
  }

  avoid(from:Readonly<Point>,to:Point,allowed:(p:Point)=>boolean):Point {
    if((!this.tiles.size&&!this.fixed.size)||from.x===to.x&&from.y===to.y)return to;
    const list=this.collect(from,to,MAX_FOOTPRINT_RADIUS*2);
    if(!list.length||!blockedByFootprints(list,from.x,from.y,to.x,to.y))return to;
    return footprintStep(list,from.x,from.y,to.x-from.x,to.y-from.y,(_x,_y,x,y)=>allowed({x,y}));
  }

  /** 路線比已載入的地磚長。只看前方兩格，遇到樹群才選一側繞行。
   * 兩個轉折之間維持同一側，免得在兩棵樹的切線間來回打轉。 */
  ahead(from:Point,to:Point,allowed:(p:Point)=>boolean):Point|undefined {
    if((!this.tiles.size&&!this.fixed.size))return;
    const known=this.bend;
    if(known&&known.goal.x===to.x&&known.goal.y===to.y){
      while(known.way.length&&gap(from,known.way[0]!)<=5)known.way.shift();
      if(known.way.length)return known.way[0];
      if(gap(from,known.start)<12)return;
    }
    this.release();
    const d=gap(from,to);
    if(d<.55*S)return;
    const ux=(to.x-from.x)/d,uy=(to.y-from.y)/d;
    const offset=(u:number,v:number)=>({x:from.x+u*ux-v*uy,y:from.y+u*uy+v*ux});
    const reach=Math.min(d,2*S),end=offset(reach,0);
    const feet=this.collect(from,end,MAX_FOOTPRINT_RADIUS+72);
    const hit=firstHit(feet,from.x,from.y,end.x-from.x,end.y-from.y);
    if(!hit||hit.time*reach>60)return;
    // 路線只在陸地繞開樹石。橋上、船上和地形轉折附近留給原本的逐步判定。
    const clear=(a:Point,b:Point)=>{
      if(blockedByFootprints(feet,a.x,a.y,b.x,b.y))return false;
      const count=Math.max(1,Math.ceil(gap(a,b)/7));
      for(let i=1;i<=count;i++){
        const p={x:a.x+(b.x-a.x)*i/count,y:a.y+(b.y-a.y)*i/count};
        if(!allowed(p)||this.realm.ground(p.x/S,p.y/S)==='b'||onBridge(this.realm,p.x,p.y))return false;
      }
      return true;
    };
    this.bend={goal:to,start:from,way:[]};
    const f=hit.foot,along=(f.x-from.x)*ux+(f.y-from.y)*uy;
    const side=(f.x-from.x)*uy-(f.y-from.y)*ux<0?-1:1;
    for(const width of [20,36,52,70])for(const dir of [side,-side]){
      const a=offset(along-20,width*dir), b=offset(Math.min(reach,along+20),width*dir);
      if(!clear(from,a)||!clear(a,b)||!clear(b,end))continue;
      this.bend.way=[a,b];
      return a;
    }
  }
}
