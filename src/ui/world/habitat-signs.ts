import type Phaser from 'phaser';
import { habitatAt, type Habitat } from '../../engine/landform/ecology.ts';
import { sample, SCALE, type Realm } from '../../engine/realm.ts';
import type { Weather } from '../../engine/weather.ts';
import { sun } from '../../../assets/map/daylight/sun.ts';
import { cycleAt, type Cycle } from './habitat-cycle.ts';
import { tideAt } from './tides.ts';

type Ink=Phaser.GameObjects.Graphics;
type View=Pick<Phaser.Geom.Rectangle,'x'|'y'|'right'|'bottom'>;
type Site={x:number;y:number;seed:number;id:Habitat['id'];water:boolean};
const grid=104, limit=64;

/** 一格只取一次地形。地表作用固定在原地，越過生態邊界時，新舊畫面自然重疊。
 * 直接用既有落葉層，沒有新增圖片、顯示物件、計時器或碰撞。 */
export class HabitatSigns {
  private cells=new Map<number,Site|null>();
  private states=new Map<Habitat['id'],Cycle>();
  private until=-Infinity;
  private mist=-1;
  private tide=0;
  private realm?:Realm;

  draw(g:Ink,r:Realm,v:View,time:number,sky:Weather,lift:(x:number,y:number)=>number){
    if(sky.still)return;
    if(this.realm!==r||r.faded!==this.mist||time<this.until-.3){
      this.cells.clear();this.states.clear();this.until=-Infinity;
      this.realm=r;this.mist=r.faded;
    }
    if(time>=this.until){
      this.tide=tideAt().level;
      this.states.clear();this.until=time+.25;
    }
    const a=Math.floor((v.x-22)/grid),b=Math.floor((v.right+22)/grid);
    const c=Math.floor((v.y-22)/grid),d=Math.floor((v.bottom+22)/grid);
    // 全圖和極遠縮放不畫小於一像素的地表動靜。
    if((b-a+1)*(d-c+1)>limit*2)return;
    const term=sun.term??'first';
    let fresh=0,drawn=0;
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
      const k=i+j*4096;
      let s=this.cells.get(k);
      if(s===undefined){
        if(fresh>=5)continue;
        fresh++;
        const seed=sample(i,j,842),x=(i+.12+.76*seed)*grid,y=(j+.12+.76*sample(i,j,843))*grid;
        const u=x/SCALE,w=y/SCALE;
        const ground=r.ground(u,w);
        if(ground==='?'||ground==='='||r.fade(u,w)>.1)s=null;
        else s={x,y:y-lift(x,y),seed,id:habitatAt(r,u,w).id,water:ground==='~'||ground==='b'};
        this.cells.set(k,s);
      }
      if(!s)continue;
      let state=this.states.get(s.id);
      if(!state){
        state=cycleAt(s.id,term,sun.now,sky,this.tide);
        this.states.set(s.id,state);
      }
      if(drawn<24 && mark(g,s,state,time,sky,term==='first'))drawn++;
    }
    if(this.cells.size>limit*2){
      for(const k of this.cells.keys()){
        const j=Math.floor(k/4096),i=k-j*4096;
        if(i<a||i>b||j<c||j>d)this.cells.delete(k);
      }
    }
  }
}

// 海、溪、湖只在真水面畫波紋。泥、岩只留貼地的乾沙、沖刷痕和反光。
// 同一棵樹下有落葉也有水滴，風雨與季節決定當下看見哪一種。
function mark(g:Ink,s:Site,state:Cycle,time:number,sky:Weather,autumn:boolean){
  const {x,y,id,seed}=s,{wet,wind,level,snow,shelter,forage}=state;
  const p=(seed*7+time*(.16+seed*.08))%1;
  if(p>.72)return false;
  const f=p/.72,a=Math.sin(Math.PI*f);
  const dx=sky.wind.dx*(.1+wind),dy=sky.wind.dy*(.1+wind);
  if(s.water){
    if(id==='sea'){
      const w=4+level*5+wind*5;
      g.lineStyle(1.1,0xd0f5ef,a*(.15+wind*.36+level*.16)).beginPath()
        .arc(x+dx*f*10,y+dy*f*6,w,1.13,2.16).strokePath();
    }else{
      g.lineStyle(.85,0xe4fffc,a*(.18+wet*.2)).strokeEllipse(x,y,4+15*f,2+6*f);
    }
    return true;
  }
  const ridge=id==='frost'||id==='alpine'||id==='scrub';
  if(snow>.45 || (id==='frost' && wet<.22)){
    g.fillStyle(0xe3f2fb,a*(.27+.4*wind)).fillEllipse(x+18*f*dx,y+9*f*dy,2+wind*5,1.4);
    g.fillStyle(0xffffff,a*.45).fillCircle(x+12*f*dx+3,y+9*f*dy-2,1);
    return true;
  }
  if(id==='shore'||id==='mudflat'||id==='badland'||id==='silt'||id==='dune'||id==='dry'||id==='frost'){
    const coast=id==='shore'||id==='mudflat';
    if(wet>.45){
      const length=id==='badland'||id==='frost'?8:1.8;
      g.lineStyle(1.3,coast?0xe1f4de:0xcadacf,a*wet*.4).lineBetween(x,y+f*length,x+4,y+(f+.48)*length);
    }else if(wind>.06){
      const shift=f*(id==='dune'?24:14);
      for(let j=0;j<3;j++)g.fillStyle(j===1?0x73563b:0xf7dba1,a*(.27+wind*.26))
        .fillEllipse(x+dx*(shift+j*3),y+dy*shift*.52+j*1.5,1.5+wind*2,1.3);
    }else return false;
    return true;
  }
  if((wet>.66 || sky.rain>.1) && (id==='cloud'||id==='marsh'||id==='ravine'||seed<.55)){
    if(f<.68)g.fillStyle(0xe0f7e2,a*.52).fillEllipse(x,y-18+26*f,1.4,3.8);
    else g.fillStyle(0xcadfd0,a*.53).fillEllipse(x,y,2+f*4,1.4);
    return true;
  }
  const tree=id==='fir'||id==='cloud'||id==='grove'||id==='scrub';
  const drift=tree?13:21;
  const u=x+dx*f*drift+Math.sin(f*5+seed)*2,v=y+dy*f*9+(tree?f*14:-f*4);
  const color=tree?(autumn?0xd89c45:0x9eae60):(ridge?0xd8c28d:0xffedba);
  const alpha=a*(.14+.36*(tree?shelter:Math.max(wind,forage)));
  if(tree)g.fillStyle(color,alpha).fillTriangle(u-3,v-2,u+3,v+1,u-1,v+1.8);
  else g.lineStyle(1.15,color,alpha).lineBetween(u,v,u+dx*5+1,v+dy*3-1);
  return true;
}
