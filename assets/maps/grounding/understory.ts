import { SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import type { Art, Growth } from '../../../src/ui/world/land.ts';
import { sun } from '../../map/daylight/sun.ts';
import { snowOn } from '../../map/daylight/weather.ts';
import { habitatMix } from '../../map/road051/mix.ts';
import { standAt, woody } from '../turns/stand.ts';
import { humus } from './community.ts';

// 用同一片林分決定哪裡落葉深、哪裡有天窗。遮罩取樣固定在世界座標，隔磚也接得上。
export function forestFloor(cover:readonly number[],belt:number,x:number,y:number) {
  const base=humus(cover,belt);
  if(!base)return 0;
  const canopy=standAt(x,y);
  return Math.min(1,base*(.56+.78*canopy)+.65*Math.sqrt(base)*(1-base)*canopy);
}

const plants=['fern','tea','reed'] as const;
export const companionLimit=5;
type Permit=(x:number,y:number,room:number)=>boolean;

// 喬木排好後，試種在樹冠下有光的兩側。只加既有的小植株，原本的樹位、鳥獸及人行範圍不重排。
export function undergrowth(r:Realm,art:Art,trees:readonly Growth[],halo:readonly Growth[],
  X:number,Y:number,size:number,open:Permit) {
  const added:Growth[]=[],visible:Growth[]=[];
  // 同磚只避讓已經排定的景物。鄰磚不必提早生成，改用既有的外圈候選保守避讓。
  const outside=halo.filter(p=>p.x<X||p.x>=X+size||p.y<Y||p.y>=Y+size);
  for(const tree of trees) {
    if(!woody(tree)||tree.h<68||tree.key==='juniper')continue;
    const a=Math.round(tree.x),b=Math.round(tree.y),roll=(k:number)=>sample(a,b,8360+k);
    const shade=standAt(tree.x,tree.y);
    if(roll(0)>.57+.41*shade)continue;
    const side=roll(1)<.5?-1:1;
    for(let i=0;i<2;i++) {
      const x=tree.x+(i?-side:side)*(20+tree.w*(.25+.21*roll(2+i)));
      const y=tree.y+5+roll(4+i)*33;
      if(x<X||y<Y||x>=X+size||y>=Y+size)continue;
      const u=x/SCALE,v=y/SCALE;
      // 先按無雪時的棲地保留每棵樹下的空間。邊緣比林內稀疏，各叢退到不同位置。
      const mix=habitatMix(r,u,v,'summer'),weights=mix.weights;
      const edge=Math.max(weights.海岸/.55,weights.乾坡/.65,weights.沙丘/.25,weights.河口/.5,weights.岩坡/.72);
      const chance=Math.min(1,mix.lush/.44,(1-edge)*3);
      if(roll(6+i)>=chance)continue;
      // 溪谷和林內偏蕨類，山茶在霧林有光的空隙，芒草沿開闊處及岸線分布。
      const bank=Math.max(weights.河岸,weights.溼地);
      const mild=Math.max(0,Math.min(1,(mix.rain-900)/370,(2100-mix.elevation)/600));
      const damp=mild*shade*weights.草原;
      let total=0,key:typeof plants[number]|undefined;
      for(const [j,k] of plants.entries()){
        if(!art[k]?.naturalWidth||!art[k]?.naturalHeight)continue;
        const pref=k==='fern' ? .62+shade+bank : k==='tea' ? 1.5-.65*shade : .83-.68*shade+bank;
        // 林緣的草地即使還沒連成林帶，單株樹蔭下也能留住耐陰的蕨。
        const weight=(mix.plants[k]+(k==='fern' ? .78*damp : 0))*pref;
        if(weight<.09)continue;
        // 附近有同種低植株時減少重複。halo 包括鄰磚的候選，轉身折返不改位置。
        const nearby=(p:Growth)=>p.key===k&&(p.x-x)**2+(p.y-y)**2<96**2;
        const score=trees.some(nearby)||outside.some(nearby)||added.some(nearby)?weight*.18:weight;
        total+=score;
        if(roll(8+i*3+j)*total<score)key=k;
      }
      if(!key)continue;
      const img=art[key]!;
      const h=Math.min((key==='tea'?25:18)+roll(16+i)*14,img.naturalHeight/2);
      const w=h*img.naturalWidth/img.naturalHeight;
      // 樹影、坡度與路肩都可能有偏移。取整叢草的外接圓，橋面與窄支路再多退一點。
      const room=Math.hypot(w/2,h)+9;
      if(!open(x,y,room)||r.verge(u,v,2)*SCALE<room||!r.dryLand(u,v,room/SCALE)||
        inCreek(u,v,room/SCALE)||r.fade(u,v)>.02)continue;
      const ground=r.ground(u,v);
      if(ground!=='.'&&ground!=='t')continue;
      const overlaps=(p:Growth)=>p!==tree&&Math.abs(p.x-x)<(p.w+w)*.46+4&&
        p.y>y-h-6&&p.y-p.h<y+8;
      if(trees.some(overlaps)||outside.some(overlaps)||added.some(overlaps))continue;
      const plant:Growth={key,x,y,w,h,flip:roll(18)<.5,under:true};
      added.push(plant);
      // 雪埋矮蕨時仍要保留位置，不能改種在樹的另一側，也不能讓其他草叢補上。
      const tip=(key==='reed' ? .95 : .5)*(.55+.45*roll(19));
      if(snowOn(sun,u,v,mix.elevation)<tip)visible.push(plant);
      break;
    }
    if(added.length>=companionLimit)break;
  }
  return visible;
}
