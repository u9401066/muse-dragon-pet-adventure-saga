import { SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import type { Art, Growth } from '../../../src/ui/world/land.ts';
import { sun } from '../../map/daylight/sun.ts';
import { snowOn } from '../../map/daylight/weather.ts';
import { standAt, woody } from '../turns/stand.ts';
import { dryForest, forestPatch, humus } from './community.ts';

// 用同一片林分決定哪裡落葉深、哪裡有天窗。遮罩取樣固定在世界座標，隔磚也接得上。
export function forestFloor(cover:readonly number[],belt:number,x:number,y:number) {
  const base=humus(cover,belt);
  if(!base)return 0;
  const canopy=standAt(x,y);
  // 密林漸近飽和，林緣從零接起。避免稀薄處突然染深、林心又全成同一色。
  return base*(.56+canopy*(1.44-base));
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
  // 額滿時不偏向先產生的那一排，反向走回來或調換候選順序時仍是相同的幾棵。
  const hosts=trees.filter(g=>woody(g)&&g.h>=68&&g.key!=='juniper')
    .map(tree=>({tree,rank:sample(Math.round(tree.x),Math.round(tree.y),8380)}))
    .sort((a,b)=>a.rank-b.rank||a.tree.y-b.tree.y||a.tree.x-b.tree.x);
  for(const {tree} of hosts) {
    const a=Math.round(tree.x),b=Math.round(tree.y),roll=(k:number)=>sample(a,b,8360+k);
    const shade=standAt(tree.x,tree.y);
    if(roll(0)>.57+.41*shade)continue;
    const side=roll(1)<.5?-1:1;
    for(let i=0;i<2;i++) {
      // 沿樹冠前緣的橢圓弧取樣。近幹與滴水線各有高低，兩側不排成對稱的直線。
      const reach=roll(2+i),angle=(roll(4+i)-.18)*1.46;
      const radius=Math.min(104,29+tree.w*.47)*(.6+.4*reach);
      const x=tree.x+(i?-side:side)*(16+(radius-16)*Math.cos(angle));
      const y=tree.y+.62*radius*Math.sin(angle);
      if(x<X||y<Y||x>=X+size||y>=Y+size)continue;
      const u=x/SCALE,v=y/SCALE;
      // 先按無雪時的棲地保留每棵樹下的空間。邊緣比林內稀疏，各叢退到不同位置。
      const patch=forestPatch(r,x,y,.72*shade+.28*(1-reach));
      if(!patch)continue;
      const {mix,bank,damp,shade:cover}=patch,weights=mix.weights;
      const edge=Math.max(weights.海岸/.55,weights.乾坡/.65,weights.沙丘/.25,weights.河口/.5,weights.岩坡/.72);
      const chance=Math.min(1,mix.lush/.44,(1-edge)*3)*(.72+.28*damp);
      if(roll(6+i)>=chance)continue;
      // 溪谷和林內偏蕨類，山茶在霧林有光的空隙，芒草沿開闊處及岸線分布。
      const mild=Math.max(0,Math.min(1,(mix.rain-900)/370,(2100-mix.elevation)/600));
      const opening=1-Math.abs(cover-.4);
      const shelter=mild*cover*weights.草原;
      // 一次量三種近鄰，太近就留白，往外逐漸恢復適性。鄰磚只看既有的外圈候選。
      const spacing=158, nearest={fern:spacing**2,tea:spacing**2,reed:spacing**2};
      const measure=(p:Growth)=>{
        const k=p.key;
        if(k==='fern'||k==='tea'||k==='reed')nearest[k]=Math.min(nearest[k],(p.x-x)**2+(p.y-y)**2);
      };
      trees.forEach(measure);outside.forEach(measure);added.forEach(measure);
      let total=0,key:typeof plants[number]|undefined;
      for(const [j,k] of plants.entries()){
        if(nearest[k]<=46**2||!art[k]?.naturalWidth||!art[k]?.naturalHeight)continue;
        const pref=k==='fern' ? .26+cover+damp+bank : k==='tea' ?
          opening*(1.2+weights.霧林+1.35*weights.森林*mild) : .23+1.15*(1-cover)+bank;
        // 林緣的草地即使還沒連成林帶，單株樹蔭下也能留住耐陰的蕨。
        const weight=(mix.plants[k]+(k==='fern' ? .78*shelter : 0))*pref;
        const score=weight*(nearest[k]-46**2)/(spacing**2-46**2);
        total+=score;
        if(roll(8+i*3+j)*total<score)key=k;
      }
      if(!key||roll(14+i)*.12>=total)continue;
      const img=art[key]!;
      const vigor=key==='reed'?1-cover:damp;
      const h=Math.min((key==='tea'?24:17)+roll(16+i)*11+vigor*4,img.naturalHeight/2);
      const w=h*img.naturalWidth/img.naturalHeight;
      // 樹影、坡度與路肩都可能有偏移。取整叢草的外接圓，橋面與窄支路再多退一點。
      const room=Math.hypot(w/2,h)+9;
      if(!open(x,y,room)||r.verge(u,v,2)*SCALE<room||!dryForest(r,x,y,room))continue;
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
