import { habitatElevation } from '../../engine/landform/ecology.ts';
import { HALF, SCALE, type Realm } from '../../engine/realm.ts';
import { nearSediment, sedimentMix } from '../../../assets/map/road051/mix.ts';
import type { Term } from '../../../assets/map/daylight/calendar.ts';

type Wash=(x:number,y:number,w:number,h:number,ink:string,alpha:number)=>void;
type Roll=(seed:number)=>number;
type Stamp=(key:string,x:number,y:number,w:number,h:number,flip:boolean)=>void;
type Soil=keyof ReturnType<typeof sedimentMix>;
const soils:readonly Soil[]=['marsh','mudflat','silt','dune','badland'];
function fade(n:number) {
  const a=Math.min(1,Math.max(0,n));
  return a*a*(3-2*a);
}

// 把刷子能跨過的邊界一併計入，讓兩塊地磚在同一季重畫。
export function sedimentTile(x:number,y:number,size:number) {
  const north=(y-110)/SCALE,south=(y+size+110)/SCALE;
  const west=(x-110)/SCALE,east=(x+size+110)/SCALE;
  return nearSediment(west,north,east,south);
}

// 格點由 Ground 的世界座標提供。只在鋪地磚時畫，先鋪泥沙和草澤，路面、耕地、水線在上。
export function soilBrush(g:CanvasRenderingContext2D,r:Realm,term:Term|undefined,wash:Wash,stamp:Stamp,waterAt?:(u:number,v:number)=>string|undefined) {
  const wet=term==='summer'?1:term==='second'?.65:term==='winter'?.12:.4;
  function paint(x:number,y:number,t:Roll,kind:Soil,verge:number) {
    const u=x/SCALE,v=y/SCALE;
    const w=48+32*t(3), h=22+26*t(4);
    const bank=kind==='marsh', sand=kind==='dune', clay=kind==='badland';
    const ink=bank?'#485736':sand?'#f0ce91':clay?'#947864':'#705c48';
    wash(x,y,w*1.28,h*1.55,ink,.69);
    if(clay)wash(x-6,y+4,w*.8,h*.6,t(19)<.48?'#4c3526':'#e5b989',.34);
    if(verge<=.86)return;
    g.globalAlpha*=fade((verge-.86)/.6);
    const glint=bank?'#cbe2c0':sand?'#fff2c5':clay?'#f6deba':'#e8d7af';
    const shadow=bank?'#263f36':sand?'#ae803d':clay?'#52392d':'#49382b';
    if(sand||clay){
      // 背風側的沙脊平緩，泥岩沖蝕溝沿落坡方向聚攏。
      g.save();g.translate(x,y);
      if(clay) {
        const dx=habitatElevation(u-3,v)-habitatElevation(u+3,v);
        const dy=habitatElevation(u,v-3)-habitatElevation(u,v+3);
        g.rotate(Math.atan2(dy,dx||.1)+.32*(t(5)-.5));
      } else g.rotate(-.22+.13*t(5));
      const span=clay?19+t(6)*23:23+t(6)*30;
      const bend=20*(t(17)-.5);
      const line=(branch:number)=>{
        g.beginPath();
        if(branch===0){
          g.moveTo(-span,bend*.65);
          g.bezierCurveTo(-.55*span,bend,.15*span,-bend,span,.3*bend);
        }else{
          const arm=branch*(5+15*t(21+branch));
          g.moveTo(-span*t(24+branch),arm);
          g.quadraticCurveTo(-span*.25,arm*.85,span*.04,clay?0:arm*.75);
        }
        g.lineWidth=clay?(branch?.8:2.3+wet):2;
        g.strokeStyle=shadow+(branch?'48':'68');g.stroke();
        g.translate(0,-1.6);g.lineWidth=branch?.65:1.35;g.strokeStyle=glint+'6b';g.stroke();g.translate(0,1.6);
      };
      line(0);
      if(t(11)<.55)line(1);
      if(t(15)<.42)line(-1);
      g.restore();
      if(clay) {
        const damp=fade(.5+2*(wet*.65-t(10)));
        if(damp>0){g.globalAlpha*=damp;wash(x,y,span,8,shadow,.65);}
      }
      return;
    }
    // 故道只在故事明定無水時蓋過季節，保留岸邊草澤。
    const state=kind==='silt'?waterAt?.(u,v):undefined;
    if(state==='low') {
      g.save();g.translate(x,y);g.rotate(t(7)*Math.PI);
      g.beginPath();g.moveTo(-15,3);g.lineTo(-6,-2);g.lineTo(0,2);g.lineTo(9,0);g.lineTo(14,5);
      g.moveTo(0,2);g.lineTo(2,7);g.lineTo(-3,12);
      g.strokeStyle='#49382b78';g.lineWidth=1.2;g.stroke();g.restore();
      return;
    }
    // 同一處淺窪在雨季漲水，旱季先露出地勢較高的外緣。故道沿舊河心留水。
    const silt=kind==='silt';
    const dist=silt ? (r.dry.near(u,v,5)?.d??5) : (r.rivers.near(u,v,7)?.d??7);
    const shore=1-fade(silt?dist/5:(dist-HALF.river)/(7-HALF.river));
    const water=state==='bed'?.82:bank?.49+.34*wet+.14*shore:silt?.08+wet*(.29+.38*shore):.24+.44*shore;
    const pool=1+.45*Math.sin(x/89+y/74)+.27*Math.sin(y/59-x/112);
    const filled=fade(.5+1.6*(water*pool-t(6))), alpha=g.globalAlpha;
    if(filled>0) {
      const spread=.58+.42*filled;
      g.globalAlpha=alpha*filled;
      wash(x,y+3,w*.87*spread,h*.54*spread,shadow,.88);
      wash(x,y,w*.8*spread,h*.5*spread,bank?'#74a29a':'#96a29b',.8);
      if(bank)wash(x-12,y+5,w*.78*spread,h*.36*spread,'#8bbabe',.57);
      for(let i=0;i<4;i++){
        g.fillStyle=glint+'82';
        g.fillRect(x+(t(12+i)-.5)*w*spread-5,y+(t(16+i)-.5)*h*.42*spread,4+t(25+i)*14,.8);
      }
    }
    if(filled<1){
      g.globalAlpha=alpha*(1-filled);
      wash(x,y,w*.7,h*.42,glint,.36);
      for(let i=0;i<4;i++){
        g.fillStyle=shadow+'82';g.beginPath();
        g.ellipse(x+(t(12+i)-.5)*w,y+(t(16+i)-.5)*h,1+t(25+i)*2,1,0,0,Math.PI*2);g.fill();
      }
    }
    if(bank&&t(7)<.81*alpha&&pool<1.43){
      g.globalAlpha=alpha;
      const a=17+16*t(9);
      stamp('reed',x,y+9,a*1.2,a,t(10)>.5);
    }
  }
  return (x:number,y:number,t:Roll)=>{
    const u=x/SCALE,v=y/SCALE,mix=sedimentMix(r,u,v);
    if(!(mix.marsh||mix.mudflat||mix.silt||mix.dune||mix.badland)||!r.isLand(u,v)||r.isLake(u,v))return;
    const verge=r.verge(u,v,2);
    for(const kind of soils) {
      if(!mix[kind])continue;
      // 讓整筆泥色、水光、沖蝕紋和蘆葦一起漸淡，沿用地磚原有的漸層色快取。
      g.save();
      g.globalAlpha*=mix[kind];
      paint(x,y,t,kind,verge);
      g.restore();
    }
  };
}
