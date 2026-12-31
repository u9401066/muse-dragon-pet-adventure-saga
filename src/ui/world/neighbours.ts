import { SCALE } from '../../engine/realm.ts';
import type { Term, Weather } from '../../engine/weather.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import { visiting } from './guests.ts';
import { paddy } from './field-corner.ts';

type Point = { x:number; y:number };
type Home = Point & { key:string };
type Window = Point & { right:number; bottom:number };
type Sky = Pick<Weather,'rain'|'ground'>;

/** 百塘傍晚輪灌，入夜後田邊的小水窪慢慢退水。溼地沿用天氣模組的雨後地表。 */
export function fieldWater(hour:number,term:Term,sky:Sky) {
  if(term==='winter'||term==='first'||sky.ground==='snow')return 0;
  const fill=Math.min(1,Math.max(0,(hour-16)*.7));
  const drain=Math.max(0,Math.min(1,(23.5-hour)/3));
  return Math.max(sky.ground==='wet'||sky.rain>.05 ? 1:0,fill*drain);
}

const byRice=(g:Point)=>Math.abs(g.x-paddy.x)<170 && Math.abs(g.y-paddy.y)<160;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

/** 住處用世界座標。鄰居的狀態與玩家有沒有記下牠、圖片是否載完無關。 */
export class Resident {
  water=0;
  quietUntil=0;
  dx=0;
  dy=0;
  /** 天光與強風仍由 visiting 統一判斷。 */
  constructor(readonly home:Home, readonly seed:number){}
  calls(now:number){
    return this.water>0 && now>=this.quietUntil && (now+this.seed*4800)%4800<360+this.water*480;
  }
  get startled(){ return Math.abs(this.dx)+Math.abs(this.dy)>1; }
}

/** 一個野外場景一份。只保留載入中地磚的住處，離鏡不輪詢天氣，也不靠計時器補跑。 */
export class Neighbours {
  private readonly residents=new Set<Resident>();
  private next=0;
  private last?:Point;
  private readonly hunters:Point[]=[];
  add(home:Home,seed:number){
    if(home.key!=='farmland-frog' && home.key!=='milkfish' && home.key!=='humpback-dolphin')return;
    const local=new Resident(home,seed);
    this.residents.add(local);
    this.next=0;
    return local;
  }
  remove(local?:Resident){
    if(local)this.residents.delete(local);
  }
  step(now:number,view:Window,party:Point,rough:boolean){
    if(!this.residents.size || now<this.next)return;
    this.next=now+200;
    const moving=!this.last || distance(this.last,party)>2;
    if(moving)this.last={x:party.x,y:party.y};
    this.hunters.length=0;
    // 白背豚的活動依日照和風勢判定，與是否剛好進入玩家手札無關。
    for(const {home,seed} of this.residents){
      if(home.key==='humpback-dolphin' && visiting('humpback-dolphin',sun.now,sun.term??'first',rough,seed))
        this.hunters.push(home);
    }
    for(const local of this.residents){
      const {home:g,seed}=local;
      if(g.x<view.x-96||g.x>view.right+96||g.y<view.y-96||g.y>view.bottom+96)continue;
      if(g.key==='farmland-frog'){
        const sky=skyAt(sun,g.x/SCALE,g.y/SCALE);
        const flooded=byRice(g)?fieldWater(sun.now,sun.term??'first',sky):0;
        local.water=rough||sky.ground==='snow'?0:Math.max(flooded,sky.ground==='wet'||sky.rain>.05?1:0);
        if(moving && distance(g,party)<SCALE*(1.35+seed*.35))local.quietUntil=now+1650+seed*1600;
      }
      if(g.key!=='milkfish')continue;
      local.dx=local.dy=0;
      for(const hunter of this.hunters){
        const d=distance(g,hunter);
        if(!d || d>=2*SCALE)continue;
        // 同一群依序閃避，過了浪頭才聚攏。即使緊鄰岸線，總游幅仍小於半格。
        const phase=(now+9600-(hunter.x+hunter.y)%9600-d*5)%9600;
        if(phase>3500)continue;
        const push=12*Math.sin(Math.PI*phase/3500);
        local.dx=(g.x-hunter.x)*push/d;
        local.dy=(g.y-hunter.y)*push/d;
        break;
      }
    }
  }
}
