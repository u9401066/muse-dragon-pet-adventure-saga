import { paceOf, type Pt, type Realm } from './realm.ts';

type Marker = { at: Pt; reach?: number | undefined; view?: { at: Pt }; roadside?: Pt | undefined };

/** 痕跡留在原地。只在進入大地圖時找同一岸的大道落腳點，隔水、隔崖與航線外不借用。 */
export function traceApproach(r:Realm, at:Pt):Pt|undefined {
  const [x,y]=at, road=r.roads.near(x,y,3);
  if(!road) return;
  const boat=r.ground(x,y)==='b';
  const n=Math.ceil(road.d/.12);
  for(let i=0;i<=n;i++){
    const t=n ? i/n : 0;
    const g=r.ground(x+(road.at[0]-x)*t,y+(road.at[1]-y)*t);
    if(!paceOf(g) || (g==='b')!==boat) return;
  }
  return road.at;
}

function distance2(p:Pt,x:number,y:number) {
  return (p[0]-x)**2+(p[1]-y)**2;
}

/** 指路時也能主動查看。手動靠近支線時，同距離優先讀故事。 */
export function nearestMark<T extends Marker>(marks:readonly T[],x:number,y:number,fork?:Pt):T|undefined {
  let hit:T|undefined, best=fork ? distance2(fork,x,y) : Infinity;
  for(const m of marks){
    const path=distance2(m.at,x,y);
    let d=path<(m.reach??1.5)**2 ? path : Infinity;
    const other=m.view?.at??m.roadside;
    if(other){
      const foot=distance2(other,x,y);
      if(foot<1.5**2) d=Math.min(d,foot);
    }
    if(d<best){best=d;hit=m;}
  }
  return hit;
}

export function nearestSpot(spots:readonly {at:Pt}[],x:number,y:number,radius=2){
  let index=-1, best=radius*radius;
  for(let i=0;i<spots.length;i++){
    const d=distance2(spots[i]!.at,x,y);
    if(d<best){best=d;index=i;}
  }
  return index;
}

export function nearestPlace<T extends {at:Pt;isle?:Pt|null|undefined}>(places:readonly T[],x:number,y:number,
  doors?:{approach(at:Pt,x:number,y:number):number}):T|null {
  let found:T|null=null, best=3.6**2;
  for(const place of places){
    const gate=doors?.approach(place.at,x,y)??Infinity;
    const d=Math.min(gate*gate,distance2(place.at,x,y),place.isle?distance2(place.isle,x,y):Infinity);
    if(d<best){best=d;found=place;}
  }
  return found;
}

/** 新見聞的圓心在路上，圖在路旁。分別把兩個圓收進網格，原順序決定同距離時的優先權。 */
export function indexMarks<T extends Marker & { sea?: boolean | undefined }>(marks: readonly T[]) {
  const cell = (v: number) => Math.floor(v / 8);
  const key = (u: number, v: number) => v * 65536 + u;
  const land = new Map<number,T[]>(), water = new Map<number,T[]>();
  for (const m of marks) {
    const add = ([x,y]: Pt, radius: number) => {
      for (let v=cell(y-radius);v<=cell(y+radius);v++) for (let u=cell(x-radius);u<=cell(x+radius);u++) {
        const k=key(u,v);
        const put=(map: Map<number,T[]>)=>{
          const list=map.get(k);
          if (!list) map.set(k,[m]);
          else if (list.at(-1)!==m) list.push(m);
        };
        if (m.sea!==true) put(land);
        if (m.sea!==false) put(water);
      }
    };
    add(m.at,m.reach??1.5);
    const other=m.view?.at??m.roadside;
    if (other) add(other,1.5);
  }
  const empty: readonly T[]=[];
  return (x: number, y: number, sea: boolean): readonly T[] =>
    (sea ? water : land).get(key(cell(x),cell(y))) ?? empty;
}

/** 路口故事在兩格內才開放。外半格只讓玩家看看地景，不能因此推進故事。 */
export function forkRange(spots: readonly {at: Pt}[], x: number, y: number) {
  const near=nearestSpot(spots,x,y,2.5);
  const spot=near>=0 && distance2(spots[near]!.at,x,y)<4 ? near : -1;
  return {near,spot};
}
