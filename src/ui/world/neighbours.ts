import { SCALE, type Realm } from '../../engine/realm.ts';
import type { Term, Weather } from '../../engine/weather.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { skyAt } from '../../../assets/map/daylight/weather.ts';
import { habitatAt, type Habitat } from '../../engine/landform/ecology.ts';
import type { Animal } from '../nature/sightings.ts';
import { tideAt } from './tides.ts';
import { cycleAt, type Cycle } from './habitat-cycle.ts';
import { isGuest, visiting } from './guests.ts';
import { paddy } from './field-corner.ts';

// 每個手札物種都要指定活動方式。落點與作息由各自的出沒表把關。
const ways = {
  'black-bear':'roam',sika:'graze',civet:'roam','farmland-frog':'frog',salamander:'damp',
  'fish-owl':'hunt','grey-faced-buzzard':'hunt',nightjar:'hunt',swallow:'flight',
  'tea-leafhopper':'leaf',honeybees:'flight','dwarf-crow':'flight','aquatic-firefly':'glow',
  'black-winged-firefly':'glow',spoonbill:'wade',fiddler:'crab','hermit-crabs':'crab',
  oyster:'fixed',anemones:'fixed',milkfish:'shoal','green-turtle':'swim','humpback-dolphin':'swim',
  muntjac:'graze',mikado:'graze',magpie:'perch',egret:'wade',dipper:'perch',kingfisher:'perch',
  'night-heron':'wade','leopard-cat':'hunt',
} as const satisfies Record<Animal,string>;
type Point = { x:number; y:number };
type Home = Point & { key:Animal };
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
  awake=false;
  pace=1;
  alarm=0;
  water=0;
  private refresh=0;
  private habitat?:Habitat['id'];
  private cycle?:Cycle;
  get way(){return ways[this.home.key];}
  update(now:number,realm:Realm|undefined,level:number){
    const {x,y,key}=this.home;
    if(!this.cycle||now>=this.refresh){
      const u=x/SCALE,v=y/SCALE;
      this.habitat??=key==='oyster'||key==='anemones'||key==='hermit-crabs'?'shore':
        realm?habitatAt(realm,u,v).id:'meadow';
      this.cycle=cycleAt(this.habitat,sun.term??'first',sun.now,skyAt(sun,u,v),level);
      this.refresh=now+600+this.seed*240;
    }
    const {shelter,wind,wet,forage,access,dusk,snow}=this.cycle;
    switch(this.way){
      case 'fixed':this.pace=.35+.65*access;break;
      case 'wade':case 'crab':this.pace=.34+.7*access+.18*forage;break;
      case 'flight':case 'leaf':this.pace=.64+.56*forage-.26*wind;break;
      case 'glow':this.pace=.56+.4*wet+.2*dusk;break;
      case 'swim':case 'shoal':this.pace=.86+.22*wind+.1*forage;break;
      case 'frog':case 'damp':this.pace=.48+.64*wet;break;
      case 'perch':this.pace=.75+.35*access-.2*wind;break;
      case 'graze':this.pace=.55+.52*forage+.12*shelter;break;
      case 'roam':case 'hunt':this.pace=.76+.18*dusk+.19*forage-.28*snow;break;
    }
    return this.cycle;
  }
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
  private readonly near:Resident[]=[];
  constructor(private readonly realm?:Realm){}
  add(home:Point & {key:string;flock?:{seed:number}},seed:number){
    if(!Object.hasOwn(ways,home.key))return;
    // 群飛共用起床時間。跟隨者另有步伐延遲，不能重抽作息。
    const local=new Resident(home as Home,home.flock?.seed??seed);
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
    const level=tideAt().level;
    this.near.length=0;
    for(const local of this.residents){
      const {home:g,seed}=local;
      // 邊界外留兩格，讓靠近鏡頭的動物也能感知鄰磚。
      if(g.x<view.x-96||g.x>view.right+96||g.y<view.y-96||g.y>view.bottom+96)continue;
      if(rough&&g.key==='farmland-frog')local.water=0;
      if(g.key==='milkfish')local.dx=local.dy=0;
      if(isGuest(g.key)?!visiting(g.key,sun.now,sun.term??'first',rough,seed):!local.awake)continue;
      this.near.push(local);
      const cycle=local.update(now,this.realm,level);
      local.alarm=0;
      if(g.key==='farmland-frog'){
        const sky=skyAt(sun,g.x/SCALE,g.y/SCALE);
        const flooded=byRice(g)?fieldWater(sun.now,sun.term??'first',sky):0;
        local.water=rough||sky.ground==='snow'?0:Math.max(flooded,sky.ground==='wet'||sky.rain>.05?1:0);
        if(moving && distance(g,party)<SCALE*(1.35+seed*.35))local.quietUntil=now+1650+seed*1600;
      }
      // 沙蟹感到腳步就收起螯，鳥群在暴漲的淺灘上減少低頭探食。
      if(local.way==='crab' && moving && distance(g,party)<SCALE*1.7)local.quietUntil=now+1050+seed*900;
      if(local.way==='wade')local.alarm=1-cycle.access;
      if(local.way==='damp')local.alarm=1-cycle.wet;
      if(local.way==='graze' && distance(g,party)<SCALE*1.55)local.alarm=1;
    }
    // 只看當前活動者，不轉傳二手警報，避開整個林區無限連鎖。
    for(const local of this.near){
      const g=local.home;
      if(local.way==='graze'||local.way==='perch'||local.way==='crab'||local.way==='leaf'){
        for(const other of this.near){
          if(other===local||distance(g,other.home)>SCALE*2)continue;
          const key=other.home.key;
          if((local.way==='crab' && other.way==='wade') ||
             (local.way==='leaf' && key==='swallow') ||
             (local.way==='perch' && (key==='grey-faced-buzzard'||key==='leopard-cat')) ||
             (local.way==='graze' && (key==='black-bear'||key==='leopard-cat'||
              (g.key===key && distance(other.home,party)<SCALE*1.55)))){
            local.alarm=Math.max(local.alarm,.87);
            break;
          }
        }
      }
      if(g.key!=='milkfish')continue;
      local.dx=local.dy=0;
      for(const {home:hunter} of this.near){
        if(hunter.key!=='humpback-dolphin')continue;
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
